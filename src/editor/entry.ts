// Built on its own and injected the first time the editor is opened, so that
// pages which only need their saved layout do not carry React.
import { createEditor } from './createEditor';

globalThis.layzenCreateEditor = createEditor;
