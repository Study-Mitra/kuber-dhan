// The site palette lives here. Every blue in the original theme (CSS files, inline styles, SVGs)
// is moved onto these hues when served, keeping its lightness so contrast stays the same.
export const THEME = {
  lightHue: 40, // gold: replaces cyan and sky-blue tints
  primaryHue: 14, // saffron red, from the logo ring: replaces the main blue
  deepHue: -8, // crimson: replaces indigo and navy-violet
  primaryDarken: 0.9, // keeps white text on buttons readable
};

// Social network brand colors stay as they are.
const KEEP = new Set(['3b5998', '1877f2', '1da1f2', '0077b5', '0a66c2', '00acee', '4267b2']);

const BLUE_MIN = 180;
const BLUE_MAX = 260;
const BLUE_CENTER = 212;
const MIN_SATURATION = 0.18;

const hex2 = (n: number) => n.toString(16).padStart(2, '0');
const lerp =(a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as [number, number, number];
}

function remap(r: number, g: number, b: number): [number, number, number] | null {
  if (KEEP.has([r, g, b].map(hex2).join(''))) return null;
  const [h, s, l] = rgbToHsl(r, g, b);
  if (h < BLUE_MIN || h > BLUE_MAX || s < MIN_SATURATION) return null;
  const hue =
    h <= BLUE_CENTER
      ? lerp(THEME.lightHue, THEME.primaryHue, (h - 185) / (BLUE_CENTER - 185))
      : lerp(THEME.primaryHue, THEME.deepHue, (h - BLUE_CENTER) / (245 - BLUE_CENTER));
  const light = h > 195 && l > 0.3 && l < 0.6 ? l * THEME.primaryDarken : l;
  return hslToRgb((hue + 360) % 360, s, light);
}

const COLOR = /(?<![&\w-])#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(,\s*[\d.]+%?\s*)?\)/gi;

/** Swap every blue color literal in CSS/HTML text for its palette equivalent. */
export function recolor(text: string): string {
  return text.replace(COLOR, (match, hex: string | undefined, r?: string, g?: string, b?: string, alpha?: string) => {
    if (hex) {
      const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
      const out = remap(...([0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]));
      return out ? `#${out.map(hex2).join('')}${full.slice(6)}` : match;
    }
    const out = remap(Number(r), Number(g), Number(b));
    if (!out) return match;
    return alpha ? `rgba(${out.join(', ')}${alpha.replace(/\s+/g, ' ')})` : `rgb(${out.join(', ')})`;
  });
}
