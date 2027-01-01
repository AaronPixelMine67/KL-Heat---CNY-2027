export type WeaponId = 'none' | 'pistol' | 'rifle' | 'rpg';

export type TimeOfDay = 'sunset' | 'day' | 'night';

export type VehicleType =
  | 'myvi'
  | 'sedan'
  | 'coupe'
  | 'taxi'
  | 'grab'
  | 'police'
  | 'bus'
  | 'coach'
  | 'semi'
  | 'escalade'
  | 'hellcat'
  | 'tacoma'
  | 'gklass'
  | 'artera'
  | 'saga'
  | 'axia'
  | 'myvi_rs'
  | 's70'
  | 'vios'
  | 'city'
  | 'sertrak29'
  | 'dabest29'
  | 'genetik30';

export type PrototypeVehicleType = 'sertrak29' | 'dabest29' | 'genetik30';

export type RimStyle =
  | 'split5'
  | 'star5'
  | 'multi10'
  | 'mesh'
  | 'deepdish'
  | 'offroad'
  | 'aero'
  | 'forged_ring';

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'storm';

export type IndicatorMode = 'off' | 'left' | 'right' | 'hazard';

export type SpoilerStyle = 'stock' | 'lip' | 'ducktail' | 'gt' | 'roof_wing';
export type BumperStyle = 'stock' | 'sport' | 'aggressive' | 'offroad';
export type LicensePlateStyle = 'my_black' | 'white' | 'red' | 'gold' | 'green';

export interface VehicleTuningState {
  paintHex: number;
  finish: 'gloss' | 'metallic' | 'matte';
  rimHex: number;
  rimStyle?: RimStyle;
  underglowHex: number | null;
  spoiler: SpoilerStyle;
  bumper?: BumperStyle;
  plateText?: string;
  plateStyle?: LicensePlateStyle;
  tint: 'clear' | 'smoke' | 'dark';
  engineStage: 0 | 1 | 2 | 3;
  versionId?: string;
}

export type TrafficMode = 'jam' | 'normal' | 'light';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface GraphicsSettings {
  quality: GraphicsQuality;
  pixelRatio: number; // 0.75 | 1 | 1.25 | 1.5 | 2
  shadows: boolean;
  viewDistance: number; // 400..1450
  lanternsVisible: boolean;
  rainVisible: boolean;
  showFps: boolean;
}

export type HighwayTrafficOverride = 'auto' | 'light' | 'moderate' | 'heavy';

export interface HighwaySegmentStatus {
  id: string;
  label: string;
  u0: number;
  u1: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  level: 'clear' | 'moderate' | 'jam';
  avgSpeedKmh: number;
  carCount: number;
  delayMin: number;
}

export interface HighwayTrafficSnapshot {
  peakFactor: number; // 0..1 computed from timeHour
  peakLabel: string;  // e.g. 'CNY Eve Peak · Heavy Jam'
  activeCars: number;
  totalCars: number;
  avgSpeedKmh: number;
  totalDelayMin: number;
  worstSegmentLabel: string | null;
  segments: HighwaySegmentStatus[];
}

export interface TrafficSettings {
  density: number; // 0.2..1.0
  speedMultiplier: number; // 0.5..1.8
  pedestrianDensity: number; // 0.2..1.0
  policeEnabled: boolean;
  undergroundParkingTraffic: boolean;
  highwayOverride: HighwayTrafficOverride;
}

export interface PerfStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  renderedVehicles: number;
  isSoftwareGl: boolean;
}

export type GamePhase = 'title' | 'playing' | 'wasted';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  slot: number;
  fireRate: number; // shots per second
  damage: number;
  buildingDamage: number;
  range: number;
  magSize: number;
  reloadTime: number;
  spread: number;
  isExplosive: boolean;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  none: {
    id: 'none',
    name: 'No Gun',
    slot: 0,
    fireRate: 0,
    damage: 0,
    buildingDamage: 0,
    range: 0,
    magSize: 0,
    reloadTime: 0,
    spread: 0,
    isExplosive: false,
  },
  pistol: {
    id: 'pistol',
    name: 'Pistol 9mm',
    slot: 1,
    fireRate: 4.5,
    damage: 34,
    buildingDamage: 24,
    range: 95,
    magSize: 15,
    reloadTime: 1.0,
    spread: 0.015,
    isExplosive: false,
  },
  rifle: {
    id: 'rifle',
    name: 'Carbine M4',
    slot: 2,
    fireRate: 10.5,
    damage: 28,
    buildingDamage: 32,
    range: 120,
    magSize: 32,
    reloadTime: 1.45,
    spread: 0.032,
    isExplosive: false,
  },
  rpg: {
    id: 'rpg',
    name: 'RPG-7 Launcher',
    slot: 3,
    fireRate: 0.72,
    damage: 180,
    buildingDamage: 280,
    range: 150,
    magSize: 1,
    reloadTime: 1.85,
    spread: 0.008,
    isExplosive: true,
  },
};

export interface RadarBuilding {
  x: number;
  z: number;
  w: number;
  d: number;
  state: 'intact' | 'damaged' | 'destroyed';
  landmark?: boolean;
}

export interface RadarBlip {
  x: number;
  z: number;
  heading: number;
  kind: 'npc' | 'car' | 'police' | 'officer';
}

export interface RadarSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  buildings: RadarBuilding[];
  blips: RadarBlip[];
  wantedLevel: number;
  wantedCooldown: boolean;
  missionTarget?: { x: number; z: number; label: string } | null;
  highwayTraffic?: HighwayTrafficSnapshot;
}

