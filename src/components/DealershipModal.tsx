import { X, Gauge, Zap, Compass, Car, Check } from 'lucide-react';
import { DEALERSHIPS, getDealershipModel, type DealershipVehicleType } from '../game/dealerships';
import {
  BUMPER_OPTIONS,
  PLATE_STYLES,
  SPOILER_OPTIONS,
  getPlateStyleMeta,
} from '../game/licensePlate';
import type {
  BumperStyle,
  DealershipUiState,
  LicensePlateStyle,
  RimStyle,
  SpoilerStyle,
} from '../game/types';

interface DealershipModalProps {
  state: DealershipUiState;
  onSelectVehicle: (modelId: DealershipVehicleType) => void;
  onSelectVersion: (idx: number) => void;
  onSelectPaint: (hex: number) => void;
  onSelectRim: (hex: number, style: RimStyle) => void;
  onSelectSpoiler: (spoiler: SpoilerStyle) => void;
  onSelectBumper: (bumper: BumperStyle) => void;
  onSelectPlateText: (text: string) => void;
  onSelectPlateStyle: (style: LicensePlateStyle) => void;
  onBuyFree: () => void;
  onExit: () => void;
}

function toCssHex(num: number): string {
  return `#${num.toString(16).padStart(6, '0')}`;
}

