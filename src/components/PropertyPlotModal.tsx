import { Building2, DoorOpen, Home, Landmark, Trash2, Waves, X } from 'lucide-react';
import { PROPERTY_CATALOG, getPropertySpec } from '../game/properties';
import type { PropertyType } from '../game/types';

interface PropertyPlotModalProps {
  activeProperty: PropertyType;
  onSpawn: (type: PropertyType) => void;
  onEnterInside: () => void;
  onClear: () => void;
  onClose: () => void;
}

const PROPERTY_ICONS = {
  double_storey: Home,
  bungalow: Landmark,
  condo_pool: Waves,
  park_tower: Building2,
} as const;

export function PropertyPlotModal({
  activeProperty,
  onSpawn,
  onEnterInside,
  onClear,
  onClose,
}: PropertyPlotModalProps) {
  const currentSpec = getPropertySpec(activeProperty);

  return (
    <div
      className="fixed right-4 top-16 bottom-4 z-40 w-[370px] max-w-[calc(100vw-2rem)] flex flex-col border border-amber-400/35 shadow-2xl overflow-hidden"
      style={{ backgroundColor: 'rgba(10, 14, 21, 0.96)' }}
    >
      {/* Header */}
      <div className="flex items-start justify-between px-4 py-3.5 border-b border-white/10">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-400">
            My Property Plot · Custom Estate
          </div>
          <h2 className="font-display text-lg font-bold text-white leading-tight mt-0.5">
            {currentSpec ? currentSpec.name : 'Empty Build Land'}
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {currentSpec
              ? `${currentSpec.storeys} · ${currentSpec.lotSize}`
              : '48m × 46m · Choose a property to build'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Close Property Plot Builder"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Action Bar for Currently Built Property */}
      {currentSpec && (
        <div className="px-4 py-3 border-b border-white/10 bg-amber-500/10 flex items-center gap-2">
          <button
            type="button"
            onClick={onEnterInside}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs tracking-wide transition-colors cursor-pointer"
          >
            <DoorOpen className="w-4 h-4" />
            Enter Inside
          </button>
          <button
            type="button"
            onClick={onClear}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 border border-red-400/40 bg-red-500/15 hover:bg-red-500/25 text-red-200 font-semibold text-xs transition-colors cursor-pointer"
            title="Clear plot back to empty land"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      )}

      {/* Property Catalog */}
      <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-3">
        {PROPERTY_CATALOG.map((prop) => {
          const Icon = PROPERTY_ICONS[prop.id];
          const isBuilt = activeProperty === prop.id;
          return (
            <div
              key={prop.id}
              className={`border p-3.5 transition-colors ${
                isBuilt
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/25'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 flex items-center justify-center border border-white/15 shrink-0"
                    style={{ backgroundColor: `${prop.accent}22`, color: prop.accent }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white leading-tight">{prop.name}</div>
                    <div className="text-[11px] text-slate-400">{prop.tagline}</div>
                  </div>
                </div>
                <span
                  className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 border shrink-0"
                  style={{
                    color: prop.accent,
                    borderColor: `${prop.accent}55`,
                    backgroundColor: `${prop.accent}18`,
                  }}
                >
                  {isBuilt ? 'Built' : prop.badge}
                </span>
              </div>

              <p className="text-[11px] text-slate-300/90 leading-relaxed mt-2.5">
                {prop.description}
              </p>

              <div className="mt-2.5 grid grid-cols-1 gap-1">
                {prop.highlights.map((item) => (
                  <div key={item} className="text-[10.5px] text-slate-300 flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: prop.accent }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono-num text-slate-400">
                  {prop.lotSize} · {prop.storeys}
                </span>
                {isBuilt ? (
                  <button
                    type="button"
                    onClick={onEnterInside}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    Enter Inside
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSpawn(prop.id)}
                    className="px-3 py-1.5 bg-white/10 hover:bg-amber-500 hover:text-slate-950 text-white font-semibold text-[11px] border border-white/15 hover:border-amber-400 transition-colors cursor-pointer"
                  >
                    Spawn on Plot
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Hint */}
      <div className="px-4 py-2.5 border-t border-white/10 bg-black/35 text-[10.5px] text-slate-400 flex items-center justify-between">
        <span>Free Build · Auto-saved</span>
        <span className="text-slate-300">Walk to gate · Press F</span>
      </div>
    </div>
  );
}
