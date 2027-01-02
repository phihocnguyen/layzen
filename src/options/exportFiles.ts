// Saves the exported files. The writers are loaded only when asked for.
import type { VocabularySet } from '../storage/vocabulary';

function save(bytes: BlobPart, type: string, name: string): void {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

const fileName = (sets: VocabularySet[], extension: string) => {
  const name = sets.length === 1 ? (sets[0]?.name ?? '') : 'tu-vung';
  return `${name.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'tu-vung'}.${extension}`;
};

export async function exportExcel(sets: VocabularySet[]): Promise<void> {
  const { buildWorkbook } = await import('../export/xlsx');
  save(
    buildWorkbook(sets) as Uint8Array<ArrayBuffer>,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    fileName(sets, 'xlsx'),
  );
}

async function font(name: string): Promise<string> {
  const response = await fetch(chrome.runtime.getURL(`fonts/${name}`));
  if (!response.ok) throw new Error('The font could not be read.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export async function exportPdf(sets: VocabularySet[]): Promise<void> {
  const [{ buildPdf }, regular, bold] = await Promise.all([
    import('../export/pdf'),
    font('NotoSans-Regular.ttf'),
    font('NotoSans-Bold.ttf'),
  ]);
  save(buildPdf(sets, { regular, bold }), 'application/pdf', fileName(sets, 'pdf'));
}
