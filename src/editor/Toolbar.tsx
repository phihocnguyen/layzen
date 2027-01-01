interface ToolbarProps {
  /** The name of the selected element, if any. */
  selection: string | null;
  onClearSelection: () => void;
  onClose: () => void;
}

const BUTTON = 'cursor-pointer rounded-md bg-slate-800 px-2 py-1 hover:bg-slate-700';

export function Toolbar({ selection, onClearSelection, onClose }: ToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Layzen editor"
      className="toolbar flex items-center gap-3 rounded-lg bg-slate-950 px-3 py-2 font-sans text-sm leading-5 text-slate-100"
    >
      <strong className="font-semibold">Layzen editor</strong>
      <span role="status" className="text-slate-300">
        {selection ? `Selected: ${selection}` : 'Click an element to select it'}
      </span>
      {selection && (
        <button type="button" onClick={onClearSelection} className={BUTTON}>
          Clear selection
        </button>
      )}
      <button type="button" onClick={onClose} aria-label="Close editor" className={BUTTON}>
        Close
      </button>
    </div>
  );
}
