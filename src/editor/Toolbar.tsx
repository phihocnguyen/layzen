interface ToolbarProps {
  /** The name of the selected element, if any. */
  selection: string | null;
  /** The CSS selector of the selected element, shown as a tooltip. */
  selector: string | null;
  canUndo: boolean;
  canRedo: boolean;
  /** Whether the page has any changes to reset. */
  canReset: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onClearSelection: () => void;
  onClose: () => void;
}

const BUTTON =
  'cursor-pointer rounded-md bg-pink-200 px-2 py-1 font-medium hover:bg-pink-300 disabled:cursor-default disabled:opacity-40';

export function Toolbar(props: ToolbarProps) {
  const { selection, selector, onClearSelection, onClose } = props;

  return (
    <div
      role="toolbar"
      aria-label="Layzen editor"
      className="toolbar flex max-w-[560px] flex-wrap items-center justify-end gap-2 rounded-lg border border-pink-200 bg-pink-50 px-3 py-2 font-sans text-sm leading-5 text-pink-950"
    >
      <strong className="font-semibold text-pink-700">Layzen</strong>
      <span role="status" title={selector ?? undefined} className="text-pink-900">
        {selection ? `Selected: ${selection}` : 'Click an element to select it'}
      </span>
      {selection && (
        <button
          type="button"
          onClick={onClearSelection}
          aria-label="Clear selection"
          title="Clear selection (Esc)"
          className={BUTTON}
        >
          ✕
        </button>
      )}
      <button
        type="button"
        onClick={props.onUndo}
        disabled={!props.canUndo}
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
        className={BUTTON}
      >
        ↶
      </button>
      <button
        type="button"
        onClick={props.onRedo}
        disabled={!props.canRedo}
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z or Ctrl+Y)"
        className={BUTTON}
      >
        ↷
      </button>
      <button type="button" onClick={props.onReset} disabled={!props.canReset} className={BUTTON}>
        Reset all
      </button>
      <button type="button" onClick={onClose} aria-label="Close editor" className={BUTTON}>
        Close
      </button>
    </div>
  );
}
