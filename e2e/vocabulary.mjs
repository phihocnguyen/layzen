// The vocabulary page and its exported files.
//   node e2e/vocabulary.mjs [download folder] [screenshot.png]
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from './harness.mjs';

const [folder = mkdtempSync(join(tmpdir(), 'layzen-export-')), screenshot] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const test = await start({});
try {
  await test.worker.evaluate(async () => {
    const word = (text, ipa, part, meaning, example) => ({ word: text, ipa, part, meaning, example, note: '', added: 0 });
    await chrome.storage.local.set({
      vocabulary: [
        { id: 'a', name: 'Phim khoa học', words: [
          word('child', 'tʃaɪld', 'Danh từ', 'Đứa bé, đứa trẻ', 'The children went home.'),
          word('get', 'ɡɛt', 'Ngoại động từ, Nội động từ', 'Được, có được, kiếm được, lấy được; Đến, tới, đạt đến', 'I get it.'),
        ] },
        { id: 'b', name: 'Bài hát', words: [word('beautiful', 'ˈbjutəfəl', 'Tính từ', 'Đẹp; hay', 'What a beautiful day, and a sentence long enough to wrap onto a second line of the table.')] },
      ],
    });
  });
  const page = await test.newPage();
  const session = await test.browser.target().createCDPSession();
  await session.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: folder });
  await page.goto(`chrome-extension://${test.id}/options.html#vocabulary`);
  await page.waitForSelector('aria/Tìm trong bộ');
  if (screenshot) await page.screenshot({ path: screenshot });
  for (const name of ['Excel: tất cả', 'PDF: tất cả']) {
    await (await page.waitForSelector(`aria/${name}[role="button"]`)).click();
  }
  const deadline = Date.now() + 30000;
  while (readdirSync(folder).filter((file) => /\.(xlsx|pdf)$/.test(file)).length < 2) {
    assert.ok(Date.now() < deadline, `Files: ${readdirSync(folder).join()}`);
    await new Promise((done) => setTimeout(done, 300));
  }
  for (const file of readdirSync(folder)) console.log(file, statSync(join(folder, file)).size);
  assert.equal(await page.$('[role="alert"]'), null);
  console.log('Vocabulary test passed.');
} finally {
  await test.close();
}
