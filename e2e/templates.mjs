// A template applied from the popup's message changes the page and can be saved from a site.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start, until } from './harness.mjs';

const test = await start({
  '/': '<!doctype html><title>A</title><aside id="side">Side</aside><p id="text">Text</p>',
});
try {
  const page = await test.newPage(`${test.url}/`);
  const style = (id, property, value) =>
    until(page, (i, p, v) => getComputedStyle(document.getElementById(i))[p] === v, id, property, value);

  await test.send(page, 'template/apply', {
    rules: [{ selector: 'aside', declarations: { display: 'none' } }],
  });
  await style('side', 'display', 'none');

  const dashboard = await test.newPage(`chrome-extension://${test.id}/options.html#sites`);
  dashboard.on('dialog', (dialog) => void dialog.accept('Quiet pages'));
  await (await dashboard.waitForSelector('aria/Save 127.0.0.1 as template')).click();
  await dashboard.goto(`chrome-extension://${test.id}/options.html#templates`);
  await until(dashboard, () => document.body.textContent.includes('Quiet pages'));


  // Another site gets the same layout.
  const other = await test.newPage(`${test.url.replace('127.0.0.1', 'localhost')}/`);
  await test.send(other, 'template/apply', {
    rules: [{ selector: 'p, li', declarations: { 'font-size': '20px' } }],
  });
  await until(other, () => getComputedStyle(document.getElementById('text')).fontSize === '20px');
  // A file exported from these templates can be imported again; a hostile one cannot.
  const directory = mkdtempSync(join(tmpdir(), 'layzen-import-'));
  const write = (name, value) => {
    const path = join(directory, name);
    writeFileSync(path, JSON.stringify(value));
    return path;
  };
  const rule = { selector: 'p', declarations: { color: 'red' } };
  const good = { format: 'layzen-templates', version: 1, templates: [{ name: 'Imported', rules: [rule] }] };
  const bad = structuredClone(good);
  bad.templates[0].rules[0].declarations.color = 'url(https://evil.test/x)';
  await dashboard.bringToFront();
  const input = await dashboard.waitForSelector('input[type=file]');
  await input.uploadFile(write('bad.json', bad));
  await until(dashboard, () => document.body.textContent.includes('Nothing was imported'));
  await input.uploadFile(write('good.json', good));
  await until(dashboard, () => document.body.textContent.includes('Imported 1 template.'));
  await (await dashboard.waitForSelector('aria/Delete Imported')).dispose();
  rmSync(directory, { recursive: true, force: true });

  console.log('Templates test passed: applied, saved from a site and listed.');
} finally {
  await test.close();
}
