import { getAdblock, saveAdblock } from '../storage/adblock';
import { CARD, SECONDARY } from '../ui/styles';
import { Switch, SWITCH_ROW } from '../ui/Switch';
import { useStored } from '../ui/useStored';

/** Advert removal for every website, and the sites it leaves alone. */
export function AdblockCard() {
  const adblock = useStored(getAdblock);

  if (!adblock) return null;
  const { enabled, excluded } = adblock;

  function change(next: boolean): void {
    void saveAdblock({ enabled: next });
    // Hiding needs access to every website, which only a click can ask for.
    if (next) void chrome.permissions.request({ origins: ['*://*/*'] }).catch(() => false);
  }

  return (
    <div className={`${CARD} mt-4 p-4`}>
      <label className={SWITCH_ROW}>
        Remove banners on all websites
        <Switch
          checked={enabled}
          onChange={(event) => {
            change(event.target.checked);
          }}
        />
      </label>
      {excluded.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          Sites left alone:
          {excluded.map((host) => (
            <button
              key={host}
              type="button"
              className={`${SECONDARY} px-2 py-1 text-xs`}
              aria-label={`Remove banners on ${host} again`}
              onClick={() => {
                void saveAdblock({ excluded: excluded.filter((item) => item !== host) });
              }}
            >
              {host} ✕
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
