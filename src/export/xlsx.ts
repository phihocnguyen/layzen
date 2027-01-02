// Writes an Excel workbook: a sheet per vocabulary set, with a coloured heading
// that stays in view, filters, wrapped text and shaded alternate rows.
import { strToU8, zipSync } from 'fflate';

import type { VocabularySet } from '../storage/vocabulary';
import { COLUMNS } from './columns';

const escape = (text: string) =>
  text
    // Characters XML cannot hold at all.
    .replace(/[^\t\n\r -\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Excel allows 31 characters, none of `[]:*?/\`, and no two sheets alike. */
export function sheetNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const base = name.replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31) || 'Sheet';
    let result = base;
    for (let n = 2; used.has(result.toLowerCase()); n += 1) {
      const suffix = ` (${String(n)})`;
      result = base.slice(0, 31 - suffix.length) + suffix;
    }
    used.add(result.toLowerCase());
    return result;
  });
}

const letter = (index: number) => String.fromCharCode(65 + index);
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELATIONS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

// Style 1 is the heading, 2 an ordinary cell, 3 a shaded one.
const fill = (colour: string) =>
  `<fill><patternFill patternType="solid"><fgColor rgb="${colour}"/><bgColor indexed="64"/></patternFill></fill>`;
const format = (font: number, background: number, vertical: string) =>
  `<xf numFmtId="0" fontId="${String(font)}" fillId="${String(background)}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="${vertical}" wrapText="1"/></xf>`;
const edge = (side: string) => `<${side} style="thin"><color rgb="FFD1D5DB"/></${side}>`;
const STYLES = `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('FF1D4ED8')}${fill('FFEFF6FF')}</fills><borders count="2"><border/><border>${edge('left')}${edge('right')}${edge('top')}${edge('bottom')}</border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/>${format(1, 2, 'center')}${format(0, 0, 'top')}${format(0, 3, 'top')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function cell(column: number, row: number, value: string | number, style: number): string {
  const at = `r="${letter(column)}${String(row)}" s="${String(style)}"`;
  // Text is written as text, so a word beginning with `=` is never a formula.
  return typeof value === 'number'
    ? `<c ${at}><v>${String(value)}</v></c>`
    : `<c ${at} t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>`;
}

function sheet(set: VocabularySet): string {
  const row = (number: number, values: (string | number)[], style: number) =>
    `<row r="${String(number)}">${values.map((value, column) => cell(column, number, value, style)).join('')}</row>`;
  const rows = [
    row(1, COLUMNS.map((column) => column.title), 1),
    ...set.words.map((word, index) =>
      row(index + 2, COLUMNS.map((column) => column.value(word, index)), index % 2 ? 3 : 2),
    ),
  ];
  const widths = COLUMNS.map(
    ({ width }, i) => `<col min="${String(i + 1)}" max="${String(i + 1)}" width="${String(width)}" customWidth="1"/>`,
  ).join('');
  const range = `A1:${letter(COLUMNS.length - 1)}${String(set.words.length + 1)}`;
  return `${HEAD}<worksheet xmlns="${MAIN}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${widths}</cols><sheetData>${rows.join('')}</sheetData><autoFilter ref="${range}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
}

export function buildWorkbook(sets: VocabularySet[]): Uint8Array {
  const chosen = sets.length ? sets : [{ id: 'empty', name: 'Từ vựng', words: [] }];
  const names = sheetNames(chosen.map((set) => set.name));
  const numbered = <T>(make: (n: number, index: number) => T) => names.map((_, i) => make(i + 1, i));
  const type = (part: string, kind: string) =>
    `<Override PartName="/xl/${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`;
  const relation = (id: number, kind: string, target: string) =>
    `<Relationship Id="rId${String(id)}" Type="${RELATIONS}/${kind}" Target="${target}"/>`;
  const relationships = (inner: string) =>
    `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${inner}</Relationships>`;

  const files: Record<string, string> = {
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('workbook.xml', 'sheet.main')}${type('styles.xml', 'styles')}${numbered((n) => type(`worksheets/sheet${String(n)}.xml`, 'worksheet')).join('')}</Types>`,
    '_rels/.rels': relationships(relation(1, 'officeDocument', 'xl/workbook.xml')),
    'xl/workbook.xml': `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${RELATIONS}"><sheets>${numbered((n, i) => `<sheet name="${escape(names[i] ?? '')}" sheetId="${String(n)}" r:id="rId${String(n)}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relationships(
      numbered((n) => relation(n, 'worksheet', `worksheets/sheet${String(n)}.xml`)).join('') +
        relation(names.length + 1, 'styles', 'styles.xml'),
    ),
    'xl/styles.xml': STYLES,
  };
  chosen.forEach((set, index) => {
    files[`xl/worksheets/sheet${String(index + 1)}.xml`] = sheet(set);
  });
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])));
}
