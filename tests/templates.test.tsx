// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TemplatesSection } from '../src/options/TemplatesSection';
import { ApplyTemplate } from '../src/popup/ApplyTemplate';
import { BUILT_IN_TEMPLATES, listTemplates, saveTemplate } from '../src/storage/templates';
import { stubStorage } from './fakeStorage';

const own = { id: 'mine', name: 'My layout', rules: [...(BUILT_IN_TEMPLATES[0]?.rules ?? [])] };

beforeEach(() => {
  stubStorage({ 'template:mine': own, 'template:bad': { id: 'bad' } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('templates', () => {
  it('lists built-in ones before valid saved ones', async () => {
    const names = (await listTemplates()).map((template) => template.name);

    expect(names).toEqual([...BUILT_IN_TEMPLATES.map((template) => template.name), 'My layout']);
  });

  it.each([
    { ...own, id: 'builtin-x' },
    { ...own, name: ' ' },
    { ...own, id: '' },
  ])('refuses to save %o', async (template) => {
    await expect(saveTemplate(template)).rejects.toThrow('Invalid template.');
  });

  it('can delete only your own', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TemplatesSection />);

    fireEvent.click(await screen.findByRole('button', { name: 'Delete My layout' }));

    await vi.waitFor(() => {
      expect(screen.queryByText('My layout')).toBeNull();
    });
    expect(screen.queryAllByRole('button', { name: /^Delete/ })).toHaveLength(0);
  });

  it('says when the page has nothing for the template to change', async () => {
    render(<ApplyTemplate apply={() => Promise.resolve(0)} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Apply' }));

    expect(await screen.findByText(/Nothing on this page matches/)).toBeDefined();
  });

  it('applies the chosen template and reports the result', async () => {
    const apply = vi.fn(() => Promise.resolve(3));
    render(<ApplyTemplate apply={apply} />);

    fireEvent.change(await screen.findByRole('combobox', { name: 'Template' }), {
      target: { value: 'mine' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(apply).toHaveBeenCalledWith(own);
    expect(await screen.findByText('Template applied.')).toBeDefined();
  });
});
