export const SECTIONS = [
  { id: 'sites', title: 'Sites', body: 'Saved site layouts are not available yet.' },
  { id: 'templates', title: 'Templates', body: 'Layout templates are not available yet.' },
  { id: 'settings', title: 'Settings', body: 'There are no settings to change yet.' },
  {
    id: 'about',
    title: 'About',
    body: 'Layzen customizes websites in your browser. It does not need an account or a server.',
  },
] as const;

export type Section = (typeof SECTIONS)[number];

/** The section named by a URL hash such as `#about`, or the first one. */
export function sectionFromHash(hash: string): Section {
  return SECTIONS.find((section) => `#${section.id}` === hash) ?? SECTIONS[0];
}
