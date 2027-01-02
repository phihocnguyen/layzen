// The "add to vocabulary" part of the word card: pick a set, or name a new one.
import type { SetChoice } from '../background/vocabulary';
import type { Found } from '../dictionary/lookup';
import type { Word } from '../storage/vocabulary';

export interface Vocabulary {
  sets: (word: string) => Promise<SetChoice[]>;
  /** Adds to the set `id`, or, when it is empty, to a set called `name`. */
  add: (id: string, name: string, word: Word) => Promise<{ added: boolean; name: string } | null>;
}

export const VOCABULARY_STYLE = `
  .card footer { flex: none; padding: 12px 16px; border-top: 1px solid rgb(255 255 255 / 10%);
    max-height: 55%; overflow-y: auto; }
  .card footer button { width: auto; height: auto; border-radius: 10px; padding: 7px 12px; }
  .card footer .open { width: 100%; background: #2563eb; color: #fff; font-weight: 600; }
  .card footer .open:hover { background: #3b82f6; }
  .card .choices { display: flex; flex-wrap: wrap; gap: 6px; }
  .card .choices button:disabled { opacity: 0.55; cursor: default; }
  .card form { display: flex; gap: 6px; margin-top: 8px; }
  .card input { flex: 1; min-width: 0; padding: 6px 10px; border-radius: 10px; font: inherit;
    border: 1px solid rgb(255 255 255 / 20%); background: #030712; color: #fff; }
  .card input:focus-visible { outline: 2px solid #60a5fa; }
  .card footer [role="status"] { margin: 8px 0 0; font-size: 13px; color: #86efac; }
`;

/** What is worth learning: the base of an inflected word, with its first meanings. */
export function toWord(found: Found, example: string): Word {
  const { word, ipa, parts } = found.base ?? found;
  return {
    word,
    ipa,
    part: parts.map(([part]) => part).join(', '),
    meaning: parts.map(([, meanings]) => meanings[0]).join('; '),
    example,
    note: '',
    added: Date.now(),
  };
}

/** Puts the footer on the card. */
export function addToVocabulary(card: HTMLElement, word: Word, vocabulary: Vocabulary): void {
  const footer = document.createElement('footer');
  const make = <K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '') => {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  };
  const button = (parent: Element, label: string, onClick: () => void) => {
    const element = make(parent, 'button', label);
    element.type = 'button';
    element.addEventListener('click', onClick);
    return element;
  };

  function start(message = ''): void {
    footer.replaceChildren();
    const open = button(footer, '+ Thêm vào bộ từ vựng', () => void choose());
    open.className = 'open';
    if (message) make(footer, 'p', message).setAttribute('role', 'status');
  }

  async function add(id: string, name: string): Promise<void> {
    const result = await vocabulary.add(id, name, word);
    if (!result) start('Không lưu được. Hãy tải lại trang rồi thử lại.');
    else if (result.added) start(`Đã thêm “${word.word}” vào ${result.name}.`);
    else start(`“${word.word}” đã có trong ${result.name}.`);
  }

  async function choose(): Promise<void> {
    const sets = await vocabulary.sets(word.word);
    footer.replaceChildren();
    const choices = make(footer, 'div');
    choices.className = 'choices';
    for (const set of sets) {
      const choice = button(choices, set.has ? `✓ ${set.name}` : set.name, () => void add(set.id, set.name));
      choice.disabled = set.has;
    }
    const form = make(footer, 'form');
    const input = make(form, 'input');
    input.placeholder = 'Tên bộ mới';
    input.maxLength = 60;
    input.setAttribute('aria-label', 'Tên bộ từ vựng mới');
    make(form, 'button', 'Tạo và thêm').type = 'submit';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (input.value.trim()) void add('', input.value.trim());
    });
    if (!sets.length) input.focus();
  }

  start();
  card.append(footer);
}
