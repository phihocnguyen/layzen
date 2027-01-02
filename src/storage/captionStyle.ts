// How captions look. Used wherever captions show.
export const CAPTION_STYLE_KEY = 'captionStyle';

export const LOOKS = ['background', 'stroke'] as const;
export type Look = (typeof LOOKS)[number];

/** Text size, as a multiple of the size that suits the video. */
export const SIZES = [0.7, 0.85, 1, 1.25, 1.55];

export const POSITION = { min: 15, max: 100 };
/** How solid the background is, in percent. */
export const OPACITY = { min: 0, max: 100 };
/** How far the outline of the letters reaches, in pixels. */
export const STROKE = { min: 1, max: 5 };

export interface CaptionStyle {
  /** Which lines are shown: what is said, and its Vietnamese translation. */
  english: boolean;
  vietnamese: boolean;
  /** An index into SIZES. */
  size: number;
  /** Red, green and blue, 0 to 255: of what is said, and of its translation. */
  color: [number, number, number];
  vietnameseColor: [number, number, number];
  look: Look;
  /** Used by the background look. */
  opacity: number;
  /** Used by the stroke look. */
  stroke: number;
  /** Where the lower edge of the text sits, in percent from the top of the video. */
  position: number;
}

export const DEFAULT_STYLE: CaptionStyle = {
  english: true,
  vietnamese: true,
  size: 2,
  color: [255, 255, 255],
  vietnameseColor: [253, 224, 71],
  look: 'background',
  opacity: 75,
  stroke: 2,
  position: 89,
};

const within = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.min(max, Math.max(min, value)))
    : fallback;

/** The stored values end up in CSS, so each is checked. */
export function readCaptionStyle(value: unknown): CaptionStyle {
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const rgb = (key: 'color' | 'vietnameseColor'): [number, number, number] => {
    const color: unknown[] = Array.isArray(stored[key]) ? stored[key] : [];
    const channel = (index: 0 | 1 | 2) => within(color[index], 0, 255, DEFAULT_STYLE[key][index]);
    return [channel(0), channel(1), channel(2)];
  };
  return {
    english: stored.english !== false,
    vietnamese: stored.vietnamese !== false,
    size: within(stored.size, 0, SIZES.length - 1, DEFAULT_STYLE.size),
    color: rgb('color'),
    vietnameseColor: rgb('vietnameseColor'),
    // The outline, shadow and bold looks of earlier versions had no background.
    look: ['stroke', 'outline', 'shadow', 'bold'].includes(stored.look as string)
      ? 'stroke'
      : DEFAULT_STYLE.look,
    opacity: within(stored.opacity, OPACITY.min, OPACITY.max, DEFAULT_STYLE.opacity),
    stroke: within(stored.stroke, STROKE.min, STROKE.max, DEFAULT_STYLE.stroke),
    position: within(stored.position, POSITION.min, POSITION.max, DEFAULT_STYLE.position),
  };
}

export async function getCaptionStyle(): Promise<CaptionStyle> {
  return readCaptionStyle((await chrome.storage.local.get(CAPTION_STYLE_KEY))[CAPTION_STYLE_KEY]);
}

export async function saveCaptionStyle(style: CaptionStyle): Promise<void> {
  await chrome.storage.local.set({ [CAPTION_STYLE_KEY]: style });
}
