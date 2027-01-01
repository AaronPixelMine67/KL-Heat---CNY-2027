import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface MergedVertSlice {
  geo: THREE.BufferGeometry;
  startVert: number;
  vertCount: number;
  origPos: Float32Array;
  origColor: Float32Array;
}

export interface BatchMergeOptions {
  /** Return true to skip merging this entire Object3D subtree (e.g., player, cars, NPCs, beacons). */
  skipObject?: (obj: THREE.Object3D) => boolean;
  /** Optional hook returning the owning destructible building key for vertex-collapse tracking. */
  getBuildingKey?: (obj: THREE.Object3D) => object | null;
  /** Target group to add the merged batch meshes to (defaults to root). */
  targetParent?: THREE.Object3D;
}

export interface BatchMergeResult {
  mergedMeshes: THREE.Mesh[];
  removedCount: number;
  buildingSlices: Map<object, MergedVertSlice[]>;
  emissiveMaterials: THREE.MeshStandardMaterial[];
}

const _tmpVec3 = new THREE.Vector3();
const _tmpMat4 = new THREE.Matrix4();
const _relMat4 = new THREE.Matrix4();
const _tmpColor = new THREE.Color();

/**
 * Recursively disables castShadow and receiveShadow across every mesh in a subtree.
 */
export function disableShadowsRecursively(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj.castShadow) obj.castShadow = false;
    if (obj.receiveShadow) obj.receiveShadow = false;
  });
}

/**
 * Converts a geometry into a non-indexed BufferGeometry transformed by worldMatrix,
 * with normalized attributes: position, normal, uv, color (Float32).
 * UV transform (map.repeat / map.offset) is baked right into the UV attribute so
 * surfaces with different repeats (e.g., roads of varying lengths) can share ONE draw call!
 */
function normalizeGeometryForBatch(
  srcGeo: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
  mat: THREE.Material,
  tex: THREE.Texture | null,
): THREE.BufferGeometry | null {
  const posAttr = srcGeo.getAttribute('position');
  if (!posAttr || posAttr.count === 0) return null;

  let g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  const count = g.getAttribute('position').count;
  if (count === 0) {
    g.dispose();
    return null;
  }

  g.applyMatrix4(worldMatrix);

  // Strip extra attributes so mergeGeometries always sees identical layout
  const keep = new Set(['position', 'normal', 'uv', 'color']);
  for (const key of Object.keys(g.attributes)) {
    if (!keep.has(key)) g.deleteAttribute(key);
  }

  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }

  // Ensure UV exists and bake texture repeat/offset directly into vertex UVs
  let uvAttr = g.getAttribute('uv');
  const uvArr = new Float32Array(count * 2);
  const rx = tex ? tex.repeat.x : 1;
  const ry = tex ? tex.repeat.y : 1;
  const ox = tex ? tex.offset.x : 0;
  const oy = tex ? tex.offset.y : 0;
  if (uvAttr && uvAttr.itemSize >= 2) {
    for (let i = 0; i < count; i++) {
      uvArr[i * 2] = uvAttr.getX(i) * rx + ox;
      uvArr[i * 2 + 1] = uvAttr.getY(i) * ry + oy;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  // Bake material color * existing vertex color into a Float32 RGB color attribute
  const matColor = (mat as THREE.MeshStandardMaterial).color;
  if (matColor && matColor.isColor) {
    _tmpColor.copy(matColor);
  } else {
    _tmpColor.setRGB(1, 1, 1);
  }
  const srcCol = g.getAttribute('color');
  const colArr = new Float32Array(count * 3);
  if (srcCol && srcCol.itemSize >= 3) {
    for (let i = 0; i < count; i++) {
      colArr[i * 3] = srcCol.getX(i) * _tmpColor.r;
      colArr[i * 3 + 1] = srcCol.getY(i) * _tmpColor.g;
      colArr[i * 3 + 2] = srcCol.getZ(i) * _tmpColor.b;
    }
  } else {
    for (let i = 0; i < count; i++) {
      colArr[i * 3] = _tmpColor.r;
      colArr[i * 3 + 1] = _tmpColor.g;
      colArr[i * 3 + 2] = _tmpColor.b;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

  // Ensure standard Float32BufferAttribute for position & normal
  const p = g.getAttribute('position');
  if (!(p.array instanceof Float32Array)) {
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(p.array), 3));
  }
  const n = g.getAttribute('normal');
  if (!(n.array instanceof Float32Array)) {
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n.array), 3));
  }

  return g;
}

