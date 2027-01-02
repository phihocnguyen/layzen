import { useEffect, useState } from 'react';

import type { PageState, Result } from '../shared/messaging';
import { Icon, Logo } from '../ui/Icon';
import { PRIMARY, SECONDARY } from '../ui/styles';
import type { AllSitesAccess, SiteAccess } from './autoApplyAccess';
import type { Connection } from './connectActiveTab';
import { DarkSite } from './DarkSite';
import { LiveCaption } from './LiveCaption';
import { ProtectSite } from './ProtectSite';
import { RemoveBanners } from './RemoveBanners';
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
  allSites: AllSitesAccess;
  youtubeAccess: AllSitesAccess;
  setCaption: (tabId: number, on: boolean) => Promise<{ ok: boolean }>;
  setRemoval: (
    tabId: number,
    hostname: string,
    scope: 'all' | 'site' | 'youtube',
    on: boolean,
  ) => Promise<{ ok: boolean }>;
  videoControls: (tabId: number) => VideoControls;
  removeBanners: (tabId: number) => Promise<unknown>;
}

// The two main actions sit side by side.
const TILE = 'flex-col py-3';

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
    <main className="flex w-80 flex-col gap-3 bg-slate-950 p-4 text-slate-100">
      <header className="flex items-center gap-3">
        <Logo />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-base font-semibold tracking-tight">Layzen</h1>
            <span className="text-[11px] text-slate-400">v{version}</span>
          </div>
          <p role="status" className="flex items-center gap-1.5 text-xs break-all text-slate-400">
            <span
              aria-hidden="true"
              className={`size-1.5 shrink-0 rounded-full ${connection?.ok ? 'bg-emerald-500' : 'bg-amber-400'}`}
            />
            {describe(connection)}
          </p>
        </div>
      </header>
      {connection?.ok && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void toggleEditing(connection.data)}
            className={`${PRIMARY} ${TILE}`}
          >
            <Icon name="edit" className="size-5" />
            {connection.data.editing ? 'Stop editing' : 'Start editing'}
          </button>
          <button
            type="button"
            onClick={() => void toggleCinema(connection.data)}
            className={`${SECONDARY} ${TILE}`}
          >
            <Icon name="cinema" className="size-5" />
            {connection.data.cinema ? 'Exit Cinema Mode' : 'Cinema Mode'}
          </button>
        </div>
      )}
      {problem && (
        <p role="alert" className="text-sm text-amber-400">
          {problem}
        </p>
      )}
      {connection?.ok && (
        <LiveCaption
          tabId={connection.data.tabId}
          set={(on) => props.setCaption(connection.data.tabId, on)}
        />
      )}
      {connection?.ok && connection.data.hostname && (
        <DarkSite hostname={connection.data.hostname} access={props.siteAccess} />
      )}
      {connection?.ok && <VideoStatus controls={props.videoControls(connection.data.tabId)} />}
      {connection?.ok && connection.data.hostname && (
        <RemoveBanners
          hostname={connection.data.hostname}
          access={props.allSites}
          youtube={props.youtubeAccess}
          apply={(scope, on) =>
            props.setRemoval(connection.data.tabId, connection.data.hostname, scope, on)
          }
        />
      )}
      {connection?.ok && connection.data.hostname && (
        <ProtectSite
          hostname={connection.data.hostname}
          access={props.siteAccess}
          removeBanners={() => props.removeBanners(connection.data.tabId)}
          onPageChanged={onPageChanged}
        />
      )}
      <a href="options.html#vocabulary" target="_blank" rel="noreferrer" className={`${SECONDARY} py-2`}>
        <Icon name="vocabulary" />
        Từ vựng
      </a>
      <button type="button" onClick={onOpenDashboard} className={`${SECONDARY} py-2`}>
        Open dashboard
        <Icon name="arrow" />
      </button>
    </main>
  );
}

function describe(connection: Result<Connection> | null): string {
  if (!connection) return 'Connecting to this page…';
  if (!connection.ok) return connection.error;
  return `Connected to ${connection.data.hostname || 'this page'}.`;
}
