// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Popup } from '../src/popup/Popup';

describe('Popup', () => {
  afterEach(cleanup);

  it('shows the product name and version', () => {
    render(<Popup version="9.8.7" connect={() => new Promise(() => undefined)} />);

    expect(screen.getByRole('heading', { name: 'Layzen' })).toBeDefined();
    expect(screen.getByText('v9.8.7')).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('Connecting to this page…');
  });

  it('shows the connected site', async () => {
    const connect = () => Promise.resolve({ ok: true as const, data: { hostname: 'example.com' } });
    render(<Popup version="1" connect={connect} />);

    expect(await screen.findByText('Connected to example.com.')).toBeDefined();
  });

  it('shows why a page cannot be used', async () => {
    const connect = () => Promise.resolve({ ok: false as const, error: 'Not here.' });
    render(<Popup version="1" connect={connect} />);

    expect(await screen.findByText('Not here.')).toBeDefined();
  });
});
