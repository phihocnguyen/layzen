import type { StyleRule } from '../shared/types';

/** The declarations behind each editing action. */
export const hidden = (): Record<string, string> => ({ display: 'none' });

export const resized = (width: number, height: number): Record<string, string> => ({
  'box-sizing': 'border-box',
  width: `${String(Math.round(width))}px`,
  height: `${String(Math.round(height))}px`,
  // Without these the site's own limits could override the new size.
  'min-width': '0',
  'min-height': '0',
  'max-width': 'none',
  'max-height': 'none',
});

/** Offsets from the original position. `translate` leaves the site's `transform` intact. */
export const moved = (x: number, y: number): Record<string, string> => ({
  translate: `${String(Math.round(x))}px ${String(Math.round(y))}px`,
});

/** Returns new rules with the declarations added to the rule for `selector`. */
export function mergeRule(
  rules: readonly StyleRule[],
  selector: string,
  declarations: Record<string, string>,
): StyleRule[] {
  if (!rules.some((rule) => rule.selector === selector)) {
    return [...rules, { selector, declarations: { ...declarations } }];
  }
  return rules.map((rule) =>
    rule.selector === selector
      ? { selector, declarations: { ...rule.declarations, ...declarations } }
      : rule,
  );
}