interface BatchBucket {
  kind: 'basic' | 'standard';
  map: THREE.Texture | null;
  emissiveMap: THREE.Texture | null;
  emissiveHex: number;
  hasEmissive: boolean;
  doubleSide: boolean;
  geoms: THREE.BufferGeometry[];
  vertOffsets: Array<{ buildingKey: object | null; startVert: number; vertCount: number }>;
  totalVerts: number;
}

function getBatchBucketKey(mat: THREE.Material): {
  key: string;
  kind: 'basic' | 'standard';
  map: THREE.Texture | null;
  emissiveMap: THREE.Texture | null;
  emissiveHex: number;
  hasEmissive: boolean;
  doubleSide: boolean;
} | null {
  if (mat.transparent && (mat as THREE.MeshStandardMaterial).opacity < 0.92) {
    return null; // Keep translucent glass/haze/beams unmerged for correct sorting
  }
  const isBasic = (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial === true;
  const std = mat as THREE.MeshStandardMaterial;
  if (std.emissiveIntensity && std.emissiveIntensity > 1.2 && !std.map) {
    const doubleSide = mat.side === THREE.DoubleSide;
    return {
      key: `basic|none|${doubleSide ? '2' : '1'}`,
      kind: 'basic',
      map: null,
      emissiveMap: null,
      emissiveHex: 0x000000,
      hasEmissive: false,
      doubleSide,
    };
  }
  const rawMap = std.map && std.map.isTexture ? std.map : null;
  const rawEmMap = std.emissiveMap && std.emissiveMap.isTexture ? std.emissiveMap : null;
  const emColorHex = std.emissive ? std.emissive.getHex() : 0;
  const hasEm =
    !isBasic &&
    (!!rawEmMap ||
      (emColorHex !== 0 && std.emissiveIntensity !== undefined && std.emissiveIntensity > 0.15));
  const emHex = hasEm ? (emColorHex !== 0 ? emColorHex : 0xffe4b3) : 0x000000;
  // Group textures sharing the same underlying image source (handles cloned road/facade textures!)
  const imgKey = rawMap ? rawMap.source?.uuid || rawMap.uuid : 'none';
  const emKey = rawEmMap
    ? rawEmMap.source?.uuid || rawEmMap.uuid
    : hasEm
      ? `em_${emHex.toString(16)}`
      : 'noem';
  const kind: 'basic' | 'standard' = isBasic ? 'basic' : 'standard';
  const doubleSide = mat.side === THREE.DoubleSide;
  return {
    key: `${kind}|${imgKey}|${emKey}|${doubleSide ? '2' : '1'}`,
    kind,
    map: rawMap,
    emissiveMap: rawEmMap,
    emissiveHex: emHex,
    hasEmissive: hasEm,
    doubleSide,
  };
}

/**
 * Merges static opaque meshes under `root` into minimal batched BufferGeometries
 * grouped by (material kind, texture source UUID, side).
 * Reduces hundreds/thousands of city & road draw calls down to ~15–25 draw calls!
 */
export function mergeStaticCitySubtree(
  root: THREE.Object3D,
  options: BatchMergeOptions = {},
): BatchMergeResult {
  root.updateMatrixWorld(true);
  const buckets = new Map<string, BatchBucket>();
  const toRemove: Array<{ mesh: THREE.Mesh; parent: THREE.Object3D }> = [];

  const visit = (obj: THREE.Object3D, curBuildingKey: object | null) => {
    if (!obj.visible) return;
    if (options.skipObject?.(obj)) return;

    const bKey = options.getBuildingKey?.(obj) ?? curBuildingKey;

    if (
      (obj as THREE.Mesh).isMesh &&
      !(obj as THREE.InstancedMesh).isInstancedMesh &&
      !(obj as THREE.SkinnedMesh).isSkinnedMesh
    ) {
      const mesh = obj as THREE.Mesh;
      // Only merge single-material opaque meshes (multi-material sign boxes stay intact unless rare)
      if (!Array.isArray(mesh.material) && mesh.geometry) {
        const info = getBatchBucketKey(mesh.material);
        if (info) {
          const norm = normalizeGeometryForBatch(
            mesh.geometry,
            mesh.matrixWorld,
            mesh.material,
            info.map,
          );
          if (norm) {
            let bucket = buckets.get(info.key);
            if (!bucket) {
              // Clone a single shared texture copy with repeat=(1,1), offset=(0,0) since UVs are baked!
              let sharedTex: THREE.Texture | null = null;
              if (info.map) {
                sharedTex = info.map.clone();
                sharedTex.repeat.set(1, 1);
                sharedTex.offset.set(0, 0);
                sharedTex.wrapS = THREE.RepeatWrapping;
                sharedTex.wrapT = THREE.RepeatWrapping;
                sharedTex.needsUpdate = true;
              }
              let sharedEmTex: THREE.Texture | null = null;
              if (info.emissiveMap) {
                sharedEmTex = info.emissiveMap.clone();
                sharedEmTex.repeat.set(1, 1);
                sharedEmTex.offset.set(0, 0);
                sharedEmTex.wrapS = THREE.RepeatWrapping;
                sharedEmTex.wrapT = THREE.RepeatWrapping;
                sharedEmTex.needsUpdate = true;
              }
              bucket = {
                kind: info.kind,
                map: sharedTex,
                emissiveMap: sharedEmTex,
                emissiveHex: info.emissiveHex,
                hasEmissive: info.hasEmissive,
                doubleSide: info.doubleSide,
                geoms: [],
                vertOffsets: [],
                totalVerts: 0,
              };
              buckets.set(info.key, bucket);
            }
            const vertCount = norm.getAttribute('position').count;
            bucket.vertOffsets.push({
              buildingKey: bKey,
              startVert: bucket.totalVerts,
              vertCount,
            });
            bucket.totalVerts += vertCount;
            bucket.geoms.push(norm);
            if (mesh.parent) {
              toRemove.push({ mesh, parent: mesh.parent });
            }
          }
        }
      }
      // Still descend in case a mesh has child meshes
      for (const ch of obj.children) visit(ch, bKey);
      return;
    }

    for (const ch of obj.children) visit(ch, bKey);
  };

  visit(root, null);

  const mergedMeshes: THREE.Mesh[] = [];
  const buildingSlices = new Map<object, MergedVertSlice[]>();
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const targetParent = options.targetParent ?? root;

  // Separate high-frequency repeating textures from low-frequency sign/banner CanvasTextures
  // and atlas-pack the low-frequency ones (both standard and self-emissive signs!) into ONE draw call each!
  const finalBuckets: BatchBucket[] = [];
  const atlasGroups = new Map<string, { list: BatchBucket[]; emissive: boolean }>();

  for (const bucket of buckets.values()) {
    if (bucket.geoms.length === 0) continue;
    const img = bucket.map?.image as (HTMLCanvasElement | HTMLImageElement | undefined);
    const isCanvasLike =
      !!bucket.map &&
      !!img &&
      typeof document !== 'undefined' &&
      typeof (img as HTMLCanvasElement).width === 'number' &&
      (img as HTMLCanvasElement).width > 0 &&
      (img as HTMLCanvasElement).height > 0 &&
      (img as HTMLCanvasElement).width <= 1024 &&
      (img as HTMLCanvasElement).height <= 512;

    const sameEmMap =
      !!bucket.emissiveMap &&
      !!bucket.map &&
      bucket.emissiveMap.source?.uuid === bucket.map.source?.uuid;

    if (
      isCanvasLike &&
      ((!bucket.emissiveMap && !bucket.hasEmissive) || sameEmMap) &&
      bucket.geoms.length <= 6 &&
      !hasOutOfUnitUv(bucket.geoms)
    ) {
      const aKey = `${sameEmMap ? 'em' : 'noem'}|${bucket.kind}|${bucket.doubleSide ? '2' : '1'}`;
      let entry = atlasGroups.get(aKey);
      if (!entry) {
        entry = { list: [], emissive: sameEmMap };
        atlasGroups.set(aKey, entry);
      }
      entry.list.push(bucket);
    } else {
      finalBuckets.push(bucket);
    }
  }

  for (const [aKey, entry] of atlasGroups.entries()) {
    if (entry.list.length <= 1) {
      finalBuckets.push(...entry.list);
      continue;
    }
    const packed = packBucketsIntoAtlas(entry.list, aKey, entry.emissive);
    if (packed) {
      finalBuckets.push(packed);
    } else {
      finalBuckets.push(...entry.list);
    }
  }

  for (const bucket of finalBuckets) {
    if (bucket.geoms.length === 0) continue;
    const mergedGeo = mergeGeometries(bucket.geoms, false);
    for (const g of bucket.geoms) g.dispose();
    if (!mergedGeo) continue;

    mergedGeo.computeBoundingSphere();
    let mat: THREE.Material;
    if (bucket.kind === 'basic') {
      mat = new THREE.MeshBasicMaterial({
        map: bucket.map,
        vertexColors: true,
        side: bucket.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      });
    } else {
      const stdMat = new THREE.MeshStandardMaterial({
        map: bucket.map,
        vertexColors: true,
        roughness: bucket.emissiveMap ? 0.38 : 0.68,
        metalness: bucket.emissiveMap ? 0.42 : 0.14,
        ...(bucket.hasEmissive
          ? {
              emissive: new THREE.Color(bucket.emissiveMap ? 0xffe4b3 : bucket.emissiveHex),
              ...(bucket.emissiveMap ? { emissiveMap: bucket.emissiveMap } : {}),
              emissiveIntensity: bucket.emissiveMap ? 0.72 : 0.45,
            }
          : {}),
        side: bucket.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      });
      if (bucket.hasEmissive) {
        emissiveMaterials.push(stdMat);
      }
      mat = stdMat;
    }

    const batchMesh = new THREE.Mesh(mergedGeo, mat);
    batchMesh.castShadow = false;
    batchMesh.receiveShadow = false;
    batchMesh.matrixAutoUpdate = false;
    batchMesh.updateMatrix();
    batchMesh.name = `merged_batch_${bucket.kind}`;
    targetParent.add(batchMesh);
    mergedMeshes.push(batchMesh);

    // Record vertex slices for destructible buildings so destruction still collapses cleanly!
    const posArr = mergedGeo.getAttribute('position').array as Float32Array;
    const colArr = mergedGeo.getAttribute('color').array as Float32Array;
    for (const vo of bucket.vertOffsets) {
      if (!vo.buildingKey) continue;
      let list = buildingSlices.get(vo.buildingKey);
      if (!list) {
        list = [];
        buildingSlices.set(vo.buildingKey, list);
      }
      const pStart = vo.startVert * 3;
      const pEnd = pStart + vo.vertCount * 3;
      list.push({
        geo: mergedGeo,
        startVert: vo.startVert,
        vertCount: vo.vertCount,
        origPos: posArr.slice(pStart, pEnd),
        origColor: colArr.slice(pStart, pEnd),
      });
    }
  }

  for (const { mesh, parent } of toRemove) {
    parent.remove(mesh);
  }

  return { mergedMeshes, removedCount: toRemove.length, buildingSlices, emissiveMaterials };
}

function hasOutOfUnitUv(geoms: THREE.BufferGeometry[]): boolean {
  for (let i = 0; i < geoms.length; i++) {
    const uv = geoms[i].getAttribute('uv');
    if (!uv) continue;
    const arr = uv.array as Float32Array;
    for (let j = 0; j < arr.length; j++) {
      if (arr[j] < -0.02 || arr[j] > 1.02) return true;
    }
  }
  return false;
}

function packBucketsIntoAtlas(list: BatchBucket[], aKey: string, emissive = false): BatchBucket | null {
  try {
    const count = list.length;
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    const maxAtlas = 2048;
    const cellW = Math.max(64, Math.floor(maxAtlas / cols));
    const cellH = Math.max(32, Math.floor(maxAtlas / rows));
    const atlasW = cols * cellW;
    const atlasH = rows * cellH;

    const canvas = document.createElement('canvas');
    canvas.width = atlasW;
    canvas.height = atlasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const pad = 2;
    const combined: BatchBucket = {
      kind: list[0].kind,
      map: null,
      emissiveMap: null,
      emissiveHex: emissive ? 0xffffff : 0x000000,
      hasEmissive: emissive,
      doubleSide: list[0].doubleSide,
      geoms: [],
      vertOffsets: [],
      totalVerts: 0,
    };

    for (let i = 0; i < count; i++) {
      const b = list[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const px = col * cellW + pad;
      const py = row * cellH + pad;
      const pw = Math.max(1, cellW - pad * 2);
      const ph = Math.max(1, cellH - pad * 2);
      const img = b.map!.image as CanvasImageSource;
      ctx.drawImage(img, px, py, pw, ph);

      // Map [0..1] UVs into canvas atlas tile (Three.js default flipY = true)
      const u0 = px / atlasW;
      const uScale = pw / atlasW;
      const v0 = 1 - (py + ph) / atlasH;
      const vScale = ph / atlasH;

      for (const g of b.geoms) {
        const uv = g.getAttribute('uv') as THREE.BufferAttribute;
        const arr = uv.array as Float32Array;
        for (let k = 0; k < arr.length; k += 2) {
          const u = THREE.MathUtils.clamp(arr[k], 0, 1);
          const v = THREE.MathUtils.clamp(arr[k + 1], 0, 1);
          arr[k] = u0 + u * uScale;
          arr[k + 1] = v0 + v * vScale;
        }
        uv.needsUpdate = true;
        combined.geoms.push(g);
      }

      for (const vo of b.vertOffsets) {
        combined.vertOffsets.push({
          buildingKey: vo.buildingKey,
          startVert: combined.totalVerts + vo.startVert,
          vertCount: vo.vertCount,
        });
      }
      combined.totalVerts += b.totalVerts;
    }

    const atlasTex = new THREE.CanvasTexture(canvas);
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.wrapS = THREE.ClampToEdgeWrapping;
    atlasTex.wrapT = THREE.ClampToEdgeWrapping;
    atlasTex.needsUpdate = true;
    combined.map = atlasTex;
    if (emissive) {
      combined.emissiveMap = atlasTex;
    }
    void aKey;
    return combined;
  } catch {
    return null;
  }
}

/**
 * Collapses a destructible building's merged vertices underground (zero extra draw calls / zero GC!).
 */
export function collapseBuildingSlices(slices: MergedVertSlice[] | undefined): void {
  if (!slices) return;
  for (let s = 0; s < slices.length; s++) {
    const sl = slices[s];
    const posAttr = sl.geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const start = sl.startVert * 3;
    const end = start + sl.vertCount * 3;
    for (let i = start; i < end; i += 3) {
      arr[i + 1] = -999;
    }
    posAttr.needsUpdate = true;
  }
}

/**
 * Darkens a damaged building's merged vertex colors in place.
 */
export function darkenBuildingSlices(slices: MergedVertSlice[] | undefined, factor = 0.72): void {
  if (!slices) return;
  for (let s = 0; s < slices.length; s++) {
    const sl = slices[s];
    const colAttr = sl.geo.getAttribute('color') as THREE.BufferAttribute;
    const arr = colAttr.array as Float32Array;
    const start = sl.startVert * 3;
    const end = start + sl.vertCount * 3;
    for (let i = start; i < end; i++) {
      arr[i] = sl.origColor[i - start] * factor;
    }
    colAttr.needsUpdate = true;
  }
}

/**
 * Restores a destroyed/damaged building's merged vertices & colors (used by Reset World).
 */
export function restoreBuildingSlices(slices: MergedVertSlice[] | undefined): void {
  if (!slices) return;
  for (let s = 0; s < slices.length; s++) {
    const sl = slices[s];
    const posAttr = sl.geo.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = sl.geo.getAttribute('color') as THREE.BufferAttribute;
    (posAttr.array as Float32Array).set(sl.origPos, sl.startVert * 3);
    (colAttr.array as Float32Array).set(sl.origColor, sl.startVert * 3);
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }
}

/**
 * Merges a single wheel group's sub-meshes into 1 draw call while preserving its
 * local hub pivot at (0, 0, 0) so rotation.y steers and rotation.x spins cleanly.
 */
function optimizeWheelGroup(wheel: THREE.Object3D): void {
  wheel.rotation.order = 'YXZ';
  wheel.updateMatrixWorld(true);
  _tmpMat4.copy(wheel.matrixWorld).invert();

  const geoms: THREE.BufferGeometry[] = [];
  const toRemove: Array<{ mesh: THREE.Mesh; parent: THREE.Object3D }> = [];

  wheel.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) return;
    const mesh = obj as THREE.Mesh;
    if (Array.isArray(mesh.material) || !mesh.geometry) return;
    _relMat4.multiplyMatrices(_tmpMat4, mesh.matrixWorld);
    const norm = normalizeGeometryForBatch(mesh.geometry, _relMat4, mesh.material, null);
    if (!norm) return;
    geoms.push(norm);
    if (mesh.parent) toRemove.push({ mesh, parent: mesh.parent });
  });

  if (geoms.length > 1) {
    const merged = mergeGeometries(geoms, false);
    if (merged) {
      merged.computeBoundingSphere();
      const wm = new THREE.Mesh(
        merged,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.52,
          metalness: 0.42,
        }),
      );
      wm.castShadow = false;
      wm.receiveShadow = false;
      wheel.add(wm);
      for (const { mesh, parent } of toRemove) {
        parent.remove(mesh);
      }
    }
  }
  for (const g of geoms) g.dispose();
  disableShadowsRecursively(wheel);
}

