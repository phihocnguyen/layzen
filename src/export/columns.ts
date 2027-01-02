// What both exported files contain.
import type { Word } from '../storage/vocabulary';

export interface Column {
  title: string;
  /** Width in characters, for the spreadsheet, and as a share of the page. */
  width: number;
  value: (word: Word, index: number) => string | number;
}

export const COLUMNS: Column[] = [
  { title: 'STT', width: 6, value: (_, index) => index + 1 },
  { title: 'Từ', width: 18, value: (word) => word.word },
  { title: 'Loại từ', width: 16, value: (word) => word.part },
  { title: 'IPA', width: 18, value: (word) => (word.ipa ? `/${word.ipa}/` : '') },
  { title: 'Nghĩa', width: 40, value: (word) => word.meaning },
  { title: 'Ví dụ', width: 40, value: (word) => word.example },
  { title: 'Ghi chú', width: 20, value: (word) => word.note },
];
