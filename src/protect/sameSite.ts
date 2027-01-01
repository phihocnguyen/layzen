// A simple idea of "the same website": the registrable part of the hostname.
const SECOND_LEVEL = new Set(['ac', 'co', 'com', 'edu', 'gov', 'net', 'org']);

export function siteOf(hostname: string): string {
  const labels = hostname.toLowerCase().split('.');
  // IP addresses have no parent domain.
  if (/^\d+$/.test(labels.at(-1) ?? '')) return hostname;
  const short = labels.at(-1)?.length === 2 && SECOND_LEVEL.has(labels.at(-2) ?? '');
  return labels.slice(short ? -3 : -2).join('.');
}

/** Whether a page may open or move to `url` without the user choosing to. */
export function isPermitted(url: string, page: URL, allowed: readonly string[]): boolean {
  let target: URL;
  try {
    target = new URL(url, page);
  } catch {
    return false;
  }
  // Scripts, data and blank windows are how pop-unders start.
  if (target.protocol !== 'http:' && target.protocol !== 'https:') return false;
  const site = siteOf(target.hostname);
  return site === siteOf(page.hostname) || allowed.some((host) => siteOf(host) === site);
}
