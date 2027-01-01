// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Connection } from '../src/popup/connectActiveTab';
import { Popup } from '../src/popup/Popup';
import { stubStorage } from './fakeStorage';

const page: Connection = { tabId: 4, hostname: 'example.com', editing: false, cinema: false };

function renderPopup(overrides: Partial<Parameters<typeof Popup>[0]> = {}) {
  const props = {
    version: '9.8.7',
    connect: () => Promise.resolve({ ok: true as const, data: page }),
    setEditing: vi.fn(() => Promise.resolve({ ok: true as const, data: page })),
    onPageChanged: vi.fn(),
    setCinema: vi.fn(() => Promise.resolve({ ok: true as const, data: page })),
    onOpenDashboard: vi.fn(),
    removeBanners: vi.fn(() => Promise.resolve(null)),
    videoControls: () => ({
      detect: () => Promise.resolve({ found: true, label: 'video#main', manual: false }),
      forget: () => Promise.resolve(null),
      pick: () => undefined,
    }),
    setRemoval: vi.fn(() => Promise.resolve({ ok: true })),
    setCaption: vi.fn(() => Promise.resolve({ ok: true })),
    youtubeAccess: { has: () => Promise.resolve(true), request: vi.fn(() => Promise.resolve(true)) },
    allSites: { has: () => Promise.resolve(true), request: vi.fn(() => Promise.resolve(true)) },
    siteAccess: {
      isAllowed: () => new Promise<boolean>(() => undefined),
      allow: () => Promise.resolve(true),
    },
    ...overrides,
  };
  render(<Popup {...props} />);
  return props;
}

describe('Popup', () => {
  beforeEach(() => {
    stubStorage();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the product name and version while connecting', () => {
    renderPopup({ connect: () => new Promise(() => undefined) });

    expect(screen.getByRole('heading', { name: 'Layzen' })).toBeDefined();
    expect(screen.getByText('v9.8.7')).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('Connecting to this page…');
    expect(screen.queryByRole('button', { name: /editing/ })).toBeNull();
  });

  it('shows why a page cannot be used, without offering to edit it', async () => {
    renderPopup({ connect: () => Promise.resolve({ ok: false, error: 'Not here.' }) });

    expect(await screen.findByText('Not here.')).toBeDefined();
    expect(screen.queryByRole('button', { name: /editing/ })).toBeNull();
  });

  it.each([
    { editing: false, label: 'Start editing', active: true },
    { editing: true, label: 'Stop editing', active: false },
  ])('offers "$label" and applies it', async ({ editing, label, active }) => {
    const props = renderPopup({
      connect: () => Promise.resolve({ ok: true, data: { ...page, editing } }),
    });

    (await screen.findByRole('button', { name: label })).click();

    expect(props.setEditing).toHaveBeenCalledWith(4, active);
    await vi.waitFor(() => {
      expect(props.onPageChanged).toHaveBeenCalledOnce();
    });
    expect(screen.getByText('Connected to example.com.')).toBeDefined();
  });

  it('stays open and shows the error when editing cannot start', async () => {
    const props = renderPopup({
      setEditing: () => Promise.resolve({ ok: false, error: 'The page went away.' }),
    });

    (await screen.findByRole('button', { name: 'Start editing' })).click();

    expect(await screen.findByText('The page went away.')).toBeDefined();
    expect(props.onPageChanged).not.toHaveBeenCalled();
  });

  it('says which video it found', async () => {
    renderPopup();

    expect(await screen.findByText('Video found: video#main')).toBeDefined();
  });

  it('starts Cinema Mode, or says why it cannot', async () => {
    const props = renderPopup();
    (await screen.findByRole('button', { name: 'Cinema Mode' })).click();
    expect(props.setCinema).toHaveBeenCalledWith(4, true);
    cleanup();

    renderPopup({ setCinema: () => Promise.resolve({ ok: false, error: 'No video.' }) });
    (await screen.findByRole('button', { name: 'Cinema Mode' })).click();
    expect(await screen.findByText('No video.')).toBeDefined();
  });

  it('starts removing banners and gets out of the way', async () => {
    const props = renderPopup();

    (await screen.findByRole('button', { name: 'Remove a banner' })).click();

    expect(props.removeBanners).toHaveBeenCalledWith(4);
    await vi.waitFor(() => {
      expect(props.onPageChanged).toHaveBeenCalledOnce();
    });
  });

  it('turns removal on and stays open', async () => {
    const props = renderPopup();

    (await screen.findByRole('switch', { name: 'Remove banners' })).click();

    expect(props.allSites.request).toHaveBeenCalledOnce();
    expect(props.setRemoval).toHaveBeenCalledWith(4, 'example.com', 'all', true);
    expect(props.onPageChanged).not.toHaveBeenCalled();
  });

  it('leaves one site alone with its own switch', async () => {
    stubStorage({ adblock: { enabled: true } });
    const props = renderPopup();

    (await screen.findByRole('switch', { name: 'On this site', checked: true })).click();

    expect(props.setRemoval).toHaveBeenCalledWith(4, 'example.com', 'site', false);
    expect(props.allSites.request).not.toHaveBeenCalled();
  });

  it('says when a switch could not be saved', async () => {
    renderPopup({ setRemoval: () => Promise.resolve({ ok: false }) });

    (await screen.findByRole('switch', { name: 'Remove banners' })).click();

    expect((await screen.findByRole('alert')).textContent).toContain('Reload Layzen');
  });

  it('has a switch of its own for YouTube adverts', async () => {
    const props = renderPopup();

    (await screen.findByRole('switch', { name: 'Block YouTube ads' })).click();

    expect(props.youtubeAccess.request).toHaveBeenCalledOnce();
    expect(props.allSites.request).not.toHaveBeenCalled();
    expect(props.setRemoval).toHaveBeenCalledWith(4, 'example.com', 'youtube', true);
  });

  it('turns Live Caption on in the chosen language', async () => {
    const props = renderPopup();

    fireEvent.change(await screen.findByRole('combobox'), { target: { value: 'vi' } });
    screen.getByRole('switch', { name: 'Live Caption' }).click();

    await vi.waitFor(() => {
      expect(props.setCaption).toHaveBeenCalledWith(4, true, 'vi');
    });
  });

  it('opens the dashboard', () => {
    const props = renderPopup();

    screen.getByRole('button', { name: 'Open dashboard' }).click();

    expect(props.onOpenDashboard).toHaveBeenCalledOnce();
  });
});
