export function Toolbar({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="toolbar"
      aria-label="Layzen editor"
      className="toolbar flex items-center gap-3 rounded-lg bg-slate-950 px-3 py-2 font-sans text-sm leading-5 text-slate-100"
    >
      <strong className="font-semibold">Layzen editor</strong>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close editor"
        className="cursor-pointer rounded-md bg-slate-800 px-2 py-1 hover:bg-slate-700"
      >
        Close
      </button>
    </div>
  );
}
