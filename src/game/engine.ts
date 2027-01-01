import * as THREE from 'three';
import {
  ALL_TRANSIT_STATIONS,
  BERJAYA_TS_POS,
  CHINESE_KAMPUNG_BOUNDS,
  CHINESE_KAMPUNG_POS,
  CUSTOM_PLOT_DOOR_POS,
  CUSTOM_PLOT_POS,
  ENTERABLE_PORTALS,
  EXCHANGE_106_POS,
  FIRE_STATION_POS,
  GENTING_MIST_X_RANGE,
  HIGHWAY_RAMPS,
  HIGHWAY_RUMBLE_ZONES,
  HIGHWAY_SEGMENTS,
  KLCC_LAKE_BOUNDS,
  KLCC_PARK_BOUNDS,
  KL_FOOTBALL_FIELD_POS,
  KL_TOWER_POS,
  KUEN_CHENG_POS,
  LANDMARK_DESTINATIONS,
  isInsidePahangHighwayCorridor,
  isInsideRiverWater,
  LOT_10_POS,
  MENARA_MAYBANK_POS,
  MENARA_TM_POS,
  MERDEKA_118_POS,
  MISSIONS_LIST,
  MONORAIL_LOOP_BOUNDS,
  OPEN_PARKING_LOT_POS,
  PAVILION_KL_POS,
  OPRUS_SHOWROOM_POS,
  OUTBOUND_ROAD_END,
  PETRONAS_POS,
  PLAZA_TOLS,
  POLICE_STATION_POS,
  RAHMAH_AUTO_POS,
  RING_ROAD_COORD,
  ROAD_COORDS_X,
  ROAD_COORDS_Z,
  ROAD_WIDTH,
  SCHOOL_POS,
  SPEED_BUMPS,
  TAMAN_SUBURBS,
  TRANSIT_LINES,
  TRX_MALL_POS,
  UNDERGROUND_PARKING_RAMPS,
  UNDERGROUND_Y,
  WORLD_HALF_SIZE,
  createCityBuildings,
  getDistrictName,
  getGroundHeightAt,
  getMonorailLoopLength,
  getMonorailLoopPoint,
  getTransitLoopLength,
  getTransitLoopPoint,
  type PlazaTolDef,
  type TransitLineDef,
  type TransitStationDef,
  type UndergroundParkingRampDef,
} from './cityLayout';
import {
  buildBerjayaTimesSquare,
  buildCharacterModel,
  buildDestructibleBuilding,
  buildElevatedStation,
  buildExchange106AndTRX,
  buildFireStation,
  buildHighwayGantry,
  buildInteriorRoom,
  buildKLTower,
  buildLot10,
  buildMalaysianSchool,
  buildMenaraMaybank,
  buildMenaraTM,
  buildMerdeka118,
  buildMonorailCar,
  buildOpenParkingLot,
  buildPalmTree,
  buildPavilionKL,
  buildPetronasTowers,
  buildPlazaTol,
  buildPoliceStation,
  buildRainTree,
  buildSpeedBump,
  buildStreetLamp,
  buildStreetStall,
  buildTamanNeighborhood,
  buildUndergroundParkingRamp,
  buildCherryBlossomTree,
  buildChoiShenStatue,
  buildCNYArch,
  buildCNYLedTexture,
  applyVehicleSoftbodyDeform,
  buildVehicleModel,
  repairVehicleBody,
  type CharacterRig,
  type DestructibleBuildingRig,
  type InteriorRoomRig,
  type LionDanceRig,
  type PlazaTolRig,
  type VehicleRig,
} from './models';
import {
  DEALERSHIPS,
  getDealershipByInteriorId,
  getDealershipModel,
  isDealershipVehicleType,
  type DealershipId,
  type DealershipVehicleType,
} from './dealerships';
import {
  buildDealershipExterior,
  buildDealershipVehicleModel,
  buildShowroomInterior,
} from './dealershipModels';
import { PROPERTY_PLOTS, getPlotDef, getPropertySpec } from './properties';
import { buildPropertyExterior, buildPropertyInterior } from './propertyModels';
import { buildMallOutdoorEvents, type MallBazaarHandle } from './mallEvents';
import {
  buildKLCNYRaceTrack,
  buildRaceShowcaseStage,
  type RaceShowcaseStage,
} from './raceModels';
import { buildKuenChengHighSchool } from './kuenChengSchool';
import { buildChineseKampung, type ChineseKampungBuildResult } from './chineseKampung';
import { buildPahangHighway, type PahangHighwayBuildResult } from './pahangHighway';
import { buildRaubTown, type RaubTownBuildResult } from './raubTown';
import {
  PROTOTYPE_CAR_MAP,
  PROTOTYPE_CARS,
  RACE_TOTAL_LAPS,
  RACE_TRACK_WIDTH,
  getClosestTrackInfo,
  getRaceTrackLength,
  getRaceTrackPoint,
  isInsideRaceTrackComplex,
} from './raceTrack';
import { CNYFireworksShow, type FireworkSite } from './fireworks';
import { buildKlRiverAndMasjidJamek, type KlLandmarksHandle } from './klLandmarks';
import { NyeCountdownEvent } from './nyeEvent';
import { SoundEngine } from './audio';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import { getShopItemsForStore } from './shopCatalog';
import {
  DEFAULT_PLATE_TEXT,
  makeLicensePlateTexture,
  sanitizePlateText,
} from './licensePlate';
import {
  collapseBuildingSlices,
  darkenBuildingSlices,
  disableShadowsRecursively,
  mergeStaticCitySubtree,
  optimizeCharacterMeshCount,
  optimizeVehicleMeshCount,
  restoreBuildingSlices,
  type MergedVertSlice,
} from './cityOptimizer';
import {
  WEAPONS,
  type ActiveShopState,
  type BumperStyle,
  type DealershipUiState,
  type FastHudStats,
  type GamePhase,
  type GraphicsQuality,
  type GraphicsSettings,
  type HudSnapshot,
  type IndicatorMode,
  type InteriorId,
  type LicensePlateStyle,
  type MissionStatus,
  type NyeEventHudState,
  type PerfStats,
  type PropertyPlotState,
  type PropertyType,
  type PrototypeVehicleType,
  type RaceStanding,
  type RaceState,
  type RaceStatus,
  type RadarBlip,
  type RadarSnapshot,
  type RimStyle,
  type SpoilerStyle,
  type TimeOfDay,
  type TrafficMode,
  type TrafficSettings,
  type TransitCameraMode,
  type TransitLineId,
  type TransitRideState,
  type VehicleTuningState,
  type VehicleType,
  type WeaponId,
  type WeatherType,
} from './types';

interface TransitTrainEntity {
  line: TransitLineDef;
  cars: THREE.Group[];
  u: number; // normalized arc-length progress [0, 1) around closed Monorail KL loop
  x: number;
  y: number;
  z: number;
  tangentX: number;
  tangentZ: number;
  yaw: number;
  speed: number;
  dwellTimer: number;
  currentStationIdx: number;
  lastStoppedStationId: string | null;
  underground: boolean;
}

interface VehicleEntity {
  id: number;
  type: VehicleType;
  name: string;
  rig: VehicleRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  hp: number;
  maxHp: number;
  occupiedBy: 'none' | 'civilian' | 'player' | 'police';
  destroyed: boolean;
  aiAxis: 'x' | 'z';
  aiDir: 1 | -1;
  aiLaneOffset: number;
  turnCooldown: number;
  sirenPhase: number;
  officerSpawned: boolean;
  hitFlash: number;
  braking: boolean;
  isHighway: boolean;
  crashCount: number;
  crashCooldown: number;
  smokeTimer: number;
  indicator: IndicatorMode;
  tuning: VehicleTuningState;
  tamanId?: string;
  tamanBounds?: { axis?: 'x' | 'z'; minX: number; maxX: number; roadZ: number };
  densityAllowed: boolean;
  customMaxSpeed?: number;
  customAccel?: number;
  customTurnRate?: number;
  interiorId?: InteriorId | null;
  isPropertyCar?: boolean;
  isRaceAi?: boolean;
  isSideParked?: boolean;
  highwayId?: string;
  hwMinLim?: number;
  hwMaxLim?: number;
  hwCoord?: number;
  tollLane?: 0 | 1 | 2 | 3; // 0: T'nG (-5.4), 1: RFID (-1.9), 2: SmartTAG (+1.9), 3: T'nG (+5.4)
  tollPhase?: 'cruise' | 'approaching' | 'paying' | 'stuck_no_money' | 'passed';
  tollTimer?: number;
  tollActiveId?: string | null;
  isTollLoop?: boolean;
  tollHomePos?: number;
}

interface CharacterEntity {
  id: number;
  kind: 'npc' | 'officer';
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  hp: number;
  alive: boolean;
  panicked: boolean;
  walkPhase: number;
  aiTimer: number;
  fireCooldown: number;
  targetAngle: number;
  deathTimer: number;
  hitFlash: number;
  densityAllowed: boolean;
}

interface DebrisParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
  gravity: number;
  fade: boolean;
  scaleGrow: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  fromPlayer: boolean;
  isRocket: boolean;
  damage: number;
  buildingDamage: number;
}

interface TracerBeam {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface FountainJet {
  mesh: THREE.Mesh;
  baseH: number;
  phase: number;
}

const VEHICLE_NAMES: Record<VehicleType, string[]> = {
  myvi: ['Perodua Myvi RS', 'GR Yaris Hatch'],
  sedan: ['Proton S70', 'Honda Civic FE', 'BMW 330i'],
  coupe: ['Porsche 911 GT3', 'Nissan GT-R'],
  taxi: ['Teksi Bermeter KL', 'Teksi Eksekutif'],
  grab: ['GrabCar · Bezza', 'GrabCar · Vios', 'GrabCar · City'],
  police: ['PDRM Civic Type R'],
  bus: ['Rapid KL · B101', 'Rapid KL · U80'],
  coach: ['Transnasional Express', 'Aeroline KL–PG', 'KKKL Touring Coach'],
  semi: ['Volvo FH16 Container', 'Scania R500 Haulier', 'KL Express Freight'],
  escalade: ['Cadillack Kaileide'],
  hellcat: ['Doge Challenger Heavencat'],
  tacoma: ['Takeno Takoma'],
  gklass: ['Marcidos Denz G-klass'],
  artera: ['Artera Fla-27'],
  saga: ['Praton Saiga'],
  axia: ['Perotiga Axai'],
  myvi_rs: ['Perotiga Myvi'],
  s70: ['Praton s70 contikiller'],
  vios: ['Takeno Vios'],
  city: ['Haneda citi'],
  sertrak29: ['Praton SerTrak 2029'],
  dabest29: ['Perotiga DaBest 2029'],
  genetik30: ['Bafovi Genetik 2030'],
};

const CAR_COLORS = [0xe8edf2, 0xc81e1e, 0x1d4ed8, 0x0f766e, 0x262b33, 0xd97706, 0x64748b, 0x8b1e3f];

// Hard entity pool caps for steady 60 FPS in browser iframes
const MAX_TRAFFIC_CARS = 26;
const MAX_NPCS = 16;
const MAX_VEHICLE_CRASHES = 10;
const BASE_CAMERA_FAR = 180;
const BASE_FOG_NEAR = 68;
const BASE_FOG_FAR = 176;

// Reusable math & color temporaries to avoid per-frame GC allocations
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _vecD = new THREE.Vector3();
const _vecE = new THREE.Vector3();
const _boxA = new THREE.Box3();
const _quatA = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _topCol = new THREE.Color();
const _midCol = new THREE.Color();
const _dummy = new THREE.Object3D();
const _horCol = new THREE.Color();
const _fogCol = new THREE.Color();
const _sunCol = new THREE.Color();
const _hemiT = new THREE.Color();
const _hemiG = new THREE.Color();
const _tmpCol = new THREE.Color();
const _overcastCol = new THREE.Color(0x6d7988);
const _rainGreyCol = new THREE.Color(0x3f4c5e);
const _darkStormCol = new THREE.Color(0x202a38);
const _flashTopCol = new THREE.Color(0xeef6ff);
const _flashFogCol = new THREE.Color(0xdbeafe);

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class KLGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRadarUpdate: (radar: RadarSnapshot) => void;
  private onFastHudUpdate?: (stats: FastHudStats) => void;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private sound = new SoundEngine();
  private radioPlaying = false;

  private clock = new THREE.Clock();
  private rafId = 0;
  private disposed = false;
  private hudAccum = 0;
  private radarAccum = 0;
  private fastHudAccum = 0;
  private buildingMergedSlices = new Map<object, MergedVertSlice[]>();

  // Lighting & Atmosphere (single DirectionalLight + HemisphereLight, no shadows)
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyDome!: THREE.Mesh;
  private skyMat!: THREE.ShaderMaterial;
  private fog!: THREE.Fog;
  private timeOfDay: TimeOfDay = 'sunset';
  private timeHour = 17.75; // Live 24h solar clock (0..24)
  private weather: WeatherType = 'clear';
  private timelapseRunning = true;
  private fireworks!: CNYFireworksShow;
  private fireworksEnabled = true;
  private fireworksActive = false;
  private timelapseSpeed = 12; // 1 = real-ish slow drift, 12 = lively, 60 = fast timelapse
  private sunOffset = new THREE.Vector3(115, 74, -65);
  private rainLines: THREE.LineSegments | null = null;
  private rainPositions: Float32Array | null = null;
  private rainDropSeeds: Float32Array | null = null;
  private rainMat: THREE.LineBasicMaterial | null = null;
  private lightningTimer = 6;
  private lightningFlash = 0;
  private roadMats: THREE.MeshStandardMaterial[] = [];
  private signalTimer = 0;
  private signalBlinkOn = false;
  private timelapseAccum = 0;
  private lastEmI = -1;
  private lastLampI = -1;
  private stationLights: THREE.PointLight[] = [];
  private cachedRadarBuildings: RadarSnapshot['buildings'] = [];
  private radarBuildingsDirty = true;
  private emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  private streetLampMats: THREE.MeshStandardMaterial[] = [];
  private streetLampPoolMat: THREE.MeshBasicMaterial | null = null;
  private streetLampBulbInst: THREE.InstancedMesh | null = null;
  private streetLampPoolInst: THREE.InstancedMesh | null = null;
  private playerHeadlightRig: THREE.Group | null = null;
  private playerHeadlightBeamMat: THREE.MeshBasicMaterial | null = null;
  private trafficHeadlightInst: THREE.InstancedMesh | null = null;
  private trafficHeadlightMat: THREE.MeshBasicMaterial | null = null;
  private lastHeadlightStrength = -1;
  private lastInteriorLightingActive = false;
  private buildingLanternInst: THREE.InstancedMesh | null = null;
  private buildingLanternCapInst: THREE.InstancedMesh | null = null;
  private buildingLanternTasselInst: THREE.InstancedMesh | null = null;
  private streetLanternInst: THREE.InstancedMesh | null = null;
  private streetLanternCapInst: THREE.InstancedMesh | null = null;
  private buildingLanternRanges = new Map<DestructibleBuildingRig, [number, number]>();

  // World
  private buildings: DestructibleBuildingRig[] = [];
  private collapsingBuildings: DestructibleBuildingRig[] = [];
  private vehicles: VehicleEntity[] = [];
  private npcs: CharacterEntity[] = [];
  private debris: DebrisParticle[] = [];
  private projectiles: ProjectileEntity[] = [];
  private tracers: TracerBeam[] = [];
  private fountains: FountainJet[] = [];
  private nextId = 1;
  private tollRigs: Array<{ def: PlazaTolDef; rig: PlazaTolRig }> = [];
  private playerTollChimeCooldown = 0;

  // Player state
  private phase: GamePhase = 'title';
  private playerRig!: CharacterRig;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 18;
  private playerVy = 0;
  private playerYaw = Math.PI; // Facing north toward Petronas Twin Towers!
  private playerGrounded = true;
  private playerWalkPhase = 0;
  private playerHealth = 100;
  private playerMaxHealth = 100;
  private playerArmor = 60;
  private playerMaxArmor = 100;
  private cash = 1250;
  private activeVehicle: VehicleEntity | null = null;
  private vehicleCamMode: 'chase' | 'far' | 'cockpit' = 'chase';
  private cockpitYawOffset = 0;
  private cockpitPitchOffset = -0.14;
  private cockpitLight: THREE.PointLight | null = null;

  // Weapons (defaults to 'none' so players won't accidentally shoot civilians!)
  private currentWeapon: WeaponId = 'none';
  private ammo: Record<WeaponId, number> = {
    none: 0,
    pistol: WEAPONS.pistol.magSize,
    rifle: WEAPONS.rifle.magSize,
    rpg: WEAPONS.rpg.magSize,
  };
  private fireCooldown = 0;
  private reloadTimer = 0;
  private muzzleFlashMesh!: THREE.Mesh;
  private muzzleFlashTimer = 0;

  // Wanted System
  private wantedHeatTotal = 0; // 0 .. 500 (every 100 = 1 star)
  private wantedStars = 0;
  private timeSinceCrime = 0;
  private timeSinceSeenByPolice = 0;
  private policeSpawnTimer = 0;
  private crimeBanner: string | null = null;
  private crimeBannerTimer = 0;

  // Malaysian Speed Bump (Bonggol) & Highway Red Rumble Strip feedback
  private bumpCooldown = 0;
  private lastRumbleBarKey = '';
  private vehicleBumpOffsetY = 0;
  private vehicleBumpPitch = 0;

  // Stats
  private stats = {
    buildingsDestroyed: 0,
    carsStolen: 0,
    npcsHit: 0,
    policeEliminated: 0,
  };
  private bustedReason: string | null = null;
  private trafficMode: TrafficMode = 'jam';
  private trafficSettings: TrafficSettings = {
    density: 1.0,
    speedMultiplier: 1.0,
    pedestrianDensity: 1.0,
    policeEnabled: true,
    undergroundParkingTraffic: true,
    highwayOverride: 'auto',
  };
  private graphicsSettings: GraphicsSettings = {
    quality: 'low',
    pixelRatio: 1.0,
    shadows: false,
    viewDistance: BASE_CAMERA_FAR,
    lanternsVisible: true,
    rainVisible: true,
    showFps: true,
  };
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private frameMs = 16;
  private frameMsAccum = 0;
  private cullAccum = 0;
  private envMapTex: THREE.Texture | null = null;
  private perfStats: PerfStats = {
    fps: 60,
    frameMs: 16,
    drawCalls: 0,
    triangles: 0,
    renderedVehicles: 0,
    isSoftwareGl: false,
  };
  private paused = false;
  private hornCooldown = 0;

  // Bird's-Eye Aerial View
  private birdsEye = false;
  private birdsEyePos = new THREE.Vector3(0, 0, 0);
  private birdsEyeHeight = 320;
  private birdsEyeYaw = 0;
  private baseFogNear = BASE_FOG_NEAR;
  private baseFogFar = BASE_FOG_FAR;

  // Enterable Malls & Skyscraper Skydeck
  private insideInterior: InteriorId | null = null;
  private currentMallFloor = 0;
  private currentMallStoreName: string | null = null;
  private activeShop: ActiveShopState | null = null;
  private activeOutdoorStallId: string | null = null;
  private shopMenuOpen = false;
  private ownedShopItems: Record<string, number> = {};
  private klLandmarks: KlLandmarksHandle | null = null;
  private nyeEvent: NyeCountdownEvent | null = null;
  private chineseKampung: ChineseKampungBuildResult | null = null;
  private pahangHighway: PahangHighwayBuildResult | null = null;
  private raubTown: RaubTownBuildResult | null = null;
  private klZoneObjects: THREE.Object3D[] = [];
  private klZoneVisible = true;
  private nyeHudState: NyeEventHudState | null = null;
  private savedOutsidePos = { x: 0, y: 0, z: 18, yaw: Math.PI };
  private interiors: Partial<Record<InteriorId, InteriorRoomRig>> = {};
  private parkingCarsSpawned = false;
  private contextLost = false;
  private portalBeacons: Array<{ id: InteriorId; group: THREE.Group; ring: THREE.Mesh }> = [];
  private showroomState: DealershipUiState | null = null;
  private showroomTurntables: Partial<Record<DealershipId, THREE.Group>> = {};
  private showroomPreviewRig: VehicleRig | null = null;
  private showroomOrbitYaw = 0.62;
  private showroomOrbitPitch = 0.24;
  private showroomOrbitAuto = true;
  private customProperty: PropertyType = 'empty';
  private propertyMenuOpen = false;
  private activePlotId = 0;
  private propertyPlots: PropertyPlotState[] = PROPERTY_PLOTS.map((p) => ({
    id: p.id,
    name: p.name,
    district: p.district,
    x: p.x,
    z: p.z,
    price: p.price,
    owned: p.defaultOwned,
    builtType: 'empty',
    gateOpen: false,
  }));
  private propertyExteriorGroup: THREE.Group | null = null;
  private propertyPlotBeacon: THREE.Group | null = null;
  private propertyPlotGroups: Array<THREE.Group | null> = PROPERTY_PLOTS.map(() => null);
  private propertyPlotBeacons: Array<THREE.Group | null> = PROPERTY_PLOTS.map(() => null);
  private propertyPlotVehicles: Array<VehicleEntity[]> = PROPERTY_PLOTS.map(() => []);
  private propertyVehicles: VehicleEntity[] = [];
  private mallEvents: MallBazaarHandle | null = null;
  private aiSolidTick = false;
  private driveThrottleSmooth = 0;
  private driveSteerSmooth = 0;
  private driveBodyRoll = 0;
  private driveBodyPitch = 0;
  private driveRoadPitch = 0;
  private driveGear = 1;
  private activeParkingMall: { name: string; exitX: number; exitZ: number; exitYaw: number } | null = null;
  private pendingRampEntry: UndergroundParkingRampDef | null = null;

  // Mobile Touch Control Input (independent analog joystick + multi-touch buttons)
  private touchInput = {
    gas: false,
    brake: false,
    left: false,
    right: false,
    nitro: false,
    handbrake: false,
    sprint: false,
    moveX: 0,
    moveY: 0,
  };
  private isTouchLooking = false;
  private touchLookCooldown = 0; // Wait ~2s after touch-look release before recentering behind car
  private camLookVelYaw = 0;
  private camLookVelPitch = 0;

  // KL CNY Circuit Race Engine
  private raceStatus: RaceStatus | null = null;
  private raceMode: 'ai' | 'solo' = 'ai';
  private raceSelectedCar: PrototypeVehicleType = 'sertrak29';
  private racePlayerCar: VehicleEntity | null = null;
  private raceAiRivals: Array<{
    vehicle: VehicleEntity;
    u: number;
    lap: number;
    laneOffset: number;
    baseSpeed: number;
    finished: boolean;
    finishTimeMs: number | null;
  }> = [];
  private raceLap = 1;
  private racePlayerProgress = 0;
  private raceLastU = 0.06;
  private raceElapsedMs = 0;
  private raceLapStartMs = 0;
  private raceBestLapMs: number | null = null;
  private raceCountdown = 3;
  private raceCountdownTimer = 0;
  private raceWrongWay = false;
  private racePlayerFinished = false;
  private racePlayerFinishMs: number | null = null;
  private raceStandings: RaceStanding[] = [];
  private raceSavedPos = { x: 0, y: 0, z: 18, yaw: Math.PI };
  private raceShowcase: RaceShowcaseStage | null = null;
  private raceShowcaseOrbitYaw = 0;
  private raceShowcaseOrbitPitch = 0.24;
  private raceShowcaseAutoOrbit = true;

  // Missions
  private activeMission: MissionStatus | null = null;
  private completedMissions: string[] = [];
  private missionToast: string | null = null;
  private missionToastTimer = 0;
  private missionBeaconGroup!: THREE.Group;
  private missionBeaconRing!: THREE.Mesh;
  private missionFlags = {
    startBuildingsDestroyed: 0,
    hitHighwaySpeed: false,
    stoleHartamasCar: false,
    gotMerdekaVault: false,
  };

  // Rideable KL LRT / MRT Rail Network
  private transitTrains: TransitTrainEntity[] = [];
  private ridingTrain: TransitTrainEntity | null = null;
  private transitAnnouncementEn = '';
  private transitCamMode: TransitCameraMode = 'exterior';
  private transitLookYaw = 0;
  private transitLookPitch = 0;
  private transitCamSnap = false;
  private insideStation: TransitStationDef | null = null;

  // Animated Underground Mall Parking Ramp Vehicles
  private parkingRampCars: Array<{
    ramp: UndergroundParkingRampDef;
    rig: VehicleRig;
    phase: number;
    entering: boolean;
    speed: number;
  }> = [];

  // Camera
  private camYaw = Math.PI;
  private camPitch = 0.24;
  private camDistanceMode = 0; // 0=normal, 1=far, 2=close
  private camShake = 0;
  private titleAngle = 0;
  private currentCamPos = new THREE.Vector3(0, 26, 58);
  private currentLookAt = new THREE.Vector3(0, 24, -120);

  // Input
  private keys = new Set<string>();
  private mouseDown = false;
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Shared particle geometries/materials
  private cubeGeo = new THREE.BoxGeometry(1, 1, 1);
  private smokeGeo = new THREE.IcosahedronGeometry(1, 0);
  private fireMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.9 });
  private smokeMat = new THREE.MeshLambertMaterial({ color: 0x3b3a3a, transparent: true, opacity: 0.72 });
  private blackSmokeMat = new THREE.MeshLambertMaterial({ color: 0x111111, transparent: true, opacity: 0.88 });
  private debrisConcreteMat = new THREE.MeshStandardMaterial({ color: 0x76726c, roughness: 0.92 });
  private debrisGlassMat = new THREE.MeshStandardMaterial({ color: 0x8cc9d9, metalness: 0.7, roughness: 0.15 });
  private bloodMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c, transparent: true, opacity: 0.85 });

  // Bound event handlers
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleMouseDownBound: (e: MouseEvent) => void;
  private handleMouseUpBound: (e: MouseEvent) => void;
  private handleMouseMoveBound: (e: MouseEvent) => void;
  private handlePointerLockChangeBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;
  private handleWheelBound: (e: WheelEvent) => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    onRadarUpdate: (radar: RadarSnapshot) => void,
    onFastHudUpdate?: (stats: FastHudStats) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onRadarUpdate = onRadarUpdate;
    this.onFastHudUpdate = onFastHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      this.isSoftwareGl = true;
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        preserveDrawingBuffer: false,
      });
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = false;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    // Skip expensive PMREM environment sampling inside browser iframes
    this.envMapTex = null;
    this.scene.environment = null;

    this.perfStats.isSoftwareGl = this.isSoftwareGl;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.5, BASE_CAMERA_FAR);

    this.textures = createProceduralTextures(this.renderer);

    this.setupLightingAndSky();
    this.initRainSystem();
    this.fireworks = new CNYFireworksShow(this.isSoftwareGl);
    this.scene.add(this.fireworks.group);
    this.klLandmarks = buildKlRiverAndMasjidJamek();
    this.scene.add(this.klLandmarks.group);
    this.nyeEvent = new NyeCountdownEvent(this.isSoftwareGl);
    this.scene.add(this.nyeEvent.group);
    this.buildWorld();
    // Mount dedicated festive KL CNY Circuit north of the city skyline
    this.scene.add(buildKLCNYRaceTrack());

    // Merge static city buildings, roads, highways & landmarks into minimal batched draw calls (<50 total!)
    const skipStaticSet = new Set<THREE.Object3D>();
    if (this.skyDome) skipStaticSet.add(this.skyDome);
    if (this.rainLines) skipStaticSet.add(this.rainLines);
    if (this.fireworks?.group) skipStaticSet.add(this.fireworks.group);
    if (this.klLandmarks?.group) skipStaticSet.add(this.klLandmarks.group);
    if (this.nyeEvent?.group) skipStaticSet.add(this.nyeEvent.group);
    if (this.missionBeaconGroup) skipStaticSet.add(this.missionBeaconGroup);
    if (this.propertyExteriorGroup) skipStaticSet.add(this.propertyExteriorGroup);
    if (this.propertyPlotBeacon) skipStaticSet.add(this.propertyPlotBeacon);
    this.propertyPlotBeacons.forEach((b) => {
      if (b) skipStaticSet.add(b);
    });
    this.propertyPlotGroups.forEach((g) => {
      if (g) skipStaticSet.add(g);
    });
    if (this.mallEvents?.group) skipStaticSet.add(this.mallEvents.group);
    if (this.chineseKampung?.group) skipStaticSet.add(this.chineseKampung.group);
    if (this.chineseKampung?.dynamicGroup) skipStaticSet.add(this.chineseKampung.dynamicGroup);
    if (this.pahangHighway?.staticGroup) skipStaticSet.add(this.pahangHighway.staticGroup);
    if (this.pahangHighway?.dynamicGroup) skipStaticSet.add(this.pahangHighway.dynamicGroup);
    if (this.raubTown?.staticGroup) skipStaticSet.add(this.raubTown.staticGroup);
    if (this.raubTown?.dynamicGroup) skipStaticSet.add(this.raubTown.dynamicGroup);
    if (this.raceShowcase?.group) skipStaticSet.add(this.raceShowcase.group);
    this.fountains.forEach((f) => skipStaticSet.add(f.mesh));
    this.portalBeacons.forEach((b) => skipStaticSet.add(b.group));
    this.transitTrains.forEach((t) =>
      t.cars.forEach((c) => {
        skipStaticSet.add(c);
        optimizeVehicleMeshCount(c, undefined, true);
      }),
    );
    this.parkingRampCars.forEach((pc) => skipStaticSet.add(pc.rig.group));
    this.buildings.forEach((b) => skipStaticSet.add(b.rubbleGroup));
    this.tollRigs.forEach((t) => t.rig.dynamicObjects.forEach((o) => skipStaticSet.add(o)));

    const buildingOwnerMap = new Map<THREE.Object3D, object>();
    this.buildings.forEach((b) => {
      if (b.def.destructible) {
        buildingOwnerMap.set(b.intactGroup, b);
      }
    });

    const mergeResult = mergeStaticCitySubtree(this.scene, {
      skipObject: (obj) =>
        skipStaticSet.has(obj) ||
        obj === this.sunLight ||
        obj === this.sunLight.target ||
        obj === this.hemiLight,
      getBuildingKey: (obj) => buildingOwnerMap.get(obj) ?? null,
      targetParent: this.scene,
    });
    this.buildingMergedSlices = mergeResult.buildingSlices;
    // Register ALL KL City merged meshes & city-only animated groups for true Zone-Based Culling!
    this.klZoneObjects = [...mergeResult.mergedMeshes];
    if (this.klLandmarks?.group) this.klZoneObjects.push(this.klLandmarks.group);
    if (this.nyeEvent?.group) this.klZoneObjects.push(this.nyeEvent.group);
    if (this.fireworks?.group) this.klZoneObjects.push(this.fireworks.group);
    if (this.mallEvents?.group) this.klZoneObjects.push(this.mallEvents.group);
    if (this.streetLampBulbInst) this.klZoneObjects.push(this.streetLampBulbInst);
    if (this.streetLampPoolInst) this.klZoneObjects.push(this.streetLampPoolInst);
    if (this.buildingLanternInst) this.klZoneObjects.push(this.buildingLanternInst);
    if (this.buildingLanternCapInst) this.klZoneObjects.push(this.buildingLanternCapInst);
    if (this.buildingLanternTasselInst) this.klZoneObjects.push(this.buildingLanternTasselInst);
    if (this.streetLanternInst) this.klZoneObjects.push(this.streetLanternInst);
    if (this.streetLanternCapInst) this.klZoneObjects.push(this.streetLanternCapInst);
    this.fountains.forEach((f) => this.klZoneObjects.push(f.mesh));
    this.portalBeacons.forEach((b) => this.klZoneObjects.push(b.group));
    this.parkingRampCars.forEach((pc) => this.klZoneObjects.push(pc.rig.group));
    this.transitTrains.forEach((t) => t.cars.forEach((c) => this.klZoneObjects.push(c)));
    // Drive merged building windows & neon trims dynamically across the 24h day/night cycle!
    for (let i = 0; i < mergeResult.emissiveMaterials.length; i++) {
      this.emissiveMaterials.push(mergeResult.emissiveMaterials[i]);
    }
    // Per-zone static batching so hiding a distant zone (KL / E8 Highway / Raub) skips 100% of its draw calls!
    if (this.pahangHighway) {
      const phRes = mergeStaticCitySubtree(this.pahangHighway.staticGroup, { targetParent: this.pahangHighway.staticGroup });
      phRes.emissiveMaterials.forEach((m) => this.emissiveMaterials.push(m));
    }
    if (this.raubTown) {
      const rbRes = mergeStaticCitySubtree(this.raubTown.staticGroup, { targetParent: this.raubTown.staticGroup });
      rbRes.emissiveMaterials.forEach((m) => this.emissiveMaterials.push(m));
    }
    if (this.chineseKampung) {
      const savedX = this.chineseKampung.group.position.x;
      const savedZ = this.chineseKampung.group.position.z;
      this.chineseKampung.group.position.set(0, 0, 0);
      const ckRes = mergeStaticCitySubtree(this.chineseKampung.group, {
        skipObject: (o) => o === this.chineseKampung!.dynamicGroup,
        targetParent: this.chineseKampung.group,
      });
      this.chineseKampung.group.position.set(savedX, 0, savedZ);
      ckRes.emissiveMaterials.forEach((m) => this.emissiveMaterials.push(m));
    }
    disableShadowsRecursively(this.scene);

    // Add real glowing headlight beam rig for player's active vehicle + instanced traffic headlight pools
    this.initVehicleHeadlights();
    if (this.trafficHeadlightInst) this.klZoneObjects.push(this.trafficHeadlightInst);

    this.spawnPlayer();
    this.spawnInitialTraffic();
    this.rebuildPropertyVehicles();
    this.spawnInitialNPCs();

    this.applyTimeOfDay('sunset');

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Defer shader compilation to first render if precompile fails
      }
    }

    // Listeners
    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleMouseDownBound = this.onMouseDown.bind(this);
    this.handleMouseUpBound = this.onMouseUp.bind(this);
    this.handleMouseMoveBound = this.onMouseMove.bind(this);
    this.handlePointerLockChangeBound = this.onPointerLockChange.bind(this);
    this.handleContextLostBound = (e) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.handleContextRestoredBound = () => {
      this.contextLost = false;
      if (!this.isSoftwareGl) this.renderer.compile(this.scene, this.camera);
    };
    this.handleWheelBound = (e) => {
      if (this.phase !== 'playing') return;
      if (this.birdsEye) {
        this.birdsEyeHeight = THREE.MathUtils.clamp(this.birdsEyeHeight + e.deltaY * 0.25, 95, 520);
        return;
      }
      if (e.deltaY > 0) this.cycleWeapon(1);
      else if (e.deltaY < 0) this.cycleWeapon(-1);
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDownBound);
    window.addEventListener('mouseup', this.handleMouseUpBound);
    window.addEventListener('mousemove', this.handleMouseMoveBound);
    document.addEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
    this.renderer.domElement.addEventListener('wheel', this.handleWheelBound, { passive: true });

    this.emitHud();
    this.emitRadar();
    this.tick();
  }

  private setupLightingAndSky(): void {
    this.fog = new THREE.Fog(0xd8a679, BASE_FOG_NEAR, BASE_FOG_FAR);
    this.scene.fog = this.fog;

    // Sky gradient dome shader (radius 172 fits strictly inside camera.far = 180)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x1f4f85) },
        midColor: { value: new THREE.Color(0x7c8fa8) },
        horizonColor: { value: new THREE.Color(0xf0b27a) },
      },
      vertexShader: `
        varying vec3 vLocalDir;
        void main() {
          vLocalDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        varying vec3 vLocalDir;
        void main() {
          float h = normalize(vLocalDir).y;
          float t1 = smoothstep(-0.05, 0.25, h);
          float t2 = smoothstep(0.22, 0.85, h);
          vec3 col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(172, 16, 10), this.skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Single HemisphereLight + single DirectionalLight without shadow maps
    this.hemiLight = new THREE.HemisphereLight(0xffdcb8, 0x3b4958, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffd29e, 2.35);
    this.sunLight.position.set(110, 95, -60);
    this.sunLight.castShadow = false;
    this.sunLight.shadow.mapSize.set(512, 512);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.camera.left = -52;
    this.sunLight.shadow.camera.right = 52;
    this.sunLight.shadow.camera.top = 52;
    this.sunLight.shadow.camera.bottom = -52;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  private initRainSystem(): void {
    const count = 560;
    const positions = new Float32Array(count * 6);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const rx = (Math.random() - 0.5) * 95;
      const ry = Math.random() * 44;
      const rz = (Math.random() - 0.5) * 95;
      const spd = 28 + Math.random() * 14;
      seeds[i * 4] = rx;
      seeds[i * 4 + 1] = ry;
      seeds[i * 4 + 2] = rz;
      seeds[i * 4 + 3] = spd;
      const idx = i * 6;
      positions[idx] = rx;
      positions[idx + 1] = ry;
      positions[idx + 2] = rz;
      positions[idx + 3] = rx - 0.16;
      positions[idx + 4] = ry - 1.5;
      positions[idx + 5] = rz + 0.08;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xcbe4ff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.visible = false;
    lines.frustumCulled = false;
    this.scene.add(lines);
    this.rainLines = lines;
    this.rainPositions = positions;
    this.rainDropSeeds = seeds;
    this.rainMat = mat;
  }

  public setWeather(w: WeatherType): void {
    this.weather = w;
    this.lightningFlash = 0;
    this.lightningTimer = 3.5 + Math.random() * 4;
    if (this.rainLines) {
      this.rainLines.visible = this.graphicsSettings.rainVisible && (w === 'rain' || w === 'storm');
    }
    const wet = w === 'rain' || w === 'storm';
    this.roadMats.forEach((m) => {
      m.roughness = wet ? 0.34 : 0.86;
      m.metalness = wet ? 0.28 : 0.06;
    });
    this.updateTimelapseWeather(0);
    const label = w === 'clear' ? 'Clear Skies' : w === 'cloudy' ? 'Tropical Overcast' : w === 'rain' ? 'Heavy KL Rain' : 'Thunderstorm';
    this.crimeBanner = `Weather · ${label}`;
    this.crimeBannerTimer = 1.6;
    this.emitHud();
  }

  public toggleTimelapse(): void {
    this.timelapseRunning = !this.timelapseRunning;
    this.emitHud();
  }

  public setTimelapseSpeed(spd: number): void {
    this.timelapseSpeed = spd;
    this.emitHud();
  }

  public setTimeHour(hour: number): void {
    this.timeHour = ((hour % 24) + 24) % 24;
    this.updateTimelapseWeather(0);
    this.emitHud();
  }

  public toggleFireworks(): void {
    this.fireworksEnabled = !this.fireworksEnabled;
    if (!this.fireworksEnabled) {
      this.fireworksActive = false;
    }
    this.emitHud();
  }

  public triggerMidnightFireworks(): void {
    this.sound.unlock();
    this.fireworksEnabled = true;
    this.weather = 'clear';
    this.setTimeHour(0.0);
    if (this.insideInterior) {
      this.exitInterior();
    }
    if (this.insideStation) {
      this.exitUndergroundOrTrain();
    }
    this.fireworks.triggerSalvo(this.camera.position, this.sound, !this.sound.isMuted());
    this.crimeBanner = 'CNY 2027 Fireworks erupting over every KL Mall, Petronas & Merdeka 118!';
    this.crimeBannerTimer = 4.0;
    this.emitHud();
  }

  public jumpToNyeCountdown(): void {
    this.sound.unlock();
    if (this.insideInterior) this.exitInterior();
    if (this.insideStation || this.ridingTrain) this.exitUndergroundOrTrain();
    if (this.activeVehicle) {
      this.activeVehicle.occupiedBy = 'none';
      this.activeVehicle = null;
      this.playerRig.group.visible = true;
    }
    this.weather = 'clear';
    this.setTimeHour(19.5); // Warm festive lantern evening!
    this.playerX = KL_FOOTBALL_FIELD_POS.x;
    this.playerZ = KL_FOOTBALL_FIELD_POS.z - 22; // north entrance facing lion dance stage & CNY bazaar
    this.playerY = 0;
    this.playerYaw = 0;
    this.camYaw = Math.PI;
    this.camPitch = 0.16;
    this.crimeBanner = 'KL Football Field · 恭喜发财 CNY 2027 Festival & Bazaar!';
    this.crimeBannerTimer = 4.5;
    this.emitHud();
  }

  public triggerNyeMidnight(): void {
    this.sound.unlock();
    if (this.insideInterior) this.exitInterior();
    if (this.insideStation || this.ridingTrain) this.exitUndergroundOrTrain();
    this.weather = 'clear';
    this.fireworksEnabled = true;
    this.setTimeHour(20.5); // Vibrant lantern night sky!
    this.playerX = KL_FOOTBALL_FIELD_POS.x;
    this.playerZ = KL_FOOTBALL_FIELD_POS.z - 16;
    this.playerY = 0;
    this.playerYaw = 0;
    this.camYaw = Math.PI;
    this.camPitch = -0.14;
    this.nyeEvent?.triggerMidnightShowcase(this.sound, !this.sound.isMuted(), this.camera.position);
    this.fireworks.triggerSalvo(this.camera.position, this.sound, !this.sound.isMuted());
    this.crimeBanner = '恭喜发财 · CNY 2027 Fireworks over KL Football Field!';
    this.crimeBannerTimer = 6.0;
    this.emitHud();
  }

  private updateTimelapseWeather(dt: number): void {
    if (this.timelapseRunning && !this.paused && this.phase !== 'title') {
      // At 12x speed, 1 full 24h cycle takes ~2 minutes
      this.timeHour = (this.timeHour + (dt * this.timelapseSpeed) / 60) % 24;
    }

    const h = this.timeHour;
    const isDay = h >= 7.5 && h <= 16.5;
    const isNight = h < 5.6 || h > 19.3;
    this.timeOfDay = isDay ? 'day' : isNight ? 'night' : 'sunset';

    // Bright studio lighting override inside Dealerships & indoor malls so cars/interiors never look dark!
    const isStudioIndoor =
      !!this.showroomState ||
      (!!this.insideInterior &&
        this.insideInterior !== 'merdeka_deck');
    if (isStudioIndoor) {
      this.sunLight.color.setHex(0xffffff);
      this.sunLight.intensity = 2.25;
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0x94a3b8);
      this.hemiLight.intensity = 1.55;
      this.renderer.toneMappingExposure = 1.18;
      this.fog.near = 65;
      this.fog.far = 260;
      this.lastInteriorLightingActive = true;
      // Keep headlights bright inside underground parking!
      if (this.playerHeadlightBeamMat) {
        this.playerHeadlightBeamMat.opacity = this.insideInterior === 'pavilion_parking' || this.insideInterior === 'property_park_tower' ? 0.42 : 0.12;
      }
      return;
    }
    const justExitedIndoor = this.lastInteriorLightingActive;
    this.lastInteriorLightingActive = false;

    // Brighter, well-balanced 24h KL lighting curve (no pitch-black building sides without rimLight!)
    const keys = [
      { h: 0, top: 0x0b162c, mid: 0x1a2e4f, hor: 0x2c4060, fog: 0x17243b, fogD: 0.00145, sunC: 0x9ec0f0, sunI: 1.05, hemiT: 0x5c7eb0, hemiG: 0x263246, hemiI: 0.92, exp: 1.24, em: 1.25, lamp: 2.25 },
      { h: 5.5, top: 0x16294b, mid: 0x455c88, hor: 0xa8766a, fog: 0x525268, fogD: 0.0014, sunC: 0xffc098, sunI: 1.35, hemiT: 0x8ea4cc, hemiG: 0x354052, hemiI: 0.98, exp: 1.18, em: 0.92, lamp: 1.65 },
      { h: 7.5, top: 0x2b70bc, mid: 0x86bae4, hor: 0xf4d2ae, fog: 0xd0dde8, fogD: 0.00118, sunC: 0xffe8c7, sunI: 2.2, hemiT: 0xcfe6ff, hemiG: 0x626862, hemiI: 1.08, exp: 1.08, em: 0.3, lamp: 0.35 },
      { h: 12.5, top: 0x2d7fd0, mid: 0x94c6ee, hor: 0xe2eff9, fog: 0xd3e6f5, fogD: 0.00105, sunC: 0xfff8ec, sunI: 2.6, hemiT: 0xd6ebff, hemiG: 0x6e6d63, hemiI: 1.18, exp: 1.06, em: 0.16, lamp: 0.12 },
      { h: 16.5, top: 0x2a6cb2, mid: 0x8cb3d4, hor: 0xf0d7b5, fog: 0xd8d2bf, fogD: 0.00116, sunC: 0xffe5bd, sunI: 2.35, hemiT: 0xeee2d2, hemiG: 0x5c5d58, hemiI: 1.08, exp: 1.08, em: 0.36, lamp: 0.48 },
      { h: 18.0, top: 0x255388, mid: 0x9586a2, hor: 0xf5b67c, fog: 0xdca983, fogD: 0.00128, sunC: 0xffcf96, sunI: 2.25, hemiT: 0xffdcb8, hemiG: 0x455066, hemiI: 1.05, exp: 1.14, em: 0.72, lamp: 1.35 },
      { h: 19.3, top: 0x102242, mid: 0x33446c, hor: 0x7e5a70, fog: 0x353c56, fogD: 0.00142, sunC: 0xa2bce8, sunI: 1.2, hemiT: 0x657eb0, hemiG: 0x2b3548, hemiI: 0.94, exp: 1.2, em: 1.08, lamp: 1.95 },
      { h: 24, top: 0x0b162c, mid: 0x1a2e4f, hor: 0x2c4060, fog: 0x17243b, fogD: 0.00145, sunC: 0x9ec0f0, sunI: 1.05, hemiT: 0x5c7eb0, hemiG: 0x263246, hemiI: 0.92, exp: 1.24, em: 1.25, lamp: 2.25 },
    ];

    let a = keys[0];
    let b = keys[1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (h >= keys[i].h && h <= keys[i + 1].h) {
        a = keys[i];
        b = keys[i + 1];
        break;
      }
    }
    // Throttle heavy sky/material updates to ~8 Hz when idle (instant when lightning/jump dt===0)
    const isLightning = this.weather === 'storm' || this.lightningFlash > 0;
    this.timelapseAccum += dt;
    const doSky = dt === 0 || justExitedIndoor || isLightning || this.timelapseAccum >= 0.12;
    if (doSky) {
      this.timelapseAccum = 0;

      const t = b.h > a.h ? (h - a.h) / (b.h - a.h) : 0;

      _topCol.setHex(a.top).lerp(_tmpCol.setHex(b.top), t);
      _midCol.setHex(a.mid).lerp(_tmpCol.setHex(b.mid), t);
      _horCol.setHex(a.hor).lerp(_tmpCol.setHex(b.hor), t);
      _fogCol.setHex(a.fog).lerp(_tmpCol.setHex(b.fog), t);
      _sunCol.setHex(a.sunC).lerp(_tmpCol.setHex(b.sunC), t);
      _hemiT.setHex(a.hemiT).lerp(_tmpCol.setHex(b.hemiT), t);
      _hemiG.setHex(a.hemiG).lerp(_tmpCol.setHex(b.hemiG), t);

      let sunI = THREE.MathUtils.lerp(a.sunI, b.sunI, t);
      let hemiI = THREE.MathUtils.lerp(a.hemiI, b.hemiI, t);
      let fogD = THREE.MathUtils.lerp(a.fogD, b.fogD, t);
      let emI = THREE.MathUtils.lerp(a.em, b.em, t);
      let lampI = THREE.MathUtils.lerp(a.lamp, b.lamp, t);
      const exp = THREE.MathUtils.lerp(a.exp, b.exp, t);

      // Weather overcast modulation
      if (this.weather === 'cloudy') {
        _topCol.lerp(_overcastCol, 0.45);
        _midCol.lerp(_overcastCol, 0.4);
        _horCol.lerp(_overcastCol, 0.3);
        _fogCol.lerp(_overcastCol, 0.38);
        sunI *= 0.78;
        hemiI = Math.max(hemiI, 0.96);
        fogD *= 1.25;
        lampI = Math.max(lampI, 0.7);
      } else if (this.weather === 'rain') {
        _topCol.lerp(_rainGreyCol, 0.65);
        _midCol.lerp(_rainGreyCol, 0.6);
        _horCol.lerp(_rainGreyCol, 0.52);
        _fogCol.lerp(_rainGreyCol, 0.58);
        sunI *= 0.62;
        hemiI = Math.max(hemiI * 0.92, 0.88);
        fogD *= 1.55;
        emI = Math.max(emI, 0.88);
        lampI = Math.max(lampI, 1.55);
      } else if (this.weather === 'storm') {
        _topCol.lerp(_darkStormCol, 0.78);
        _midCol.lerp(_darkStormCol, 0.74);
        _horCol.lerp(_darkStormCol, 0.66);
        _fogCol.lerp(_darkStormCol, 0.72);
        sunI *= 0.45;
        hemiI = Math.max(hemiI * 0.82, 0.78);
        fogD *= 1.85;
        emI = Math.max(emI, 1.15);
        lampI = Math.max(lampI, 2.0);

        if (!this.paused && dt > 0) {
          this.lightningTimer -= dt;
          if (this.lightningTimer <= 0) {
            this.lightningFlash = 1.0;
            this.lightningTimer = 4.5 + Math.random() * 6.5;
            if (this.phase === 'playing') this.sound.playThunder();
          }
        }
      }

      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.6);
        const flashAmt = this.lightningFlash * 0.72;
        _topCol.lerp(_flashTopCol, flashAmt);
        _midCol.lerp(_flashTopCol, flashAmt);
        _fogCol.lerp(_flashFogCol, flashAmt * 0.6);
        sunI += this.lightningFlash * 3.6;
        hemiI += this.lightningFlash * 1.4;
      }

      this.skyMat.uniforms.topColor.value.copy(_topCol);
      this.skyMat.uniforms.midColor.value.copy(_midCol);
      this.skyMat.uniforms.horizonColor.value.copy(_horCol);
      this.fog.color.copy(_fogCol);
      const hazeFactor = THREE.MathUtils.clamp((fogD - 0.001) / 0.004, 0, 1);
      this.baseFogNear = THREE.MathUtils.lerp(76, 40, hazeFactor);
      this.baseFogFar = THREE.MathUtils.lerp(BASE_FOG_FAR, 152, hazeFactor);
      if (!this.insideStation && !this.ridingTrain?.underground) {
        if (this.birdsEye) {
          this.fog.near = 280;
          this.fog.far = 980;
        } else {
          this.fog.near = this.baseFogNear;
          this.fog.far = this.baseFogFar;
        }
      }
      this.sunLight.color.copy(_sunCol);
      this.sunLight.intensity = sunI;
      this.hemiLight.color.copy(_hemiT);
      this.hemiLight.groundColor.copy(_hemiG);
      this.hemiLight.intensity = hemiI;
      this.renderer.toneMappingExposure = exp;

      if (Math.abs(emI - this.lastEmI) > 0.015) {
        this.lastEmI = emI;
        for (let i = 0; i < this.emissiveMaterials.length; i++) {
          this.emissiveMaterials[i].emissiveIntensity = emI;
        }
      }
      if (Math.abs(lampI - this.lastLampI) > 0.015) {
        this.lastLampI = lampI;
        for (let i = 0; i < this.streetLampMats.length; i++) {
          this.streetLampMats[i].emissiveIntensity = lampI;
        }
        if (this.streetLampPoolMat) {
          this.streetLampPoolMat.opacity = THREE.MathUtils.clamp((lampI - 0.15) * 0.24, 0.04, 0.46);
        }
        if (this.streetLampBulbInst) {
          const bMat = this.streetLampBulbInst.material as THREE.MeshBasicMaterial;
          const glow = THREE.MathUtils.clamp(lampI / 1.8, 0.28, 1.0);
          bMat.color.setRGB(1.0 * glow, 0.87 * glow, 0.56 * glow);
        }
      }

      // Sync vehicle headlight beam intensity with darkness / rain / storm!
      const hlStrength = THREE.MathUtils.clamp((lampI - 0.1) / 1.4, 0.08, 0.5);
      if (Math.abs(hlStrength - this.lastHeadlightStrength) > 0.02) {
        this.lastHeadlightStrength = hlStrength;
        if (this.playerHeadlightBeamMat) {
          this.playerHeadlightBeamMat.opacity = hlStrength;
        }
        if (this.trafficHeadlightMat) {
          this.trafficHeadlightMat.opacity = hlStrength * 0.72;
        }
      }
    }

    // Solar arc around KL skyline (moon arc at night)
    if (h >= 6 && h <= 18.5) {
      const sunAngle = ((h - 6) / 12.5) * Math.PI;
      this.sunOffset.set(Math.cos(sunAngle) * 145, Math.max(24, Math.sin(sunAngle) * 155), -58);
    } else {
      const nh = h < 6 ? h + 24 : h;
      const moonAngle = ((nh - 18.5) / 11.5) * Math.PI;
      this.sunOffset.set(-Math.cos(moonAngle) * 110, Math.max(35, Math.sin(moonAngle) * 120), 42);
    }

    // Update falling rain streaks centered around the player / camera
    if (this.rainLines && this.rainPositions && this.rainDropSeeds && this.rainMat) {
      const raining =
        this.graphicsSettings.rainVisible &&
        (this.weather === 'rain' || this.weather === 'storm') &&
        !this.insideInterior &&
        !this.insideStation &&
        !this.ridingTrain?.underground;
      this.rainLines.visible = raining;
      if (raining) {
        this.rainMat.opacity = this.weather === 'storm' ? 0.62 : 0.42;
        const cx = this.birdsEye ? this.birdsEyePos.x : this.playerX;
        const cz = this.birdsEye ? this.birdsEyePos.z : this.playerZ;
        const cy = this.birdsEye ? 40 : this.playerY;
        const count = this.rainDropSeeds.length / 4;
        const wind = this.weather === 'storm' ? 7.5 : 2.6;
        const streakLen = this.weather === 'storm' ? 2.2 : 1.5;
        for (let i = 0; i < count; i++) {
          let ry = this.rainDropSeeds[i * 4 + 1] - this.rainDropSeeds[i * 4 + 3] * dt;
          let rx = this.rainDropSeeds[i * 4] - wind * dt;
          if (ry < 0) ry += 44;
          if (rx < -47.5) rx += 95;
          this.rainDropSeeds[i * 4] = rx;
          this.rainDropSeeds[i * 4 + 1] = ry;
          const rz = this.rainDropSeeds[i * 4 + 2];
          const idx = i * 6;
          this.rainPositions[idx] = cx + rx;
          this.rainPositions[idx + 1] = cy + ry;
          this.rainPositions[idx + 2] = cz + rz;
          this.rainPositions[idx + 3] = cx + rx - (wind * 0.06);
          this.rainPositions[idx + 4] = cy + ry - streakLen;
          this.rainPositions[idx + 5] = cz + rz + 0.08;
        }
        (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }
  }

  public applyTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    this.timeHour = tod === 'day' ? 12.5 : tod === 'sunset' ? 17.75 : 22.2;
    this.updateTimelapseWeather(0);
    this.emitHud();
  }

  public cycleTimeOfDay(): void {
    const order: TimeOfDay[] = ['sunset', 'day', 'night'];
    const next = order[(order.indexOf(this.timeOfDay) + 1) % order.length];
    this.applyTimeOfDay(next);
  }

  private buildWorld(): void {
    // Extended tropical valley ground reaching KL + full Karak E8 (3x+) + Federal Route 8 + Raub Town!
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(6200, 3800),
      new THREE.MeshStandardMaterial({ color: 0x3b4d38, roughness: 0.96, metalness: 0.0 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(1850, -0.18, 0);
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Distant Titiwangsa mountain range — strictly outside city buildings (±420) AND KL CNY Circuit!
    const hillMatNear = new THREE.MeshStandardMaterial({ color: 0x2e4533, roughness: 0.96, metalness: 0.0 });
    const hillMatFar = new THREE.MeshStandardMaterial({ color: 0x24382c, roughness: 0.98, metalness: 0.0 });
    const isClearOfStructures = (hx: number, hz: number, rx: number, rz: number): boolean => {
      // Generous padded city square (expanded Greater KL outer buildings span -628..628)
      if (Math.abs(hx) < 710 + rx && Math.abs(hz) < 710 + rz) return false;
      // Generous padded KL CNY Circuit complex (apron spans -270..270, -920..-520)
      if (Math.abs(hx) < 305 + rx && hz > -960 - rz && hz < -490 + rz) return false;
      // Keep the entire eastbound Karak Highway (E8) -> Route 8 -> Bandar Raub -> CNY Kampung corridor clear!
      if (hx > 560 - rx && hx < 4480 + rx && Math.abs(hz) < 280 + rz) return false;
      return true;
    };
    const ridgeRings: Array<{ count: number; baseDist: number; spread: number; mat: THREE.MeshStandardMaterial; hMin: number; hMax: number; rMin: number; rMax: number }> = [
      { count: 28, baseDist: 890, spread: 130, mat: hillMatNear, hMin: 72, hMax: 132, rMin: 110, rMax: 165 },
      { count: 28, baseDist: 1180, spread: 160, mat: hillMatFar, hMin: 120, hMax: 215, rMin: 155, rMax: 235 },
    ];
    let hSeed = 2027;
    const hRand = () => {
      hSeed = (hSeed * 16807) % 2147483647;
      return (hSeed - 1) / 2147483646;
    };
    ridgeRings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + ri * 0.11;
        const rBase = ring.rMin + hRand() * (ring.rMax - ring.rMin);
        const hPeak = ring.hMin + hRand() * (ring.hMax - ring.hMin);
        const scaleX = 1.25 + hRand() * 0.35;
        const scaleZ = 0.95 + hRand() * 0.25;
        const rx = rBase * scaleX;
        const rz = rBase * scaleZ;
        let dist = ring.baseDist + hRand() * ring.spread;
        let hx = Math.cos(a) * dist;
        let hz = Math.sin(a) * dist;
        // Push radially outward until clear of BOTH the city square and the race circuit
        let guard = 0;
        while (!isClearOfStructures(hx, hz, rx, rz) && guard < 12) {
          dist += 95;
          hx = Math.cos(a) * dist;
          hz = Math.sin(a) * dist;
          guard++;
        }
        if (!isClearOfStructures(hx, hz, rx, rz)) continue;
        const hill = new THREE.Mesh(new THREE.ConeGeometry(rBase, hPeak, 9), ring.mat);
        hill.position.set(hx, hPeak * 0.42 - 6, hz);
        hill.scale.set(scaleX, 1, scaleZ);
        hill.rotation.y = hRand() * Math.PI;
        this.scene.add(hill);
      }
    });

    // Sidewalk terrazzo base pad flush inside the outer Perimeter Ring Road (±600) — zero raw concrete stubs!
    const cityPadSize = (RING_ROAD_COORD + ROAD_WIDTH * 0.5 + 3) * 2;
    const sidewalkMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(cityPadSize, cityPadSize),
      new THREE.MeshStandardMaterial({
        map: this.textures.sidewalk,
        roughness: 0.84,
        metalness: 0.05,
      }),
    );
    sidewalkMesh.rotation.x = -Math.PI / 2;
    sidewalkMesh.position.y = 0;
    sidewalkMesh.receiveShadow = true;
    this.scene.add(sidewalkMesh);

    // Roads (offset slightly above sidewalk with polygonOffset to avoid Z-fighting)
    const roadMatH = new THREE.MeshStandardMaterial({
      map: this.textures.roadStripeH,
      roughnessMap: this.textures.asphaltRough,
      roughness: 0.86,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const roadMatV = new THREE.MeshStandardMaterial({
      map: this.textures.roadStripeV,
      roughnessMap: this.textures.asphaltRough,
      roughness: 0.86,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const interMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphalt,
      roughness: 0.86,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    this.roadMats = [interMat];
    const roadLen = 1200;
    ROAD_COORDS_Z.forEach((rz) => {
      const m = roadMatH.clone();
      m.map = this.textures.roadStripeH.clone();
      m.map.needsUpdate = true;
      m.map.repeat.set(roadLen / ROAD_WIDTH, 1);
      this.roadMats.push(m);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(roadLen, ROAD_WIDTH), m);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, 0.03, rz);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    });
    ROAD_COORDS_X.forEach((rx) => {
      if (rx === 0) {
        // Keep KLCC Park & Lake Symphony Fountains completely road-free (no asphalt cutting through the fountain)
        const southMin = -60 + ROAD_WIDTH * 0.5;
        const southMax = roadLen * 0.5;
        const northMin = -roadLen * 0.5;
        const northMax = -120 - ROAD_WIDTH * 0.5;
        const segments: Array<[number, number]> = [
          [southMin, southMax],
          [northMin, northMax],
        ];
        segments.forEach(([zMin, zMax]) => {
          const segLen = zMax - zMin;
          const m = roadMatV.clone();
          m.map = this.textures.roadStripeV.clone();
          m.map.needsUpdate = true;
          m.map.repeat.set(1, segLen / ROAD_WIDTH);
          this.roadMats.push(m);
          const mesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, segLen), m);
          mesh.rotation.x = -Math.PI / 2;
          mesh.position.set(rx, 0.035, (zMin + zMax) * 0.5);
          mesh.receiveShadow = true;
          this.scene.add(mesh);
        });
        return;
      }
      const m = roadMatV.clone();
      m.map = this.textures.roadStripeV.clone();
      m.map.needsUpdate = true;
      m.map.repeat.set(1, roadLen / ROAD_WIDTH);
      this.roadMats.push(m);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, roadLen), m);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(rx, 0.035, 0);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    });

    // Clean intersection patches with zebra crosswalk strips
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
    ROAD_COORDS_X.forEach((rx) => {
      ROAD_COORDS_Z.forEach((rz) => {
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.4, ROAD_WIDTH + 0.4), interMat);
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(rx, 0.045, rz);
        patch.receiveShadow = true;
        this.scene.add(patch);

        // Zebra crosswalks on major central intersections
        if (Math.abs(rx) <= 120 && Math.abs(rz) <= 120) {
          for (let i = -3; i <= 3; i++) {
            if (!(rx === 0 && rz === -120)) {
              const z1 = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.4), stripeMat);
              z1.rotation.x = -Math.PI / 2;
              z1.position.set(rx + i * 2, 0.055, rz + ROAD_WIDTH * 0.5 + 1.4);
              this.scene.add(z1);
            }

            const z2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.95), stripeMat);
            z2.rotation.x = -Math.PI / 2;
            z2.position.set(rx + ROAD_WIDTH * 0.5 + 1.4, 0.055, rz + i * 2);
            this.scene.add(z2);
          }
        }
      });
    });

    // Completed Outer Perimeter Ring Road (±600) seamlessly connecting EVERY dead-end arterial street!
    const ringTotalLen = RING_ROAD_COORD * 2 + ROAD_WIDTH + 0.6;
    [-RING_ROAD_COORD, RING_ROAD_COORD].forEach((rz) => {
      const m = roadMatH.clone();
      m.map = this.textures.roadStripeH.clone();
      m.map.needsUpdate = true;
      m.map.repeat.set(ringTotalLen / ROAD_WIDTH, 1);
      this.roadMats.push(m);
      const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(ringTotalLen, ROAD_WIDTH + 0.6), m);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(0, 0.032, rz);
      rMesh.receiveShadow = true;
      this.scene.add(rMesh);

      // Smooth intersection tie-in caps where every grid street meets the north/south Ring Road
      ROAD_COORDS_X.forEach((rx) => {
        const cap = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.8, ROAD_WIDTH + 0.8), interMat);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(rx, 0.046, rz);
        this.scene.add(cap);
      });
    });
    [-RING_ROAD_COORD, RING_ROAD_COORD].forEach((rx) => {
      const m = roadMatV.clone();
      m.map = this.textures.roadStripeV.clone();
      m.map.needsUpdate = true;
      m.map.repeat.set(1, ringTotalLen / ROAD_WIDTH);
      this.roadMats.push(m);
      const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.6, ringTotalLen), m);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(rx, 0.036, 0);
      rMesh.receiveShadow = true;
      this.scene.add(rMesh);

      // Smooth intersection tie-in caps where every grid street meets the east/west Ring Road
      ROAD_COORDS_Z.forEach((rz) => {
        const cap = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.8, ROAD_WIDTH + 0.8), interMat);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(rx, 0.046, rz);
        this.scene.add(cap);
      });
    });
    // Corner intersection squares at (±600, ±600)
    [-RING_ROAD_COORD, RING_ROAD_COORD].forEach((rx) => {
      [-RING_ROAD_COORD, RING_ROAD_COORD].forEach((rz) => {
        const cornerCap = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 1.2, ROAD_WIDTH + 1.2), interMat);
        cornerCap.rotation.x = -Math.PI / 2;
        cornerCap.position.set(rx, 0.048, rz);
        this.scene.add(cornerCap);
      });
    });

    // Open-world Outbound Interstate Arterial Extensions leading past the Ring Road toward the distant mountains
    const outLen = OUTBOUND_ROAD_END - RING_ROAD_COORD;
    const outSegs: Array<{ axis: 'x' | 'z'; fixed: number; start: number; end: number }> = [
      // (East axis x > 600 is now the dedicated winding Karak Highway E8 -> Raub corridor!)
      { axis: 'x', fixed: 0, start: -OUTBOUND_ROAD_END, end: -RING_ROAD_COORD },      // West -> Klang / Shah Alam
      { axis: 'z', fixed: 0, start: RING_ROAD_COORD, end: OUTBOUND_ROAD_END },        // South -> Seremban / KLIA
      { axis: 'z', fixed: -300, start: -OUTBOUND_ROAD_END, end: -RING_ROAD_COORD },   // North -> Ipoh / Batu Caves (clear of Race Track!)
    ];
    const outerGuardMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.25 });
    outSegs.forEach((seg) => {
      const m = (seg.axis === 'x' ? roadMatH : roadMatV).clone();
      m.map = (seg.axis === 'x' ? this.textures.roadStripeH : this.textures.roadStripeV).clone();
      m.map.needsUpdate = true;
      if (seg.axis === 'x') m.map.repeat.set(outLen / ROAD_WIDTH, 1);
      else m.map.repeat.set(1, outLen / ROAD_WIDTH);
      this.roadMats.push(m);
      const mesh = new THREE.Mesh(
        seg.axis === 'x' ? new THREE.PlaneGeometry(outLen, ROAD_WIDTH) : new THREE.PlaneGeometry(ROAD_WIDTH, outLen),
        m,
      );
      mesh.rotation.x = -Math.PI / 2;
      const mid = (seg.start + seg.end) * 0.5;
      mesh.position.set(seg.axis === 'x' ? mid : seg.fixed, 0.032, seg.axis === 'x' ? seg.fixed : mid);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Clean highway-edge steel guardrails framing outbound open-world roads
      [-1, 1].forEach((side) => {
        const gMesh = new THREE.Mesh(
          seg.axis === 'x' ? new THREE.BoxGeometry(outLen, 0.6, 0.3) : new THREE.BoxGeometry(0.3, 0.6, outLen),
          outerGuardMat,
        );
        gMesh.position.set(
          seg.axis === 'x' ? mid : seg.fixed + side * (ROAD_WIDTH * 0.5 + 0.55),
          0.32,
          seg.axis === 'x' ? seg.fixed + side * (ROAD_WIDTH * 0.5 + 0.55) : mid,
        );
        this.scene.add(gMesh);
      });
    });

    // Subtle concrete curb border edging the outer perimeter of the Ring Road (clean gaps at all 4 outbound openings)
    const ringEdgeCoord = RING_ROAD_COORD + ROAD_WIDTH * 0.5 + 0.6;
    const curbMin = -(RING_ROAD_COORD + ROAD_WIDTH * 0.5 + 1);
    const curbMax = RING_ROAD_COORD + ROAD_WIDTH * 0.5 + 1;
    const gapHalf = ROAD_WIDTH * 0.5 + 0.4;
    const addCurbSpanX = (z: number, a: number, b: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.36, 0.65), outerGuardMat);
      m.position.set((a + b) * 0.5, 0.18, z);
      this.scene.add(m);
    };
    const addCurbSpanZ = (x: number, a: number, b: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, b - a), outerGuardMat);
      m.position.set(x, 0.18, (a + b) * 0.5);
      this.scene.add(m);
    };
    // North (gap at x = -300) & South (gap at x = 0)
    addCurbSpanX(-ringEdgeCoord, curbMin, -300 - gapHalf);
    addCurbSpanX(-ringEdgeCoord, -300 + gapHalf, curbMax);
    addCurbSpanX(ringEdgeCoord, curbMin, -gapHalf);
    addCurbSpanX(ringEdgeCoord, gapHalf, curbMax);
    // West & East (gap at z = 0)
    addCurbSpanZ(-ringEdgeCoord, curbMin, -gapHalf);
    addCurbSpanZ(-ringEdgeCoord, gapHalf, curbMax);
    addCurbSpanZ(ringEdgeCoord, curbMin, -gapHalf);
    addCurbSpanZ(ringEdgeCoord, gapHalf, curbMax);

    // Elevated KL Highways (AKLEH E12, MEX E20, Federal Highway F2) + Concrete Piers + Barriers + Green Gantries
    const hwConcrete = new THREE.MeshStandardMaterial({ map: this.textures.concrete, color: 0xbac0c7, roughness: 0.78 });
    const hwDeckH = new THREE.MeshStandardMaterial({
      map: this.textures.roadStripeH.clone(),
      roughnessMap: this.textures.asphaltRough,
      roughness: 0.85,
    });
    const hwDeckV = new THREE.MeshStandardMaterial({
      map: this.textures.roadStripeV.clone(),
      roughnessMap: this.textures.asphaltRough,
      roughness: 0.85,
    });
    // Helper: subtract [gapStart, gapEnd] intervals from [min, max]
    const subtractIntervals = (
      min: number,
      max: number,
      gaps: Array<[number, number]>,
    ): Array<[number, number]> => {
      let segs: Array<[number, number]> = [[min, max]];
      for (const [g0, g1] of gaps) {
        const next: Array<[number, number]> = [];
        for (const [a, b] of segs) {
          if (g1 <= a || g0 >= b) {
            next.push([a, b]);
          } else {
            if (g0 > a + 0.4) next.push([a, g0]);
            if (g1 < b - 0.4) next.push([g1, b]);
          }
        }
        segs = next;
      }
      return segs;
    };

    // Helper: check if world point (x, z) is inside or within padding of any ramp slope or mergeBox
    const isNearHighwayRamp = (x: number, z: number, pad: number): boolean => {
      for (const r of HIGHWAY_RAMPS) {
        if (r.mergeBox) {
          const m = r.mergeBox;
          if (x >= m.minX - pad && x <= m.maxX + pad && z >= m.minZ - pad && z <= m.maxZ + pad) {
            return true;
          }
        }
        const halfW = r.width * 0.5 + pad;
        const minP = Math.min(r.lowPos, r.highPos) - pad;
        const maxP = Math.max(r.lowPos, r.highPos) + pad;
        if (r.axis === 'x') {
          if (Math.abs(z - r.coord) <= halfW && x >= minP && x <= maxP) return true;
        } else {
          if (Math.abs(x - r.coord) <= halfW && z >= minP && z <= maxP) return true;
        }
      }
      return false;
    };

    const hwRampAsphalt = new THREE.MeshStandardMaterial({
      color: 0x30363f,
      roughnessMap: this.textures.asphaltRough,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const hwEdgeStripeMat = new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      roughness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    HIGHWAY_SEGMENTS.forEach((h) => {
      const len = h.max - h.min;
      const center = (h.min + h.max) * 0.5;
      const slabGeo = h.axis === 'x' ? new THREE.BoxGeometry(len, 1.1, h.width) : new THREE.BoxGeometry(h.width, 1.1, len);
      const slab = new THREE.Mesh(slabGeo, hwConcrete);
      slab.position.set(h.axis === 'x' ? center : h.coord, h.height - 0.55, h.axis === 'x' ? h.coord : center);
      slab.receiveShadow = true;
      this.scene.add(slab);

      const deckMat = (h.axis === 'x' ? hwDeckH : hwDeckV).clone();
      deckMat.map = (h.axis === 'x' ? this.textures.roadStripeH : this.textures.roadStripeV).clone();
      deckMat.map.needsUpdate = true;
      deckMat.polygonOffset = true;
      deckMat.polygonOffsetFactor = -1;
      deckMat.polygonOffsetUnits = -1;
      if (h.axis === 'x') deckMat.map.repeat.set(len / h.width, 1);
      else deckMat.map.repeat.set(1, len / h.width);
      const deck = new THREE.Mesh(
        h.axis === 'x' ? new THREE.PlaneGeometry(len, h.width - 1.2) : new THREE.PlaneGeometry(h.width - 1.2, len),
        deckMat,
      );
      deck.rotation.x = -Math.PI / 2;
      deck.position.set(h.axis === 'x' ? center : h.coord, h.height + 0.03 + (h.axis === 'z' ? 0.004 : 0), h.axis === 'x' ? h.coord : center);
      deck.receiveShadow = true;
      this.scene.add(deck);

      // Segmented Jersey concrete side barriers (open at crossing highways & slip-ramp merge aprons!)
      [-1, 1].forEach((side) => {
        const sideOffset = side * (h.width * 0.5 - 0.35);
        const sideCoord = h.coord + sideOffset;
        const gaps: Array<[number, number]> = [];

        // Open where a perpendicular highway connects past this side edge
        HIGHWAY_SEGMENTS.forEach((o) => {
          if (o.axis === h.axis) return;
          if (o.coord < h.min - 1 || o.coord > h.max + 1) return;
          if (sideCoord >= o.min - 0.5 && sideCoord <= o.max + 0.5) {
            gaps.push([o.coord - (o.width * 0.5 + 0.8), o.coord + (o.width * 0.5 + 0.8)]);
          }
        });

        // Open where a slip-ramp mergeBox joins this side of the highway
        HIGHWAY_RAMPS.forEach((r) => {
          if (!r.mergeBox) return;
          const m = r.mergeBox;
          if (h.axis === 'x') {
            if (sideCoord >= m.minZ - 1.6 && sideCoord <= m.maxZ + 1.6) {
              gaps.push([m.minX - 0.3, m.maxX + 0.3]);
            }
          } else {
            if (sideCoord >= m.minX - 1.6 && sideCoord <= m.maxX + 1.6) {
              gaps.push([m.minZ - 0.3, m.maxZ + 0.3]);
            }
          }
        });

        subtractIntervals(h.min, h.max, gaps).forEach(([a, b]) => {
          const segL = b - a;
          const segC = (a + b) * 0.5;
          const bGeo = h.axis === 'x' ? new THREE.BoxGeometry(segL, 1.15, 0.7) : new THREE.BoxGeometry(0.7, 1.15, segL);
          const bar = new THREE.Mesh(bGeo, hwConcrete);
          bar.position.set(
            h.axis === 'x' ? segC : sideCoord,
            h.height + 0.55,
            h.axis === 'x' ? sideCoord : segC,
          );
          this.scene.add(bar);
        });
      });

      // Segmented center median barrier (open at highway intersections & Plaza Tols)
      const medGaps: Array<[number, number]> = [];
      HIGHWAY_SEGMENTS.forEach((o) => {
        if (o.axis === h.axis) return;
        if (o.coord >= h.min - 1 && o.coord <= h.max + 1 && h.coord >= o.min - 1 && h.coord <= o.max + 1) {
          medGaps.push([o.coord - (o.width * 0.5 + 0.8), o.coord + (o.width * 0.5 + 0.8)]);
        }
      });
      PLAZA_TOLS.forEach((tol) => {
        if (tol.highwayId === h.id) {
          medGaps.push([tol.pos - 11, tol.pos + 11]);
        }
      });
      subtractIntervals(h.min, h.max, medGaps).forEach(([a, b]) => {
        const segL = b - a;
        const segC = (a + b) * 0.5;
        const medGeo = h.axis === 'x' ? new THREE.BoxGeometry(segL, 0.85, 0.5) : new THREE.BoxGeometry(0.5, 0.85, segL);
        const med = new THREE.Mesh(medGeo, hwConcrete);
        med.position.set(h.axis === 'x' ? segC : h.coord, h.height + 0.42, h.axis === 'x' ? h.coord : segC);
        this.scene.add(med);
      });

      // Smart support T-pillars (never blocking roads, ramps, merge aprons, corners, or Plaza Tols)
      // & green overhead Malaysian highway signage gantries
      for (let p = h.min + 18; p <= h.max - 18; p += 42) {
        const px = h.axis === 'x' ? p : h.coord;
        const pz = h.axis === 'x' ? h.coord : p;

        const onCrossRoad =
          (h.axis === 'x' && ROAD_COORDS_X.some((rx) => Math.abs(rx - px) < 9.5)) ||
          (h.axis === 'z' && ROAD_COORDS_Z.some((rz) => Math.abs(rz - pz) < 9.5));

        const atHwCorner = HIGHWAY_SEGMENTS.some((o) => {
          if (o.axis === h.axis) return false;
          return (
            Math.abs(o.coord - p) < 18 &&
            h.coord >= o.min - 18 &&
            h.coord <= o.max + 18
          );
        });

        const nearTol = PLAZA_TOLS.some((tol) => tol.highwayId === h.id && Math.abs(tol.pos - p) < 16);
        const nearRamp = isNearHighwayRamp(px, pz, 11.5);

        if (!onCrossRoad && !atHwCorner && !nearTol && !nearRamp) {
          const pierH = h.height - 1.1;
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, pierH, 10), hwConcrete);
          pier.position.set(px, pierH * 0.5, pz);
          this.scene.add(pier);

          const capGeo =
            h.axis === 'x'
              ? new THREE.BoxGeometry(2.1, 0.7, h.width * 0.58)
              : new THREE.BoxGeometry(h.width * 0.58, 0.7, 2.1);
          const cap = new THREE.Mesh(capGeo, hwConcrete);
          cap.position.set(px, h.height - 1.25, pz);
          this.scene.add(cap);
        }

        if (Math.abs(p) % 126 < 42 && !atHwCorner && !nearTol && !nearRamp) {
          const gantry = buildHighwayGantry(h.label, h.width);
          gantry.position.set(px, h.height, pz);
          if (h.axis === 'x') gantry.rotation.y = Math.PI / 2;
          this.scene.add(gantry);
        }
      }
    });

    // Interactive 4-lane Malaysian Highway Plaza Tols (T'nG stop-and-pay, RFID/SmartTAG auto-open, NO BALANCE jams!)
    this.tollRigs = [];
    PLAZA_TOLS.forEach((tol) => {
      const tolRig = buildPlazaTol(tol.label, tol.width);
      tolRig.group.position.set(
        tol.axis === 'x' ? tol.pos : tol.coord,
        tol.height,
        tol.axis === 'x' ? tol.coord : tol.pos,
      );
      if (tol.axis === 'x') tolRig.group.rotation.y = Math.PI / 2;
      this.scene.add(tolRig.group);
      this.tollRigs.push({ def: tol, rig: tolRig });
    });

    // Iconic Malaysian Highway Red "Duk Duk Duk" Transverse Rumble Strips approaching Plaza Tols
    const rumbleStripMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.28,
      roughness: 0.65,
    });
    HIGHWAY_RUMBLE_ZONES.forEach((rz) => {
      const barGeo =
        rz.axis === 'x'
          ? new THREE.BoxGeometry(0.68, 0.06, rz.width)
          : new THREE.BoxGeometry(rz.width, 0.06, 0.68);
      for (let i = 0; i < rz.bars; i++) {
        const p = rz.startPos + ((i + 0.5) / rz.bars) * (rz.endPos - rz.startPos);
        const strip = new THREE.Mesh(barGeo, rumbleStripMat);
        strip.position.set(
          rz.axis === 'x' ? p : rz.coord,
          rz.height + 0.055,
          rz.axis === 'x' ? rz.coord : p,
        );
        this.scene.add(strip);
      }
    });

    // Drivable Highway On/Off Ramps with Asphalt Tops, Side Parapets & Elevated Merge Aprons
    HIGHWAY_RAMPS.forEach((r) => {
      const length = Math.hypot(r.highPos - r.lowPos, r.height);
      const centerPos = (r.lowPos + r.highPos) * 0.5;
      const slopeAngle = Math.atan2(r.height, Math.abs(r.highPos - r.lowPos));
      const sign = r.highPos > r.lowPos ? 1 : -1;

      const rampGroup = new THREE.Group();
      rampGroup.position.set(
        r.axis === 'x' ? centerPos : r.coord,
        r.height * 0.5 - 0.35,
        r.axis === 'x' ? r.coord : centerPos,
      );
      if (r.axis === 'x') rampGroup.rotation.z = sign * slopeAngle;
      else rampGroup.rotation.x = -sign * slopeAngle;

      // Structural concrete ramp deck
      const rampGeo = r.axis === 'x'
        ? new THREE.BoxGeometry(length, 0.72, r.width)
        : new THREE.BoxGeometry(r.width, 0.72, length);
      const rampMesh = new THREE.Mesh(rampGeo, hwConcrete);
      rampMesh.receiveShadow = true;
      rampGroup.add(rampMesh);

      // Dark asphalt drivable surface inset cleanly inside parapets
      const topGeo = r.axis === 'x'
        ? new THREE.PlaneGeometry(length, r.width - 1.1)
        : new THREE.PlaneGeometry(r.width - 1.1, length);
      const topMesh = new THREE.Mesh(topGeo, hwRampAsphalt);
      topMesh.rotation.x = -Math.PI / 2;
      topMesh.position.y = 0.375;
      topMesh.receiveShadow = true;
      rampGroup.add(topMesh);

      // Side concrete Jersey parapets + painted shoulder edge lines
      [-1, 1].forEach((side) => {
        const edgeOff = side * (r.width * 0.5 - 0.3);
        const parapetGeo = r.axis === 'x'
          ? new THREE.BoxGeometry(length, 0.95, 0.6)
          : new THREE.BoxGeometry(0.6, 0.95, length);
        const parapet = new THREE.Mesh(parapetGeo, hwConcrete);
        parapet.position.set(
          r.axis === 'x' ? 0 : edgeOff,
          0.76,
          r.axis === 'x' ? edgeOff : 0,
        );
        rampGroup.add(parapet);

        const lineOff = side * (r.width * 0.5 - 0.92);
        const lineGeo = r.axis === 'x'
          ? new THREE.PlaneGeometry(length - 0.4, 0.16)
          : new THREE.PlaneGeometry(0.16, length - 0.4);
        const line = new THREE.Mesh(lineGeo, hwEdgeStripeMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(
          r.axis === 'x' ? 0 : lineOff,
          0.382,
          r.axis === 'x' ? lineOff : 0,
        );
        rampGroup.add(line);
      });

      this.scene.add(rampGroup);

      // Horizontal elevated merge apron joining side slip-ramp seamlessly onto the main highway deck
      if (r.mergeBox) {
        const m = r.mergeBox;
        const mW = m.maxX - m.minX;
        const mD = m.maxZ - m.minZ;
        const mCx = (m.minX + m.maxX) * 0.5;
        const mCz = (m.minZ + m.maxZ) * 0.5;

        const apronSlab = new THREE.Mesh(new THREE.BoxGeometry(mW, 1.05, mD), hwConcrete);
        apronSlab.position.set(mCx, r.height - 0.525, mCz);
        apronSlab.receiveShadow = true;
        this.scene.add(apronSlab);

        const apronTop = new THREE.Mesh(new THREE.PlaneGeometry(mW, mD), hwRampAsphalt);
        apronTop.rotation.x = -Math.PI / 2;
        apronTop.position.set(mCx, r.height + 0.032, mCz);
        apronTop.receiveShadow = true;
        this.scene.add(apronTop);

        // Determine which sides of mergeBox touch a main highway deck or the ramp itself
        const edgeTouchesHighway = (edgeX: number, edgeZ: number): boolean =>
          HIGHWAY_SEGMENTS.some((h) =>
            h.axis === 'x'
              ? edgeX >= h.min - 0.5 && edgeX <= h.max + 0.5 && Math.abs(edgeZ - h.coord) <= h.width * 0.5 + 0.35
              : edgeZ >= h.min - 0.5 && edgeZ <= h.max + 0.5 && Math.abs(edgeX - h.coord) <= h.width * 0.5 + 0.35,
          );
        const edgeTouchesRamp = (edgeX: number, edgeZ: number): boolean => {
          const minP = Math.min(r.lowPos, r.highPos) - 1.5;
          const maxP = Math.max(r.lowPos, r.highPos) + 1.5;
          return r.axis === 'x'
            ? edgeX >= minP && edgeX <= maxP && Math.abs(edgeZ - r.coord) <= r.width * 0.5 + 0.5
            : edgeZ >= minP && edgeZ <= maxP && Math.abs(edgeX - r.coord) <= r.width * 0.5 + 0.5;
        };

        // Add outer concrete guardrails only on non-connected edges
        if (!edgeTouchesHighway(m.minX, mCz) && !edgeTouchesRamp(m.minX, mCz)) {
          const gW = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, mD), hwConcrete);
          gW.position.set(m.minX + 0.32, r.height + 0.54, mCz);
          this.scene.add(gW);
        }
        if (!edgeTouchesHighway(m.maxX, mCz) && !edgeTouchesRamp(m.maxX, mCz)) {
          const gE = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, mD), hwConcrete);
          gE.position.set(m.maxX - 0.32, r.height + 0.54, mCz);
          this.scene.add(gE);
        }
        if (!edgeTouchesHighway(mCx, m.minZ) && !edgeTouchesRamp(mCx, m.minZ)) {
          const gN = new THREE.Mesh(new THREE.BoxGeometry(mW, 1.1, 0.65), hwConcrete);
          gN.position.set(mCx, r.height + 0.54, m.minZ + 0.32);
          this.scene.add(gN);
        }
        if (!edgeTouchesHighway(mCx, m.maxZ) && !edgeTouchesRamp(mCx, m.maxZ)) {
          const gS = new THREE.Mesh(new THREE.BoxGeometry(mW, 1.1, 0.65), hwConcrete);
          gS.position.set(mCx, r.height + 0.54, m.maxZ - 0.32);
          this.scene.add(gS);
        }

        // Outer support pier(s) clear of roads and highway carriageways below
        const outerPierCandidates: Array<[number, number]> = [
          [m.minX + 0.9, mCz],
          [m.maxX - 0.9, mCz],
          [mCx, m.minZ + 0.9],
          [mCx, m.maxZ - 0.9],
        ];
        let placedApronPier = false;
        outerPierCandidates.forEach(([ox, oz]) => {
          if (placedApronPier) return;
          const underHighway = HIGHWAY_SEGMENTS.some((h) =>
            h.axis === 'x'
              ? ox >= h.min && ox <= h.max && Math.abs(oz - h.coord) <= h.width * 0.5 + 1.5
              : oz >= h.min && oz <= h.max && Math.abs(ox - h.coord) <= h.width * 0.5 + 1.5,
          );
          const underRoad =
            ROAD_COORDS_X.some((rx) => Math.abs(rx - ox) < 6.0) ||
            ROAD_COORDS_Z.some((rz) => Math.abs(rz - oz) < 6.0);
          if (!underHighway && !underRoad && !edgeTouchesRamp(ox, oz)) {
            const pH = r.height - 1.0;
            const apronPier = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, pH, 8), hwConcrete);
            apronPier.position.set(ox, pH * 0.5, oz);
            this.scene.add(apronPier);
            placedApronPier = true;
          }
        });
      }
    });

    // KLCC Park lawn & Reflecting Lake Fountain directly before Petronas Twin Towers
    const parkW = KLCC_PARK_BOUNDS.maxX - KLCC_PARK_BOUNDS.minX;
    const parkD = KLCC_PARK_BOUNDS.maxZ - KLCC_PARK_BOUNDS.minZ;
    const parkLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(parkW, parkD),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.92 }),
    );
    parkLawn.rotation.x = -Math.PI / 2;
    parkLawn.position.set(0, 0.06, (KLCC_PARK_BOUNDS.minZ + KLCC_PARK_BOUNDS.maxZ) * 0.5);
    parkLawn.receiveShadow = true;
    this.scene.add(parkLawn);

    const lakeW = KLCC_LAKE_BOUNDS.maxX - KLCC_LAKE_BOUNDS.minX;
    const lakeD = KLCC_LAKE_BOUNDS.maxZ - KLCC_LAKE_BOUNDS.minZ;
    const lakeRim = new THREE.Mesh(
      new THREE.BoxGeometry(lakeW + 2, 0.38, lakeD + 2),
      new THREE.MeshStandardMaterial({ color: 0xbcb8ad, roughness: 0.65 }),
    );
    lakeRim.position.set(0, 0.14, (KLCC_LAKE_BOUNDS.minZ + KLCC_LAKE_BOUNDS.maxZ) * 0.5);
    this.scene.add(lakeRim);

    const lakeWater = new THREE.Mesh(
      new THREE.PlaneGeometry(lakeW, lakeD),
      new THREE.MeshPhysicalMaterial({
        map: this.textures.water,
        color: 0x1d7d8c,
        roughness: 0.08,
        metalness: 0.2,
        clearcoat: 1.0,
      }),
    );
    lakeWater.rotation.x = -Math.PI / 2;
    lakeWater.position.set(0, 0.34, (KLCC_LAKE_BOUNDS.minZ + KLCC_LAKE_BOUNDS.maxZ) * 0.5);
    this.scene.add(lakeWater);

    // Animated Lake Symphony Fountain jets
    const jetMat = new THREE.MeshStandardMaterial({
      color: 0xdff8ff,
      emissive: 0x9de6ff,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.72,
    });
    for (let i = -3; i <= 3; i++) {
      const baseH = 5.5 + (3 - Math.abs(i)) * 2.1;
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.65, baseH, 8), jetMat);
      jet.position.set(i * 6.5, baseH * 0.5 + 0.3, -91);
      this.scene.add(jet);
      this.fountains.push({ mesh: jet, baseH, phase: i * 0.85 });
    }

    // Iconic Petronas Twin Towers
    const petronas = buildPetronasTowers(this.textures, this.emissiveMaterials);
    petronas.position.set(PETRONAS_POS.x, 0, PETRONAS_POS.z);
    this.scene.add(petronas);

    // Iconic KL Tower (Menara Kuala Lumpur)
    const klTower = buildKLTower(this.textures, this.emissiveMaterials);
    klTower.position.set(KL_TOWER_POS.x, 0, KL_TOWER_POS.z);
    this.scene.add(klTower);

    // Iconic Merdeka 118 (World's 2nd Tallest Supertall)
    const merdeka = buildMerdeka118(this.textures, this.emissiveMaterials);
    merdeka.position.set(MERDEKA_118_POS.x, 0, MERDEKA_118_POS.z);
    this.scene.add(merdeka);

    // Iconic The Exchange 106 & TRX Mall
    const trx = buildExchange106AndTRX(this.textures, this.emissiveMaterials);
    trx.tower.position.set(EXCHANGE_106_POS.x, 0, EXCHANGE_106_POS.z);
    trx.mall.position.set(TRX_MALL_POS.x, 0, TRX_MALL_POS.z);
    this.scene.add(trx.tower);
    this.scene.add(trx.mall);

    // Pavilion Kuala Lumpur (scaled slightly along X so outer wings stay cleanly off x=0 & x=60 roads!)
    const pavilion = buildPavilionKL(this.textures, this.emissiveMaterials);
    pavilion.position.set(PAVILION_KL_POS.x, 0, PAVILION_KL_POS.z);
    pavilion.scale.x = 0.86;
    this.scene.add(pavilion);

    // Visible Underground Car Parking B1 Ramps + Animated Entering/Exiting Cars!
    const parkTypes: VehicleType[] = ['myvi', 'sedan', 'grab', 'coupe', 'taxi'];
    UNDERGROUND_PARKING_RAMPS.forEach((ramp, rIdx) => {
      if (!ramp.hasOwnMesh) {
        const mesh = buildUndergroundParkingRamp(ramp.label, ramp.width, ramp.length);
        mesh.position.set(ramp.entryX, 0, ramp.entryZ);
        mesh.rotation.y = Math.atan2(-ramp.dirX, -ramp.dirZ);
        this.scene.add(mesh);
      }
      // Spawn 1 entering car per ramp, aggressively compressed into 1 draw call
      const type = parkTypes[rIdx % parkTypes.length];
      const color = CAR_COLORS[(rIdx * 3) % CAR_COLORS.length];
      const rig = buildVehicleModel(type, color);
      rig.group.scale.setScalar(0.92);
      optimizeVehicleMeshCount(rig.group, undefined, true, undefined);
      this.scene.add(rig.group);
      this.parkingRampCars.push({
        ramp,
        rig,
        phase: (rIdx * 0.27) % 1,
        entering: rIdx % 2 === 0,
        speed: 0.14 + (rIdx % 3) * 0.018,
      });
    });

    // Lot 10 (Emerald green banded retail landmark)
    const lot10 = buildLot10(this.textures, this.emissiveMaterials);
    lot10.position.set(LOT_10_POS.x, 0, LOT_10_POS.z);
    this.scene.add(lot10);

    // Menara Maybank
    const maybank = buildMenaraMaybank(this.textures, this.emissiveMaterials);
    maybank.position.set(MENARA_MAYBANK_POS.x, 0, MENARA_MAYBANK_POS.z);
    this.scene.add(maybank);

    // Menara TM (Telekom Malaysia parabolic bamboo shoot tower)
    const tm = buildMenaraTM(this.textures, this.emissiveMaterials);
    tm.position.set(MENARA_TM_POS.x, 0, MENARA_TM_POS.z);
    this.scene.add(tm);

    // Berjaya Times Square
    const bts = buildBerjayaTimesSquare(this.textures, this.emissiveMaterials);
    bts.position.set(BERJAYA_TS_POS.x, 0, BERJAYA_TS_POS.z);
    this.scene.add(bts);

    // Destructible KL Buildings & Skyline Towers + CNY 2027 lanterns & LED screens
    const defs = createCityBuildings();

    // Register every KL shopping mall for synchronized rooftop firework events!
    const mallSites: FireworkSite[] = [
      { id: 'hero_pavilion', name: 'Pavilion KL', x: PAVILION_KL_POS.x, z: PAVILION_KL_POS.z, launchY: 24, burstMinY: 66, burstMaxY: 112, spread: 24, isHero: true },
      { id: 'hero_trx', name: 'The Exchange TRX', x: TRX_MALL_POS.x, z: TRX_MALL_POS.z, launchY: 24, burstMinY: 70, burstMaxY: 118, spread: 24, isHero: true },
      { id: 'hero_lot10', name: 'Lot 10', x: LOT_10_POS.x, z: LOT_10_POS.z, launchY: 20, burstMinY: 62, burstMaxY: 104, spread: 18, isHero: true },
      { id: 'hero_berjaya', name: 'Berjaya Times Square', x: BERJAYA_TS_POS.x, z: BERJAYA_TS_POS.z, launchY: 58, burstMinY: 102, burstMaxY: 152, spread: 28, isHero: true },
    ];
    defs.forEach((d) => {
      if (d.id.startsWith('inf_') || d.id.startsWith('sky_')) return;
      if (d.name === 'KL Mart Express') return;
      const isMall = d.style === 'mall' || d.name === 'KL Gateway Mall';
      if (!isMall) return;
      if (mallSites.some((s) => Math.hypot(s.x - d.x, s.z - d.z) < 18)) return;
      const roofY = d.h + 2;
      mallSites.push({
        id: d.id,
        name: d.name,
        x: d.x,
        z: d.z,
        launchY: roofY,
        burstMinY: roofY + 38,
        burstMaxY: roofY + 84,
        spread: Math.min(26, Math.max(12, Math.min(d.w, d.d) * 0.8)),
      });
    });
    this.fireworks.setMallSites(mallSites);
    const ledMatCrimson = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('新年快乐', '恭喜发财', 'crimson') });
    const ledMatGold = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('恭喜发财', '新年快乐', 'gold') });
    const ledMatRoyal = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('新年快乐', '恭喜发财', 'royal') });
    const ledMats = [ledMatCrimson, ledMatGold, ledMatRoyal];
    const ledFrameMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });

    const bldgLanternList: Array<[number, number, number, number]> = [];
    let ledCount = 0;

    defs.forEach((def, bIdx) => {
      const rig = buildDestructibleBuilding(def, this.textures, this.emissiveMaterials);
      this.scene.add(rig.root);
      this.buildings.push(rig);

      // Hang festive red lanterns along hero/central building podium eaves & tall rooflines (skip dense outer infill to protect FPS)
      const startIdx = bldgLanternList.length;
      const isOuterInfill = def.id.startsWith('inf_') && Math.hypot(def.x, def.z) > 260;
      if (!isOuterInfill) {
        const podiumY = Math.min(4.8, def.h * 0.25) - 0.58;
        const frontZ = def.z + def.d * 0.5 + 0.55;
        const backZ = def.z - def.d * 0.5 - 0.55;
        const stepX = Math.max(4.4, def.w / Math.max(2, Math.floor(def.w / 4.8)));
        const sc = def.h > 22 ? 0.92 : 0.78;
        for (let lx = def.x - def.w * 0.42; lx <= def.x + def.w * 0.42 + 0.1; lx += stepX) {
          bldgLanternList.push([lx, podiumY, frontZ, sc]);
          bldgLanternList.push([lx, podiumY, backZ, sc]);
        }
        // Tall office towers also get glowing rooftop parapet corner lanterns!
        if (def.h >= 24) {
          const roofY = def.h + 0.2;
          const hw = def.w * 0.5 + 0.55;
          const hd = def.d * 0.5 + 0.55;
          bldgLanternList.push([def.x - hw, roofY, def.z + hd, 1.25]);
          bldgLanternList.push([def.x + hw, roofY, def.z + hd, 1.25]);
          bldgLanternList.push([def.x - hw, roofY, def.z - hd, 1.25]);
          bldgLanternList.push([def.x + hw, roofY, def.z - hd, 1.25]);
        }
      }
      this.buildingLanternRanges.set(rig, [startIdx, bldgLanternList.length]);

      // Mount large glowing CNY 2027 LED screens on prominent office buildings across KL!
      if (def.h >= 24 && def.w >= 13 && ledCount < 24 && bIdx % 2 === 0) {
        const mat = ledMats[ledCount % ledMats.length];
        const scrW = Math.min(def.w * 0.84, 15.5);
        const scrH = scrW * 0.48;
        const scrY = Math.min(def.h * 0.56, Math.max(12, def.h - 10));
        const faceFront = new THREE.Mesh(new THREE.BoxGeometry(scrW, scrH, 0.35), mat);
        faceFront.position.set(0, scrY, def.d * 0.5 + 0.24);
        rig.intactGroup.add(faceFront);
        const frameFront = new THREE.Mesh(new THREE.BoxGeometry(scrW + 0.5, scrH + 0.5, 0.2), ledFrameMat);
        frameFront.position.set(0, scrY, def.d * 0.5 + 0.14);
        rig.intactGroup.add(frameFront);

        if (def.h >= 34) {
          const faceBack = new THREE.Mesh(new THREE.BoxGeometry(scrW, scrH, 0.35), mat);
          faceBack.position.set(0, scrY, -def.d * 0.5 - 0.24);
          faceBack.rotation.y = Math.PI;
          rig.intactGroup.add(faceBack);
        }
        ledCount++;
      }
    });

    // Render ALL building lanterns in just 3 batched InstancedMesh draw calls!
    if (bldgLanternList.length > 0) {
      const bLantGeo = new THREE.SphereGeometry(0.5, 7, 5);
      const bLantMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const bCapGeo = new THREE.CylinderGeometry(0.19, 0.24, 0.16, 6);
      const bCapMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      const bTasselGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.58, 5);
      const bTasselMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      const bLantInst = new THREE.InstancedMesh(bLantGeo, bLantMat, bldgLanternList.length);
      const bCapInst = new THREE.InstancedMesh(bCapGeo, bCapMat, bldgLanternList.length);
      const bTasselInst = new THREE.InstancedMesh(bTasselGeo, bTasselMat, bldgLanternList.length);
      const bDummy = new THREE.Object3D();

      bldgLanternList.forEach(([lx, ly, lz, sc], i) => {
        bDummy.position.set(lx, ly, lz);
        bDummy.scale.set(sc, sc * 0.82, sc);
        bDummy.updateMatrix();
        bLantInst.setMatrixAt(i, bDummy.matrix);

        bDummy.position.set(lx, ly + 0.38 * sc, lz);
        bDummy.scale.setScalar(sc);
        bDummy.updateMatrix();
        bCapInst.setMatrixAt(i, bDummy.matrix);

        bDummy.position.set(lx, ly - 0.62 * sc, lz);
        bDummy.scale.setScalar(sc);
        bDummy.updateMatrix();
        bTasselInst.setMatrixAt(i, bDummy.matrix);
      });
      bLantInst.instanceMatrix.needsUpdate = true;
      bCapInst.instanceMatrix.needsUpdate = true;
      bTasselInst.instanceMatrix.needsUpdate = true;
      bLantInst.computeBoundingSphere();
      bCapInst.computeBoundingSphere();
      bTasselInst.computeBoundingSphere();
      this.scene.add(bLantInst);
      this.scene.add(bCapInst);
      this.scene.add(bTasselInst);
      this.buildingLanternInst = bLantInst;
      this.buildingLanternCapInst = bCapInst;
      this.buildingLanternTasselInst = bTasselInst;
    }

    // Boulevard Double-Arm Streetlamps + Instanced Glowing Bulbs & Warm Road Light Pools (2 draw calls total!)
    const lampBulbPts: Array<[number, number, number]> = [];
    const lampPoolPts: Array<[number, number]> = [];
    for (let z = -50; z <= 108; z += 24) {
      [-1, 1].forEach((side) => {
        const lx = side * (ROAD_WIDTH * 0.5 + 2.2);
        const lamp = buildStreetLamp();
        lamp.group.position.set(lx, 0, z);
        this.scene.add(lamp.group);
        this.streetLampMats.push(lamp.bulbMat);
        lampBulbPts.push([lx - 1.2, 7.42, z], [lx + 1.2, 7.42, z]);
        lampPoolPts.push([lx, z]);
      });
    }
    // Add glowing streetlamp pools along Jalan Bukit Bintang (Z = 60) & Jalan Sultan Ismail (Z = 0)
    for (let x = -110; x <= 110; x += 28) {
      if (Math.abs(x) < 12) continue;
      lampBulbPts.push([x, 7.42, 60 - 7.8], [x, 7.42, 60 + 7.8], [x, 7.42, -7.8], [x, 7.42, 7.8]);
      lampPoolPts.push([x, 60 - 6.2], [x, 60 + 6.2], [x, -6.2], [x, 6.2]);
    }
    // Instanced glowing lamp bulbs
    const bulbInstGeo = new THREE.BoxGeometry(0.48, 0.16, 0.28);
    const bulbInstMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });
    this.streetLampBulbInst = new THREE.InstancedMesh(bulbInstGeo, bulbInstMat, lampBulbPts.length);
    for (let i = 0; i < lampBulbPts.length; i++) {
      _dummy.position.set(lampBulbPts[i][0], lampBulbPts[i][1], lampBulbPts[i][2]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      this.streetLampBulbInst.setMatrixAt(i, _dummy.matrix);
    }
    this.streetLampBulbInst.instanceMatrix.needsUpdate = true;
    this.streetLampBulbInst.computeBoundingSphere();
    this.streetLampBulbInst.matrixAutoUpdate = false;
    this.streetLampBulbInst.updateMatrix();
    this.scene.add(this.streetLampBulbInst);
    // Instanced warm radial streetlamp road glow pools (1 draw call!)
    const poolTex = createRadialGlowTexture('#ffd27a', 'rgba(255,190,85,0.45)', 'rgba(255,165,45,0)');
    this.streetLampPoolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const poolGeo = new THREE.PlaneGeometry(15, 15);
    poolGeo.rotateX(-Math.PI / 2);
    this.streetLampPoolInst = new THREE.InstancedMesh(poolGeo, this.streetLampPoolMat, lampPoolPts.length);
    for (let i = 0; i < lampPoolPts.length; i++) {
      _dummy.position.set(lampPoolPts[i][0], 0.08, lampPoolPts[i][1]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      this.streetLampPoolInst.setMatrixAt(i, _dummy.matrix);
    }
    this.streetLampPoolInst.instanceMatrix.needsUpdate = true;
    this.streetLampPoolInst.computeBoundingSphere();
    this.streetLampPoolInst.matrixAutoUpdate = false;
    this.streetLampPoolInst.updateMatrix();
    this.scene.add(this.streetLampPoolInst);

    // Palm lined central avenue toward KLCC Park & Petronas Twin Towers
    for (let z = -48; z <= 102; z += 22) {
      if (ROAD_COORDS_Z.some((rz) => Math.abs(rz - z) < 11)) continue;
      [-1, 1].forEach((side) => {
        const palm = buildPalmTree(7.8 + Math.random() * 2.4);
        palm.position.set(side * 11.4, 0, z);
        palm.rotation.y = Math.random() * Math.PI * 2;
        this.scene.add(palm);
      });
    }

    // Rain trees in KLCC Park
    const parkTreePositions = [
      [-42, -102], [-44, -84], [42, -102], [44, -84],
      [-26, -74], [26, -74], [-40, -108], [40, -108],
      [-15, -106], [15, -106],
    ];
    parkTreePositions.forEach(([tx, tz]) => {
      const tree = buildRainTree(0.95 + Math.random() * 0.35);
      tree.position.set(tx, 0, tz);
      this.scene.add(tree);
    });

    // Authentic Malaysian Taman-Taman Perumahan (7 neighborhoods: TTDI, Hartamas, Cheras, Seputeh, Bangsar, Melawati, Sri Petaling)
    TAMAN_SUBURBS.forEach((taman) => {
      if (taman.gateSide === 'south' || taman.gateSide === 'north') {
        const rotatedTaman = {
          ...taman,
          width: taman.depth,
          depth: taman.width,
          gateSide: 'east' as const,
        };
        const suburb = buildTamanNeighborhood(rotatedTaman, this.textures);
        suburb.rotation.y = taman.gateSide === 'south' ? -Math.PI / 2 : Math.PI / 2;
        this.scene.add(suburb);
      } else {
        const suburb = buildTamanNeighborhood(taman, this.textures);
        this.scene.add(suburb);
      }
    });

    // KL Open Car Park (24H) — with stealable parked vehicles!
    const openParkingLot = buildOpenParkingLot(this.textures);
    openParkingLot.position.set(OPEN_PARKING_LOT_POS.x, 0, OPEN_PARKING_LOT_POS.z);
    this.scene.add(openParkingLot);

    // Balai Polis (PDRM Headquarters) — facing west road x = 120
    const policeStation = buildPoliceStation(this.textures);
    policeStation.position.set(POLICE_STATION_POS.x, 0, POLICE_STATION_POS.z);
    policeStation.rotation.y = -Math.PI / 2;
    this.scene.add(policeStation);

    // Balai Bomba & Penyelamat (Fire Station) — facing west road x = 240
    const fireStation = buildFireStation(this.textures);
    fireStation.position.set(FIRE_STATION_POS.x, 0, FIRE_STATION_POS.z);
    fireStation.rotation.y = -Math.PI / 2;
    this.scene.add(fireStation);

    // SMK Bukit Bintang (Malaysian Secondary School) — facing west road x = 240
    const school = buildMalaysianSchool(this.textures);
    school.position.set(SCHOOL_POS.x, 0, SCHOOL_POS.z);
    school.rotation.y = -Math.PI / 2;
    this.scene.add(school);

    // SMK Kuen Cheng (吉隆坡坤成中学 / Kuen Cheng High School) — Jalan Syed Putra, front gate facing +X east road x = -420
    const kuenCheng = buildKuenChengHighSchool(this.textures);
    kuenCheng.position.set(KUEN_CHENG_POS.x, 0, KUEN_CHENG_POS.z);
    this.scene.add(kuenCheng);

    // Chinese Kampung (CNY Edition) — Traditional Malaysian Kampung Baru village with red lanterns & reunion porches
    const kampung = buildChineseKampung();
    kampung.group.position.set(CHINESE_KAMPUNG_POS.x, 0, CHINESE_KAMPUNG_POS.z);
    this.scene.add(kampung.group);
    kampung.emissiveMaterials.forEach((m) => this.emissiveMaterials.push(m));
    this.chineseKampung = kampung;

    // Karak-style Highway to Pahang (E8) — long 3D S-curves, elevation grades, tunnel, R&R & Federal Route 8
    const pahang = buildPahangHighway();
    this.scene.add(pahang.staticGroup);
    this.scene.add(pahang.dynamicGroup);
    pahang.emissiveMaterials.forEach((m) => this.emissiveMaterials.push(m));
    this.pahangHighway = pahang;

    // Bandar Raub Town Centre — multi-block shophouses, clock tower roundabout, petrol station & elevated temple
    const raub = buildRaubTown();
    this.scene.add(raub.staticGroup);
    this.scene.add(raub.dynamicGroup);
    raub.emissiveMaterials.forEach((m) => this.emissiveMaterials.push(m));
    this.raubTown = raub;

    // Oprus Showroom (Exotics, Luxury SUVs, Off-Road Icons)
    const oprusExt = buildDealershipExterior('oprus');
    oprusExt.position.set(OPRUS_SHOWROOM_POS.x, 0, OPRUS_SHOWROOM_POS.z);
    this.scene.add(oprusExt);

    // Rahmah Auto (Affordable Daily Malaysian Cars)
    const rahmahExt = buildDealershipExterior('rahmah');
    rahmahExt.position.set(RAHMAH_AUTO_POS.x, 0, RAHMAH_AUTO_POS.z);
    this.scene.add(rahmahExt);

    // Custom Player Property Plots (Lot 1 free starter + 3 additional buyable plots!)
    try {
      const savedV2 = window.localStorage.getItem('klheat_property_plots_v2');
      if (savedV2) {
        const parsed = JSON.parse(savedV2) as Array<Partial<PropertyPlotState>>;
        if (Array.isArray(parsed)) {
          this.propertyPlots.forEach((plot, idx) => {
            const p = parsed[idx];
            if (!p) return;
            if (typeof p.owned === 'boolean') plot.owned = plot.id === 0 ? true : p.owned;
            if (p.builtType && ['empty', 'double_storey', 'bungalow', 'condo_pool', 'park_tower'].includes(p.builtType)) {
              plot.builtType = p.builtType;
            }
            if (typeof p.gateOpen === 'boolean') plot.gateOpen = p.gateOpen;
          });
        }
      } else {
        const saved = window.localStorage.getItem('klheat_custom_property') as PropertyType | null;
        if (saved && ['empty', 'double_storey', 'bungalow', 'condo_pool', 'park_tower'].includes(saved)) {
          this.propertyPlots[0].builtType = saved;
        }
      }
    } catch {
      // ignore storage errors
    }
    this.customProperty = this.propertyPlots[this.activePlotId]?.builtType ?? 'empty';
    this.rebuildPropertyExterior();

    // Iconic Malaysian Yellow-Black Speed Bumps ("Bonggol") across school zones, stations, car park, and Tamans
    SPEED_BUMPS.forEach((sb) => {
      const bump = buildSpeedBump(sb.width, sb.axis);
      bump.position.set(sb.x, 0, sb.z);
      this.scene.add(bump);
    });

    // Glowing Enterable Mall & Skydeck Doorway Portals (skip duplicate beacons for custom property interiors)
    ENTERABLE_PORTALS.forEach((portal) => {
      if (portal.id.startsWith('property_')) return;
      const g = new THREE.Group();
      g.position.set(portal.doorX, 0, portal.doorZ);
      const col = new THREE.Color(portal.accent);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.16, 8, 24),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.22;
      g.add(ring);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.45, 7.5, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      beam.position.y = 3.75;
      g.add(beam);

      this.scene.add(g);
      this.portalBeacons.push({ id: portal.id, group: g, ring });
    });

    // Glowing beacons for ALL 4 Property Plots (gold = owned, emerald = for sale!)
    PROPERTY_PLOTS.forEach((pDef, idx) => {
      const state = this.propertyPlots[idx];
      const colHex = state.owned ? 0xfbbf24 : 0x22c55e;
      const plotBeacon = new THREE.Group();
      plotBeacon.position.set(pDef.doorX, 0, pDef.doorZ);
      const pRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.18, 8, 24),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.92 }),
      );
      pRing.rotation.x = Math.PI / 2;
      pRing.position.y = 0.22;
      plotBeacon.add(pRing);
      const pBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.55, 8.2, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: colHex,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      pBeam.position.y = 4.1;
      plotBeacon.add(pBeam);
      this.scene.add(plotBeacon);
      this.propertyPlotBeacons[idx] = plotBeacon;
      if (idx === 0) this.propertyPlotBeacon = plotBeacon;
      this.portalBeacons.push({ id: 'property_double_storey', group: plotBeacon, ring: pRing });
    });

    // Interiors (all 6 grand malls, Chinatown, skydeck, parking, dealerships & homes) are lazy-built on demand
    // via ensureInterior(id) so initial load stays ultra-fast and never exhausts GPU memory!
    this.interiors = {};
    this.showroomTurntables = {};

    // Golden pulsing Mission Objective Beacon pillar
    this.missionBeaconGroup = new THREE.Group();
    const mBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 2.0, 95, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    mBeam.position.y = 47.5;
    this.missionBeaconGroup.add(mBeam);

    this.missionBeaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.28, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    this.missionBeaconRing.rotation.x = Math.PI / 2;
    this.missionBeaconRing.position.y = 0.6;
    this.missionBeaconGroup.add(this.missionBeaconRing);
    this.missionBeaconGroup.visible = false;
    this.scene.add(this.missionBeaconGroup);

    // Build bustling Jalan Alor / Mamak roadside food stalls along narrower KL avenues
    const stallColors = [0xb91c1c, 0xd97706, 0x0f766e, 0x1d4ed8, 0x9333ea];
    const stallSpots: Array<[number, number, number]> = [
      [-10.5, 22, Math.PI / 2], [10.5, 22, -Math.PI / 2],
      [-10.5, 36, Math.PI / 2], [10.5, 36, -Math.PI / 2],
      [-10.5, 48, Math.PI / 2], [10.5, 48, -Math.PI / 2],
      [-10.5, 72, Math.PI / 2], [10.5, 72, -Math.PI / 2],
      [-10.5, 86, Math.PI / 2], [10.5, 86, -Math.PI / 2],
      [-26, 68.5, 0], [-14, 68.5, 0], [14, 68.5, 0], [26, 68.5, 0],
      [-28, 51.5, Math.PI], [28, 51.5, Math.PI],
      [-10.5, -24, Math.PI / 2], [10.5, -24, -Math.PI / 2],
      [-10.5, -42, Math.PI / 2], [10.5, -42, -Math.PI / 2],
      [70, 50, Math.PI / 2], [70, 90, Math.PI / 2],
      [-70, 50, -Math.PI / 2], [-70, 90, -Math.PI / 2],
      [130, 108, 0], [166, 108, 0],
    ];
    stallSpots.forEach(([sx, sz, rot], idx) => {
      const stall = buildStreetStall(stallColors[idx % stallColors.length]);
      stall.position.set(sx, 0, sz);
      stall.rotation.y = rot;
      this.scene.add(stall);
    });

    // === CHINESE NEW YEAR 2027 CITY-WIDE FESTIVE DECORATIONS (InstancedMesh = 2 draw calls!) ===
    const lanternPositions: Array<[number, number, number, number]> = [];
    // Strings of glowing red lanterns along central Jalan Sultan Ismail (X = 0, south of KLCC Park) & Bukit Bintang (Z = 60)
    for (let z = -48; z <= 148; z += 14) {
      if (Math.abs(z) < 6) continue;
      for (let lx = -5.6; lx <= 5.6; lx += 2.8) {
        lanternPositions.push([lx, 6.9 - Math.abs(lx) * 0.06, z, 1.0]);
      }
    }
    for (let x = -110; x <= 110; x += 14) {
      if (Math.abs(x) < 6) continue;
      for (let lz = -5.6; lz <= 5.6; lz += 2.8) {
        lanternPositions.push([x, 6.8 - Math.abs(lz) * 0.06, 60 + lz, 1.0]);
      }
    }
    // Chinatown / Petaling Street dense lantern canopy
    for (let x = -108; x <= -72; x += 6) {
      for (let lz = -5; lz <= 5; lz += 2.5) {
        lanternPositions.push([x, 6.4, 120 + lz, 0.95]);
      }
    }
    // Exterior Jalan Petaling entrance strip (z=183..189, x=-102..-66): bustling roadside stalls, dining tables & crowd!
    {
      const extPetGroup = new THREE.Group();
      extPetGroup.name = 'petaling_exterior_bazaar';
      const awningMatRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });
      const awningMatGold = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
      const tableMatW = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
      const woodM = new THREE.MeshStandardMaterial({ color: 0x5c341f, roughness: 0.78 });
      const crowdMatB = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const crowdMatH = new THREE.MeshBasicMaterial({ color: 0xe0ae86 });
      const palette = [0xdc2626, 0x2563eb, 0x0f766e, 0xf59e0b, 0x7c3aed, 0xec4899, 0x16a34a, 0xe2e8f0];
      const extCoords: Array<[number, number]> = [];

      [-100, -93, -86, -70, -64].forEach((sx, si) => {
        const stallBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 2.2), woodM);
        stallBase.position.set(sx, 0.5, 187.4);
        extPetGroup.add(stallBase);
        const awn = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.25, 3.0), si % 2 === 0 ? awningMatRed : awningMatGold);
        awn.position.set(sx, 3.2, 187.1);
        awn.rotation.x = 0.16;
        extPetGroup.add(awn);
        lanternPositions.push([sx - 2, 3.1, 185.6, 0.85], [sx + 2, 3.1, 185.6, 0.85]);
        for (let bi = -1; bi <= 1; bi++) {
          extCoords.push([sx + bi * 1.4, 185.4 + (bi % 2) * 0.45]);
        }
        extCoords.push([sx, 188.2]); // vendor
      });
      // Exterior kopitiam dining tables packed with diners right outside Chinatown gateway
      [-96.5, -89.5, -67].forEach((tx) => {
        const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 10), tableMatW);
        tbl.position.set(tx, 0.78, 183.6);
        extPetGroup.add(tbl);
        for (let di = 0; di < 4; di++) {
          const ang = (di * Math.PI) / 2 + 0.4;
          extCoords.push([tx + Math.cos(ang) * 1.1, 183.6 + Math.sin(ang) * 1.1]);
        }
      });
      const bGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.15, 6);
      const hGeo = new THREE.SphereGeometry(0.17, 6, 5);
      const bInst = new THREE.InstancedMesh(bGeo, crowdMatB, extCoords.length);
      const hInst = new THREE.InstancedMesh(hGeo, crowdMatH, extCoords.length);
      const cd = new THREE.Object3D();
      const cc = new THREE.Color();
      extCoords.forEach(([px, pz], idx) => {
        cd.position.set(px, 0.58, pz);
        cd.scale.setScalar(1);
        cd.updateMatrix();
        bInst.setMatrixAt(idx, cd.matrix);
        cc.setHex(palette[idx % palette.length]);
        bInst.setColorAt(idx, cc);
        cd.position.set(px, 1.32, pz);
        cd.updateMatrix();
        hInst.setMatrixAt(idx, cd.matrix);
      });
      bInst.instanceMatrix.needsUpdate = true;
      if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
      hInst.instanceMatrix.needsUpdate = true;
      extPetGroup.add(bInst, hInst);
      this.scene.add(extPetGroup);
    }
    // Jalan Tun Razak / TRX corridor lanterns
    for (let x = 80; x <= 170; x += 15) {
      lanternPositions.push([x, 6.9, 114, 1.05]);
      lanternPositions.push([x, 6.9, 126, 1.05]);
    }
    // KLCC Park perimeter festive lanterns
    for (let x = -46; x <= 46; x += 11.5) {
      lanternPositions.push([x, 5.8, -68, 1.05]);
      lanternPositions.push([x, 5.8, -110, 1.05]);
    }
    // Outdoor stalls, hands-on workshops & dense shopper crowds outside EVERY major KL mall!
    this.mallEvents = buildMallOutdoorEvents();
    this.scene.add(this.mallEvents.group);
    for (const ln of this.mallEvents.lanternCoords) {
      lanternPositions.push(ln);
    }

    const lanternGeo = new THREE.SphereGeometry(0.55, 8, 6);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 1.05,
      roughness: 0.35,
    });
    const capGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.16, 6);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });

    const lanternInst = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternPositions.length);
    const capInst = new THREE.InstancedMesh(capGeo, capMat, lanternPositions.length);
    const dummy = new THREE.Object3D();
    lanternPositions.forEach(([lx, ly, lz, sc], i) => {
      dummy.position.set(lx, ly, lz);
      dummy.scale.set(sc, sc * 0.82, sc);
      dummy.updateMatrix();
      lanternInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, ly + 0.42 * sc, lz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    });
    lanternInst.computeBoundingSphere();
    capInst.computeBoundingSphere();
    this.scene.add(lanternInst);
    this.scene.add(capInst);
    this.streetLanternInst = lanternInst;
    this.streetLanternCapInst = capInst;

    // Overhead CNY 2027 Archways across iconic KL boulevards & old Chinatown street
    const archSpecs: Array<[number, number, number, number, string]> = [
      [0, -18, 0, 13.5, '恭喜发财 · CNY 2027'],
      [0, 40, 0, 13.5, 'KL HEAT · 2027'],
      [24, 114, 0, 13.0, 'PAVILION CNY SALE'],
      [148, 118, 0, 13.0, 'TRX CNY 2027'],
      [-86, 120, Math.PI / 2, 13.0, 'PETALING ST · 2027'],
      [-78, 180, 0, 12.2, '茨廠街 · JALAN PETALING'],
      [30, 174, 0, 13.0, 'TIMES SQUARE CNY'],
      [-30, 168, 0, 12.5, 'LOW YAT TECH SALE'],
      [-82, 108, 0, 12.5, 'SUNGEI WANG CNY'],
    ];
    archSpecs.forEach(([ax, az, rot, w, lbl]) => {
      const arch = buildCNYArch(w, lbl);
      arch.position.set(ax, 0, az);
      arch.rotation.y = rot;
      this.scene.add(arch);
    });

    // Hero Choi Shen (God of Prosperity) statues at major KL landmarks, malls & Jalan Petaling!
    const choiSpots: Array<[number, number, number, number]> = [
      [-9.5, 14, 1.35, Math.PI * 0.65], // Right near spawn so player immediately sees Choi Shen!
      [20, 108, 1.55, Math.PI], // Pavilion KL entrance plaza
      [-8.5, -135, 1.55, 0], // Suria KLCC entrance plaza
      [140, 113, 1.45, Math.PI], // The Exchange TRX entrance plaza
      [-88, 129, 1.35, 0], // Chinatown / Petaling Street north
      [-70, 186, 1.45, 0], // Jalan Petaling main gateway
      [22, 169, 1.4, Math.PI], // Berjaya Times Square entrance
      [-38, 163, 1.35, Math.PI], // Plaza Low Yat entrance
      [-90, 103, 1.35, Math.PI], // Sungei Wang Plaza entrance
    ];
    choiSpots.forEach(([cx, cz, sc, ry]) => {
      const cs = buildChoiShenStatue(sc);
      cs.position.set(cx, 0, cz);
      cs.rotation.y = ry;
      this.scene.add(cs);
    });

    // Cherry Blossom trees along KLCC Park, spawn promenade, malls & Jalan Petaling
    [
      [-9, 26], [9, 26], [18, 104], [32, 104], [-14, -134], [14, -134], [136, 110], [160, 110],
      [-85, 186], [-71, 186], [38, 169], [-22, 163], [-74, 103],
    ].forEach(([bx, bz]) => {
      const b = buildCherryBlossomTree(1.1);
      b.position.set(bx, 0, bz);
      this.scene.add(b);
    });

    // === ELEVATED TRANSIT LOOPS: MONORAIL KL (2-Car) & LRT KL (6-Car Outer Greater KL Ring) ===
    // Built directly from getTransitLoopPoint(line.id, u) so tracks, stations & trains match 1:1 with zero gaps!
    const railConcreteMat = new THREE.MeshStandardMaterial({ map: this.textures.concrete, color: 0xadb5bd, roughness: 0.78 });
    const railDarkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.35 });

    TRANSIT_LINES.forEach((transitLine) => {
      const isLrt = transitLine.id === 'lrt_kl';
      const lineAccentMat = new THREE.MeshStandardMaterial({ color: transitLine.hex, roughness: 0.32 });
      const loopLen = getTransitLoopLength(transitLine.id);
      const trackSegs = isLrt ? 260 : 280;
      const segLen = (loopLen / trackSegs) + 0.45; // slight overlap seals rounded-corner seams completely
      const deckW = isLrt ? 2.85 : 2.1;

      for (let i = 0; i < trackSegs; i++) {
        const uMid = (i + 0.5) / trackSegs;
        const s = getTransitLoopPoint(transitLine.id, uMid);

        // Structural concrete viaduct / straddle beam
        const beam = new THREE.Mesh(new THREE.BoxGeometry(deckW, 1.35, segLen), railConcreteMat);
        beam.position.set(s.x, transitLine.elevatedY - 0.68, s.z);
        beam.rotation.y = s.yaw;
        this.scene.add(beam);

        // Steel top running guideway rail
        const railTop = new THREE.Mesh(new THREE.BoxGeometry(isLrt ? 1.85 : 1.15, 0.24, segLen), railDarkMat);
        railTop.position.set(s.x, transitLine.elevatedY + 0.08, s.z);
        railTop.rotation.y = s.yaw;
        this.scene.add(railTop);

        // Signature line color stripe flanking both sides of the elevated viaduct
        const trim = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.16, 0.36, segLen), lineAccentMat);
        trim.position.set(s.x, transitLine.elevatedY - 0.36, s.z);
        trim.rotation.y = s.yaw;
        this.scene.add(trim);

        // Concrete T-piers every ~4 segments, skipping intersections, highways & highway ramps
        if (i % 4 === 0) {
          const atCrossroad =
            ROAD_COORDS_X.some((rx) => Math.abs(rx - s.x) < 5.6) &&
            ROAD_COORDS_Z.some((rz) => Math.abs(rz - s.z) < 5.6);
          const onHighway = HIGHWAY_SEGMENTS.some((h) =>
            h.axis === 'x'
              ? s.x >= h.min - 4 && s.x <= h.max + 4 && Math.abs(s.z - h.coord) <= h.width * 0.5 + 4
              : s.z >= h.min - 4 && s.z <= h.max + 4 && Math.abs(s.x - h.coord) <= h.width * 0.5 + 4,
          );
          const onRamp = HIGHWAY_RAMPS.some((r) => {
            if (r.mergeBox) {
              const m = r.mergeBox;
              if (s.x >= m.minX - 3 && s.x <= m.maxX + 3 && s.z >= m.minZ - 3 && s.z <= m.maxZ + 3) {
                return true;
              }
            }
            const minP = Math.min(r.lowPos, r.highPos) - 4;
            const maxP = Math.max(r.lowPos, r.highPos) + 4;
            return r.axis === 'x'
              ? s.x >= minP && s.x <= maxP && Math.abs(s.z - r.coord) <= r.width * 0.5 + 4
              : s.z >= minP && s.z <= maxP && Math.abs(s.x - r.coord) <= r.width * 0.5 + 4;
          });
          if (!atCrossroad && !onHighway && !onRamp) {
            const pierH = transitLine.elevatedY - 1.2;
            const pier = new THREE.Mesh(
              new THREE.CylinderGeometry(isLrt ? 0.85 : 0.75, isLrt ? 1.08 : 0.96, pierH, 8),
              railConcreteMat,
            );
            pier.position.set(s.x, pierH * 0.5, s.z);
            this.scene.add(pier);

            const cap = new THREE.Mesh(new THREE.BoxGeometry(isLrt ? 3.2 : 2.6, 0.55, 2.2), railConcreteMat);
            cap.position.set(s.x, pierH + 0.1, s.z);
            cap.rotation.y = s.yaw;
            this.scene.add(cap);
          }
        }
      }

      // Build elevated stations aligned strictly along the loop tangents (54m for 6-car LRT!)
      const platformLen = isLrt ? 54 : 30;
      transitLine.stations.forEach((st) => {
        const stMesh = buildElevatedStation(st.name, transitLine.color, transitLine.hex, this.textures, platformLen);
        stMesh.position.set(st.x, transitLine.elevatedY, st.z);
        stMesh.rotation.y = st.yaw + Math.PI * 0.5;
        this.scene.add(stMesh);

        // Street-level boarding ring beacon directly below elevated station platform
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.1, 0.14, 8, 20),
          new THREE.MeshBasicMaterial({ color: transitLine.hex, transparent: true, opacity: 0.85 }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(st.doorX, 0.2, st.doorZ);
        this.scene.add(ring);
      });

      // Spawn articulated fleet: 6x 2-carriage Monorail KL + 4x 6-carriage LRT KL trains!
      const carSpacingU = 7.9 / loopLen;
      const fleetCount = isLrt ? 4 : 6;
      const roles: Array<'head' | 'mid' | 'tail'> = isLrt
        ? ['head', 'mid', 'mid', 'mid', 'mid', 'tail']
        : ['head', 'tail'];
      const trainLabel = isLrt ? 'LRT KL' : 'MONORAIL KL';
      const cruiseSpeed = isLrt ? 18 : 16.5;

      for (let ti = 0; ti < fleetCount; ti++) {
        const startU = ti / fleetCount;
        const cars: THREE.Group[] = [];
        roles.forEach((role, ci) => {
          const car = buildMonorailCar(transitLine.hex, trainLabel, role, this.emissiveMaterials);
          // Compress static opaque carriage geometry to keep 6-carriage LRT draw calls ultra low!
          optimizeVehicleMeshCount(car, undefined, true);
          const cs = getTransitLoopPoint(transitLine.id, startU - ci * carSpacingU);
          car.position.set(cs.x, cs.y, cs.z);
          car.rotation.y = cs.yaw;
          this.scene.add(car);
          cars.push(car);
        });
        const lead = getTransitLoopPoint(transitLine.id, startU);
        this.transitTrains.push({
          line: transitLine,
          cars,
          u: startU,
          x: lead.x,
          y: lead.y,
          z: lead.z,
          tangentX: lead.tangentX,
          tangentZ: lead.tangentZ,
          yaw: lead.yaw,
          speed: cruiseSpeed,
          dwellTimer: 0,
          currentStationIdx: 0,
          lastStoppedStationId: null,
          underground: false,
        });
      }
    });

    // Freeze static world matrices so Three.js skips recalculating thousands of unchanged nodes every frame!
    const dynamicRoots = new Set<THREE.Object3D>();
    if (this.rainLines) dynamicRoots.add(this.rainLines);
    if (this.missionBeaconGroup) dynamicRoots.add(this.missionBeaconGroup);
    this.fountains.forEach((f) => dynamicRoots.add(f.mesh));
    this.portalBeacons.forEach((b) => dynamicRoots.add(b.ring));
    this.transitTrains.forEach((t) => t.cars.forEach((c) => dynamicRoots.add(c)));
    this.buildings.forEach((b) => dynamicRoots.add(b.intactGroup));

    const freezeStatic = (obj: THREE.Object3D) => {
      if (dynamicRoots.has(obj)) return;
      if (obj === this.sunLight || obj === this.sunLight.target || obj === this.hemiLight || obj === this.skyDome) return;
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
      for (let i = 0; i < obj.children.length; i++) {
        freezeStatic(obj.children[i]);
      }
    };
    this.scene.children.forEach((child) => freezeStatic(child));
  }

  private spawnPlayer(): void {
    this.playerRig = buildCharacterModel({
      skinColor: 0xc99672,
      shirtColor: 0x1b2029,
      pantsColor: 0x262f3d,
      hairColor: 0x141210,
      isPlayer: true,
    });
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.group);

    this.muzzleFlashMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd56a }),
    );
    this.muzzleFlashMesh.visible = false;
    this.playerRig.muzzlePoint.add(this.muzzleFlashMesh);
    disableShadowsRecursively(this.playerRig.group);

    this.updatePlayerWeaponVisual();
  }

  private updatePlayerWeaponVisual(): void {
    if (!this.playerRig) return;
    this.playerRig.weapons.pistol.visible = this.currentWeapon === 'pistol';
    this.playerRig.weapons.rifle.visible = this.currentWeapon === 'rifle';
    this.playerRig.weapons.rpg.visible = this.currentWeapon === 'rpg';
  }

  private spawnVehicle(
    type: VehicleType,
    x: number,
    z: number,
    yaw: number,
    occupiedBy: VehicleEntity['occupiedBy'],
    aiAxis: 'x' | 'z' = 'z',
    aiDir: 1 | -1 = -1,
    laneOffset = 3.8,
    y = 0,
    isHighway = false,
    tamanBounds?: { axis?: 'x' | 'z'; minX: number; maxX: number; roadZ: number },
    tamanId?: string,
    colorOverride?: number,
    mergeWheels = false,
  ): VehicleEntity {
    const color = colorOverride ?? CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];
    const rig = buildVehicleModel(type, color);
    rig.group.position.set(x, y, z);
    rig.group.rotation.y = yaw;
    // Ensure YXZ rotation order on every wheel so steering yaw never twists into camber tilt when rolling
    for (let wi = 0; wi < rig.wheels.length; wi++) {
      rig.wheels[wi].rotation.order = 'YXZ';
    }
    // Compress AI traffic / police / parked vehicles to minimal draw calls (1 DC for civilian/parked, 3 DC for police w/ lightbar)
    if (occupiedBy === 'civilian' || occupiedBy === 'police' || occupiedBy === 'none') {
      const keep = new Set<THREE.Object3D>();
      if (type === 'police') {
        if (rig.lightbarRed) keep.add(rig.lightbarRed);
        if (rig.lightbarBlue) keep.add(rig.lightbarBlue);
      }
      optimizeVehicleMeshCount(
        rig.group,
        keep.size > 0 ? keep : undefined,
        true,
        undefined,
      );
      void mergeWheels;
    } else {
      disableShadowsRecursively(rig.group);
    }
    this.scene.add(rig.group);

    const names = VEHICLE_NAMES[type];
    const name = names[Math.floor(Math.random() * names.length)];
    const maxHp =
      type === 'semi'
        ? 520
        : type === 'coach'
          ? 400
          : type === 'bus'
            ? 320
            : type === 'police'
              ? 220
              : type === 'coupe'
                ? 140
                : 165;

    const v: VehicleEntity = {
      id: this.nextId++,
      type,
      name,
      rig,
      x,
      y,
      z,
      yaw,
      speed: 0,
      steerAngle: 0,
      hp: maxHp,
      maxHp,
      occupiedBy,
      destroyed: false,
      aiAxis,
      aiDir,
      aiLaneOffset: laneOffset,
      turnCooldown: 1.5,
      sirenPhase: Math.random() * Math.PI * 2,
      officerSpawned: false,
      hitFlash: 0,
      braking: false,
      isHighway,
      crashCount: 0,
      crashCooldown: 0,
      smokeTimer: 0,
      indicator: 'off',
      tuning: {
        paintHex: rig.defaultPaintHex,
        finish: 'metallic',
        rimHex: 0xcbd5e1,
        underglowHex: null,
        spoiler: type === 'coupe' ? 'gt' : 'stock',
        bumper: 'stock',
        plateText: DEFAULT_PLATE_TEXT,
        plateStyle: 'my_black',
        tint: 'clear',
        engineStage: 0,
      },
      tamanBounds,
      tamanId,
      densityAllowed: true,
    };
    this.vehicles.push(v);
    return v;
  }

  private spawnInitialTraffic(): void {
    // Dense whole-city traffic jam pool (MAX_TRAFFIC_CARS = 28) across ALL major KL corridors!
    // Strict Malaysia Left-Hand Traffic (LHT): Z-road x = roadX + aiDir*L, X-road z = roadZ - aiDir*L
    const L = 2.6;
    this.spawnVehicle('coupe', 3.8, 12, Math.PI, 'none', 'z', -1, L);
    this.spawnVehicle('grab', 3.8, 24, Math.PI, 'none', 'z', -1, L);
    this.spawnVehicle('taxi', -3.6, -10, 0, 'none', 'z', 1, L);
    this.spawnVehicle('police', -60 + L, -10, 0, 'civilian', 'z', 1, L);
    this.spawnVehicle('myvi', -22, 60 - L, Math.PI / 2, 'civilian', 'x', 1, L);
    this.spawnVehicle('sedan', 28, 60 + L, -Math.PI / 2, 'civilian', 'x', -1, L);
    this.spawnVehicle('grab', -L, -26, Math.PI, 'civilian', 'z', -1, L);
    this.spawnVehicle('bus', -34, -L, Math.PI / 2, 'civilian', 'x', 1, L);

    // Dense downtown arterial commuters keeping Bukit Bintang, Jalan Sultan Ismail & TRX bumper-to-bumper!
    const extraTypes: VehicleType[] = ['myvi', 'sedan', 'grab', 'taxi', 'coupe', 'bus', 'coach', 'semi', 'myvi', 'sedan'];
    const jamSpecs: Array<['x' | 'z', number, number, 1 | -1]> = [
      // Bukit Bintang (Z = 60) packed both ways
      ['x', -52, 60 - L, 1], ['x', -10, 60 - L, 1], ['x', 16, 60 - L, 1], ['x', 46, 60 - L, 1],
      ['x', 54, 60 + L, -1], ['x', 8, 60 + L, -1], ['x', -22, 60 + L, -1],
      // Jalan Sultan Ismail (Z = 0)
      ['x', -68, -L, 1], ['x', 18, -L, 1], ['x', 62, L, -1], ['x', -14, L, -1],
      // Central & TRX arterials (Z = 120, X = 60, X = -60)
      ['x', -40, 120 - L, 1], ['x', 40, 120 + L, -1],
      ['z', 60 + L, 24, 1], ['z', 60 - L, 84, -1],
      ['z', -60 + L, 36, 1], ['z', -60 - L, 92, -1],
      ['z', 120 + L, 48, 1],
    ];
    jamSpecs.forEach(([axis, xOrZ, otherCoord, dir], idx) => {
      const vt = extraTypes[idx % extraTypes.length];
      if (axis === 'x') {
        const yaw = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        this.spawnVehicle(vt, xOrZ, otherCoord, yaw, 'civilian', 'x', dir, L);
      } else {
        const yaw = dir === 1 ? 0 : Math.PI;
        this.spawnVehicle(vt, xOrZ, otherCoord, yaw, 'civilian', 'z', dir, L);
      }
    });

    // Dedicated elevated Highway Commuters cruising AKLEH/MEX/Federal/SPRINT & using T'nG / RFID / SmartTAG toll booths!
    this.spawnHighwayTraffic();

    // Side-parked cars hugging KL street curbs for realistic weaving challenge (1 draw call each, culled by distance!)
    this.spawnSideParkedCars();
  }

  private spawnHighwayTraffic(): void {
    // Highways carry Long-Distance Express Coaches & Heavy-Duty Semi Trucks (NOT Rapid KL city buses!)
    const hwOuterTypes: VehicleType[] = ['coach', 'semi', 'sedan', 'myvi', 'semi', 'grab', 'coach', 'taxi'];
    const hwFastTypes: VehicleType[] = ['sedan', 'myvi', 'coupe', 'grab', 'taxi', 'sedan', 'coupe', 'myvi'];
    const laneLocalXs: Record<0 | 1 | 2 | 3, number> = { 0: -5.4, 1: -1.9, 2: 1.9, 3: 5.4 };
    let idx = 0;

    for (const tol of PLAZA_TOLS) {
      const hw = HIGHWAY_SEGMENTS.find((h) => h.id === tol.highwayId);
      if (!hw) continue;

      const placeHwCar = (
        laneIdx: 0 | 1 | 2 | 3,
        alongRaw: number,
        initPhase: VehicleEntity['tollPhase'] = 'cruise',
        initTimer = 0,
        initActiveId: string | null = null,
        initIndicator: IndicatorMode = 'off',
        isTollLoop = false,
        typeOverride?: VehicleType,
      ) => {
        const dirSign: 1 | -1 = laneIdx <= 1 ? -1 : 1;
        const localX = laneLocalXs[laneIdx];
        const along = THREE.MathUtils.clamp(alongRaw, hw.min + 36, hw.max - 36);
        let vx = 0;
        let vz = 0;
        let yaw = 0;
        if (tol.axis === 'z') {
          vx = tol.coord + localX;
          vz = along;
          yaw = dirSign === 1 ? 0 : Math.PI;
        } else {
          // Plaza Tol rotated +90° around Y: local (lx, 0, lz) => world (lz, 0, -lx)
          vx = along;
          vz = tol.coord - localX;
          yaw = dirSign === 1 ? Math.PI / 2 : -Math.PI / 2;
        }
        const isFastLane = laneIdx === 1 || laneIdx === 2;
        const pool = isFastLane ? hwFastTypes : hwOuterTypes;
        const carType = typeOverride ?? pool[idx % pool.length];
        const v = this.spawnVehicle(
          carType,
          vx,
          vz,
          yaw,
          'civilian',
          tol.axis,
          dirSign,
          Math.abs(localX),
          tol.height,
          true,
        );
        v.highwayId = hw.id;
        v.hwMinLim = hw.min + 22;
        v.hwMaxLim = hw.max - 22;
        v.hwCoord = hw.coord;
        v.tollLane = laneIdx;
        v.tollPhase = initPhase;
        v.tollTimer = initTimer;
        v.tollActiveId = initActiveId;
        v.indicator = initIndicator;
        v.isTollLoop = isTollLoop;
        v.tollHomePos = tol.pos;
        idx++;
      };

      // Pool A: 16 continuous Plaza Tol feeder vehicles (4 per lane, independent BOTH directions!)
      // Lane 0 (T'nG, dir -1): front car stuck NO BALANCE + coach + semi + sedan backed up behind!
      placeHwCar(0, tol.pos + 7.5, 'stuck_no_money', 14.0, tol.id, 'hazard', true, 'sedan');
      placeHwCar(0, tol.pos + 21.0, 'approaching', 0, tol.id, 'off', true, 'coach');
      placeHwCar(0, tol.pos + 37.0, 'approaching', 0, tol.id, 'off', true, 'myvi');
      placeHwCar(0, tol.pos + 52.0, 'approaching', 0, tol.id, 'off', true, 'semi');
      // Lane 1 (RFID, dir -1): fast flowing cars triggering auto-open barrier
      placeHwCar(1, tol.pos + 12.0, 'approaching', 0, tol.id, 'off', true, 'coupe');
      placeHwCar(1, tol.pos + 38.0, 'approaching', 0, tol.id, 'off', true, 'sedan');
      placeHwCar(1, tol.pos + 68.0, 'cruise', 0, null, 'off', true, 'myvi');
      placeHwCar(1, tol.pos + 102.0, 'cruise', 0, null, 'off', true, 'grab');
      // Lane 2 (SmartTAG, dir +1): fast flowing cars triggering auto-open barrier
      placeHwCar(2, tol.pos - 14.0, 'approaching', 0, tol.id, 'off', true, 'grab');
      placeHwCar(2, tol.pos - 42.0, 'approaching', 0, tol.id, 'off', true, 'coupe');
      placeHwCar(2, tol.pos - 74.0, 'cruise', 0, null, 'off', true, 'sedan');
      placeHwCar(2, tol.pos - 108.0, 'cruise', 0, null, 'off', true, 'taxi');
      // Lane 3 (T'nG, dir +1): front car tapping card + semi + coach + myvi backed up behind!
      placeHwCar(3, tol.pos - 7.5, 'paying', 3.8, tol.id, 'off', true, 'myvi');
      placeHwCar(3, tol.pos - 22.0, 'approaching', 0, tol.id, 'off', true, 'semi');
      placeHwCar(3, tol.pos - 39.0, 'approaching', 0, tol.id, 'off', true, 'sedan');
      placeHwCar(3, tol.pos - 54.0, 'approaching', 0, tol.id, 'off', true, 'coach');

      // Pool B: 8 full-length highway commuters (2 dedicated per lane — 4 going -1, 4 going +1, NEVER U-turning!)
      const spanMin = hw.min + 70;
      const spanMax = hw.max - 70;
      const perLane = 2;
      ([0, 1, 2, 3] as Array<0 | 1 | 2 | 3>).forEach((laneIdx) => {
        for (let ci = 0; ci < perLane; ci++) {
          const frac = (ci + 0.5) / perLane;
          let along = THREE.MathUtils.lerp(spanMin, spanMax, frac);
          if (Math.abs(along - tol.pos) < 92) {
            along = along < tol.pos ? tol.pos - 135 - ci * 12 : tol.pos + 135 + ci * 12;
          }
          placeHwCar(laneIdx, along, 'cruise', 0, null, 'off', false);
        }
      });
    }
  }

  private spawnSideParkedCars(): void {
    const curbOffset = ROAD_WIDTH * 0.5 - 0.85; // ~4.90m: hugs curb edge without permanently blocking moving traffic
    const parkedTypes: VehicleType[] = ['myvi', 'sedan', 'grab', 'taxi', 'coupe', 'myvi', 'sedan', 'grab'];
    const parkedColors = [0xdc2626, 0xe2e8f0, 0x1e293b, 0x0284c7, 0xd97706, 0x475569, 0x059669, 0x7c3aed];

    const candidates: Array<{ x: number; z: number; yaw: number; typeIdx: number }> = [
      // Central Boulevard (X = 0) — right ahead of spawn toward Bukit Bintang & KLCC
      { x: -curbOffset, z: 22, yaw: 0, typeIdx: 0 },
      { x: curbOffset, z: 38, yaw: Math.PI, typeIdx: 1 },
      { x: -curbOffset, z: -26, yaw: 0, typeIdx: 2 },
      { x: curbOffset, z: -42, yaw: Math.PI, typeIdx: 3 },
      { x: -curbOffset, z: 78, yaw: 0, typeIdx: 4 },
      { x: curbOffset, z: 86, yaw: Math.PI, typeIdx: 5 },
      // Jalan Bukit Bintang (Z = 60)
      { x: -42, z: 60 + curbOffset, yaw: Math.PI / 2, typeIdx: 6 },
      { x: -20, z: 60 - curbOffset, yaw: -Math.PI / 2, typeIdx: 7 },
      { x: 22, z: 60 + curbOffset, yaw: Math.PI / 2, typeIdx: 0 },
      { x: 42, z: 60 - curbOffset, yaw: -Math.PI / 2, typeIdx: 1 },
      { x: 78, z: 60 + curbOffset, yaw: Math.PI / 2, typeIdx: 2 },
      { x: -82, z: 60 - curbOffset, yaw: -Math.PI / 2, typeIdx: 3 },
      // Jalan Sultan Ismail (Z = 0)
      { x: -40, z: curbOffset, yaw: Math.PI / 2, typeIdx: 4 },
      { x: -18, z: -curbOffset, yaw: -Math.PI / 2, typeIdx: 5 },
      { x: 20, z: curbOffset, yaw: Math.PI / 2, typeIdx: 6 },
      { x: 42, z: -curbOffset, yaw: -Math.PI / 2, typeIdx: 7 },
      { x: 82, z: curbOffset, yaw: Math.PI / 2, typeIdx: 0 },
      { x: -82, z: -curbOffset, yaw: -Math.PI / 2, typeIdx: 1 },
      // Side Arterials (X = 60, X = -60, Z = 120)
      { x: 60 - curbOffset, z: 24, yaw: 0, typeIdx: 2 },
      { x: 60 + curbOffset, z: 38, yaw: Math.PI, typeIdx: 3 },
      { x: -60 - curbOffset, z: 22, yaw: 0, typeIdx: 4 },
      { x: -60 + curbOffset, z: 40, yaw: Math.PI, typeIdx: 5 },
      { x: -28, z: 120 + curbOffset, yaw: Math.PI / 2, typeIdx: 6 },
      { x: 32, z: 120 - curbOffset, yaw: -Math.PI / 2, typeIdx: 7 },
    ];

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      // Keep clear of mall/dealership entrances, parking ramps, intersections & existing spawned vehicles
      const nearPortal = ENTERABLE_PORTALS.some((p) => Math.hypot(p.doorX - c.x, p.doorZ - c.z) < 9.5);
      const nearRamp = UNDERGROUND_PARKING_RAMPS.some((r) => Math.hypot(r.entryX - c.x, r.entryZ - c.z) < 10.5);
      const nearOther = this.vehicles.some((v) => Math.hypot(v.x - c.x, v.z - c.z) < 6.2);
      const inIntersection =
        ROAD_COORDS_X.some((rx) => Math.abs(rx - c.x) < 8.5) &&
        ROAD_COORDS_Z.some((rz) => Math.abs(rz - c.z) < 8.5);
      if (nearPortal || nearRamp || nearOther || inIntersection) continue;
      if (this.pointInsideBuilding(c.x, c.z, 1.4)) continue;

      const v = this.spawnVehicle(
        parkedTypes[c.typeIdx % parkedTypes.length],
        c.x,
        c.z,
        c.yaw,
        'none',
        'z',
        1,
        curbOffset,
        0,
        false,
        undefined,
        undefined,
        parkedColors[i % parkedColors.length],
        true,
      );
      v.isSideParked = true;
    }
  }

  private spawnNPC(kind: 'npc' | 'officer', x: number, z: number): CharacterEntity {
    const skins = [0xd4a47e, 0xb8815c, 0x996644, 0xe0b695];
    const shirts = [0xd97706, 0x0f766e, 0xb91c1c, 0x1d4ed8, 0xe2e8f0, 0x4b5563, 0x7c3aed, 0x15803d, 0xdb2777, 0x0284c7, 0xeab308];
    const pants = [0x1f2937, 0x334155, 0x3b2f26, 0x1e3a5f];

    const rig = buildCharacterModel({
      skinColor: skins[Math.floor(Math.random() * skins.length)],
      shirtColor: kind === 'officer' ? 0x143873 : shirts[Math.floor(Math.random() * shirts.length)],
      pantsColor: kind === 'officer' ? 0x0b1c3a : pants[Math.floor(Math.random() * pants.length)],
      hairColor: 0x1a1512,
      isPolice: kind === 'officer',
    });
    if (kind === 'officer') {
      rig.weapons.pistol.visible = true;
    }
    optimizeCharacterMeshCount(rig.group);
    rig.group.position.set(x, 0, z);
    this.scene.add(rig.group);

    const npc: CharacterEntity = {
      id: this.nextId++,
      kind,
      rig,
      x,
      y: 0,
      z,
      yaw: Math.random() * Math.PI * 2,
      speed: kind === 'officer' ? 4.4 : 1.7 + Math.random() * 0.9,
      hp: kind === 'officer' ? 85 : 50,
      alive: true,
      panicked: false,
      walkPhase: Math.random() * Math.PI * 2,
      aiTimer: 2 + Math.random() * 4,
      fireCooldown: 0.9,
      targetAngle: Math.random() * Math.PI * 2,
      deathTimer: 0,
      hitFlash: 0,
      densityAllowed: true,
    };
    this.npcs.push(npc);
    return npc;
  }

  private spawnInitialNPCs(): void {
    // Hard-capped pool of MAX_NPCS (10) recycled seamlessly around the player!
    const anchors: Array<[number, number]> = [
      [-8, 12],
      [9, 14],
      [-7, 26],
      [10, 30],
      [-12, -2],
      [12, 4],
      [-14, 48],
      [14, 52],
      [-6, 68],
      [8, 66],
    ];
    for (let i = 0; i < Math.min(MAX_NPCS, anchors.length); i++) {
      let [px, pz] = anchors[i];
      if (this.pointInsideBuilding(px, pz, 0.9) || this.insideLake(px, pz)) {
        px = (i % 2 === 0 ? -1 : 1) * 7.5;
        pz = 8 + i * 5;
      }
      this.spawnNPC('npc', px, pz);
    }
  }

  private pointInsideBuilding(x: number, z: number, pad = 0): boolean {
    for (const b of this.buildings) {
      if (b.state === 'destroyed') continue;
      if (
        Math.abs(x - b.def.x) < b.def.w * 0.5 + pad &&
        Math.abs(z - b.def.z) < b.def.d * 0.5 + pad
      ) {
        return true;
      }
    }
    return false;
  }

  public startGame(): void {
    try {
      this.sound.unlock();
    } catch {
      // Never block launching on audio issues
    }
    this.phase = 'playing';
    this.camYaw = Math.PI;
    this.camPitch = 0.22;
    this.emitHud();
  }

  public respawn(): void {
    this.sound.unlock();
    this.playerHealth = this.playerMaxHealth;
    this.playerArmor = 60;
    this.wantedHeatTotal = 0;
    this.wantedStars = 0;
    this.timeSinceCrime = 99;
    this.timeSinceSeenByPolice = 99;
    this.crimeBanner = null;
    this.bustedReason = null;

    if (this.activeVehicle) {
      this.activeVehicle.occupiedBy = 'none';
      this.activeVehicle.indicator = 'off';
      this.activeVehicle.rig.glassMat.opacity = this.activeVehicle.destroyed
        ? 0.72
        : this.getTintOpacity(this.activeVehicle.tuning.tint);
      this.activeVehicle = null;
    }
    this.vehicleCamMode = 'chase';
    this.insideInterior = null;
    this.currentMallFloor = 0;
    this.currentMallStoreName = null;
    this.activeShop = null;
    this.shopMenuOpen = false;
    (Object.keys(this.interiors) as InteriorId[]).forEach((k) => {
      const r = this.interiors[k];
      if (!r) return;
      r.light.visible = false;
      r.group.visible = false;
    });
    this.ridingTrain = null;
    this.insideStation = null;
    this.stationLights.forEach((l) => (l.visible = false));
    this.birdsEye = false;
    this.fog.near = this.baseFogNear;
    this.fog.far = this.baseFogFar;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 18;
    this.playerVy = 0;
    this.playerYaw = Math.PI;
    this.camYaw = Math.PI;
    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);

    // Clear pursuing officers
    this.npcs = this.npcs.filter((n) => {
      if (n.kind === 'officer') {
        this.scene.remove(n.rig.group);
        return false;
      }
      return true;
    });

    this.vehicles.forEach((v) => {
      if (v.type === 'police') {
        v.occupiedBy = 'civilian';
        v.officerSpawned = false;
      }
    });

    this.ammo = {
      none: 0,
      pistol: WEAPONS.pistol.magSize,
      rifle: WEAPONS.rifle.magSize,
      rpg: WEAPONS.rpg.magSize,
    };
    this.phase = 'playing';
    this.emitHud();
  }

  public toggleMute(): void {
    this.sound.setMuted(!this.sound.isMuted());
    this.emitHud();
  }

  public setMasterVolume(vol: number): void {
    this.sound.setMasterVolume(vol);
    this.emitHud();
  }

  public setRadioPlaying(playing: boolean): void {
    this.radioPlaying = playing;
  }

  public selectWeapon(w: WeaponId): void {
    if (this.currentWeapon === w) return;
    this.currentWeapon = w;
    this.reloadTimer = 0;
    this.updatePlayerWeaponVisual();
    this.emitHud();
  }

  private getTintOpacity(tint: VehicleTuningState['tint']): number {
    return tint === 'dark' ? 0.78 : tint === 'smoke' ? 0.56 : 0.36;
  }

  public setVehicleIndicator(mode: IndicatorMode): void {
    if (!this.activeVehicle) return;
    const next: IndicatorMode = this.activeVehicle.indicator === mode ? 'off' : mode;
    this.activeVehicle.indicator = next;
    if (next !== 'off') {
      this.signalBlinkOn = true;
      this.signalTimer = 0;
      this.sound.playSignalTick(true);
    }
    this.emitHud();
  }

  public updateVehicleTuning(patch: Partial<VehicleTuningState>): void {
    const v = this.activeVehicle;
    if (!v) return;
    const prevRimStyle = v.tuning.rimStyle;
    v.tuning = { ...v.tuning, ...patch };
    const t = v.tuning;

    // Rebuild 3D wheels & chassis when rim shape changes so every style is physically distinct!
    if (patch.rimStyle && patch.rimStyle !== prevRimStyle) {
      this.scene.remove(v.rig.group);
      const nextRig = isDealershipVehicleType(v.type)
        ? buildDealershipVehicleModel(v.type, t.paintHex, {
            rimHex: t.rimHex,
            rimStyle: t.rimStyle,
            finish: t.finish,
            spoiler: t.spoiler,
            bumper: t.bumper ?? 'stock',
            plateText: t.plateText ?? DEFAULT_PLATE_TEXT,
            plateStyle: t.plateStyle ?? 'my_black',
            underglowHex: t.underglowHex,
            versionId: t.versionId,
          })
        : buildVehicleModel(v.type, t.paintHex, t.rimStyle);
      nextRig.group.position.set(v.x, v.y, v.z);
      nextRig.group.rotation.y = v.yaw;
      this.scene.add(nextRig.group);
      v.rig = nextRig;
    }

    v.rig.paintMat.color.set(t.paintHex);
    if (t.finish === 'gloss') {
      v.rig.paintMat.metalness = 0.25;
      v.rig.paintMat.roughness = 0.08;
    } else if (t.finish === 'metallic') {
      v.rig.paintMat.metalness = 0.78;
      v.rig.paintMat.roughness = 0.16;
    } else {
      v.rig.paintMat.metalness = 0.08;
      v.rig.paintMat.roughness = 0.62;
    }

    v.rig.rimMat.color.setHex(t.rimHex);

    if (t.underglowHex !== null) {
      v.rig.underglowMat.color.setHex(t.underglowHex);
      v.rig.underglowMesh.visible = true;
    } else {
      v.rig.underglowMesh.visible = false;
    }

    v.rig.lipSpoiler.visible = t.spoiler === 'lip';
    v.rig.gtSpoiler.visible = t.spoiler === 'gt';
    if (v.rig.ducktailSpoiler) v.rig.ducktailSpoiler.visible = t.spoiler === 'ducktail';
    if (v.rig.roofWingSpoiler) v.rig.roofWingSpoiler.visible = t.spoiler === 'roof_wing';

    const activeBumper = t.bumper ?? 'stock';
    if (v.rig.bumperSportGroup) v.rig.bumperSportGroup.visible = activeBumper === 'sport';
    if (v.rig.bumperAggressiveGroup) v.rig.bumperAggressiveGroup.visible = activeBumper === 'aggressive';
    if (v.rig.bumperOffroadGroup) v.rig.bumperOffroadGroup.visible = activeBumper === 'offroad';

    if ((patch.plateText !== undefined || patch.plateStyle !== undefined) && v.rig.plateMat) {
      const oldTex = v.rig.plateMat.map;
      v.rig.plateMat.map = makeLicensePlateTexture(
        t.plateText ?? DEFAULT_PLATE_TEXT,
        t.plateStyle ?? 'my_black',
      );
      v.rig.plateMat.needsUpdate = true;
      oldTex?.dispose();
    }

    if (!v.destroyed && this.vehicleCamMode !== 'cockpit') {
      v.rig.glassMat.opacity = this.getTintOpacity(t.tint);
    }
    this.emitHud();
  }

  public repairActiveVehicle(): void {
    const v = this.activeVehicle;
    if (!v) return;
    v.hp = v.maxHp;
    v.crashCount = 0;
    v.destroyed = false;
    v.smokeTimer = 0;
    v.rig.glassMat.color.setHex(0x88b4cc);
    v.rig.glassMat.opacity = this.vehicleCamMode === 'cockpit' ? 0.14 : this.getTintOpacity(v.tuning.tint);
    repairVehicleBody(v.rig);
    this.crimeBanner = `${v.name} · Free Workshop Repair`;
    this.crimeBannerTimer = 1.8;
    this.emitHud();
  }

  public toggleVehicleCamera(): void {
    const order: Array<'chase' | 'far' | 'cockpit'> = ['chase', 'cockpit', 'far'];
    const idx = order.indexOf(this.vehicleCamMode);
    this.vehicleCamMode = order[(idx + 1) % order.length];
    if (this.vehicleCamMode === 'cockpit') {
      this.cockpitYawOffset = 0;
      this.cockpitPitchOffset = -0.14;
    }
    if (this.activeVehicle) {
      this.activeVehicle.rig.glassMat.opacity =
        this.vehicleCamMode === 'cockpit' ? 0.14 : this.getTintOpacity(this.activeVehicle.tuning.tint);
      const label =
        this.vehicleCamMode === 'cockpit'
          ? 'Interior Cockpit · Drag to Look Around'
          : this.vehicleCamMode === 'far'
            ? 'Wide Chase View'
            : 'Chase View';
      this.crimeBanner = label;
      this.crimeBannerTimer = 1.6;
    }
    this.emitHud();
  }

  public teleportTo(landmarkId: string): void {
    const dest = LANDMARK_DESTINATIONS.find((l) => l.id === landmarkId);
    if (!dest) return;
    this.sound.unlock();
    this.propertyMenuOpen = false;
    if (this.insideInterior) {
      this.clearShowroomPreview();
      this.showroomState = null;
      const prevRoom = this.interiors[this.insideInterior];
      if (prevRoom) {
        prevRoom.light.visible = false;
        prevRoom.group.visible = false;
      }
      this.insideInterior = null;
      this.activeParkingMall = null;
      this.currentMallFloor = 0;
      this.currentMallStoreName = null;
      this.activeShop = null;
      this.shopMenuOpen = false;
    }
    if (this.raceStatus) {
      this.cleanupRaceEntities();
      this.hideRaceShowcase();
      this.raceStatus = null;
    }
    this.ridingTrain = null;
    if (this.insideStation) {
      this.stationLights.forEach((l) => (l.visible = false));
      this.insideStation = null;
    }
    this.playerRig.group.visible = true;
    this.birdsEye = false;
    this.fog.near = this.baseFogNear;
    this.fog.far = this.baseFogFar;
    this.playerX = dest.x;
    this.playerY = dest.y;
    this.playerZ = dest.z;
    this.playerYaw = dest.yaw;
    this.camYaw = dest.yaw;
    if (this.activeVehicle) {
      this.activeVehicle.x = dest.x;
      this.activeVehicle.y = dest.y;
      this.activeVehicle.z = dest.z;
      this.activeVehicle.yaw = dest.yaw;
      this.activeVehicle.speed = 0;
      this.activeVehicle.isHighway = dest.y > 2;
    } else {
      this.playerRig.group.position.set(dest.x, dest.y, dest.z);
      this.playerRig.group.rotation.y = dest.yaw;
    }
    this.crimeBanner = `Arrived · ${dest.name}`;
    this.crimeBannerTimer = 2.2;
    this.paused = false;
    if (landmarkId === 'kl_cny_circuit') {
      this.openRaceMenu();
      return;
    }
    if (
      landmarkId === 'chinese_kampung' ||
      landmarkId === 'kampung_temple' ||
      landmarkId === 'gombak_toll' ||
      landmarkId === 'sempah_tunnel' ||
      landmarkId === 'genting_turnoff' ||
      landmarkId === 'bentong_exit'
    ) {
      // Warm golden evening sunset lighting so glowing red lanterns, tunnel lights & brake lights shine brightly!
      this.setTimeHour(18.25);
    }
    this.emitHud();
  }

  public setBirdsEye(enabled: boolean): void {
    if (this.birdsEye === enabled) return;
    this.birdsEye = enabled;
    if (enabled) {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.birdsEyePos.set(
        this.insideInterior ? 0 : this.playerX,
        0,
        this.insideInterior ? 0 : this.playerZ,
      );
      this.birdsEyeHeight = 310;
      this.camera.far = 980;
      this.camera.updateProjectionMatrix();
      this.fog.near = 280;
      this.fog.far = 980;
      this.paused = false;
    } else {
      this.camera.far = BASE_CAMERA_FAR;
      this.camera.updateProjectionMatrix();
      this.fog.near = this.baseFogNear;
      this.fog.far = this.baseFogFar;
    }
    this.emitHud();
  }

  public toggleBirdsEye(): void {
    this.setBirdsEye(!this.birdsEye);
  }

  private ensureInterior(id: InteriorId): InteriorRoomRig | null {
    const existing = this.interiors[id];
    if (existing) return existing;
    try {
      let rig: InteriorRoomRig;
      if (id === 'oprus_showroom') {
        const s = buildShowroomInterior('oprus', this.textures);
        this.showroomTurntables.oprus = s.turntable;
        rig = s.rig;
      } else if (id === 'rahmah_auto') {
        const s = buildShowroomInterior('rahmah', this.textures);
        this.showroomTurntables.rahmah = s.turntable;
        rig = s.rig;
      } else if (id === 'property_double_storey') {
        rig = buildPropertyInterior('double_storey', this.textures);
      } else if (id === 'property_bungalow') {
        rig = buildPropertyInterior('bungalow', this.textures);
      } else if (id === 'property_condo_pool') {
        rig = buildPropertyInterior('condo_pool', this.textures);
      } else if (id === 'property_park_tower') {
        rig = buildPropertyInterior('park_tower', this.textures);
      } else {
        rig = buildInteriorRoom(id, this.textures);
      }
      rig.light.visible = false;
      rig.group.visible = false;
      this.interiors[id] = rig;
      this.scene.add(rig.group);
      if (id === 'pavilion_parking' && !this.parkingCarsSpawned) {
        this.parkingCarsSpawned = true;
        this.spawnParkingInteriorVehicles();
      }
      return rig;
    } catch (err) {
      console.error('Failed to build interior:', id, err);
      this.crimeBanner = 'Could not load interior on this device';
      this.crimeBannerTimer = 2.6;
      return null;
    }
  }

  public enterInterior(id: InteriorId, preserveExit = false): void {
    const portal = ENTERABLE_PORTALS.find((p) => p.id === id);
    const room = this.ensureInterior(id);
    if (!portal || !room) return;
    this.sound.unlock();
    const canBringCar = id === 'pavilion_parking' || id === 'property_park_tower';
    const drivenCar = canBringCar ? this.activeVehicle : null;
    const wasDriving = !!this.activeVehicle;
    if (this.activeVehicle && !canBringCar) {
      this.exitVehicle();
    }
    this.birdsEye = false;
    this.fog.near = this.baseFogNear;
    this.fog.far = this.baseFogFar;
    (Object.keys(this.interiors) as InteriorId[]).forEach((k) => {
      const r = this.interiors[k];
      if (!r) return;
      r.light.visible = k === id;
      r.group.visible = k === id;
    });
    if (!preserveExit) {
      if (this.pendingRampEntry && id === 'pavilion_parking') {
        const ramp = this.pendingRampEntry;
        this.savedOutsidePos = { x: ramp.entryX, y: 0, z: ramp.entryZ + 5.5, yaw: 0 };
        this.activeParkingMall = {
          name: `${ramp.mallName} Parking B1`,
          exitX: ramp.entryX,
          exitZ: ramp.entryZ + 5.5,
          exitYaw: 0,
        };
      } else {
        this.savedOutsidePos = { x: portal.doorX, y: 0, z: portal.doorZ + 4, yaw: portal.exitYaw };
        this.activeParkingMall = id === 'pavilion_parking'
          ? { name: 'Pavilion KL Parking B1', exitX: portal.doorX, exitZ: portal.doorZ + 4, exitYaw: portal.exitYaw }
          : null;
      }
    }
    this.pendingRampEntry = null;
    this.insideInterior = id;
    this.currentMallFloor = 0;
    this.currentMallStoreName = null;
    this.activeShop = null;
    this.shopMenuOpen = false;

    const dealer = getDealershipByInteriorId(id);
    if (dealer) {
      // Auto-switch immediately to the showroom vehicle turntable & release pointer lock for browsing
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // ignore
        }
      }
      this.pointerLocked = false;
      const firstModel = dealer.models[0];
      const firstVer = firstModel.versions[0];
      const initRim =
        firstModel.rims.find(
          (r) =>
            r.hex === (firstVer.defaultRimHex ?? firstModel.rims[0].hex) &&
            (!firstVer.defaultRimStyle || r.spokeStyle === firstVer.defaultRimStyle),
        ) ??
        firstModel.rims.find((r) => r.spokeStyle === firstVer.defaultRimStyle) ??
        firstModel.rims.find((r) => r.hex === (firstVer.defaultRimHex ?? firstModel.rims[0].hex)) ??
        firstModel.rims[0];
      this.showroomState = {
        dealershipId: dealer.id,
        modelId: firstModel.id,
        versionIndex: 0,
        paintHex: firstVer.defaultPaintHex ?? firstModel.paints[0].hex,
        rimHex: firstVer.defaultRimHex ?? initRim.hex,
        rimStyle: firstVer.defaultRimStyle ?? initRim.spokeStyle,
        spoiler: firstVer.spoiler,
        bumper: firstVer.bumper ?? 'stock',
        plateText: dealer.id === 'oprus' ? 'OPRUS 1' : 'RAHMAH 1',
        plateStyle: dealer.id === 'oprus' ? 'gold' : 'my_black',
      };
      this.showroomOrbitYaw = 0.62;
      this.showroomOrbitPitch = 0.22;
      this.showroomOrbitAuto = true;
      this.playerRig.group.visible = false;
      this.rebuildShowroomPreview();
      this.crimeBanner = `Welcome to ${dealer.name} · All Vehicles FREE`;
      this.crimeBannerTimer = 2.8;
      this.emitHud();
      return;
    }

    this.clearShowroomPreview();
    this.showroomState = null;
    if (drivenCar) {
      drivenCar.interiorId = id;
      drivenCar.x = room.spawnX;
      drivenCar.y = room.floorY;
      drivenCar.z = room.spawnZ - 2.0;
      drivenCar.yaw = Math.PI;
      drivenCar.speed = 0;
      drivenCar.rig.group.position.set(drivenCar.x, drivenCar.y, drivenCar.z);
      drivenCar.rig.group.rotation.y = drivenCar.yaw;
      drivenCar.rig.group.visible = true;
      this.playerX = drivenCar.x;
      this.playerY = drivenCar.y;
      this.playerZ = drivenCar.z;
      this.playerYaw = Math.PI;
      this.playerRig.group.visible = false;
    } else {
      this.playerX = room.spawnX;
      this.playerY = room.floorY;
      this.playerZ = room.spawnZ;
      this.playerVy = 0;
      this.playerGrounded = true;
      this.playerYaw = Math.PI;
      this.playerRig.group.visible = true;
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    }
    this.camYaw = Math.PI;
    this.camPitch = 0.16;
    this.updateDistanceCulling();
    this.crimeBanner =
      id === 'pavilion_parking'
        ? wasDriving
          ? `Drove into ${this.activeParkingMall?.name ?? 'Underground Parking B1'}`
          : `Entered ${this.activeParkingMall?.name ?? 'Underground Parking B1'}`
        : room.isMultiFloor
          ? `Entered ${portal.name} · 5 Floors · CNY Event`
          : `Entered ${portal.name} · CNY 2027 Sale`;
    this.crimeBannerTimer = 2.6;
    this.emitHud();
  }

  private clearShowroomPreview(): void {
    if (this.showroomPreviewRig) {
      this.showroomPreviewRig.group.parent?.remove(this.showroomPreviewRig.group);
      this.showroomPreviewRig.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      this.showroomPreviewRig = null;
    }
  }

  private rebuildShowroomPreview(): void {
    if (!this.showroomState) return;
    this.clearShowroomPreview();
    const turntable = this.showroomTurntables[this.showroomState.dealershipId];
    if (!turntable) return;
    const model = getDealershipModel(this.showroomState.modelId as DealershipVehicleType);
    const ver = model.versions[this.showroomState.versionIndex] ?? model.versions[0];
    const paint = model.paints.find((p) => p.hex === this.showroomState!.paintHex) ?? model.paints[0];
    const rim =
      model.rims.find(
        (r) => r.hex === this.showroomState!.rimHex && r.spokeStyle === this.showroomState!.rimStyle,
      ) ??
      model.rims.find((r) => r.spokeStyle === this.showroomState!.rimStyle) ??
      model.rims[0];

    const rig = buildDealershipVehicleModel(model.id, paint.hex, {
      rimHex: this.showroomState.rimHex ?? rim.hex,
      rimStyle: this.showroomState.rimStyle ?? rim.spokeStyle,
      finish: paint.finish,
      spoiler: this.showroomState.spoiler,
      bumper: this.showroomState.bumper,
      plateText: this.showroomState.plateText,
      plateStyle: this.showroomState.plateStyle,
      underglowHex: ver.underglowHex,
      versionId: ver.id,
    });
    // Sit tire contact patch precisely on turntable top (y = 0.28)
    rig.group.position.set(0, 0.28, 0);
    rig.group.rotation.y = 0;
    turntable.add(rig.group);
    this.showroomPreviewRig = rig;
  }

  public selectShowroomVehicle(modelId: DealershipVehicleType): void {
    if (!this.showroomState) return;
    const model = getDealershipModel(modelId);
    const ver = model.versions[0];
    const initRim =
      model.rims.find(
        (r) =>
          r.hex === (ver.defaultRimHex ?? model.rims[0].hex) &&
          (!ver.defaultRimStyle || r.spokeStyle === ver.defaultRimStyle),
      ) ??
      model.rims.find((r) => r.spokeStyle === ver.defaultRimStyle) ??
      model.rims.find((r) => r.hex === (ver.defaultRimHex ?? model.rims[0].hex)) ??
      model.rims[0];
    this.showroomState = {
      dealershipId: this.showroomState.dealershipId,
      modelId: model.id,
      versionIndex: 0,
      paintHex: ver.defaultPaintHex ?? model.paints[0].hex,
      rimHex: ver.defaultRimHex ?? initRim.hex,
      rimStyle: ver.defaultRimStyle ?? initRim.spokeStyle,
      spoiler: ver.spoiler,
      bumper: ver.bumper ?? 'stock',
      plateText: this.showroomState.plateText,
      plateStyle: this.showroomState.plateStyle,
    };
    this.rebuildShowroomPreview();
    this.emitHud();
  }

  public selectShowroomVersion(versionIndex: number): void {
    if (!this.showroomState) return;
    const model = getDealershipModel(this.showroomState.modelId as DealershipVehicleType);
    const idx = Math.max(0, Math.min(model.versions.length - 1, versionIndex));
    const ver = model.versions[idx];
    const nextRimHex = ver.defaultRimHex ?? this.showroomState.rimHex;
    const nextRim =
      model.rims.find(
        (r) => r.hex === nextRimHex && (!ver.defaultRimStyle || r.spokeStyle === ver.defaultRimStyle),
      ) ??
      model.rims.find((r) => r.spokeStyle === ver.defaultRimStyle) ??
      model.rims.find((r) => r.hex === nextRimHex) ??
      model.rims[0];
    this.showroomState = {
      ...this.showroomState,
      versionIndex: idx,
      paintHex: ver.defaultPaintHex ?? this.showroomState.paintHex,
      rimHex: ver.defaultRimHex ?? nextRim.hex,
      rimStyle: ver.defaultRimStyle ?? nextRim.spokeStyle,
      spoiler: ver.spoiler,
      bumper: ver.bumper ?? 'stock',
    };
    this.rebuildShowroomPreview();
    this.emitHud();
  }

  public selectShowroomPaint(paintHex: number): void {
    if (!this.showroomState) return;
    this.showroomState = { ...this.showroomState, paintHex };
    this.rebuildShowroomPreview();
    this.emitHud();
  }

  public selectShowroomRim(rimHex: number, rimStyle?: RimStyle): void {
    if (!this.showroomState) return;
    const model = getDealershipModel(this.showroomState.modelId as DealershipVehicleType);
    const match = rimStyle
      ? model.rims.find((r) => r.hex === rimHex && r.spokeStyle === rimStyle)
      : model.rims.find((r) => r.hex === rimHex);
    this.showroomState = {
      ...this.showroomState,
      rimHex,
      rimStyle: rimStyle ?? match?.spokeStyle ?? this.showroomState.rimStyle,
    };
    this.rebuildShowroomPreview();
    this.emitHud();
  }

  public selectShowroomSpoiler(spoiler: SpoilerStyle): void {
    if (!this.showroomState) return;
    this.showroomState = { ...this.showroomState, spoiler };
    this.rebuildShowroomPreview();
    this.emitHud();
  }

  public selectShowroomBumper(bumper: BumperStyle): void {
    if (!this.showroomState) return;
    this.showroomState = { ...this.showroomState, bumper };
    this.rebuildShowroomPreview();
    this.emitHud();
  }

  public selectShowroomPlateText(plateText: string): void {
    if (!this.showroomState) return;
    const cleaned = plateText.toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, 10);
    this.showroomState = { ...this.showroomState, plateText: cleaned };
    if (this.showroomPreviewRig?.plateMat) {
      const oldTex = this.showroomPreviewRig.plateMat.map;
      this.showroomPreviewRig.plateMat.map = makeLicensePlateTexture(
        cleaned || 'KL',
        this.showroomState.plateStyle,
      );
      this.showroomPreviewRig.plateMat.needsUpdate = true;
      oldTex?.dispose();
    }
    this.emitHud();
  }

  public selectShowroomPlateStyle(plateStyle: LicensePlateStyle): void {
    if (!this.showroomState) return;
    this.showroomState = { ...this.showroomState, plateStyle };
    if (this.showroomPreviewRig?.plateMat) {
      const oldTex = this.showroomPreviewRig.plateMat.map;
      this.showroomPreviewRig.plateMat.map = makeLicensePlateTexture(
        this.showroomState.plateText,
        plateStyle,
      );
      this.showroomPreviewRig.plateMat.needsUpdate = true;
      oldTex?.dispose();
    }
    this.emitHud();
  }

  public buyShowroomVehicleFree(): void {
    if (!this.showroomState) return;
    const dealer = DEALERSHIPS[this.showroomState.dealershipId];
    const model = getDealershipModel(this.showroomState.modelId as DealershipVehicleType);
    const ver = model.versions[this.showroomState.versionIndex] ?? model.versions[0];
    const paint = model.paints.find((p) => p.hex === this.showroomState!.paintHex) ?? model.paints[0];
    const rim =
      model.rims.find(
        (r) => r.hex === this.showroomState!.rimHex && r.spokeStyle === this.showroomState!.rimStyle,
      ) ??
      model.rims.find((r) => r.spokeStyle === this.showroomState!.rimStyle) ??
      model.rims[0];

    const chosenSpoiler = this.showroomState.spoiler;
    const chosenBumper = this.showroomState.bumper;
    const chosenRimHex = this.showroomState.rimHex ?? rim.hex;
    const chosenRimStyle = this.showroomState.rimStyle ?? rim.spokeStyle;
    const chosenPlateText = sanitizePlateText(this.showroomState.plateText);
    const chosenPlateStyle = this.showroomState.plateStyle;

    // Exit showroom cleanly first
    this.clearShowroomPreview();
    this.showroomState = null;
    if (this.insideInterior) {
      const prevRoom = this.interiors[this.insideInterior];
      if (prevRoom) {
        prevRoom.light.visible = false;
        prevRoom.group.visible = false;
      }
      this.insideInterior = null;
    }

    // Spawn the exact configured realistic vehicle right outside the showroom
    const v = this.spawnVehicle(
      model.id,
      dealer.spawnOutX,
      dealer.spawnOutZ,
      dealer.spawnOutYaw,
      'player',
      'z',
      1,
      2.6,
      0,
      false,
      undefined,
      undefined,
      paint.hex,
    );
    v.name = `${model.name} · ${ver.name}`;
    v.customMaxSpeed = ver.maxSpeedMs;
    v.customAccel = ver.accelPower;
    v.customTurnRate = ver.turnRate;
    v.tuning = {
      paintHex: paint.hex,
      finish: paint.finish,
      rimHex: chosenRimHex,
      rimStyle: chosenRimStyle,
      underglowHex: ver.underglowHex,
      spoiler: chosenSpoiler,
      bumper: chosenBumper,
      plateText: chosenPlateText,
      plateStyle: chosenPlateStyle,
      tint: 'smoke',
      engineStage: 0,
      versionId: ver.id,
    };
    // Rebuild live mesh with exact rim spoke style + finish + spoiler + bumper + plate + underglow + version body kit
    this.scene.remove(v.rig.group);
    const customRig = buildDealershipVehicleModel(model.id, paint.hex, {
      rimHex: chosenRimHex,
      rimStyle: chosenRimStyle,
      finish: paint.finish,
      spoiler: chosenSpoiler,
      bumper: chosenBumper,
      plateText: chosenPlateText,
      plateStyle: chosenPlateStyle,
      underglowHex: ver.underglowHex,
      versionId: ver.id,
    });
    customRig.group.position.set(v.x, v.y, v.z);
    customRig.group.rotation.y = v.yaw;
    this.scene.add(customRig.group);
    v.rig = customRig;

    // Auto-seat player directly into their brand-new free car!
    this.activeVehicle = v;
    this.playerX = v.x;
    this.playerY = v.y;
    this.playerZ = v.z;
    this.playerYaw = v.yaw;
    this.camYaw = v.yaw;
    this.camPitch = 0.24;
    this.playerRig.group.visible = false;
    this.vehicleCamMode = 'chase';
    this.sound.playCarDoor();
    this.crimeBanner = `Claimed Free! ${model.name} (${ver.name}) · RM 0`;
    this.crimeBannerTimer = 3.8;
    this.emitHud();
  }

  public exitShowroom(): void {
    this.clearShowroomPreview();
    this.showroomState = null;
    this.exitInterior();
  }

  public exitInterior(): void {
    if (!this.insideInterior) return;
    this.clearShowroomPreview();
    this.showroomState = null;
    const prevId = this.insideInterior;
    const portal = ENTERABLE_PORTALS.find((p) => p.id === prevId);
    const prevParkingLabel = this.activeParkingMall?.name ?? null;
    const exitRoom = this.interiors[prevId];
    if (exitRoom) {
      exitRoom.light.visible = false;
      exitRoom.group.visible = false;
    }
    this.insideInterior = null;
    this.activeParkingMall = null;
    this.currentMallFloor = 0;
    this.currentMallStoreName = null;
    this.activeShop = null;
    this.shopMenuOpen = false;
    this.playerX = this.savedOutsidePos.x;
    this.playerY = this.savedOutsidePos.y;
    this.playerZ = this.savedOutsidePos.z;
    this.playerVy = 0;
    this.playerGrounded = true;
    this.playerYaw = this.savedOutsidePos.yaw;
    this.camYaw = this.savedOutsidePos.yaw;
    if (this.activeVehicle) {
      const car = this.activeVehicle;
      car.interiorId = null;
      car.x = this.savedOutsidePos.x;
      car.y = this.savedOutsidePos.y;
      car.z = this.savedOutsidePos.z;
      car.yaw = this.savedOutsidePos.yaw;
      car.speed = 0;
      car.rig.group.position.set(car.x, car.y, car.z);
      car.rig.group.rotation.y = car.yaw;
      car.rig.group.visible = true;
      this.playerRig.group.visible = false;
    } else {
      this.playerRig.group.visible = true;
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    }
    this.updateDistanceCulling();
    this.crimeBanner = prevParkingLabel
      ? `Exited ${prevParkingLabel}`
      : portal
        ? `Exited ${portal.name}`
        : 'Returned to street';
    this.crimeBannerTimer = 1.8;
    this.emitHud();
  }

  private spawnParkingInteriorVehicles(): void {
    const parkRoom = this.interiors['pavilion_parking'];
    if (!parkRoom) return;
    const bays: Array<[VehicleType, number, number, number, number]> = [
      ['escalade', -21, -24, 0, 0x111827],
      ['hellcat', -11, -24, 0, 0xb91c1c],
      ['gklass', 11, -24, 0, 0x1f2937],
      ['artera', 21, -24, 0, 0xe2e8f0],
      ['s70', -21, 14, Math.PI, 0x0f766e],
      ['city', -11, 14, Math.PI, 0x1d4ed8],
      ['myvi_rs', 11, 14, Math.PI, 0xef4444],
      ['vios', 21, 14, Math.PI, 0xd4d4d8],
    ];
    for (const [type, lx, lz, yaw, color] of bays) {
      const car = this.spawnVehicle(
        type,
        parkRoom.centerX + lx,
        parkRoom.centerZ + lz,
        yaw,
        'none',
        'z',
        1,
        0,
        parkRoom.floorY,
        false,
        undefined,
        undefined,
        color,
      );
      car.interiorId = 'pavilion_parking';
      car.rig.group.visible = false;
    }
  }

  private savePropertyPlots(): void {
    try {
      window.localStorage.setItem('klheat_property_plots_v2', JSON.stringify(this.propertyPlots));
      window.localStorage.setItem('klheat_custom_property', this.propertyPlots[0]?.builtType ?? 'empty');
    } catch {
      // ignore storage errors
    }
  }

  private rebuildPropertyVehicles(): void {
    // Remove any previously spawned property vehicles across ALL 4 plots
    for (const old of this.propertyVehicles) {
      if (this.activeVehicle === old) {
        this.exitVehicle();
      }
      this.scene.remove(old.rig.group);
      const idx = this.vehicles.indexOf(old);
      if (idx >= 0) this.vehicles.splice(idx, 1);
    }
    this.propertyVehicles = [];
    this.propertyPlotVehicles = PROPERTY_PLOTS.map(() => []);

    const addPropCar = (
      plotIdx: number,
      type: VehicleType,
      x: number,
      y: number,
      z: number,
      yaw: number,
      color: number,
      interiorId: InteriorId | null = null,
    ) => {
      const car = this.spawnVehicle(type, x, z, yaw, 'none', 'z', 1, 0, y, false, undefined, undefined, color);
      car.interiorId = interiorId;
      car.isPropertyCar = true;
      car.rig.group.visible = interiorId === this.insideInterior;
      this.propertyVehicles.push(car);
      this.propertyPlotVehicles[plotIdx].push(car);
    };

    this.propertyPlots.forEach((plot, pIdx) => {
      if (!plot.owned || plot.builtType === 'empty') return;
      const px = plot.x;
      const pz = plot.z;
      if (plot.builtType === 'double_storey') {
        addPropCar(pIdx, 'gklass', px - 4.2, 0, pz + 9.2, Math.PI, 0x111827);
      } else if (plot.builtType === 'bungalow') {
        addPropCar(pIdx, 'escalade', px - 5.5, 0, pz + 8.5, Math.PI, 0x1e293b);
        addPropCar(pIdx, 'artera', px + 5.5, 0, pz + 8.5, Math.PI, 0xdc2626);
      } else if (plot.builtType === 'condo_pool') {
        addPropCar(pIdx, 'hellcat', px - 5.2, 0, pz + 11.5, Math.PI, 0x7c3aed);
        addPropCar(pIdx, 'artera', px + 5.2, 0, pz + 11.5, Math.PI, 0xf8fafc);
      } else if (plot.builtType === 'park_tower') {
        addPropCar(pIdx, 'escalade', px - 5.0, 0, pz + 12.2, Math.PI, 0x0f172a);
        addPropCar(pIdx, 'tacoma', px + 5.0, 0, pz + 12.2, Math.PI, 0x14532d);
        if (pIdx === this.activePlotId) {
          const tRoom = this.ensureInterior('property_park_tower');
          if (tRoom) {
            const bays: Array<[VehicleType, number, number, number, number]> = [
              ['hellcat', -18.2, -11.3, Math.PI / 2, 0xef4444],
              ['artera', -18.2, -5.9, Math.PI / 2, 0x0ea5e9],
              ['gklass', -18.2, 4.9, Math.PI / 2, 0x111827],
              ['s70', 18.2, -11.3, -Math.PI / 2, 0xd4d4d8],
              ['city', 18.2, -5.9, -Math.PI / 2, 0x1d4ed8],
              ['myvi_rs', 18.2, 4.9, -Math.PI / 2, 0xfacc15],
            ];
            for (const [t, lx, lz, yaw, col] of bays) {
              addPropCar(pIdx, t, tRoom.centerX + lx, tRoom.floorY, tRoom.centerZ + lz, yaw, col, 'property_park_tower');
            }
          }
        }
      }
    });
  }

  private rebuildPropertyExterior(): void {
    // Dispose and rebuild all 4 property plot groups
    PROPERTY_PLOTS.forEach((pDef, idx) => {
      const old = this.propertyPlotGroups[idx];
      if (old) {
        this.scene.remove(old);
        old.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.geometry?.dispose();
            const mat = mesh.material;
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else mat?.dispose();
          }
        });
        this.propertyPlotGroups[idx] = null;
      }
      const plot = this.propertyPlots[idx];
      const ext = buildPropertyExterior(plot.owned ? plot.builtType : 'empty', {
        lotLabel: `LOT ${idx + 1}`,
        forSalePrice: plot.owned ? 0 : plot.price,
        gateOpen: plot.gateOpen,
      });
      // Merge static opaque plot geometry while keeping sliding/swing/boom gate nodes animated!
      const gateSkip = new Set<THREE.Object3D>();
      const gateAnim = ext.userData.gateAnim as
        | { kind: 'slide' | 'boom'; node?: THREE.Object3D }
        | { kind: 'swing'; leaves?: Array<{ node: THREE.Object3D }> }
        | undefined;
      if (gateAnim) {
        if ('node' in gateAnim && gateAnim.node) gateSkip.add(gateAnim.node);
        if ('leaves' in gateAnim && Array.isArray(gateAnim.leaves)) {
          for (const lf of gateAnim.leaves) {
            if (lf?.node) gateSkip.add(lf.node);
          }
        }
      }
      mergeStaticCitySubtree(ext, {
        skipObject: (o) => gateSkip.has(o),
        targetParent: ext,
      });
      disableShadowsRecursively(ext);
      ext.position.set(pDef.x, 0, pDef.z);
      this.scene.add(ext);
      this.propertyPlotGroups[idx] = ext;
      if (idx === 0) this.propertyExteriorGroup = ext;

      const beacon = this.propertyPlotBeacons[idx];
      if (beacon) {
        const spec = getPropertySpec(plot.builtType);
        const col = new THREE.Color(plot.owned ? (spec ? spec.accent : '#fbbf24') : '#22c55e');
        beacon.traverse((obj) => {
          const m = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
          if (m && m.color) m.color.copy(col);
        });
      }
    });
  }

  public selectPropertyPlot(plotId: number): void {
    if (plotId < 0 || plotId >= this.propertyPlots.length) return;
    this.activePlotId = plotId;
    this.customProperty = this.propertyPlots[plotId].builtType;
    this.emitHud();
  }

  public buyPropertyPlot(plotId: number): void {
    const plot = this.propertyPlots[plotId];
    if (!plot || plot.owned) return;
    if (this.cash < plot.price) {
      this.crimeBanner = `Need RM ${plot.price.toLocaleString()} to buy ${plot.name}!`;
      this.crimeBannerTimer = 3.0;
      this.emitHud();
      return;
    }
    this.cash -= plot.price;
    plot.owned = true;
    this.activePlotId = plotId;
    this.customProperty = plot.builtType;
    this.savePropertyPlots();
    this.rebuildPropertyExterior();
    this.crimeBanner = `Purchased ${plot.name}! Press [F] to build your house.`;
    this.crimeBannerTimer = 3.8;
    this.emitHud();
  }

  public togglePropertyGate(plotId?: number): void {
    const id = plotId ?? this.findNearestPropertyPlotId() ?? this.activePlotId;
    const plot = this.propertyPlots[id];
    if (!plot || !plot.owned || plot.builtType === 'empty') {
      this.crimeBanner = 'Build a house on an owned lot to operate its gate!';
      this.crimeBannerTimer = 2.4;
      this.emitHud();
      return;
    }
    plot.gateOpen = !plot.gateOpen;
    this.savePropertyPlots();
    this.crimeBanner = `${plot.name} Gate ${plot.gateOpen ? 'OPEN — Drive/Walk In!' : 'CLOSED — Secured'}`;
    this.crimeBannerTimer = 2.5;
    this.emitHud();
  }

  public openPropertyMenu(plotId?: number): void {
    if (this.phase !== 'playing') return;
    const nearId = plotId ?? this.findNearestPropertyPlotId();
    if (nearId !== null) {
      this.activePlotId = nearId;
      this.customProperty = this.propertyPlots[nearId].builtType;
    }
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    this.pointerLocked = false;
    this.propertyMenuOpen = true;
    this.emitHud();
  }

  public closePropertyMenu(): void {
    this.propertyMenuOpen = false;
    this.emitHud();
  }

  public spawnProperty(type: PropertyType, plotId?: number): void {
    this.sound.unlock();
    const id = plotId ?? this.activePlotId;
    const plot = this.propertyPlots[id];
    if (!plot) return;
    if (!plot.owned) {
      this.crimeBanner = `Buy ${plot.name} (RM ${plot.price.toLocaleString()}) first!`;
      this.crimeBannerTimer = 2.8;
      this.emitHud();
      return;
    }
    this.activePlotId = id;
    plot.builtType = type;
    plot.gateOpen = false; // start solid/closed; press G or click Open Gate!
    this.customProperty = type;
    this.savePropertyPlots();
    if (this.insideInterior && this.insideInterior.startsWith('property_')) {
      this.exitInterior();
    }
    this.rebuildPropertyExterior();
    this.rebuildPropertyVehicles();
    if (!this.insideInterior && !this.ridingTrain) {
      this.playerX = plot.x;
      this.playerY = 0;
      this.playerZ = plot.z + 25.5;
      this.playerYaw = Math.PI;
      this.camYaw = Math.PI;
      this.camPitch = 0.24;
      if (this.activeVehicle) {
        this.activeVehicle.x = plot.x;
        this.activeVehicle.y = 0;
        this.activeVehicle.z = plot.z + 25.5;
        this.activeVehicle.yaw = Math.PI;
        this.activeVehicle.speed = 0;
      } else {
        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.playerRig.group.rotation.y = this.playerYaw;
      }
    }
    const spec = getPropertySpec(type);
    this.crimeBanner = spec ? `Built ${spec.name} on ${plot.name}! Press [G] for Gate.` : `${plot.name} cleared to empty land`;
    this.crimeBannerTimer = 3.2;
    this.emitHud();
  }

  public clearProperty(): void {
    this.spawnProperty('empty', this.activePlotId);
  }

  public enterCurrentProperty(): void {
    const plot = this.propertyPlots[this.activePlotId];
    const spec = getPropertySpec(plot?.builtType ?? 'empty');
    if (!plot || !plot.owned || !spec) {
      this.crimeBanner = 'Buy this plot & spawn a house first!';
      this.crimeBannerTimer = 2.4;
      this.emitHud();
      return;
    }
    this.propertyMenuOpen = false;
    this.enterInterior(spec.interiorId);
  }

  private findNearestPropertyPlotId(): number | null {
    if (this.insideInterior || this.birdsEye || this.ridingTrain || this.insideStation) return null;
    const px = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    let bestId: number | null = null;
    let bestDist = 9.0;
    for (const pDef of PROPERTY_PLOTS) {
      const d = Math.hypot(px - pDef.doorX, pz - pDef.doorZ);
      if (d < bestDist) {
        bestDist = d;
        bestId = pDef.id;
      }
    }
    return bestId;
  }

  private isNearPropertyPlot(): boolean {
    return this.findNearestPropertyPlotId() !== null;
  }

  /** Solid collision check for ALL 4 house plots' perimeter walls AND closed motorized gates! */
  private isBlockedByPropertyWallOrGate(x: number, z: number, pad: number, y = 0): boolean {
    if (y > 4.0) return false;
    for (let i = 0; i < PROPERTY_PLOTS.length; i++) {
      const plot = this.propertyPlots[i];
      if (!plot.owned || plot.builtType === 'empty') continue;
      const pDef = PROPERTY_PLOTS[i];
      const lx = x - pDef.x;
      const lz = z - pDef.z;
      const hw = plot.builtType === 'bungalow' ? 22.6 : 19.7;
      const backZ = plot.builtType === 'bungalow' ? -21.6 : -18.5;
      const frontZ = plot.builtType === 'bungalow' ? 20.3 : pDef.gateZ;
      const gateHalfW = plot.builtType === 'bungalow' ? 6.8 : 7.8;

      if (Math.abs(lx) > hw + pad + 1.0 || lz < backZ - pad - 1.0 || lz > frontZ + pad + 1.0) continue;

      // Back wall
      if (Math.abs(lz - backZ) < 0.6 + pad && Math.abs(lx) <= hw + pad) return true;
      // Left & right side walls
      if ((Math.abs(lx + hw) < 0.6 + pad || Math.abs(lx - hw) < 0.6 + pad) && lz >= backZ - pad && lz <= frontZ + pad) return true;
      // Front wall + solid gate when CLOSED!
      if (Math.abs(lz - frontZ) < 0.65 + pad && Math.abs(lx) <= hw + pad) {
        const insideGateSpan = Math.abs(lx) < gateHalfW - pad * 0.35;
        if (!insideGateSpan) return true; // hit solid front fence wall flanking gate!
        if (!plot.gateOpen) return true;   // hit SOLID CLOSED GATE!
      }
    }
    // Chinese Kampung (CNY Edition) 20 houses, fences, archway pillars, interactive gates & AI cars
    if (this.chineseKampung) {
      const kx = x - CHINESE_KAMPUNG_POS.x;
      const kz = z - CHINESE_KAMPUNG_POS.z;
      if (Math.abs(kx) <= CHINESE_KAMPUNG_BOUNDS.halfW + pad + 2 && Math.abs(kz) <= CHINESE_KAMPUNG_BOUNDS.halfD + pad + 2) {
        if (this.chineseKampung.isBlocked(kx, kz, pad, y)) return true;
      }
    }
    // Bandar Raub Town Centre solid shophouses, clock tower, petrol station, elevated temple & town cars
    if (this.raubTown && x >= 3810 && x <= 4330 && z >= -185 && z <= 185) {
      if (this.raubTown.isBlocked(x, z, pad, y)) return true;
    }
    // Karak–Pahang Highway (E8) + Federal Route 8 solid toll plaza booths & stop-and-go jam vehicles
    if (this.pahangHighway && x >= 592 && x <= 3835 && z >= -240 && z <= 220) {
      for (const box of this.pahangHighway.solidBoxes) {
        if (y > box.maxY) continue;
        if (x > box.minX - pad && x < box.maxX + pad && z > box.minZ - pad && z < box.maxZ + pad) {
          return true;
        }
      }
      if (this.pahangHighway.isBlockedByJamCar(x, z, pad, y)) {
        return true;
      }
    }
    return false;
  }

  /** Fast oriented-box / dual-capsule solid vehicle collision solver (length + width, zero ghosting!) */
  private resolveSolidVehiclePair(a: VehicleEntity, b: VehicleEntity, pushA: boolean, pushB: boolean): { hit: boolean; relSpd: number; nx: number; nz: number } {
    if (a === b || a.destroyed || b.destroyed || Math.abs(a.y - b.y) > 2.6) {
      return { hit: false, relSpd: 0, nx: 0, nz: 0 };
    }
    const maxReach = (a.rig.length + b.rig.length) * 0.55 + 1.5;
    if (Math.abs(a.x - b.x) > maxReach || Math.abs(a.z - b.z) > maxReach) {
      return { hit: false, relSpd: 0, nx: 0, nz: 0 };
    }

    // Represent each vehicle with 2 overlapping circles along its body axis for accurate length+width solidity!
    const faX = Math.sin(a.yaw), faZ = Math.cos(a.yaw);
    const fbX = Math.sin(b.yaw), fbZ = Math.cos(b.yaw);
    const rA = Math.max(0.95, a.rig.width * 0.48);
    const rB = Math.max(0.95, b.rig.width * 0.48);
    const halfSpanA = Math.max(0.2, a.rig.length * 0.5 - rA);
    const halfSpanB = Math.max(0.2, b.rig.length * 0.5 - rB);
    const offsA = a.rig.length > 8 ? [-halfSpanA, 0, halfSpanA] : [-halfSpanA, halfSpanA];
    const offsB = b.rig.length > 8 ? [-halfSpanB, 0, halfSpanB] : [-halfSpanB, halfSpanB];

    let maxPen = 0;
    let bestNx = 0;
    let bestNz = 0;
    const minDist = rA + rB + 0.12;
    for (let i = 0; i < offsA.length; i++) {
      const ax = a.x + faX * offsA[i];
      const az = a.z + faZ * offsA[i];
      for (let j = 0; j < offsB.length; j++) {
        const bx = b.x + fbX * offsB[j];
        const bz = b.z + fbZ * offsB[j];
        const dx = bx - ax;
        const dz = bz - az;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const pen = minDist - d;
          if (pen > maxPen) {
            maxPen = pen;
            bestNx = dx / d;
            bestNz = dz / d;
          }
        }
      }
    }
    if (maxPen <= 0) return { hit: false, relSpd: 0, nx: 0, nz: 0 };

    const share = pushA && pushB ? 0.5 : 1.0;
    if (pushA) {
      a.x -= bestNx * maxPen * share;
      a.z -= bestNz * maxPen * share;
    }
    if (pushB) {
      b.x += bestNx * maxPen * share;
      b.z += bestNz * maxPen * share;
    }
    const relSpd = Math.abs(a.speed - b.speed * Math.cos(a.yaw - b.yaw));
    return { hit: true, relSpd, nx: bestNx, nz: bestNz };
  }

  public startMission(id: string): void {
    const def = MISSIONS_LIST.find((m) => m.id === id);
    if (!def) return;
    this.sound.unlock();
    this.birdsEye = false;
    this.fog.near = this.baseFogNear;
    this.fog.far = this.baseFogFar;
    this.missionFlags = {
      startBuildingsDestroyed: this.stats.buildingsDestroyed,
      hitHighwaySpeed: false,
      stoleHartamasCar: false,
      gotMerdekaVault: false,
    };

    if (id === 'courier') {
      this.activeMission = {
        id: def.id,
        title: def.title,
        objective: 'Enter Pavilion KL Mall & grab the briefcase inside',
        reward: def.reward,
        progress: 0,
        goal: 1,
        targetX: 26,
        targetZ: 109,
      };
    } else if (id === 'mayhem') {
      this.activeMission = {
        id: def.id,
        title: def.title,
        objective: 'Destroy 2 buildings in Kuala Lumpur',
        reward: def.reward,
        progress: 0,
        goal: 2,
        targetX: 28,
        targetZ: 26,
      };
    } else if (id === 'highway') {
      this.activeMission = {
        id: def.id,
        title: def.title,
        objective: 'Hit 110 km/h in a vehicle',
        reward: def.reward,
        progress: 0,
        goal: 2,
        targetX: -80,
        targetZ: -206,
      };
    } else if (id === 'hartamas') {
      this.activeMission = {
        id: def.id,
        title: def.title,
        objective: 'Go to Taman Sri Hartamas & steal a resident car',
        reward: def.reward,
        progress: 0,
        goal: 2,
        targetX: 295,
        targetZ: -280,
      };
    } else if (id === 'merdeka') {
      this.activeMission = {
        id: def.id,
        title: def.title,
        objective: 'Enter Merdeka 118 Skydeck (Level 118)',
        reward: def.reward,
        progress: 0,
        goal: 2,
        targetX: -148,
        targetZ: 172,
      };
    }
    this.crimeBanner = `Mission Started · ${def.title}`;
    this.crimeBannerTimer = 2.6;
    this.paused = false;
    this.emitHud();
  }

  public cancelMission(): void {
    this.activeMission = null;
    this.missionBeaconGroup.visible = false;
    this.emitHud();
  }

  private completeActiveMission(): void {
    if (!this.activeMission) return;
    const finished = this.activeMission;
    this.cash += finished.reward;
    if (!this.completedMissions.includes(finished.id)) {
      this.completedMissions.push(finished.id);
    }
    this.missionToast = `${finished.title} Complete · +RM ${finished.reward.toLocaleString()}`;
    this.missionToastTimer = 4.2;
    this.activeMission = null;
    this.missionBeaconGroup.visible = false;
    this.sound.playWantedUp();
    this.emitHud();
  }

  private updateMissions(dt: number): void {
    const t = this.clock.elapsedTime;
    if (this.missionToastTimer > 0) {
      this.missionToastTimer -= dt;
      if (this.missionToastTimer <= 0) this.missionToast = null;
    }

    const m = this.activeMission;
    if (!m) {
      this.missionBeaconGroup.visible = false;
      return;
    }

    // Position 3D golden mission beacon
    if (this.insideInterior && m.id === 'courier' && this.insideInterior === 'pavilion') {
      const pav = this.interiors.pavilion;
      if (pav?.pickupPos) {
        this.missionBeaconGroup.position.set(pav.pickupPos.x, pav.floorY, pav.pickupPos.z);
        this.missionBeaconGroup.visible = true;
      }
    } else if (this.insideInterior && m.id === 'merdeka' && this.insideInterior === 'merdeka_deck' && !this.missionFlags.gotMerdekaVault) {
      const md = this.interiors.merdeka_deck;
      if (md?.pickupPos) {
        this.missionBeaconGroup.position.set(md.pickupPos.x, md.floorY, md.pickupPos.z);
        this.missionBeaconGroup.visible = true;
      }
    } else if (this.insideInterior && m.id === 'merdeka' && this.insideInterior === 'merdeka_deck' && this.missionFlags.gotMerdekaVault) {
      const md = this.interiors.merdeka_deck;
      if (md) {
        this.missionBeaconGroup.position.set(md.exitX, md.floorY, md.exitZ);
        this.missionBeaconGroup.visible = true;
      }
    } else {
      this.missionBeaconGroup.position.set(m.targetX, 0, m.targetZ);
      this.missionBeaconGroup.visible = !this.insideInterior;
    }
    this.missionBeaconRing.rotation.z = t * 2.2;
    this.missionBeaconRing.position.y = 0.9 + Math.sin(t * 3.5) * 0.45;

    // Evaluate mission objectives
    if (m.id === 'courier') {
      if (this.insideInterior === 'pavilion') {
        const p = this.interiors.pavilion?.pickupPos;
        if (p) {
          m.objective = 'Collect the briefcase at Pavilion Fountain';
          if (Math.hypot(this.playerX - p.x, this.playerZ - p.z) < 6.0) {
            this.completeActiveMission();
          }
        }
      } else {
        m.objective = 'Enter Pavilion KL Mall (press F at door)';
      }
    } else if (m.id === 'mayhem') {
      const delta = this.stats.buildingsDestroyed - this.missionFlags.startBuildingsDestroyed;
      m.progress = Math.min(2, delta);
      m.objective = `Destroy buildings (${m.progress}/2)`;
      if (delta >= 2) this.completeActiveMission();
    } else if (m.id === 'highway') {
      const spdKmh = this.activeVehicle ? Math.abs(this.activeVehicle.speed) * 3.6 : 0;
      if (!this.missionFlags.hitHighwaySpeed) {
        if (spdKmh >= 110) {
          this.missionFlags.hitHighwaySpeed = true;
          m.progress = 1;
          m.targetX = 148;
          m.targetZ = 120;
          m.objective = 'Race to The Exchange 106 · TRX!';
          this.crimeBanner = '110 km/h reached! Head to Exchange 106';
          this.crimeBannerTimer = 2.4;
        }
      } else if (Math.hypot(this.playerX - m.targetX, this.playerZ - m.targetZ) < 16) {
        this.completeActiveMission();
      }
    } else if (m.id === 'hartamas') {
      if (!this.missionFlags.stoleHartamasCar) {
        if (this.activeVehicle && this.activeVehicle.tamanId === 'hartamas') {
          this.missionFlags.stoleHartamasCar = true;
          m.progress = 1;
          m.targetX = -120;
          m.targetZ = -38;
          m.objective = 'Escape with the car to Menara KL!';
          this.crimeBanner = 'Vehicle secured! Escape to Menara KL';
          this.crimeBannerTimer = 2.4;
        }
      } else if (Math.hypot(this.playerX - m.targetX, this.playerZ - m.targetZ) < 16) {
        this.completeActiveMission();
      }
    } else if (m.id === 'merdeka') {
      if (!this.missionFlags.gotMerdekaVault) {
        if (this.insideInterior === 'merdeka_deck') {
          const p = this.interiors.merdeka_deck?.pickupPos;
          if (p) {
            m.objective = 'Grab the vault briefcase at Level 118';
            if (Math.hypot(this.playerX - p.x, this.playerZ - p.z) < 4.5) {
              this.missionFlags.gotMerdekaVault = true;
              m.progress = 1;
              m.objective = 'Exit Merdeka 118 Skydeck to the street!';
              this.addCrime('Merdeka 118 Vault Breached', 210);
            }
          }
        }
      } else if (!this.insideInterior) {
        this.completeActiveMission();
      }
    }
  }

  private findNearestPortal() {
    if (this.insideInterior || this.birdsEye || this.ridingTrain || this.insideStation || this.raceStatus) return null;
    const px = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    // Check ALL 4 underground mall parking ramps first (enterable on foot & by vehicle!)
    for (const ramp of UNDERGROUND_PARKING_RAMPS) {
      const dist = this.activeVehicle ? 8.5 : 6.5;
      if (Math.hypot(px - ramp.entryX, pz - ramp.entryZ) < dist) {
        this.pendingRampEntry = ramp;
        return {
          id: 'pavilion_parking' as InteriorId,
          name: `${ramp.mallName} Parking (B1)`,
          subtitle: 'Underground Car Park · Drivable',
          doorX: ramp.entryX,
          doorZ: ramp.entryZ,
          exitYaw: 0,
          accent: '#38bdf8',
        };
      }
    }
    this.pendingRampEntry = null;
    for (const portal of ENTERABLE_PORTALS) {
      if (portal.id.startsWith('property_')) continue;
      // Allow driving directly into Pavilion KL Underground Parking!
      if (this.activeVehicle && portal.id !== 'pavilion_parking') continue;
      const dist = this.activeVehicle ? 7.2 : 5.5;
      if (Math.hypot(px - portal.doorX, pz - portal.doorZ) < dist) {
        return portal;
      }
    }
    return null;
  }

  private findNearestTransitStation(): TransitStationDef | null {
    if (this.activeVehicle || this.insideInterior || this.birdsEye || this.ridingTrain || this.insideStation) return null;
    for (const st of ALL_TRANSIT_STATIONS) {
      if (Math.hypot(this.playerX - st.doorX, this.playerZ - st.doorZ) < 6.2) {
        return st;
      }
    }
    return null;
  }

  public boardTransitLine(lineId: TransitLineId, stationId?: string): void {
    let train = this.transitTrains.find((t) => t.line.id === lineId);
    if (!train) return;
    this.sound.unlock();
    if (this.activeVehicle) this.exitVehicle();
    this.insideInterior = null;
    this.insideStation = null;
    this.birdsEye = false;
    this.fog.near = this.baseFogNear;
    this.fog.far = this.baseFogFar;

    if (stationId) {
      const stIdx = train.line.stations.findIndex((s) => s.id === stationId);
      if (stIdx >= 0) {
        const st = train.line.stations[stIdx];
        // Pick whichever train ON THIS LINE is closest to the station along the loop
        let bestTrain = train;
        let bestDelta = Infinity;
        for (const cand of this.transitTrains) {
          if (cand.line.id !== lineId) continue;
          const raw = Math.abs(cand.u - st.loopU);
          const wrapDist = Math.min(raw, 1 - raw);
          if (wrapDist < bestDelta) {
            bestDelta = wrapDist;
            bestTrain = cand;
          }
        }
        train = bestTrain;
        const loopLen = getTransitLoopLength(lineId);
        const halfTrainU = ((train.cars.length - 1) * 7.9 * 0.5) / loopLen;
        train.u = (st.loopU + halfTrainU) % 1;
        const s = getTransitLoopPoint(lineId, train.u);
        train.x = s.x;
        train.y = s.y;
        train.z = s.z;
        train.tangentX = s.tangentX;
        train.tangentZ = s.tangentZ;
        train.yaw = s.yaw;
        train.currentStationIdx = stIdx;
        train.lastStoppedStationId = st.id;
        train.dwellTimer = 2.0;
      }
    }

    this.ridingTrain = train;
    this.transitCamMode = 'exterior';
    this.transitLookYaw = 0;
    this.transitLookPitch = 0;
    this.transitCamSnap = true;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    this.pointerLocked = false;
    this.playerRig.group.visible = false;
    this.crimeBanner = `Boarded ${train.line.name} · Press C to switch Interior / Exterior`;
    this.crimeBannerTimer = 2.8;
    this.paused = false;
    const boardedSt = train.line.stations[train.currentStationIdx] || train.line.stations[0];
    this.triggerTransitAnnouncement(train, boardedSt.name, train.dwellTimer > 0 ? 'arrive' : 'depart');
    this.emitHud();
  }

  public setTransitCameraMode(mode: TransitCameraMode): void {
    this.transitCamMode = mode;
    this.transitLookYaw = 0;
    this.transitLookPitch = 0;
    this.transitCamSnap = true;
    this.emitHud();
  }

  public cycleTransitCameraMode(): void {
    const order: TransitCameraMode[] = ['exterior', 'interior', 'driver', 'overhead'];
    const idx = order.indexOf(this.transitCamMode);
    this.setTransitCameraMode(order[(idx + 1) % order.length]);
  }

  private triggerTransitAnnouncement(
    _train: TransitTrainEntity,
    stationName: string,
    mode: 'arrive' | 'depart',
  ): void {
    const cleanName = stationName.replace(/\s*·\s*/g, ', ');
    if (mode === 'arrive') {
      this.transitAnnouncementEn = `This station is ${cleanName}. Please mind the gap when exiting.`;
    } else {
      this.transitAnnouncementEn = `The next station is ${cleanName}.`;
    }
    this.sound.playTransitAnnouncement(this.transitAnnouncementEn);
    this.emitHud();
  }

  public enterUndergroundStation(stationId: string): void {
    const st = ALL_TRANSIT_STATIONS.find((s) => s.id === stationId);
    this.boardTransitLine(st?.lineId ?? 'monorail_kl', stationId);
  }

  public exitUndergroundOrTrain(): void {
    if (this.ridingTrain) {
      const t = this.ridingTrain;
      // Step out at nearest station along the closed Monorail KL loop
      let best = t.line.stations[0];
      let bestDist = Infinity;
      for (const st of t.line.stations) {
        const d = Math.hypot(st.x - t.x, st.z - t.z);
        if (d < bestDist) {
          bestDist = d;
          best = st;
        }
      }
      this.ridingTrain = null;
      this.transitAnnouncementEn = '';
      this.sound.stopTransitAnnouncement();
      this.stationLights.forEach((l) => (l.visible = false));
      this.playerX = best.doorX;
      this.playerY = 0;
      this.playerZ = best.doorZ;
      this.playerRig.group.visible = true;
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.fog.near = this.baseFogNear;
      this.fog.far = this.baseFogFar;
      this.crimeBanner = `Alighted at ${best.name}`;
      this.crimeBannerTimer = 2.2;
      this.emitHud();
      return;
    }
    if (this.insideStation) {
      const st = this.insideStation;
      this.insideStation = null;
      this.stationLights.forEach((l) => (l.visible = false));
      this.playerX = st.doorX;
      this.playerY = 0;
      this.playerZ = st.doorZ;
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.fog.near = this.baseFogNear;
      this.fog.far = this.baseFogFar;
      this.crimeBanner = `Exited ${st.name} to Street`;
      this.crimeBannerTimer = 1.8;
      this.emitHud();
    }
  }

  private isNearInteriorExit(): boolean {
    if (!this.insideInterior) return false;
    const room = this.interiors[this.insideInterior];
    if (!room) return false;
    if (Math.abs(this.playerY - room.floorY) > 2.4) return false;
    return Math.hypot(this.playerX - room.exitX, this.playerZ - room.exitZ) < 5.2;
  }

  private isNearInteriorLink() {
    if (!this.insideInterior) return null;
    const room = this.interiors[this.insideInterior];
    const link = room?.linkDoor;
    if (!room || !link || Math.abs(this.playerY - room.floorY) > 2.4) return null;
    return Math.hypot(this.playerX - link.x, this.playerZ - link.z) < 5.8 ? link : null;
  }

  private getMallSupportSurface(room: InteriorRoomRig, wx: number, wz: number, worldY: number) {
    const lx = wx - room.centerX;
    const lz = wz - room.centerZ;
    const ly = worldY - room.floorY;

    if (!room.isMultiFloor || !room.floors || !room.escalators) {
      return { floorY: room.floorY, escalator: null as NonNullable<InteriorRoomRig['escalators']>[number] | null };
    }

    // 1. Check active working escalators (smooth slope riding!)
    for (const esc of room.escalators) {
      if (Math.abs(lx - esc.x) > esc.halfWidth) continue;
      const minZ = Math.min(esc.startZ, esc.endZ);
      const maxZ = Math.max(esc.startZ, esc.endZ);
      if (lz < minZ - 0.9 || lz > maxZ + 0.9) continue;
      const u = THREE.MathUtils.clamp((lz - esc.startZ) / (esc.endZ - esc.startZ), 0, 1);
      const escY = esc.startY + (esc.endY - esc.startY) * u;
      if (Math.abs(ly - escY) < 2.8) {
        return { floorY: room.floorY + escY, escalator: esc };
      }
    }

    // 2. Check connecting balcony landing decks
    let bestLocalY = 0;
    if (room.landingDecks) {
      for (const dk of room.landingDecks) {
        if (lx >= dk.minX && lx <= dk.maxX && lz >= dk.minZ && lz <= dk.maxZ && dk.y <= ly + 1.8) {
          if (dk.y > bestLocalY) bestLocalY = dk.y;
        }
      }
    }

    // 3. Check upper floor galleries & north/south cross-bridges
    const vW = room.voidHalfW ?? 20;
    const vD = room.voidHalfD ?? 36;
    if (Math.abs(lx) >= vW - 0.45 || Math.abs(lz) >= vD - 0.45) {
      for (const fy of room.floors) {
        if (fy <= ly + 1.8 && fy > bestLocalY) {
          bestLocalY = fy;
        }
      }
    }

    return { floorY: room.floorY + bestLocalY, escalator: null };
  }

  public setTrafficMode(mode: TrafficMode): void {
    this.trafficMode = mode;
    if (mode === 'light') {
      this.trafficSettings.density = Math.min(this.trafficSettings.density, 0.45);
      this.applyTrafficDensity();
    } else if (mode === 'jam' && this.trafficSettings.density < 0.7) {
      this.trafficSettings.density = 1.0;
      this.applyTrafficDensity();
    }
    this.crimeBanner =
      mode === 'jam' ? 'Traffic: KL Rush Hour Jam' : mode === 'light' ? 'Traffic: Light Cruise' : 'Traffic: Normal Flow';
    this.crimeBannerTimer = 2.2;
    this.emitHud();
  }

  public updateTrafficSettings(patch: Partial<TrafficSettings>): void {
    this.trafficSettings = { ...this.trafficSettings, ...patch };
    if (patch.density !== undefined) this.applyTrafficDensity();
    if (patch.pedestrianDensity !== undefined) this.applyPedestrianDensity();
    if (patch.policeEnabled === false && this.wantedStars > 0) {
      this.clearWanted();
    }
    this.emitHud();
  }

  private applyTrafficDensity(): void {
    const keepRatio = THREE.MathUtils.clamp(this.trafficSettings.density, 0.15, 1.0);
    let civIdx = 0;
    const totalCiv = Math.max(
      1,
      this.vehicles.filter((v) => v.occupiedBy === 'civilian' && !v.tamanBounds && !v.isHighway).length,
    );
    const keepCount = Math.ceil(totalCiv * keepRatio);
    for (const v of this.vehicles) {
      if (v === this.activeVehicle || v.destroyed || v.occupiedBy !== 'civilian' || v.tamanBounds || v.isHighway) {
        v.densityAllowed = !v.destroyed;
        continue;
      }
      v.densityAllowed = civIdx < keepCount;
      civIdx++;
    }
    this.updateDistanceCulling();
  }

  private applyPedestrianDensity(): void {
    const keepRatio = THREE.MathUtils.clamp(this.trafficSettings.pedestrianDensity, 0.15, 1.0);
    let civIdx = 0;
    const totalCiv = Math.max(1, this.npcs.filter((n) => n.kind === 'npc' && n.alive).length);
    const keepCount = Math.ceil(totalCiv * keepRatio);
    for (const n of this.npcs) {
      if (n.kind !== 'npc' || !n.alive) continue;
      n.densityAllowed = civIdx < keepCount;
      civIdx++;
    }
    this.updateDistanceCulling();
  }

  private updateDistanceCulling(): void {
    const q = this.graphicsSettings.quality;
    const carCull = this.birdsEye ? 230 : q === 'low' ? 76 : q === 'medium' ? 105 : 132;
    const hwCull = this.birdsEye ? 260 : q === 'low' ? 105 : q === 'medium' ? 148 : 185;
    const npcCull = this.birdsEye ? 140 : q === 'low' ? 48 : q === 'medium' ? 68 : 88;
    const carCullSq = carCull * carCull;
    const hwCullSq = hwCull * hwCull;
    const npcCullSq = npcCull * npcCull;
    const occludedByInterior = !!this.insideInterior || !!this.insideStation;

    const px = this.birdsEye ? this.birdsEyePos.x : this.playerX;
    const pz = this.birdsEye ? this.birdsEyePos.z : this.playerZ;
    const camX = this.camera.position.x;

    // Zone-Based Rendering: hide ALL KL City buildings/props when past Gombak Toll / Sempah Tunnel!
    const klCullX = q === 'low' ? 980 : q === 'medium' ? 1280 : 1520;
    const nextKlVis = !occludedByInterior && camX < klCullX;
    if (nextKlVis !== this.klZoneVisible) {
      this.klZoneVisible = nextKlVis;
      for (let i = 0; i < this.klZoneObjects.length; i++) {
        this.klZoneObjects[i].visible = nextKlVis;
      }
      // Keep lantern toggle consistent with graphics setting when KL becomes visible again
      if (nextKlVis) {
        const showLanterns = this.graphicsSettings.lanternsVisible;
        if (this.buildingLanternInst) this.buildingLanternInst.visible = showLanterns;
        if (this.buildingLanternCapInst) this.buildingLanternCapInst.visible = showLanterns;
        if (this.buildingLanternTasselInst) this.buildingLanternTasselInst.visible = showLanterns;
        if (this.streetLanternInst) this.streetLanternInst.visible = showLanterns;
        if (this.streetLanternCapInst) this.streetLanternCapInst.visible = showLanterns;
      }
    }

    // Distance-cull custom property plot houses & beacons when far from Ampang Hilir
    for (let i = 0; i < PROPERTY_PLOTS.length; i++) {
      const pDef = PROPERTY_PLOTS[i];
      const plotRange = this.birdsEye ? 280 : 195;
      const plotVis =
        !occludedByInterior &&
        Math.abs(pDef.x - px) < plotRange &&
        Math.abs(pDef.z - pz) < plotRange;
      const grp = this.propertyPlotGroups[i];
      if (grp) grp.visible = plotVis;
      const bcn = this.propertyPlotBeacons[i];
      if (bcn) bcn.visible = plotVis;
    }

    let renderedCars = 0;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.destroyed) {
        v.rig.group.visible = false;
        continue;
      }
      if (v === this.activeVehicle) {
        v.rig.group.visible = true;
        renderedCars++;
        continue;
      }
      // Show interior-scoped cars ONLY when inside that exact interior!
      const vInt = v.interiorId ?? null;
      const pInt = this.insideInterior ?? null;
      if (vInt !== pInt) {
        v.rig.group.visible = false;
        continue;
      }
      if (vInt !== null && pInt === vInt) {
        v.rig.group.visible = true;
        renderedCars++;
        continue;
      }
      if (occludedByInterior || (!v.densityAllowed && !v.isPropertyCar && !v.isRaceAi)) {
        v.rig.group.visible = false;
        continue;
      }
      if (v.occupiedBy === 'police' || v.isRaceAi) {
        v.rig.group.visible = true;
        renderedCars++;
        continue;
      }
      const dx = v.x - px;
      const dz = v.z - pz;
      const maxSq = v.isHighway ? hwCullSq : carCullSq;
      const vis = dx * dx + dz * dz <= maxSq;
      v.rig.group.visible = vis;
      if (vis) renderedCars++;
    }

    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (!n.alive) continue;
      if (occludedByInterior || !n.densityAllowed) {
        n.rig.group.visible = false;
        continue;
      }
      if (n.kind === 'officer' && this.wantedStars > 0) {
        n.rig.group.visible = true;
        continue;
      }
      const dx = n.x - px;
      const dz = n.z - pz;
      n.rig.group.visible = dx * dx + dz * dz <= npcCullSq;
    }

    this.perfStats.renderedVehicles = renderedCars;
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    const dpr = window.devicePixelRatio || 1;
    const presets: Record<GraphicsQuality, GraphicsSettings> = {
      low: {
        quality: 'low',
        pixelRatio: this.isSoftwareGl ? 0.85 : Math.min(dpr, 1.0),
        shadows: false,
        viewDistance: 138,
        lanternsVisible: false,
        rainVisible: false,
        showFps: this.graphicsSettings.showFps,
      },
      medium: {
        quality: 'medium',
        pixelRatio: Math.min(dpr, 1.0),
        shadows: !this.isSoftwareGl,
        viewDistance: 185,
        lanternsVisible: true,
        rainVisible: true,
        showFps: this.graphicsSettings.showFps,
      },
      high: {
        quality: 'high',
        pixelRatio: Math.min(dpr, 1.25),
        shadows: !this.isSoftwareGl,
        viewDistance: 235,
        lanternsVisible: true,
        rainVisible: true,
        showFps: this.graphicsSettings.showFps,
      },
      ultra: {
        quality: 'high',
        pixelRatio: Math.min(dpr, 1.25),
        shadows: !this.isSoftwareGl,
        viewDistance: 235,
        lanternsVisible: true,
        rainVisible: true,
        showFps: this.graphicsSettings.showFps,
      },
    };
    this.updateGraphicsSettings(presets[quality]);
  }

  public updateGraphicsSettings(patch: Partial<GraphicsSettings>): void {
    this.graphicsSettings = {
      ...this.graphicsSettings,
      ...patch,
    };
    const g = this.graphicsSettings;
    const safePr = this.isSoftwareGl
      ? Math.min(1, g.pixelRatio)
      : Math.min(window.devicePixelRatio || 1, Math.min(1.25, g.pixelRatio));
    this.renderer.setPixelRatio(safePr);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);

    // Single directional shadow-casting light (512 Med / 1024 High / OFF Low or software GL)
    const allowShadows = g.shadows && !this.isSoftwareGl;
    this.renderer.shadowMap.enabled = allowShadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sunLight.castShadow = allowShadows;
    if (allowShadows) {
      const sz = g.quality === 'high' || g.quality === 'ultra' ? 1024 : 512;
      if (this.sunLight.shadow.mapSize.x !== sz) {
        this.sunLight.shadow.mapSize.set(sz, sz);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      // Keep shadows disabled on small props, lanterns, particles, and distant cars
      if (this.activeVehicle) {
        this.activeVehicle.rig.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) o.castShadow = true;
        });
      }
      if (this.playerRig) {
        this.playerRig.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) o.castShadow = true;
        });
      }
    } else {
      if (this.activeVehicle) {
        this.activeVehicle.rig.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) o.castShadow = false;
        });
      }
      if (this.playerRig) {
        this.playerRig.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) o.castShadow = false;
        });
      }
    }
    this.klZoneObjects.forEach((obj) => {
      if ((obj as THREE.Mesh).isMesh && !(obj as THREE.InstancedMesh).isInstancedMesh) {
        obj.receiveShadow = allowShadows;
      }
    });
    if (this.pahangHighway) {
      this.pahangHighway.staticGroup.children.forEach((obj) => {
        if ((obj as THREE.Mesh).isMesh && !(obj as THREE.InstancedMesh).isInstancedMesh) {
          obj.receiveShadow = allowShadows;
        }
      });
    }
    if (this.raubTown) {
      this.raubTown.staticGroup.children.forEach((obj) => {
        if ((obj as THREE.Mesh).isMesh && !(obj as THREE.InstancedMesh).isInstancedMesh) {
          obj.receiveShadow = allowShadows;
        }
      });
    }
    if (this.chineseKampung) {
      this.chineseKampung.group.children.forEach((obj) => {
        if ((obj as THREE.Mesh).isMesh && !(obj as THREE.InstancedMesh).isInstancedMesh) {
          obj.receiveShadow = allowShadows;
        }
      });
    }
    this.scene.environment = null;

    const targetFar = Math.max(130, Math.min(260, g.viewDistance));
    this.baseFogFar = targetFar - 4;
    this.baseFogNear = g.quality === 'low' ? 46 : g.quality === 'medium' ? 68 : 88;
    if (this.fog && !this.insideInterior && !this.insideStation) {
      this.fog.near = this.baseFogNear;
      this.fog.far = this.baseFogFar;
    }
    this.camera.far = this.birdsEye ? 980 : targetFar;
    this.camera.updateProjectionMatrix();

    if (this.klZoneVisible) {
      if (this.buildingLanternInst) this.buildingLanternInst.visible = g.lanternsVisible;
      if (this.buildingLanternCapInst) this.buildingLanternCapInst.visible = g.lanternsVisible;
      if (this.buildingLanternTasselInst) this.buildingLanternTasselInst.visible = g.lanternsVisible;
      if (this.streetLanternInst) this.streetLanternInst.visible = g.lanternsVisible;
      if (this.streetLanternCapInst) this.streetLanternCapInst.visible = g.lanternsVisible;
    }

    if (this.rainLines && !g.rainVisible) {
      this.rainLines.visible = false;
    }
    this.updateDistanceCulling();
    this.emitHud();
  }

  public spawnVehicleNearPlayer(type: VehicleType): void {
    this.sound.unlock();
    let sx = this.playerX + Math.sin(this.camYaw) * 4.5;
    let sz = this.playerZ + Math.cos(this.camYaw) * 4.5;
    for (let tries = 0; tries < 8; tries++) {
      if (!this.pointInsideBuilding(sx, sz, 2.8) && !this.insideLake(sx, sz)) break;
      const ang = (tries / 8) * Math.PI * 2;
      sx = this.playerX + Math.cos(ang) * (6 + tries * 1.4);
      sz = this.playerZ + Math.sin(ang) * (6 + tries * 1.4);
    }
    const y = getGroundHeightAt(sx, sz, this.playerY);
    this.spawnVehicle(type, sx, sz, this.camYaw, 'none', 'z', -1, 2.75, y, y > 2);
    this.crimeBanner = `Delivered · ${VEHICLE_NAMES[type][0]}`;
    this.crimeBannerTimer = 2.0;
    this.emitHud();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.emitHud();
  }

  public clearWanted(): void {
    this.wantedHeatTotal = 0;
    this.wantedStars = 0;
    this.crimeBanner = 'Wanted Level Cleared';
    this.crimeBannerTimer = 2.0;
    this.emitHud();
  }

  public triggerMaxWanted(): void {
    this.sound.unlock();
    this.addCrime('5-Star KL Lockdown Triggered', 500);
  }

  public resetWorld(): void {
    this.buildings.forEach((b) => {
      b.hp = b.def.maxHp;
      b.state = 'intact';
      b.collapseProgress = 0;
      this.collapsingBuildings.length = 0;
      b.intactGroup.visible = true;
      b.intactGroup.position.y = 0;
      b.intactGroup.rotation.set(0, 0, 0);
      b.rubbleGroup.visible = false;
      restoreBuildingSlices(this.buildingMergedSlices.get(b));
    });
    this.respawn();
  }

  private cycleWeapon(dir: number): void {
    const order: WeaponId[] = ['none', 'pistol', 'rifle', 'rpg'];
    const idx = (order.indexOf(this.currentWeapon) + dir + order.length) % order.length;
    this.selectWeapon(order[idx]);
  }

  private addCrime(reason: string, heatDelta: number, cashBonus = 0): void {
    const prevStars = this.wantedStars;
    this.wantedHeatTotal = Math.min(500, this.wantedHeatTotal + heatDelta);
    this.wantedStars = Math.min(5, Math.max(this.wantedStars, Math.ceil(this.wantedHeatTotal / 100)));
    this.timeSinceCrime = 0;
    this.timeSinceSeenByPolice = 0;
    this.crimeBanner = reason;
    this.crimeBannerTimer = 2.8;
    if (cashBonus > 0) {
      this.cash += cashBonus;
    }
    if (this.wantedStars > prevStars) {
      this.sound.playWantedUp();
    }
    this.emitHud();
  }

  private spawnExplosion(x: number, y: number, z: number, radius: number, damageBuildings: boolean, byPlayer: boolean): void {
    this.sound.playExplosion(radius / 10);
    this.camShake = Math.min(1.4, this.camShake + (radius / 14));

    // Fireballs & dark rising smoke plume
    const fireCount = Math.floor(14 + radius * 1.1);
    for (let i = 0; i < fireCount; i++) {
      const m = new THREE.Mesh(this.smokeGeo, i % 2 === 0 ? this.fireMat.clone() : this.smokeMat.clone());
      const s = 0.7 + Math.random() * 1.6;
      m.scale.setScalar(s);
      m.position.set(x + (Math.random() - 0.5) * radius * 0.4, y + Math.random() * 1.8, z + (Math.random() - 0.5) * radius * 0.4);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * radius * 1.35,
        vy: 3.5 + Math.random() * (radius * 1.15),
        vz: (Math.random() - 0.5) * radius * 1.35,
        rx: (Math.random() - 0.5) * 4,
        ry: (Math.random() - 0.5) * 4,
        life: 0,
        maxLife: 0.7 + Math.random() * 1.0,
        gravity: -1.8,
        fade: true,
        scaleGrow: 2.2,
      });
    }

    // Flying concrete/glass rubble chunks
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.cubeGeo, i % 3 === 0 ? this.debrisGlassMat : this.debrisConcreteMat);
      m.scale.set(0.35 + Math.random() * 0.75, 0.25 + Math.random() * 0.5, 0.35 + Math.random() * 0.75);
      m.position.set(x, y + 0.8, z);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 24,
        vy: 8 + Math.random() * 18,
        vz: (Math.random() - 0.5) * 24,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 2.2 + Math.random() * 1.2,
        gravity: 28,
        fade: true,
        scaleGrow: 0,
      });
    }

    // Panic nearby NPCs
    this.npcs.forEach((n) => {
      if (!n.alive) return;
      const dist = Math.hypot(n.x - x, n.z - z);
      if (dist < radius * 2.4 && n.kind === 'npc') {
        n.panicked = true;
        n.targetAngle = Math.atan2(n.x - x, n.z - z);
      }
      if (dist < radius) {
        const dmg = (1 - dist / radius) * 220;
        this.damageNPC(n, dmg, byPlayer);
      }
    });

    // Damage & softbody-deform nearby vehicles
    this.vehicles.forEach((v) => {
      if (v.destroyed) return;
      const dist = Math.hypot(v.x - x, v.z - z);
      if (dist < radius * 1.15) {
        const dmg = (1 - dist / (radius * 1.15)) * 210;
        const dx = x - v.x;
        const dz = z - v.z;
        const cos = Math.cos(-v.yaw);
        const sin = Math.sin(-v.yaw);
        const lx = dx * cos + dz * sin;
        const lz = -dx * sin + dz * cos;
        applyVehicleSoftbodyDeform(v.rig, lx, 0.85, lz, 0.42, 2.2);
        this.damageVehicle(v, dmg, byPlayer);
        // Knockback speed jolt
        v.speed += (Math.random() > 0.5 ? 1 : -1) * 6;
      }
    });

    // Damage nearby destructible buildings
    if (damageBuildings) {
      this.buildings.forEach((b) => {
        if (!b.def.destructible || b.state === 'destroyed') return;
        const dx = Math.max(0, Math.abs(x - b.def.x) - b.def.w * 0.5);
        const dz = Math.max(0, Math.abs(z - b.def.z) - b.def.d * 0.5);
        const dist = Math.hypot(dx, dz);
        if (dist < radius) {
          this.damageBuilding(b, (1 - dist / radius) * 290, x, z, byPlayer);
        }
      });
    }
  }

  private damageBuilding(b: DestructibleBuildingRig, amount: number, hitX: number, hitZ: number, byPlayer: boolean): void {
    if (!b.def.destructible || b.state === 'destroyed') return;
    b.hp -= amount;

    // Concrete dust spall at hit spot
    for (let i = 0; i < 4; i++) {
      const chunk = new THREE.Mesh(this.cubeGeo, i === 0 ? this.debrisGlassMat : this.debrisConcreteMat);
      chunk.scale.setScalar(0.28 + Math.random() * 0.45);
      chunk.position.set(hitX, 2 + Math.random() * Math.min(8, b.def.h * 0.5), hitZ);
      this.scene.add(chunk);
      this.debris.push({
        mesh: chunk,
        vx: (Math.random() - 0.5) * 10,
        vy: 3 + Math.random() * 7,
        vz: (Math.random() - 0.5) * 10,
        rx: (Math.random() - 0.5) * 6,
        ry: (Math.random() - 0.5) * 6,
        life: 0,
        maxLife: 1.5,
        gravity: 24,
        fade: true,
        scaleGrow: 0,
      });
    }

    if (b.hp <= b.def.maxHp * 0.55 && b.state === 'intact') {
      b.state = 'damaged';
      this.radarBuildingsDirty = true;
      b.facadeMats.forEach((m) => m.color.multiplyScalar(0.72));
      darkenBuildingSlices(this.buildingMergedSlices.get(b), 0.72);
      if (byPlayer) {
        this.addCrime(`Damaging ${b.def.name}`, 45, 100);
      }
    }

    if (b.hp <= 0) {
      b.hp = 0;
      b.state = 'destroyed';
      this.radarBuildingsDirty = true;
      b.collapseProgress = 0;
      if (!this.collapsingBuildings.includes(b)) {
        this.collapsingBuildings.push(b);
      }
      b.rubbleGroup.visible = true;
      collapseBuildingSlices(this.buildingMergedSlices.get(b));
      // Remove building's hanging CNY lanterns cleanly when it collapses
      const range = this.buildingLanternRanges.get(b);
      if (range && this.buildingLanternInst && this.buildingLanternCapInst && this.buildingLanternTasselInst) {
        _mat4.makeScale(0, 0, 0);
        for (let i = range[0]; i < range[1]; i++) {
          this.buildingLanternInst.setMatrixAt(i, _mat4);
          this.buildingLanternCapInst.setMatrixAt(i, _mat4);
          this.buildingLanternTasselInst.setMatrixAt(i, _mat4);
        }
        this.buildingLanternInst.instanceMatrix.needsUpdate = true;
        this.buildingLanternCapInst.instanceMatrix.needsUpdate = true;
        this.buildingLanternTasselInst.instanceMatrix.needsUpdate = true;
      }
      this.stats.buildingsDestroyed += 1;
      if (byPlayer) {
        this.addCrime(`${b.def.name} Destroyed`, 165, 1200);
      }
      this.spawnExplosion(b.def.x, 4, b.def.z, Math.max(b.def.w, b.def.d) * 0.9, false, false);
    }
  }

  private damageNPC(npc: CharacterEntity, amount: number, byPlayer: boolean): void {
    if (!npc.alive) return;
    npc.hp -= amount;
    npc.hitFlash = 0.14;
    if (npc.kind === 'npc') {
      npc.panicked = true;
      npc.targetAngle = Math.atan2(npc.x - this.playerX, npc.z - this.playerZ);
    }

    // Brief hit burst
    const p = new THREE.Mesh(this.cubeGeo, this.bloodMat.clone());
    p.scale.setScalar(0.18);
    p.position.set(npc.x, 1.2, npc.z);
    this.scene.add(p);
    this.debris.push({
      mesh: p,
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 2,
      vz: (Math.random() - 0.5) * 4,
      rx: 2,
      ry: 2,
      life: 0,
      maxLife: 0.45,
      gravity: 16,
      fade: true,
      scaleGrow: 0,
    });

    if (byPlayer && npc.hp > 0) {
      this.addCrime(npc.kind === 'officer' ? 'Assaulting PDRM Officer' : 'Shots Fired at Civilian', 32);
    }

    if (npc.hp <= 0) {
      npc.alive = false;
      npc.deathTimer = 0;
      npc.rig.group.rotation.x = -Math.PI / 2;
      npc.rig.group.position.y = 0.22;
      if (byPlayer) {
        if (npc.kind === 'officer') {
          this.stats.policeEliminated += 1;
          this.addCrime('PDRM Officer Down', 120, 450);
        } else {
          this.stats.npcsHit += 1;
          this.addCrime('Civilian Casualty', 105, 180);
        }
      }
    }
  }

  private spawnCrashEffects(x: number, y: number, z: number, count: number, heavy: boolean): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        heavy && i % 2 === 0 ? this.smokeGeo : this.cubeGeo,
        heavy && i % 2 === 0 ? this.smokeMat.clone() : this.fireMat.clone(),
      );
      const s = heavy && i % 2 === 0 ? 0.35 + Math.random() * 0.4 : 0.08 + Math.random() * 0.1;
      m.scale.setScalar(s);
      m.position.set(x + (Math.random() - 0.5) * 0.5, y + 0.25 + Math.random() * 0.3, z + (Math.random() - 0.5) * 0.5);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 11,
        vy: 2.5 + Math.random() * 6.5,
        vz: (Math.random() - 0.5) * 11,
        rx: (Math.random() - 0.5) * 8,
        ry: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: heavy && i % 2 === 0 ? 0.8 + Math.random() * 0.6 : 0.32 + Math.random() * 0.22,
        gravity: heavy && i % 2 === 0 ? -1.4 : 18,
        fade: true,
        scaleGrow: heavy && i % 2 === 0 ? 1.8 : 0.4,
      });
    }
  }

  /**
   * Registers a physical vehicle crash (10-crash rule):
   *  - Applies real-time softbody vertex deformation at the exact local contact point
   *  - 1–4: Vehicle stays intact (dents + sparks, no destroy)
   *  - 5–7: Heavy black engine smoke
   *  - 8–9: Vehicle catches fire (flames + thick black smoke)
   *  - 10:  Vehicle explodes!
   */
  private registerVehicleCrash(
    v: VehicleEntity,
    hitWorldX: number,
    hitWorldY: number,
    hitWorldZ: number,
    impactSpeedMs: number,
    byPlayer: boolean,
  ): void {
    if (v.destroyed || v.crashCooldown > 0) return;
    v.crashCooldown = 0.62;
    v.crashCount = Math.min(MAX_VEHICLE_CRASHES, v.crashCount + 1);

    // Transform world contact point into vehicle local space (+Z forward)
    const dx = hitWorldX - v.x;
    const dz = hitWorldZ - v.z;
    const cos = Math.cos(-v.yaw);
    const sin = Math.sin(-v.yaw);
    const lx = THREE.MathUtils.clamp(dx * cos + dz * sin, -v.rig.width * 0.55, v.rig.width * 0.55);
    const lz = THREE.MathUtils.clamp(-dx * sin + dz * cos, -v.rig.length * 0.55, v.rig.length * 0.55);
    const ly = THREE.MathUtils.clamp(hitWorldY - v.y, 0.35, 1.35);

    const deformPower = 0.14 + v.crashCount * 0.045 + Math.min(0.16, impactSpeedMs * 0.006);
    applyVehicleSoftbodyDeform(v.rig, lx, ly, lz, deformPower, 1.85);

    this.sound.playCrash(0.72 + v.crashCount * 0.14);
    this.spawnCrashEffects(
      hitWorldX,
      hitWorldY + 0.5,
      hitWorldZ,
      5 + Math.min(10, v.crashCount * 1.4),
      v.crashCount >= 5,
    );
    if (v === this.activeVehicle) {
      this.camShake = Math.min(1.0, this.camShake + 0.14 + v.crashCount * 0.04);
    }

    // Crack / dim headlights after heavy engine-stage damage (5+)
    if (v.crashCount >= 5 && lz > 0) {
      v.rig.headlights.forEach((hl, idx) => {
        if (idx === (lx >= 0 ? 1 : 0)) {
          const mat = hl.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 0.1;
          mat.color.setHex(0x3a3f47);
        }
      });
    }

    if (v.crashCount >= MAX_VEHICLE_CRASHES) {
      if (v === this.activeVehicle) {
        this.crimeBanner = `Crash ${MAX_VEHICLE_CRASHES}/${MAX_VEHICLE_CRASHES} · Vehicle Exploded!`;
        this.crimeBannerTimer = 2.8;
      }
      this.damageVehicle(v, v.maxHp + 80, byPlayer);
    } else {
      const targetHp = Math.round(v.maxHp * (1 - v.crashCount / MAX_VEHICLE_CRASHES));
      v.hp = Math.min(v.hp, Math.max(1, targetHp));
      v.hitFlash = 0.14;
      if (v === this.activeVehicle) {
        if (v.crashCount <= 4) {
          this.crimeBanner = `Crash ${v.crashCount}/${MAX_VEHICLE_CRASHES} · Body dented`;
        } else if (v.crashCount <= 7) {
          this.crimeBanner = `Crash ${v.crashCount}/${MAX_VEHICLE_CRASHES} · Black smoke from engine!`;
        } else {
          this.crimeBanner = `Crash ${v.crashCount}/${MAX_VEHICLE_CRASHES} · ON FIRE — Bail out!`;
        }
        this.crimeBannerTimer = 2.4;
      }
    }
    this.emitHud();
  }

  private damageVehicle(v: VehicleEntity, amount: number, byPlayer: boolean): void {
    if (v.destroyed) return;
    v.hp -= amount;
    v.hitFlash = 0.12;
    if (v.hp <= 0) {
      v.destroyed = true;
      v.hp = 0;
      v.crashCount = MAX_VEHICLE_CRASHES;
      v.speed = 0;
      // Heavy catastrophic crumple + charred finish
      applyVehicleSoftbodyDeform(v.rig, 0, 0.85, v.rig.length * 0.32, 0.52, 2.4);
      applyVehicleSoftbodyDeform(v.rig, 0, 0.9, -v.rig.length * 0.28, 0.44, 2.1);
      v.rig.paintMat.color.setHex(0x282624);
      v.rig.paintMat.roughness = 0.94;
      v.rig.paintMat.clearcoat = 0.05;
      v.rig.glassMat.color.setHex(0x111214);
      v.rig.glassMat.opacity = 0.72;
      if (v.occupiedBy === 'player' && this.activeVehicle === v) {
        this.damagePlayer(55, 'Vehicle Exploded');
        this.exitVehicle();
      } else {
        v.occupiedBy = 'none';
      }
      if (byPlayer) {
        this.addCrime(v.type === 'police' ? 'PDRM Cruiser Destroyed' : 'Vehicle Destroyed', v.type === 'police' ? 140 : 80, 400);
      }
      this.spawnExplosion(v.x, v.y + 1.0, v.z, 11.5, true, byPlayer);
    }
  }

  private damagePlayer(amount: number, reason: string): void {
    if (this.phase !== 'playing') return;
    let rem = amount;
    if (this.playerArmor > 0) {
      const absorbed = Math.min(this.playerArmor, rem * 0.72);
      this.playerArmor -= absorbed;
      rem -= absorbed;
    }
    this.playerHealth = Math.max(0, this.playerHealth - rem);
    this.camShake = Math.min(0.9, this.camShake + 0.14);

    if (this.playerHealth <= 0) {
      this.phase = 'wasted';
      this.bustedReason = reason;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.emitHud();
    }
  }

  private tryEnterOrExitVehicle(): void {
    if (this.phase !== 'playing' || this.birdsEye) return;
    if (this.ridingTrain) {
      this.exitUndergroundOrTrain();
      return;
    }
    if (this.insideStation) {
      // Press F inside underground MRT station to board the line's train immediately!
      this.boardTransitLine(this.insideStation.lineId);
      return;
    }
    if (this.insideInterior) {
      if (this.activeVehicle) {
        if (this.isNearInteriorExit()) {
          this.exitInterior();
        } else {
          this.exitVehicle();
        }
        return;
      }
      const link = this.isNearInteriorLink();
      if (link) {
        this.enterInterior(link.targetId, true);
        return;
      }
      if (this.isNearInteriorExit()) {
        this.exitInterior();
        return;
      }
      const insideCar = this.findNearestEnterableVehicle();
      if (insideCar) {
        this.sound.playCarDoor();
        insideCar.occupiedBy = 'player';
        this.activeVehicle = insideCar;
        this.playerRig.group.visible = false;
        this.emitHud();
      }
      return;
    }
    if (this.activeVehicle) {
      const parkPortal = this.findNearestPortal();
      if (parkPortal && parkPortal.id === 'pavilion_parking') {
        this.enterInterior('pavilion_parking');
        return;
      }
      this.exitVehicle();
      return;
    }
    const station = this.findNearestTransitStation();
    if (station) {
      if (station.underground) this.enterUndergroundStation(station.id);
      else this.boardTransitLine(station.lineId, station.id);
      return;
    }
    if (this.isNearPropertyPlot()) {
      this.openPropertyMenu();
      return;
    }
    const portal = this.findNearestPortal();
    if (portal) {
      this.enterInterior(portal.id);
      return;
    }
    const nearest = this.findNearestEnterableVehicle();
    if (!nearest) return;

    this.sound.playCarDoor();
    const wasOccupied = nearest.occupiedBy === 'civilian' || nearest.occupiedBy === 'police';
    nearest.occupiedBy = 'player';
    nearest.isSideParked = false;
    this.activeVehicle = nearest;
    this.playerRig.group.visible = false;

    if (wasOccupied || nearest.type === 'police') {
      this.stats.carsStolen += 1;
      this.addCrime(
        nearest.type === 'police' ? 'Grand Theft · PDRM Cruiser' : `Vehicle Stolen · ${nearest.name}`,
        nearest.type === 'police' ? 140 : 105,
        220,
      );
      // Spawn panicked driver beside vehicle
      if (wasOccupied && nearest.type !== 'police') {
        const driver = this.spawnNPC('npc', nearest.x + Math.cos(nearest.yaw) * 2.4, nearest.z - Math.sin(nearest.yaw) * 2.4);
        driver.panicked = true;
      }
    }
    this.emitHud();
  }

  private exitVehicle(): void {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    v.rig.glassMat.opacity = v.destroyed ? 0.72 : this.getTintOpacity(v.tuning.tint);
    v.indicator = 'off';
    v.occupiedBy = 'none';
    const sideX = v.x - Math.cos(v.yaw) * 2.5;
    const sideZ = v.z + Math.sin(v.yaw) * 2.5;
    this.playerX = sideX;
    this.playerZ = sideZ;
    this.playerY = this.insideInterior ? v.y : getGroundHeightAt(sideX, sideZ, v.y);
    this.playerYaw = v.yaw;
    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.activeVehicle = null;
    if (this.vehicleCamMode === 'cockpit') {
      this.vehicleCamMode = 'chase';
    }
    this.sound.playCarDoor();
    this.emitHud();
  }

  private findNearestEnterableVehicle(): VehicleEntity | null {
    if (this.activeVehicle) return null;
    let best: VehicleEntity | null = null;
    let bestDist = 5.2;
    const pInt = this.insideInterior ?? null;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      if ((v.interiorId ?? null) !== pInt) continue;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  // === MOBILE TOUCH CONTROLS API ===
  public setTouchInput(patch: Partial<typeof this.touchInput>): void {
    this.touchInput = { ...this.touchInput, ...patch };
  }

  public setTouchLooking(active: boolean): void {
    this.isTouchLooking = active;
    if (active) {
      this.touchLookCooldown = 2.0;
    }
  }

  public addTouchLookDelta(dx: number, dy: number, sensitivity = 1.0): void {
    const sens = THREE.MathUtils.clamp(sensitivity, 0.35, 2.5);
    const inCockpit = !!this.activeVehicle && this.vehicleCamMode === 'cockpit';
    this.touchLookCooldown = 2.0;
    if (inCockpit) {
      this.cockpitYawOffset = THREE.MathUtils.clamp(this.cockpitYawOffset - dx * 0.005 * sens, -2.1, 2.1);
      this.cockpitPitchOffset = THREE.MathUtils.clamp(this.cockpitPitchOffset - dy * 0.0038 * sens, -0.68, 0.48);
    } else {
      const dYaw = -dx * 0.0052 * sens;
      const dPitch = dy * 0.0038 * sens;
      this.camYaw += dYaw;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dPitch, -0.22, 0.9);
      this.camLookVelYaw = THREE.MathUtils.clamp(dYaw * 24, -4.5, 4.5);
      this.camLookVelPitch = THREE.MathUtils.clamp(dPitch * 20, -2.8, 2.8);
    }
  }

  public triggerInteract(): void {
    this.sound.unlock();
    if (!this.activeVehicle && this.activeShop && !this.isNearInteriorExit() && !this.isNearInteriorLink()) {
      this.toggleShopMenu();
      return;
    }
    this.tryEnterOrExitVehicle();
  }

  public triggerSecondaryInteract(): void {
    this.sound.unlock();
    if (!this.activeVehicle && this.activeShop) {
      this.toggleShopMenu();
      return;
    }
    const gateMsg =
      !this.insideInterior && !this.insideStation
        ? this.chineseKampung?.toggleNearestGate(
            this.playerX - CHINESE_KAMPUNG_POS.x,
            this.playerZ - CHINESE_KAMPUNG_POS.z,
            8.0,
          ) ?? null
        : null;
    if (gateMsg) {
      this.crimeBanner = gateMsg;
      this.crimeBannerTimer = 2.0;
      this.emitHud();
      return;
    }
    if (this.isNearPropertyPlot()) {
      this.togglePropertyGate();
      return;
    }
    this.tryEnterOrExitVehicle();
  }

  public triggerHorn(): void {
    this.sound.unlock();
    if (this.activeVehicle) {
      this.sound.playHorn();
    }
  }

  public triggerJump(): void {
    this.sound.unlock();
    if (!this.activeVehicle && this.playerGrounded) {
      this.playerVy = 7.4;
      this.playerGrounded = false;
    }
  }

  public toggleShopMenu(): void {
    if (!this.activeShop) {
      this.shopMenuOpen = false;
      this.emitHud();
      return;
    }
    this.shopMenuOpen = !this.shopMenuOpen;
    if (this.shopMenuOpen && document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
      this.pointerLocked = false;
    }
    this.emitHud();
  }

  public closeShopMenu(): void {
    if (!this.shopMenuOpen) return;
    this.shopMenuOpen = false;
    this.emitHud();
  }

  public buyShopItem(itemId: string): boolean {
    if (!this.activeShop) return false;
    const item = this.activeShop.items.find((i) => i.id === itemId);
    if (!item) return false;
    if (this.cash < item.price) {
      this.crimeBanner = `Need RM ${item.price} for ${item.name}`;
      this.crimeBannerTimer = 2.2;
      this.emitHud();
      return false;
    }
    this.cash -= item.price;
    this.ownedShopItems[item.id] = (this.ownedShopItems[item.id] ?? 0) + 1;
    this.sound.playCashRegister();

    if (item.effect === 'heal') {
      this.playerHealth = Math.min(this.playerMaxHealth, this.playerHealth + item.effectValue);
    } else if (item.effect === 'armor') {
      this.playerArmor = Math.min(this.playerMaxArmor, this.playerArmor + item.effectValue);
    } else if (item.effect === 'ammo') {
      this.ammo.pistol = WEAPONS.pistol.magSize;
      this.ammo.rifle = WEAPONS.rifle.magSize;
      this.ammo.rpg = WEAPONS.rpg.magSize;
    }

    this.crimeBanner = `Bought ${item.name} (${item.effectLabel})`;
    this.crimeBannerTimer = 2.6;
    this.emitHud();
    return true;
  }

  // === KL CNY CIRCUIT RACE API ===
  public openRaceMenu(): void {
    if (this.phase !== 'playing') return;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    this.pointerLocked = false;
    if (!this.raceStatus) {
      this.raceSavedPos = { x: this.playerX, y: this.playerY, z: this.playerZ, yaw: this.playerYaw };
    }
    if (this.insideInterior) {
      const r = this.interiors[this.insideInterior];
      if (r) {
        r.light.visible = false;
        r.group.visible = false;
      }
      this.insideInterior = null;
    }
    this.cleanupRaceEntities();
    if (!this.raceShowcase) {
      this.raceShowcase = buildRaceShowcaseStage();
      this.scene.add(this.raceShowcase.group);
    }
    this.raceShowcase.group.visible = true;
    this.raceShowcaseOrbitYaw = 0;
    this.raceShowcaseOrbitPitch = 0.24;
    this.raceShowcaseAutoOrbit = true;
    this.playerRig.group.visible = false;
    this.raceStatus = 'menu';
    this.paused = false;
    // Snap camera immediately toward showcase so frame 1 looks crisp
    const stagePos = this.raceShowcase.group.position;
    this.currentCamPos.set(stagePos.x + 15.8, stagePos.y + 4.4, stagePos.z);
    this.currentLookAt.set(stagePos.x, stagePos.y + 1.0, stagePos.z);
    this.updateDistanceCulling();
    this.emitHud();
  }

  private hideRaceShowcase(): void {
    if (this.raceShowcase) {
      this.raceShowcase.group.visible = false;
    }
  }

  public selectRaceCar(carId: PrototypeVehicleType): void {
    this.raceSelectedCar = carId;
    this.emitHud();
  }

  public startRace(mode: 'ai' | 'solo', carId?: PrototypeVehicleType): void {
    this.sound.unlock();
    this.cleanupRaceEntities();
    this.hideRaceShowcase();
    this.raceMode = mode;
    if (carId) this.raceSelectedCar = carId;
    if (this.activeVehicle) {
      this.activeVehicle.occupiedBy = 'none';
      this.activeVehicle = null;
    }
    this.birdsEye = false;
    this.ridingTrain = null;
    this.insideStation = null;
    this.insideInterior = null;
    this.activeParkingMall = null;

    const spec = PROTOTYPE_CAR_MAP[this.raceSelectedCar];
    const startU = 0.055;
    const sp = getRaceTrackPoint(startU);

    // Spawn player's chosen Malaysian national prototype race car
    const playerX = sp.x + sp.nx * (mode === 'ai' ? -3.4 : 0);
    const playerZ = sp.z + sp.nz * (mode === 'ai' ? -3.4 : 0);
    const playerCar = this.spawnVehicle(
      spec.id,
      playerX,
      playerZ,
      sp.yaw,
      'player',
      'x',
      1,
      0,
      0.12,
      false,
      undefined,
      undefined,
      spec.defaultPaintHex,
    );
    playerCar.name = spec.name;
    playerCar.customMaxSpeed = spec.maxSpeedUnits;
    playerCar.customAccel = spec.accelUnits;
    playerCar.customTurnRate = spec.turnRate;
    playerCar.tuning.rimHex = spec.rimHex;
    playerCar.tuning.rimStyle = spec.rimStyle;
    this.racePlayerCar = playerCar;
    this.activeVehicle = playerCar;
    this.playerX = playerCar.x;
    this.playerY = playerCar.y;
    this.playerZ = playerCar.z;
    this.playerYaw = playerCar.yaw;
    this.camYaw = sp.yaw;
    this.camPitch = 0.24;
    this.vehicleCamMode = 'chase';
    this.playerRig.group.visible = false;

    // Spawn 2 AI rival prototypes for Race vs AI mode
    this.raceAiRivals = [];
    if (mode === 'ai') {
      const rivals = PROTOTYPE_CARS.filter((c) => c.id !== this.raceSelectedCar);
      rivals.forEach((rv, i) => {
        const lane = i === 0 ? 3.6 : 0;
        const gridU = i === 0 ? startU + 0.004 : startU - 0.008;
        const rp = getRaceTrackPoint(gridU);
        const aiCar = this.spawnVehicle(
          rv.id,
          rp.x + rp.nx * lane,
          rp.z + rp.nz * lane,
          rp.yaw,
          'civilian',
          'x',
          1,
          0,
          0.12,
          false,
          undefined,
          undefined,
          rv.defaultPaintHex,
        );
        aiCar.name = rv.name;
        aiCar.isRaceAi = true;
        this.raceAiRivals.push({
          vehicle: aiCar,
          u: gridU,
          lap: 1,
          laneOffset: lane,
          baseSpeed: rv.maxSpeedUnits * (0.76 + i * 0.045),
          finished: false,
          finishTimeMs: null,
        });
      });
    }

    this.raceStatus = 'countdown';
    this.raceCountdown = 3;
    this.raceCountdownTimer = 3.0;
    this.raceLap = 1;
    this.racePlayerProgress = 0;
    this.raceLastU = startU;
    this.raceElapsedMs = 0;
    this.raceLapStartMs = 0;
    this.raceBestLapMs = null;
    this.raceWrongWay = false;
    this.racePlayerFinished = false;
    this.racePlayerFinishMs = null;
    this.updateRaceStandings();
    this.updateDistanceCulling();
    this.crimeBanner = `KL CNY Circuit · ${mode === 'ai' ? '3-Lap AI Race' : 'Solo Time Trial'}`;
    this.crimeBannerTimer = 2.6;
    this.emitHud();
  }

  public exitRace(): void {
    this.cleanupRaceEntities();
    this.hideRaceShowcase();
    this.raceStatus = null;
    this.playerX = this.raceSavedPos.x;
    this.playerY = this.raceSavedPos.y;
    this.playerZ = this.raceSavedPos.z;
    this.playerYaw = this.raceSavedPos.yaw;
    this.camYaw = this.raceSavedPos.yaw;
    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.updateDistanceCulling();
    this.emitHud();
  }

  private cleanupRaceEntities(): void {
    if (this.racePlayerCar) {
      if (this.activeVehicle === this.racePlayerCar) this.activeVehicle = null;
      this.scene.remove(this.racePlayerCar.rig.group);
      const idx = this.vehicles.indexOf(this.racePlayerCar);
      if (idx >= 0) this.vehicles.splice(idx, 1);
      this.racePlayerCar = null;
    }
    for (const rv of this.raceAiRivals) {
      this.scene.remove(rv.vehicle.rig.group);
      const idx = this.vehicles.indexOf(rv.vehicle);
      if (idx >= 0) this.vehicles.splice(idx, 1);
    }
    this.raceAiRivals = [];
  }

  private updateRaceStandings(): void {
    const playerSpec = PROTOTYPE_CAR_MAP[this.raceSelectedCar];
    const entries: RaceStanding[] = [
      {
        name: playerSpec.name,
        carId: playerSpec.id,
        isPlayer: true,
        progress: this.racePlayerProgress,
        lap: this.raceLap,
        finished: this.racePlayerFinished,
        finishTimeMs: this.racePlayerFinishMs,
      },
    ];
    for (const rv of this.raceAiRivals) {
      entries.push({
        name: rv.vehicle.name,
        carId: rv.vehicle.type as PrototypeVehicleType,
        isPlayer: false,
        progress: rv.lap - 1 + (((rv.u - 0.055) + 1) % 1),
        lap: rv.lap,
        finished: rv.finished,
        finishTimeMs: rv.finishTimeMs,
      });
    }
    entries.sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTimeMs ?? 0) - (b.finishTimeMs ?? 0);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    this.raceStandings = entries;
  }

  private updateRace(dt: number): void {
    if (!this.raceStatus) return;
    if (this.raceStatus === 'menu') {
      if (this.raceShowcase && this.raceShowcase.group.visible) {
        if (this.raceShowcaseAutoOrbit && !this.isDraggingLook) {
          this.raceShowcaseOrbitYaw = Math.sin(performance.now() * 0.00028) * 0.28;
        }
        for (const slot of this.raceShowcase.slots) {
          const isSelected = slot.id === this.raceSelectedCar;
          slot.turntable.rotation.y += dt * (isSelected ? 0.65 : 0.42);
          const targetY = slot.spotTargetY + (isSelected ? 0.16 : 0);
          slot.turntable.position.y = THREE.MathUtils.damp(slot.turntable.position.y, targetY, 6, dt);
          slot.ringMat.color.setHex(isSelected ? 0xfacc15 : 0x7f1d1d);
        }
      }
      return;
    }
    if (this.raceStatus === 'countdown') {
      this.raceCountdownTimer -= dt;
      this.raceCountdown = Math.max(0, Math.ceil(this.raceCountdownTimer));
      if (this.racePlayerCar) this.racePlayerCar.speed = 0;
      if (this.raceCountdownTimer <= 0) {
        this.raceStatus = 'racing';
        this.raceCountdown = 0;
        this.crimeBanner = 'GO! GO! GO!';
        this.crimeBannerTimer = 1.4;
      }
      return;
    }
    if (this.raceStatus !== 'racing') return;

    this.raceElapsedMs += dt * 1000;

    // Update Player Lap / Wrong-Way Check
    if (this.racePlayerCar && !this.racePlayerFinished) {
      const info = getClosestTrackInfo(this.racePlayerCar.x, this.racePlayerCar.z);
      const fwdDot =
        Math.sin(this.racePlayerCar.yaw) * info.sample.tx +
        Math.cos(this.racePlayerCar.yaw) * info.sample.tz;
      this.raceWrongWay = fwdDot < -0.25 && Math.abs(this.racePlayerCar.speed) > 4;

      // Wrap detection across start/finish line at u = 0.07
      const prevRel = (this.raceLastU - 0.07 + 1) % 1;
      const curRel = (info.u - 0.07 + 1) % 1;
      if (prevRel > 0.78 && curRel < 0.22) {
        const lapMs = this.raceElapsedMs - this.raceLapStartMs;
        if (lapMs > 8000) {
          if (this.raceBestLapMs === null || lapMs < this.raceBestLapMs) {
            this.raceBestLapMs = lapMs;
          }
          this.raceLapStartMs = this.raceElapsedMs;
          if (this.raceLap >= RACE_TOTAL_LAPS) {
            this.racePlayerFinished = true;
            this.racePlayerFinishMs = this.raceElapsedMs;
            this.raceStatus = 'finished';
            this.crimeBanner = 'FINISH! Checkered Flag!';
            this.crimeBannerTimer = 3.5;
          } else {
            this.raceLap += 1;
            this.crimeBanner = `Lap ${this.raceLap} / ${RACE_TOTAL_LAPS}`;
            this.crimeBannerTimer = 1.8;
          }
        }
      }
      this.raceLastU = info.u;
      this.racePlayerProgress = this.raceLap - 1 + curRel;
    }

    // Update AI Rivals along smooth racing spline
    for (const rv of this.raceAiRivals) {
      if (rv.finished) {
        rv.vehicle.speed = THREE.MathUtils.damp(rv.vehicle.speed, 0, 2.0, dt);
        continue;
      }
      const prevRel = (rv.u - 0.07 + 1) % 1;
      const trackLen = getRaceTrackLength();
      const targetSpd = rv.baseSpeed * (0.94 + Math.sin(this.raceElapsedMs * 0.001 + rv.laneOffset) * 0.06);
      rv.vehicle.speed = THREE.MathUtils.damp(rv.vehicle.speed, targetSpd, 2.5, dt);
      rv.u = (rv.u + (rv.vehicle.speed * dt) / trackLen) % 1;
      const curRel = (rv.u - 0.07 + 1) % 1;
      if (prevRel > 0.8 && curRel < 0.2) {
        if (rv.lap >= RACE_TOTAL_LAPS) {
          rv.finished = true;
          rv.finishTimeMs = this.raceElapsedMs;
        } else {
          rv.lap += 1;
        }
      }
      const sp = getRaceTrackPoint(rv.u);
      rv.vehicle.x = sp.x + sp.nx * rv.laneOffset;
      rv.vehicle.z = sp.z + sp.nz * rv.laneOffset;
      rv.vehicle.y = 0.12;
      rv.vehicle.yaw = sp.yaw;
      rv.vehicle.rig.group.position.set(rv.vehicle.x, rv.vehicle.y, rv.vehicle.z);
      rv.vehicle.rig.group.rotation.y = sp.yaw;
      rv.vehicle.rig.wheels.forEach((w) => {
        w.rotation.x += rv.vehicle.speed * dt * 2.4;
      });
    }

    this.updateRaceStandings();
  }

  private firePlayerWeapon(): void {
    if (this.phase !== 'playing' || this.birdsEye || this.ridingTrain || this.currentWeapon === 'none') return;
    const spec = WEAPONS[this.currentWeapon];
    if (this.fireCooldown > 0 || this.reloadTimer > 0) return;

    if (this.ammo[this.currentWeapon] <= 0) {
      this.reloadTimer = spec.reloadTime;
      return;
    }

    this.ammo[this.currentWeapon] -= 1;
    this.fireCooldown = 1 / spec.fireRate;
    if (this.ammo[this.currentWeapon] <= 0) {
      this.reloadTimer = spec.reloadTime;
    }

    this.sound.playGunshot(this.currentWeapon);
    this.muzzleFlashTimer = 0.055;
    this.camShake = Math.min(0.6, this.camShake + (spec.isExplosive ? 0.35 : 0.04));

    // Aim direction straight from center camera look vector
    this.camera.getWorldDirection(_vecA);
    const dir = _vecA.clone();
    dir.x += (Math.random() - 0.5) * spec.spread;
    dir.y += (Math.random() - 0.5) * spec.spread;
    dir.z += (Math.random() - 0.5) * spec.spread;
    dir.normalize();

    const origin = _vecB;
    if (this.activeVehicle) {
      origin.set(this.activeVehicle.x, this.activeVehicle.y + 1.55, this.activeVehicle.z);
    } else {
      origin.set(this.playerX, this.playerY + 1.48, this.playerZ);
      // Face camera direction while shooting
      this.playerYaw = Math.atan2(dir.x, dir.z);
      this.playerRig.group.rotation.y = this.playerYaw;
    }

    // Panic nearby civilians whenever shots ring out
    this.npcs.forEach((n) => {
      if (n.kind === 'npc' && n.alive && Math.hypot(n.x - origin.x, n.z - origin.z) < 38) {
        n.panicked = true;
        n.targetAngle = Math.atan2(n.x - origin.x, n.z - origin.z);
      }
    });

    if (spec.isExplosive) {
      // Launch visible RPG rocket projectile
      const rocket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 0.72, 8),
        new THREE.MeshBasicMaterial({ color: 0xffb703 }),
      );
      rocket.rotation.x = Math.PI / 2;
      rocket.position.copy(origin).addScaledVector(dir, 1.8);
      rocket.lookAt(rocket.position.clone().add(dir));
      this.scene.add(rocket);
      this.projectiles.push({
        mesh: rocket,
        x: rocket.position.x,
        y: rocket.position.y,
        z: rocket.position.z,
        vx: dir.x * 58,
        vy: dir.y * 58,
        vz: dir.z * 58,
        life: 3.0,
        fromPlayer: true,
        isRocket: true,
        damage: spec.damage,
        buildingDamage: spec.buildingDamage,
      });
      return;
    }

    // Fast ray-stepped hitscan for instant crisp shooting feedback
    let hitDist = spec.range;
    let hitPos = origin.clone().addScaledVector(dir, hitDist);
    let hitSomething = false;
    const activeInteriorRoom = this.insideInterior ? this.interiors[this.insideInterior] : null;
    const minFloorY = activeInteriorRoom ? activeInteriorRoom.floorY + 0.05 : 0.05;

    const steps = 65;
    const stepLen = spec.range / steps;
    for (let i = 1; i <= steps; i++) {
      const px = origin.x + dir.x * i * stepLen;
      const py = origin.y + dir.y * i * stepLen;
      const pz = origin.z + dir.z * i * stepLen;

      if (py <= minFloorY) {
        hitDist = i * stepLen;
        hitPos.set(px, minFloorY + 0.03, pz);
        hitSomething = true;
        break;
      }

      // Check NPC hit
      let hitEntity = false;
      for (const n of this.npcs) {
        if (!n.alive) continue;
        if (Math.hypot(px - n.x, pz - n.z) < 0.78 && py > 0 && py < 1.95) {
          this.damageNPC(n, spec.damage, true);
          hitPos.set(px, py, pz);
          hitSomething = true;
          hitEntity = true;
          break;
        }
      }
      if (hitEntity) break;

      // Check Vehicle hit
      for (const v of this.vehicles) {
        if (v === this.activeVehicle || v.destroyed) continue;
        if (Math.hypot(px - v.x, pz - v.z) < 2.25 && py > 0 && py < 1.85) {
          this.damageVehicle(v, spec.damage * 0.75, true);
          hitPos.set(px, py, pz);
          hitSomething = true;
          hitEntity = true;
          break;
        }
      }
      if (hitEntity) break;

      // Check Destructible Building hit
      for (const b of this.buildings) {
        if (b.state === 'destroyed') continue;
        if (
          Math.abs(px - b.def.x) < b.def.w * 0.5 + 0.15 &&
          Math.abs(pz - b.def.z) < b.def.d * 0.5 + 0.15 &&
          py < b.def.h
        ) {
          if (b.def.destructible) {
            this.damageBuilding(b, spec.buildingDamage, px, pz, true);
          }
          hitPos.set(px, py, pz);
          hitSomething = true;
          hitEntity = true;
          break;
        }
      }
      if (hitEntity) break;
    }

    // Spawn bright golden bullet tracer
    const tracerStart = origin.clone().addScaledVector(dir, 1.1);
    const geo = new THREE.BufferGeometry().setFromPoints([tracerStart, hitPos]);
    const mat = new THREE.LineBasicMaterial({ color: 0xffdf80, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0, maxLife: 0.075 });

    if (hitSomething) {
      const spark = new THREE.Mesh(this.cubeGeo, this.fireMat.clone());
      spark.scale.setScalar(0.24);
      spark.position.copy(hitPos);
      this.scene.add(spark);
      this.debris.push({
        mesh: spark,
        vx: (Math.random() - 0.5) * 4,
        vy: 1.5 + Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 4,
        rx: 2,
        ry: 2,
        life: 0,
        maxLife: 0.25,
        gravity: 10,
        fade: true,
        scaleGrow: 0.5,
      });
    }
  }

  private updatePlayerAndVehicle(dt: number): void {
    // Apply smooth momentum damping for touch-drag camera look + 2s driving recenter countdown
    if (!this.isTouchLooking) {
      if (Math.abs(this.camLookVelYaw) > 0.005 || Math.abs(this.camLookVelPitch) > 0.005) {
        this.camYaw += this.camLookVelYaw * dt;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + this.camLookVelPitch * dt, -0.22, 0.9);
        const damp = Math.exp(-8.5 * dt);
        this.camLookVelYaw *= damp;
        this.camLookVelPitch *= damp;
      }
      if (this.touchLookCooldown > 0) {
        this.touchLookCooldown = Math.max(0, this.touchLookCooldown - dt);
      }
    } else {
      this.camLookVelYaw *= Math.exp(-16 * dt);
      this.camLookVelPitch *= Math.exp(-16 * dt);
    }

    const keyFwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const keySide = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const touchFwd = (this.touchInput.gas ? 1 : 0) - (this.touchInput.brake ? 1 : 0) + this.touchInput.moveY;
    const touchSide = (this.touchInput.right ? 1 : 0) - (this.touchInput.left ? 1 : 0) + this.touchInput.moveX;
    const fwdInput = Math.max(-1, Math.min(1, keyFwd + touchFwd));
    const sideInput = Math.max(-1, Math.min(1, keySide + touchSide));
    if (this.raceStatus === 'countdown' || this.raceStatus === 'menu') return;

    // Live 3D Bird's-Eye camera panning & rotation controls
    if (this.birdsEye) {
      const panSpeed = this.birdsEyeHeight * 0.65;
      const sinY = Math.sin(this.birdsEyeYaw);
      const cosY = Math.cos(this.birdsEyeYaw);
      this.birdsEyePos.x += (-sinY * fwdInput + cosY * sideInput) * panSpeed * dt;
      this.birdsEyePos.z += (-cosY * fwdInput - sinY * sideInput) * panSpeed * dt;
      this.birdsEyePos.x = THREE.MathUtils.clamp(this.birdsEyePos.x, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      this.birdsEyePos.z = THREE.MathUtils.clamp(this.birdsEyePos.z, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      if (this.keys.has('KeyQ')) this.birdsEyeYaw += dt * 1.1;
      if (this.keys.has('KeyE')) this.birdsEyeYaw -= dt * 1.1;
      return;
    }

    // Optional keyboard camera look (Q/E only when on foot — Q/E are turn signals while driving!)
    if (!this.activeVehicle) {
      if (this.keys.has('KeyQ')) this.camYaw += dt * 1.9;
      if (this.keys.has('KeyE')) this.camYaw -= dt * 1.9;
    }

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchInput.nitro;
      const handbrake = this.keys.has('Space') || this.touchInput.handbrake;
      const tuneMult = 1 + v.tuning.engineStage * 0.16;
      const baseMax = v.customMaxSpeed
        ? boost
          ? v.customMaxSpeed * 1.24
          : v.customMaxSpeed
        : v.type === 'coupe'
          ? boost
            ? 44
            : 33
          : v.type === 'police'
            ? boost
              ? 38
              : 29
            : v.type === 'semi'
              ? boost
                ? 25
                : 19.5
              : v.type === 'coach'
                ? boost
                  ? 28
                  : 22.5
                : v.type === 'bus'
                  ? boost
                    ? 24
                    : 19
                  : boost
                    ? 34
                    : 25;
      const maxSpeed = baseMax * tuneMult;
      const accel = (v.customAccel ?? (v.type === 'coupe' ? 24 : v.type === 'semi' ? 9.5 : v.type === 'coach' ? 11.5 : v.type === 'bus' ? 12 : 18)) * tuneMult;

      // Smooth progressive throttle, braking & speed-sensitive steering controls!
      const rawThrottle = fwdInput;
      const throttleResp = rawThrottle === 0 ? 7.2 : rawThrottle > 0 ? 4.8 : 6.4;
      this.driveThrottleSmooth = THREE.MathUtils.damp(this.driveThrottleSmooth, rawThrottle, throttleResp, dt);
      const speedAbsPre = Math.abs(v.speed);
      // Responsive steer rate inside kampung lanes, calm damped precision at highway speeds
      const steerResp = THREE.MathUtils.lerp(9.5, 5.2, Math.min(1, speedAbsPre / 32));
      this.driveSteerSmooth = THREE.MathUtils.damp(
        this.driveSteerSmooth,
        sideInput,
        Math.abs(sideInput) > 0.01 ? steerResp : 11.5,
        dt,
      );

      if (this.driveThrottleSmooth > 0.04) {
        // Gentle progressive torque curve: smooth launch off the line, brisk midrange pull, tapered top end
        const speedRatioNow = Math.min(1, Math.max(0, v.speed) / Math.max(1, maxSpeed));
        const torqueCurve = 0.86 + (1 - speedRatioNow * 0.42) * 0.28;
        const power = this.driveThrottleSmooth * (boost ? 1.3 : 1.0) * torqueCurve;
        v.speed = THREE.MathUtils.clamp(v.speed + accel * power * dt, -13, maxSpeed);
      } else if (this.driveThrottleSmooth < -0.04) {
        if (v.speed > 0.9) {
          // Smooth ABS-style progressive braking before engaging reverse
          const brakeRate = 4.6 + Math.abs(this.driveThrottleSmooth) * 2.4;
          v.speed = THREE.MathUtils.damp(v.speed, 0, brakeRate, dt);
        } else {
          v.speed = Math.max(-13, v.speed + accel * 0.85 * this.driveThrottleSmooth * dt);
        }
      } else {
        // Natural rolling resistance / gentle engine braking
        v.speed = THREE.MathUtils.damp(v.speed, 0, handbrake ? 5.6 : 1.55, dt);
      }
      if (handbrake) {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 4.4, dt);
      }

      const speedAbs = Math.abs(v.speed);
      const speedKmhNow = speedAbs * 3.6;
      // Smooth 6-speed automatic gear simulation for realistic RPM sound transitions & HUD
      this.driveGear =
        v.speed < -0.4
          ? 0
          : speedKmhNow < 22
            ? 1
            : speedKmhNow < 44
              ? 2
              : speedKmhNow < 68
                ? 3
                : speedKmhNow < 92
                  ? 4
                  : speedKmhNow < 118
                    ? 5
                    : 6;

      // Speed-sensitive steering: nimble low-speed turning, stable highway curves (non-twitchy!)
      const lowSpeedGain = Math.min(1, speedAbs / 5.2);
      const highSpeedCalm = 1.0 / (1.0 + Math.max(0, speedAbs - 11) * 0.036);
      const dirSign = v.speed >= 0 ? 1 : -1;
      const baseTurn = v.customTurnRate ?? 2.1;
      const turnSpeed = (handbrake ? baseTurn * 1.24 : baseTurn) * highSpeedCalm;
      v.yaw -= this.driveSteerSmooth * turnSpeed * lowSpeedGain * dirSign * dt;
      v.steerAngle = THREE.MathUtils.damp(v.steerAngle, -this.driveSteerSmooth * 0.38 * highSpeedCalm, 10, dt);

      // Subtle lateral tire grip damping on mountain curves + grounded chassis roll & weight-transfer pitch!
      const curveLoad = Math.abs(this.driveSteerSmooth) * Math.min(1, speedAbs / 20);
      if (curveLoad > 0.35 && speedAbs > 16) {
        v.speed *= 1 - Math.min(0.06, (curveLoad - 0.35) * 0.045) * dt * 10;
      }
      const targetRoll = THREE.MathUtils.clamp(-this.driveSteerSmooth * Math.min(1, speedAbs / 18) * 0.06, -0.072, 0.072);
      const brakingNow = (this.driveThrottleSmooth < -0.05 && v.speed > 1.2) || (handbrake && speedAbs > 2.5);
      const targetPitch = THREE.MathUtils.clamp(
        brakingNow ? 0.038 : -this.driveThrottleSmooth * 0.024,
        -0.032,
        0.045,
      );
      this.driveBodyRoll = THREE.MathUtils.damp(this.driveBodyRoll, targetRoll, 7.0, dt);
      this.driveBodyPitch = THREE.MathUtils.damp(this.driveBodyPitch, targetPitch, 7.0, dt);

      let nextX = v.x + Math.sin(v.yaw) * v.speed * dt;
      let nextZ = v.z + Math.cos(v.yaw) * v.speed * dt;

      // Interior parking bay clamping vs outdoor KL city / KL CNY Circuit / Karak E8 guardrails
      const carRoom = this.insideInterior ? this.interiors[this.insideInterior] : null;
      let blocked = false;
      if (carRoom) {
        blocked =
          Math.abs(nextX - carRoom.centerX) > carRoom.halfW - 2.6 ||
          Math.abs(nextZ - carRoom.centerZ) > carRoom.halfD - 2.8;
      } else {
        const lim = WORLD_HALF_SIZE - 18;
        blocked =
          !isInsideRaceTrackComplex(nextX, nextZ) &&
          !isInsidePahangHighwayCorridor(nextX, nextZ) &&
          (Math.abs(nextX) > lim || Math.abs(nextZ) > lim);
        if (!blocked && this.raceStatus === 'racing' && v === this.racePlayerCar) {
          const tInfo = getClosestTrackInfo(nextX, nextZ);
          const maxLat = RACE_TRACK_WIDTH * 0.5 + 3.4;
          if (Math.abs(tInfo.lateral) > maxLat) {
            blocked = true;
            const clampSign = tInfo.lateral >= 0 ? 1 : -1;
            v.x = tInfo.sample.x + tInfo.sample.nx * clampSign * maxLat;
            v.z = tInfo.sample.z + tInfo.sample.nz * clampSign * maxLat;
            v.speed *= 0.72;
          }
        }
        // Smooth Karak E8 W-beam guardrail sliding (zero bouncing or flying off mountain cliffs!)
        if (!blocked && this.pahangHighway && nextX >= 625 && nextX <= 3155) {
          const gr = this.pahangHighway.clampToGuardrail(nextX, nextZ, Math.max(1.05, v.rig.width * 0.52));
          if (gr.hit) {
            nextX = gr.x;
            nextZ = gr.z;
            // Gently align car heading toward the guardrail tangent so it glides smoothly!
            const fwdX = Math.sin(v.yaw);
            const fwdZ = Math.cos(v.yaw);
            const dotN = fwdX * gr.nx + fwdZ * gr.nz;
            if (dotN < 0) {
              const tangX = fwdX - gr.nx * dotN;
              const tangZ = fwdZ - gr.nz * dotN;
              const tLen = Math.hypot(tangX, tangZ);
              if (tLen > 0.1) {
                const desiredYaw = Math.atan2(tangX / tLen, tangZ / tLen);
                const yawErr = Math.atan2(Math.sin(desiredYaw - v.yaw), Math.cos(desiredYaw - v.yaw));
                v.yaw += yawErr * Math.min(1, dt * 8.5);
              }
            }
            v.speed *= 0.94;
          }
        }
      }

      // Solid Property Plot perimeter walls & CLOSED house gates (gentle stop, no wild backward bounce!)
      if (!carRoom && !blocked && this.isBlockedByPropertyWallOrGate(nextX, nextZ, Math.max(1.15, v.rig.width * 0.52), v.y)) {
        blocked = true;
        v.speed = THREE.MathUtils.damp(v.speed, 0, 12, dt) * 0.35;
      }

      // Building collisions (smooth glancing slide instead of harsh erratic bounce!)
      if (!carRoom && !blocked) for (const b of this.buildings) {
        if (b.state === 'destroyed') continue;
        if (
          Math.abs(nextX - b.def.x) < b.def.w * 0.5 + 1.8 &&
          Math.abs(nextZ - b.def.z) < b.def.d * 0.5 + 1.8
        ) {
          blocked = true;
          const impactSpd = Math.abs(v.speed);
          if (impactSpd > 8.5) {
            if (b.def.destructible) {
              this.damageBuilding(b, impactSpd * 2.2, nextX, nextZ, true);
            }
            const hitX = v.x + Math.sin(v.yaw) * (v.speed >= 0 ? 1 : -1) * (v.rig.length * 0.45);
            const hitZ = v.z + Math.cos(v.yaw) * (v.speed >= 0 ? 1 : -1) * (v.rig.length * 0.45);
            this.registerVehicleCrash(v, hitX, v.y + 0.72, hitZ, impactSpd, true);
          }
          // Try sliding along X or Z axis cleanly so cars glide off curbs/walls
          const hitXOnly =
            Math.abs(nextX - b.def.x) < b.def.w * 0.5 + 1.8 &&
            Math.abs(v.z - b.def.z) < b.def.d * 0.5 + 1.8;
          const hitZOnly =
            Math.abs(v.x - b.def.x) < b.def.w * 0.5 + 1.8 &&
            Math.abs(nextZ - b.def.z) < b.def.d * 0.5 + 1.8;
          if (!hitXOnly) {
            v.x = nextX;
            v.speed *= 0.65;
          } else if (!hitZOnly) {
            v.z = nextZ;
            v.speed *= 0.65;
          } else {
            v.speed *= 0.12;
          }
          break;
        }
      }

      if (!blocked && !v.destroyed) {
        v.x = nextX;
        v.z = nextZ;
      }

      // SOLID oriented-box vehicle-to-vehicle collisions (full length + width, zero ghosting!)
      if (!v.destroyed) {
        for (const other of this.vehicles) {
          if (other === v || other.destroyed) continue;
          const pushOther = !other.isSideParked;
          const res = this.resolveSolidVehiclePair(v, other, true, pushOther);
          if (res.hit) {
            const impactSpd = Math.abs(v.speed);
            if (res.relSpd > 5.5 || impactSpd > 4.2) {
              const contactX = (v.x + other.x) * 0.5;
              const contactZ = (v.z + other.z) * 0.5;
              const impactPower = Math.max(res.relSpd, impactSpd * 1.25);
              this.registerVehicleCrash(v, contactX, v.y + 0.7, contactZ, impactPower, true);
              this.registerVehicleCrash(other, contactX, other.y + 0.7, contactZ, impactPower, true);
              if (pushOther) {
                other.speed = (v.speed >= 0 ? 1 : -1) * Math.min(8, impactPower * 0.42);
              }
            }
            v.speed *= 0.35;
          }
        }
      }

      // Smoothly follow elevated highway ramps & Karak E8 grades (with matching slope pitch!)
      const targetGroundY = carRoom ? carRoom.floorY : getGroundHeightAt(v.x, v.z, v.y);
      v.y = carRoom ? carRoom.floorY : THREE.MathUtils.damp(v.y, targetGroundY, 15, dt);
      v.isHighway = !carRoom && v.y > 2.5;
      const targetSlopePitch =
        !carRoom && this.pahangHighway && v.x >= 605 && v.x <= 3180
          ? this.pahangHighway.getSlopePitchAt(v.x, v.z, v.yaw)
          : 0;
      this.driveRoadPitch = THREE.MathUtils.damp(this.driveRoadPitch, targetSlopePitch, 7.5, dt);

      // Decay suspension bounce & pitch from speed bumps and highway rumble strips
      this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);
      this.vehicleBumpOffsetY = THREE.MathUtils.damp(this.vehicleBumpOffsetY, 0, 14, dt);
      this.vehicleBumpPitch = THREE.MathUtils.damp(this.vehicleBumpPitch, 0, 16, dt);

      // Iconic Malaysian Speed Bumps ("Bonggol") — vertical jolt & double-axle thump!
      const absSpd = Math.abs(v.speed);
      if (!v.isHighway && v.y < 1.5 && absSpd > 1.8 && this.bumpCooldown <= 0) {
        for (let i = 0; i < SPEED_BUMPS.length; i++) {
          const sb = SPEED_BUMPS[i];
          const along = sb.axis === 'z' ? Math.abs(v.z - sb.z) : Math.abs(v.x - sb.x);
          const perp = sb.axis === 'z' ? Math.abs(v.x - sb.x) : Math.abs(v.z - sb.z);
          if (along < 1.15 && perp < sb.width * 0.55) {
            const intensity = THREE.MathUtils.clamp(absSpd / 16, 0.35, 1.35);
            this.vehicleBumpOffsetY = 0.24 * intensity;
            this.vehicleBumpPitch = (v.speed >= 0 ? -0.055 : 0.055) * intensity;
            if (absSpd > 14) v.speed *= 0.88;
            this.sound.playSpeedBump(intensity);
            this.bumpCooldown = 0.65;
            break;
          }
        }
      }

      // Iconic Malaysian Highway Red "Duk Duk Duk" Transverse Rumble Strips!
      if (v.isHighway && absSpd > 1.8) {
        let hitZone = false;
        for (let i = 0; i < HIGHWAY_RUMBLE_ZONES.length; i++) {
          const rz = HIGHWAY_RUMBLE_ZONES[i];
          if (Math.abs(v.y - rz.height) > 2.2) continue;
          const coordAlong = rz.axis === 'x' ? v.x : v.z;
          const perp = rz.axis === 'x' ? Math.abs(v.z - rz.coord) : Math.abs(v.x - rz.coord);
          if (perp < rz.width * 0.52 && coordAlong >= rz.startPos && coordAlong <= rz.endPos) {
            hitZone = true;
            const barIdx = Math.floor(((coordAlong - rz.startPos) / (rz.endPos - rz.startPos)) * rz.bars);
            const key = `${rz.id}_${barIdx}`;
            if (key !== this.lastRumbleBarKey) {
              this.lastRumbleBarKey = key;
              this.vehicleBumpOffsetY = Math.max(this.vehicleBumpOffsetY, 0.042);
              this.vehicleBumpPitch = v.speed >= 0 ? -0.012 : 0.012;
              this.sound.playRumbleDuk();
            }
            break;
          }
        }
        if (!hitZone) this.lastRumbleBarKey = '';
      } else {
        this.lastRumbleBarKey = '';
      }

      // Auto-align chase camera smoothly behind vehicle when driving (waits ~2s after touch-look release!)
      if (!this.isDraggingLook && !this.isTouchLooking && this.touchLookCooldown <= 0 && !this.pointerLocked && Math.abs(v.speed) > 1.8) {
        const diff = Math.atan2(Math.sin(v.yaw - this.camYaw), Math.cos(v.yaw - this.camYaw));
        const followRate = Math.min(4.8, 1.9 + Math.abs(v.speed) * 0.095);
        this.camYaw += diff * (1 - Math.exp(-followRate * dt));
      }

      // Ram NPCs with car!
      this.npcs.forEach((n) => {
        if (!n.alive) return;
        const d = Math.hypot(n.x - v.x, n.z - v.z);
        if (d < 2.25 && Math.abs(v.speed) > 5.5) {
          this.damageNPC(n, Math.abs(v.speed) * 7, true);
        }
      });

      // Keep player coordinates synced to vehicle
      this.playerX = v.x;
      this.playerY = v.y;
      this.playerZ = v.z;
      this.playerYaw = v.yaw;
    } else {
      // On-foot movement relative to camera yaw
      const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchInput.sprint;
      const moveSpeed = sprint ? 9.8 : 5.8;

      const forwardX = Math.sin(this.camYaw);
      const forwardZ = Math.cos(this.camYaw);
      const rightX = -forwardZ;
      const rightZ = forwardX;

      let mx = forwardX * fwdInput + rightX * sideInput;
      let mz = forwardZ * fwdInput + rightZ * sideInput;
      const mag = Math.hypot(mx, mz);
      const room = this.insideInterior ? this.interiors[this.insideInterior] : null;
      const mallSurf = room ? this.getMallSupportSurface(room, this.playerX, this.playerZ, this.playerY) : null;
      let floorY = this.insideStation
        ? UNDERGROUND_Y
        : mallSurf
          ? mallSurf.floorY
          : getGroundHeightAt(this.playerX, this.playerZ, this.playerY);

      if (this.ridingTrain) {
        return;
      }

      if (mag > 0.01) {
        mx /= mag;
        mz /= mag;
        const nextX = this.playerX + mx * moveSpeed * dt;
        const nextZ = this.playerZ + mz * moveSpeed * dt;
        if (this.insideStation) {
          this.playerX = THREE.MathUtils.clamp(nextX, this.insideStation.x - 16, this.insideStation.x + 16);
          this.playerZ = THREE.MathUtils.clamp(nextZ, this.insideStation.z - 16, this.insideStation.z + 16);
        } else if (room) {
          this.playerX = THREE.MathUtils.clamp(nextX, room.centerX - room.halfW + 1.6, room.centerX + room.halfW - 1.6);
          this.playerZ = THREE.MathUtils.clamp(nextZ, room.centerZ - room.halfD + 1.6, room.centerZ + room.halfD - 1.6);
        } else {
          const lim = WORLD_HALF_SIZE - 16;
          if (
            ((Math.abs(nextX) < lim && Math.abs(nextZ) < lim) ||
              isInsidePahangHighwayCorridor(nextX, nextZ)) &&
            !this.pointInsideBuilding(nextX, nextZ, 0.75) &&
            !this.insideLake(nextX, nextZ) &&
            !this.isBlockedByPropertyWallOrGate(nextX, nextZ, 0.75, this.playerY)
          ) {
            let hitCar = false;
            for (let ci = 0; ci < this.vehicles.length; ci++) {
              const c = this.vehicles[ci];
              if (c.destroyed || !c.rig.group.visible || Math.abs(c.y - this.playerY) > 2.0) continue;
              const dx = nextX - c.x;
              const dz = nextZ - c.z;
              const maxD = c.rig.length * 0.55 + 1.0;
              if (Math.abs(dx) > maxD || Math.abs(dz) > maxD) continue;
              const sY = Math.sin(c.yaw), cY = Math.cos(c.yaw);
              const localZ = dx * sY + dz * cY;
              const localX = dx * cY - dz * sY;
              if (Math.abs(localX) < c.rig.width * 0.5 + 0.52 && Math.abs(localZ) < c.rig.length * 0.5 + 0.52) {
                hitCar = true;
                break;
              }
            }
            if (!hitCar) {
              this.playerX = nextX;
              this.playerZ = nextZ;
            }
          }
        }
        const targetYaw = Math.atan2(mx, mz);
        const diff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
        this.playerYaw += diff * Math.min(1, dt * 12);
        this.playerWalkPhase += dt * (sprint ? 14 : 9);
      } else {
        this.playerWalkPhase = 0;
      }

      // Automatic working escalator transport across all 5 mall floors!
      if (room && room.isMultiFloor) {
        if (mallSurf?.escalator && !mallSurf.escalator.staticRamp) {
          const esc = mallSurf.escalator;
          const travelSign = Math.sign(esc.endZ - esc.startZ) * (esc.dir === 'up' ? 1 : -1);
          this.playerZ += travelSign * 3.8 * dt;
          this.playerZ = THREE.MathUtils.clamp(this.playerZ, room.centerZ - room.halfD + 1.6, room.centerZ + room.halfD - 1.6);
        }
        const updatedSurf = this.getMallSupportSurface(room, this.playerX, this.playerZ, this.playerY);
        floorY = updatedSurf.floorY;

        // Notify player cleanly when changing mall floor or stepping into a specific Malaysian store!
        if (!updatedSurf.escalator && room.floors) {
          const localY = floorY - room.floorY;
          let nearestF = 0;
          let bestD = 999;
          room.floors.forEach((fy, idx) => {
            const d = Math.abs(localY - fy);
            if (d < bestD) {
              bestD = d;
              nearestF = idx;
            }
          });
          if (nearestF !== this.currentMallFloor && bestD < 1.2) {
            this.currentMallFloor = nearestF;
            const floorDesc = [
              'G · Event Atrium & Cafes',
              'L1 · Fashion & Retail',
              'L2 · Beauty & Tech',
              'L3 · Sports & Luxury',
              'L4 · Food Court & Cinema',
            ][nearestF] ?? `L${nearestF}`;
            this.crimeBanner = floorDesc;
            this.crimeBannerTimer = 2.0;
          }

          if (room.stores) {
            const lx = this.playerX - room.centerX;
            const lz = this.playerZ - room.centerZ;
            const hitStore = room.stores.find(
              (s) =>
                s.floor === nearestF &&
                lx >= s.minX &&
                lx <= s.maxX &&
                lz >= s.minZ &&
                lz <= s.maxZ,
            );
            const hitName = hitStore ? `${hitStore.name} · ${hitStore.floorLabel}` : null;
            if (hitStore && hitName && hitName !== this.currentMallStoreName) {
              this.currentMallStoreName = hitName;
              const portalInfo = this.insideInterior
                ? ENTERABLE_PORTALS.find((p) => p.id === this.insideInterior)
                : null;
              this.activeShop = {
                name: hitStore.name,
                floorLabel: hitStore.floorLabel,
                category: hitStore.category,
                mallName: portalInfo?.name ?? 'KL Mall',
                items: getShopItemsForStore(hitStore.name, hitStore.category),
              };
              this.crimeBanner = `Inside ${hitName} · Press E to Shop`;
              this.crimeBannerTimer = 2.6;
            } else if (!hitName && this.currentMallStoreName) {
              this.currentMallStoreName = null;
              this.activeShop = null;
              this.shopMenuOpen = false;
            }
          }
        }
      }

      // Jump physics (smoothly falls if stepping off an upper mall balcony onto Ground Floor!)
      if (this.playerGrounded && this.playerY > floorY + 1.2) {
        this.playerGrounded = false;
      }
      if (this.keys.has('Space') && this.playerGrounded) {
        this.playerVy = 7.4;
        this.playerGrounded = false;
      }
      if (!this.playerGrounded) {
        this.playerVy -= 20 * dt;
        this.playerY += this.playerVy * dt;
        if (this.playerY <= floorY) {
          this.playerY = floorY;
          this.playerVy = 0;
          this.playerGrounded = true;
        }
      } else {
        this.playerY = floorY;
      }

      // Animate player limbs
      const swing = mag > 0.01 ? Math.sin(this.playerWalkPhase) * (sprint ? 0.78 : 0.5) : 0;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.7;
      this.playerRig.rightArm.rotation.x =
        this.currentWeapon === 'none'
          ? swing * 0.7
          : this.mouseDown
            ? -1.45
            : -swing * 0.25 - 0.65;
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerRig.group.rotation.y = this.playerYaw;
    }

    // Weapons cooldown / auto-fire
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.ammo[this.currentWeapon] = WEAPONS[this.currentWeapon].magSize;
      }
    }
    if (this.mouseDown && this.phase === 'playing' && !this.birdsEye) {
      this.firePlayerWeapon();
    }
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      this.muzzleFlashMesh.visible = this.muzzleFlashTimer > 0;
      this.muzzleFlashMesh.scale.setScalar(0.8 + Math.random() * 0.8);
    } else {
      this.muzzleFlashMesh.visible = false;
    }
  }

  private insideLake(x: number, z: number): boolean {
    if (
      x > KLCC_LAKE_BOUNDS.minX &&
      x < KLCC_LAKE_BOUNDS.maxX &&
      z > KLCC_LAKE_BOUNDS.minZ &&
      z < KLCC_LAKE_BOUNDS.maxZ
    ) {
      return true;
    }
    return isInsideRiverWater(x, z);
  }

  private updateTrafficAndPolice(dt: number): void {
    const time = this.clock.elapsedTime;
    let nearestSirenDist = 999;

    // Escalating PDRM Police Spawner based on Wanted Stars (1–5)
    if (
      this.trafficSettings.policeEnabled &&
      this.phase === 'playing' &&
      this.wantedStars > 0 &&
      !this.insideInterior &&
      !this.insideStation &&
      !this.ridingTrain
    ) {
      const targetPoliceCars = Math.min(3, this.wantedStars + 1);
      let activePoliceCars = 0;
      let trafficPoolCount = 0;
      for (let i = 0; i < this.vehicles.length; i++) {
        const vc = this.vehicles[i];
        if (vc.type === 'police' && !vc.destroyed && vc.occupiedBy !== 'player') activePoliceCars++;
        if (!vc.isPropertyCar && !vc.isRaceAi && !vc.isSideParked && !vc.interiorId) trafficPoolCount++;
      }
      this.policeSpawnTimer -= dt;
      if (activePoliceCars < targetPoliceCars && trafficPoolCount < MAX_TRAFFIC_CARS && this.policeSpawnTimer <= 0) {
        this.policeSpawnTimer = Math.max(2.2, 6.5 - this.wantedStars * 0.8);
        const angle = Math.random() * Math.PI * 2;
        const dist = 56 + Math.random() * 24;
        let sx = this.playerX + Math.cos(angle) * dist;
        let sz = this.playerZ + Math.sin(angle) * dist;
        sx = THREE.MathUtils.clamp(sx, -240, 240);
        sz = THREE.MathUtils.clamp(sz, -240, 240);
        if (!this.pointInsideBuilding(sx, sz, 4)) {
          this.spawnVehicle('police', sx, sz, Math.atan2(this.playerX - sx, this.playerZ - sz), 'police');
        }
      }
    }

    for (const v of this.vehicles) {
      // Flashing PDRM lightbars
      if (v.type === 'police' && v.rig.lightbarRed && v.rig.lightbarBlue) {
        const activeChase = !v.destroyed && (this.wantedStars > 0 || v.occupiedBy === 'player');
        const redMat = v.rig.lightbarRed.material as THREE.MeshStandardMaterial;
        const blueMat = v.rig.lightbarBlue.material as THREE.MeshStandardMaterial;
        if (activeChase) {
          const flash = Math.sin(time * 16 + v.sirenPhase) > 0;
          redMat.emissiveIntensity = flash ? 3.5 : 0.2;
          blueMat.emissiveIntensity = flash ? 0.2 : 3.5;
          const dist = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
          if (dist < nearestSirenDist) nearestSirenDist = dist;
        } else {
          redMat.emissiveIntensity = 0.25;
          blueMat.emissiveIntensity = 0.25;
        }
      }

      if (v.destroyed || (!v.rig.group.visible && !v.isHighway)) continue;
      const prevYaw = v.yaw;
      const dPlayerPre = Math.abs(v.x - this.playerX) + Math.abs(v.z - this.playerZ);

      if (v.occupiedBy === 'police' || (v.type === 'police' && this.wantedStars > 0 && v.occupiedBy === 'civilian')) {
        v.occupiedBy = 'police';
        if (this.insideInterior || this.insideStation || this.ridingTrain) {
          v.speed = THREE.MathUtils.damp(v.speed, 0, 4, dt);
        } else {
          const dx = this.playerX - v.x;
          const dz = this.playerZ - v.z;
          const dist = Math.hypot(dx, dz);

          if (dist < 62) {
            this.timeSinceSeenByPolice = 0;
          }

          if (dist > 14) {
            const targetYaw = Math.atan2(dx, dz);
            const diff = Math.atan2(Math.sin(targetYaw - v.yaw), Math.cos(targetYaw - v.yaw));
            v.yaw += THREE.MathUtils.clamp(diff, -2.2 * dt, 2.2 * dt);
            const chaseSpeed = 14 + this.wantedStars * 2.1;
            v.speed = THREE.MathUtils.damp(v.speed, chaseSpeed, 2.8, dt);

            const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
            const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
            if (!this.pointInsideBuilding(nx, nz, 2.0) && !this.insideLake(nx, nz)) {
              v.x = nx;
              v.z = nz;
            } else {
              v.yaw += 1.4 * dt;
              v.speed *= 0.6;
            }
          } else {
            v.speed = THREE.MathUtils.damp(v.speed, 0, 5, dt);
            // Deploy armed PDRM officer beside cruiser (capped at MAX_NPCS!)
            if (!v.officerSpawned && this.npcs.length < MAX_NPCS) {
              v.officerSpawned = true;
              this.spawnNPC('officer', v.x - Math.cos(v.yaw) * 2.6, v.z + Math.sin(v.yaw) * 2.6);
            }
          }
        }
      } else if (v.occupiedBy === 'civilian') {
        // Taman Perumahan resident vehicles driving smoothly IN & OUT past the guardhouse!
        if (v.tamanBounds) {
          const tb = v.tamanBounds;
          v.braking = false;
          v.speed = THREE.MathUtils.damp(v.speed, 7.6, 2.5, dt);
          if (tb.axis === 'z') {
            v.z += v.aiDir * v.speed * dt;
            v.yaw = v.aiDir === 1 ? 0 : Math.PI;
            v.x = tb.roadZ + (v.aiDir === 1 ? -2.1 : 2.1);
            if (v.z > tb.maxX) v.aiDir = -1;
            if (v.z < tb.minX) v.aiDir = 1;
          } else {
            v.x += v.aiDir * v.speed * dt;
            v.yaw = v.aiDir === 1 ? Math.PI / 2 : -Math.PI / 2;
            v.z = tb.roadZ + (v.aiDir === 1 ? -2.1 : 2.1);
            if (v.x > tb.maxX) v.aiDir = -1;
            if (v.x < tb.minX) v.aiDir = 1;
          }
        } else {
          const isNyeActive = NyeCountdownEvent.isEventActiveHour(this.timeHour);
          const isJamMode = this.trafficMode === 'jam' || isNyeActive;
          const isLightMode = this.trafficMode === 'light' && !isNyeActive;
          const isNyeJamZone =
            isNyeActive &&
            !v.isHighway &&
            Math.hypot(v.x - KL_FOOTBALL_FIELD_POS.x, v.z - 0) < 110;
          const isJamZone =
            (!v.isHighway && Math.abs(v.x) < 220 && Math.abs(v.z) < 220) || isNyeJamZone;
          const baseCruise = v.isHighway
            ? isNyeActive
              ? 8.5
              : 13.5
            : isJamMode && isJamZone
              ? isNyeJamZone
                ? 1.4
                : 2.8
              : isLightMode
                ? 13.5
                : v.type === 'coupe'
                  ? 11.5
                  : v.type === 'bus'
                    ? 7.2
                    : 8.6;
          const maxCruise = baseCruise * this.trafficSettings.speedMultiplier;

          // Bumper-to-bumper traffic jam detection (skip off-screen cruising highway cars for silky FPS!)
          let blockedAhead = false;
          if (v.rig.group.visible && dPlayerPre < 130) {
            const fx = Math.sin(v.yaw);
            const fz = Math.cos(v.yaw);

            for (let j = 0; j < this.vehicles.length; j++) {
              const other = this.vehicles[j];
              if (other === v || !other.rig.group.visible) continue;
              const dx = other.x - v.x;
              if (dx > 24 || dx < -24) continue;
              const dz = other.z - v.z;
              if (dz > 24 || dz < -24) continue;
              if (Math.abs(other.y - v.y) > 3.2) continue;
              // Ignore opposite-direction moving traffic so oncoming lanes never jam or collide
              if (!other.isSideParked) {
                const dirDot = fx * Math.sin(other.yaw) + fz * Math.cos(other.yaw);
                if (dirDot < -0.35) continue;
              }
              const ahead = dx * fx + dz * fz;
              const lateral = Math.abs(-dx * fz + dz * fx);
              const minLat = other.isSideParked ? 1.35 : 2.55;
              const safeGap = (v.rig.length + other.rig.length) * 0.5 + 3.6;
              if (ahead > 0.5 && ahead < safeGap && lateral < minLat) {
                blockedAhead = true;
                break;
              }
            }
          }

          // Occasional impatient KL traffic jam honking when near player
          if (blockedAhead && isJamMode && this.hornCooldown <= 0 && !this.insideInterior && !this.insideStation && dPlayerPre < 34) {
            if (Math.random() < 0.008) {
              this.hornCooldown = 5.5;
              this.sound.playHorn();
            }
          }

          // Check if approaching a highway Plaza Tol booth (real T'nG card stop, RFID/SmartTAG auto-open, NO BALANCE jam!)
          let tollStop = false;
          let tollSlow = false;
          if (v.isHighway && v.highwayId) {
            const laneIdx: 0 | 1 | 2 | 3 =
              v.tollLane ?? (v.aiDir === -1 ? 0 : 3);
            const laneMode: 'tng' | 'rfid' | 'smarttag' =
              laneIdx === 1 ? 'rfid' : laneIdx === 2 ? 'smarttag' : 'tng';
            let matchedTol: PlazaTolDef | null = null;
            for (let tIdx = 0; tIdx < PLAZA_TOLS.length; tIdx++) {
              const tol = PLAZA_TOLS[tIdx];
              if (tol.highwayId !== v.highwayId || tol.axis !== v.aiAxis) continue;
              const along = v.aiAxis === 'x' ? v.x : v.z;
              const approachDist = (tol.pos - along) * v.aiDir;
              if (approachDist > -16 && approachDist < 76) {
                matchedTol = tol;
                if (v.tollActiveId !== tol.id) {
                  v.tollActiveId = tol.id;
                  v.tollPhase = 'approaching';
                  v.tollTimer = 0;
                  v.indicator = 'off';
                }

                // Trigger payment state right at the toll booth (offset stop distance for long coaches & semi trucks!)
                const stopOff = Math.max(0, (v.rig.length - 4.8) * 0.5);
                if (approachDist > 1.5 && approachDist < 58 + stopOff) {
                  if (laneMode === 'tng') {
                    tollSlow = true;
                    if (v.tollPhase === 'approaching' && approachDist <= 8.2 + stopOff) {
                      // Random ~42% insufficient balance causes an authentic Malaysian T'nG toll jam!
                      const noMoney = Math.random() < 0.42;
                      if (noMoney) {
                        v.tollPhase = 'stuck_no_money';
                        v.tollTimer = 10.5 + Math.random() * 4.5;
                        v.indicator = 'hazard';
                      } else {
                        v.tollPhase = 'paying';
                        v.tollTimer = 3.0 + Math.random() * 1.6;
                      }
                    }
                    if (v.tollPhase === 'paying') {
                      v.tollTimer = (v.tollTimer ?? 0) - dt;
                      tollStop = true;
                      if ((v.tollTimer ?? 0) <= 0) {
                        v.tollPhase = 'passed';
                      }
                    } else if (v.tollPhase === 'stuck_no_money') {
                      v.tollTimer = (v.tollTimer ?? 0) - dt;
                      tollStop = true;
                      if ((v.tollTimer ?? 0) <= 0) {
                        v.tollPhase = 'passed';
                        v.indicator = 'off';
                      } else if (this.hornCooldown <= 0 && !this.insideInterior && !this.insideStation && Math.hypot(v.x - this.playerX, v.z - this.playerZ) < 60) {
                        if (Math.random() < 0.012) {
                          this.hornCooldown = 4.2;
                          this.sound.playHorn();
                        }
                      }
                    } else if (v.tollPhase === 'approaching' && approachDist < 8.5 + stopOff) {
                      tollStop = true;
                    }
                  } else {
                    // RFID / SmartTAG fast lanes: auto-open on approach! Rare ~8% tag read error jam!
                    if (v.tollPhase === 'approaching' && approachDist <= 14.0) {
                      if (Math.random() < 0.08) {
                        v.tollPhase = 'stuck_no_money';
                        v.tollTimer = 7.5 + Math.random() * 3.5;
                        v.indicator = 'hazard';
                      } else {
                        v.tollPhase = 'passed';
                      }
                    }
                    if (v.tollPhase === 'stuck_no_money') {
                      v.tollTimer = (v.tollTimer ?? 0) - dt;
                      tollStop = true;
                      if ((v.tollTimer ?? 0) <= 0) {
                        v.tollPhase = 'passed';
                        v.indicator = 'off';
                      }
                    } else {
                      // Slow slightly for SmartTAG / RFID sensor sweep while gliding straight through!
                      tollSlow = approachDist < 28 && approachDist > 0;
                    }
                  }
                } else if (approachDist <= -6 && v.tollPhase === 'passed') {
                  v.indicator = 'off';
                }
                break;
              }
            }
            if (!matchedTol && v.tollActiveId) {
              v.tollActiveId = null;
              v.tollPhase = 'cruise';
              v.indicator = 'off';
            }
          }

          // Brief intersection wave stop in jam mode near Bukit Bintang
          const cycleStop = isJamMode && isJamZone && Math.sin(time * 0.4 + (v.x > 0 ? 0 : 1.5)) < -0.25;
          v.braking = blockedAhead || cycleStop || tollStop;
          const fastTollSpd = v.tollLane === 1 ? 12.5 : v.tollLane === 2 ? 10.5 : 5.2;
          const targetSpd = v.braking ? 0 : tollSlow ? Math.min(maxCruise, fastTollSpd) : maxCruise;
          v.speed = THREE.MathUtils.damp(v.speed, targetSpd, v.braking ? 5.5 : 2.1, dt);

          const laneL = v.isHighway ? (v.aiLaneOffset || 5.4) : 2.6;
          if (v.aiAxis === 'z') {
            v.z += v.aiDir * v.speed * dt;
            const minLim = v.hwMinLim ?? -594;
            const maxLim = v.hwMaxLim ?? 594;
            // Wrap seamlessly in the SAME direction & lane — NEVER U-turn onto the opposite carriageway!
            if (v.aiDir === 1 && v.z > maxLim) {
              v.z = minLim + 8;
              v.tollActiveId = null;
              v.tollPhase = 'cruise';
              v.indicator = 'off';
            } else if (v.aiDir === -1 && v.z < minLim) {
              v.z = maxLim - 8;
              v.tollActiveId = null;
              v.tollPhase = 'cruise';
              v.indicator = 'off';
            }
            // Keep ground traffic on X = 0 clear of KLCC Park & Lake Symphony Fountain while preserving direction
            if (!v.isHighway && Math.abs(v.x) < 9) {
              if (v.z > -128 && v.z < -50) {
                v.z = v.aiDir === -1 ? -130 : -48;
              }
            }
            v.yaw = v.aiDir === 1 ? 0 : Math.PI;
            // Strict Malaysia LHT lane keeping
            if (!v.isHighway) {
              let bestX = ROAD_COORDS_X[0];
              let bestD = Infinity;
              for (let k = 0; k < ROAD_COORDS_X.length; k++) {
                const d = Math.abs(ROAD_COORDS_X[k] - v.x);
                if (d < bestD) { bestD = d; bestX = ROAD_COORDS_X[k]; }
              }
              const targetX = bestX + v.aiDir * laneL;
              if (Math.abs(v.x - targetX) < 6.5) v.x = THREE.MathUtils.damp(v.x, targetX, 3.2, dt);
            }
          } else {
            v.x += v.aiDir * v.speed * dt;
            const minLim = v.hwMinLim ?? -594;
            const maxLim = v.hwMaxLim ?? 594;
            // Wrap seamlessly in the SAME direction & lane — NEVER U-turn onto the opposite carriageway!
            if (v.aiDir === 1 && v.x > maxLim) {
              v.x = minLim + 8;
              v.tollActiveId = null;
              v.tollPhase = 'cruise';
              v.indicator = 'off';
            } else if (v.aiDir === -1 && v.x < minLim) {
              v.x = maxLim - 8;
              v.tollActiveId = null;
              v.tollPhase = 'cruise';
              v.indicator = 'off';
            }
            v.yaw = v.aiDir === 1 ? Math.PI / 2 : -Math.PI / 2;
            // Strict Malaysia LHT lane keeping
            if (!v.isHighway) {
              let bestZ = ROAD_COORDS_Z[0];
              let bestD = Infinity;
              for (let k = 0; k < ROAD_COORDS_Z.length; k++) {
                const d = Math.abs(ROAD_COORDS_Z[k] - v.z);
                if (d < bestD) { bestD = d; bestZ = ROAD_COORDS_Z[k]; }
              }
              const targetZ = bestZ - v.aiDir * laneL;
              if (Math.abs(v.z - targetZ) < 6.5) v.z = THREE.MathUtils.damp(v.z, targetZ, 3.2, dt);
            }
          }

          // Keep continuous Plaza Tol feeder queues looping seamlessly back upstream so tolls stay busy 24/7!
          if (v.isHighway && v.isTollLoop && v.tollHomePos !== undefined && v.tollLane !== undefined) {
            const alongNow = v.aiAxis === 'x' ? v.x : v.z;
            const pastDist = (v.tollHomePos - alongNow) * v.aiDir;
            if (pastDist < -130) {
              const targetAlong = THREE.MathUtils.clamp(
                v.tollHomePos - v.aiDir * (120 + Math.random() * 28),
                (v.hwMinLim ?? -760) + 12,
                (v.hwMaxLim ?? 760) - 12,
              );
              const nextX = v.aiAxis === 'x' ? targetAlong : v.x;
              const nextZ = v.aiAxis === 'z' ? targetAlong : v.z;
              const distP = Math.hypot(nextX - this.playerX, nextZ - this.playerZ);
              const spaceClear = !this.vehicles.some((o) => {
                if (o === v || !o.isHighway) return false;
                const dAlong = v.aiAxis === 'x' ? Math.abs(o.x - nextX) : Math.abs(o.z - nextZ);
                const dAcross = v.aiAxis === 'x' ? Math.abs(o.z - nextZ) : Math.abs(o.x - nextX);
                const reqGap = Math.max(9.5, (v.rig.length + o.rig.length) * 0.5 + 3.0);
                return dAcross < 2.8 && dAlong < reqGap;
              });
              if (distP > 40 && spaceClear) {
                if (v.aiAxis === 'x') v.x = targetAlong;
                else v.z = targetAlong;
                v.tollActiveId = null;
                v.tollPhase = 'cruise';
                v.tollTimer = 0;
                v.indicator = 'off';
                v.speed = Math.min(v.speed, 11);
              }
            }
          }

          // Pool recycling: reposition far ground civilian cars onto nearby arterial road lanes (keep highway toll commuters on highways!)
          if (!v.isHighway && !v.isPropertyCar && !v.isRaceAi && !v.isSideParked && !this.birdsEye && !this.insideInterior && !this.insideStation) {
            const distSqP = (v.x - this.playerX) * (v.x - this.playerX) + (v.z - this.playerZ) * (v.z - this.playerZ);
            if (distSqP > 135 * 135) {
              const useZ = Math.random() > 0.5;
              const nextDir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
              if (useZ) {
                let bestX = ROAD_COORDS_X[0];
                let bestD = Infinity;
                for (let k = 0; k < ROAD_COORDS_X.length; k++) {
                  const d = Math.abs(ROAD_COORDS_X[k] - this.playerX);
                  if (d < bestD) { bestD = d; bestX = ROAD_COORDS_X[k]; }
                }
                v.aiAxis = 'z';
                v.aiDir = nextDir;
                v.x = bestX + nextDir * laneL;
                v.z = THREE.MathUtils.clamp(this.playerZ + (Math.random() > 0.5 ? 1 : -1) * (58 + Math.random() * 48), -560, 560);
                v.yaw = v.aiDir === 1 ? 0 : Math.PI;
              } else {
                let bestZ = ROAD_COORDS_Z[0];
                let bestD = Infinity;
                for (let k = 0; k < ROAD_COORDS_Z.length; k++) {
                  const d = Math.abs(ROAD_COORDS_Z[k] - this.playerZ);
                  if (d < bestD) { bestD = d; bestZ = ROAD_COORDS_Z[k]; }
                }
                v.aiAxis = 'x';
                v.aiDir = nextDir;
                v.z = bestZ - nextDir * laneL;
                v.x = THREE.MathUtils.clamp(this.playerX + (Math.random() > 0.5 ? 1 : -1) * (58 + Math.random() * 48), -560, 560);
                v.yaw = v.aiDir === 1 ? Math.PI / 2 : -Math.PI / 2;
              }
            }
          }
        }
      }

      // Damp pushed empty / side-parked cars quickly like handbraked vehicles
      if (v.occupiedBy === 'none' && Math.abs(v.speed) > 0.05) {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 5.5, dt);
        const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
        const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
        if (!this.pointInsideBuilding(nx, nz, 1.5)) {
          v.x = nx;
          v.z = nz;
        } else {
          v.speed = 0;
        }
      }

      v.crashCooldown = Math.max(0, v.crashCooldown - dt);

      // Continuous damage FX per 10-crash rule:
      //  1–4: no smoke/fire
      //  5–7: heavy black smoke from hood
      //  8–9: bright orange fire + thick black smoke plume
      if (v.crashCount >= 5) {
        v.smokeTimer -= dt;
        if (v.smokeTimer <= 0 && dPlayerPre < 135) {
          const isFireStage = v.crashCount >= 8;
          v.smokeTimer = isFireStage ? 0.09 : 0.16;
          const hoodX = v.x + Math.sin(v.yaw) * (v.rig.length * 0.36);
          const hoodZ = v.z + Math.cos(v.yaw) * (v.rig.length * 0.36);
          const spawnFire = isFireStage && Math.random() < 0.62;
          const puff = new THREE.Mesh(
            this.smokeGeo,
            spawnFire ? this.fireMat.clone() : this.blackSmokeMat.clone(),
          );
          puff.scale.setScalar(spawnFire ? 0.42 : isFireStage ? 0.5 : 0.44);
          puff.position.set(
            hoodX + (Math.random() - 0.5) * 0.55,
            v.y + (spawnFire ? 0.96 : 1.1),
            hoodZ + (Math.random() - 0.5) * 0.55,
          );
          this.scene.add(puff);
          this.debris.push({
            mesh: puff,
            vx: (Math.random() - 0.5) * (spawnFire ? 0.9 : 1.2),
            vy: (spawnFire ? 2.8 : 2.3) + Math.random() * 1.5,
            vz: (Math.random() - 0.5) * (spawnFire ? 0.9 : 1.2),
            rx: 0,
            ry: 0,
            life: 0,
            maxLife: spawnFire ? 0.58 : isFireStage ? 1.15 : 1.05,
            gravity: -1.1,
            fade: true,
            scaleGrow: spawnFire ? 1.2 : 2.1,
          });
        }
      }

      // Update visual rig transform only when visible (keeps offscreen highway/toll queues simulating at zero GPU cost!)
      if (!v.rig.group.visible) continue;
      const bumpY = v === this.activeVehicle ? this.vehicleBumpOffsetY : 0;
      const bumpPitch = v === this.activeVehicle ? this.vehicleBumpPitch + this.driveBodyPitch + this.driveRoadPitch : 0;
      const bodyRoll = v === this.activeVehicle ? this.driveBodyRoll : 0;
      v.rig.group.position.set(v.x, v.y + bumpY, v.z);
      v.rig.group.rotation.set(bumpPitch, v.yaw, bodyRoll, 'YXZ');

      // Derive visible front-wheel steering angle for turning AI & police cars
      if (v !== this.activeVehicle && v.occupiedBy !== 'none' && dt > 0.0001) {
        const yawDelta = Math.atan2(Math.sin(v.yaw - prevYaw), Math.cos(v.yaw - prevYaw));
        const targetAiSteer = Math.abs(yawDelta) < 0.8 ? THREE.MathUtils.clamp((yawDelta / dt) * 0.28, -0.4, 0.4) : 0;
        v.steerAngle = THREE.MathUtils.damp(v.steerAngle, targetAiSteer, 10, dt);
      }

      // Fast distance cull for detailed per-vehicle lights, steering & wheel spin (major FPS boost!)
      if (dPlayerPre < 72 || v === this.activeVehicle || v.occupiedBy === 'police') {
        const tlEm = v.braking ? 2.6 : 0.55;
        for (let k = 0; k < v.rig.taillights.length; k++) {
          (v.rig.taillights[k].material as THREE.MeshStandardMaterial).emissiveIntensity = tlEm;
        }
        const leftOn = (v.indicator === 'left' || v.indicator === 'hazard') && this.signalBlinkOn;
        const rightOn = (v.indicator === 'right' || v.indicator === 'hazard') && this.signalBlinkOn;
        v.rig.leftSigMat.emissiveIntensity = leftOn ? 3.2 : 0.04;
        v.rig.rightSigMat.emissiveIntensity = rightOn ? 3.2 : 0.04;
        if (v === this.activeVehicle) {
          v.rig.steeringWheel.rotation.z = -v.steerAngle * 2.6;
        }

        const wheelSpin = (v.speed * dt) / 0.36;
        for (let k = 0; k < v.rig.wheels.length; k++) {
          const w = v.rig.wheels[k];
          w.rotation.order = 'YXZ';
          w.rotation.x += wheelSpin;
          if (k < 2) w.rotation.y = v.steerAngle;
        }
      }
    }

    // Lightweight AI-vs-AI solid separation (throttled every 2nd frame within 48m for crisp 50-60 FPS!)
    this.aiSolidTick = !this.aiSolidTick;
    if (this.aiSolidTick && !this.insideInterior && !this.insideStation) {
      const activeList: VehicleEntity[] = [];
      for (let i = 0; i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        if (v.destroyed || v.isSideParked || !v.rig.group.visible || v === this.activeVehicle) continue;
        if (Math.abs(v.x - this.playerX) < 48 && Math.abs(v.z - this.playerZ) < 48) {
          activeList.push(v);
        }
      }
      for (let i = 0; i < activeList.length; i++) {
        const a = activeList[i];
        for (let j = i + 1; j < activeList.length; j++) {
          const b = activeList[j];
          const res = this.resolveSolidVehiclePair(a, b, true, true);
          if (res.hit) {
            a.speed *= 0.82;
            b.speed *= 0.82;
          }
        }
      }
    }

    // Update single InstancedMesh of forward headlight beams for pooled AI traffic cars (1 draw call!)
    if (this.trafficHeadlightInst) {
      let hlCount = 0;
      const showOutdoorLights = !this.insideInterior && !this.insideStation;
      if (showOutdoorLights) {
        for (let i = 0; i < this.vehicles.length && hlCount < MAX_TRAFFIC_CARS; i++) {
          const v = this.vehicles[i];
          if (v === this.activeVehicle || v.destroyed || !v.rig.group.visible || v.occupiedBy === 'none') continue;
          const fx = Math.sin(v.yaw);
          const fz = Math.cos(v.yaw);
          const frontDist = v.rig.length * 0.5 + 4.4;
          _dummy.position.set(v.x + fx * frontDist, v.y + 0.11, v.z + fz * frontDist);
          _dummy.rotation.set(0, v.yaw, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          this.trafficHeadlightInst.setMatrixAt(hlCount, _dummy.matrix);
          hlCount++;
        }
      }
      this.trafficHeadlightInst.count = hlCount;
      this.trafficHeadlightInst.instanceMatrix.needsUpdate = true;
    }

    // Attach & position the crisp dual headlight beams onto player's active vehicle!
    this.syncPlayerHeadlights();

    // Relay blink clock (~2.0 Hz toggle) for turn signals & hazards
    this.signalTimer += dt;
    if (this.signalTimer >= 0.42) {
      this.signalTimer = 0;
      this.signalBlinkOn = !this.signalBlinkOn;
      if (this.activeVehicle && this.activeVehicle.indicator !== 'off' && this.phase === 'playing' && !this.paused) {
        this.sound.playSignalTick(this.signalBlinkOn);
      }
    }

    // Animate all 4-lane Plaza Tol boom gates, reader lights, and flashing NO BALANCE banners
    this.updatePlazaTols(dt, time);

    this.playerTollChimeCooldown = Math.max(0, this.playerTollChimeCooldown - dt);
    this.hornCooldown = Math.max(0, this.hornCooldown - dt);
    const sirenInt = this.wantedStars > 0 && nearestSirenDist < 95 ? Math.max(0.12, 1 - nearestSirenDist / 95) : 0;
    const speedRatio = this.activeVehicle ? Math.abs(this.activeVehicle.speed) / 34 : 0;
    const activePlay = this.phase === 'playing' && !this.paused;
    this.sound.updateContinuous(
      dt,
      !!this.activeVehicle && activePlay,
      speedRatio,
      activePlay ? sirenInt : 0,
      this.radioPlaying,
      activePlay,
      this.driveGear,
      this.driveThrottleSmooth,
    );
  }

  private updatePlazaTols(dt: number, time: number): void {
    for (let i = 0; i < this.tollRigs.length; i++) {
      const { def, rig } = this.tollRigs[i];
      for (let l = 0; l < rig.lanes.length; l++) {
        const lane = rig.lanes[l];
        let state: 'closed' | 'open' | 'paying' | 'error' = lane.mode === 'tng' ? 'closed' : 'open';
        let playerHit = false;

        // Check nearby highway NPC vehicles occupying this exact lane
        for (let vi = 0; vi < this.vehicles.length; vi++) {
          const v = this.vehicles[vi];
          if (!v.isHighway || v.destroyed || !v.rig.group.visible) continue;
          if (Math.abs(v.y - def.height) > 2.6) continue;
          const along = def.axis === 'x' ? v.x : v.z;
          const perp = def.axis === 'x' ? def.coord - v.z : v.x - def.coord;
          if (Math.abs(perp - lane.localX) > 1.85) continue;
          const dist = Math.abs(along - def.pos);
          if (dist > 28) continue;

          if (v === this.activeVehicle) {
            state = 'open';
            if (dist < 14) playerHit = true;
            break;
          }

          if (v.tollPhase === 'stuck_no_money') {
            state = 'error';
            break;
          }
          if (v.tollPhase === 'paying') {
            state = 'paying';
          } else if (v.tollPhase === 'passed' && dist < 18) {
            state = 'open';
          } else if (lane.mode !== 'tng' && dist < 24) {
            state = 'open';
          }
        }

        if (playerHit && this.playerTollChimeCooldown <= 0 && !this.insideInterior && !this.insideStation) {
          this.playerTollChimeCooldown = 4.0;
          this.sound.playCountdownBeep(true, 0.32);
        }

        lane.modeState = state;
        lane.targetAngle = state === 'open' ? 1.24 : 0.0;
        lane.angle = THREE.MathUtils.damp(lane.angle, lane.targetAngle, state === 'open' ? 8.5 : 5.5, dt);
        const dirMul = lane.localX < 0 ? 1 : -1;
        lane.barrierPivot.rotation.z = dirMul * lane.angle;

        if (state === 'error') {
          const blink = Math.sin(time * 12 + l) > 0;
          lane.statusLightMat.color.setHex(blink ? 0xef4444 : 0x7f1d1d);
          lane.readerGlowMat.color.setHex(blink ? 0xef4444 : 0x991b1b);
          lane.alertBanner.visible = true;
          lane.alertBanner.scale.setScalar(blink ? 1.04 : 0.96);
        } else if (state === 'paying') {
          lane.statusLightMat.color.setHex(0xf59e0b);
          lane.readerGlowMat.color.setHex(0xfde047);
          lane.alertBanner.visible = false;
        } else if (state === 'open') {
          lane.statusLightMat.color.setHex(0x22c55e);
          lane.readerGlowMat.color.setHex(lane.mode === 'rfid' ? 0x4ade80 : lane.mode === 'smarttag' ? 0xfacc15 : 0x22c55e);
          lane.alertBanner.visible = false;
        } else {
          lane.statusLightMat.color.setHex(0xf59e0b);
          lane.readerGlowMat.color.setHex(0x38bdf8);
          lane.alertBanner.visible = false;
        }
      }
    }
  }

  private updateNPCs(dt: number): void {
    for (const n of this.npcs) {
      if (!n.alive) {
        n.deathTimer += dt;
        continue;
      }
      if (!n.rig.group.visible) continue;

      if (n.kind === 'officer') {
        if (this.insideInterior || this.insideStation || this.ridingTrain) continue;
        const dx = this.playerX - n.x;
        const dz = this.playerZ - n.z;
        const dist = Math.hypot(dx, dz);
        n.yaw = Math.atan2(dx, dz);

        if (dist < 48) {
          this.timeSinceSeenByPolice = 0;
        }

        if (this.wantedStars > 0 && this.phase === 'playing') {
          if (dist > 14) {
            const nx = n.x + Math.sin(n.yaw) * n.speed * dt;
            const nz = n.z + Math.cos(n.yaw) * n.speed * dt;
            if (!this.pointInsideBuilding(nx, nz, 0.8)) {
              n.x = nx;
              n.z = nz;
            }
            n.walkPhase += dt * 10;
          }
          n.fireCooldown -= dt;
          if (dist < 38 && n.fireCooldown <= 0) {
            n.fireCooldown = Math.max(0.55, 1.45 - this.wantedStars * 0.16);
            this.fireOfficerShot(n);
          }
        }
      } else {
        // Civilian walking / fleeing AI
        n.aiTimer -= dt;
        if (n.aiTimer <= 0) {
          n.aiTimer = 2 + Math.random() * 4;
          if (!n.panicked) {
            n.targetAngle += (Math.random() - 0.5) * 1.6;
          } else if (Math.hypot(n.x - this.playerX, n.z - this.playerZ) > 45) {
            n.panicked = false;
          }
        }
        const moveSpd = n.panicked ? 5.6 : n.speed;
        const nx = n.x + Math.sin(n.targetAngle) * moveSpd * dt;
        const nz = n.z + Math.cos(n.targetAngle) * moveSpd * dt;
        if (
          Math.abs(nx) < WORLD_HALF_SIZE - 20 &&
          Math.abs(nz) < WORLD_HALF_SIZE - 20 &&
          !this.pointInsideBuilding(nx, nz, 0.9) &&
          !this.insideLake(nx, nz)
        ) {
          n.x = nx;
          n.z = nz;
          n.yaw = n.targetAngle;
          n.walkPhase += dt * (n.panicked ? 13 : 6.5);
        } else {
          n.targetAngle += Math.PI * 0.7;
        }
      }

      const bob = Math.abs(Math.sin(n.walkPhase)) * 0.08;
      n.rig.group.position.set(n.x, n.y + bob, n.z);
      n.rig.group.rotation.y = n.yaw;

      // Pool recycling: teleport far NPCs cleanly around the player without allocating/destroying meshes!
      if (n.kind === 'npc' && !this.birdsEye && !this.insideInterior && !this.insideStation) {
        const dxp = n.x - this.playerX;
        const dzp = n.z - this.playerZ;
        if (dxp * dxp + dzp * dzp > 92 * 92) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 42 + Math.random() * 32;
          const rx = THREE.MathUtils.clamp(this.playerX + Math.cos(ang) * dist, -250, 250);
          const rz = THREE.MathUtils.clamp(this.playerZ + Math.sin(ang) * dist, -250, 250);
          if (!this.pointInsideBuilding(rx, rz, 0.9) && !this.insideLake(rx, rz)) {
            n.x = rx;
            n.z = rz;
            n.panicked = false;
          }
        }
      }
    }

    // Recycle downed NPCs back into the living pool after 10s (zero spawn/destroy GC!)
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (!n.alive && n.deathTimer > 10 && n.kind === 'npc') {
        const ang = Math.random() * Math.PI * 2;
        const rx = THREE.MathUtils.clamp(this.playerX + Math.cos(ang) * (48 + Math.random() * 24), -250, 250);
        const rz = THREE.MathUtils.clamp(this.playerZ + Math.sin(ang) * (48 + Math.random() * 24), -250, 250);
        if (!this.pointInsideBuilding(rx, rz, 0.9) && !this.insideLake(rx, rz)) {
          n.alive = true;
          n.deathTimer = 0;
          n.hp = 50;
          n.panicked = false;
          n.x = rx;
          n.z = rz;
          n.rig.group.rotation.set(0, n.yaw, 0);
          n.rig.group.visible = true;
        }
      }
    }
  }

  private fireOfficerShot(officer: CharacterEntity): void {
    this.sound.playGunshot('pistol', 0.42);
    _vecD.set(officer.x, 1.38, officer.z);
    _vecE.set(
      this.playerX + (Math.random() - 0.5) * 2.2,
      1.15 + (Math.random() - 0.5) * 0.6,
      this.playerZ + (Math.random() - 0.5) * 2.2,
    );
    const geo = new THREE.BufferGeometry().setFromPoints([_vecD, _vecE]);
    const mat = new THREE.LineBasicMaterial({ color: 0xff7043, transparent: true, opacity: 0.75 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0, maxLife: 0.08 });

    // Hit probability scales gently with wanted stars
    if (Math.random() < 0.28 + this.wantedStars * 0.06) {
      const dmg = this.activeVehicle ? 4 : 7 + this.wantedStars * 1.5;
      this.damagePlayer(dmg, 'Busted by PDRM Tactical Unit');
    }
  }

  private updateProjectilesAndDebris(dt: number): void {
    // RPG Rockets
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      // Smoke trail puff
      if (p.isRocket && Math.random() < 0.75) {
        const s = new THREE.Mesh(this.smokeGeo, this.smokeMat.clone());
        s.scale.setScalar(0.35);
        s.position.set(p.x, p.y, p.z);
        this.scene.add(s);
        this.debris.push({
          mesh: s,
          vx: 0,
          vy: 0.8,
          vz: 0,
          rx: 1,
          ry: 1,
          life: 0,
          maxLife: 0.45,
          gravity: 0,
          fade: true,
          scaleGrow: 1.8,
        });
      }

      let explode = p.life <= 0 || p.y <= 0.25;
      if (!explode) {
        for (const b of this.buildings) {
          if (b.state === 'destroyed') continue;
          if (
            Math.abs(p.x - b.def.x) < b.def.w * 0.5 + 0.6 &&
            Math.abs(p.z - b.def.z) < b.def.d * 0.5 + 0.6 &&
            p.y < b.def.h
          ) {
            explode = true;
            break;
          }
        }
      }
      if (!explode) {
        for (const v of this.vehicles) {
          if (v === this.activeVehicle || v.destroyed) continue;
          if (Math.hypot(p.x - v.x, p.z - v.z) < 2.6 && p.y < 2.1) {
            explode = true;
            break;
          }
        }
      }

      if (explode) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        this.spawnExplosion(p.x, Math.max(0.6, p.y), p.z, 13, true, p.fromPlayer);
      }
    }

    // Bullet Tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life += dt;
      if (t.life >= t.maxLife) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        (t.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }

    // Debris & Smoke particles (capped at 140 & disposes fading cloned materials)
    while (this.debris.length > 140) {
      const oldest = this.debris.shift()!;
      this.scene.remove(oldest.mesh);
      if (oldest.fade && oldest.mesh.material instanceof THREE.Material) {
        oldest.mesh.material.dispose();
      }
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.scene.remove(d.mesh);
        if (d.fade && d.mesh.material instanceof THREE.Material) {
          d.mesh.material.dispose();
        }
        this.debris.splice(i, 1);
        continue;
      }
      d.vy -= d.gravity * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;

      if (d.mesh.position.y < 0.2 && d.gravity > 5) {
        d.mesh.position.y = 0.2;
        d.vy = -d.vy * 0.3;
        d.vx *= 0.6;
        d.vz *= 0.6;
      }
      if (d.scaleGrow > 0) {
        d.mesh.scale.addScalar(d.scaleGrow * dt);
      }
      if (d.fade) {
        const m = d.mesh.material as THREE.Material & { opacity?: number };
        if ('opacity' in m && m.transparent) {
          m.opacity = Math.max(0, 1 - d.life / d.maxLife);
        }
      }
    }

    // Building collapse animations (iterate active list only instead of all 550+ buildings!)
    for (let ci = this.collapsingBuildings.length - 1; ci >= 0; ci--) {
      const b = this.collapsingBuildings[ci];
      b.collapseProgress = Math.min(1, b.collapseProgress + dt * 0.72);
      const ease = b.collapseProgress * b.collapseProgress;
      b.intactGroup.position.y = -ease * (b.def.h * 0.96);
      b.intactGroup.rotation.z = ease * b.tiltDirX * 0.22;
      b.intactGroup.rotation.x = ease * b.tiltDirZ * 0.2;
      if (b.collapseProgress >= 1) {
        b.intactGroup.visible = false;
        this.collapsingBuildings.splice(ci, 1);
      }
    }
  }

  private updateWorldProps(dt: number): void {
    const t = this.clock.elapsedTime;
    // Animate KL-only fountains, portal beacons & mall crowds ONLY while inside KL zone!
    if (this.klZoneVisible) {
      this.fountains.forEach((f) => {
        const s = 0.75 + Math.sin(t * 2.8 + f.phase) * 0.3;
        f.mesh.scale.y = s;
        f.mesh.position.y = f.baseH * s * 0.5 + 0.3;
      });
      this.portalBeacons.forEach((b, idx) => {
        const s = 0.92 + Math.sin(t * 2.6 + idx) * 0.12;
        b.ring.scale.set(s, s, 1);
        b.ring.position.y = 0.25 + Math.sin(t * 2.2 + idx) * 0.12;
      });
      if (this.mallEvents && !this.insideInterior && !this.insideStation) {
        this.mallEvents.update(t, this.playerX, this.playerZ);
      }
    }

    // Smoothly animate solid gates (sliding, twin swing, boom arm) on ALL 4 property plots!
    for (let i = 0; i < this.propertyPlotGroups.length; i++) {
      const grp = this.propertyPlotGroups[i];
      const plot = this.propertyPlots[i];
      if (!grp || !plot) continue;
      const anim = grp.userData.gateAnim as
        | { kind: 'slide'; node: THREE.Group; closedX: number; openX: number }
        | { kind: 'swing'; leaves: Array<{ node: THREE.Group; sign: number }> }
        | { kind: 'boom'; node: THREE.Group }
        | undefined;
      if (!anim) continue;
      if (anim.kind === 'slide') {
        const targetX = plot.gateOpen ? anim.openX : anim.closedX;
        anim.node.position.x = THREE.MathUtils.damp(anim.node.position.x, targetX, 5.5, dt);
      } else if (anim.kind === 'swing') {
        for (const leaf of anim.leaves) {
          const targetRot = plot.gateOpen ? leaf.sign * 1.18 : 0;
          leaf.node.rotation.y = THREE.MathUtils.damp(leaf.node.rotation.y, targetRot, 5.5, dt);
        }
      } else if (anim.kind === 'boom') {
        const targetRot = plot.gateOpen ? 1.32 : 0;
        anim.node.rotation.z = THREE.MathUtils.damp(anim.node.rotation.z, targetRot, 6.5, dt);
      }
    }

    // Animate KL-only landmarks, beacons, fountains & fireworks ONLY while in KL zone!
    const inEnclosedSpace = !!this.insideInterior || !!this.insideStation || !!this.ridingTrain?.underground;
    const allowFireworkAudio = this.phase === 'playing' && !this.sound.isMuted() && !inEnclosedSpace && this.klZoneVisible;
    const nightFactor = this.timeOfDay === 'night' ? 1 : this.timeOfDay === 'sunset' ? 0.45 : 0;
    const gfxQ = this.graphicsSettings.quality;
    if (this.klZoneVisible) {
      this.fireworksActive = this.fireworks.update(
        dt,
        this.fireworksEnabled,
        this.timeHour,
        inEnclosedSpace,
        this.camera.position,
        this.sound,
        allowFireworkAudio,
        gfxQ !== 'low',
      );
      this.klLandmarks?.update(t, nightFactor);
    } else {
      this.fireworksActive = false;
    }
    this.chineseKampung?.update(
      t,
      dt,
      nightFactor,
      this.playerX - CHINESE_KAMPUNG_POS.x,
      this.playerZ - CHINESE_KAMPUNG_POS.z,
      this.camera.position.x - CHINESE_KAMPUNG_POS.x,
      this.camera.position.z - CHINESE_KAMPUNG_POS.z,
      this.insideInterior || this.insideStation
        ? undefined
        : {
            onDoubleHorn: (d) => this.sound.playDoubleHorn(Math.max(0.22, 0.85 - d / 75)),
            onFirecrackerPop: (d) => this.sound.playFirecrackerPop(Math.max(0.18, 0.72 - d / 55)),
          },
      gfxQ,
    );
    this.pahangHighway?.update(
      t,
      dt,
      nightFactor,
      this.camera.position.x,
      this.camera.position.z,
      this.timeHour,
      this.trafficSettings.highwayOverride,
      this.trafficSettings.density,
      this.insideInterior || this.insideStation
        ? undefined
        : {
            onTrafficHorn: (d) => this.sound.playDoubleHorn(Math.max(0.18, 0.72 - d / 75)),
          },
      gfxQ,
    );
    if (this.pahangHighway) {
      const hwMin = gfxQ === 'low' ? 500 : 420;
      const hwMax = gfxQ === 'low' ? 3880 : 3980;
      this.pahangHighway.staticGroup.visible = !inEnclosedSpace && this.camera.position.x >= hwMin && this.camera.position.x <= hwMax;
    }
    const raubMinX = gfxQ === 'low' ? 3600 : gfxQ === 'medium' ? 3420 : 3320;
    this.raubTown?.update(t, dt, nightFactor, this.camera.position.x, this.camera.position.z, raubMinX);
    // Zone-based visibility toggle for distant Raub village static group when player is far back in KL
    if (this.chineseKampung) {
      const ckMinX = gfxQ === 'low' ? 3750 : gfxQ === 'medium' ? 3550 : 3400;
      this.chineseKampung.group.visible = !inEnclosedSpace && this.camera.position.x > ckMinX;
    }
    // Keep single directional shadow camera tightly anchored near the active player when enabled
    if (this.sunLight.castShadow) {
      this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
      this.sunLight.position.set(this.playerX + 70, 95, this.playerZ - 48);
    }
    // Cool misty mountain fog when cruising past Genting Highlands & Bukit Tinggi on Karak E8
    if (!this.insideInterior && !this.insideStation && !this.birdsEye) {
      const inGentingMist =
        this.playerX >= GENTING_MIST_X_RANGE.min &&
        this.playerX <= GENTING_MIST_X_RANGE.max &&
        Math.abs(this.playerZ) < 180;
      const tgtNear = inGentingMist ? 34 : this.baseFogNear;
      const tgtFar = inGentingMist ? Math.min(185, this.baseFogFar) : this.baseFogFar;
      this.fog.near = THREE.MathUtils.damp(this.fog.near, tgtNear, 1.8, dt);
      this.fog.far = THREE.MathUtils.damp(this.fog.far, tgtFar, 1.8, dt);
    }
    if (this.nyeEvent && this.klZoneVisible) {
      const nyeRes = this.nyeEvent.update(
        dt,
        this.timeHour,
        nightFactor,
        this.playerX,
        this.playerZ,
        this.camera.position,
        this.sound,
        allowFireworkAudio,
      );
      this.nyeHudState = nyeRes.hud;
      // Outdoor CNY Bazaar Food & Souvenir stall shopping proximity check!
      if (!this.insideInterior && !this.activeVehicle && !this.insideStation) {
        const hitStall = nyeRes.hud.active
          ? this.nyeEvent.findNearbyStall(this.playerX, this.playerZ)
          : null;
        if (hitStall && hitStall.id !== this.activeOutdoorStallId) {
          this.activeOutdoorStallId = hitStall.id;
          this.activeShop = hitStall.shop;
        } else if (!hitStall && this.activeOutdoorStallId) {
          this.activeOutdoorStallId = null;
          this.activeShop = null;
          this.shopMenuOpen = false;
        }
      } else if (this.activeOutdoorStallId) {
        this.activeOutdoorStallId = null;
        if (!this.insideInterior) {
          this.activeShop = null;
          this.shopMenuOpen = false;
        }
      }
    }

    // Animate active interior: dealership turntable OR mall escalators/crowds/lion dance!
    if (this.insideInterior) {
      if (this.showroomState) {
        const turntable = this.showroomTurntables[this.showroomState.dealershipId];
        if (turntable && this.showroomOrbitAuto) {
          turntable.rotation.y += dt * 0.34;
        }
      }
      const activeRoom = this.interiors[this.insideInterior];
      if (activeRoom) {
        if (activeRoom.escalatorSteps) {
          for (let i = 0; i < activeRoom.escalatorSteps.length; i++) {
            const st = activeRoom.escalatorSteps[i];
            st.phase = (st.phase + st.dir * 0.19 * dt + 1) % 1;
            st.mesh.position.z = st.startZ + (st.endZ - st.startZ) * st.phase;
            st.mesh.position.y = st.startY + (st.endY - st.startY) * st.phase;
          }
        }
        if (activeRoom.shopGems) {
          const { mesh, items } = activeRoom.shopGems;
          for (let gi = 0; gi < items.length; gi++) {
            const g = items[gi];
            _dummy.position.set(g.x, g.y + Math.sin(t * 2.8 + g.phase) * 0.16, g.z);
            _dummy.rotation.set(0, t * 1.9 + g.phase, 0);
            _dummy.scale.setScalar(1);
            _dummy.updateMatrix();
            mesh.setMatrixAt(gi, _dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        }
        if (activeRoom.lionDancers) {
          for (let li = 0; li < activeRoom.lionDancers.length; li++) {
            const lion = activeRoom.lionDancers[li];
            const rig = lion.userData.lionRig as LionDanceRig | undefined;
            if (rig) {
              const p = t * rig.speed + rig.phase;
              // Grounded looping figure-8 dance path across the stage / temple courtyard
              const px = rig.baseX + Math.sin(p) * rig.patrolRx;
              const pz = rig.baseZ + Math.sin(p * 2) * rig.patrolRz * 0.65;
              const vx = Math.cos(p) * rig.patrolRx * rig.speed;
              const vz = Math.cos(p * 2) * rig.patrolRz * 1.3 * rig.speed;

              // Prancing bounce + occasional dramatic high leap!
              const stepPhase = t * 7.2 + li * 1.7;
              const leapEnvelope = Math.max(0, Math.sin(t * 1.35 + li * 2.1) - 0.7) / 0.3;
              const hop = Math.abs(Math.sin(stepPhase)) * 0.32 + Math.sin(leapEnvelope * Math.PI) * 0.52;

              lion.position.set(px, rig.baseY + hop, pz);
              lion.rotation.y = Math.atan2(vx, vz);

              // Dynamic rearing/bowing body pitch & playful sway roll
              rig.bodyGroup.rotation.x = -leapEnvelope * 0.42 + Math.sin(stepPhase * 0.5) * 0.12;
              rig.bodyGroup.rotation.z = Math.sin(stepPhase * 0.5) * 0.11;

              // Lively head bob, peering yaw, & side tilt
              rig.headGroup.rotation.y = Math.sin(t * 3.4 + li * 1.3) * 0.48;
              rig.headGroup.rotation.x = Math.sin(stepPhase) * 0.22 - leapEnvelope * 0.2;
              rig.headGroup.rotation.z = Math.cos(t * 2.8 + li) * 0.18;

              // Rhythmic snapping lower jaw & blinking eyes
              const chomp = (Math.sin(t * 9.5 + li * 1.6) * 0.5 + 0.5);
              rig.jawGroup.rotation.x = 0.06 + chomp * 0.46;
              const blinkCycle = (t * 0.9 + li * 0.4) % 1;
              const eyeClose = blinkCycle > 0.92 ? 1.0 : 0.12;
              for (let ei = 0; ei < rig.eyelids.length; ei++) {
                rig.eyelids[ei].scale.y = eyeClose;
              }

              // Brisk wagging tail
              rig.tailGroup.rotation.y = Math.sin(t * 10.5 + li * 1.1) * 0.65;
              rig.tailGroup.rotation.x = Math.sin(stepPhase) * 0.22;

              // Alternating stepping/kicking performer legs
              const swing = Math.sin(stepPhase) * 0.62;
              if (rig.legs.length === 4) {
                rig.legs[0].rotation.x = swing;
                rig.legs[1].rotation.x = -swing;
                rig.legs[2].rotation.x = -swing * 0.85;
                rig.legs[3].rotation.x = swing * 0.85;
              }
            } else {
              const baseY = typeof lion.userData.baseY === 'number' ? lion.userData.baseY : 1.12;
              const bob = Math.abs(Math.sin(t * 5.2 + li * 1.4)) * 0.42;
              lion.position.y = baseY + bob;
              lion.rotation.y = (li === 0 ? 0.25 : -0.25) + Math.sin(t * 2.3 + li) * 0.35;
            }
          }
        }
        if (activeRoom.animatedProps) {
          for (let i = 0; i < activeRoom.animatedProps.length; i++) {
            const ap = activeRoom.animatedProps[i];
            if (ap.kind === 'drummerArm') {
              ap.obj.rotation.x = -0.35 + Math.abs(Math.sin(t * 7.2 + ap.phase)) * 0.68;
            } else if (ap.kind === 'fountain') {
              const baseH = ap.baseH ?? 5.5;
              const baseY = ap.baseY ?? 0.9;
              const s = 0.65 + Math.sin(t * 3.1 + ap.phase) * 0.35;
              ap.obj.scale.y = s;
              ap.obj.position.y = baseY + baseH * s * 0.5;
            } else if (ap.kind === 'coaster') {
              const ang = t * 1.45 + ap.phase;
              const r = 9.8;
              ap.obj.position.x = Math.cos(ang) * r;
              ap.obj.position.y = (ap.baseY ?? 22.0) + Math.sin(ang) * r;
              ap.obj.rotation.z = ang;
            } else if (ap.kind === 'holoCube') {
              ap.obj.rotation.y = t * 0.9;
              ap.obj.rotation.x = t * 0.55;
              ap.obj.position.y = (ap.baseY ?? 17) + Math.sin(t * 1.8) * 1.1;
            }
          }
        }
        if (activeRoom.walkCrowds) {
          const wc = activeRoom.walkCrowds;
          for (let i = 0; i < wc.agents.length; i++) {
            const a = wc.agents[i];
            a.z += a.dir * a.speed * dt;
            if (a.z > a.maxZ) {
              a.z = a.maxZ;
              a.dir = -1;
            } else if (a.z < a.minZ) {
              a.z = a.minZ;
              a.dir = 1;
            }
            const hop = Math.abs(Math.sin(t * 6.0 + a.phase)) * 0.08;
            _dummy.position.set(a.x, a.y + 0.59 * a.scale + hop, a.z);
            _dummy.rotation.set(0, a.dir === 1 ? 0 : Math.PI, 0);
            _dummy.scale.setScalar(a.scale);
            _dummy.updateMatrix();
            wc.bodies.setMatrixAt(i, _dummy.matrix);
            _dummy.position.set(a.x, a.y + 1.35 * a.scale + hop, a.z);
            _dummy.updateMatrix();
            wc.heads.setMatrixAt(i, _dummy.matrix);
            _dummy.position.set(a.x + (a.dir === 1 ? 0.32 : -0.32), a.y + 0.44 * a.scale + hop, a.z);
            _dummy.scale.setScalar(1);
            _dummy.updateMatrix();
            wc.bags.setMatrixAt(i, _dummy.matrix);
          }
          wc.bodies.instanceMatrix.needsUpdate = true;
          wc.heads.instanceMatrix.needsUpdate = true;
          wc.bags.instanceMatrix.needsUpdate = true;
        }
      }
    }

    // Animate visible cars smoothly driving down into / back up out of Underground Parking B1 ramps!
    const showParkCars = this.trafficSettings.undergroundParkingTraffic && !this.insideInterior && !this.insideStation;
    for (let i = 0; i < this.parkingRampCars.length; i++) {
      const pc = this.parkingRampCars[i];
      if (!showParkCars) {
        pc.rig.group.visible = false;
        continue;
      }
      const r = pc.ramp;
      const rdx = r.entryX - this.playerX;
      const rdz = r.entryZ - this.playerZ;
      if (rdx * rdx + rdz * rdz > 120 * 120) {
        pc.rig.group.visible = false;
        continue;
      }
      pc.phase = (pc.phase + pc.speed * dt) % 1;
      // u = 0 at street curb -> u = 1 deep inside underground tunnel mouth
      const u = pc.entering ? pc.phase : 1 - pc.phase;
      // Brief pause while deep underground so cars appear spaced realistically
      if (u > 0.86) {
        pc.rig.group.visible = false;
        continue;
      }
      const laneOff = (pc.entering ? -1 : 1) * (r.width * 0.24);
      const perpX = -r.dirZ;
      const perpZ = r.dirX;
      // Start 5m before curb on street level (flat), then smoothly pitch down the ramp!
      const leadDist = 5.0;
      const totalTravel = leadDist + r.length;
      const dist = u * totalTravel;
      const rampDist = Math.max(0, dist - leadDist);
      const rampFrac = rampDist / r.length;
      const wx = r.entryX + r.dirX * (dist - leadDist) + perpX * laneOff;
      const wz = r.entryZ + r.dirZ * (dist - leadDist) + perpZ * laneOff;
      const wy = -rampFrac * 3.4;

      const headingX = pc.entering ? r.dirX : -r.dirX;
      const headingZ = pc.entering ? r.dirZ : -r.dirZ;
      const pitch = dist > leadDist ? Math.atan2(3.4, r.length) * (pc.entering ? 1 : -1) : 0;

      pc.rig.group.visible = true;
      pc.rig.group.position.set(wx, wy, wz);
      pc.rig.group.rotation.set(pitch, Math.atan2(headingX, headingZ), 0, 'YXZ');
      const rampSpin = (pc.speed * totalTravel * dt) / 0.36;
      for (let wi = 0; wi < pc.rig.wheels.length; wi++) {
        pc.rig.wheels[wi].rotation.x += rampSpin;
      }
    }

    // Update all articulated Monorail KL (2-Car) & LRT KL (6-Car) trains on their respective closed loops!
    this.transitTrains.forEach((tr) => {
      const loopLen = getTransitLoopLength(tr.line.id);
      const carStepU = 7.9 / loopLen;
      // Offset lead car ahead of station center by half the train length so ALL carriages stop inside the platform!
      const halfTrainU = ((tr.cars.length - 1) * 7.9 * 0.5) / loopLen;

      if (tr.dwellTimer > 0) {
        tr.dwellTimer -= dt;
        // Announce next station right as doors close & train prepares to depart
        if (tr.dwellTimer <= 0 && this.ridingTrain === tr) {
          const nextIdx = (tr.currentStationIdx + 1) % tr.line.stations.length;
          const nextSt = tr.line.stations[nextIdx];
          this.triggerTransitAnnouncement(tr, nextSt.name, 'depart');
        }
      } else {
        tr.u = (tr.u + (tr.speed / loopLen) * dt) % 1;
        const centerU = (tr.u - halfTrainU + 1) % 1;

        // Smooth realistic platform dwell stop when the TRAIN'S CENTER aligns with the station platform
        for (let i = 0; i < tr.line.stations.length; i++) {
          const st = tr.line.stations[i];
          const raw = Math.abs(centerU - st.loopU);
          const wrapDelta = Math.min(raw, 1 - raw) * loopLen;
          if (st.id !== tr.lastStoppedStationId && wrapDelta < 1.8) {
            tr.u = (st.loopU + halfTrainU) % 1;
            tr.currentStationIdx = i;
            tr.lastStoppedStationId = st.id;
            tr.dwellTimer = 6.8;
            if (this.ridingTrain === tr) {
              this.triggerTransitAnnouncement(tr, st.name, 'arrive');
            }
            break;
          }
        }
      }

      const lead = getTransitLoopPoint(tr.line.id, tr.u);
      tr.x = lead.x;
      tr.y = lead.y;
      tr.z = lead.z;
      tr.tangentX = lead.tangentX;
      tr.tangentZ = lead.tangentZ;
      tr.yaw = lead.yaw;
      tr.underground = false;

      const isRidingThis = this.ridingTrain === tr;
      const alwaysShow = isRidingThis || this.birdsEye;
      const hideIndoors = !!this.insideInterior || !!this.insideStation;

      // Each car tracks its own exact point on the closed curve + distance cull far carriages for 60 FPS!
      for (let ci = 0; ci < tr.cars.length; ci++) {
        const cs = getTransitLoopPoint(tr.line.id, tr.u - ci * carStepU);
        const car = tr.cars[ci];
        const near =
          alwaysShow ||
          (!hideIndoors &&
            Math.abs(cs.x - this.playerX) < 195 &&
            Math.abs(cs.z - this.playerZ) < 195);
        car.visible = near;
        if (near) {
          car.position.set(cs.x, cs.y, cs.z);
          car.rotation.y = cs.yaw;
        }
      }

      if (isRidingThis) {
        this.playerX = tr.x;
        this.playerY = tr.y + 1.5;
        this.playerZ = tr.z;
      }
    });

    // Wanted star cooldown / evasion logic
    if (this.phase === 'playing') {
      if (this.crimeBannerTimer > 0) {
        this.crimeBannerTimer -= dt;
        if (this.crimeBannerTimer <= 0) this.crimeBanner = null;
      }

      if (this.wantedStars > 0) {
        this.timeSinceCrime += dt;
        this.timeSinceSeenByPolice += dt;
        if (this.timeSinceCrime > 12 && this.timeSinceSeenByPolice > 10) {
          // Gradually cool down stars
          this.wantedHeatTotal = Math.max(0, this.wantedHeatTotal - dt * 16);
          this.wantedStars = Math.ceil(this.wantedHeatTotal / 100);
          if (this.wantedStars === 0) {
            this.crimeBanner = 'Wanted Level Cleared';
            this.crimeBannerTimer = 2.5;
          }
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'title') {
      // Sweeping heroic Kuala Lumpur skyline orbit facing Petronas Twin Towers
      this.titleAngle += dt * 0.14;
      const cx = Math.sin(this.titleAngle) * 78;
      const cz = -34 + Math.cos(this.titleAngle) * 44;
      this.camera.position.set(cx, 44 + Math.sin(this.titleAngle * 1.4) * 8, cz);
      this.camera.lookAt(0, 48, -158);
      return;
    }

    // Hero 3-car rotating showcase camera on the KL CNY Circuit straight!
    if (this.raceStatus === 'menu' && this.raceShowcase && this.raceShowcase.group.visible) {
      const stage = this.raceShowcase.group;
      const sy = stage.rotation.y;
      const radius = 15.6;
      const pitch = THREE.MathUtils.clamp(this.raceShowcaseOrbitPitch, 0.12, 0.58);
      const localYaw = this.raceShowcaseOrbitYaw;
      const camYaw = sy + localYaw;
      const cx = stage.position.x + Math.sin(camYaw) * radius * Math.cos(pitch);
      const cy = stage.position.y + 1.45 + Math.sin(pitch) * radius * 0.72;
      const cz = stage.position.z + Math.cos(camYaw) * radius * Math.cos(pitch);
      _vecA.set(cx, cy, cz);
      // Slight gentle pan toward the selected car while keeping all 3 rotating prototypes in view
      const selSlot = this.raceShowcase.slots.find((s) => s.id === this.raceSelectedCar);
      const focusShift = selSlot ? selSlot.baseX * 0.22 : 0;
      _vecB.set(
        stage.position.x + Math.cos(sy) * focusShift,
        stage.position.y + 0.95,
        stage.position.z - Math.sin(sy) * focusShift,
      );
      this.currentCamPos.lerp(_vecA, Math.min(1, dt * 6));
      this.currentLookAt.lerp(_vecB, Math.min(1, dt * 7));
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
      if (Math.abs(this.camera.fov - 52) > 0.2) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 52, 6, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // Dramatic orbiting Dealership Showroom Camera framing car cleanly left of the configurator panel!
    if (this.showroomState && this.insideInterior) {
      const room = this.interiors[this.insideInterior];
      if (!room) return;
      const radius = 7.4;
      const pitch = THREE.MathUtils.clamp(this.showroomOrbitPitch, 0.08, 0.65);
      const cx = room.centerX + Math.sin(this.showroomOrbitYaw) * radius * Math.cos(pitch);
      const cy = room.floorY + 1.55 + Math.sin(pitch) * radius * 0.72;
      const cz = room.centerZ + Math.cos(this.showroomOrbitYaw) * radius * Math.cos(pitch);
      _vecA.set(cx, cy, cz);
      // Offset lookAt slightly to the right so the hero car frames neatly in the open left 2/3 of viewport!
      const rightX = Math.cos(this.showroomOrbitYaw) * 1.45;
      const rightZ = -Math.sin(this.showroomOrbitYaw) * 1.45;
      _vecB.set(room.centerX + rightX, room.floorY + 1.05, room.centerZ + rightZ);
      this.currentCamPos.lerp(_vecA, Math.min(1, dt * 8));
      this.currentLookAt.lerp(_vecB, Math.min(1, dt * 9));
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
      // Aim key directional light directly onto the rotating showroom car so paint, rims & plates pop
      this.sunLight.target.position.set(room.centerX, room.floorY + 1.0, room.centerZ);
      this.sunLight.position.set(room.centerX + 8, room.floorY + 11, room.centerZ + 12);
      if (Math.abs(this.camera.fov - 46) > 0.2) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 46, 6, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // Rideable Monorail KL multi-view camera (Exterior / Interior / Driver Cab / Overhead Chase)
    if (this.ridingTrain) {
      const tr = this.ridingTrain;
      const outX = tr.tangentZ;
      const outZ = -tr.tangentX;
      let targetFov = 58;

      if (this.transitCamMode === 'interior') {
        // Inside the hollow lead carriage aisle looking forward + user-draggable window look!
        _vecA.set(
          tr.x - tr.tangentX * 1.45 + outX * 0.08,
          tr.y + 2.02,
          tr.z - tr.tangentZ * 1.45 + outZ * 0.08,
        );
        const lookYaw = tr.yaw + this.transitLookYaw;
        const cp = Math.cos(this.transitLookPitch);
        const sp = Math.sin(this.transitLookPitch);
        _vecB.set(
          _vecA.x + Math.sin(lookYaw) * cp * 16,
          _vecA.y + sp * 12,
          _vecA.z + Math.cos(lookYaw) * cp * 16,
        );
        targetFov = 74;
        this.currentCamPos.copy(_vecA);
        this.currentLookAt.copy(_vecB);
      } else if (this.transitCamMode === 'driver') {
        // Front Driver Cab windshield POV looking directly down the elevated straddle beam!
        _vecA.set(
          tr.x + tr.tangentX * 2.95,
          tr.y + 2.1,
          tr.z + tr.tangentZ * 2.95,
        );
        const lookYaw = tr.yaw + this.transitLookYaw;
        const cp = Math.cos(this.transitLookPitch);
        const sp = Math.sin(this.transitLookPitch);
        _vecB.set(
          _vecA.x + Math.sin(lookYaw) * cp * 32,
          _vecA.y + sp * 18 - 0.55,
          _vecA.z + Math.cos(lookYaw) * cp * 32,
        );
        targetFov = 68;
        this.currentCamPos.copy(_vecA);
        this.currentLookAt.copy(_vecB);
      } else if (this.transitCamMode === 'overhead') {
        // High sweeping aerial chase framing the full 2-car Monorail or 6-car LRT train over Greater KL
        const isLong = tr.cars.length >= 4;
        const backDist = isLong ? 44 : 26;
        const backCenter = isLong ? 16 : 2.5;
        const orbit = tr.yaw + Math.PI + this.transitLookYaw;
        _vecA.set(
          tr.x + Math.sin(orbit) * backDist,
          tr.y + (isLong ? 24 : 18.5) + this.transitLookPitch * 12,
          tr.z + Math.cos(orbit) * backDist,
        );
        _vecB.set(tr.x - tr.tangentX * backCenter, tr.y + 1.8, tr.z - tr.tangentZ * backCenter);
        targetFov = isLong ? 64 : 58;
        if (this.transitCamSnap) {
          this.currentCamPos.copy(_vecA);
          this.currentLookAt.copy(_vecB);
        } else {
          this.currentCamPos.lerp(_vecA, Math.min(1, dt * 6));
          this.currentLookAt.lerp(_vecB, Math.min(1, dt * 8));
        }
      } else {
        // Exterior cinematic panoramic 3/4 view orbiting around the train
        const sideAng = tr.yaw + Math.PI * 0.72 + this.transitLookYaw;
        _vecA.set(
          tr.x + Math.sin(sideAng) * 21.5,
          tr.y + 5.8 + this.transitLookPitch * 8,
          tr.z + Math.cos(sideAng) * 21.5,
        );
        _vecB.set(tr.x + tr.tangentX * 2, tr.y + 1.9, tr.z + tr.tangentZ * 2);
        targetFov = 56;
        if (this.transitCamSnap) {
          this.currentCamPos.copy(_vecA);
          this.currentLookAt.copy(_vecB);
        } else {
          this.currentCamPos.lerp(_vecA, Math.min(1, dt * 6));
          this.currentLookAt.lerp(_vecB, Math.min(1, dt * 8));
        }
      }
      this.transitCamSnap = false;
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
      if (Math.abs(this.camera.fov - targetFov) > 0.25) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
        this.camera.updateProjectionMatrix();
      }
      this.fog.near = this.baseFogNear;
      this.fog.far = this.baseFogFar;
      return;
    }

    // Live 3D Bird's-Eye Aerial Map Camera sweeping over entire Greater Kuala Lumpur
    if (this.birdsEye) {
      const offsetDist = Math.max(60, this.birdsEyeHeight * 0.34);
      const tx = this.birdsEyePos.x + Math.sin(this.birdsEyeYaw) * offsetDist;
      const tz = this.birdsEyePos.z + Math.cos(this.birdsEyeYaw) * offsetDist;
      _vecA.set(tx, this.birdsEyeHeight, tz);
      this.currentCamPos.lerp(_vecA, Math.min(1, dt * 6));
      _vecB.set(this.birdsEyePos.x, 0, this.birdsEyePos.z);
      this.currentLookAt.lerp(_vecB, Math.min(1, dt * 7.5));
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
      if (Math.abs(this.camera.fov - 56) > 0.2) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 56, 6, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // First-Person Realistic RHD Cockpit Interior Camera Mode!
    if (this.activeVehicle && this.vehicleCamMode === 'cockpit') {
      const av = this.activeVehicle;
      const eye = av.rig.driverEyeLocal;
      const cosY = Math.cos(av.yaw);
      const sinY = Math.sin(av.yaw);
      const wx = av.x + eye.x * cosY + eye.z * sinY;
      const wy = av.y + eye.y;
      const wz = av.z - eye.x * sinY + eye.z * cosY;

      // Lower near clip plane inside the cabin so steering wheel & dashboard never clip out
      let projDirty = false;
      if (this.camera.near > 0.08) {
        this.camera.near = 0.06;
        projDirty = true;
      }

      // Lightweight interior cabin dome light (active ONLY in cockpit mode) so wheel & dash pop at night
      if (!this.cockpitLight) {
        this.cockpitLight = new THREE.PointLight(0xffe8cc, 1.35, 3.8, 1.4);
        this.scene.add(this.cockpitLight);
      }
      this.cockpitLight.visible = true;
      this.cockpitLight.position.set(
        av.x + (eye.x * 0.45) * cosY + (eye.z + 0.25) * sinY,
        av.y + eye.y + 0.12,
        av.z - (eye.x * 0.45) * sinY + (eye.z + 0.25) * cosY,
      );

      _vecA.set(wx, wy, wz);
      this.currentCamPos.copy(_vecA);

      // Interactive head-look around the car interior (drag or pointer lock) + subtle steering glance
      const lookYaw = av.yaw - av.steerAngle * 0.18 + this.cockpitYawOffset;
      const pitch = THREE.MathUtils.clamp(this.cockpitPitchOffset, -0.68, 0.48);
      const cosP = Math.cos(pitch);
      _vecB.set(
        wx + Math.sin(lookYaw) * cosP * 20,
        wy + Math.sin(pitch) * 20,
        wz + Math.cos(lookYaw) * cosP * 20,
      );
      this.currentLookAt.copy(_vecB);

      _vecC.copy(this.currentCamPos);
      if (this.camShake > 0.005) {
        _vecC.x += (Math.random() - 0.5) * this.camShake * 0.45;
        _vecC.y += (Math.random() - 0.5) * this.camShake * 0.45;
        this.camShake = THREE.MathUtils.damp(this.camShake, 0, 8, dt);
      }
      this.camera.position.copy(_vecC);
      this.camera.lookAt(this.currentLookAt);

      const speedKmhC = Math.abs(av.speed) * 3.6;
      const desiredFovC = 74 + Math.min(8, speedKmhC * 0.08);
      if (Math.abs(this.camera.fov - desiredFovC) > 0.1) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFovC, 6, dt);
        projDirty = true;
      }
      if (projDirty) {
        this.camera.updateProjectionMatrix();
      }
      this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ);
      return;
    }

    // Restore crisp exterior z-buffer near plane & hide interior dome light outside cockpit mode
    if (this.cockpitLight) this.cockpitLight.visible = false;
    if (this.camera.near < 0.4) {
      this.camera.near = 0.45;
      this.camera.updateProjectionMatrix();
    }

    const isIndoor = (!!this.insideInterior && this.insideInterior !== 'merdeka_deck') || !!this.insideStation;
    const distList = this.activeVehicle ? [9.2, 13.5, 6.2] : isIndoor ? [4.2, 5.0, 3.0] : [5.8, 8.6, 3.9];
    const targetDist = this.activeVehicle
      ? this.vehicleCamMode === 'far'
        ? 13.5
        : 8.6
      : distList[this.camDistanceMode];
    const targetHeight = this.activeVehicle ? (this.vehicleCamMode === 'far' ? 4.4 : 3.2) : isIndoor ? 2.0 : 2.25;

    const pitch = THREE.MathUtils.clamp(this.camPitch, -0.22, isIndoor ? 0.34 : 0.95);
    const camX = this.playerX - Math.sin(this.camYaw) * Math.cos(pitch) * targetDist;
    const camZ = this.playerZ - Math.cos(this.camYaw) * Math.cos(pitch) * targetDist;
    const minY = this.playerY + 1.05;
    const camY = Math.max(minY, this.playerY + targetHeight + Math.sin(pitch) * targetDist * 0.72);

    _vecA.set(camX, camY, camZ);
    this.currentCamPos.lerp(_vecA, Math.min(1, dt * 9.5));

    const lookAhead = this.activeVehicle ? 9 : 14;
    _vecB.set(
      this.playerX + Math.sin(this.camYaw) * lookAhead,
      this.playerY + (this.activeVehicle ? 1.55 : 1.75) - Math.sin(pitch) * 6,
      this.playerZ + Math.cos(this.camYaw) * lookAhead,
    );
    this.currentLookAt.lerp(_vecB, Math.min(1, dt * 13));

    // Apply micro explosion/gunfire shake
    _vecC.copy(this.currentCamPos);
    if (this.camShake > 0.005) {
      _vecC.x += (Math.random() - 0.5) * this.camShake;
      _vecC.y += (Math.random() - 0.5) * this.camShake;
      this.camShake = THREE.MathUtils.damp(this.camShake, 0, 8, dt);
    }

    this.camera.position.copy(_vecC);
    this.camera.lookAt(this.currentLookAt);

    // Dynamic FOV boost during high-speed driving
    const speedKmh = this.activeVehicle ? Math.abs(this.activeVehicle.speed) * 3.6 : 0;
    const desiredFov = 60 + Math.min(16, speedKmh * 0.14);
    if (Math.abs(this.camera.fov - desiredFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    // Center shadow frustum around player following the live 24h solar arc
    this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ);
    this.sunLight.position.set(
      this.playerX + this.sunOffset.x,
      this.playerY + this.sunOffset.y,
      this.playerZ + this.sunOffset.z,
    );
  }

  private emitHud(): void {
    const nearest = this.findNearestEnterableVehicle();
    const portal = this.findNearestPortal();
    const stPortal = this.findNearestTransitStation();
    const activePortal = this.insideInterior
      ? ENTERABLE_PORTALS.find((p) => p.id === this.insideInterior) ?? null
      : null;
    const evading = this.wantedStars > 0 && this.timeSinceCrime > 6 && this.timeSinceSeenByPolice > 5;
    const evadeProgress = evading ? Math.min(1, (this.timeSinceSeenByPolice - 5) / 10) : 0;

    const kampungGatePrompt =
      !this.insideInterior && !this.insideStation
        ? this.chineseKampung?.getNearestGatePrompt(
            this.playerX - CHINESE_KAMPUNG_POS.x,
            this.playerZ - CHINESE_KAMPUNG_POS.z,
            8.0,
          ) ?? null
        : null;
    const linkDoor = this.isNearInteriorLink();
    let enterPrompt: string | null = null;
    if (this.insideStation) {
      enterPrompt = `Press F to board ${this.insideStation.lineId.replace('_', ' ').toUpperCase()} train`;
    } else if (linkDoor) {
      enterPrompt = `Press F to ${linkDoor.label}`;
    } else if (this.insideInterior && this.isNearInteriorExit() && activePortal) {
      enterPrompt = `Press F to exit ${activePortal.name}`;
    } else if (this.activeShop && !this.shopMenuOpen && !this.activeVehicle) {
      enterPrompt = `Press E to buy at ${this.activeShop.name}`;
    } else if (kampungGatePrompt) {
      enterPrompt = kampungGatePrompt;
    } else if (stPortal) {
      enterPrompt = stPortal.underground
        ? `Press F to descend to ${stPortal.name}`
        : `Press F to ride train from ${stPortal.name}`;
    } else if (this.isNearPropertyPlot()) {
      const nearId = this.findNearestPropertyPlotId() ?? this.activePlotId;
      const plot = this.propertyPlots[nearId];
      const propSpec = getPropertySpec(plot.builtType);
      enterPrompt = !plot.owned
        ? `Press F to Buy ${plot.name} (RM ${plot.price.toLocaleString()})`
        : propSpec
          ? `Press F: ${propSpec.name} · Press G: ${plot.gateOpen ? 'Close' : 'Open'} Gate`
          : `Press F to Spawn a House on ${plot.name}`;
    } else if (portal) {
      enterPrompt =
        this.activeVehicle && portal.id === 'pavilion_parking'
          ? `Press F to park in ${portal.name}`
          : `Press F to enter ${portal.name}`;
    }

    let transitRide: TransitRideState | null = null;
    if (this.ridingTrain) {
      const tr = this.ridingTrain;
      const curSt = tr.line.stations[tr.currentStationIdx] || tr.line.stations[0];
      const nextIdx = (tr.currentStationIdx + 1) % tr.line.stations.length;
      const nextSt = tr.line.stations[nextIdx];
      transitRide = {
        lineId: tr.line.id,
        lineName: tr.line.name,
        color: tr.line.color,
        stationName: curSt.name,
        nextStationName: nextSt.name,
        underground: false,
        speedKmh: tr.dwellTimer > 0 ? 0 : Math.round(tr.speed * 3.6),
        stopped: tr.dwellTimer > 0,
        cameraMode: this.transitCamMode,
        announcementEn: this.transitAnnouncementEn || undefined,
      };
    }

    this.onHudUpdate({
      phase: this.phase,
      health: Math.round(this.playerHealth),
      maxHealth: this.playerMaxHealth,
      armor: Math.round(this.playerArmor),
      maxArmor: this.playerMaxArmor,
      cash: this.cash,
      wantedStars: this.wantedStars,
      wantedHeat: (this.wantedHeatTotal % 100) / 100,
      evading,
      evadeProgress,
      crimeBanner: this.crimeBanner,
      weapon: this.currentWeapon,
      ammo: this.ammo[this.currentWeapon],
      maxAmmo: WEAPONS[this.currentWeapon].magSize,
      reloading: this.reloadTimer > 0,
      inVehicle: !!this.activeVehicle,
      vehicleName: this.activeVehicle ? this.activeVehicle.name : null,
      vehicleHealth: this.activeVehicle ? Math.round((this.activeVehicle.hp / this.activeVehicle.maxHp) * 100) : 0,
      vehicleCrashes: this.activeVehicle ? this.activeVehicle.crashCount : 0,
      vehicleCamera: this.vehicleCamMode,
      vehicleIndicator: this.activeVehicle ? this.activeVehicle.indicator : 'off',
      vehicleBlinkOn: this.signalBlinkOn,
      vehicleTuning: this.activeVehicle ? { ...this.activeVehicle.tuning } : null,
      speedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 3.6) : 0,
      gear: this.activeVehicle ? this.driveGear : 1,
      nearbyVehiclePrompt: !enterPrompt && nearest ? `Press F to ${nearest.occupiedBy !== 'none' ? 'steal' : 'drive'} ${nearest.name}` : null,
      timeOfDay: this.timeOfDay,
      timeHour: this.timeHour,
      weather: this.weather,
      timelapseRunning: this.timelapseRunning,
      timelapseSpeed: this.timelapseSpeed,
      fireworksEnabled: this.fireworksEnabled,
      fireworksActive: this.fireworksActive,
      muted: this.sound.isMuted(),
      masterVolume: this.sound.getMasterVolume(),
      pointerLocked: this.pointerLocked,
      district: this.ridingTrain
        ? this.ridingTrain.line.shortName
        : this.insideStation
          ? this.insideStation.name
          : activePortal
            ? activePortal.name
            : getDistrictName(this.playerX, this.playerZ),
      trafficMode: this.trafficMode,
      trafficSettings: { ...this.trafficSettings },
      highwayTraffic: this.pahangHighway?.getTrafficSnapshot() ?? null,
      graphicsSettings: { ...this.graphicsSettings },
      fps: this.currentFps,
      perfStats: { ...this.perfStats },
      paused: this.paused,
      vehicleCount: this.vehicles.filter((v) => !v.destroyed).length,
      activeVehicleCount: this.vehicles.filter((v) => !v.destroyed && v.rig.group.visible).length,
      npcCount: this.npcs.filter((n) => n.alive && n.rig.group.visible).length,
      birdsEye: this.birdsEye,
      insideInterior: this.insideInterior,
      interiorLabel: activePortal
        ? this.currentMallStoreName
          ? `${activePortal.name} · ${this.currentMallStoreName}`
          : activePortal.name
        : null,
      enterPrompt,
      activeMission: this.activeMission ? { ...this.activeMission } : null,
      completedMissions: [...this.completedMissions],
      missionToast: this.missionToast,
      transitRide,
      insideStationName: this.insideStation ? this.insideStation.name : null,
      stats: { ...this.stats },
      bustedReason: this.bustedReason,
      showroomState: this.showroomState ? { ...this.showroomState } : null,
      customProperty: this.customProperty,
      propertyMenuOpen: this.propertyMenuOpen,
      propertyPlots: this.propertyPlots.map((p) => ({ ...p })),
      activePlotId: this.activePlotId,
      raceState: this.raceStatus
        ? {
            status: this.raceStatus,
            mode: this.raceMode,
            selectedCar: this.raceSelectedCar,
            lap: this.raceLap,
            totalLaps: RACE_TOTAL_LAPS,
            position: Math.max(1, this.raceStandings.findIndex((s) => s.isPlayer) + 1),
            totalCars: this.raceStandings.length,
            raceTimeMs: this.raceElapsedMs,
            currentLapMs: this.raceElapsedMs - this.raceLapStartMs,
            bestLapMs: this.raceBestLapMs,
            countdownVal: this.raceCountdown,
            wrongWay: this.raceWrongWay,
            standings: [...this.raceStandings],
          }
        : null,
      activeParkingMall: this.activeParkingMall?.name ?? null,
      activeShop: this.activeShop ? { ...this.activeShop } : null,
      shopMenuOpen: this.shopMenuOpen,
      ownedShopItems: { ...this.ownedShopItems },
      nyeEvent: this.nyeHudState ? { ...this.nyeHudState } : null,
    });
  }

  private emitRadar(): void {
    const blips: RadarBlip[] = [];
    for (const v of this.vehicles) {
      if (v.destroyed || v === this.activeVehicle || !v.rig.group.visible) continue;
      blips.push({
        x: v.x,
        z: v.z,
        heading: v.yaw,
        kind: v.type === 'police' ? 'police' : 'car',
      });
    }
    for (const n of this.npcs) {
      if (!n.alive || !n.rig.group.visible) continue;
      blips.push({
        x: n.x,
        z: n.z,
        heading: n.yaw,
        kind: n.kind === 'officer' ? 'officer' : 'npc',
      });
    }
    if (this.radarBuildingsDirty || this.cachedRadarBuildings.length !== this.buildings.length) {
      this.radarBuildingsDirty = false;
      this.cachedRadarBuildings = this.buildings.map((b) => ({
        x: b.def.x,
        z: b.def.z,
        w: b.def.w,
        d: b.def.d,
        state: b.state,
        landmark: !b.def.destructible,
      }));
    }
    this.onRadarUpdate({
      playerX: this.birdsEye ? this.birdsEyePos.x : this.insideInterior ? this.savedOutsidePos.x : this.playerX,
      playerZ: this.birdsEye ? this.birdsEyePos.z : this.insideInterior ? this.savedOutsidePos.z : this.playerZ,
      playerYaw: this.playerYaw,
      cameraYaw: this.birdsEye ? Math.PI : this.camYaw,
      buildings: this.cachedRadarBuildings,
      blips,
      wantedLevel: this.wantedStars,
      wantedCooldown: this.wantedStars > 0 && this.timeSinceSeenByPolice > 5,
      missionTarget: this.activeMission
        ? { x: this.activeMission.targetX, z: this.activeMission.targetZ, label: this.activeMission.title }
        : null,
      highwayTraffic: this.pahangHighway?.getTrafficSnapshot(),
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (this.contextLost || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
      this.rafId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.rafId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.rafId = window.setTimeout(cb, 80);
      }
    };
    this.rafId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (!this.paused) {
      if (this.phase === 'playing') {
        this.updatePlayerAndVehicle(dt);
        if (this.raceStatus) {
          this.updateRace(dt);
        } else {
          this.updateMissions(dt);
        }
      }
      // Pause heavy KL traffic & NPC updates while inside an interior, racing, or far out in Pahang/Raub!
      const skipCitySim =
        !!this.insideInterior ||
        !!this.insideStation ||
        this.raceStatus === 'racing' ||
        this.raceStatus === 'countdown' ||
        !this.klZoneVisible;
      if (!skipCitySim) {
        this.updateTrafficAndPolice(dt);
        this.updateNPCs(dt);
      }
      this.updateProjectilesAndDebris(dt);
      this.updateWorldProps(dt);
    }
    this.updateTimelapseWeather(dt);
    this.updateCamera(dt);

    this.cullAccum += rawDt;
    if (this.cullAccum >= 0.14) {
      this.cullAccum = 0;
      this.updateDistanceCulling();
    }

    // Unused quat import silence guard for future tilt expansion
    void _quatA;

    if (!this.contextLost && !this.renderer.getContext().isContextLost()) {
      if (this.skyDome) {
        this.skyDome.position.copy(this.camera.position);
        this.skyDome.scale.setScalar(this.birdsEye ? 4.5 : 1);
      }
      const rStart = performance.now();
      try {
        this.renderer.render(this.scene, this.camera);
      } catch (err) {
        console.error('Render frame skipped:', err);
      }
      const rMs = performance.now() - rStart;
      this.frameMsAccum += rMs;
    }

    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.45) {
      this.currentFps = Math.max(1, Math.round(this.fpsFrames / this.fpsAccum));
      this.frameMs = Math.round((this.frameMsAccum / Math.max(1, this.fpsFrames)) * 10) / 10;
      this.perfStats = {
        fps: this.currentFps,
        frameMs: this.frameMs,
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        renderedVehicles: this.perfStats.renderedVehicles,
        isSoftwareGl: this.isSoftwareGl,
      };
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      this.frameMsAccum = 0;
    }

    // Direct DOM-ref telemetry push (zero React setState in rAF!)
    this.fastHudAccum += rawDt;
    if (this.fastHudAccum >= 0.1) {
      this.fastHudAccum = 0;
      this.onFastHudUpdate?.({
        fps: this.currentFps,
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        speedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 3.6) : 0,
        health: Math.round(this.playerHealth),
        maxHealth: this.playerMaxHealth,
        armor: Math.round(this.playerArmor),
        maxArmor: this.playerMaxArmor,
        cash: this.cash,
        x: Math.round(this.playerX),
        z: Math.round(this.playerZ),
      });
    }

    // Throttle React HUD state updates strictly to 4 times per second (0.25s)
    this.hudAccum += dt;
    if (this.hudAccum >= 0.25) {
      this.hudAccum = 0;
      this.emitHud();
    }
    this.radarAccum += dt;
    if (this.radarAccum >= 0.15) {
      this.radarAccum = 0;
      this.emitRadar();
    }
    void _boxA;

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private onResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(1);
  }

  private onKeyDown(e: KeyboardEvent): void {
    // Do not intercept keystrokes while typing custom license plate text or inputs
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }
    this.keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (this.phase !== 'playing') return;

    if (e.code === 'KeyF') {
      this.tryEnterOrExitVehicle();
    } else if (e.code === 'KeyQ' && this.activeVehicle) {
      this.setVehicleIndicator('left');
    } else if (e.code === 'KeyE') {
      if (!this.activeVehicle && this.activeShop) {
        this.toggleShopMenu();
      } else {
        const gateMsg =
          !this.insideInterior && !this.insideStation
            ? this.chineseKampung?.toggleNearestGate(
                this.playerX - CHINESE_KAMPUNG_POS.x,
                this.playerZ - CHINESE_KAMPUNG_POS.z,
                8.0,
              ) ?? null
            : null;
        if (gateMsg) {
          this.crimeBanner = gateMsg;
          this.crimeBannerTimer = 2.0;
          this.emitHud();
        } else if (this.activeVehicle) {
          this.setVehicleIndicator('right');
        }
      }
    } else if (e.code === 'KeyX' && this.activeVehicle) {
      this.setVehicleIndicator('hazard');
    } else if (e.code === 'KeyB') {
      this.toggleBirdsEye();
    } else if (e.code === 'Digit0' || e.code === 'KeyU') {
      this.selectWeapon('none');
    } else if (e.code === 'Digit1') {
      this.selectWeapon('pistol');
    } else if (e.code === 'Digit2') {
      this.selectWeapon('rifle');
    } else if (e.code === 'Digit3') {
      this.selectWeapon('rpg');
    } else if (e.code === 'KeyR' && this.currentWeapon !== 'none') {
      this.reloadTimer = WEAPONS[this.currentWeapon].reloadTime;
    } else if (e.code === 'KeyC' || (e.code === 'KeyV' && this.ridingTrain)) {
      if (this.ridingTrain) {
        this.cycleTransitCameraMode();
      } else if (this.activeVehicle) {
        this.toggleVehicleCamera();
      } else {
        this.camDistanceMode = (this.camDistanceMode + 1) % 3;
      }
    } else if (e.code === 'KeyN') {
      this.cycleTimeOfDay();
    } else if (e.code === 'KeyH' && this.activeVehicle) {
      this.sound.playHorn();
    } else if (e.code === 'KeyG') {
      if (this.isNearPropertyPlot() || this.propertyMenuOpen) {
        this.togglePropertyGate();
      }
    } else if (e.code === 'KeyM') {
      this.toggleMute();
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onMouseDown(e: MouseEvent): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (this.raceStatus === 'menu') {
      this.isDraggingLook = true;
      this.raceShowcaseAutoOrbit = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }
    if (this.showroomState) {
      this.isDraggingLook = true;
      this.showroomOrbitAuto = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }
    if (this.ridingTrain) {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }
    if (this.birdsEye) {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }
    if (e.button === 0) {
      this.mouseDown = true;
      // Optional pointer lock if user clicks canvas directly; drag look also works seamlessly
      if (!this.pointerLocked && e.target === this.renderer.domElement) {
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // ignore in sandboxed iframes
        }
      }
      this.firePlayerWeapon();
    } else if (e.button === 2) {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  }

  private onMouseUp(): void {
    this.mouseDown = false;
    this.isDraggingLook = false;
  }

  private onMouseMove(e: MouseEvent): void {
    if (this.phase !== 'playing') return;
    if (this.raceStatus === 'menu' && this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.raceShowcaseOrbitYaw = THREE.MathUtils.clamp(
        this.raceShowcaseOrbitYaw - dx * 0.006,
        -0.95,
        0.95,
      );
      this.raceShowcaseOrbitPitch = THREE.MathUtils.clamp(
        this.raceShowcaseOrbitPitch + dy * 0.004,
        0.12,
        0.58,
      );
      return;
    }
    if (this.showroomState && this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.showroomOrbitYaw -= dx * 0.008;
      this.showroomOrbitPitch = THREE.MathUtils.clamp(this.showroomOrbitPitch + dy * 0.005, 0.08, 0.65);
      return;
    }
    if (this.ridingTrain && this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.transitLookYaw = THREE.MathUtils.clamp(this.transitLookYaw - dx * 0.006, -Math.PI, Math.PI);
      this.transitLookPitch = THREE.MathUtils.clamp(this.transitLookPitch - dy * 0.004, -0.35, 0.45);
      return;
    }
    if (this.birdsEye && this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      const scale = this.birdsEyeHeight * 0.0022;
      const sinY = Math.sin(this.birdsEyeYaw);
      const cosY = Math.cos(this.birdsEyeYaw);
      this.birdsEyePos.x -= (cosY * dx - sinY * dy) * scale;
      this.birdsEyePos.z -= (-sinY * dx - cosY * dy) * scale;
      this.birdsEyePos.x = THREE.MathUtils.clamp(this.birdsEyePos.x, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      this.birdsEyePos.z = THREE.MathUtils.clamp(this.birdsEyePos.z, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      return;
    }
    const inCockpit = !!this.activeVehicle && this.vehicleCamMode === 'cockpit';
    if (this.pointerLocked) {
      if (inCockpit) {
        this.cockpitYawOffset = THREE.MathUtils.clamp(
          this.cockpitYawOffset - e.movementX * 0.0032,
          -2.1,
          2.1,
        );
        this.cockpitPitchOffset = THREE.MathUtils.clamp(
          this.cockpitPitchOffset - e.movementY * 0.0024,
          -0.68,
          0.48,
        );
      } else {
        this.camYaw -= e.movementX * 0.0028;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.0022, -0.22, 0.9);
      }
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      if (inCockpit) {
        this.cockpitYawOffset = THREE.MathUtils.clamp(
          this.cockpitYawOffset - dx * 0.0052,
          -2.1,
          2.1,
        );
        this.cockpitPitchOffset = THREE.MathUtils.clamp(
          this.cockpitPitchOffset - dy * 0.0038,
          -0.68,
          0.48,
        );
      } else {
        this.camYaw -= dx * 0.0045;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0035, -0.22, 0.9);
      }
    }
  }

  private onPointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  }

  private initVehicleHeadlights(): void {
    // Player active vehicle dual forward headlight beams + front glowing lamp halos (2 draw calls total!)
    const beamTex = createHeadlightBeamTexture(false);
    this.playerHeadlightBeamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const playerBeamGeo = new THREE.PlaneGeometry(4.8, 15.5);
    playerBeamGeo.rotateX(-Math.PI / 2);
    const beamMesh = new THREE.Mesh(playerBeamGeo, this.playerHeadlightBeamMat);
    beamMesh.position.set(0, 0.1, 7.6);
    beamMesh.frustumCulled = false;

    const lensTex = createRadialGlowTexture('#ffffff', 'rgba(255,244,200,0.75)', 'rgba(255,235,175,0)');
    const lensMat = new THREE.MeshBasicMaterial({
      map: lensTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const lensGeo = new THREE.PlaneGeometry(1.15, 0.72);
    const leftLens = new THREE.Mesh(lensGeo, lensMat);
    leftLens.position.set(-0.68, 0.76, 0.06);
    const rightLens = new THREE.Mesh(lensGeo, lensMat);
    rightLens.position.set(0.68, 0.76, 0.06);

    const rig = new THREE.Group();
    rig.add(beamMesh, leftLens, rightLens);
    rig.visible = false;
    this.playerHeadlightRig = rig;
    this.scene.add(rig);

    // Single InstancedMesh for pooled AI traffic car headlights (1 draw call for all 8 traffic cars!)
    const trafficTex = createHeadlightBeamTexture(true);
    this.trafficHeadlightMat = new THREE.MeshBasicMaterial({
      map: trafficTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const trafficBeamGeo = new THREE.PlaneGeometry(3.4, 9.2);
    trafficBeamGeo.rotateX(-Math.PI / 2);
    const inst = new THREE.InstancedMesh(trafficBeamGeo, this.trafficHeadlightMat, MAX_TRAFFIC_CARS);
    inst.count = 0;
    inst.frustumCulled = false;
    this.trafficHeadlightInst = inst;
    this.scene.add(inst);
  }

  private syncPlayerHeadlights(): void {
    const rig = this.playerHeadlightRig;
    if (!rig) return;
    const av = this.activeVehicle;
    const hideInShowroom = !!this.showroomState;
    if (!av || av.destroyed || hideInShowroom || this.insideStation) {
      rig.visible = false;
      return;
    }
    rig.visible = true;
    const fx = Math.sin(av.yaw);
    const fz = Math.cos(av.yaw);
    const noseDist = av.rig.length * 0.5 - 0.04;
    rig.position.set(av.x + fx * noseDist, av.y, av.z + fz * noseDist);
    rig.rotation.set(0, av.yaw, 0);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.rafId);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDownBound);
    window.removeEventListener('mouseup', this.handleMouseUpBound);
    window.removeEventListener('mousemove', this.handleMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheelBound);

    this.fireworks.dispose();
    this.klLandmarks?.dispose();
    this.nyeEvent?.dispose();
    this.sound.dispose();
    this.textures.dispose();
    this.envMapTex?.dispose();
    this.streetLampPoolMat?.map?.dispose();
    this.streetLampPoolMat?.dispose();
    this.playerHeadlightBeamMat?.map?.dispose();
    this.playerHeadlightBeamMat?.dispose();
    this.trafficHeadlightMat?.map?.dispose();
    this.trafficHeadlightMat?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function createRadialGlowTexture(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.42, mid);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHeadlightBeamTexture(compact: boolean): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Bright origin sits at top (y=0 -> -Z bumper edge after PlaneGeometry.rotateX(-PI/2))
  // and fans forward down to bottom (y=h -> +Z road ahead of the car).
  const drawCone = (xOrigin: number, spreadBottom: number, alpha: number) => {
    const grad = ctx.createLinearGradient(xOrigin, 0, xOrigin, h);
    grad.addColorStop(0, `rgba(255, 250, 224, ${alpha})`);
    grad.addColorStop(0.28, `rgba(255, 240, 190, ${alpha * 0.68})`);
    grad.addColorStop(0.7, `rgba(255, 232, 168, ${alpha * 0.24})`);
    grad.addColorStop(1, 'rgba(255, 225, 150, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(xOrigin - (compact ? 9 : 8), 0);
    ctx.lineTo(xOrigin + (compact ? 9 : 8), 0);
    ctx.lineTo(xOrigin + spreadBottom, h);
    ctx.lineTo(xOrigin - spreadBottom, h);
    ctx.closePath();
    ctx.fill();
  };

  drawCone(w * 0.31, compact ? 38 : 42, compact ? 0.62 : 0.78);
  drawCone(w * 0.69, compact ? 38 : 42, compact ? 0.62 : 0.78);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

