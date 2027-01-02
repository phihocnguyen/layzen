import type { SetChoice } from '../background/vocabulary';
import type { Answer } from '../caption/card';
import type { CaptionStatus } from '../storage/caption';
import { isStyleRule } from '../storage/validate';
import type { StyleRule } from './types';

export interface PageState {
  hostname: string;
  editing: boolean;
  cinema: boolean;
}

export interface VideoState {
  found: boolean;
  /** A short name for the player, empty if none was found. */
  label: string;
  /** Whether the user picked it. */
  manual: boolean;
}

/** What the offscreen document reports while captioning. */
export type CaptionEvent =
  | { kind: 'status'; status: CaptionStatus; progress?: number }
  | { kind: 'text'; text: string; final: boolean }
  | { kind: 'translation'; text: string; final: boolean }
  | { kind: 'ended'; message: string };

/** Every message Layzen sends, with the payload it carries and the reply it expects. */
export interface Protocol {
  /** Popup to background: make sure the content script is running in a tab. */
  'page/connect': { request: { tabId: number }; response: PageState };
  /** Background to content script: confirm it is running. */
  'content/ping': { request: null; response: PageState };
  /** Popup to content script: show or hide the visual editor. */
  'editor/set': { request: { active: boolean }; response: PageState };
  /** Popup to content script: add a template's rules to the page. */
  'template/apply': {
    request: { rules: StyleRule[] };
    /** `matched` counts the elements on the page that the template affects. */
    response: PageState & { matched: number };
  };
  /** Popup to content script: look for the main video player. */
  'video/detect': { request: null; response: VideoState };
  /** Popup to content script: let the user click the player. */
  'video/pick': { request: null; response: null };
  /** Popup to content script: drop the user's choice for this site. */
  'video/forget': { request: null; response: VideoState };
  /** Popup to content script: turn Cinema Mode on or off. */
  'cinema/set': { request: { active: boolean }; response: PageState };
  /** Background to content script: the keyboard shortcut was used. */
  'cinema/toggle': { request: null; response: PageState };
  /** Popup to content script: let the user click banners away. */
  'zap/start': { request: null; response: null };
  /** Content script to background: hide or show the advert elements of its frame. */
  'adblock/hide': { request: { hidden: boolean }; response: null };
  /** Popup to background: flip a banner removal switch and reload the page. */
  'adblock/set': {
    request: { tabId: number; hostname: string; scope: 'all' | 'site' | 'youtube'; on: boolean };
    response: null;
  };
  /** Popup to background: turn captions on or off for a tab. */
  'caption/set': { request: { tabId: number; on: boolean }; response: null };
  /** Offscreen document to background: how captioning is going. */
  'caption/event': { request: CaptionEvent; response: null };
  /** Background to offscreen document: listen to this captured tab. */
  'offscreen/start': { request: { streamId: string }; response: null };
  /** Background to offscreen document: stop listening. */
  'offscreen/stop': { request: null; response: null };
  /** Background to the captions script: what was heard. */
  'caption/text': { request: { text: string; final: boolean }; response: null };
  /** Background to the captions script: what was heard, in Vietnamese. */
  'caption/translation': { request: { text: string; final: boolean }; response: null };
  /** Background to the captions script: take the captions away. */
  'caption/hide': { request: null; response: null };
  /** Background to the captions script: show the video's own subtitles, if any. */
  'caption/subtitles': { request: { videoId: string }; response: boolean };
  /** Captions script to background: translate a subtitle line. */
  'caption/translate': { request: { text: string }; response: string };
  /** Captions script to background: the page shows another video now. */
  'caption/moved': { request: null; response: null };
  /** Captions script to background: what a word means. */
  'dictionary/lookup': { request: { word: string }; response: Answer };
  /** Captions script to background: the vocabulary sets, and which have the word. */
  'vocabulary/sets': { request: { word: string }; response: SetChoice[] };
  /** Captions script to background: keep a word in a set, new when `id` is empty. */
  'vocabulary/add': {
    request: { id: string; name: string; word: unknown };
    response: { added: boolean; name: string };
  };
  /** Background to offscreen document: translate a word or a subtitle line. */
  'offscreen/translate': { request: { text: string }; response: string };
  /** Content script to background: load the visual editor into this page. */
  'editor/load': { request: null; response: null };
  /** Content script to background: load the pop-up guard into this page. */
  'protect/guard': { request: null; response: null };
}

export type MessageType = keyof Protocol;
export type Payload<T extends MessageType> = Protocol[T]['request'];
export type Reply<T extends MessageType> = Protocol[T]['response'];

