import { Settings } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface MenuBarProps {
  hud: HudSnapshot;
  cashRef: React.RefObject<HTMLSpanElement | null>;
  settingsOpen: boolean;
  onToggleSettings: () => void;
}

function WantedStarIcon({ filled, evading }: { filled: boolean; evading: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`transition-transform duration-150 ${
        filled ? (evading ? 'animate-wanted-blink scale-100' : 'scale-105') : 'opacity-25 scale-95'
      }`}
      style={{
        width: 18,
        height: 18,
        fill: filled ? '#fbbf24' : '#64748b',
        filter: filled ? 'drop-shadow(0 0 5px rgba(251, 191, 36, 0.55))' : 'none',
      }}
      aria-hidden="true"
    >
      <path d="M12 2l2.92 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.08-1.01L12 2z" />
    </svg>
  );
}

export function MenuBar({ hud, cashRef, settingsOpen, onToggleSettings }: MenuBarProps) {
  return (
    <header
      className="pointer-events-auto fixed top-0 left-0 right-0 z-20 h-12 pl-36 pr-4 sm:pr-5 flex items-center justify-between gap-3 border-b border-white/10"
      style={{ backgroundColor: 'rgba(10, 14, 20, 0.92)' }}
    >
      {/* Left: Brand Wordmark */}
      <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-xl font-extrabold tracking-wide text-white">KL HEAT</span>
          <span className="text-[10px] font-semibold tracking-wider text-red-400">CNY 2027</span>
        </div>
      </div>

      {/* Center: Clean single Settings trigger (all overflowing controls moved inside!) */}
      <button
        type="button"
        onClick={onToggleSettings}
        className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          settingsOpen
            ? 'bg-amber-500 text-slate-950 border-amber-400'
            : 'bg-white/6 hover:bg-white/12 text-slate-100 border-white/15'
        }`}
        title="Open Game Settings (O)"
      >
        <Settings className="w-3.5 h-3.5" />
        <span>Settings</span>
      </button>

      {/* Right: Wanted Stars + Cash */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <WantedStarIcon key={star} filled={star <= hud.wantedStars} evading={hud.evading} />
          ))}
        </div>
        <div className="font-mono-num text-sm font-bold text-emerald-400 whitespace-nowrap">
          <span ref={cashRef}>RM {hud.cash.toLocaleString()}</span>
        </div>
      </div>
    </header>
  );
}