export function DealershipModal({
  state,
  onSelectVehicle,
  onSelectVersion,
  onSelectPaint,
  onSelectRim,
  onSelectSpoiler,
  onSelectBumper,
  onSelectPlateText,
  onSelectPlateStyle,
  onBuyFree,
  onExit,
}: DealershipModalProps) {
  const dealer = DEALERSHIPS[state.dealershipId];
  const isOprus = dealer.id === 'oprus';
  const model = getDealershipModel(state.modelId as DealershipVehicleType);
  const version = model.versions[state.versionIndex] ?? model.versions[0];
  const selectedPaint = model.paints.find((p) => p.hex === state.paintHex) ?? model.paints[0];
  const selectedRim =
    model.rims.find((r) => r.hex === state.rimHex && r.spokeStyle === state.rimStyle) ??
    model.rims.find((r) => r.spokeStyle === state.rimStyle) ??
    model.rims[0];

  const accentBorder = isOprus ? 'border-amber-400/50' : 'border-emerald-400/50';
  const accentText = isOprus ? 'text-amber-300' : 'text-emerald-300';
  const accentBg = isOprus ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400';
  const activeChip = isOprus
    ? 'border-amber-400 bg-amber-400/15 text-amber-100'
    : 'border-emerald-400 bg-emerald-400/15 text-emerald-100';
  const barFill = isOprus ? 'bg-amber-400' : 'bg-emerald-400';

  const topSpeedPct = Math.min(100, Math.round((version.topSpeedKmh / 440) * 100));
  const accelPct = Math.min(100, Math.round(Math.max(12, ((13.5 - version.accel0to100) / 11.8) * 100)));
  const handlingPct = Math.min(100, version.handling);

  return (
    <>
      {/* Minimal floating brand badge top-left so the hero car stays wide open */}
      <div className="fixed top-14 left-5 z-30 pointer-events-none select-none">
        <div className={`text-[11px] font-bold tracking-[0.22em] uppercase ${accentText}`}>
          {dealer.district}
        </div>
        <h2 className="font-display text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none mt-0.5 drop-shadow">
          {dealer.name}
        </h2>
        <div className="mt-1.5 text-xs text-slate-200/90 drop-shadow">
          {model.name} <span className="text-slate-400">·</span>{' '}
          <span className={accentText}>{version.name}</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-300/80">
          Drag anywhere on screen to orbit 360°
        </div>
      </div>

      {/* Sleek right-docked configurator panel (no backdrop-blur over WebGL) */}
      <aside className="fixed top-12 bottom-3 right-3 z-30 w-[340px] max-w-[92vw] bg-[#0b0f17]/95 border border-white/15 flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className={`px-4 py-3 border-b border-white/10 flex items-center justify-between ${isOprus ? 'bg-[#17130a]' : 'bg-[#071c16]'}`}>
          <div className="min-w-0">
            <div className={`text-[10px] font-bold uppercase tracking-[0.2em] ${accentText}`}>
              {isOprus ? 'Exotic & Luxury Gallery' : 'Rahmah Value Motors'}
            </div>
            <div className="text-sm font-bold text-white truncate">{dealer.name}</div>
          </div>
          <button
            type="button"
            onClick={onExit}
            title="Exit Showroom"
            className="w-8 h-8 flex items-center justify-center border border-white/15 hover:border-white/40 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {/* Vehicle Lineup */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 mb-2 flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5" />
              Select Vehicle ({dealer.models.length})
            </div>
            <div className="space-y-1.5">
              {dealer.models.map((item) => {
                const active = item.id === model.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectVehicle(item.id)}
                    className={`w-full text-left px-3 py-2 border transition-colors cursor-pointer ${
                      active
                        ? activeChip
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{item.name}</span>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 shrink-0">
                        {item.category}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                      {item.inspiration}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model Description & Selected Version */}
          <div className="border-t border-white/10 pt-3">
            <div className="text-sm font-extrabold text-white">{model.name}</div>
            <div className={`text-[11px] font-medium ${accentText}`}>{model.inspiration} · {model.year}</div>
            <p className="text-[11px] text-slate-300 leading-relaxed mt-1.5">
              {model.description}
            </p>
          </div>

          {/* Versions / Trims */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 mb-2">
              Versions Available ({model.versions.length})
            </div>
            <div className="space-y-1.5">
              {model.versions.map((ver, idx) => {
                const active = idx === state.versionIndex;
                return (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => onSelectVersion(idx)}
                    className={`w-full text-left px-3 py-2 border transition-colors cursor-pointer ${
                      active
                        ? activeChip
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{ver.name}</span>
                      <span className="text-[10px] font-bold text-emerald-300 shrink-0">FREE</span>
                    </div>
                    {ver.kitName && (
                      <div className={`text-[9.5px] font-bold uppercase tracking-wider mt-0.5 ${accentText}`}>
                        Body Kit: {ver.kitName}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {ver.engineLabel} · {ver.hp} HP · {ver.drivetrain}
                    </div>
                    <div className="text-[10px] text-slate-300/80 mt-0.5">{ver.tagline}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Performance Specs */}
          <div className={`border ${accentBorder} bg-white/[0.03] p-3 space-y-2.5`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300">
                Performance Specs
              </span>
              <span className={`text-[10px] font-bold ${accentText}`}>
                {version.hp} HP · {version.drivetrain}
              </span>
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Gauge className="w-3.5 h-3.5" /> Top Speed
                  </span>
                  <span className="font-bold text-white">{version.topSpeedKmh} km/h</span>
                </div>
                <div className="h-1.5 bg-white/10 overflow-hidden">
                  <div className={`h-full ${barFill}`} style={{ width: `${topSpeedPct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Zap className="w-3.5 h-3.5" /> 0–100 km/h
                  </span>
                  <span className="font-bold text-white">{version.accel0to100.toFixed(1)} s</span>
                </div>
                <div className="h-1.5 bg-white/10 overflow-hidden">
                  <div className={`h-full ${barFill}`} style={{ width: `${accelPct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Compass className="w-3.5 h-3.5" /> Handling
                  </span>
                  <span className="font-bold text-white">{version.handling} / 100</span>
                </div>
                <div className="h-1.5 bg-white/10 overflow-hidden">
                  <div className={`h-full ${barFill}`} style={{ width: `${handlingPct}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Paint Swatches */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Available Paint
              </span>
              <span className="text-[10px] text-slate-200 font-medium truncate max-w-[160px]">
                {selectedPaint.name} ({selectedPaint.finish})
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {model.paints.map((paint) => {
                const active = paint.hex === selectedPaint.hex;
                return (
                  <button
                    key={paint.name}
                    type="button"
                    title={`${paint.name} (${paint.finish})`}
                    onClick={() => onSelectPaint(paint.hex)}
                    className={`w-8 h-8 border-2 flex items-center justify-center cursor-pointer transition-transform ${
                      active ? 'border-white scale-110' : 'border-white/25 hover:border-white/70'
                    }`}
                    style={{ backgroundColor: toCssHex(paint.hex) }}
                  >
                    {active && (
                      <Check
                        className="w-4 h-4"
                        style={{ color: paint.hex > 0x999999 ? '#0f172a' : '#ffffff' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rim Finishes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Available Rims
              </span>
              <span className="text-[10px] text-slate-200 font-medium truncate max-w-[165px]">
                {selectedRim.name}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {model.rims.map((rim) => {
                const active = rim.hex === selectedRim.hex && rim.spokeStyle === selectedRim.spokeStyle;
                return (
                  <button
                    key={`${rim.name}-${rim.spokeStyle}`}
                    type="button"
                    onClick={() => onSelectRim(rim.hex, rim.spokeStyle)}
                    className={`px-2 py-1.5 border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                      active
                        ? activeChip
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-200'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 border-2 flex items-center justify-center text-[7px] font-bold"
                      style={{
                        borderColor: toCssHex(rim.hex),
                        backgroundColor: 'rgba(15,23,42,0.85)',
                        color: toCssHex(rim.hex),
                      }}
                    >
                      {rim.spokeStyle === 'star5'
                        ? '★'
                        : rim.spokeStyle === 'mesh'
                          ? '#'
                          : rim.spokeStyle === 'offroad'
                            ? '⬢'
                            : rim.spokeStyle === 'aero'
                              ? '◎'
                              : rim.spokeStyle === 'deepdish'
                                ? '◉'
                                : rim.spokeStyle === 'forged_ring'
                                  ? '◈'
                                  : '✦'}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold leading-tight truncate">{rim.name}</div>
                      <div className="text-[9px] text-slate-400 uppercase">{rim.spokeStyle.replace('_', ' ')}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rear Spoiler */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Rear Spoiler
              </span>
              <span className="text-[10px] text-slate-200 font-medium">
                {SPOILER_OPTIONS.find((s) => s.id === state.spoiler)?.label ?? 'Stock'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {SPOILER_OPTIONS.map((opt) => {
                const active = state.spoiler === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectSpoiler(opt.id)}
                    className={`px-2 py-1.5 border text-[10px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? activeChip
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bumper Kit */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Bumper Kit
              </span>
              <span className="text-[10px] text-slate-200 font-medium">
                {BUMPER_OPTIONS.find((b) => b.id === state.bumper)?.label ?? 'Stock'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {BUMPER_OPTIONS.map((opt) => {
                const active = state.bumper === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectBumper(opt.id)}
                    className={`px-2 py-1.5 border text-[10px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? activeChip
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-200'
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
            const plateMeta = getPlateStyleMeta(state.plateStyle);
            const displayPlate = state.plateText.trim() || 'KL';
            return (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    License Plate
                  </span>
                  <span className="text-[10px] text-slate-200 font-medium">
                    {plateMeta.label}
                  </span>
                </div>

                {/* Live Mini Plate Preview */}
                <div
                  className="mb-2 h-10 flex items-center overflow-hidden border-2 select-none"
                  style={{
                    backgroundColor: plateMeta.bg,
                    borderColor: plateMeta.border,
                  }}
                >
                  <div
                    className="w-8 h-full flex flex-col items-center justify-center shrink-0"
                    style={{ backgroundColor: plateMeta.badgeBg, color: plateMeta.badgeFg }}
                  >
                    <div className="w-5 h-1 bg-red-600" />
                    <div className="w-5 h-0.5 bg-white" />
                    <div className="w-5 h-1 bg-red-600 mb-0.5" />
                    <span className="text-[9px] font-black leading-none">MY</span>
                  </div>
                  <div
                    className="flex-1 text-center font-mono text-base font-black tracking-widest truncate px-2"
                    style={{ color: plateMeta.fg }}
                  >
                    {displayPlate}
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={10}
                  value={state.plateText}
                  onChange={(e) =>
                    onSelectPlateText(e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ''))
                  }
                  placeholder="WKL 2027"
                  aria-label="Custom license plate text"
                  className="w-full px-2.5 py-1.5 mb-2 bg-white/[0.06] border border-white/15 focus:border-white/50 outline-none font-mono text-xs font-bold tracking-widest text-white uppercase"
                />

                <div className="grid grid-cols-5 gap-1.5">
                  {PLATE_STYLES.map((ps) => {
                    const active = state.plateStyle === ps.id;
                    return (
                      <button
                        key={ps.id}
                        type="button"
                        title={ps.label}
                        onClick={() => onSelectPlateStyle(ps.id)}
                        className={`h-7 border-2 flex items-center justify-center cursor-pointer transition-transform ${
                          active ? 'border-white scale-105' : 'border-white/25 hover:border-white/70'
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
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-4 py-3 border-t border-white/10 bg-[#080b11] space-y-2">
          <button
            type="button"
            onClick={onBuyFree}
            className={`w-full py-2.5 text-sm font-extrabold tracking-wide transition-colors cursor-pointer ${accentBg}`}
          >
            Buy Free · Drive Now (RM 0)
          </button>
          <button
            type="button"
            onClick={onExit}
            className="w-full py-1.5 text-xs font-semibold text-slate-300 hover:text-white border border-white/15 hover:border-white/35 transition-colors cursor-pointer"
          >
            Exit Showroom
          </button>
        </div>
      </aside>
    </>
  );
}