export interface Message<T extends MessageType = MessageType> {
  type: T;
  payload: Payload<T>;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

type Validators = { [T in MessageType]: (payload: unknown) => payload is Payload<T> };

const isSwitch = (payload: unknown): payload is { active: boolean } =>
  typeof payload === 'object' &&
  payload !== null &&
  'active' in payload &&
  typeof payload.active === 'boolean';

const isRecord = (payload: unknown): payload is Record<string, unknown> =>
  typeof payload === 'object' && payload !== null;

const validators: Validators = {
  'caption/set': (payload): payload is Payload<'caption/set'> =>
    isRecord(payload) &&
    Number.isInteger(payload.tabId) &&
    typeof payload.on === 'boolean',
  'caption/event': (payload): payload is CaptionEvent =>
    isRecord(payload) &&
    ((payload.kind === 'status' && typeof payload.status === 'string') ||
      (payload.kind === 'text' &&
        typeof payload.text === 'string' &&
        typeof payload.final === 'boolean') ||
      (payload.kind === 'translation' &&
        typeof payload.text === 'string' &&
        typeof payload.final === 'boolean') ||
      (payload.kind === 'ended' && typeof payload.message === 'string')),
  'offscreen/start': (payload): payload is Payload<'offscreen/start'> =>
    isRecord(payload) && typeof payload.streamId === 'string',
  'offscreen/stop': (payload): payload is null => payload === null,
  'caption/text': (payload): payload is Payload<'caption/text'> =>
    isRecord(payload) && typeof payload.text === 'string' && typeof payload.final === 'boolean',
  'caption/translation': (payload): payload is Payload<'caption/translation'> =>
    isRecord(payload) && typeof payload.text === 'string' && typeof payload.final === 'boolean',
  'caption/hide': (payload): payload is null => payload === null,
  'adblock/set': (payload): payload is Payload<'adblock/set'> =>
    typeof payload === 'object' &&
    payload !== null &&
    'tabId' in payload &&
    Number.isInteger(payload.tabId) &&
    'hostname' in payload &&
    typeof payload.hostname === 'string' &&
    /^[a-z0-9.-]{1,253}$/i.test(payload.hostname) &&
    'scope' in payload &&
    (payload.scope === 'all' || payload.scope === 'site' || payload.scope === 'youtube') &&
    'on' in payload &&
    typeof payload.on === 'boolean',
  'adblock/hide': (payload): payload is Payload<'adblock/hide'> =>
    typeof payload === 'object' &&
    payload !== null &&
    'hidden' in payload &&
    typeof payload.hidden === 'boolean',
  'page/connect': (payload): payload is Payload<'page/connect'> =>
    typeof payload === 'object' &&
    payload !== null &&
    'tabId' in payload &&
    Number.isInteger(payload.tabId),
  'content/ping': (payload): payload is null => payload === null,
  'editor/set': isSwitch,
  'cinema/set': isSwitch,
  'cinema/toggle': (payload): payload is null => payload === null,
  'template/apply': (payload): payload is Payload<'template/apply'> =>
    typeof payload === 'object' &&
    payload !== null &&
    'rules' in payload &&
    Array.isArray(payload.rules) &&
    payload.rules.every(isStyleRule),
  'video/detect': (payload): payload is null => payload === null,
  'video/pick': (payload): payload is null => payload === null,
  'video/forget': (payload): payload is null => payload === null,
  'protect/guard': (payload): payload is null => payload === null,
  'caption/subtitles': (payload): payload is Payload<'caption/subtitles'> =>
    isRecord(payload) && typeof payload.videoId === 'string',
  'caption/translate': (payload): payload is Payload<'caption/translate'> =>
    isRecord(payload) && typeof payload.text === 'string' && payload.text.length <= 600,
  'caption/moved': (payload): payload is null => payload === null,
  'dictionary/lookup': (payload): payload is Payload<'dictionary/lookup'> =>
    isRecord(payload) && typeof payload.word === 'string' && payload.word.length <= 60,
  'vocabulary/sets': (payload): payload is Payload<'vocabulary/sets'> =>
    isRecord(payload) && typeof payload.word === 'string',
  'vocabulary/add': (payload): payload is Payload<'vocabulary/add'> =>
    isRecord(payload) &&
    typeof payload.id === 'string' &&
    typeof payload.name === 'string' &&
    isRecord(payload.word),
  'offscreen/translate': (payload): payload is Payload<'offscreen/translate'> =>
    isRecord(payload) && typeof payload.text === 'string' && payload.text.length <= 600,
  'editor/load': (payload): payload is null => payload === null,
  'zap/start': (payload): payload is null => payload === null,
};

function isMessage<T extends MessageType>(value: unknown, type: T): value is Message<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === type &&
    'payload' in value &&
    validators[type](value.payload)
  );
}

type Listener = (
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (result: Result<unknown>) => void,
) => boolean;

/**
 * Builds an `onMessage` listener for one message type. Messages of other types,
 * with invalid payloads or from other extensions are left unanswered.
 */
export function createListener<T extends MessageType>(
  type: T,
  handle: (payload: Payload<T>, sender: chrome.runtime.MessageSender) => Promise<Reply<T>> | Reply<T>,
): Listener {
  return (message, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id || !isMessage(message, type)) return false;

    void (async () => {
      try {
        sendResponse({ ok: true, data: await handle(message.payload, sender) });
      } catch (error) {
        sendResponse({ ok: false, error: toErrorMessage(error) });
      }
    })();
    // Keeps the reply channel open until sendResponse is called.
    return true;
  };
}

export function sendToBackground<T extends MessageType>(
  type: T,
  payload: Payload<T>,
): Promise<Result<Reply<T>>> {
  return toResult(() => chrome.runtime.sendMessage({ type, payload }));
}

export function sendToTab<T extends MessageType>(
  tabId: number,
  type: T,
  payload: Payload<T>,
): Promise<Result<Reply<T>>> {
  return toResult(() => chrome.tabs.sendMessage(tabId, { type, payload }));
}

async function toResult<T>(send: () => Promise<Result<T> | undefined>): Promise<Result<T>> {
  try {
    return (await send()) ?? { ok: false, error: 'No reply received.' };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
