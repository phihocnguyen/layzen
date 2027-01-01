import type { createEditor } from '../editor/createEditor';
import type { createSession } from '../editor/session';
import { sendToBackground } from '../shared/messaging';

declare global {
  var layzenCreateEditor: typeof createEditor | undefined;
}

/** The visual editor, loaded when it is first opened. */
export function lazyEditor(session: ReturnType<typeof createSession>) {
  let editor: ReturnType<typeof createEditor> | null = null;

  async function open(): Promise<void> {
    if (!editor) {
      if (!globalThis.layzenCreateEditor) {
        const loaded = await sendToBackground('editor/load', null);
        if (!loaded.ok) throw new Error(loaded.error);
      }
      if (!globalThis.layzenCreateEditor) throw new Error('The editor could not be loaded.');
      editor = globalThis.layzenCreateEditor(session);
    }
    editor.open();
  }

  return {
    open,
    isOpen: () => editor?.isOpen() ?? false,
    close: () => {
      editor?.close();
    },
    dispose: () => {
      editor?.dispose();
    },
  };
}
