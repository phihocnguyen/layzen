// YouTube's video adverts come from the same servers as its videos, so they
// cannot be told apart by address. Instead the list of adverts is taken out of the
// player's data before the player reads it.

const AD_KEYS = ['adPlacements', 'playerAds', 'adSlots', 'adBreakHeartbeatParams'];

/** Removes the advert lists from player data, wherever a reply keeps it. */
export function pruneAds<T>(data: T): T {
  if (typeof data !== 'object' || data === null) return data;
  if (Array.isArray(data)) {
    data.forEach(pruneAds);
    return data;
  }
  const record = data as Record<string, unknown>;
  for (const key of AD_KEYS) {
    if (key in record) Reflect.deleteProperty(record, key);
  }
  if (record.playerResponse) pruneAds(record.playerResponse);
  return data;
}

/** Prunes everything the page reads as JSON, and the data written into the page. */
export function installPruner(page: Window & typeof globalThis): void {
  const json = page.JSON;
  const parse = json.parse.bind(json);
  json.parse = (text: string, reviver?: Parameters<typeof JSON.parse>[1]) =>
    pruneAds<unknown>(parse(text, reviver));

  const response = page.Response.prototype;
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own `this` below
  const read = response.json;
  response.json = async function (this: Response) {
    return pruneAds<unknown>(await read.call(this));
  };

  // The first video's data is a variable in the page, never parsed as JSON.
  let initial: unknown = pruneAds((page as { ytInitialPlayerResponse?: unknown }).ytInitialPlayerResponse);
  Object.defineProperty(page, 'ytInitialPlayerResponse', {
    configurable: true,
    enumerable: true,
    get: () => initial,
    set: (value: unknown) => {
      initial = pruneAds(value);
    },
  });
}