export interface FastHudStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  speedKmh: number;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  cash: number;
  x: number;
  z: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  cash: number;
  wantedStars: number; // 0..5
  wantedHeat: number; // progress toward next star 0..1
  evading: boolean; // blinking stars when cooling down
  evadeProgress: number; // 0..1
  crimeBanner: string | null;
  weapon: WeaponId;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  inVehicle: boolean;
  vehicleName: string | null;
  vehicleHealth: number;
  vehicleCrashes: number;
  vehicleCamera: 'chase' | 'far' | 'cockpit';
  vehicleIndicator: IndicatorMode;
  vehicleBlinkOn: boolean;
  vehicleTuning: VehicleTuningState | null;
  speedKmh: number;
  gear: number;
  nearbyVehiclePrompt: string | null;
  timeOfDay: TimeOfDay;
  timeHour: number;
  weather: WeatherType;
  timelapseRunning: boolean;
  timelapseSpeed: number;
  fireworksEnabled: boolean;
  fireworksActive: boolean;
  muted: boolean;
  masterVolume: number; // 0..1
  pointerLocked: boolean;
  district: string;
  trafficMode: TrafficMode;
  trafficSettings: TrafficSettings;
  highwayTraffic: HighwayTrafficSnapshot | null;
  graphicsSettings: GraphicsSettings;
  fps: number;
  perfStats: PerfStats;
  paused: boolean;
  vehicleCount: number;
  activeVehicleCount: number;
  npcCount: number;
  birdsEye: boolean;
  insideInterior: InteriorId | null;
  interiorLabel: string | null;
  enterPrompt: string | null;
  activeMission: MissionStatus | null;
  completedMissions: string[];
  missionToast: string | null;
  transitRide: TransitRideState | null;
  insideStationName: string | null;
  stats: {
    buildingsDestroyed: number;
    carsStolen: number;
    npcsHit: number;
    policeEliminated: number;
  };
  bustedReason: string | null;
  showroomState: DealershipUiState | null;
  customProperty: PropertyType;
  propertyMenuOpen: boolean;
  propertyPlots: PropertyPlotState[];
  activePlotId: number;
  raceState: RaceState | null;
  activeParkingMall: string | null;
  activeShop: ActiveShopState | null;
  shopMenuOpen: boolean;
  ownedShopItems: Record<string, number>;
  nyeEvent: NyeEventHudState | null;
}

export interface PropertyPlotState {
  id: number;
  name: string;
  district: string;
  x: number;
  z: number;
  price: number;
  owned: boolean;
  builtType: PropertyType;
  gateOpen: boolean;
}

export interface NyeEventHudState {
  active: boolean;
  isMidnight: boolean;
  countdownLabel: string;
  singerName: string;
  nearbyStallName: string | null;
  clockText: string;
}

export interface ActiveShopItemView {
  id: string;
  name: string;
  price: number;
  colorHex: number;
  effect: 'heal' | 'armor' | 'ammo' | 'gift';
  effectValue: number;
  effectLabel: string;
  description: string;
}

export interface ActiveShopState {
  name: string;
  floorLabel: string;
  category: string;
  mallName: string;
  items: ActiveShopItemView[];
}

export type RaceStatus = 'menu' | 'countdown' | 'racing' | 'finished';

export interface RaceStanding {
  name: string;
  carId: PrototypeVehicleType;
  isPlayer: boolean;
  progress: number;
  lap: number;
  finished: boolean;
  finishTimeMs: number | null;
}

export interface RaceState {
  status: RaceStatus;
  mode: 'ai' | 'solo';
  selectedCar: PrototypeVehicleType;
  lap: number;
  totalLaps: number;
  position: number;
  totalCars: number;
  raceTimeMs: number;
  currentLapMs: number;
  bestLapMs: number | null;
  countdownVal: number;
  wrongWay: boolean;
  standings: RaceStanding[];
}

export type PropertyType = 'empty' | 'double_storey' | 'bungalow' | 'condo_pool' | 'park_tower';

export interface DealershipUiState {
  dealershipId: 'oprus' | 'rahmah';
  modelId: VehicleType;
  versionIndex: number;
  paintHex: number;
  rimHex: number;
  rimStyle: RimStyle;
  spoiler: SpoilerStyle;
  bumper: BumperStyle;
  plateText: string;
  plateStyle: LicensePlateStyle;
}

export type InteriorId =
  | 'pavilion'
  | 'pavilion_parking'
  | 'suria'
  | 'trx'
  | 'merdeka_deck'
  | 'berjaya_ts'
  | 'low_yat'
  | 'sungei_wang'
  | 'petaling_street'
  | 'oprus_showroom'
  | 'rahmah_auto'
  | 'property_double_storey'
  | 'property_bungalow'
  | 'property_condo_pool'
  | 'property_park_tower';

export type TransitLineId = 'monorail_kl' | 'lrt_kl';

export type TransitCameraMode = 'exterior' | 'interior' | 'driver' | 'overhead';

export interface TransitRideState {
  lineId: TransitLineId;
  lineName: string;
  color: string;
  stationName: string;
  nextStationName: string;
  underground: boolean;
  speedKmh: number;
  stopped: boolean;
  cameraMode: TransitCameraMode;
  announcementEn?: string;
}

export interface MissionStatus {
  id: string;
  title: string;
  objective: string;
  reward: number;
  progress: number;
  goal: number;
  targetX: number;
  targetZ: number;
}

export interface BuildingDef {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  style: 'glass_teal' | 'glass_bronze' | 'glass_blue' | 'mall' | 'shophouse' | 'office';
  signText?: string;
  signColor?: string;
  maxHp: number;
  destructible: boolean;
  baseColor: number;
  accentColor: number;
}
