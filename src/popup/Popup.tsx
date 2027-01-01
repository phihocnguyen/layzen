import { useEffect, useState } from 'react';

import type { Reply, Result } from '../shared/messaging';

interface PopupProps {
  version: string;
  connect: () => Promise<Result<Reply<'page/connect'>>>;
}

export function Popup({ version, connect }: PopupProps) {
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
    </main>
  );
}

function describe(connection: Result<Reply<'page/connect'>> | null): string {
  if (!connection) return 'Connecting to this page…';
  if (!connection.ok) return connection.error;
  return `Connected to ${connection.data.hostname || 'this page'}.`;
}
