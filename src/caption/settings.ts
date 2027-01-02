// The subtitle settings, opened from the Cinema Mode bar or from the video.
import {
  DEFAULT_STYLE,
  getCaptionStyle,
  LOOKS,
  OPACITY,
  POSITION,
  saveCaptionStyle,
  SIZES,
  STROKE,
  type CaptionStyle,
  type Look,
} from '../storage/captionStyle';

const COLORS: [string, CaptionStyle['color']][] = [
  ['White', [255, 255, 255]],
  ['Yellow', [253, 224, 71]],
  ['Green', [134, 239, 172]],
  ['Blue', [147, 197, 253]],
  ['Red', [252, 165, 165]],
];
const LOOK_NAMES: Record<Look, string> = { background: 'Background', stroke: 'Stroke' };
const SIZE_NAMES = ['Smallest', 'Small', 'Normal', 'Large', 'Largest'];

export const SETTINGS_STYLE = `
  .settings { position: absolute; right: 0; bottom: calc(100% + 10px); width: 330px;
    max-height: calc(100vh - 100px); overflow-y: auto; padding: 14px 16px; border-radius: 16px;
    border: 1px solid rgb(255 255 255 / 16%); background: rgb(15 23 42 / 96%); color: #e2e8f0;
    font: 500 13px/20px system-ui, sans-serif; white-space: nowrap;
    box-shadow: 0 10px 30px rgb(0 0 0 / 50%); }
  .settings[hidden], .settings [hidden] { display: none !important; }
  .settings header, .settings .row { display: flex; align-items: center; gap: 8px; }
  .settings header { justify-content: space-between; font-weight: 700; }
  .settings h3 { margin: 12px 0 6px; font: 600 12px/16px system-ui, sans-serif; color: #94a3b8; }
  .settings button { cursor: pointer; border: 1px solid transparent; border-radius: 10px;
    padding: 5px 10px; background: rgb(255 255 255 / 10%); color: inherit; font: inherit; }
  .settings button:not(.swatch):hover { background: rgb(255 255 255 / 18%); }
  .settings button[aria-pressed="true"] { border-color: #60a5fa; background: rgb(96 165 250 / 22%); }
  .settings .swatch { width: 28px; height: 28px; padding: 0; border-radius: 999px; }
  .settings .swatch[aria-pressed="true"] { box-shadow: 0 0 0 2px #0f172a, 0 0 0 4px #60a5fa; }
  .settings input { flex: 1; min-width: 0; width: auto; accent-color: #60a5fa; cursor: pointer; }
  .settings .row output { min-width: 30px; text-align: right; font-variant-numeric: tabular-nums; }
  .settings button:focus-visible, .settings input:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
`;

/** Builds the panel, hidden. `onClose` is called by its own close button. */
export function createCaptionSettings(onClose: () => void): HTMLElement {
  const panel = document.createElement('div');
  panel.className = 'settings';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Subtitle settings');

  let style: CaptionStyle = { ...DEFAULT_STYLE };
  const refresh: (() => void)[] = [];
  const apply = (changes: Partial<CaptionStyle>) => {
    style = { ...style, ...changes };
    refresh.forEach((update) => {
      update();
    });
    void saveCaptionStyle(style);
  };

  function add<K extends keyof HTMLElementTagNameMap>(
    parent: Element,
    tag: K,
    text = '',
  ): HTMLElementTagNameMap[K] {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }

  function button(parent: Element, label: string, onClick: () => void, pressed?: () => boolean) {
    const element = add(parent, 'button', label);
    element.type = 'button';
    element.addEventListener('click', onClick);
    if (pressed) refresh.push(() => { element.setAttribute('aria-pressed', String(pressed())); });
    return element;
  }

  function group(title: string): HTMLDivElement {
    add(panel, 'h3', title);
    const row = add(panel, 'div');
    row.className = 'row';
    return row;
  }

  const header = add(panel, 'header', 'Subtitles');
  const actions = add(header, 'div');
  actions.className = 'row';
  button(actions, 'Reset', () => {
    apply(DEFAULT_STYLE);
  });
  button(actions, '✕', onClose).setAttribute('aria-label', 'Close subtitle settings');

  const languages = group('Languages');
  for (const [key, name] of [['english', 'English'], ['vietnamese', 'Tiếng Việt']] as const) {
    button(languages, name, () => { apply({ [key]: !style[key] }); }, () => style[key]);
  }

  const sizes = group('Text size');
  SIZES.forEach((scale, size) => {
    const choice = button(sizes, 'Aa', () => { apply({ size }); }, () => style.size === size);
    choice.style.fontSize = `${String(Math.round(13 * scale))}px`;
    choice.setAttribute('aria-label', SIZE_NAMES[size] ?? '');
  });

  /** A row of swatches for one of the two lines. */
  function swatches(title: string, key: 'color' | 'vietnameseColor', prefix: string): void {
    const row = group(title);
    for (const [name, color] of COLORS) {
      const choice = button(
        row,
        '',
        () => { apply({ [key]: color }); },
        () => style[key].join() === color.join(),
      );
      choice.className = 'swatch';
      choice.style.background = `rgb(${color.join(' ')})`;
      choice.setAttribute('aria-label', prefix + name);
      choice.title = name;
    }
  }

  swatches('English colour', 'color', '');
  swatches('Vietnamese colour', 'vietnameseColor', 'Vietnamese ');

  const looks = group('Text style');
  for (const look of LOOKS) {
    button(looks, LOOK_NAMES[look], () => { apply({ look }); }, () => style.look === look);
  }

  /** A titled slider; `shownFor` limits it to one of the looks. */
  function slider(
    title: string,
    key: 'opacity' | 'stroke' | 'position',
    range: { min: number; max: number },
    shownFor?: Look,
  ): void {
    const heading = add(panel, 'h3', title);
    const row = add(panel, 'div');
    row.className = 'row';
    const input = add(row, 'input');
    input.type = 'range';
    input.min = String(range.min);
    input.max = String(range.max);
    input.setAttribute('aria-label', title);
    const value = add(row, 'output');
    input.addEventListener('input', () => {
      apply({ [key]: Number(input.value) });
    });
    refresh.push(() => {
      input.value = String(style[key]);
      value.textContent = String(style[key]);
      heading.hidden = row.hidden = !!shownFor && style.look !== shownFor;
    });
  }

  slider('Background opacity', 'opacity', OPACITY, 'background');
  slider('Stroke width', 'stroke', STROKE, 'stroke');
  slider('Vertical position', 'position', POSITION);

  // Read when first built, so that the choices made earlier are shown.
  void getCaptionStyle().then((stored) => {
    style = stored;
    refresh.forEach((update) => {
      update();
    });
  });
  return panel;
}
