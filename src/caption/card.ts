// The card a double click on a caption's word opens: pronunciation and meaning.
import type { Found } from '../dictionary/lookup';
import { speak, watchVoice } from '../ui/speech';
import { addToVocabulary, toWord, VOCABULARY_STYLE, type Vocabulary } from './vocabulary';

/** What is known about a word. */
export type Answer =
  | { kind: 'entry'; found: Found }
  /** Not in the dictionary, so translated by the model. */
  | { kind: 'machine'; meaning: string }
  | { kind: 'none' };

export type Define = (word: string) => Promise<Answer>;

export const CARD_STYLE = `
  .card, .card * { box-sizing: border-box; }
  .card { position: absolute; left: 50%; bottom: calc(100% + 10px); transform: translateX(-50%);
    display: flex; flex-direction: column; width: max(280px, min(420px, 100%));
    max-width: calc(100vw - 24px); max-height: 440px; overflow: hidden; border-radius: 18px;
    border: 1px solid rgb(255 255 255 / 12%); background: #111827; color: #f3f4f6;
    font: 400 15px/1.55 system-ui, sans-serif; text-align: left; white-space: normal;
    overflow-wrap: anywhere; pointer-events: auto; user-select: text;
    box-shadow: 0 18px 50px rgb(0 0 0 / 60%); }
  .card header { flex: none; display: flex; align-items: flex-start; gap: 12px;
    padding: 14px 16px 12px 20px; background: #1f2937; }
  .card .title { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline;
    column-gap: 10px; }
  .card strong { font-size: 24px; line-height: 1.3; color: #fff; }
  .card .ipa { font-size: 16px; color: #93c5fd; }
  .card button { flex: none; width: 30px; height: 30px; padding: 0; cursor: pointer; border: 0;
    border-radius: 999px; background: rgb(255 255 255 / 10%); color: #d1d5db; font: inherit; }
  .card button:hover { background: rgb(255 255 255 / 20%); }
  .card button:focus-visible { outline: 2px solid #60a5fa; }
  .card .body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
    padding: 6px 20px 16px; scrollbar-width: thin;
    scrollbar-color: rgb(255 255 255 / 25%) transparent; }
  .card p { margin: 10px 0 0; }
  .card .note { color: #9ca3af; font-size: 14px; }
  .card .note b { color: #f3f4f6; }
  .card section + section { margin-top: 12px; padding-top: 2px;
    border-top: 1px solid rgb(255 255 255 / 9%); }
  .card h3 { margin: 10px 0 6px; color: #60a5fa; font: 700 12px/16px system-ui, sans-serif;
    letter-spacing: 0.06em; text-transform: uppercase; }
  .card ol { margin: 0; padding: 0 0 0 20px; }
  .card li { padding-left: 4px; }
  .card li + li { margin-top: 6px; }
  .card li::marker { color: #6b7280; font-size: 13px; }
  .card .machine { font-size: 13px; color: #fbbf24; }
` + VOCABULARY_STYLE;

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

/** Builds the card for `word`, filled once `define` answers. */
export function createCard(
  word: string,
  define: Define,
  onClose: () => void,
  vocabulary?: Vocabulary,
  sentence = '',
): HTMLElement {
  const card = document.createElement('div');
  card.className = 'card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', `Meaning of ${word}`);
  const header = add(card, 'header');
  const title = add(header, 'div', '', 'title');
  add(title, 'strong', word);
  const say = add(title, 'button', '🔊');
  say.type = 'button';
  say.setAttribute('aria-label', `Đọc từ ${word}`);
  say.addEventListener('click', () => {
    speak(word);
  });
  // Voices are listed a moment after a page first asks; the card does not live
  // long enough for its listener to matter.
  const unwatch = watchVoice((available) => {
    say.hidden = !available;
    if (available) queueMicrotask(() => {
      unwatch();
    });
  });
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
        if (answer.found.ipa) say.before(add(title, 'span', spoken(answer.found.ipa), 'ipa'));
        entry(body, answer.found);
      } else if (answer.kind === 'machine') {
        add(body, 'p', answer.meaning);
        add(body, 'p', 'Dịch máy: từ này không có trong từ điển.', 'machine');
      } else {
        add(body, 'p', 'Không tìm thấy nghĩa của từ này.', 'note');
      }
      if (!vocabulary || answer.kind === 'none') return;
      const saved =
        answer.kind === 'entry'
          ? toWord(answer.found, sentence)
          : toWord({ word: word.toLowerCase(), ipa: '', parts: [['', [answer.meaning]]] }, sentence);
      addToVocabulary(card, saved, vocabulary);
    });
  return card;
}
