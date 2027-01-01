// Attributes that sites set on purpose and rarely change, most reliable first.
const ATTRIBUTES = ['data-testid', 'data-test', 'data-qa', 'data-cy', 'name', 'aria-label'];
// Tags that usually appear once, so the bare name says something about the element.
const LANDMARKS = new Set(['body', 'main', 'header', 'footer', 'nav', 'aside', 'h1']);
// Classes that come and go as the visitor interacts with the page.
const STATE_CLASS =
  /^(is-|has-)|^(active|selected|current|open|closed|expanded|collapsed|visible|hidden|show|hover|focus|focused|disabled|loading|loaded)$/i;

/** False for names that build tools or frameworks generate, which change between visits. */
export function isStableName(name: string): boolean {
  if (name.length === 0 || name.length > 60) return false;
  // CSS-in-JS prefixes, CSS module hashes, long numbers and React's generated ids.
  if (/^(css|sc|jsx|jss|emotion|svelte)-|__[\w-]{5}$|\d{4,}|^[:«]/i.test(name)) return false;
  // Random-looking parts such as `x7Gh2k`.
  return !name
    .split(/[-_]/)
    .some((part) => part.length >= 5 && /\d[a-z]+\d|[a-z]\d+[a-z]/i.test(part));
}

function classSelector(element: Element): string {
  return [...element.classList]
    .filter((name) => isStableName(name) && !STATE_CLASS.test(name))
    .slice(0, 2)
    .map((name) => `.${CSS.escape(name)}`)
    .join('');
}

/** Ways to name an element by itself, most reliable first. */
function ownSelectors(element: Element): string[] {
  const tag = CSS.escape(element.localName);
  const selectors: string[] = [];

  if (isStableName(element.id)) selectors.push(`#${CSS.escape(element.id)}`);
  for (const attribute of ATTRIBUTES) {
    const value = element.getAttribute(attribute);
    if (value && value.length <= 80) {
      selectors.push(`${tag}[${attribute}="${CSS.escape(value)}"]`);
    }
  }
  const classes = classSelector(element);
  if (classes) selectors.push(`${tag}${classes}`);
  if (LANDMARKS.has(element.localName)) selectors.push(tag);

  return selectors;
}

/** One step of a path: tells the element apart from its siblings. */
function siblingSelector(element: Element): string {
  const tag = CSS.escape(element.localName);
  const siblings = [...(element.parentElement?.children ?? [])];
  const classes = classSelector(element);
  // A class keeps working when the site adds siblings; a position does not.
  if (classes && siblings.filter((sibling) => sibling.matches(`${tag}${classes}`)).length === 1) {
    return `${tag}${classes}`;
  }
  const twins = siblings.filter((sibling) => sibling.localName === element.localName);
  return twins.length > 1 ? `${tag}:nth-of-type(${String(twins.indexOf(element) + 1)})` : tag;
}

function matchesOnly(selector: string, element: Element): boolean {
  const matches = element.ownerDocument.querySelectorAll(selector);
  return matches.length === 1 && matches[0] === element;
}

/**
 * A CSS selector matching this element and no other, or null if the element is
 * not in the document (including inside a shadow root).
 */
export function generateSelector(element: Element): string | null {
  if (element.getRootNode() !== element.ownerDocument) return null;

  // Walks up the tree until the path from some ancestor identifies the element.
  const path: string[] = [];
  for (let node: Element | null = element; node; node = node.parentElement) {
    for (const own of ownSelectors(node)) {
      const selector = [own, ...path].join(' > ');
      if (matchesOnly(selector, element)) return selector;
    }
    path.unshift(siblingSelector(node));
    const selector = path.join(' > ');
    if (matchesOnly(selector, element)) return selector;
  }
  return null;
}
