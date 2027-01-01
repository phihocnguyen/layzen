import type { Template } from '../shared/types';
import { isTemplate } from './validate';

const PREFIX = 'template:';

/** Templates shipped with Layzen. They only use selectors that work on most sites. */
export const BUILT_IN_TEMPLATES: readonly Template[] = [
  {
    id: 'builtin-sidebars',
    name: 'Hide sidebars',
    rules: [{ selector: 'aside, [role="complementary"]', declarations: { display: 'none' } }],
  },
  {
    id: 'builtin-header-footer',
    name: 'Hide page header and footer',
    rules: [{ selector: 'body > header, body > footer', declarations: { display: 'none' } }],
  },
  {
    id: 'builtin-larger-text',
    name: 'Larger text',
    rules: [{ selector: 'p, li', declarations: { 'font-size': '1.15em', 'line-height': '1.6' } }],
  },
  {
    id: 'builtin-reading',
    name: 'Comfortable reading',
    rules: [
      {
        selector: 'p, li, blockquote, dd',
        declarations: {
          'font-size': '1.15em',
          'line-height': '1.9',
          'letter-spacing': '0.02em',
        },
      },
    ],
  },
];

export const isBuiltIn = (template: Template): boolean => template.id.startsWith('builtin-');

/** Built-in templates followed by the user's own, by name. */
export async function listTemplates(): Promise<Template[]> {
  const stored: Record<string, unknown> = await chrome.storage.local.get(null);
  const own = Object.entries(stored)
    .filter(([key]) => key.startsWith(PREFIX))
    .map(([, value]) => value)
    .filter(isTemplate)
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...BUILT_IN_TEMPLATES, ...own];
}

export async function saveTemplate(template: Template): Promise<void> {
  if (!isTemplate(template) || isBuiltIn(template)) throw new Error('Invalid template.');
  await chrome.storage.local.set({ [`${PREFIX}${template.id}`]: template });
}

export async function deleteTemplate(id: string): Promise<void> {
  await chrome.storage.local.remove(`${PREFIX}${id}`);
}
