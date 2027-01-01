// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SitesSection } from '../src/options/SitesSection';
import type { SiteProfile } from '../src/shared/types';
import { stubStorage } from './fakeStorage';

const profile: SiteProfile = {
  hostname: 'a.test',
  enabled: true,
  rules: [{ selector: 'p', declarations: { display: 'none' } }],
  updatedAt: 1,
};

const remove = vi.fn(() => Promise.resolve(true));

function setup(initial: Record<string, unknown>) {
  const data = stubStorage(initial);
  vi.stubGlobal('chrome', { ...chrome, permissions: { remove } });
  render(<SitesSection />);
  return data;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('SitesSection', () => {
  it('explains how to start when nothing is saved', async () => {
    setup({});

    expect(await screen.findByText(/No saved sites yet/)).toBeDefined();
  });

  it('lists sites and turns one off', async () => {
    const data = setup({ 'profile:a.test': profile });

    const toggle = await screen.findByRole<HTMLInputElement>('checkbox', { name: 'Enabled' });
    expect(screen.getByText(/1 changed element /)).toBeDefined();
    fireEvent.click(toggle);

    await vi.waitFor(() => {
      expect(data.get('profile:a.test')).toMatchObject({ enabled: false });
      expect(toggle.checked).toBe(false);
    });
  });

  it('deletes a site and its access only after confirmation', async () => {
    const data = setup({ 'profile:a.test': profile });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const button = await screen.findByRole('button', { name: 'Delete a.test' });

    fireEvent.click(button);
    expect(data.size).toBe(1);

    confirm.mockReturnValue(true);
    fireEvent.click(button);
    expect(await screen.findByText(/No saved sites yet/)).toBeDefined();
    expect(remove).toHaveBeenCalledWith({ origins: ['*://a.test/*'] });
  });
});
