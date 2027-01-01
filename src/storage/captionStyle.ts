// How captions look. Chosen on the Cinema Mode bar and used wherever captions show.
export const CAPTION_STYLE_KEY = 'captionStyle';

export const LOOKS = ['box', 'outline', 'shadow', 'bold'] as const;
export type Look = (typeof LOOKS)[number];

/** Text size, as a multiple of the size that suits the video. */
export const SIZES = [0.7, 0.85, 1, 1.25, 1.55];

export const POSITION = { min: 15, max: 100 };

export interface CaptionStyle {
  /** An index into SIZES. */
  size: number;
  /** Red, green and blue, 0 to 255. */
  color: [number, number, number];
  look: Look;
  /** Where the lower edge of the text sits, in percent from the top of the video. */
  position: number;
}

export const DEFAULT_STYLE: CaptionStyle = {
  size: 2,
  color: [255, 255, 255],
  look: 'box',
  position: 89,
};

const within = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.min(max, Math.max(min, value)))
    : fallback;

/** The stored values end up in CSS, so each is checked. */
export function readCaptionStyle(value: unknown): CaptionStyle {
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const color: unknown[] = Array.isArray(stored.color) ? stored.color : [];
  const channel = (index: 0 | 1 | 2) => within(color[index], 0, 255, DEFAULT_STYLE.color[index]);
  return {
    size: within(stored.size, 0, SIZES.length - 1, DEFAULT_STYLE.size),
    color: [channel(0), channel(1), channel(2)],
    look: LOOKS.find((look) => look === stored.look) ?? DEFAULT_STYLE.look,
    position: within(stored.position, POSITION.min, POSITION.max, DEFAULT_STYLE.position),
  };
}

export async function getCaptionStyle(): Promise<CaptionStyle> {
  return readCaptionStyle((await chrome.storage.local.get(CAPTION_STYLE_KEY))[CAPTION_STYLE_KEY]);
}

export async function saveCaptionStyle(style: CaptionStyle): Promise<void> {
  await chrome.storage.local.set({ [CAPTION_STYLE_KEY]: style });
}
