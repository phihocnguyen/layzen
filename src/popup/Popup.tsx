import { useEffect, useState } from 'react';

import type { PageState, Result } from '../shared/messaging';
import type { Template } from '../shared/types';
import { ApplyTemplate } from './ApplyTemplate';
import { AutoApply } from './AutoApply';
import type { SiteAccess } from './autoApplyAccess';
import type { Connection } from './connectActiveTab';
import { VideoStatus, type VideoControls } from './VideoStatus';

interface PopupProps {
  version: string;
  connect: () => Promise<Result<Connection>>;
  setEditing: (tabId: number, active: boolean) => Promise<Result<PageState>>;
  setCinema: (tabId: number, active: boolean) => Promise<Result<PageState>>;
  /** Called once the page has changed, so the popup can get out of the way. */
  onPageChanged: () => void;
  onOpenDashboard: () => void;
  siteAccess: SiteAccess;
  applyTemplate: (tabId: number, template: Template) => Promise<number | null>;
  videoControls: (tabId: number) => VideoControls;
}

const BUTTON = 'mt-3 w-full cursor-pointer rounded px-3 py-2 text-sm font-medium';

export function Popup(props: PopupProps) {
  const { version, connect, setEditing, onPageChanged, onOpenDashboard } = props;
  const [connection, setConnection] = useState<Result<Connection> | null>(null);

  useEffect(() => {
    let active = true;
    void connect().then((result) => {
      if (active) setConnection(result);
    });
    return () => {
      active = false;
    };
  }, [connect]);

  const [problem, setProblem] = useState('');

  async function toggleEditing({ tabId, editing }: Connection) {
    const result = await setEditing(tabId, !editing);
    if (result.ok) onPageChanged();
    else setConnection(result);
  }

  async function toggleCinema({ tabId, cinema }: Connection) {
    const result = await props.setCinema(tabId, !cinema);
    if (result.ok) onPageChanged();
    else setProblem(result.error);
  }

  return (
    <main className="w-80 bg-slate-950 p-4 text-slate-100">
      <header className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold">Layzen</h1>
        <span className="text-xs text-slate-400">v{version}</span>
      </header>
      <p role="status" className="mt-2 text-sm break-words text-slate-300">
        {describe(connection)}
      </p>
      {connection?.ok && (
        <button
          type="button"
          onClick={() => void toggleEditing(connection.data)}
          className={`${BUTTON} bg-indigo-600 hover:bg-indigo-500`}
        >
          {connection.data.editing ? 'Stop editing' : 'Start editing'}
        </button>
      )}
      {connection?.ok && (
        <button
          type="button"
          onClick={() => void toggleCinema(connection.data)}
          className={`${BUTTON} bg-slate-800 hover:bg-slate-700`}
        >
          {connection.data.cinema ? 'Exit Cinema Mode' : 'Cinema Mode'}
        </button>
      )}
      {problem && (
        <p role="alert" className="mt-2 text-sm text-amber-400">
          {problem}
        </p>
      )}
      {connection?.ok && <VideoStatus controls={props.videoControls(connection.data.tabId)} />}
      {connection?.ok && (
        <ApplyTemplate
          apply={(template) => props.applyTemplate(connection.data.tabId, template)}
        />
      )}
      {connection?.ok && connection.data.hostname && (
        <AutoApply hostname={connection.data.hostname} access={props.siteAccess} />
      )}
      <button
        type="button"
        onClick={onOpenDashboard}
        className={`${BUTTON} bg-slate-800 hover:bg-slate-700`}
      >
        Open dashboard
      </button>
    </main>
  );
}

function describe(connection: Result<Connection> | null): string {
  if (!connection) return 'Connecting to this page…';
  if (!connection.ok) return connection.error;
  return `Connected to ${connection.data.hostname || 'this page'}.`;
}
