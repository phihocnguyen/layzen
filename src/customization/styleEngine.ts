import type { StyleRule } from '../shared/types';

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

const MARKER = 'data-layzen-styles';

export function isAllowedDeclaration(property: string, value: string): boolean {
  return (
    ALLOWED_PROPERTIES.has(property) &&
    value.length <= 200 &&
    !UNSAFE_VALUE.test(value) &&
    CSS.supports(property, value)
  );
}

export interface ApplyResult {
  /** Rules with at least one declaration in effect. */
  applied: StyleRule[];
  /** Selectors or `selector { property }` entries that were refused. */
  rejected: string[];
}

export interface StyleEngine {
  /** Replaces whatever was applied before with these rules. */
  apply: (rules: readonly StyleRule[]) => ApplyResult;
  /** Removes every change, restoring the page's own styles. */
  clear: () => void;
}

/** Returns the elements a selector matches now, or null if it is not a valid selector. */
function matching(page: Document, selector: string): Element[] | null {
  if (selector.length > 1000) return null;
  try {
    return [...page.querySelectorAll(selector)];
  } catch {
    return null;
  }
}

export function createStyleEngine(page: Document = document): StyleEngine {
  function clear(): void {
    // Also removes a sheet left behind by an earlier copy of the content script.
    page.querySelectorAll(`style[${MARKER}]`).forEach((style) => {
      style.remove();
    });
  }

  function apply(rules: readonly StyleRule[]): ApplyResult {
    clear();
    const result: ApplyResult = { applied: [], rejected: [] };
    if (rules.length === 0) return result;

    const style = page.createElement('style');
    style.setAttribute(MARKER, '');
    page.documentElement.append(style);
    const sheet = style.sheet;
    if (!sheet) throw new Error('This page does not accept stylesheets.');

    for (const rule of rules) {
      const elements = matching(page, rule.selector);
      if (!elements) {
        result.rejected.push(rule.selector);
        continue;
      }
      // Hiding the whole page would also hide the editor needed to undo it.
      const wholePage = elements.some(
        (element) => element === page.documentElement || element === page.body,
      );

      // The impossible id raises specificity above the site's own rules.
      const index = sheet.insertRule(
        `:is(${rule.selector}):not(#layzen-none) {}`,
        sheet.cssRules.length,
      );
      const { style: target } = sheet.cssRules[index] as CSSStyleRule;
      const declarations: Record<string, string> = {};

      for (const [property, value] of Object.entries(rule.declarations)) {
        const hidesPage = wholePage && (property === 'display' || property === 'visibility');
        if (hidesPage || !isAllowedDeclaration(property, value)) {
          result.rejected.push(`${rule.selector} { ${property} }`);
          continue;
        }
        target.setProperty(property, value, 'important');
        declarations[property] = value;
      }

      if (Object.keys(declarations).length > 0) {
        result.applied.push({ selector: rule.selector, declarations });
      }
    }
    return result;
  }

  return { apply, clear };
}
