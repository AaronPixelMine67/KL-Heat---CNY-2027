import { Flag, Gauge, Play, RotateCcw, Timer, Trophy, X } from 'lucide-react';
import { PROTOTYPE_CARS } from '../game/raceTrack';
import type { PrototypeVehicleType, RaceState } from '../game/types';

interface RaceHudProps {
  raceState: RaceState;
  onSelectCar: (carId: PrototypeVehicleType) => void;
  onStartRace: (mode: 'ai' | 'solo', carId: PrototypeVehicleType) => void;
  onExitRace: () => void;
}

function formatMs(ms: number): string {
  const totalSec = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((totalSec * 10) % 10);
  return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function RaceHud({ raceState, onSelectCar, onStartRace, onExitRace }: RaceHudProps) {
  if (raceState.status === 'menu') {
    return (
      <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
        {/* Minimal Floating Header (Top) */}
        <div className="flex items-start justify-between gap-4">
          <div
            className="pointer-events-auto px-4 py-2.5 border border-amber-400/40"
            style={{ backgroundColor: 'rgba(10, 14, 22, 0.86)' }}
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-400">
              KL CNY Circuit 2029 · 恭喜发财 Grand Prix
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white leading-tight">
              Malaysia National Prototypes
            </h2>
            <div className="text-[10px] text-slate-300 mt-0.5">
              Drag anywhere to orbit · All 3 cars spinning live in 3D
            </div>
          </div>

          <button
            type="button"
            onClick={onExitRace}
            className="pointer-events-auto p-2 border border-white/20 text-slate-200 hover:text-white hover:border-white/50 cursor-pointer shrink-0"
            style={{ backgroundColor: 'rgba(10, 14, 22, 0.86)' }}
            aria-label="Close Race Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sleek Unified Bottom Dock — keeps the entire center 3D viewport wide open */}
        <div
          className="pointer-events-auto mx-auto w-full max-w-4xl border border-amber-400/40 p-2.5 sm:p-3 shadow-2xl"
          style={{ backgroundColor: 'rgba(9, 13, 21, 0.92)' }}
        >
          <div className="grid grid-cols-3 gap-2">
            {PROTOTYPE_CARS.map((car) => {
              const selected = raceState.selectedCar === car.id;
              const hexStr = `#${car.defaultPaintHex.toString(16).padStart(6, '0')}`;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => onSelectCar(car.id)}
                  className={`text-left px-2.5 py-2 sm:px-3 sm:py-2.5 border transition-colors cursor-pointer flex flex-col gap-1 ${
                    selected
                      ? 'border-amber-400 bg-red-600/25'
                      : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.09]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                      {car.brand}
                    </span>
                    <span
                      className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                      style={{ backgroundColor: hexStr }}
                    />
                  </div>
                  <div className="font-display text-xs sm:text-sm font-bold text-white leading-tight truncate">
                    {car.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono-num text-slate-300">
                    <span>
                      <strong className="text-white">{car.powerHp}</strong> HP
                    </span>
                    <span className="hidden sm:inline">
                      <strong className="text-white">{car.topSpeedKmh}</strong> km/h
                    </span>
                    <span className="hidden md:inline text-emerald-300">
                      {car.accel0To100}
                    </span>
                    <span className="hidden md:inline text-sky-300">
                      Grip {car.handlingScore}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={onExitRace}
              className="px-3.5 py-2 text-[11px] font-semibold text-slate-300 hover:text-white border border-white/15 bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              Back to City
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onStartRace('solo', raceState.selectedCar)}
                className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-[11px] font-bold text-sky-100 bg-sky-700 hover:bg-sky-600 border border-sky-400/50 cursor-pointer"
              >
                <Timer className="w-3.5 h-3.5" />
                <span>Solo (3 Laps)</span>
              </button>
              <button
                type="button"
                onClick={() => onStartRace('ai', raceState.selectedCar)}
                className="flex items-center gap-1.5 px-4 sm:px-5 py-2 text-[11px] font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 border border-amber-200 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Race vs AI (3 Laps)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (raceState.status === 'finished') {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(6, 10, 18, 0.8)' }}
      >
        <div
          className="w-full max-w-md border border-amber-400/45 p-6 shadow-2xl"
          style={{ backgroundColor: 'rgba(11, 15, 24, 0.98)' }}
        >
          <div className="flex items-center gap-2.5 text-amber-300 mb-1">
            <Trophy className="w-6 h-6" />
            <span className="text-xs font-bold uppercase tracking-widest">Checkered Flag</span>
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            {raceState.mode === 'ai' ? `Finished P${raceState.position}` : 'Time Trial Complete'}
          </h2>
          <div className="grid grid-cols-2 gap-3 mt-4 p-3 bg-white/[0.04] border border-white/10 font-mono-num">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Total Time</div>
              <div className="text-lg font-bold text-white">{formatMs(raceState.raceTimeMs)}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Best Lap</div>
              <div className="text-lg font-bold text-emerald-300">
                {raceState.bestLapMs ? formatMs(raceState.bestLapMs) : '—'}
              </div>
            </div>
          </div>

          {raceState.standings.length > 0 && (
            <div className="mt-4 border border-white/10 divide-y divide-white/10">
              {raceState.standings.map((s, idx) => (
                <div
                  key={`${s.carId}-${idx}`}
                  className={`flex items-center justify-between px-3 py-2 text-xs ${
                    s.isPlayer ? 'bg-red-600/20 text-amber-200 font-bold' : 'text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num w-5">P{idx + 1}</span>
                    <span>{s.name}</span>
                  </div>
                  <span className="font-mono-num">
                    {s.finishTimeMs ? formatMs(s.finishTimeMs) : `Lap ${s.lap}`}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2.5 mt-5">
            <button
              type="button"
              onClick={() => onStartRace(raceState.mode, raceState.selectedCar)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Race Again</span>
            </button>
            <button
              type="button"
              onClick={onExitRace}
              className="flex-1 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer"
            >
              Back to City
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Live Top-Center Race Telemetry Bar */}
      <div
        className="fixed top-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-4 px-4 py-2 border border-amber-400/40 text-white"
        style={{ backgroundColor: 'rgba(10, 14, 22, 0.88)' }}
      >
        {raceState.mode === 'ai' && (
          <div className="flex items-baseline gap-1 font-mono-num">
            <span className="text-[10px] text-slate-400">POS</span>
            <span className="text-lg font-extrabold text-amber-300">{raceState.position}</span>
            <span className="text-xs text-slate-400">/{raceState.totalCars}</span>
          </div>
        )}
        <div className="flex items-baseline gap-1 font-mono-num">
          <Flag className="w-3.5 h-3.5 text-red-400 mr-0.5 self-center" />
          <span className="text-lg font-extrabold text-white">{raceState.lap}</span>
          <span className="text-xs text-slate-400">/{raceState.totalLaps}</span>
        </div>
        <div className="flex items-center gap-1.5 font-mono-num text-sm">
          <Gauge className="w-3.5 h-3.5 text-sky-300" />
          <span className="text-sky-200 font-bold">{formatMs(raceState.raceTimeMs)}</span>
        </div>
        {raceState.bestLapMs && (
          <div className="hidden sm:flex items-center gap-1 font-mono-num text-xs text-emerald-300">
            <span>BEST</span>
            <span className="font-bold">{formatMs(raceState.bestLapMs)}</span>
          </div>
        )}
        <button
          type="button"
          onClick={onExitRace}
          className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-white/10 hover:bg-red-600/80 border border-white/15 cursor-pointer"
        >
          Exit
        </button>
      </div>

      {/* Countdown Overlay */}
      {raceState.status === 'countdown' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="font-display text-8xl sm:text-9xl font-black text-amber-300 drop-shadow-2xl">
            {raceState.countdownVal > 0 ? raceState.countdownVal : 'GO!'}
          </div>
        </div>
      )}

      {/* Wrong-Way Alert */}
      {raceState.wrongWay && (
        <div
          className="fixed top-28 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 border border-red-400 text-red-200 text-xs font-extrabold uppercase tracking-widest pointer-events-none"
          style={{ backgroundColor: 'rgba(127, 29, 29, 0.92)' }}
        >
          Wrong Way — Turn Around
        </div>
      )}
    </>
  );
}
