import { AlertTriangle, Camera, ChevronLeft, ChevronRight, DoorOpen, Eye, Flag, RotateCcw, ShoppingBag, Smartphone, Sparkles, TrainFront, Wrench, X } from 'lucide-react';
import { RadarMinimap } from './RadarMinimap';
import { WEAPONS, type HudSnapshot, type IndicatorMode, type RadarSnapshot, type TransitCameraMode, type WeaponId } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  radarRef: React.MutableRefObject<RadarSnapshot | null>;
  speedRef: React.RefObject<HTMLSpanElement | null>;
  hpBarRef: React.RefObject<HTMLDivElement | null>;
  armorBarRef: React.RefObject<HTMLDivElement | null>;
  posRef: React.RefObject<HTMLSpanElement | null>;
  onSelectWeapon: (w: WeaponId) => void;
  onRespawn: () => void;
  onExitInterior: () => void;
  onExitTransit: () => void;
  onSetTransitCamera: (mode: TransitCameraMode) => void;
  onExitBirdsEye: () => void;
  onCancelMission: () => void;
  onToggleVehicleCamera: () => void;
  onSetIndicator: (mode: IndicatorMode) => void;
  onToggleGarage: () => void;
  onToggleShop: () => void;
  onTogglePhone: () => void;
  phoneOpen: boolean;
  onJumpToNyeCountdown: () => void;
  onTriggerNyeMidnight: () => void;
}

