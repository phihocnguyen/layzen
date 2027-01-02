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
    box-sizing: border-box; width: min(360px, 100%); max-height: 260px; overflow-y: auto;
    padding: 12px 16px; border-radius: 14px; border: 1px solid rgb(255 255 255 / 16%);
    background: rgb(15 23 42 / 97%); color: #e2e8f0; font: 400 14px/20px system-ui, sans-serif;
    text-align: left; pointer-events: auto; user-select: text;
    box-shadow: 0 10px 30px rgb(0 0 0 / 50%); }
  .card header { display: flex; align-items: baseline; gap: 8px; }
  .card strong { font-size: 18px; color: #fff; }
  .card .ipa { color: #93c5fd; }
  .card button { margin-left: auto; cursor: pointer; border: 0; border-radius: 8px;
    padding: 2px 8px; background: rgb(255 255 255 / 10%); color: inherit; font: inherit; }
  .card button:focus-visible { outline: 2px solid #60a5fa; }
  .card h3 { margin: 8px 0 2px; font: 600 12px/16px system-ui, sans-serif; color: #94a3b8; }
  .card ol { margin: 0; padding-left: 18px; }
  .card .sentence { margin: 10px 0 0; font-style: italic; color: #94a3b8; }
  .card .machine { margin: 8px 0 0; font-size: 12px; color: #fbbf24; }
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

function entry(card: HTMLElement, found: Found): void {
  for (const [part, meanings] of found.parts) {
    add(card, 'h3', part);
    const list = add(card, 'ol');
    for (const meaning of meanings) add(list, 'li', meaning);
  }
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
  add(header, 'strong', word);
  const close = add(header, 'button', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', onClose);
  const waiting = add(card, 'p', 'Đang tra…');

  void define(word)
    .catch((): Answer => ({ kind: 'none' }))
    .then((answer) => {
      waiting.remove();
      if (answer.kind === 'entry') {
        const { found } = answer;
        if (found.ipa) add(header, 'span', spoken(found.ipa), 'ipa');
        // An inflected word's own entry says little, so its base word comes first.
        if (found.base) {
          const heading = add(card, 'h3', `Từ gốc: ${found.base.word} `);
          add(heading, 'span', spoken(found.base.ipa), 'ipa');
          entry(card, found.base);
          add(card, 'h3', `Dạng “${found.word}”`);
        }
        entry(card, found);
        // The button belongs at the end of the header, after the pronunciation.
        header.append(close);
      } else if (answer.kind === 'machine') {
        add(card, 'p', answer.meaning);
        add(card, 'p', 'Dịch máy: từ này không có trong từ điển.', 'machine');
      } else {
        add(card, 'p', 'Không tìm thấy nghĩa của từ này.');
      }
      add(card, 'p', sentence, 'sentence');
    });
  return card;
}