/**
 * Compresses a vehicle's ~180 sub-meshes into just 1–2 draw calls (plus optional separate wheel meshes)
 * so visible traffic cars never blow past the draw call budget while wheels still spin & steer!
 */
export function optimizeVehicleMeshCount(
  group: THREE.Group,
  keepSubGroups?: Set<THREE.Object3D>,
  aggressive = false,
  wheels?: THREE.Object3D[],
): void {
  const effectiveKeep = keepSubGroups ? new Set(keepSubGroups) : new Set<THREE.Object3D>();
  if (wheels) {
    for (let i = 0; i < wheels.length; i++) {
      effectiveKeep.add(wheels[i]);
    }
  }

  group.updateMatrixWorld(true);
  _tmpMat4.copy(group.matrixWorld).invert();

  const stdGeoms: THREE.BufferGeometry[] = [];
  const basicGeoms: THREE.BufferGeometry[] = [];
  const toRemove: Array<{ mesh: THREE.Mesh; parent: THREE.Object3D; bucket: 'std' | 'basic' }> = [];

  const isInsideKeep = (obj: THREE.Object3D): boolean => {
    if (effectiveKeep.size === 0) return false;
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== group) {
      if (effectiveKeep.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };

  const hasProtectedDescendant = (obj: THREE.Object3D): boolean => {
    let found = false;
    obj.traverse((child) => {
      if (child !== obj && (effectiveKeep.has(child) || (!aggressive && child.userData?.keepInCockpit))) {
        found = true;
      }
    });
    return found;
  };

  group.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) return;
    if (isInsideKeep(obj) || (!aggressive && obj.userData?.keepInCockpit) || hasProtectedDescendant(obj)) return;
    const mesh = obj as THREE.Mesh;
    if (Array.isArray(mesh.material) || !mesh.geometry) return;
    if (
      !aggressive &&
      mesh.material.transparent &&
      (mesh.material as THREE.MeshStandardMaterial).opacity < 0.7
    ) {
      return;
    }
    const std = mesh.material as THREE.MeshStandardMaterial;
    // Skip textured plates / decals when not aggressive so showroom/player plates stay crisp
    if (!aggressive && std.map) return;

    _relMat4.multiplyMatrices(_tmpMat4, mesh.matrixWorld);
    const isBasic =
      !aggressive &&
      ((mesh.material as THREE.MeshBasicMaterial).isMeshBasicMaterial === true ||
        (std.emissiveIntensity !== undefined && std.emissiveIntensity > 1.2));

    const norm = normalizeGeometryForBatch(mesh.geometry, _relMat4, mesh.material, null);
    if (!norm) return;
    if (isBasic) {
      basicGeoms.push(norm);
      if (mesh.parent) toRemove.push({ mesh, parent: mesh.parent, bucket: 'basic' });
    } else {
      stdGeoms.push(norm);
      if (mesh.parent) toRemove.push({ mesh, parent: mesh.parent, bucket: 'std' });
    }
  });

  const mergeStd = stdGeoms.length > 1;
  const mergeBasic = basicGeoms.length > 1;

  if (mergeStd) {
    const merged = mergeGeometries(stdGeoms, false);
    if (merged) {
      merged.computeBoundingSphere();
      const m = new THREE.Mesh(
        merged,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.36,
          metalness: 0.55,
        }),
      );
      m.castShadow = false;
      m.receiveShadow = false;
      group.add(m);
    }
  }
  for (const g of stdGeoms) g.dispose();

  if (mergeBasic) {
    const merged = mergeGeometries(basicGeoms, false);
    if (merged) {
      merged.computeBoundingSphere();
      const m = new THREE.Mesh(
        merged,
        new THREE.MeshBasicMaterial({ vertexColors: true }),
      );
      m.castShadow = false;
      m.receiveShadow = false;
      group.add(m);
    }
  }
  for (const g of basicGeoms) g.dispose();

  for (const { mesh, parent, bucket } of toRemove) {
    if (bucket === 'std' && !mergeStd) continue;
    if (bucket === 'basic' && !mergeBasic) continue;
    parent.remove(mesh);
  }

  // Now optimize each wheel individually inside its own local pivot (1 draw call per wheel!)
  if (wheels) {
    for (let i = 0; i < wheels.length; i++) {
      optimizeWheelGroup(wheels[i]);
    }
  }

  disableShadowsRecursively(group);
}

