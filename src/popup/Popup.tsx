interface PopupProps {
  version: string;
}

export function Popup({ version }: PopupProps) {
  return (
    <main className="w-80 bg-slate-950 p-4 text-slate-100">
      <header className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold">Layzen</h1>
        <span className="text-xs text-slate-400">v{version}</span>
      </header>
      <p className="mt-2 text-sm text-slate-300">
        Website customization tools will appear here.
      </p>
    </main>
  );
}
