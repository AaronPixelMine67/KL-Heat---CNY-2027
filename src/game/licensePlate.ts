import * as THREE from 'three';
import type { BumperStyle, LicensePlateStyle, SpoilerStyle } from './types';

export interface PlateStyleMeta {
  id: LicensePlateStyle;
  label: string;
  bg: string;
  fg: string;
  border: string;
  badgeBg: string;
  badgeFg: string;
  swatch: string;
}

export const PLATE_STYLES: PlateStyleMeta[] = [
  {
    id: 'my_black',
    label: 'JPJ Black',
    bg: '#0d1015',
    fg: '#f8fafc',
    border: '#334155',
    badgeBg: '#1d4ed8',
    badgeFg: '#facc15',
    swatch: '#111827',
  },
  {
    id: 'white',
    label: 'Dealer White',
    bg: '#f8fafc',
    fg: '#0f172a',
    border: '#94a3b8',
    badgeBg: '#dc2626',
    badgeFg: '#ffffff',
    swatch: '#f1f5f9',
  },
  {
    id: 'red',
    label: 'Showroom Red',
    bg: '#991b1b',
    fg: '#fef2f2',
    border: '#fca5a5',
    badgeBg: '#7f1d1d',
    badgeFg: '#fde68a',
    swatch: '#b91c1c',
  },
  {
    id: 'gold',
    label: 'VIP Gold',
    bg: '#1c1917',
    fg: '#facc15',
    border: '#d4af37',
    badgeBg: '#d4af37',
    badgeFg: '#1c1917',
    swatch: '#ca8a04',
  },
  {
    id: 'green',
    label: 'EV Emerald',
    bg: '#064e3b',
    fg: '#ecfdf5',
    border: '#34d399',
    badgeBg: '#10b981',
    badgeFg: '#022c22',
    swatch: '#059669',
  },
];

export const SPOILER_OPTIONS: Array<{ id: SpoilerStyle; label: string }> = [
  { id: 'stock', label: 'Stock' },
  { id: 'lip', label: 'Lip' },
  { id: 'ducktail', label: 'Ducktail' },
  { id: 'gt', label: 'GT Wing' },
  { id: 'roof_wing', label: 'Roof Wing' },
];

export const BUMPER_OPTIONS: Array<{ id: BumperStyle; label: string }> = [
  { id: 'stock', label: 'Stock' },
  { id: 'sport', label: 'Sport Lip' },
  { id: 'aggressive', label: 'Track GT' },
  { id: 'offroad', label: 'Off-Road' },
];

export const DEFAULT_PLATE_TEXT = 'WKL 2027';

export function sanitizePlateText(raw: string | undefined): string {
  const cleaned = (raw ?? DEFAULT_PLATE_TEXT)
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, '')
    .slice(0, 10)
    .trim();
  return cleaned || 'KL';
}

export function getPlateStyleMeta(style: LicensePlateStyle | undefined): PlateStyleMeta {
  return PLATE_STYLES.find((p) => p.id === style) ?? PLATE_STYLES[0];
}

export function makeLicensePlateTexture(
  rawText: string | undefined,
  style: LicensePlateStyle | undefined,
): THREE.CanvasTexture {
  const text = sanitizePlateText(rawText);
  const meta = getPlateStyleMeta(style);
  const w = 512;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Background plate fill
  ctx.fillStyle = meta.bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle embossed outer frame
  ctx.strokeStyle = meta.border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Left MY strip badge
  ctx.fillStyle = meta.badgeBg;
  ctx.fillRect(8, 8, 58, h - 16);
  ctx.fillStyle = meta.badgeFg;
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MY', 37, h * 0.54);

  // Small crisp Malaysia flag accent stripes on top of MY band
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 16, 46, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, 23, 46, 6);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 29, 46, 6);

  // Bold registration lettering
  ctx.fillStyle = meta.fg;
  const fontSize = text.length > 8 ? 58 : text.length > 6 ? 68 : 76;
  ctx.font = `900 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 66 + (w - 74) * 0.5, h * 0.54);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
