// Which advert elements to hide on a site, from the rules made at build time.

export interface HidingRules {
  generic: string[];
  specific: Record<string, string[]>;
  exceptions: Record<string, string[]>;
  noGeneric: string[];
}

/** `a.b.test` is also covered by rules for `b.test` and `test`. */
function suffixes(hostname: string): string[] {
  const labels = hostname.toLowerCase().split('.');
  return labels.map((_label, index) => labels.slice(index).join('.'));
}

/** The style sheet for one site. */
export function hidingCss(rules: HidingRules, hostname: string): string {
  const hosts = suffixes(hostname);
  const lookup = (map: Record<string, string[]>) =>
    hosts.flatMap((host) => (Object.hasOwn(map, host) ? (map[host] ?? []) : []));
  const excluded = new Set(lookup(rules.exceptions));
  const general = hosts.some((host) => rules.noGeneric.includes(host)) ? [] : rules.generic;
  // One rule each, so that a selector Chrome cannot read spoils only itself.
  return [...general, ...lookup(rules.specific)]
    .filter((selector) => !excluded.has(selector))
    .map((selector) => `${selector}{display:none!important}`)
    .join('\n');
}
