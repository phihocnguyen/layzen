/** Converts a computed `rgb()` color to the `#rrggbb` form color inputs need. */
export function toHexColor(color: string, fallback: string): string {
  const match = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(color);
  // Fully transparent colors have no visible value to show.
  if (!match || match[4] === '0') return fallback;
  return `#${match
    .slice(1, 4)
    .map((channel) => Number(channel).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Reads the offset out of a `translate` declaration such as `10px -5px`. */
export function toOffset(translate: string | undefined): { x: number; y: number } {
  const [x = 0, y = 0] = (translate ?? '').split(' ').map((part) => parseFloat(part) || 0);
  return { x, y };
}
