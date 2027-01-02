// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { buildPdf } from '../src/export/pdf';
import { buildWorkbook, sheetNames } from '../src/export/xlsx';
import type { VocabularySet } from '../src/storage/vocabulary';

const word = { word: '=1+1', ipa: 'tʃaɪld', part: 'Danh từ', meaning: 'Đứa bé <&>', example: '', note: '', added: 0 };
const sets: VocabularySet[] = [
  { id: 'a', name: 'Phim/Ảnh', words: [word] },
  { id: 'b', name: 'Phim Ảnh', words: [] },
];

describe('the Excel file', () => {
  it('has a well formed sheet per set, with text never read as a formula', () => {
    const files = unzipSync(buildWorkbook(sets));
    for (const bytes of Object.values(files)) {
      const parsed = new DOMParser().parseFromString(strFromU8(bytes), 'application/xml');
      expect(parsed.querySelector('parsererror')).toBeNull();
    }
    const first = strFromU8(files['xl/worksheets/sheet1.xml'] ?? new Uint8Array());
    expect(first).toContain('Đứa bé &lt;&amp;&gt;');
    expect(first).not.toContain('<f>');
    expect(files['xl/worksheets/sheet2.xml']).toBeDefined();
  });

  it('gives every sheet a name Excel accepts', () => {
    expect(sheetNames(['a/b', 'A b', 'x'.repeat(40), ''])).toEqual(['a b', 'A b (2)', 'x'.repeat(31), 'Sheet']);
  });
});

describe('the PDF file', () => {
  it('embeds the font and numbers its pages', () => {
    const font = (name: string) => readFileSync(`fonts/${name}`).toString('base64');
    const bytes = buildPdf(sets, { regular: font('NotoSans-Regular.ttf'), bold: font('NotoSans-Bold.ttf') });
    const text = Buffer.from(bytes).toString('latin1');
    expect(text.startsWith('%PDF')).toBe(true);
    expect(text).toContain('/NotoSans');
    expect(text.match(/\/Type \/Page\b/g)).toHaveLength(2);
  });
});
