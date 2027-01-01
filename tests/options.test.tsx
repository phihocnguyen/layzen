// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Options } from '../src/options/Options';
import { sectionFromHash } from '../src/options/sections';
import { stubStorage } from './fakeStorage';

beforeEach(() => {
  stubStorage();
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  window.location.hash = '';
});

describe('sectionFromHash', () => {
  it.each([
    ['#about', 'about'],
    ['#templates', 'templates'],
    ['', 'sites'],
    ['#unknown', 'sites'],
  ])('maps "%s" to %s', (hash, id) => {
    expect(sectionFromHash(hash).id).toBe(id);
  });
});

describe('Options', () => {
  const heading = () => screen.getByRole('heading', { level: 2 }).textContent;

  it('opens the section in the URL and marks its link', () => {
    window.location.hash = '#settings';
    render(<Options version="1" />);

    expect(heading()).toBe('Settings');
    expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('aria-current')).toBe('page');
  });

  it('follows changes to the URL', () => {
    render(<Options version="1" />);
    expect(heading()).toBe('Sites');

    act(() => {
      window.location.hash = '#about';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(heading()).toBe('About');
  });
});
