// Rules may come from imported templates, so only these properties are ever applied.
const ALLOWED_PROPERTIES = new Set([
  'display',
  'visibility',
  'opacity',
  'box-sizing',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'translate',
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border',
  'border-radius',
]);

// Anything that could load a resource or escape a declaration.
const UNSAFE_VALUE = /[{};<>@\\!]|\/\*|url\s*\(|image-set|image\s*\(|expression\s*\(/i;

/** The checks that need no page. The style engine also asks the browser. */
export function isSafeDeclaration(property: string, value: string): boolean {
  return ALLOWED_PROPERTIES.has(property) && value.length <= 200 && !UNSAFE_VALUE.test(value);
}
