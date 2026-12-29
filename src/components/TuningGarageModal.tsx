import { RotateCcw, Wrench, X } from 'lucide-react';
import {
  BUMPER_OPTIONS,
  DEFAULT_PLATE_TEXT,
  PLATE_STYLES,
  SPOILER_OPTIONS,
  getPlateStyleMeta,
} from '../game/licensePlate';
import { RIM_STYLES } from '../game/rims';
import type { VehicleTuningState } from '../game/types';

interface TuningGarageModalProps {
  vehicleName: string | null;
  vehicleCrashes: number;
  vehicleHealth: number;
  tuning: VehicleTuningState | null;
  onUpdate: (patch: Partial<VehicleTuningState>) => void;
  onRepair: () => void;
  onClose: () => void;
}

const PAINT_SWATCHES = [
  { hex: 0xe8edf2, css: '#e8edf2', label: 'Pearl White' },
  { hex: 0xdc2626, css: '#dc2626', label: 'Track Red' },
  { hex: 0x2563eb, css: '#2563eb', label: 'Sepang Blue' },
  { hex: 0x00b14f, css: '#00b14f', label: 'Grab Emerald' },
  { hex: 0xf59e0b, css: '#f59e0b', label: 'KL Amber' },
  { hex: 0x14b8a6, css: '#14b8a6', label: 'Petronas Teal' },
  { hex: 0xf97316, css: '#f97316', label: 'Sunset Orange' },
  { hex: 0xa855f7, css: '#a855f7', label: 'Midnight Violet' },
  { hex: 0x64748b, css: '#64748b', label: 'Titanium Grey' },
  { hex: 0x18181b, css: '#18181b', label: 'Stealth Black' },
];

const RIM_SWATCHES = [
  { hex: 0xcbd5e1, css: '#cbd5e1', label: 'Alloy' },
  { hex: 0xf59e0b, css: '#f59e0b', label: 'Bronze Gold' },
  { hex: 0x1e293b, css: '#1e293b', label: 'Gloss Black' },
  { hex: 0xdc2626, css: '#dc2626', label: 'Red Lip' },
  { hex: 0xf8fafc, css: '#f8fafc', label: 'Championship White' },
];

const UNDERGLOW_SWATCHES: Array<{ hex: number | null; css: string; label: string }> = [
  { hex: null, css: '#111827', label: 'Off' },
  { hex: 0x38bdf8, css: '#38bdf8', label: 'Ice Blue' },
  { hex: 0x22c55e, css: '#22c55e', label: 'Emerald' },
  { hex: 0xec4899, css: '#ec4899', label: 'Neon Pink' },
  { hex: 0xf59e0b, css: '#f59e0b', label: 'Amber' },
  { hex: 0xa855f7, css: '#a855f7', label: 'Violet' },
];