export function GameHud({
  hud,
  radarRef,
  speedRef,
  hpBarRef,
  armorBarRef,
  posRef,
  onSelectWeapon,
  onRespawn,
  onExitInterior,
  onExitTransit,
  onSetTransitCamera,
  onExitBirdsEye,
  onCancelMission,
  onToggleVehicleCamera,
  onSetIndicator,
  onToggleGarage,
  onToggleShop,
  onTogglePhone,
  phoneOpen,
  onJumpToNyeCountdown,
  onTriggerNyeMidnight,
}: GameHudProps) {
  const showCrosshair = hud.phase === 'playing' && !hud.paused && !hud.birdsEye && !hud.transitRide && hud.weapon !== 'none';
  const leftLit = (hud.vehicleIndicator === 'left' || hud.vehicleIndicator === 'hazard') && hud.vehicleBlinkOn;
  const rightLit = (hud.vehicleIndicator === 'right' || hud.vehicleIndicator === 'hazard') && hud.vehicleBlinkOn;
  const hazardLit = hud.vehicleIndicator === 'hazard' && hud.vehicleBlinkOn;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between pt-16 pb-5 px-5">
      {/* Subtle Center Crosshair (only during active play, hidden in Bird's-Eye) */}
      {showCrosshair && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="relative w-5 h-5">
            <span className="absolute left-1/2 top-0 -translate-x-1/2 w-[1.5px] h-1.5 bg-white/80" />
            <span className="absolute left-1/2 bottom-0 -translate-x-1/2 w-[1.5px] h-1.5 bg-white/80" />
            <span className="absolute top-1/2 left-0 -translate-y-1/2 h-[1.5px] w-1.5 bg-white/80" />
            <span className="absolute top-1/2 right-0 -translate-y-1/2 h-[1.5px] w-1.5 bg-white/80" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[2px] h-[2px] bg-amber-400 rounded-full" />
          </div>
        </div>
      )}

      {/* Top Row: Active Mission Tracker (left) + Wanted / Banner Alerts (right) */}
      <div className="flex items-start justify-between gap-4">
        {/* Left: NYE 2027 Event Bar, Active Mission Card & Interior Location Bar */}
        <div className="flex flex-col items-start gap-2 pointer-events-auto">
          {!hud.birdsEye && !hud.insideInterior && !hud.transitRide && hud.nyeEvent && (
            <div
              className="flex items-center gap-2 px-3 py-1.5 border border-amber-400/60 text-white"
              style={{ backgroundColor: 'rgba(69, 10, 10, 0.9)' }}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-bold tracking-wider uppercase text-amber-300">
                  {hud.nyeEvent.isMidnight ? '恭喜发财 · 新年快乐!' : 'CNY 2027 Festival'}
                </span>
                <span className="text-[11px] text-amber-100/90">
                  KL Football Field · Lion Dance &amp; Bazaar
                </span>
              </div>
              <button
                type="button"
                onClick={onJumpToNyeCountdown}
                className="px-2 py-1 bg-red-600/95 hover:bg-red-500 text-amber-100 text-[10px] font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
              >
                Visit Field
              </button>
              <button
                type="button"
                onClick={onTriggerNyeMidnight}
                className="px-2 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
              >
                CNY Fireworks
              </button>
            </div>
          )}

          {hud.activeMission && (
            <div
              className="w-64 px-3.5 py-2.5 border border-amber-400/40"
              style={{ backgroundColor: 'rgba(10, 14, 20, 0.88)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-display font-bold tracking-wide text-amber-300 uppercase">
                  <Flag className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{hud.activeMission.title}</span>
                </div>
                <button
                  type="button"
                  onClick={onCancelMission}
                  className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Cancel mission"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="mt-1 text-xs text-slate-100 leading-snug">
                {hud.activeMission.objective}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <div className="flex-1 h-1 bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{
                      width: `${Math.min(100, (hud.activeMission.progress / hud.activeMission.goal) * 100)}%`,
                    }}
                  />
                </div>
                <span className="font-mono-num text-emerald-400 font-semibold whitespace-nowrap">
                  RM {hud.activeMission.reward.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {hud.insideInterior && !hud.birdsEye && (
            <div
              className="flex items-center gap-3 px-3.5 py-2 border border-sky-400/35"
              style={{ backgroundColor: 'rgba(10, 14, 20, 0.88)' }}
            >
              <span className="text-xs font-semibold text-white">{hud.interiorLabel}</span>
              {hud.activeShop && (
                <button
                  type="button"
                  onClick={onToggleShop}
                  className="flex items-center gap-1 px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>Shop</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitInterior}
                className="flex items-center gap-1 px-2.5 py-1 bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 text-[11px] font-semibold cursor-pointer"
              >
                <DoorOpen className="w-3 h-3" />
                <span>Exit</span>
              </button>
            </div>
          )}

          {hud.insideStationName && !hud.birdsEye && !hud.transitRide && (
            <div
              className="flex items-center gap-3 px-3.5 py-2 border border-amber-400/40"
              style={{ backgroundColor: 'rgba(10, 14, 20, 0.9)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <TrainFront className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{hud.insideStationName}</span>
                <span className="text-[10px] text-amber-300 font-semibold uppercase tracking-wide">Underground</span>
              </div>
              <button
                type="button"
                onClick={onExitTransit}
                className="flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <DoorOpen className="w-3 h-3" />
                <span>Exit to Street</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Wanted Status & Crime Banner */}
        <div className="flex flex-col items-end gap-1.5">
          {hud.wantedStars > 0 && (
            <div className="text-xs font-display font-bold tracking-wider">
              <span className={hud.evading ? 'text-amber-300' : 'animate-siren-text'}>
                {hud.evading ? 'EVADING PDRM' : 'WANTED · PDRM PURSUIT'}
              </span>
            </div>
          )}
          {hud.crimeBanner && (
            <div
              className="px-3 py-1 text-xs font-medium text-amber-200 border border-amber-400/30"
              style={{ backgroundColor: 'rgba(20, 14, 10, 0.86)' }}
            >
              {hud.crimeBanner}
            </div>
          )}
        </div>
      </div>

      {/* Centered Mission Complete Toast or Paused Overlay */}
      {(hud.missionToast || hud.paused) && (
        <div className="self-center flex flex-col items-center gap-2">
          {hud.missionToast && (
            <div
              className="px-6 py-2.5 border border-emerald-400/50 text-sm font-semibold text-emerald-300 tracking-wide"
              style={{ backgroundColor: 'rgba(8, 18, 14, 0.92)' }}
            >
              {hud.missionToast}
            </div>
          )}
          {hud.paused && (
            <div
              className="px-8 py-4 border border-white/15 font-display text-4xl font-bold tracking-wider text-white"
              style={{ backgroundColor: 'rgba(10, 14, 20, 0.88)' }}
            >
              PAUSED
            </div>
          )}
        </div>
      )}

      {/* Bottom Row: Bird's-Eye Bar OR Standard Radar / Weapons / Speedometer */}
      {hud.birdsEye ? (
        <div className="flex items-end justify-center">
          <div
            className="pointer-events-auto flex items-center gap-4 px-5 py-2.5 border border-amber-400/40"
            style={{ backgroundColor: 'rgba(10, 14, 20, 0.9)' }}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 whitespace-nowrap">
              <Eye className="w-4 h-4" />
              <span>Bird&apos;s-Eye View · Greater KL</span>
            </div>
            <span className="text-[11px] text-slate-300 whitespace-nowrap">
              WASD / Drag Pan · Scroll Zoom · Q/E Rotate · B Exit
            </span>
            <button
              type="button"
              onClick={onExitBirdsEye}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Return to Street
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-end justify-between gap-4">
          <RadarMinimap
            radarRef={radarRef}
            health={hud.health}
            maxHealth={hud.maxHealth}
            armor={hud.armor}
            maxArmor={hud.maxArmor}
            district={hud.district}
            hpBarRef={hpBarRef}
            armorBarRef={armorBarRef}
            posRef={posRef}
          />

          {/* Bottom-Center Context Prompt + Weapon Dock OR Transit Ride Bar */}
          {hud.transitRide ? (
            <div
              className="pointer-events-auto flex flex-col gap-1.5 px-4 py-2.5 border border-white/15 max-w-[92vw]"
              style={{
                backgroundColor: 'rgba(10, 14, 20, 0.92)',
                borderLeftWidth: 4,
                borderLeftColor: hud.transitRide.color,
              }}
            >
              <div className="flex items-center gap-4">
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <TrainFront className="w-4 h-4 shrink-0" style={{ color: hud.transitRide.color }} />
                    <span className="text-xs font-bold text-white whitespace-nowrap">
                      {hud.transitRide.lineName}
                    </span>
                    <span
                      className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap"
                      style={{
                        backgroundColor: 'rgba(132, 204, 22, 0.18)',
                        color: '#bef264',
                      }}
                    >
                      2-Car · Elevated
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300 whitespace-nowrap">
                    {hud.transitRide.stationName} → {hud.transitRide.nextStationName}
                  </div>
                </div>

                <div className="pl-3 border-l border-white/10 font-mono-num text-sm font-bold text-white whitespace-nowrap">
                  {hud.transitRide.stopped ? 'Boarding' : `${hud.transitRide.speedKmh} km/h`}
                </div>

                <button
                  type="button"
                  onClick={onExitTransit}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>Exit Train [F]</span>
                </button>
              </div>

              <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1">
                  {([
                    { id: 'exterior', label: 'Exterior' },
                    { id: 'interior', label: 'Interior' },
                    { id: 'driver', label: 'Driver Cab' },
                    { id: 'overhead', label: 'Chase' },
                  ] as const).map((cam) => {
                    const active = hud.transitRide!.cameraMode === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onSetTransitCamera(cam.id)}
                        className={`px-2.5 py-1 text-[10.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-lime-400 text-slate-950 border-lime-300'
                            : 'bg-white/[0.04] text-slate-200 border-white/15 hover:border-lime-400/60 hover:text-white'
                        }`}
                      >
                        {cam.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap">
                  [C] Switch View · Drag to Look
                </span>
              </div>

              {hud.transitRide.announcementEn && (
                <div className="pt-1.5 border-t border-white/10 text-[10.5px] leading-snug text-slate-200">
                  <span className="font-bold text-sky-400 mr-1.5">EN</span>
                  {hud.transitRide.announcementEn}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 pointer-events-auto">
              {(hud.enterPrompt || (hud.nearbyVehiclePrompt && !hud.inVehicle)) && (
                <button
                  type="button"
                  onClick={() => {
                    if (hud.activeShop && !hud.shopMenuOpen && hud.enterPrompt?.startsWith('Press E')) {
                      onToggleShop();
                    }
                  }}
                  className={`px-4 py-1.5 text-sm font-medium text-white border border-amber-400/45 ${
                    hud.activeShop && !hud.shopMenuOpen && hud.enterPrompt?.startsWith('Press E')
                      ? 'cursor-pointer hover:border-amber-300'
                      : 'pointer-events-none'
                  }`}
                  style={{ backgroundColor: 'rgba(10, 14, 20, 0.88)' }}
                >
                  {hud.enterPrompt || hud.nearbyVehiclePrompt}
                </button>
              )}

              <div
                className="flex items-center gap-1 p-1 border border-white/10"
                style={{ backgroundColor: 'rgba(10, 14, 20, 0.78)' }}
              >
                {(['none', 'pistol', 'rifle', 'rpg'] as WeaponId[]).map((wId) => {
                  const spec = WEAPONS[wId];
                  const active = hud.weapon === wId;
                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => onSelectWeapon(wId)}
                      className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? wId === 'none'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-amber-500 text-slate-950'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <span className="font-mono-num opacity-70">{spec.slot}</span>
                      <span>{spec.name}</span>
                    </button>
                  );
                })}
                <div className="px-3 py-1.5 font-mono-num text-xs text-slate-200 border-l border-white/10 whitespace-nowrap">
                  {hud.weapon === 'none' ? (
                    <span className="text-emerald-400">Safe</span>
                  ) : hud.reloading ? (
                    'Reloading'
                  ) : (
                    `${hud.ammo} / ${hud.maxAmmo}`
                  )}
                </div>
                <button
                  type="button"
                  onClick={onTogglePhone}
                  title="Smartphone GPS & Settings (P)"
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border-l border-white/10 cursor-pointer transition-colors whitespace-nowrap ${
                    phoneOpen
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-sky-300 hover:bg-sky-500/20'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>GPS</span>
                </button>
              </div>

              <div className="text-[11px] text-slate-200/80 whitespace-nowrap">
                0 No Gun · 1–3 Weapons · P Phone GPS · WASD Move/Drive · Q/E/X Signals · G Garage · C Cockpit · F Enter/Exit
              </div>
            </div>
          )}

          {/* Bottom-Right Vehicle Speedometer + 3-Crash Integrity + Cockpit Cam Toggle */}
          <div className="w-[196px] flex flex-col items-end pointer-events-auto">
            {hud.inVehicle && (
              <div
                className="w-full px-4 py-3 border border-white/12 text-right"
                style={{ backgroundColor: 'rgba(10, 14, 20, 0.88)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onToggleVehicleCamera}
                    className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-white/8 hover:bg-white/16 text-slate-200 border border-white/12 cursor-pointer whitespace-nowrap"
                    title="Cycle vehicle camera (C)"
                  >
                    <Camera className="w-3 h-3 text-amber-300" />
                    <span>
                      {hud.vehicleCamera === 'cockpit'
                        ? 'Cockpit'
                        : hud.vehicleCamera === 'far'
                          ? 'Wide'
                          : 'Chase'}
                    </span>
                  </button>
                  <div className="text-xs text-slate-200 font-medium truncate">{hud.vehicleName}</div>
                </div>

                <div className="flex items-baseline justify-end gap-1.5 mt-1.5">
                  <span className="px-1.5 py-0.5 text-[11px] font-mono-num font-bold bg-white/10 text-sky-300 border border-white/12 self-center">
                    {hud.gear === 0 ? 'R' : `D${hud.gear}`}
                  </span>
                  <span ref={speedRef} className="font-mono-num text-4xl font-bold leading-none text-white">
                    {hud.speedKmh}
                  </span>
                  <span className="text-xs font-medium text-amber-400">km/h</span>
                </div>

                {/* 10-Crash Explosion Integrity Bar (1–4 dented, 5–7 black smoke, 8–9 on fire, 10 explode) */}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-medium whitespace-nowrap ${
                      hud.vehicleCrashes >= 8
                        ? 'text-red-400'
                        : hud.vehicleCrashes >= 5
                          ? 'text-orange-400'
                          : 'text-slate-400'
                    }`}
                  >
                    Crashes {hud.vehicleCrashes}/10
                    {hud.vehicleCrashes >= 8
                      ? ' · Fire'
                      : hud.vehicleCrashes >= 5
                        ? ' · Smoke'
                        : ''}
                  </span>
                  <div className="flex items-center gap-[3px]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((slot) => {
                      const hit = hud.vehicleCrashes >= slot;
                      return (
                        <span
                          key={slot}
                          className="w-2 h-1.5"
                          style={{
                            backgroundColor: hit
                              ? slot >= 8
                                ? '#ef4444'
                                : slot >= 5
                                  ? '#f97316'
                                  : '#f59e0b'
                              : 'rgba(255, 255, 255, 0.16)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="mt-1.5 h-1 w-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${hud.vehicleHealth}%`,
                      backgroundColor: hud.vehicleHealth > 40 ? '#38bdf8' : '#ef4444',
                    }}
                  />
                </div>

                {/* Turn Signals, Emergency Hazard & Free Tuning Garage */}
                <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onSetIndicator('left')}
                    title="Left Signal (Q)"
                    className={`flex-1 h-7 flex items-center justify-center border cursor-pointer transition-colors ${
                      leftLit
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : hud.vehicleIndicator === 'left'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                          : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                    }`}
                    aria-label="Left turn signal"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetIndicator('hazard')}
                    title="Emergency Hazard Lights (X)"
                    className={`flex-1 h-7 flex items-center justify-center border cursor-pointer transition-colors ${
                      hazardLit
                        ? 'bg-red-500 text-white border-red-300'
                        : hud.vehicleIndicator === 'hazard'
                          ? 'bg-red-500/20 text-red-300 border-red-400/50'
                          : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                    }`}
                    aria-label="Hazard emergency lights"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetIndicator('right')}
                    title="Right Signal (E)"
                    className={`flex-1 h-7 flex items-center justify-center border cursor-pointer transition-colors ${
                      rightLit
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : hud.vehicleIndicator === 'right'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                          : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                    }`}
                    aria-label="Right turn signal"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onToggleGarage}
                    title="Free Tuning Garage (G)"
                    className="h-7 px-2 flex items-center justify-center border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 cursor-pointer"
                    aria-label="Open Tuning Garage"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wasted / Busted Respawn Screen */}
      {hud.phase === 'wasted' && (
        <div
          className="fixed inset-0 z-30 flex flex-col items-center justify-center pointer-events-auto"
          style={{ backgroundColor: 'rgba(10, 6, 8, 0.78)' }}
        >
          <div className="font-display text-7xl font-extrabold tracking-tight text-red-500">
            BUSTED
          </div>
          <div className="mt-2 text-base text-slate-200">
            {hud.bustedReason || 'Detained in Kuala Lumpur'}
          </div>

          <div className="mt-6 flex items-center gap-6 text-sm text-slate-300 font-mono-num">
            <span>Buildings Destroyed: {hud.stats.buildingsDestroyed}</span>
            <span aria-hidden="true">·</span>
            <span>Cars Stolen: {hud.stats.carsStolen}</span>
            <span aria-hidden="true">·</span>
            <span>Police Eliminated: {hud.stats.policeEliminated}</span>
          </div>

          <button
            type="button"
            onClick={onRespawn}
            className="mt-8 flex items-center gap-2 px-7 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Respawn at KLCC</span>
          </button>
        </div>
      )}
    </div>
  );
}
