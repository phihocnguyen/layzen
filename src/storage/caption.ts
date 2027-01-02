// Live Caption: which tab is being captioned, and how it is going. Speech is English.
export const CAPTION_KEY = 'caption';

export type CaptionStatus = 'off' | 'starting' | 'loading' | 'listening' | 'lagging' | 'error';

export interface Caption {
  /** The tab being captioned, or null. */
  tabId: number | null;
  status: CaptionStatus;
  /** How much of the model has been downloaded, 0 to 100. */
  progress: number;
  /** What went wrong, when the status is `error`. */
  message: string;
  /** Where the words come from: the tab's sound, or the video's own subtitles. */
  source: 'speech' | 'youtube';
}

const STATUSES: CaptionStatus[] = ['off', 'starting', 'loading', 'listening', 'lagging', 'error'];

export async function getCaption(): Promise<Caption> {
  const value: unknown = (await chrome.storage.local.get(CAPTION_KEY))[CAPTION_KEY];
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  return {
    tabId: typeof stored.tabId === 'number' ? stored.tabId : null,
    status: STATUSES.find((status) => status === stored.status) ?? 'off',
    progress: typeof stored.progress === 'number' ? stored.progress : 0,
    message: typeof stored.message === 'string' ? stored.message : '',
    source: stored.source === 'youtube' ? 'youtube' : 'speech',
  };
}

export async function saveCaption(changes: Partial<Caption>): Promise<void> {
  await chrome.storage.local.set({ [CAPTION_KEY]: { ...(await getCaption()), ...changes } });
}
