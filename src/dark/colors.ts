// Decides which colors to change for dark mode. Dark and vivid colors are kept.

export interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

const PAGE = { r: 20, g: 20, b: 20 }; // #141414
const SURFACE = { r: 26, g: 27, b: 25 }; // #1a1b19
const RAISED = { r: 38, g: 39, b: 37 };
const BORDER = { r: 51, g: 52, b: 49 };
const TEXT = { r: 228, g: 228, b: 226 };
const MUTED_TEXT = { r: 180, g: 181, b: 177 };

/** Reads `rgb()` and `rgba()`, the form computed colors usually take. */
export function parseRgb(value: string): Color | null {
  const match = /^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\)$/.exec(value);
  if (!match) return null;
  const [, r, g, b, alpha = '1'] = match;
  const a = alpha.endsWith('%') ? parseFloat(alpha) / 100 : Number(alpha);
  return { r: Number(r), g: Number(g), b: Number(b), a };
}

/** Perceived brightness from 0 (black) to 1 (white). */
export const brightness = ({ r, g, b }: Color) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

const chroma = ({ r, g, b }: Color) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

const css = ({ r, g, b }: Omit<Color, 'a'>, a: number) =>
  a >= 1 ? `rgb(${[r, g, b].join(', ')})` : `rgba(${[r, g, b, a].join(', ')})`;

/** The same hue at another lightness. */
function withLightness(color: Color, lightness: number, maxSaturation: number): string {
  const [r, g, b] = [color.r / 255, color.g / 255, color.b / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const range = max - min;
  const old = (max + min) / 2;
  const saturation = Math.min(maxSaturation, range / (1 - Math.abs(2 * old - 1) || 1));
  let hue = 0;
  if (range > 0) {
    if (max === r) hue = ((g - b) / range + 6) % 6;
    else if (max === g) hue = (b - r) / range + 2;
    else hue = (r - g) / range + 4;
  }
  const channel = (offset: number) => {
    const k = (offset + hue * 2) % 12;
    const amount = saturation * Math.min(lightness, 1 - lightness);
    return Math.round(255 * (lightness - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return css({ r: channel(0), g: channel(8), b: channel(4) }, color.a);
}

/** The replacement for a light background, or null to keep it. */
export function darkBackground(color: Color): string | null {
  const light = brightness(color);
  if (color.a === 0 || light < 0.55) return null;
  if (chroma(color) < 0.1) {
    return css(light >= 0.98 ? PAGE : light >= 0.85 ? SURFACE : RAISED, color.a);
  }
  // Strong colors are buttons and labels that already stand out on a dark page.
  if (chroma(color) > 0.6) return null;
  return withLightness(color, 0.16, 0.4);
}

/** The replacement for text too dark to read on a darkened background, or null to keep it. */
export function lightText(color: Color): string | null {
  const light = brightness(color);
  if (color.a === 0 || light >= 0.55) return null;
  if (chroma(color) < 0.15) return css(light < 0.25 ? TEXT : MUTED_TEXT, color.a);
  return withLightness(color, 0.74, 1);
}

/** The replacement for a border that would glare on a darkened background. */
export function darkBorder(color: Color): string | null {
  return color.a > 0 && brightness(color) >= 0.55 ? css(BORDER, color.a) : null;
}
