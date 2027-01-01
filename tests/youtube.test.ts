// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { installPruner, pruneAds } from '../src/protect/youtube';

describe('pruneAds', () => {
  it('removes advert lists, also inside wrapped replies', () => {
    const data = [{ playerResponse: { adSlots: [1], videoDetails: 'v' } }, { playerAds: [2] }];

    expect(pruneAds(data)).toEqual([{ playerResponse: { videoDetails: 'v' } }, {}]);
  });

  it.each([null, 3, 'adSlots'])('leaves %s as it is', (value) => {
    expect(pruneAds(value)).toBe(value);
  });
});

describe('installPruner', () => {
  it('prunes parsed text, fetched replies and the data written into the page', async () => {
    class Reply {
      json() {
        return Promise.resolve({ adPlacements: [1], id: 2 });
      }
    }
    const page = {
      JSON: { parse: JSON.parse },
      Response: Reply,
    } as unknown as Window & typeof globalThis & { ytInitialPlayerResponse?: unknown };

    installPruner(page);

    expect(page.JSON.parse('{"playerAds":[1],"id":1}')).toEqual({ id: 1 });
    await expect(new page.Response().json()).resolves.toEqual({ id: 2 });
    page.ytInitialPlayerResponse = { adSlots: [1], id: 3 };
    expect(page.ytInitialPlayerResponse).toEqual({ id: 3 });
  });
});
