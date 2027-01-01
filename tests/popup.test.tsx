// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Popup } from '../src/popup/Popup';

describe('Popup', () => {
  afterEach(cleanup);

  it('shows the product name and version', () => {
    render(<Popup version="9.8.7" />);

    expect(screen.getByRole('heading', { name: 'Layzen' })).toBeDefined();
    expect(screen.getByText('v9.8.7')).toBeDefined();
  });
});
