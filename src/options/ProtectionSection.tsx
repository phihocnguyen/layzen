import { deleteProtection, listProtection, saveProtection } from '../storage/protection';
import { CARD, DANGER, SECONDARY } from '../ui/styles';
import { useStored } from '../ui/useStored';

export function ProtectionSection() {
  const sites = useStored(listProtection);

  if (!sites) return <p className="mt-2 text-sm text-slate-300">Loading…</p>;
  if (sites.length === 0) {
    return (
      <p className={`${CARD} mt-4 p-8 text-center text-sm text-slate-300`}>
        No protected sites yet. Open a website, click the Layzen icon and tick Block pop-ups and
        click traps.
      </p>
    );
  }
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {sites.map(({ hostname, enabled, allowed }) => (
        <li key={hostname} className={`${CARD} p-4`}>
          <div className="flex items-center justify-between gap-4">
            <label className="flex min-w-0 items-center gap-3 font-medium">
              <input
                type="checkbox"
                className="size-4 accent-indigo-500"
                checked={enabled}
                onChange={(event) => {
                  void saveProtection(hostname, { enabled: event.target.checked });
                }}
              />
              <span className="truncate">{hostname}</span>
            </label>
            <button
              type="button"
              className={`${DANGER} px-3 py-1.5`}
              aria-label={`Remove ${hostname}`}
              onClick={() => {
                void deleteProtection(hostname);
              }}
            >
              Remove
            </button>
          </div>
          {allowed.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              Allowed to open:
              {allowed.map((host) => (
                <button
                  key={host}
                  type="button"
                  className={`${SECONDARY} px-2 py-1 text-xs`}
                  aria-label={`Stop allowing ${host}`}
                  onClick={() => {
                    void saveProtection(hostname, {
                      allowed: allowed.filter((item) => item !== host),
                    });
                  }}
                >
                  {host} ✕
                </button>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
