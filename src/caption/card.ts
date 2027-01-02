// The card a double click on a caption's word opens: pronunciation and meaning.
import type { Found } from '../dictionary/lookup';

/** What is known about a word. */
export type Answer =
  | { kind: 'entry'; found: Found }
  /** Not in the dictionary, so translated by the model. */
  | { kind: 'machine'; meaning: string }
  | { kind: 'none' };

export type Define = (word: string) => Promise<Answer>;

export const CARD_STYLE = `
  .card { position: absolute; left: 50%; bottom: calc(100% + 10px); transform: translateX(-50%);
    box-sizing: border-box; display: flex; flex-direction: column; width: min(380px, 100%);
    max-height: min(360px, 60vh); overflow: hidden; border-radius: 16px;
    border: 1px solid rgb(255 255 255 / 14%); background: rgb(17 24 39 / 97%); color: #e5e7eb;
    font: 400 14px/1.5 system-ui, sans-serif; text-align: left; pointer-events: auto;
    user-select: text; box-shadow: 0 16px 40px rgb(0 0 0 / 55%); }
  .card header { display: flex; align-items: flex-start; gap: 12px; padding: 14px 16px 10px;
    border-bottom: 1px solid rgb(255 255 255 / 10%); }
  .card .title { flex: 1; min-width: 0; }
  .card strong { display: block; font-size: 22px; line-height: 1.25; color: #fff;
    overflow-wrap: anywhere; }
  .card .ipa { display: block; font-size: 14px; color: #93c5fd; }
  .card button { flex: none; width: 28px; height: 28px; cursor: pointer; border: 0;
    border-radius: 999px; background: rgb(255 255 255 / 10%); color: #cbd5e1; font: inherit; }
  .card button:hover { background: rgb(255 255 255 / 20%); }
  .card button:focus-visible { outline: 2px solid #60a5fa; }
  .card .body { min-height: 0; overflow-y: auto; padding: 4px 16px 12px; scrollbar-width: thin;
    scrollbar-color: rgb(255 255 255 / 25%) transparent; }
  .card p { margin: 10px 0 0; }
  .card .note { color: #9ca3af; font-size: 13px; }
  .card .note b { color: #e5e7eb; }
  .card h3 { display: inline-block; margin: 12px 0 4px; padding: 1px 10px; border-radius: 999px;
    background: rgb(96 165 250 / 18%); color: #bfdbfe; font: 600 12px/18px system-ui, sans-serif; }
  .card ol { margin: 0; padding: 0; list-style: none; counter-reset: meaning; }
  .card li { position: relative; padding-left: 22px; counter-increment: meaning; }
  .card li + li { margin-top: 4px; }
  .card li::before { content: counter(meaning); position: absolute; left: 0; color: #6b7280;
    font-variant-numeric: tabular-nums; }
  .card .sentence { margin: 0; padding: 10px 16px 12px; background: rgb(255 255 255 / 5%);
    color: #9ca3af; font-size: 13px; }
  .card mark { background: none; color: #fde68a; font-weight: 600; }
  .card .machine { font-size: 12px; color: #fbbf24; }
`;

function add<K extends keyof HTMLElementTagNameMap>(
  parent: Element,
  tag: K,
  text = '',
  name = '',
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.textContent = text;
  if (name) element.className = name;
  parent.append(element);
  return element;
}

const spoken = (ipa: string) => (ipa ? `/${ipa}/` : '');

function meanings(body: HTMLElement, parts: Found['parts']): void {
  for (const [part, list] of parts) {
    const section = add(body, 'section');
    add(section, 'h3', part);
    const items = add(section, 'ol');
    for (const meaning of list) add(items, 'li', meaning);
  }
}

/** An inflected word's own entry says little, so its base word's meanings come first. */
function entry(body: HTMLElement, found: Found): void {
  const { base } = found;
  if (!base) {
    meanings(body, found.parts);
    return;
  }
  const note = add(body, 'p', 'Từ gốc: ', 'note');
  add(note, 'b', base.word);
  if (base.ipa) note.append(` ${spoken(base.ipa)}`);
  meanings(body, base.parts);
  // What the inflected word means besides being a form of its base.
  const own = found.parts
    .map(([part, list]): Found['parts'][number] => [
      part,
      list.filter((meaning) => !new RegExp(`\\b${base.word}\\b`, 'i').test(meaning)),
    ])
    .filter(([, list]) => list.length);
  if (!own.length) return;
  add(add(body, 'p', 'Nghĩa riêng của ', 'note'), 'b', found.word);
  meanings(body, own);
}

/** The sentence with the looked up word standing out. */
function quote(card: HTMLElement, sentence: string, word: string): void {
  const line = add(card, 'p', '', 'sentence');
  const at = sentence.indexOf(word);
  if (at < 0) {
    line.textContent = sentence;
    return;
  }
  line.append(sentence.slice(0, at));
  add(line, 'mark', word);
  line.append(sentence.slice(at + word.length));
}

/** Builds the card for `word` as it stood in `sentence`, filled once `define` answers. */
export function createCard(
  word: string,
  sentence: string,
  define: Define,
  onClose: () => void,
): HTMLElement {
  const card = document.createElement('div');
  card.className = 'card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', `Meaning of ${word}`);
  const header = add(card, 'header');
  const title = add(header, 'div', '', 'title');
  add(title, 'strong', word);
  const close = add(header, 'button', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', onClose);
  const body = add(card, 'div', '', 'body');
  const waiting = add(body, 'p', 'Đang tra…', 'note');

  void define(word)
    .catch((): Answer => ({ kind: 'none' }))
    .then((answer) => {
      waiting.remove();
      if (answer.kind === 'entry') {
        if (answer.found.ipa) add(title, 'span', spoken(answer.found.ipa), 'ipa');
        entry(body, answer.found);
      } else if (answer.kind === 'machine') {
        add(body, 'p', answer.meaning);
        add(body, 'p', 'Dịch máy: từ này không có trong từ điển.', 'machine');
      } else {
        add(body, 'p', 'Không tìm thấy nghĩa của từ này.', 'note');
      }
      quote(card, sentence, word);
    });
  return card;
}
