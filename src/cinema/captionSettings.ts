// The subtitle settings opened from the Cinema Mode bar.
import {
  DEFAULT_STYLE,
  getCaptionStyle,
  LOOKS,
  POSITION,
  saveCaptionStyle,
  SIZES,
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
const LOOK_NAMES: Record<Look, string> = {
  box: 'Box',
  outline: 'Outline',
  shadow: 'Shadow',
  bold: 'Bold',
};
const SIZE_NAMES = ['Smallest', 'Small', 'Normal', 'Large', 'Largest'];
const CHANNELS = ['Red', 'Green', 'Blue'];

export const SETTINGS_STYLE = `
  .settings { position: absolute; right: 0; bottom: calc(100% + 10px); width: 330px;
    max-height: calc(100vh - 100px); overflow-y: auto; padding: 14px 16px; border-radius: 16px;
    border: 1px solid rgb(255 255 255 / 16%); background: rgb(15 23 42 / 96%); color: #e2e8f0;
    font: 500 13px/20px system-ui, sans-serif; white-space: nowrap;
    box-shadow: 0 10px 30px rgb(0 0 0 / 50%); }
  .settings[hidden] { display: none; }
  .settings header, .settings .row { display: flex; align-items: center; gap: 8px; }
  .settings header { justify-content: space-between; font-weight: 700; }
  .settings h3 { margin: 12px 0 6px; font: 600 12px/16px system-ui, sans-serif; color: #94a3b8; }
  .settings button { cursor: pointer; border: 1px solid transparent; border-radius: 10px;
    padding: 5px 10px; background: rgb(255 255 255 / 10%); color: inherit; font: inherit; }
  .settings button:hover { background: rgb(255 255 255 / 18%); }
  .settings button[aria-pressed="true"] { border-color: #60a5fa; background: rgb(96 165 250 / 22%); }
  .settings .swatch { width: 28px; height: 28px; padding: 0; border-radius: 999px; }
  .settings input { flex: 1; min-width: 0; width: auto; accent-color: #60a5fa; cursor: pointer; }
  .settings .row span { width: 40px; color: #94a3b8; }
  .settings .row output { min-width: 30px; text-align: right; font-variant-numeric: tabular-nums; }
  .settings .preview { margin-top: 8px; padding: 10px; border-radius: 10px; background: #475569;
    text-align: center; font-size: 16px; }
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

  function slider(
    label: string,
    name: string,
    range: { min: number; max: number },
    read: () => number,
    write: (value: number) => void,
  ): void {
    const row = add(panel, 'div');
    row.className = 'row';
    if (label) add(row, 'span', label);
    const input = add(row, 'input');
    input.type = 'range';
    input.min = String(range.min);
    input.max = String(range.max);
    input.setAttribute('aria-label', name);
    const value = add(row, 'output');
    input.addEventListener('input', () => {
      write(Number(input.value));
    });
    refresh.push(() => {
      input.value = String(read());
      value.textContent = String(read());
    });
  }

  const header = add(panel, 'header', 'Subtitles');
  const actions = add(header, 'div');
  actions.className = 'row';
  button(actions, 'Reset', () => {
    apply(DEFAULT_STYLE);
  });
  button(actions, '✕', onClose).setAttribute('aria-label', 'Close subtitle settings');

  const sizes = group('Text size');
  SIZES.forEach((scale, size) => {
    const choice = button(sizes, 'Aa', () => { apply({ size }); }, () => style.size === size);
    choice.style.fontSize = `${String(Math.round(13 * scale))}px`;
    choice.setAttribute('aria-label', SIZE_NAMES[size] ?? '');
  });

  const colors = group('Text colour');
  for (const [name, color] of COLORS) {
    const choice = button(
      colors,
      '',
      () => { apply({ color }); },
      () => style.color.join() === color.join(),
    );
    choice.className = 'swatch';
    choice.style.background = `rgb(${color.join(' ')})`;
    choice.setAttribute('aria-label', name);
    choice.title = name;
  }
  CHANNELS.forEach((name, index) => {
    slider(
      name,
      name,
      { min: 0, max: 255 },
      () => style.color[index] ?? 0,
      (value) => {
        const color: CaptionStyle['color'] = [...style.color];
        color[index] = value;
        apply({ color });
      },
    );
  });
  const preview = add(panel, 'div', 'Subtitle preview · Phụ đề mẫu');
  preview.className = 'preview';
  refresh.push(() => {
    preview.style.color = `rgb(${style.color.join(' ')})`;
  });

  const looks = group('Text style');
  for (const look of LOOKS) {
    button(looks, LOOK_NAMES[look], () => { apply({ look }); }, () => style.look === look);
  }

  add(panel, 'h3', 'Vertical position');
  slider('', 'Vertical position', POSITION, () => style.position, (position) => {
    apply({ position });
  });

  // Read when first built, so that the choices made earlier are shown.
  void getCaptionStyle().then((stored) => {
    style = stored;
    refresh.forEach((update) => {
      update();
    });
  });
  return panel;
}
