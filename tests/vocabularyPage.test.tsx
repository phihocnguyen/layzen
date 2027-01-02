// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { VocabularySection } from '../src/options/VocabularySection';
import { stubStorage } from './fakeStorage';

beforeEach(() => {
  stubStorage();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the vocabulary page', () => {
  it('shows twenty words at a time and searches all of them', async () => {
    const words = Array.from({ length: 45 }, (_, i) => ({ word: `word${String(i + 1)}` }));
    await chrome.storage.local.set({ vocabulary: [{ id: 'a', name: 'A', words }] });
    render(<VocabularySection />);

    await screen.findByText('word1');
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    fireEvent.click(screen.getByRole('button', { name: 'Sau' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sau' }));
    expect(screen.getByText('Trang 3/3 · 45 từ')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'word2' } });
    expect(screen.getByText('word2')).toBeTruthy();
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
