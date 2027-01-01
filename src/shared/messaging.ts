/** Every message Layzen sends, with the payload it carries and the reply it expects. */
export interface Protocol {
  /** Popup to background: load the content script into a tab. */
  'page/connect': { request: { tabId: number }; response: { hostname: string } };
  /** Background to content script: confirm it is running. */
  'content/ping': { request: null; response: { hostname: string } };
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

const validators: Validators = {
  'page/connect': (payload): payload is Payload<'page/connect'> =>
    typeof payload === 'object' &&
    payload !== null &&
    'tabId' in payload &&
    Number.isInteger(payload.tabId),
  'content/ping': (payload): payload is null => payload === null,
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
