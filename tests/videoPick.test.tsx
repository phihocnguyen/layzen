// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { VideoStatus } from '../src/popup/VideoStatus';
import { getVideoChoice, saveVideoChoice } from '../src/storage/videoChoice';
import { pickPlayer } from '../src/video/pickPlayer';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const pickers = () => document.querySelectorAll('layzen-picker');

describe('pickPlayer', () => {
  it('returns the clicked element and then gets out of the way', () => {
    vi.useFakeTimers();
    const target = document.body.appendChild(document.createElement('div'));
    const onPick = vi.fn();
    pickPlayer(onPick);

    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    vi.runAllTimers();

    expect(onPick).toHaveBeenCalledExactlyOnceWith(target);
    expect(event.defaultPrevented).toBe(true);
    expect(pickers()).toHaveLength(0);
  });

  it('can be cancelled with Escape', () => {
    const onPick = vi.fn();
    pickPlayer(onPick);
    pickPlayer(onPick);
    expect(pickers()).toHaveLength(1);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(pickers()).toHaveLength(0);
  });
});

describe('video choice', () => {
  it('is saved per site', async () => {
    stubStorage();

    await saveVideoChoice('A.test', '#player');

    await expect(getVideoChoice('a.test')).resolves.toBe('#player');
    await expect(getVideoChoice('b.test')).resolves.toBeNull();
  });
});

describe('VideoStatus', () => {
  it('offers to choose, or to go back to automatic detection', async () => {
    const pick = vi.fn();
    const forget = vi.fn(() => Promise.resolve({ found: false, label: '', manual: false }));
    const detect = () => Promise.resolve({ found: true, label: 'div#p', manual: true });
    render(<VideoStatus controls={{ detect, pick, forget }} />);

    expect(await screen.findByText('Your chosen video: div#p')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Use automatic detection' }));
    expect(await screen.findByText('No video found on this page.')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Choose video manually' }));
    expect(pick).toHaveBeenCalledOnce();
  });
});
