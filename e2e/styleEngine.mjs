// Runs the style engine in the extension's own isolated world, as the content script will,
// on a page whose security policy forbids inline styles and whose styles resist change.
import assert from 'node:assert/strict';
import { build } from 'vite';

export const STRICT_PAGE = {
  policy: "default-src 'none'; style-src 'self'",
  css: `#card.box { display: block !important; width: 300px !important; height: 80px !important;
    max-width: 300px; color: rgb(0, 0, 0) !important; transform: rotate(0deg); }`,
  html: `<!doctype html><title>Strict page</title><link rel="stylesheet" href="/strict.css">
<div id="card" class="box">Card</div>`,
};

async function bundle() {
  const output = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      lib: { entry: 'e2e/styleEngine.entry.ts', formats: ['iife'], name: 'layzenTest' },
    },
  });
  return [output].flat()[0].output[0].code;
}

export async function checkStyleEngine(page) {
  const [realm] = page.extensionRealms();
  assert.ok(realm, 'No content script world on the page');
  await realm.evaluate(`${await bundle()}; globalThis.layzenTest = layzenTest;`);

  const card = () =>
    page.$eval('#card', (element) => {
      const style = getComputedStyle(element);
      return {
        display: style.display,
        width: style.width,
        height: style.height,
        color: style.color,
        translate: style.translate,
      };
    });
  const original = await card();

  const result = await realm.evaluate(() => {
    const { createStyleEngine, mergeRule, moved, resized } = globalThis.layzenTest;
    globalThis.engine = createStyleEngine();
    let rules = mergeRule([], '#card', resized(420, 120));
    rules = mergeRule(rules, '#card', moved(15, 25));
    rules = mergeRule(rules, '#card', { color: 'rgb(255, 0, 0)', opacity: 'banana' });
    return globalThis.engine.apply(rules).rejected;
  });
  assert.deepEqual(result, ['#card { opacity }']);
  assert.deepEqual(await card(), {
    display: 'block',
    width: '420px',
    height: '120px',
    color: 'rgb(255, 0, 0)',
    translate: '15px 25px',
  });

  await realm.evaluate(() => {
    const { hidden } = globalThis.layzenTest;
    globalThis.engine.apply([{ selector: '#card', declarations: hidden() }]);
  });
  assert.equal((await card()).display, 'none');

  await realm.evaluate(() => {
    globalThis.engine.clear();
  });
  assert.deepEqual(await card(), original);
}
