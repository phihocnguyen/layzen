import { originFor } from '../shared/origins';
import type { SiteProfile } from '../shared/types';
import { deleteProfile, listProfiles, saveProfile } from '../storage/profiles';
import { saveTemplate } from '../storage/templates';
import { useStored } from '../ui/useStored';
import { CARD, DANGER, SECONDARY } from '../ui/styles';

/** Forgets a site: its saved layout and any access granted for it. */
async function forget(hostname: string): Promise<void> {
  await deleteProfile(hostname);
  await chrome.permissions.remove({ origins: [originFor(hostname)] }).catch(() => false);
}

function SiteRow({ profile }: { profile: SiteProfile }) {
  const { hostname, enabled, rules, updatedAt } = profile;
  return (
    <li className={`${CARD} flex items-center justify-between gap-4 p-4`}>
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
            className="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-slate-700 transition before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition checked:bg-indigo-500 checked:before:translate-x-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            checked={enabled}
            onChange={(event) => {
              void saveProfile({ ...profile, enabled: event.target.checked });
            }}
          />
          Enabled
        </label>
        <button
          type="button"
          className={`${SECONDARY} px-3 py-1.5`}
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
          className={`${DANGER} px-3 py-1.5`}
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
      <p className={`${CARD} mt-4 p-8 text-center text-sm text-slate-300`}>
        No saved sites yet. Open a website, click the Layzen icon and choose Start editing.
      </p>
    );
  }
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {profiles.map((profile) => (
        <SiteRow key={profile.hostname} profile={profile} />
      ))}
    </ul>
  );
}
