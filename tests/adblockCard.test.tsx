// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AdblockCard } from '../src/options/AdblockCard';
import { getAdblock } from '../src/storage/adblock';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AdblockCard', () => {
  it('turns removal off everywhere and brings back an excluded site', async () => {
    stubStorage({ adblock: { enabled: true, excluded: ['a.test'] } });
    render(<AdblockCard />);

    fireEvent.click(await screen.findByRole('button', { name: 'Remove banners on a.test again' }));
    await vi.waitFor(() => {
      expect(screen.queryByText('Sites left alone:')).toBeNull();
    });
    fireEvent.click(screen.getByRole('switch', { name: 'Remove banners on all websites' }));

    await vi.waitFor(async () => {
      await expect(getAdblock()).resolves.toEqual({ enabled: false, youtube: false, excluded: [] });
    });
  });
});
