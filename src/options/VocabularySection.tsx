import { useState, type SyntheticEvent } from 'react';

import {
  createSet,
  deleteSet,
  deleteWord,
  getSets,
  MAX_NAME,
  moveWord,
  renameSet,
  updateWord,
  type VocabularySet,
  type Word,
} from '../storage/vocabulary';
import { CARD, DANGER, PRIMARY, SECONDARY } from '../ui/styles';
import { useStored } from '../ui/useStored';
import { exportExcel, exportPdf } from './exportFiles';
import { SpeakButton } from './SpeakButton';

const FIELD =
  'w-full rounded-lg bg-slate-950 px-2.5 py-1.5 text-sm ring-1 ring-slate-700 ring-inset focus-visible:outline-2 focus-visible:outline-blue-500';
const BUTTON = `${SECONDARY} px-3 py-1.5 disabled:opacity-40`;
const PAGE_SIZE = 20;

function NewSet({ onCreated }: { onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    void createSet(name).then((id) => {
      setName('');
      onCreated(id);
    });
  }
  return (
    <form onSubmit={submit} className="mt-3 flex gap-2">
      <input
        className={FIELD}
        value={name}
        maxLength={MAX_NAME}
        placeholder="Tên bộ mới"
        aria-label="Tên bộ mới"
        onChange={(event) => {
          setName(event.target.value);
        }}
      />
      <button type="submit" className={`${PRIMARY} px-3 py-1.5`}>
        Tạo
      </button>
    </form>
  );
}

function WordRow({ set, sets, word }: { set: VocabularySet; sets: VocabularySet[]; word: Word }) {
  // Kept as typed and saved on leaving the box.
  const box = (key: 'meaning' | 'note', label: string) => (
    <textarea
      className={`${FIELD} field-sizing-content resize-y`}
      defaultValue={word[key]}
      aria-label={`${label} của ${word.word}`}
      placeholder={label}
      onBlur={(event) => {
        if (event.target.value !== word[key]) void updateWord(set.id, word.word, { [key]: event.target.value });
      }}
    />
  );
  return (
    <li className={`${CARD} grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-lg font-semibold break-words">{word.word}</p>
          <SpeakButton word={word.word} />
        </div>
        {word.ipa && <p className="text-sm text-blue-300">/{word.ipa}/</p>}
        <p className="text-xs text-slate-400">{word.part}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        {box('meaning', 'Nghĩa')}
        {word.example && <p className="text-xs text-slate-400 italic">{word.example}</p>}
        {box('note', 'Ghi chú')}
      </div>
      <div className="flex flex-col items-stretch gap-2">
        {sets.length > 1 && (
          <select
            className={FIELD}
            value=""
            aria-label={`Chuyển ${word.word} sang bộ khác`}
            onChange={(event) => {
              void moveWord(set.id, event.target.value, word.word);
            }}
          >
            <option value="" disabled>
              Chuyển sang…
            </option>
            {sets
              .filter((other) => other.id !== set.id)
              .map((other) => (
                <option key={other.id} value={other.id}>
                  {other.name}
                </option>
              ))}
          </select>
        )}
        <button
          type="button"
          className={`${DANGER} px-3 py-1.5`}
          aria-label={`Xoá ${word.word}`}
          onClick={() => void deleteWord(set.id, word.word)}
        >
          Xoá
        </button>
      </div>
    </li>
  );
}

export function VocabularySection() {
  const sets = useStored(getSets);
  const [chosen, setChosen] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [problem, setProblem] = useState('');

  if (!sets) return <p className="mt-2 text-sm text-slate-300">Đang tải…</p>;
  const set = sets.find((candidate) => candidate.id === chosen) ?? sets[0];
  const wanted = query.trim().toLocaleLowerCase();
  const words = (set?.words ?? []).filter((word) =>
    `${word.word} ${word.meaning} ${word.note}`.toLocaleLowerCase().includes(wanted),
  );

  // Deleting the last word of the last page leaves the page before it.
  const pages = Math.max(1, Math.ceil(words.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = words.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  function run(save: (chosenSets: VocabularySet[]) => Promise<void>, chosenSets: VocabularySet[]) {
    setProblem('');
    save(chosenSets).catch(() => {
      setProblem('Không xuất được file.');
    });
  }

  if (!set) {
    return (
      <div className={`${CARD} mt-4 p-8 text-center text-sm text-slate-300`}>
        <p>Chưa có từ nào. Bật Live Caption, nhấp đúp vào một từ rồi chọn Thêm vào bộ từ vựng.</p>
        <NewSet onCreated={setChosen} />
      </div>
    );
  }

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Bộ từ vựng">
        {sets.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            aria-pressed={candidate.id === set.id}
            className={`${BUTTON} aria-pressed:bg-blue-600 aria-pressed:text-white`}
            onClick={() => {
              setChosen(candidate.id);
              setPage(0);
            }}
          >
            {candidate.name} ({candidate.words.length})
          </button>
        ))}
      </div>
      <NewSet onCreated={setChosen} />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={BUTTON} onClick={() => { run(exportExcel, [set]); }}>
          Excel: bộ này
        </button>
        <button type="button" className={BUTTON} onClick={() => { run(exportExcel, sets); }}>
          Excel: tất cả
        </button>
        <button type="button" className={BUTTON} onClick={() => { run(exportPdf, [set]); }}>
          PDF: bộ này
        </button>
        <button type="button" className={BUTTON} onClick={() => { run(exportPdf, sets); }}>
          PDF: tất cả
        </button>
        <span className="flex-1" />
        <button
          type="button"
          className={BUTTON}
          onClick={() => {
            const name = window.prompt('Tên mới của bộ', set.name);
            if (name) void renameSet(set.id, name);
          }}
        >
          Đổi tên
        </button>
        <button
          type="button"
          className={`${DANGER} px-3 py-1.5`}
          onClick={() => {
            if (window.confirm(`Xoá bộ “${set.name}” cùng ${String(set.words.length)} từ?`)) {
              void deleteSet(set.id);
            }
          }}
        >
          Xoá bộ
        </button>
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-sm text-amber-400">
          {problem}
        </p>
      )}
      <input
        type="search"
        className={`${FIELD} mt-4`}
        value={query}
        placeholder="Tìm từ, nghĩa hoặc ghi chú"
        aria-label="Tìm trong bộ"
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(0);
        }}
      />
      <ul className="mt-3 flex flex-col gap-3">
        {visible.map((word) => (
          <WordRow key={`${set.id} ${word.word}`} set={set} sets={sets} word={word} />
        ))}
      </ul>
      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Phân trang">
          <button
            type="button"
            className={BUTTON}
            disabled={current === 0}
            onClick={() => {
              setPage(current - 1);
            }}
          >
            Trước
          </button>
          <span aria-live="polite">
            Trang {current + 1}/{pages} · {words.length} từ
          </span>
          <button
            type="button"
            className={BUTTON}
            disabled={current === pages - 1}
            onClick={() => {
              setPage(current + 1);
            }}
          >
            Sau
          </button>
        </nav>
      )}
    </>
  );
}
