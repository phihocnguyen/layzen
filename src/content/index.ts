import { createStyleEngine } from '../customization/styleEngine';
import { createEditor } from '../editor/createEditor';
import { createSession } from '../editor/session';
import { createListener, type PageState } from '../shared/messaging';
import { persistLayout } from './persistLayout';

declare global {
  var layzenDispose: (() => void) | undefined;
}

// A newer injection replaces whatever an earlier copy left behind.
try {
  globalThis.layzenDispose?.();
} catch {
  // A copy left over from before an extension reload can no longer reach the Chrome APIs.
}

const session = createSession(createStyleEngine());
const editor = createEditor(session);
// Pages without a hostname, such as local files, have nothing to save the layout under.
const layout = location.hostname ? persistLayout(session, location.hostname) : null;
const sync = async (): Promise<void> => {
  await layout?.sync();
};
const pageState = (): PageState => ({ hostname: location.hostname, editing: editor.isOpen() });

const listeners = [
  createListener('content/ping', async () => {
    await sync();
    return pageState();
  }),
  createListener('editor/set', async ({ active }) => {
    if (active) {
      await sync();
      editor.open();
    } else {
      editor.close();
    }
    return pageState();
  }),
];
listeners.forEach((listener) => {
  chrome.runtime.onMessage.addListener(listener);
});

globalThis.layzenDispose = () => {
  layout?.stop();
  editor.dispose();
  listeners.forEach((listener) => {
    chrome.runtime.onMessage.removeListener(listener);
  });
};

void sync();
