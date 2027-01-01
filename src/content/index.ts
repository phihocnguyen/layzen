import { createEditor } from '../editor/createEditor';
import { createListener, type PageState } from '../shared/messaging';

declare global {
  var layzenDispose: (() => void) | undefined;
}

// A newer injection replaces whatever an earlier copy left behind.
try {
  globalThis.layzenDispose?.();
} catch {
  // A copy left over from before an extension reload can no longer reach the Chrome APIs.
}

const editor = createEditor();
const pageState = (): PageState => ({ hostname: location.hostname, editing: editor.isOpen() });

const listeners = [
  createListener('content/ping', pageState),
  createListener('editor/set', ({ active }) => {
    if (active) editor.open();
    else editor.close();
    return pageState();
  }),
];
listeners.forEach((listener) => {
  chrome.runtime.onMessage.addListener(listener);
});

globalThis.layzenDispose = () => {
  editor.dispose();
  listeners.forEach((listener) => {
    chrome.runtime.onMessage.removeListener(listener);
  });
};
