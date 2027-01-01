import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CarFront,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Flame,
  Hand,
  Megaphone,
  Smartphone,
  Zap,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';

export type TouchControlsMode = 'auto' | 'on' | 'off';

export interface MobileTouchInputPatch {
  gas?: boolean;
  brake?: boolean;
  left?: boolean;
  right?: boolean;
  nitro?: boolean;
  handbrake?: boolean;
  sprint?: boolean;
  moveX?: number;
  moveY?: number;
}

interface MobileControlsProps {
  hud: HudSnapshot;
  mode: TouchControlsMode;
  lookSensitivity: number;
  phoneOpen: boolean;
  onInputChange: (patch: MobileTouchInputPatch) => void;
  onLookDelta: (dx: number, dy: number, sensitivity: number) => void;
  onLookActiveChange: (active: boolean) => void;
  onInteract: () => void;
  onSecondaryInteract: () => void;
  onJump: () => void;
  onHorn: () => void;
  onTogglePhone: () => void;
  onTouchEnabledChange?: (enabled: boolean) => void;
}

const JOY_RADIUS = 48;

export function MobileControls({
  hud,
  mode,
  lookSensitivity,
  phoneOpen,
  onInputChange,
  onLookDelta,
  onLookActiveChange,
  onInteract,
  onSecondaryInteract,
  onJump,
  onHorn,
  onTogglePhone,
  onTouchEnabledChange,
}: MobileControlsProps) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [dismissRotate, setDismissRotate] = useState(false);

  // Floating joystick visual state (left thumb on-foot)
  const [joyState, setJoyState] = useState<{
    active: boolean;
    baseX: number;
    baseY: number;
    knobX: number;
    knobY: number;
  }>({ active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0 });

  // Active pressed visuals for multi-touch buttons
  const [pressed, setPressed] = useState<Record<string, boolean>>({});

  // Independent touch.identifier refs so left joystick & right camera look never conflict!
  const joyTouchIdRef = useRef<number | null>(null);
  const joyBaseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookTouchIdRef = useRef<number | null>(null);
  const lookLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const btnTouchIdsRef = useRef<Record<string, number | null>>({});

  useEffect(() => {
    const check = () => {
      const coarse =
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          navigator.maxTouchPoints > 0);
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

  const enabled = mode === 'on' ? true : mode === 'off' ? false : isTouchDevice;

  useEffect(() => {
    onTouchEnabledChange?.(enabled);
  }, [enabled, onTouchEnabledChange]);

  // Reset all stuck inputs whenever controls hide or mode switches (on-foot <-> in-car)
  useEffect(() => {
    joyTouchIdRef.current = null;
    lookTouchIdRef.current = null;
    btnTouchIdsRef.current = {};
    setJoyState({ active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0 });
    setPressed({});
    onLookActiveChange(false);
    onInputChange({
      gas: false,
      brake: false,
      left: false,
      right: false,
      nitro: false,
      handbrake: false,
      sprint: false,
      moveX: 0,
      moveY: 0,
    });
  }, [enabled, hud.inVehicle, hud.phase]);

  if (hud.phase !== 'playing' || hud.showroomState || hud.propertyMenuOpen || !enabled) {
    return null;
  }

  // Helper to bind a hold button with strict touch.identifier tracking (works alongside joystick & look!)
  const bindHold = (
    key: 'gas' | 'brake' | 'left' | 'right' | 'nitro' | 'handbrake' | 'sprint',
  ) => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      const t = e.changedTouches[0];
      if (!t) return;
      btnTouchIdsRef.current[key] = t.identifier;
      setPressed((p) => (p[key] ? p : { ...p, [key]: true }));
      onInputChange({ [key]: true });
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      const activeId = btnTouchIdsRef.current[key];
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeId) {
          btnTouchIdsRef.current[key] = null;
          setPressed((p) => (p[key] ? { ...p, [key]: false } : p));
          onInputChange({ [key]: false });
          break;
        }
      }
    },
    onTouchCancel: (e: React.TouchEvent) => {
      e.stopPropagation();
      btnTouchIdsRef.current[key] = null;
      setPressed((p) => (p[key] ? { ...p, [key]: false } : p));
      onInputChange({ [key]: false });
    },
    // Desktop mouse fallback when user manually turns Touch Controls ON
    onMouseDown: (e: React.MouseEvent) => {
      e.stopPropagation();
      setPressed((p) => ({ ...p, [key]: true }));
      onInputChange({ [key]: true });
    },
    onMouseUp: (e: React.MouseEvent) => {
      e.stopPropagation();
      setPressed((p) => ({ ...p, [key]: false }));
      onInputChange({ [key]: false });
    },
    onMouseLeave: () => {
      if (pressed[key]) {
        setPressed((p) => ({ ...p, [key]: false }));
        onInputChange({ [key]: false });
      }
    },
  });

  // Tap action wrapper preventing accidental click bleed / text selection
  const bindTap = (fn: () => void) => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      fn();
    },
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!isTouchDevice) fn();
    },
  });

  // === LEFT-HALF FLOATING VIRTUAL JOYSTICK (ON-FOOT ONLY) ===
  const handleJoyStart = (e: React.TouchEvent) => {
    if (joyTouchIdRef.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
    joyTouchIdRef.current = t.identifier;
    joyBaseRef.current = { x: t.clientX, y: t.clientY };
    setJoyState({
      active: true,
      baseX: t.clientX,
      baseY: t.clientY,
      knobX: 0,
      knobY: 0,
    });
    onInputChange({ moveX: 0, moveY: 0 });
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    const id = joyTouchIdRef.current;
    if (id === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === id) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
        const rawDx = t.clientX - joyBaseRef.current.x;
        const rawDy = t.clientY - joyBaseRef.current.y;
        const dist = Math.hypot(rawDx, rawDy);
        const clamped = Math.min(JOY_RADIUS, dist);
        const angle = Math.atan2(rawDy, rawDx);
        const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
        const ky = dist > 0 ? Math.sin(angle) * clamped : 0;
        const nx = kx / JOY_RADIUS;
        const ny = -ky / JOY_RADIUS; // Up on screen = +moveY (forward)
        // Small deadzone for rock-steady idle
        const mag = Math.hypot(nx, ny);
        setJoyState((prev) => ({ ...prev, knobX: kx, knobY: ky }));
        onInputChange({
          moveX: mag < 0.08 ? 0 : nx,
          moveY: mag < 0.08 ? 0 : ny,
        });
        break;
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent) => {
    const id = joyTouchIdRef.current;
    if (id === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === id) {
        e.stopPropagation();
        joyTouchIdRef.current = null;
        setJoyState({ active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0 });
        onInputChange({ moveX: 0, moveY: 0 });
        break;
      }
    }
  };

  // === RIGHT-HALF INVISIBLE 360° CAMERA LOOK ZONE (ON-FOOT & IN-CAR ORBIT!) ===
  const handleLookStart = (e: React.TouchEvent) => {
    if (lookTouchIdRef.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
    lookTouchIdRef.current = t.identifier;
    lookLastRef.current = { x: t.clientX, y: t.clientY };
    onLookActiveChange(true);
  };

  const handleLookMove = (e: React.TouchEvent) => {
    const id = lookTouchIdRef.current;
    if (id === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === id) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
        const dx = t.clientX - lookLastRef.current.x;
        const dy = t.clientY - lookLastRef.current.y;
        lookLastRef.current = { x: t.clientX, y: t.clientY };
        onLookDelta(dx, dy, lookSensitivity);
        break;
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent) => {
    const id = lookTouchIdRef.current;
    if (id === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === id) {
        e.stopPropagation();
        lookTouchIdRef.current = null;
        onLookActiveChange(false);
        break;
      }
    }
  };

  const prompt = hud.enterPrompt ?? '';
  const hasGatePrompt = /gate|house|shop|interact|press e/i.test(prompt);
  const canInteractE = !hud.inVehicle && (hasGatePrompt || hud.district.includes('Kampung') || !!hud.activeShop);

  return (
    <>
      {/* Phone Portrait Mode Rotate Prompt */}
      {isPortrait && !dismissRotate && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center touch-lock"
          style={{ backgroundColor: 'rgba(8, 12, 20, 0.96)' }}
        >
          <div className="w-16 h-16 rounded-2xl border border-amber-400/50 bg-red-600/20 flex items-center justify-center mb-4">
            <Smartphone className="w-9 h-9 text-amber-300 -rotate-90" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">Rotate to Landscape Mode</h2>
          <p className="mt-2 max-w-xs text-sm text-slate-300 leading-relaxed">
            For the best Kuala Lumpur driving, free-look camera, and multi-touch control layout, please turn your phone sideways.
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

      {/* INVISIBLE RIGHT-HALF 360° FREE-LOOK CAMERA DRAG ZONE (Active BOTH On-Foot & In-Car!) */}
      {!phoneOpen && (
        <div
          aria-hidden="true"
          className="fixed top-12 bottom-0 right-0 w-1/2 z-[14] touch-lock"
          onTouchStart={handleLookStart}
          onTouchMove={handleLookMove}
          onTouchEnd={handleLookEnd}
          onTouchCancel={handleLookEnd}
        />
      )}

      {/* === ON-FOOT LAYOUT === */}
      {!hud.inVehicle ? (
        <>
          {/* Left-side invisible touch zone that spawns the Floating Virtual Joystick anywhere left thumb lands */}
          {!phoneOpen && (
            <div
              aria-hidden="true"
              className="fixed top-12 bottom-0 left-0 w-1/2 z-[14] touch-lock"
              onTouchStart={handleJoyStart}
              onTouchMove={handleJoyMove}
              onTouchEnd={handleJoyEnd}
              onTouchCancel={handleJoyEnd}
            />
          )}

          {/* Subtle idle joystick hint ring when not touching */}
          {!joyState.active && !phoneOpen && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed bottom-10 left-8 z-[15] w-24 h-24 rounded-full border-2 border-white/20 bg-white/[0.04] flex items-center justify-center touch-lock"
            >
              <div className="w-10 h-10 rounded-full bg-white/20 border border-white/30" />
            </div>
          )}

          {/* Active Floating Virtual Joystick */}
          {joyState.active && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-[16] w-[112px] h-[112px] -ml-[56px] -mt-[56px] rounded-full border-2 border-white/40 bg-slate-900/35 flex items-center justify-center touch-lock"
              style={{ left: joyState.baseX, top: joyState.baseY }}
            >
              <div
                className="w-12 h-12 rounded-full bg-white/55 border border-white/80 shadow-lg"
                style={{
                  transform: `translate(${joyState.knobX}px, ${joyState.knobY}px)`,
                }}
              />
            </div>
          )}

          {/* Compact Translucent On-Foot Right Action Cluster */}
          <div className="fixed bottom-5 right-4 z-30 flex flex-col items-end gap-2 touch-lock">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Phone GPS"
                className={`w-11 h-11 rounded-full border flex items-center justify-center backdrop-blur-sm transition-transform active:scale-95 cursor-pointer ${
                  phoneOpen
                    ? 'bg-sky-500/85 border-sky-200 text-slate-950'
                    : 'bg-slate-950/55 border-sky-300/45 text-sky-200'
                }`}
                {...bindTap(onTogglePhone)}
              >
                <Smartphone className="w-5 h-5" />
              </button>

              {canInteractE && (
                <button
                  type="button"
                  aria-label="Open Gate or Interact"
                  className="h-11 px-3 rounded-full border border-amber-300/65 bg-amber-900/65 backdrop-blur-sm flex items-center gap-1.5 text-amber-100 text-[11px] font-bold active:scale-95 transition-transform cursor-pointer"
                  {...bindTap(onSecondaryInteract)}
                >
                  <DoorOpen className="w-4 h-4 shrink-0" />
                  <span>{hasGatePrompt ? 'Gate / E' : 'Interact'}</span>
                </button>
              )}

              <button
                type="button"
                aria-label="Enter Car"
                className="h-11 px-3 rounded-full border border-sky-300/60 bg-slate-900/65 backdrop-blur-sm flex items-center gap-1.5 text-sky-100 text-[11px] font-bold active:scale-95 transition-transform cursor-pointer"
                {...bindTap(onInteract)}
              >
                <CarFront className="w-4 h-4 shrink-0" />
                <span>{hud.nearbyVehiclePrompt ? 'Drive' : 'Car'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Sprint"
                className={`w-13 h-13 rounded-full border backdrop-blur-sm flex flex-col items-center justify-center transition-transform cursor-pointer ${
                  pressed.sprint
                    ? 'bg-amber-400/85 border-amber-200 text-slate-950 scale-95'
                    : 'bg-slate-950/55 border-white/25 text-white'
                }`}
                {...bindHold('sprint')}
              >
                <Zap className="w-5 h-5" />
                <span className="text-[8px] font-bold uppercase tracking-wide">Run</span>
              </button>
              <button
                type="button"
                aria-label="Jump"
                className="w-15 h-15 rounded-full border border-emerald-300/55 bg-emerald-950/60 backdrop-blur-sm flex flex-col items-center justify-center text-emerald-100 active:scale-95 transition-transform cursor-pointer"
                {...bindTap(onJump)}
              >
                <ArrowUp className="w-6 h-6" />
                <span className="text-[9px] font-bold uppercase tracking-wide">Jump</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        /* === IN-CAR DRIVING LAYOUT === */
        <>
          {/* Left Side: Steer Left / Right (multi-touch safe) */}
          <div className="fixed bottom-5 left-4 z-30 flex items-center gap-3 touch-lock">
            <button
              type="button"
              aria-label="Steer Left"
              className={`w-16 h-16 rounded-2xl border backdrop-blur-sm flex items-center justify-center transition-transform cursor-pointer ${
                pressed.left
                  ? 'bg-sky-400/85 border-white text-slate-950 scale-95'
                  : 'bg-slate-950/60 border-white/25 text-white'
              }`}
              {...bindHold('left')}
            >
              <ArrowLeft className="w-7 h-7" />
            </button>
            <button
              type="button"
              aria-label="Steer Right"
              className={`w-16 h-16 rounded-2xl border backdrop-blur-sm flex items-center justify-center transition-transform cursor-pointer ${
                pressed.right
                  ? 'bg-sky-400/85 border-white text-slate-950 scale-95'
                  : 'bg-slate-950/60 border-white/25 text-white'
              }`}
              {...bindHold('right')}
            >
              <ArrowRight className="w-7 h-7" />
            </button>
          </div>

          {/* Right Side: Utility Row (Exit, Horn, Handbrake, Nitro, Phone) + Brake & Gas Pedals */}
          <div className="fixed bottom-5 right-4 z-30 flex flex-col items-end gap-2 touch-lock">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Phone GPS"
                className={`w-10 h-10 rounded-full border backdrop-blur-sm flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
                  phoneOpen
                    ? 'bg-sky-400 text-slate-950 border-white'
                    : 'bg-slate-950/60 text-sky-200 border-sky-300/45'
                }`}
                {...bindTap(onTogglePhone)}
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Horn"
                className="w-10 h-10 rounded-full border border-amber-300/55 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center text-amber-200 active:scale-95 transition-transform cursor-pointer"
                {...bindTap(onHorn)}
              >
                <Megaphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Handbrake"
                className={`w-10 h-10 rounded-full border backdrop-blur-sm flex items-center justify-center transition-transform cursor-pointer ${
                  pressed.handbrake
                    ? 'bg-red-500 border-white text-white scale-95'
                    : 'bg-slate-950/60 border-red-400/50 text-red-200'
                }`}
                {...bindHold('handbrake')}
              >
                <Hand className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Nitro Boost"
                className={`w-10 h-10 rounded-full border backdrop-blur-sm flex items-center justify-center transition-transform cursor-pointer ${
                  pressed.nitro
                    ? 'bg-amber-400 border-white text-slate-950 scale-95'
                    : 'bg-amber-900/60 border-amber-400/60 text-amber-200'
                }`}
                {...bindHold('nitro')}
              >
                <Flame className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Exit Car"
                className="h-10 px-2.5 rounded-full border border-sky-300/60 bg-slate-900/70 backdrop-blur-sm flex items-center gap-1 text-sky-100 text-[10px] font-bold active:scale-95 transition-transform cursor-pointer"
                {...bindTap(onInteract)}
              >
                <DoorOpen className="w-3.5 h-3.5" />
                <span>Exit</span>
              </button>
            </div>

            <div className="flex items-end gap-2.5">
              <button
                type="button"
                aria-label="Brake / Reverse"
                className={`w-16 h-16 rounded-xl border backdrop-blur-sm flex flex-col items-center justify-center transition-transform cursor-pointer ${
                  pressed.brake
                    ? 'bg-red-500/95 border-white text-white scale-95'
                    : 'bg-red-950/70 border-red-400/60 text-red-100'
                }`}
                {...bindHold('brake')}
              >
                <ChevronDown className="w-6 h-6" />
                <span className="text-[9px] font-bold uppercase tracking-wider">Brake</span>
              </button>
              <button
                type="button"
                aria-label="Gas / Accelerate"
                className={`w-16 h-22 rounded-xl border backdrop-blur-sm flex flex-col items-center justify-center transition-transform cursor-pointer ${
                  pressed.gas
                    ? 'bg-emerald-400/95 border-white text-slate-950 scale-95'
                    : 'bg-emerald-950/70 border-emerald-300/65 text-emerald-50'
                }`}
                {...bindHold('gas')}
              >
                <ChevronUp className="w-7 h-7" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Gas</span>
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
