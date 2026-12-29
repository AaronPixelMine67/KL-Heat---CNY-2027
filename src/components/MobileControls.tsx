import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CarFront,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Flame,
  Smartphone,
  TrainFront,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface MobileControlsProps {
  hud: HudSnapshot;
  forceShow?: boolean;
  onInputChange: (patch: Partial<{ gas: boolean; brake: boolean; left: boolean; right: boolean; nitro: boolean }>) => void;
  onInteract: () => void;
}

export function MobileControls({ hud, forceShow = false, onInputChange, onInteract }: MobileControlsProps) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [dismissRotate, setDismissRotate] = useState(false);

  useEffect(() => {
    const check = () => {
      const coarse =
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          navigator.maxTouchPoints > 0 ||
          window.innerWidth <= 920);
      setIsTouchDevice(coarse);
      setIsPortrait(window.innerHeight > window.innerWidth && window.innerWidth <= 768);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (hud.phase !== 'playing' || hud.showroomState || hud.propertyMenuOpen) return null;
  if (!isTouchDevice && !forceShow) return null;

  const bindHold = (field: 'gas' | 'brake' | 'left' | 'right' | 'nitro') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore capture errors
      }
      onInputChange({ [field]: true });
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onInputChange({ [field]: false });
    },
    onPointerCancel: () => onInputChange({ [field]: false }),
    onPointerLeave: () => onInputChange({ [field]: false }),
  });

  // Determine dynamic contextual Enter / Exit icon & short label
  const prompt = hud.enterPrompt ?? '';
  const hasTrainPrompt = /train|station|monorail|lrt/i.test(prompt) || !!hud.transitRide || !!hud.insideStationName;
  const hasExitPrompt = /exit/i.test(prompt) || !!hud.insideInterior;
  const hasEnterPrompt = !!hud.enterPrompt;
  const hasCarPrompt = !!hud.nearbyVehiclePrompt || hud.inVehicle;

  const shortActionLabel = hud.transitRide
    ? 'Exit Train'
    : hud.insideInterior && hud.activeShop && !hud.inVehicle && !/exit|lift/i.test(prompt)
      ? 'Shop Item'
      : hud.insideInterior && !hud.inVehicle
        ? 'Exit Bldg'
      : hud.inVehicle
        ? /park/i.test(prompt)
          ? 'Park B1'
          : 'Exit Car'
        : hasTrainPrompt
          ? 'Board Train'
          : /house|plot|property/i.test(prompt)
            ? 'House Plot'
            : /showroom|rahmah|oprus/i.test(prompt)
              ? 'Showroom'
              : /mall|plaza|suria|pavilion|berjaya|trx|low yat|sungei|petaling|deck/i.test(prompt)
                ? 'Enter Mall'
                : hasEnterPrompt
                  ? 'Enter'
                  : 'Car';

  return (
    <>
      {/* Phone Portrait Mode Rotate Prompt */}
      {isPortrait && !dismissRotate && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'rgba(8, 12, 20, 0.96)' }}
        >
          <div className="w-16 h-16 rounded-2xl border border-amber-400/50 bg-red-600/20 flex items-center justify-center mb-4">
            <Smartphone className="w-9 h-9 text-amber-300 -rotate-90" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">Rotate to Landscape Mode</h2>
          <p className="mt-2 max-w-xs text-sm text-slate-300 leading-relaxed">
            For the best Kuala Lumpur driving, racing, and touch-control experience, please turn your phone sideways.
          </p>
          <button
            type="button"
            onClick={() => setDismissRotate(true)}
            className="mt-6 px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Continue Anyway
          </button>
        </div>
      )}

      {/* Touch Steering Cluster (Bottom Left) */}
      <div className="fixed bottom-4 left-4 z-30 flex items-center gap-2.5 select-none touch-none">
        <button
          type="button"
          aria-label="Steer Left"
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-white/25 flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)' }}
          {...bindHold('left')}
        >
          <ArrowLeft className="w-7 h-7" />
        </button>
        <button
          type="button"
          aria-label="Steer Right"
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-white/25 flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)' }}
          {...bindHold('right')}
        >
          <ArrowRight className="w-7 h-7" />
        </button>
      </div>

      {/* Touch Pedals & Context Action Cluster (Bottom Right) */}
      <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2.5 select-none touch-none">
        {/* Contextual Action Row: Enter Car + Enter Building/House/Train/Mall */}
        <div className="flex items-center gap-2">
          {(hasEnterPrompt || hasTrainPrompt || hasExitPrompt) && (
            <button
              type="button"
              onClick={onInteract}
              className="h-11 px-3.5 rounded-xl border border-amber-400/60 flex items-center gap-1.5 text-amber-200 text-xs font-bold active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(127, 29, 29, 0.88)' }}
            >
              {hasTrainPrompt ? (
                <TrainFront className="w-4 h-4 shrink-0" />
              ) : hasExitPrompt ? (
                <DoorOpen className="w-4 h-4 shrink-0" />
              ) : (
                <Building2 className="w-4 h-4 shrink-0" />
              )}
              <span>{shortActionLabel}</span>
            </button>
          )}

          {(hasCarPrompt || (!hasEnterPrompt && !hasTrainPrompt)) && (
            <button
              type="button"
              aria-label={hud.inVehicle ? 'Exit Car' : 'Enter Car'}
              onClick={onInteract}
              className="w-12 h-12 rounded-full border border-sky-300/60 flex items-center justify-center text-sky-200 active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.8)' }}
            >
              <CarFront className="w-6 h-6" />
            </button>
          )}

          {/* Nitro Boost Button */}
          <button
            type="button"
            aria-label="Nitro Boost"
            className="w-12 h-12 rounded-full border border-amber-400/70 flex items-center justify-center text-amber-300 active:scale-95 transition-transform cursor-pointer"
            style={{ backgroundColor: 'rgba(180, 83, 9, 0.8)' }}
            {...bindHold('nitro')}
          >
            <Flame className="w-6 h-6" />
          </button>
        </div>

        {/* Brake (Stop) + Gas Pedals */}
        <div className="flex items-end gap-2.5">
          <button
            type="button"
            aria-label="Stop / Brake"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-red-400/60 flex flex-col items-center justify-center text-red-100 active:scale-95 transition-transform cursor-pointer"
            style={{ backgroundColor: 'rgba(153, 27, 27, 0.78)' }}
            {...bindHold('brake')}
          >
            <ChevronDown className="w-6 h-6" />
            <span className="text-[9px] font-bold tracking-wider uppercase">Stop</span>
          </button>
          <button
            type="button"
            aria-label="Gas / Accelerate"
            className="w-16 h-20 sm:w-18 sm:h-24 rounded-xl border border-emerald-300/70 flex flex-col items-center justify-center text-emerald-50 active:scale-95 transition-transform cursor-pointer"
            style={{ backgroundColor: 'rgba(6, 95, 70, 0.82)' }}
            {...bindHold('gas')}
          >
            <ChevronUp className="w-7 h-7" />
            <span className="text-[10px] font-bold tracking-wider uppercase">Gas</span>
          </button>
        </div>
      </div>
    </>
  );
}
