import { originFor } from '../shared/origins';
import type { SiteProfile } from '../shared/types';
import { deleteProfile, listProfiles, saveProfile } from '../storage/profiles';
import { saveTemplate } from '../storage/templates';
import { useStored } from '../ui/useStored';
import { BUTTON } from './styles';

/** Forgets a site: its saved layout and any access granted for it. */
async function forget(hostname: string): Promise<void> {
  await deleteProfile(hostname);
  await chrome.permissions.remove({ origins: [originFor(hostname)] }).catch(() => false);
}

function SiteRow({ profile }: { profile: SiteProfile }) {
  const { hostname, enabled, rules, updatedAt } = profile;
  return (
    <li className="flex items-center justify-between gap-4 rounded-lg bg-slate-900 p-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{hostname}</p>
        <p className="text-xs text-slate-400">
          {rules.length} changed {rules.length === 1 ? 'element' : 'elements'} · updated{' '}
          {new Date(updatedAt).toLocaleDateString()}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => {
              void saveProfile({ ...profile, enabled: event.target.checked });
            }}
          />
          Enabled
        </label>
        <button
          type="button"
          className={BUTTON}
          aria-label={`Save ${hostname} as template`}
          onClick={() => {
            const name = window.prompt('Template name', hostname)?.trim();
            if (name) void saveTemplate({ id: crypto.randomUUID(), name: name.slice(0, 80), rules });
          }}
        >
          Save as template
        </button>
        <button
          type="button"
          className={BUTTON}
          aria-label={`Delete ${hostname}`}
          onClick={() => {
            if (window.confirm(`Delete the saved layout for ${hostname}?`)) void forget(hostname);
          }}
        >
          Delete
        </button>
      </div>
    </li>
  );
}

export function SitesSection() {
  const profiles = useStored(listProfiles);

  if (!profiles) return <p className="mt-2 text-sm text-slate-300">Loading…</p>;
  if (profiles.length === 0) {
    return (
      <p className="mt-2 text-sm text-slate-300">
        No saved sites yet. Open a website, click the Layzen icon and choose Start editing.
      </p>
    );
  }
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {profiles.map((profile) => (
        <SiteRow key={profile.hostname} profile={profile} />
      ))}
    </ul>
  );
}
