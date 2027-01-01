const MAX_LENGTH = 48;

/** A short, readable name such as `a#home.nav-link`. Not a selector. */
export function describeElement(element: Element): string {
  const id = element.id ? `#${element.id}` : '';
  const classes = [...element.classList]
    .slice(0, 2)
    .map((name) => `.${name}`)
    .join('');
  const label = `${element.localName}${id}${classes}`;
  return label.length > MAX_LENGTH ? `${label.slice(0, MAX_LENGTH - 1)}…` : label;
}