/**
 * Compresses an NPC character's ~18 visible meshes into a single static torso+head mesh
 * (1 draw call per NPC!) while skipping & discarding hidden weapons (pistol/rifle/RPG).
 */
export function optimizeCharacterMeshCount(group: THREE.Group): void {
  const isVisibleUnderRoot = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      if (cur === group) break;
      cur = cur.parent;
    }
    return true;
  };

  group.updateMatrixWorld(true);
  _tmpMat4.copy(group.matrixWorld).invert();
  const stdGeoms: THREE.BufferGeometry[] = [];
  const toRemove: Array<{ mesh: THREE.Mesh; parent: THREE.Object3D }> = [];
  const hiddenToRemove: Array<{ obj: THREE.Object3D; parent: THREE.Object3D }> = [];

  group.traverse((obj) => {
    if (obj !== group && !obj.visible && obj.parent) {
      hiddenToRemove.push({ obj, parent: obj.parent });
      return;
    }
    if (!isVisibleUnderRoot(obj)) return;
    if (!(obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) return;
    const mesh = obj as THREE.Mesh;
    if (Array.isArray(mesh.material) || !mesh.geometry) return;
    if ((mesh.material as THREE.MeshStandardMaterial).map) return;
    _relMat4.multiplyMatrices(_tmpMat4, mesh.matrixWorld);
    const norm = normalizeGeometryForBatch(mesh.geometry, _relMat4, mesh.material, null);
    if (!norm) return;
    stdGeoms.push(norm);
    if (mesh.parent) toRemove.push({ mesh, parent: mesh.parent });
  });

  if (stdGeoms.length > 1) {
    const merged = mergeGeometries(stdGeoms, false);
    if (merged) {
      merged.computeBoundingSphere();
      const m = new THREE.Mesh(
        merged,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.78,
          metalness: 0.06,
        }),
      );
      m.castShadow = false;
      m.receiveShadow = false;
      group.add(m);
      for (const { mesh, parent } of toRemove) parent.remove(mesh);
      for (const { obj, parent } of hiddenToRemove) parent.remove(obj);
    }
  }
  for (const g of stdGeoms) g.dispose();
  disableShadowsRecursively(group);
}

void _tmpVec3;
