import * as THREE from 'three';
import { MERDEKA_118_POS, PETRONAS_POS } from './cityLayout';
import type { SoundEngine } from './audio';

type BurstPattern = 'peony' | 'chrysanthemum' | 'willow' | 'ring' | 'double';

export interface FireworkSite {
  id: string;
  name: string;
  x: number;
  z: number;
  launchY: number;
  burstMinY: number;
  burstMaxY: number;
  spread: number;
  isHero?: boolean;
}

interface FireworkRocket {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  trailTimer: number;
  flashIdx: 0 | 1 | 2; // 0 = Petronas, 1 = Merdeka 118, 2 = Nearest mall flash light
  pattern: BurstPattern;
  colorA: THREE.Color;
  colorB: THREE.Color;
  heavy: boolean;
}

interface FlashState {
  light: THREE.PointLight;
  intensity: number;
}

const CNY_PALETTES: Array<[number, number]> = [
  [0xff2a3c, 0xffd54f], // Imperial Crimson & Gold
  [0xffb300, 0xfff3b0], // Pure Gold & Champagne
  [0x00e676, 0xffd740], // Jade Emerald & Gold
  [0x29b6f6, 0xffe082], // Sky Sapphire & Amber
  [0xff4081, 0xffea00], // Peony Magenta & Festival Gold
  [0xff6d00, 0xff1744], // Vermilion Lantern & Ruby
  [0xe040fb, 0x40c4ff], // Orchid Violet & Cyan
];

function createFireworkSparkTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.22, 'rgba(255, 248, 220, 0.95)');
    grad.addColorStop(0.55, 'rgba(255, 210, 120, 0.38)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class CNYFireworksShow {
  public readonly group = new THREE.Group();

  private readonly maxParticles: number;
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly vz: Float32Array;
  private readonly baseR: Float32Array;
  private readonly baseG: Float32Array;
  private readonly baseB: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly drag: Float32Array;
  private readonly gravityScale: Float32Array;
  private readonly twinklePhase: Float32Array;
  private nextParticle = 0;

  private readonly points: THREE.Points;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colAttr: THREE.BufferAttribute;
  private readonly material: THREE.PointsMaterial;
  private readonly geometry: THREE.BufferGeometry;
  private readonly sparkTex: THREE.CanvasTexture;

  private readonly rockets: FireworkRocket[] = [];
  private readonly flashes: [FlashState, FlashState, FlashState];
  private mallSites: FireworkSite[] = [];
  private mallRoundRobin = 0;

  private launchTimer = 0.35;
  private mallLaunchTimer = 0.2;
  private finaleTimer = 0;
  private activeBurstCount = 0;
  private time = 0;

  // Reusable scratch color to avoid GC churn
  private readonly tmpColor = new THREE.Color();
  private readonly tmpGold = new THREE.Color(0xffe066);

  constructor(isSoftwareGl: boolean) {
    this.maxParticles = isSoftwareGl ? 920 : 1650;

    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);
    this.vx = new Float32Array(this.maxParticles);
    this.vy = new Float32Array(this.maxParticles);
    this.vz = new Float32Array(this.maxParticles);
    this.baseR = new Float32Array(this.maxParticles);
    this.baseG = new Float32Array(this.maxParticles);
    this.baseB = new Float32Array(this.maxParticles);
    this.age = new Float32Array(this.maxParticles);
    this.life = new Float32Array(this.maxParticles);
    this.drag = new Float32Array(this.maxParticles);
    this.gravityScale = new Float32Array(this.maxParticles);
    this.twinklePhase = new Float32Array(this.maxParticles);

    // Park unused particles far off-screen
    for (let i = 0; i < this.maxParticles; i++) {
      this.positions[i * 3 + 1] = -9999;
      this.age[i] = 99;
      this.life[i] = 1;
    }

    this.geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(this.colors, 3);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.posAttr);
    this.geometry.setAttribute('color', this.colAttr);

    this.sparkTex = createFireworkSparkTexture();
    this.material = new THREE.PointsMaterial({
      size: isSoftwareGl ? 9.5 : 8.2,
      map: this.sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.group.add(this.points);

    // Three reusable dynamic flash lights: Petronas Twin Towers, Merdeka 118 & nearest active mall rooftop
    const petronasLight = new THREE.PointLight(0xffd54f, 0, 260, 0.7);
    petronasLight.position.set(PETRONAS_POS.x, 165, PETRONAS_POS.z + 18);
    petronasLight.visible = false;
    this.group.add(petronasLight);

    const merdekaLight = new THREE.PointLight(0xff4081, 0, 310, 0.7);
    merdekaLight.position.set(MERDEKA_118_POS.x, 245, MERDEKA_118_POS.z - 16);
    merdekaLight.visible = false;
    this.group.add(merdekaLight);

    const mallLight = new THREE.PointLight(0xffb300, 0, 220, 0.75);
    mallLight.position.set(0, 95, 0);
    mallLight.visible = false;
    this.group.add(mallLight);

    this.flashes = [
      { light: petronasLight, intensity: 0 },
      { light: merdekaLight, intensity: 0 },
      { light: mallLight, intensity: 0 },
    ];

    for (let i = 0; i < 28; i++) {
      this.rockets.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        targetY: 160,
        trailTimer: 0,
        flashIdx: i % 2 === 0 ? 0 : 1,
        pattern: 'peony',
        colorA: new THREE.Color(0xff2a3c),
        colorB: new THREE.Color(0xffd54f),
        heavy: false,
      });
    }

    this.group.visible = false;
  }

  public setMallSites(sites: FireworkSite[]): void {
    this.mallSites = sites;
    this.mallRoundRobin = 0;
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    r: number,
    g: number,
    b: number,
    life: number,
    drag: number,
    gravityScale: number,
  ): void {
    const i = this.nextParticle;
    this.nextParticle = (this.nextParticle + 1) % this.maxParticles;

    const i3 = i * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;

    this.colors[i3] = r;
    this.colors[i3 + 1] = g;
    this.colors[i3 + 2] = b;

    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;

    this.baseR[i] = r;
    this.baseG[i] = g;
    this.baseB[i] = b;

    this.age[i] = 0;
    this.life[i] = life;
    this.drag[i] = drag;
    this.gravityScale[i] = gravityScale;
    this.twinklePhase[i] = Math.random() * Math.PI * 2;
  }

  private getAudioGain(x: number, y: number, z: number, camPos: THREE.Vector3): number {
    const dist = Math.hypot(x - camPos.x, y - camPos.y, z - camPos.z);
    // Audible across the KL skyline with smooth falloff
    return Math.min(1, Math.max(0.14, 1.05 - dist / 680));
  }

  private launchRocket(
    siteIdx: 0 | 1,
    camPos: THREE.Vector3,
    sound: SoundEngine,
    allowAudio: boolean,
    isFinale: boolean,
  ): void {
    const rocket = this.rockets.find((r) => !r.active);
    if (!rocket) return;

    const palette = CNY_PALETTES[Math.floor(Math.random() * CNY_PALETTES.length)];
    rocket.colorA.setHex(palette[0]);
    rocket.colorB.setHex(palette[1]);

    const patterns: BurstPattern[] = ['peony', 'chrysanthemum', 'willow', 'ring', 'double'];
    rocket.pattern = isFinale && Math.random() < 0.45 ? 'double' : patterns[Math.floor(Math.random() * patterns.length)];
    rocket.flashIdx = siteIdx;
    rocket.heavy = isFinale || Math.random() < 0.32;

    if (siteIdx === 0) {
      // Petronas Twin Towers — frame the two spires & skybridge dramatically
      const side = Math.floor(Math.random() * 3) - 1; // -1 left, 0 center skybridge, +1 right
      rocket.x = PETRONAS_POS.x + side * (26 + Math.random() * 18) + (Math.random() - 0.5) * 16;
      rocket.z = PETRONAS_POS.z + (Math.random() - 0.5) * 32;
      rocket.y = 18;
      rocket.targetY = 148 + Math.random() * 62;
    } else {
      // Merdeka 118 — crown the iconic asymmetric spire
      const offsetX = (Math.random() - 0.5) * 76;
      rocket.x = MERDEKA_118_POS.x + offsetX;
      rocket.z = MERDEKA_118_POS.z + (Math.random() - 0.5) * 44;
      rocket.y = 22;
      rocket.targetY = 218 + Math.random() * 78;
    }

    const flightTime = 1.05 + Math.random() * 0.45;
    rocket.vx = (Math.random() - 0.5) * 8;
    rocket.vz = (Math.random() - 0.5) * 8;
    rocket.vy = (rocket.targetY - rocket.y) / flightTime + 8;
    rocket.trailTimer = 0;
    rocket.active = true;

    if (allowAudio) {
      sound.playFireworkLaunch(this.getAudioGain(rocket.x, rocket.y + 40, rocket.z, camPos) * 0.85);
    }
  }

  private launchMallRocket(
    site: FireworkSite,
    camPos: THREE.Vector3,
    sound: SoundEngine,
    allowAudio: boolean,
    isFinale: boolean,
  ): void {
    const rocket = this.rockets.find((r) => !r.active);
    if (!rocket) return;

    const palette = CNY_PALETTES[Math.floor(Math.random() * CNY_PALETTES.length)];
    rocket.colorA.setHex(palette[0]);
    rocket.colorB.setHex(palette[1]);

    const patterns: BurstPattern[] = ['peony', 'chrysanthemum', 'willow', 'ring', 'double'];
    rocket.pattern = isFinale && Math.random() < 0.4 ? 'double' : patterns[Math.floor(Math.random() * patterns.length)];
    rocket.flashIdx = 2;
    rocket.heavy = isFinale || Math.random() < 0.28;

    rocket.x = site.x + (Math.random() - 0.5) * site.spread;
    rocket.z = site.z + (Math.random() - 0.5) * site.spread;
    rocket.y = site.launchY;
    rocket.targetY = site.burstMinY + Math.random() * (site.burstMaxY - site.burstMinY);

    const flightTime = 0.85 + Math.random() * 0.4;
    rocket.vx = (Math.random() - 0.5) * 6;
    rocket.vz = (Math.random() - 0.5) * 6;
    rocket.vy = (rocket.targetY - rocket.y) / flightTime + 7.5;
    rocket.trailTimer = 0;
    rocket.active = true;

    if (allowAudio) {
      const gain = this.getAudioGain(rocket.x, rocket.y + 28, rocket.z, camPos);
      if (gain > 0.2) {
        sound.playFireworkLaunch(gain * 0.72);
      }
    }
  }

  private getSortedMallSites(camPos: THREE.Vector3): Array<{ site: FireworkSite; dist: number }> {
    const out: Array<{ site: FireworkSite; dist: number }> = [];
    for (let i = 0; i < this.mallSites.length; i++) {
      const s = this.mallSites[i];
      out.push({ site: s, dist: Math.hypot(s.x - camPos.x, s.z - camPos.z) });
    }
    out.sort((a, b) => a.dist - b.dist);
    return out;
  }

  private detonateRocket(
    r: FireworkRocket,
    camPos: THREE.Vector3,
    sound: SoundEngine,
    allowAudio: boolean,
  ): void {
    r.active = false;
    this.activeBurstCount++;

    const countBase = this.maxParticles < 1200 ? 48 : 82;
    const count = r.heavy ? Math.round(countBase * 1.2) : countBase;
    const cA = r.colorA;
    const cB = r.colorB;

    // Brief sky flash lighting up the tower spires or mall rooftop crown
    const flash = this.flashes[r.flashIdx];
    flash.light.position.set(r.x, r.y, r.z);
    flash.light.color.copy(cA).lerp(cB, 0.35);
    flash.intensity = r.heavy ? 5.2 : 3.6;
    flash.light.intensity = flash.intensity;
    flash.light.visible = true;

    if (r.pattern === 'ring') {
      const tiltX = (Math.random() - 0.5) * 0.9;
      const tiltZ = (Math.random() - 0.5) * 0.9;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const cosZ = Math.cos(tiltZ);
      const sinZ = Math.sin(tiltZ);
      const ringSpeed = 38 + Math.random() * 14;

      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2;
        const speed = ringSpeed * (0.94 + Math.random() * 0.12);
        const rx = Math.cos(theta) * speed;
        const ry0 = (Math.random() - 0.5) * 3.5;
        const rz0 = Math.sin(theta) * speed;

        // Tilt ring in 3D space
        const ry1 = ry0 * cosX - rz0 * sinX;
        const rz = ry0 * sinX + rz0 * cosX;
        const rx1 = rx * cosZ - ry1 * sinZ;
        const ry = rx * sinZ + ry1 * cosZ;

        const useB = i % 3 === 0;
        const col = useB ? cB : cA;
        this.spawnParticle(r.x, r.y, r.z, rx1, ry, rz, col.r, col.g, col.b, 1.55 + Math.random() * 0.65, 1.35, 0.62);
      }
      // Small bright golden center puff
      for (let i = 0; i < 20; i++) {
        const u = Math.random() * 2 - 1;
        const phi = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(1 - u * u);
        const spd = 8 + Math.random() * 14;
        this.spawnParticle(
          r.x, r.y, r.z,
          rad * Math.cos(phi) * spd, u * spd, rad * Math.sin(phi) * spd,
          cB.r, cB.g, cB.b, 0.9 + Math.random() * 0.45, 1.8, 0.35,
        );
      }
    } else if (r.pattern === 'willow') {
      const goldBase = this.tmpGold;
      for (let i = 0; i < count; i++) {
        const u = Math.random() * 2 - 1;
        const phi = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(1 - u * u);
        const spd = (18 + Math.random() * 24) * (r.heavy ? 1.15 : 1);
        const blend = Math.random();
        this.tmpColor.copy(goldBase).lerp(cA, blend * 0.45);
        this.spawnParticle(
          r.x, r.y, r.z,
          rad * Math.cos(phi) * spd, u * spd + 10, rad * Math.sin(phi) * spd,
          this.tmpColor.r, this.tmpColor.g, this.tmpColor.b,
          2.2 + Math.random() * 0.95,
          1.65,
          1.05,
        );
      }
    } else if (r.pattern === 'double') {
      const innerCount = Math.round(count * 0.38);
      const outerCount = count - innerCount;
      for (let i = 0; i < outerCount; i++) {
        const u = Math.random() * 2 - 1;
        const phi = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(1 - u * u);
        const spd = 34 + Math.random() * 16;
        this.spawnParticle(
          r.x, r.y, r.z,
          rad * Math.cos(phi) * spd, u * spd + 4, rad * Math.sin(phi) * spd,
          cA.r, cA.g, cA.b, 1.7 + Math.random() * 0.7, 1.38, 0.65,
        );
      }
      for (let i = 0; i < innerCount; i++) {
        const u = Math.random() * 2 - 1;
        const phi = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(1 - u * u);
        const spd = 16 + Math.random() * 11;
        this.spawnParticle(
          r.x, r.y, r.z,
          rad * Math.cos(phi) * spd, u * spd + 4, rad * Math.sin(phi) * spd,
          cB.r, cB.g, cB.b, 1.45 + Math.random() * 0.55, 1.55, 0.55,
        );
      }
    } else {
      // Peony or Chrysanthemum (faster longer arcs for chrysanthemum)
      const isChrys = r.pattern === 'chrysanthemum';
      for (let i = 0; i < count; i++) {
        const u = Math.random() * 2 - 1;
        const phi = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(1 - u * u);
        const spd = (isChrys ? 30 + Math.random() * 28 : 22 + Math.random() * 20) * (r.heavy ? 1.12 : 1);
        const useB = Math.random() < 0.35;
        const col = useB ? cB : cA;
        this.spawnParticle(
          r.x, r.y, r.z,
          rad * Math.cos(phi) * spd, u * spd + 6, rad * Math.sin(phi) * spd,
          col.r, col.g, col.b,
          (isChrys ? 1.85 : 1.45) + Math.random() * 0.65,
          isChrys ? 1.22 : 1.48,
          isChrys ? 0.72 : 0.6,
        );
      }
    }

    if (allowAudio) {
      sound.playFireworkBurst(this.getAudioGain(r.x, r.y, r.z, camPos), r.heavy);
    }
  }

  public triggerSalvo(camPos: THREE.Vector3, sound: SoundEngine, allowAudio: boolean): void {
    this.launchRocket(0, camPos, sound, allowAudio, true);
    this.launchRocket(1, camPos, sound, allowAudio, true);
    // Synchronized rooftop firework salvo across the closest shopping malls!
    const sortedMalls = this.getSortedMallSites(camPos);
    const burstCount = Math.min(6, sortedMalls.length);
    for (let i = 0; i < burstCount; i++) {
      this.launchMallRocket(sortedMalls[i].site, camPos, sound, allowAudio, true);
    }
    this.finaleTimer = 6.0;
  }

  public update(
    dt: number,
    enabled: boolean,
    timeHour: number,
    indoorOrUnderground: boolean,
    camPos: THREE.Vector3,
    sound: SoundEngine,
    allowAudio: boolean,
    allowFlashLights = true,
  ): boolean {
    const isNightWindow = timeHour >= 18.0 || timeHour < 5.0;
    const isMidnightFinale = timeHour >= 23.4 || timeHour < 0.6;
    const shouldLaunch = enabled && (isNightWindow || this.finaleTimer > 0) && !indoorOrUnderground;

    if (indoorOrUnderground || !enabled) {
      this.group.visible = false;
      this.flashes[0].light.visible = false;
      this.flashes[1].light.visible = false;
      this.flashes[2].light.visible = false;
      return false;
    }

    this.time += dt;
    this.group.visible = true;

    if (this.finaleTimer > 0) {
      this.finaleTimer = Math.max(0, this.finaleTimer - dt);
    }

    // Schedule alternating / synchronized volleys over Petronas Twin Towers and Merdeka 118
    if (shouldLaunch) {
      const finale = isMidnightFinale || this.finaleTimer > 0;
      this.launchTimer -= dt;
      if (this.launchTimer <= 0) {
        const volley = finale ? 2 : Math.random() < 0.35 ? 2 : 1;
        for (let v = 0; v < volley; v++) {
          const siteIdx: 0 | 1 = volley === 2 ? (v === 0 ? 0 : 1) : Math.random() < 0.5 ? 0 : 1;
          this.launchRocket(siteIdx, camPos, sound, allowAudio, finale);
        }
        this.launchTimer = finale
          ? 0.5 + Math.random() * 0.45
          : 1.05 + Math.random() * 1.15;
      }

      // Dedicated Mall Rooftop Firework Event — rotates continuously across every KL mall (prioritizing nearest malls!)
      if (this.mallSites.length > 0) {
        this.mallLaunchTimer -= dt;
        if (this.mallLaunchTimer <= 0) {
          const sorted = this.getSortedMallSites(camPos);
          const nearPool = sorted.filter((e) => e.dist < 420);
          const activePool = nearPool.length > 0 ? nearPool.slice(0, 6) : sorted.slice(0, 4);
          const mallShots = finale ? Math.min(3, activePool.length) : 1;
          for (let s = 0; s < mallShots; s++) {
            const pick = activePool[(this.mallRoundRobin + s) % activePool.length].site;
            this.launchMallRocket(pick, camPos, sound, allowAudio, finale);
          }
          // Periodically fire from outer/distant malls so the whole KL skyline sparkles!
          if (sorted.length > activePool.length && Math.random() < 0.45) {
            const farIdx = activePool.length + (this.mallRoundRobin % (sorted.length - activePool.length));
            this.launchMallRocket(sorted[farIdx].site, camPos, sound, false, finale);
          }
          this.mallRoundRobin = (this.mallRoundRobin + mallShots) % Math.max(1, this.mallSites.length);
          this.mallLaunchTimer = finale
            ? 0.65 + Math.random() * 0.45
            : 1.2 + Math.random() * 0.9;
        }
      }
    }

    // Update rising rocket shells & leave glowing golden ascent sparks
    let anyActive = shouldLaunch;
    for (let i = 0; i < this.rockets.length; i++) {
      const r = this.rockets[i];
      if (!r.active) continue;
      anyActive = true;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.vy -= 14 * dt;
      r.trailTimer -= dt;

      if (r.trailTimer <= 0) {
        r.trailTimer = 0.025;
        this.spawnParticle(
          r.x, r.y, r.z,
          (Math.random() - 0.5) * 2.5,
          -4 - Math.random() * 3,
          (Math.random() - 0.5) * 2.5,
          1.0, 0.85, 0.42,
          0.38 + Math.random() * 0.16,
          2.2,
          0.2,
        );
      }

      if (r.y >= r.targetY || r.vy <= 4) {
        this.detonateRocket(r, camPos, sound, allowAudio);
      }
    }

    // Decay crown flash lights (disabled completely on Low graphics preset to save light passes)
    for (let i = 0; i < this.flashes.length; i++) {
      const f = this.flashes[i];
      if (!allowFlashLights) {
        f.intensity = 0;
        f.light.visible = false;
        continue;
      }
      if (f.intensity > 0.05) {
        f.intensity = Math.max(0, f.intensity - dt * 6.5);
        f.light.intensity = f.intensity;
        f.light.visible = f.intensity > 0.08;
      } else {
        f.light.visible = false;
      }
    }

    // Update all burst particles in-place (zero allocations)
    let aliveCount = 0;
    const t = this.time;
    for (let i = 0; i < this.maxParticles; i++) {
      if (this.age[i] >= this.life[i]) continue;
      aliveCount++;
      this.age[i] += dt;
      const u = this.age[i] / this.life[i];
      const i3 = i * 3;

      if (u >= 1) {
        this.positions[i3 + 1] = -9999;
        this.colors[i3] = 0;
        this.colors[i3 + 1] = 0;
        this.colors[i3 + 2] = 0;
        continue;
      }

      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vx[i] *= d;
      this.vy[i] = this.vy[i] * d - 16.5 * this.gravityScale[i] * dt;
      this.vz[i] *= d;

      this.positions[i3] += this.vx[i] * dt;
      this.positions[i3 + 1] += this.vy[i] * dt;
      this.positions[i3 + 2] += this.vz[i] * dt;

      // Smooth glow fade + festive crackle twinkle near end of life
      const fade = (1 - u) * (1 - u * 0.4);
      const twinkle = u > 0.55 ? 0.65 + 0.35 * Math.sin(t * 36 + this.twinklePhase[i]) : 1;
      const bright = fade * twinkle * (u < 0.12 ? 1.35 : 1.0);

      this.colors[i3] = Math.min(1.5, this.baseR[i] * bright);
      this.colors[i3 + 1] = Math.min(1.5, this.baseG[i] * bright);
      this.colors[i3 + 2] = Math.min(1.5, this.baseB[i] * bright);
    }

    if (aliveCount > 0 || this.activeBurstCount > 0) {
      this.posAttr.needsUpdate = true;
      this.colAttr.needsUpdate = true;
    }

    this.group.visible = shouldLaunch || aliveCount > 0;
    return shouldLaunch;
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.sparkTex.dispose();
  }
}
