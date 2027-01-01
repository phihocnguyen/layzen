import { useEffect, useState } from 'react';

import type { Reply, Result } from '../shared/messaging';

interface PopupProps {
  version: string;
  connect: () => Promise<Result<Reply<'page/connect'>>>;
  onOpenDashboard: () => void;
}

export function Popup({ version, connect, onOpenDashboard }: PopupProps) {
  const [connection, setConnection] = useState<Result<Reply<'page/connect'>> | null>(null);

  useEffect(() => {
    let active = true;
    void connect().then((result) => {
      if (active) setConnection(result);
    });
    return () => {
      active = false;
    };
  }, [connect]);

  return (
    <main className="w-80 bg-slate-950 p-4 text-slate-100">
      <header className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold">Layzen</h1>
        <span className="text-xs text-slate-400">v{version}</span>
      </header>
      <p role="status" className="mt-2 text-sm break-words text-slate-300">
        {describe(connection)}
      </p>
      <button
        type="button"
        onClick={onOpenDashboard}
        className="mt-4 w-full cursor-pointer rounded bg-indigo-600 px-3 py-2 text-sm font-medium hover:bg-indigo-500"
      >
        Open dashboard
      </button>
    </main>
  );
}

function describe(connection: Result<Reply<'page/connect'>> | null): string {
  if (!connection) return 'Connecting to this page…';
  if (!connection.ok) return connection.error;
  return `Connected to ${connection.data.hostname || 'this page'}.`;
}