export function TuningGarageModal({
  vehicleName,
  vehicleCrashes,
  vehicleHealth,
  tuning,
  onUpdate,
  onRepair,
  onClose,
}: TuningGarageModalProps) {
  return (
    <aside
      className="pointer-events-auto fixed top-14 right-5 z-25 w-72 max-h-[calc(100vh-148px)] overflow-y-auto border border-white/15 shadow-2xl text-slate-100"
      style={{ backgroundColor: 'rgba(10, 14, 20, 0.92)' }}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-wide text-white leading-none">
              KL Tuning Garage
            </div>
            <div className="text-[10px] text-emerald-400 font-semibold mt-0.5 truncate">
              {vehicleName ? `${vehicleName} · Free Mod` : 'All Mods Free'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-white cursor-pointer"
          aria-label="Close Tuning Garage"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!tuning ? (
        <div className="p-4 text-xs text-slate-300 leading-relaxed">
          Enter any car, <span className="text-emerald-400 font-semibold">GrabCar</span>,{' '}
          <span className="text-amber-300 font-semibold">Teksi</span>, or{' '}
          <span className="text-sky-300 font-semibold">Rapid KL Bus</span> with{' '}
          <span className="font-mono-num font-bold text-white">F</span> to unlock live free paint,
          rims, underglow, spoilers, tint, engine upgrades, and instant body repair.
        </div>
      ) : (
        <div className="p-3.5 flex flex-col gap-3.5 text-xs">
          {/* Free Instant Repair */}
          <div className="pb-3 border-b border-white/10 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-white">Body Integrity</div>
              <div className="font-mono-num text-[10px] text-slate-400">
                HP {vehicleHealth}% · Crashes {vehicleCrashes}/10
              </div>
            </div>
            <button
              type="button"
              onClick={onRepair}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Free Repair</span>
            </button>
          </div>

          {/* Paint Color */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Body Paint
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {PAINT_SWATCHES.map((s) => {
                const active = tuning.paintHex === s.hex;
                return (
                  <button
                    key={s.hex}
                    type="button"
                    title={s.label}
                    onClick={() => onUpdate({ paintHex: s.hex })}
                    className={`h-7 border cursor-pointer transition-transform ${
                      active ? 'border-amber-400 scale-105' : 'border-white/20 hover:border-white/60'
                    }`}
                    style={{ backgroundColor: s.css }}
                    aria-label={s.label}
                  />
                );
              })}
            </div>
          </div>

          {/* Finish */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Paint Finish
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['gloss', 'metallic', 'matte'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onUpdate({ finish: f })}
                  className={`py-1.5 text-[11px] font-medium capitalize border cursor-pointer ${
                    tuning.finish === f
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Rim Shape (8 distinct 3D spoke geometries!) */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Rim Shape ({RIM_STYLES.length} Styles)
            </div>
            <div className="grid grid-cols-2 gap-1">
              {RIM_STYLES.map((rs) => {
                const active = (tuning.rimStyle ?? 'split5') === rs.id;
                return (
                  <button
                    key={rs.id}
                    type="button"
                    onClick={() => onUpdate({ rimStyle: rs.id })}
                    className={`px-2 py-1.5 text-[10px] font-medium border cursor-pointer flex items-center justify-between ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{rs.shortLabel}</span>
                    <span className={`text-[9px] uppercase ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                      {rs.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rim Finish */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Rim Finish
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {RIM_SWATCHES.map((r) => {
                const active = tuning.rimHex === r.hex;
                return (
                  <button
                    key={r.hex}
                    type="button"
                    title={r.label}
                    onClick={() => onUpdate({ rimHex: r.hex })}
                    className={`h-6 border cursor-pointer ${
                      active ? 'border-amber-400 scale-105' : 'border-white/20 hover:border-white/60'
                    }`}
                    style={{ backgroundColor: r.css }}
                    aria-label={r.label}
                  />
                );
              })}
            </div>
          </div>

          {/* Underglow */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Neon Underglow
            </div>
            <div className="grid grid-cols-6 gap-1">
              {UNDERGLOW_SWATCHES.map((u) => {
                const active = tuning.underglowHex === u.hex;
                return (
                  <button
                    key={u.label}
                    type="button"
                    title={u.label}
                    onClick={() => onUpdate({ underglowHex: u.hex })}
                    className={`h-6 text-[10px] font-semibold border cursor-pointer flex items-center justify-center ${
                      active ? 'border-amber-400 scale-105' : 'border-white/20 hover:border-white/60'
                    }`}
                    style={{ backgroundColor: u.css }}
                    aria-label={u.label}
                  >
                    {u.hex === null && <span className="text-slate-300">Off</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spoiler */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Rear Spoiler ({SPOILER_OPTIONS.length} Styles)
            </div>
            <div className="grid grid-cols-3 gap-1">
              {SPOILER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate({ spoiler: opt.id })}
                  className={`py-1.5 text-[10px] font-medium border cursor-pointer ${
                    tuning.spoiler === opt.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bumper Kit */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Bumper Kit
            </div>
            <div className="grid grid-cols-2 gap-1">
              {BUMPER_OPTIONS.map((opt) => {
                const active = (tuning.bumper ?? 'stock') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ bumper: opt.id })}
                    className={`py-1.5 text-[10px] font-medium border cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom License Plate */}
          {(() => {
            const plateStyle = tuning.plateStyle ?? 'my_black';
            const plateText = tuning.plateText ?? DEFAULT_PLATE_TEXT;
            const plateMeta = getPlateStyleMeta(plateStyle);
            return (
              <div>
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  <span>License Plate</span>
                  <span className="text-slate-300 font-medium normal-case">{plateMeta.label}</span>
                </div>

                <div
                  className="mb-1.5 h-9 flex items-center overflow-hidden border-2 select-none"
                  style={{
                    backgroundColor: plateMeta.bg,
                    borderColor: plateMeta.border,
                  }}
                >
                  <div
                    className="w-7 h-full flex flex-col items-center justify-center shrink-0"
                    style={{ backgroundColor: plateMeta.badgeBg, color: plateMeta.badgeFg }}
                  >
                    <div className="w-4 h-0.5 bg-red-600" />
                    <div className="w-4 h-0.5 bg-white" />
                    <div className="w-4 h-0.5 bg-red-600 mb-0.5" />
                    <span className="text-[8px] font-black leading-none">MY</span>
                  </div>
                  <div
                    className="flex-1 text-center font-mono text-sm font-black tracking-widest truncate px-1.5"
                    style={{ color: plateMeta.fg }}
                  >
                    {plateText.trim() || 'KL'}
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={10}
                  value={plateText}
                  onChange={(e) =>
                    onUpdate({
                      plateText: e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ''),
                    })
                  }
                  placeholder={DEFAULT_PLATE_TEXT}
                  aria-label="Custom license plate text"
                  className="w-full px-2 py-1.5 mb-1.5 bg-white/5 border border-white/15 focus:border-amber-400 outline-none font-mono text-[11px] font-bold tracking-widest text-white uppercase"
                />

                <div className="grid grid-cols-5 gap-1">
                  {PLATE_STYLES.map((ps) => {
                    const active = plateStyle === ps.id;
                    return (
                      <button
                        key={ps.id}
                        type="button"
                        title={ps.label}
                        onClick={() => onUpdate({ plateStyle: ps.id })}
                        className={`h-6 border-2 flex items-center justify-center cursor-pointer ${
                          active ? 'border-amber-400 scale-105' : 'border-white/20 hover:border-white/60'
                        }`}
                        style={{ backgroundColor: ps.swatch }}
                        aria-label={ps.label}
                      >
                        <span
                          className="text-[8px] font-black tracking-tight"
                          style={{ color: ps.fg }}
                        >
                          MY
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Window Tint */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Window Tint
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['clear', 'Clear'],
                  ['smoke', 'Smoke'],
                  ['dark', 'VIP Dark'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdate({ tint: id })}
                  className={`py-1.5 text-[11px] font-medium border cursor-pointer ${
                    tuning.tint === id
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Engine Tune */}
          <div>
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              <span>Engine Stage</span>
              <span className="font-mono-num text-emerald-400">
                +{tuning.engineStage * 16}% Speed
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  [0, 'Stock'],
                  [1, 'Stg 1'],
                  [2, 'Stg 2'],
                  [3, 'Twin-T'],
                ] as Array<[0 | 1 | 2 | 3, string]>
              ).map(([stage, label]) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => onUpdate({ engineStage: stage })}
                  className={`py-1.5 text-[10px] font-medium border cursor-pointer ${
                    tuning.engineStage === stage
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[10px] text-slate-400 text-center pt-1">
            Press <span className="font-mono-num text-slate-200">G</span> to toggle garage · <span className="font-mono-num text-slate-200">Q / E / X</span> Signals
          </div>
        </div>
      )}
    </aside>
  );
}
