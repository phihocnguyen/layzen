// Live Caption: the chosen language, and which tab is being captioned.
export const CAPTION_KEY = 'caption';

export const LANGUAGES = ['en', 'vi'] as const;
export type Language = (typeof LANGUAGES)[number];

export type CaptionStatus = 'off' | 'starting' | 'loading' | 'listening' | 'lagging' | 'error';

export interface Caption {
  language: Language;
  /** The tab being captioned, or null. */
  tabId: number | null;
  status: CaptionStatus;
  /** How much of the model has been downloaded, 0 to 100. */
  progress: number;
  /** What went wrong, when the status is `error`. */
  message: string;
}

const STATUSES: CaptionStatus[] = ['off', 'starting', 'loading', 'listening', 'lagging', 'error'];

export const isLanguage = (value: unknown): value is Language =>
  (LANGUAGES as readonly unknown[]).includes(value);

export async function getCaption(): Promise<Caption> {
  const value: unknown = (await chrome.storage.local.get(CAPTION_KEY))[CAPTION_KEY];
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  return {
    language: isLanguage(stored.language) ? stored.language : 'en',
    tabId: typeof stored.tabId === 'number' ? stored.tabId : null,
    status: STATUSES.find((status) => status === stored.status) ?? 'off',
    progress: typeof stored.progress === 'number' ? stored.progress : 0,
    message: typeof stored.message === 'string' ? stored.message : '',
  };
}

export async function saveCaption(changes: Partial<Caption>): Promise<void> {
  await chrome.storage.local.set({ [CAPTION_KEY]: { ...(await getCaption()), ...changes } });
}
