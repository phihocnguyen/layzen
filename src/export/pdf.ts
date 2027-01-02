// Writes a PDF: landscape A4, a table per vocabulary set with its heading repeated
// on every page. The font is embedded, for Vietnamese and IPA.
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';

import type { VocabularySet } from '../storage/vocabulary';
import { COLUMNS } from './columns';

export interface Fonts {
  /** The TTF files in base64. */
  regular: string;
  bold: string;
}

const MARGIN = 12;

export function buildPdf(sets: VocabularySet[], fonts: Fonts, date = new Date()): ArrayBuffer {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  for (const [style, data] of [['normal', fonts.regular], ['bold', fonts.bold]] as const) {
    pdf.addFileToVFS(`${style}.ttf`, data);
    pdf.addFont(`${style}.ttf`, 'NotoSans', style);
  }
  const width = pdf.internal.pageSize.getWidth() - MARGIN * 2;
  const total = COLUMNS.reduce((sum, column) => sum + column.width, 0);

  sets.forEach((set, index) => {
    if (index) pdf.addPage();
    pdf.setFont('NotoSans', 'bold').setFontSize(18).setTextColor(17, 24, 39);
    pdf.text(set.name, MARGIN, 16);
    pdf.setFont('NotoSans', 'normal').setFontSize(10).setTextColor(107, 114, 128);
    pdf.text(`${String(set.words.length)} từ · ${date.toLocaleDateString('vi-VN')}`, MARGIN, 22);
    autoTable(pdf, {
      startY: 26,
      margin: { left: MARGIN, right: MARGIN, top: 14, bottom: 14 },
      head: [COLUMNS.map((column) => column.title)],
      body: set.words.map((word, i) => COLUMNS.map((column) => String(column.value(word, i)))),
      theme: 'grid',
      rowPageBreak: 'avoid',
      styles: { font: 'NotoSans', fontSize: 9.5, cellPadding: 2.5, overflow: 'linebreak', lineColor: [209, 213, 219], textColor: [17, 24, 39], valign: 'top' },
      headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [239, 246, 255] },
      columnStyles: Object.fromEntries(
        COLUMNS.map((column, i) => [i, { cellWidth: (width * column.width) / total, ...(i === 1 ? { fontStyle: 'bold' as const } : {}) }]),
      ),
    });
  });

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setFont('NotoSans', 'normal').setFontSize(9).setTextColor(107, 114, 128);
    pdf.text(`Trang ${String(page)}/${String(pages)}`, pdf.internal.pageSize.getWidth() - MARGIN, pdf.internal.pageSize.getHeight() - 7, { align: 'right' });
  }
  return pdf.output('arraybuffer');
}
