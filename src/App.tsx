import { useCallback, useEffect, useRef, useState } from 'react';
import { CityMapModal } from './components/CityMapModal';
import { DealershipModal } from './components/DealershipModal';
import { GameHud } from './components/GameHud';
import { MenuBar } from './components/MenuBar';
import { MobileControls, type MobileTouchInputPatch, type TouchControlsMode } from './components/MobileControls';
import { PhoneGpsWidget } from './components/PhoneGpsWidget';
import { PropertyPlotModal } from './components/PropertyPlotModal';
import { RaceHud } from './components/RaceHud';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TuningGarageModal } from './components/TuningGarageModal';
import { YouTubeMusicPlayer } from './components/YouTubeMusicPlayer';
import { KLGameEngine } from './game/engine';
import type { DealershipVehicleType } from './game/dealerships';
import type {
  BumperStyle,
  FastHudStats,
  GraphicsQuality,
  GraphicsSettings,
  HudSnapshot,
  IndicatorMode,
  InteriorId,
  LicensePlateStyle,
  PropertyType,
  PrototypeVehicleType,
  RadarSnapshot,
  RimStyle,
  SpoilerStyle,
  TrafficMode,
  TrafficSettings,
  TransitCameraMode,
  TransitLineId,
  VehicleTuningState,
  VehicleType,
  WeaponId,
  WeatherType,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  health: 100,
  maxHealth: 100,
  armor: 60,
  maxArmor: 100,
  cash: 1250,
  wantedStars: 0,
  wantedHeat: 0,
  evading: false,
  evadeProgress: 0,
  crimeBanner: null,
  weapon: 'none',
  ammo: 0,
  maxAmmo: 0,
  reloading: false,
  inVehicle: false,
  vehicleName: null,
  vehicleHealth: 100,
  vehicleCrashes: 0,
  vehicleCamera: 'chase',
  vehicleIndicator: 'off',
  vehicleBlinkOn: false,
  vehicleTuning: null,
  speedKmh: 0,
  gear: 1,
  nearbyVehiclePrompt: null,
  timeOfDay: 'sunset',
  timeHour: 17.75,
  weather: 'clear',
  timelapseRunning: true,
  timelapseSpeed: 12,
  fireworksEnabled: true,
  fireworksActive: false,
  muted: false,
  masterVolume: 0.85,
  pointerLocked: false,
  district: 'Golden Triangle · KL',
  trafficMode: 'jam',
  trafficSettings: {
    density: 1.0,
    speedMultiplier: 1.0,
    pedestrianDensity: 1.0,
    policeEnabled: true,
    undergroundParkingTraffic: true,
    highwayOverride: 'auto',
  },
  highwayTraffic: null,
  graphicsSettings: {
    quality: 'low',
    pixelRatio: 1.0,
    shadows: false,
    viewDistance: 180,
    lanternsVisible: true,
    rainVisible: true,
    showFps: true,
  },
  fps: 60,
  perfStats: {
    fps: 60,
    frameMs: 16,
    drawCalls: 0,
    triangles: 0,
    renderedVehicles: 0,
    isSoftwareGl: false,
  },
  paused: false,
  vehicleCount: 0,
  activeVehicleCount: 0,
  npcCount: 0,
  birdsEye: false,
  insideInterior: null,
  interiorLabel: null,
  enterPrompt: null,
  transitRide: null,
  insideStationName: null,
  activeMission: null,
  completedMissions: [],
  missionToast: null,
  stats: {
    buildingsDestroyed: 0,
    carsStolen: 0,
    npcsHit: 0,
    policeEliminated: 0,
  },
  bustedReason: null,
  showroomState: null,
  customProperty: 'empty',
  propertyPlots: [],
  activePlotId: 0,
  propertyMenuOpen: false,
  raceState: null,
  activeParkingMall: null,
  activeShop: null,
  shopMenuOpen: false,
  ownedShopItems: {},
  nyeEvent: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<KLGameEngine | null>(null);
  const radarRef = useRef<RadarSnapshot | null>(null);
  const fpsRef = useRef<HTMLSpanElement | null>(null);
  const drawCallsRef = useRef<HTMLSpanElement | null>(null);
  const cashRef = useRef<HTMLSpanElement | null>(null);
  const speedRef = useRef<HTMLSpanElement | null>(null);
  const hpBarRef = useRef<HTMLDivElement | null>(null);
  const armorBarRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<HTMLSpanElement | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mapOpen, setMapOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneDockedMin, setPhoneDockedMin] = useState(false);
  const [touchMode, setTouchMode] = useState<TouchControlsMode>(() => {
    try {
      const saved = localStorage.getItem('kl_touch_mode');
      if (saved === 'auto' || saved === 'on' || saved === 'off') return saved;
    } catch {
      // ignore storage errors
    }
    return 'auto';
  });
  const [touchLookSensitivity, setTouchLookSensitivity] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem('kl_touch_sens') ?? '');
      if (Number.isFinite(saved) && saved >= 0.5 && saved <= 2.0) return saved;
    } catch {
      // ignore storage errors
    }
    return 1.0;
  });
  const [touchControlsActive, setTouchControlsActive] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const prevInVehicleRef = useRef(false);

  const handleSetTouchMode = useCallback((m: TouchControlsMode) => {
    setTouchMode(m);
    try {
      localStorage.setItem('kl_touch_mode', m);
    } catch {
      // ignore
    }
  }, []);

  const handleSetTouchLookSensitivity = useCallback((v: number) => {
    setTouchLookSensitivity(v);
    try {
      localStorage.setItem('kl_touch_sens', String(v));
    } catch {
      // ignore
    }
  }, []);

  // Auto-dock Smartphone live GPS whenever player enters a vehicle
  useEffect(() => {
    if (hud.inVehicle && !prevInVehicleRef.current) {
      setPhoneDockedMin(false);
    }
    prevInVehicleRef.current = hud.inVehicle;
  }, [hud.inVehicle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const applyFastHud = (s: FastHudStats) => {
      if (fpsRef.current) fpsRef.current.textContent = `${s.fps} FPS`;
      if (drawCallsRef.current) drawCallsRef.current.textContent = `${s.drawCalls} DC`;
      if (cashRef.current) cashRef.current.textContent = `RM ${s.cash.toLocaleString()}`;
      if (speedRef.current) speedRef.current.textContent = `${s.speedKmh}`;
      if (hpBarRef.current) {
        const hpPct = Math.max(0, Math.min(100, (s.health / Math.max(1, s.maxHealth)) * 100));
        hpBarRef.current.style.width = `${hpPct}%`;
        hpBarRef.current.style.backgroundColor = hpPct > 30 ? '#22c55e' : '#ef4444';
      }
      if (armorBarRef.current) {
        const armorPct = Math.max(0, Math.min(100, (s.armor / Math.max(1, s.maxArmor)) * 100));
        armorBarRef.current.style.width = `${armorPct}%`;
      }
      if (posRef.current) {
        posRef.current.textContent = `${s.x}, ${s.z}`;
      }
    };

    let engine: KLGameEngine | null = null;
    try {
      engine = new KLGameEngine(
        container,
        (nextHud) => setHud(nextHud),
        (nextRadar) => {
          radarRef.current = nextRadar;
        },
        applyFastHud,
      );
      engineRef.current = engine;
      setLaunchError(null);
    } catch (err) {
      console.error('Failed to initialize KL Heat engine:', err);
      setLaunchError(
        err instanceof Error
          ? err.message
          : 'WebGL graphics failed to initialize on this browser.',
      );
    }

    return () => {
      try {
        engine?.dispose();
      } catch {
        // ignore dispose errors
      }
      engineRef.current = null;
    };
  }, []);

  // Toggle Map (Tab), Garage (G), Settings (O), and Escape to close panels
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target != null &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.code === 'Escape') {
        if (settingsOpen) setSettingsOpen(false);
        if (mapOpen) setMapOpen(false);
        if (garageOpen) setGarageOpen(false);
        if (phoneOpen) setPhoneOpen(false);
        if (hud.propertyMenuOpen) engineRef.current?.closePropertyMenu();
        if (hud.shopMenuOpen) engineRef.current?.closeShopMenu();
        return;
      }
      if (typing) return;
      if (hud.phase === 'playing' && e.code === 'Tab') {
        e.preventDefault();
        setMapOpen((prev) => !prev);
      } else if (hud.phase === 'playing' && e.code === 'KeyG') {
        if (!hud.propertyMenuOpen && !hud.enterPrompt?.includes('[G]')) {
          setGarageOpen((prev) => !prev);
        }
      } else if (hud.phase === 'playing' && e.code === 'KeyO') {
        setSettingsOpen((prev) => !prev);
      } else if (hud.phase === 'playing' && e.code === 'KeyP') {
        setPhoneDockedMin(false);
        setPhoneOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.phase, hud.propertyMenuOpen, hud.shopMenuOpen, hud.enterPrompt, mapOpen, garageOpen, settingsOpen, phoneOpen]);

  const handlePlay = () => engineRef.current?.startGame();
  const handleRespawn = () => engineRef.current?.respawn();
  const handleSelectWeapon = (w: WeaponId) => engineRef.current?.selectWeapon(w);
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleSetMasterVolume = (vol: number) => engineRef.current?.setMasterVolume(vol);
  const handleRadioPlayingChange = useCallback((playing: boolean) => {
    engineRef.current?.setRadioPlaying(playing);
  }, []);
  const handleSetWeather = (w: WeatherType) => engineRef.current?.setWeather(w);
  const handleToggleTimelapse = () => engineRef.current?.toggleTimelapse();
  const handleSetTimelapseSpeed = (spd: number) => engineRef.current?.setTimelapseSpeed(spd);
  const handleSetTimeHour = (h: number) => engineRef.current?.setTimeHour(h);
  const handleToggleFireworks = () => engineRef.current?.toggleFireworks();
  const handleLaunchMidnightFireworks = () => engineRef.current?.triggerMidnightFireworks();
  const handleJumpToNyeCountdown = () => engineRef.current?.jumpToNyeCountdown();
  const handleTriggerNyeMidnight = () => engineRef.current?.triggerNyeMidnight();
  const handleTeleport = (id: string) => engineRef.current?.teleportTo(id);
  const handleEnterInterior = (id: InteriorId) => engineRef.current?.enterInterior(id);
  const handleExitInterior = () => engineRef.current?.exitInterior();
  const handleStartMission = (id: string) => engineRef.current?.startMission(id);
  const handleCancelMission = () => engineRef.current?.cancelMission();
  const handleToggleBirdsEye = () => engineRef.current?.toggleBirdsEye();
  const handleSetTrafficMode = (m: TrafficMode) => engineRef.current?.setTrafficMode(m);
  const handleUpdateTraffic = (patch: Partial<TrafficSettings>) => engineRef.current?.updateTrafficSettings(patch);
  const handleSetGraphicsQuality = (q: GraphicsQuality) => engineRef.current?.setGraphicsQuality(q);
  const handleUpdateGraphics = (patch: Partial<GraphicsSettings>) => engineRef.current?.updateGraphicsSettings(patch);
  const handleSpawnVehicle = (t: VehicleType) => engineRef.current?.spawnVehicleNearPlayer(t);
  const handleTogglePause = () => engineRef.current?.setPaused(!hud.paused);
  const handleClearWanted = () => engineRef.current?.clearWanted();
  const handleMaxWanted = () => engineRef.current?.triggerMaxWanted();
  const handleResetWorld = () => engineRef.current?.resetWorld();
  const handleBoardTransit = (lineId: TransitLineId, stationId?: string) =>
    engineRef.current?.boardTransitLine(lineId, stationId);
  const handleEnterStation = (stationId: string) => engineRef.current?.enterUndergroundStation(stationId);
  const handleExitTransit = () => engineRef.current?.exitUndergroundOrTrain();
  const handleSetTransitCamera = (mode: TransitCameraMode) =>
    engineRef.current?.setTransitCameraMode(mode);
  const handleToggleVehicleCamera = () => engineRef.current?.toggleVehicleCamera();
  const handleSetIndicator = (mode: IndicatorMode) => engineRef.current?.setVehicleIndicator(mode);
  const handleUpdateTuning = (patch: Partial<VehicleTuningState>) =>
    engineRef.current?.updateVehicleTuning(patch);
  const handleRepairVehicle = () => engineRef.current?.repairActiveVehicle();
  const handleSelectShowroomVehicle = (modelId: DealershipVehicleType) =>
    engineRef.current?.selectShowroomVehicle(modelId);
  const handleSelectShowroomVersion = (idx: number) =>
    engineRef.current?.selectShowroomVersion(idx);
  const handleSelectShowroomPaint = (hex: number) =>
    engineRef.current?.selectShowroomPaint(hex);
  const handleSelectShowroomRim = (hex: number, style: RimStyle) =>
    engineRef.current?.selectShowroomRim(hex, style);
  const handleSelectShowroomSpoiler = (spoiler: SpoilerStyle) =>
    engineRef.current?.selectShowroomSpoiler(spoiler);
  const handleSelectShowroomBumper = (bumper: BumperStyle) =>
    engineRef.current?.selectShowroomBumper(bumper);
  const handleSelectShowroomPlateText = (text: string) =>
    engineRef.current?.selectShowroomPlateText(text);
  const handleSelectShowroomPlateStyle = (style: LicensePlateStyle) =>
    engineRef.current?.selectShowroomPlateStyle(style);
  const handleBuyShowroomFree = () => engineRef.current?.buyShowroomVehicleFree();
  const handleExitShowroom = () => engineRef.current?.exitShowroom();
  const handleSpawnProperty = (type: PropertyType, plotId?: number) =>
    engineRef.current?.spawnProperty(type, plotId);
  const handleSelectPlot = (plotId: number) => engineRef.current?.selectPropertyPlot(plotId);
  const handleBuyPlot = (plotId: number) => engineRef.current?.buyPropertyPlot(plotId);
  const handleToggleGate = (plotId?: number) => engineRef.current?.togglePropertyGate(plotId);
  const handleEnterProperty = () => engineRef.current?.enterCurrentProperty();
  const handleClearProperty = () => engineRef.current?.clearProperty();
  const handleClosePropertyMenu = () => engineRef.current?.closePropertyMenu();
  const handleOpenRaceTrack = () => engineRef.current?.openRaceMenu();
  const handleSelectRaceCar = (carId: PrototypeVehicleType) => engineRef.current?.selectRaceCar(carId);
  const handleStartRace = (mode: 'ai' | 'solo', carId: PrototypeVehicleType) =>
    engineRef.current?.startRace(mode, carId);
  const handleExitRace = () => engineRef.current?.exitRace();
  const handleTouchInput = useCallback((patch: MobileTouchInputPatch) => {
    engineRef.current?.setTouchInput(patch);
  }, []);
  const handleTouchLookDelta = useCallback((dx: number, dy: number, sens: number) => {
    engineRef.current?.addTouchLookDelta(dx, dy, sens);
  }, []);
  const handleTouchLookActive = useCallback((active: boolean) => {
    engineRef.current?.setTouchLooking(active);
  }, []);
  const handleTouchInteract = useCallback(() => engineRef.current?.triggerInteract(), []);
  const handleTouchSecondaryInteract = useCallback(() => engineRef.current?.triggerSecondaryInteract(), []);
  const handleTouchJump = useCallback(() => engineRef.current?.triggerJump(), []);
  const handleTouchHorn = useCallback(() => engineRef.current?.triggerHorn(), []);
  const handleToggleShop = () => engineRef.current?.toggleShopMenu();
  const handleBuyShopItem = (itemId: string) => engineRef.current?.buyShopItem(itemId);
  const handleCloseShop = () => engineRef.current?.closeShopMenu();

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0b0e14]"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Dedicated WebGL mount isolated from React HUD updates */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Always-visible compact top-left live FPS & Draw Calls counter (updated via DOM refs, zero React re-renders) */}
      <div
        className="pointer-events-none fixed top-1.5 left-2 z-50 flex items-center gap-2 px-2 py-0.5 border border-white/15 font-mono-num text-[11px] font-semibold"
        style={{ backgroundColor: 'rgba(10, 14, 20, 0.84)' }}
      >
        <span ref={fpsRef} className="text-emerald-400">60 FPS</span>
        <span className="text-white/30">·</span>
        <span ref={drawCallsRef} className="text-amber-300">0 DC</span>
      </div>

      {/* Friendly fallback UI if WebGL fails to launch */}
      {launchError && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b0e14] text-center px-6">
          <h1 className="font-display text-3xl font-bold text-white">KL Heat Couldn&apos;t Start Graphics</h1>
          <p className="mt-3 max-w-md text-sm text-slate-300 leading-relaxed">{launchError}</p>
          <p className="mt-1 text-xs text-slate-400">
            Make sure hardware acceleration is enabled in your browser and reload the page.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 px-6 py-2.5 bg-red-600 hover:bg-red-500 text-amber-200 font-semibold text-sm border border-amber-400/50 cursor-pointer"
          >
            Reload Game
          </button>
        </div>
      )}

      {/* Title overlay framed over live sweeping Kuala Lumpur skyline */}
      {!launchError && hud.phase === 'title' && (
        <div
          className="fixed inset-0 z-20 flex flex-col items-center justify-center text-center px-6"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,12,20,0.22) 0%, rgba(8,12,20,0.38) 60%, rgba(8,12,20,0.72) 100%)',
          }}
        >
          <div className="text-sm font-semibold tracking-widest text-red-400">
            恭喜发财 · Greater Kuala Lumpur Festive Edition
          </div>
          <h1 className="font-display text-6xl md:text-8xl font-extrabold tracking-tight leading-none text-white mt-2">
            KL Heat
          </h1>
          <div className="font-display text-2xl md:text-3xl font-bold tracking-wide text-amber-400 mt-1.5">
            (Chinese New Year 2027)
          </div>
          <p className="mt-4 max-w-xl text-sm text-slate-200/90 leading-relaxed">
            Explore red-lantern streets, Choi Shen statues across every Taman-Taman Perumahan,
            grand expanded malls with CNY 2027 sales, Petronas Twin Towers, Merdeka 118, MRT/LRT lines,
            free vehicle tuning garage, and festive music.
          </p>

          <button
            type="button"
            onClick={handlePlay}
            className="mt-8 px-10 py-3.5 bg-red-600 hover:bg-red-500 text-amber-200 font-semibold text-base tracking-wide border border-amber-400/50 transition-colors cursor-pointer"
          >
            Play
          </button>

          <div className="mt-6 text-xs text-slate-200/75">
            WASD Move &amp; Drive · Click Shoot · F Enter Mall / Car · O Settings · B Bird&apos;s Eye · Tab Map · G Garage
          </div>
        </div>
      )}

      {/* Persistent Minimal Menu Bar & Active HUD */}
      {hud.phase !== 'title' && (
        <>
          <MenuBar
            hud={hud}
            cashRef={cashRef}
            settingsOpen={settingsOpen}
            onToggleSettings={() => setSettingsOpen((prev) => !prev)}
          />
          {!hud.showroomState && !hud.propertyMenuOpen && hud.raceState?.status !== 'menu' && (
            <GameHud
              hud={hud}
              radarRef={radarRef}
              speedRef={speedRef}
              hpBarRef={hpBarRef}
              armorBarRef={armorBarRef}
              posRef={posRef}
              onSelectWeapon={handleSelectWeapon}
              onRespawn={handleRespawn}
              onExitInterior={handleExitInterior}
              onExitTransit={handleExitTransit}
              onSetTransitCamera={handleSetTransitCamera}
              onExitBirdsEye={handleToggleBirdsEye}
              onCancelMission={handleCancelMission}
              onToggleVehicleCamera={handleToggleVehicleCamera}
              onSetIndicator={handleSetIndicator}
              onToggleGarage={() => setGarageOpen((prev) => !prev)}
              onToggleShop={handleToggleShop}
              onTogglePhone={() => {
                setPhoneDockedMin(false);
                setPhoneOpen((prev) => !prev);
              }}
              phoneOpen={phoneOpen}
              onJumpToNyeCountdown={handleJumpToNyeCountdown}
              onTriggerNyeMidnight={handleTriggerNyeMidnight}
            />
          )}
          {hud.phase === 'playing' && !hud.showroomState && !hud.propertyMenuOpen && hud.raceState?.status !== 'menu' && (
            <PhoneGpsWidget
              hud={hud}
              radarRef={radarRef}
              phoneOpen={phoneOpen}
              dockedMinimized={phoneDockedMin}
              onTogglePhoneOpen={() => setPhoneOpen((prev) => !prev)}
              onClosePhone={() => setPhoneOpen(false)}
              onSetDockedMinimized={setPhoneDockedMin}
              onUpdateTraffic={handleUpdateTraffic}
              onSetTimeHour={handleSetTimeHour}
              onSetMasterVolume={handleSetMasterVolume}
              onToggleMute={handleToggleMute}
              onSetGraphicsQuality={handleSetGraphicsQuality}
              onUpdateGraphics={handleUpdateGraphics}
              onTeleport={handleTeleport}
              touchMode={touchMode}
              touchLookSensitivity={touchLookSensitivity}
              touchControlsActive={touchControlsActive}
              onSetTouchMode={handleSetTouchMode}
              onSetTouchLookSensitivity={handleSetTouchLookSensitivity}
            />
          )}
        </>
      )}

      {/* Tabbed In-Game Settings Modal */}
      {settingsOpen && hud.phase !== 'title' && (
        <SettingsModal
          hud={hud}
          onClose={() => setSettingsOpen(false)}
          onSetGraphicsQuality={handleSetGraphicsQuality}
          onUpdateGraphics={handleUpdateGraphics}
          onSetTrafficMode={handleSetTrafficMode}
          onUpdateTraffic={handleUpdateTraffic}
          onSpawnVehicle={handleSpawnVehicle}
          onStartMission={handleStartMission}
          onCancelMission={handleCancelMission}
          onTeleport={handleTeleport}
          onEnterInterior={handleEnterInterior}
          onExitInterior={handleExitInterior}
          onBoardTransit={handleBoardTransit}
          onEnterStation={handleEnterStation}
          onExitTransit={handleExitTransit}
          onSetWeather={handleSetWeather}
          onToggleTimelapse={handleToggleTimelapse}
          onSetTimelapseSpeed={handleSetTimelapseSpeed}
          onSetTimeHour={handleSetTimeHour}
          onToggleFireworks={handleToggleFireworks}
          onLaunchMidnightFireworks={handleLaunchMidnightFireworks}
          onToggleBirdsEye={handleToggleBirdsEye}
          onOpenMap={() => setMapOpen(true)}
          onOpenGarage={() => setGarageOpen(true)}
          onOpenPropertyPlot={() => engineRef.current?.openPropertyMenu()}
          onOpenRaceTrack={handleOpenRaceTrack}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onMaxWanted={handleMaxWanted}
          onClearWanted={handleClearWanted}
          onResetWorld={handleResetWorld}
        />
      )}

      {/* Right-docked Free Vehicle Tuning Garage */}
      {garageOpen && hud.phase === 'playing' && !hud.showroomState && (
        <TuningGarageModal
          vehicleName={hud.vehicleName}
          vehicleCrashes={hud.vehicleCrashes}
          vehicleHealth={hud.vehicleHealth}
          tuning={hud.vehicleTuning}
          onUpdate={handleUpdateTuning}
          onRepair={handleRepairVehicle}
          onClose={() => setGarageOpen(false)}
        />
      )}

      {/* Interactive Dealership Showroom Configurator (Oprus Showroom & Rahmah Auto) */}
      {hud.showroomState && hud.phase === 'playing' && (
        <DealershipModal
          state={hud.showroomState}
          onSelectVehicle={handleSelectShowroomVehicle}
          onSelectVersion={handleSelectShowroomVersion}
          onSelectPaint={handleSelectShowroomPaint}
          onSelectRim={handleSelectShowroomRim}
          onSelectSpoiler={handleSelectShowroomSpoiler}
          onSelectBumper={handleSelectShowroomBumper}
          onSelectPlateText={handleSelectShowroomPlateText}
          onSelectPlateStyle={handleSelectShowroomPlateStyle}
          onBuyFree={handleBuyShowroomFree}
          onExit={handleExitShowroom}
        />
      )}

      {/* Right-docked Custom Property Plot Builder */}
      {hud.propertyMenuOpen && hud.phase === 'playing' && !hud.showroomState && (
        <PropertyPlotModal
          activeProperty={hud.customProperty}
          propertyPlots={hud.propertyPlots}
          activePlotId={hud.activePlotId}
          cash={hud.cash}
          onSelectPlot={handleSelectPlot}
          onBuyPlot={handleBuyPlot}
          onToggleGate={handleToggleGate}
          onSpawn={handleSpawnProperty}
          onEnterInside={handleEnterProperty}
          onClear={handleClearProperty}
          onClose={handleClosePropertyMenu}
        />
      )}

      {/* Right-docked Festive Mall Shop Buy Menu */}
      {hud.shopMenuOpen && hud.activeShop && hud.phase === 'playing' && !hud.showroomState && !hud.propertyMenuOpen && (
        <ShopModal
          shop={hud.activeShop}
          cash={hud.cash}
          ownedItems={hud.ownedShopItems}
          onBuy={handleBuyShopItem}
          onClose={handleCloseShop}
        />
      )}

      {/* Background CNY 2027 YouTube Music Playlist (auto-plays after Play click) */}
      <YouTubeMusicPlayer
        active={hud.phase === 'playing'}
        muted={hud.muted}
        onToggleMute={handleToggleMute}
        onPlayingChange={handleRadioPlayingChange}
        inVehicle={hud.inVehicle}
        vehicleName={hud.vehicleName}
      />

      {/* Interactive Full-City Kuala Lumpur Map */}
      {mapOpen && hud.phase === 'playing' && (
        <CityMapModal
          radar={radarRef.current}
          onTeleport={handleTeleport}
          onBoardTransit={handleBoardTransit}
          onEnterStation={handleEnterStation}
          onToggleBirdsEye={handleToggleBirdsEye}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* KL CNY Circuit Prototype Race HUD & Selector */}
      {hud.raceState && hud.phase === 'playing' && (
        <RaceHud
          raceState={hud.raceState}
          onSelectCar={handleSelectRaceCar}
          onStartRace={handleStartRace}
          onExitRace={handleExitRace}
        />
      )}

      {/* Full Multi-Touch Mobile Controls + Free 360° Camera Drag + Portrait Prompt */}
      <MobileControls
        hud={hud}
        mode={touchMode}
        lookSensitivity={touchLookSensitivity}
        phoneOpen={phoneOpen}
        onInputChange={handleTouchInput}
        onLookDelta={handleTouchLookDelta}
        onLookActiveChange={handleTouchLookActive}
        onInteract={handleTouchInteract}
        onSecondaryInteract={handleTouchSecondaryInteract}
        onJump={handleTouchJump}
        onHorn={handleTouchHorn}
        onTogglePhone={() => {
          setPhoneDockedMin(false);
          setPhoneOpen((prev) => !prev);
        }}
        onTouchEnabledChange={setTouchControlsActive}
      />
    </div>
  );
}
