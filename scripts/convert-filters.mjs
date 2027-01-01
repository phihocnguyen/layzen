// Turns an Adblock Plus filter list into declarativeNetRequest rules. Only network
// rules are read; anything that cannot be expressed faithfully is left out.

const TYPES = {
  script: 'script',
  image: 'image',
  stylesheet: 'stylesheet',
  object: 'object',
  xmlhttprequest: 'xmlhttprequest',
  xhr: 'xmlhttprequest',
  subdocument: 'sub_frame',
  ping: 'ping',
  media: 'media',
  font: 'font',
  websocket: 'websocket',
  other: 'other',
};
const THIRD = { 'third-party': 'thirdParty', '3p': 'thirdParty', '~third-party': 'firstParty', '1p': 'firstParty' };
const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)*$/;
const ELEMENT_RULE = /#[@?$]?#/;
const HOST_ONLY = /^\|\|([a-z0-9-]+(?:\.[a-z0-9-]+)+)\^$/;

/** Reads what follows the `$`. Returns null for a rule that has to be left out. */
function readOptions(text, exception) {
  const condition = {};
  const types = [];
  const excludedTypes = [];
  let document = false;
  let popup = false;

  for (const option of text ? text.split(',') : []) {
    const negated = option.startsWith('~');
    const name = negated ? option.slice(1) : option;
    if (option in THIRD) condition.domainType = THIRD[option];
    else if (name in TYPES) (negated ? excludedTypes : types).push(TYPES[name]);
    else if (option === 'document') document = true;
    // Pop-ups are the business of the pop-up guard.
    else if (option === 'popup') popup = true;
    else if (option === 'match-case') condition.isUrlFilterCaseSensitive = true;
    else if (option.startsWith('domain=')) {
      const included = [];
      const excluded = [];
      for (const item of option.slice('domain='.length).split('|')) {
        const host = item.replace(/^~/, '').toLowerCase();
        if (DOMAIN.test(host)) (item.startsWith('~') ? excluded : included).push(host);
        // A domain that cannot be written would widen an exclusion.
        else if (item.startsWith('~')) return null;
      }
      if (included.length > 0) condition.initiatorDomains = included;
      else if (excluded.length === 0) return null;
      if (excluded.length > 0) condition.excludedInitiatorDomains = excluded;
    } else return null;
  }

  if (document) types.push('main_frame', 'sub_frame');
  if (popup && types.length === 0) return null;
  if (types.length > 0) condition.resourceTypes = [...new Set(types)];
  else if (excludedTypes.length > 0) {
    // Pages themselves stay reachable unless a rule names them.
    condition.excludedResourceTypes = [...new Set([...excludedTypes, 'main_frame'])];
  }
  // Lets everything on a matching page through, not only the page itself.
  const allowPage = exception && document && types.length === 2;
  return { condition, allowPage };
}

function parseLine(line) {
  if (!line || line.startsWith('!') || line.startsWith('[') || ELEMENT_RULE.test(line)) return null;
  const exception = line.startsWith('@@');
  const body = exception ? line.slice(2) : line;
  const split = body.lastIndexOf('$');
  const pattern = split < 0 ? body : body.slice(0, split);
  // Regular expressions, non-ASCII text and patterns Chrome rejects.
  if (pattern.startsWith('/') && pattern.endsWith('/')) return null;
  if (!/^[\x21-\x7e]+$/.test(pattern) || pattern.startsWith('||*')) return null;
  // A pattern this short would block most of the web.
  if (pattern.replace(/[|*^]/g, '').length < 3) return null;

  const options = readOptions(split < 0 ? '' : body.slice(split + 1).toLowerCase(), exception);
  if (!options) return null;
  const type = !exception ? 'block' : options.allowPage ? 'allowAllRequests' : 'allow';
  return { type, pattern, condition: options.condition };
}

export function convertList(text) {
  const rules = [];
  // Rules that block whole domains under the same conditions become one rule.
  const domains = new Map();
  const add = (type, condition) => {
    rules.push({ id: rules.length + 1, priority: type === 'block' ? 1 : 2, action: { type }, condition });
  };

  for (const line of text.split('\n')) {
    const parsed = parseLine(line.trim());
    if (!parsed) continue;
    const { type, pattern, condition } = parsed;
    const host = type === 'block' ? HOST_ONLY.exec(pattern.toLowerCase())?.[1] : undefined;
    if (host) {
      const key = JSON.stringify(condition);
      if (!domains.has(key)) domains.set(key, { condition, hosts: new Set() });
      domains.get(key).hosts.add(host);
    } else {
      add(type, { urlFilter: pattern, isUrlFilterCaseSensitive: false, ...condition });
    }
  }
  for (const { condition, hosts } of domains.values()) {
    add('block', { requestDomains: [...hosts], ...condition });
  }
  return rules;
}
