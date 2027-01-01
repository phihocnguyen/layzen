// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ProtectionSection } from '../src/options/ProtectionSection';
import { ProtectSite } from '../src/popup/ProtectSite';
import { getProtection } from '../src/storage/protection';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ProtectSite', () => {
  it('turns protection on and asks for access', async () => {
    stubStorage();
    const access = {
      isAllowed: () => Promise.resolve(false),
      allow: vi.fn(() => Promise.resolve(false)),
      revoke: () => Promise.resolve(true),
    };
    render(<ProtectSite
        hostname="a.test"
        access={access}
        removeBanners={() => Promise.resolve()}
        onPageChanged={() => undefined}
      />);

    fireEvent.click(await screen.findByRole('checkbox'));

    expect(access.allow).toHaveBeenCalledWith('a.test');
    expect(await screen.findByText(/stops when the page reloads/)).toBeDefined();
    await expect(getProtection('a.test')).resolves.toMatchObject({ enabled: true });
  });
});

describe('ProtectionSection', () => {
  it('lists sites and takes back what they were allowed', async () => {
    stubStorage({ 'protect:a.test': { enabled: true, allowed: ['pay.test'] } });
    render(<ProtectionSection />);

    fireEvent.click(await screen.findByRole('button', { name: 'Stop allowing pay.test' }));

    await waitFor(async () => {
      await expect(getProtection('a.test')).resolves.toEqual({ enabled: true, allowed: [] });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.test' }));
    expect(await screen.findByText(/No protected sites yet/)).toBeDefined();
  });
});
