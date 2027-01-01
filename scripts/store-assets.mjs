// Takes the store screenshots from the built extension, on a made-up demo page.
import { mkdirSync } from 'node:fs';
import { start, until } from '../e2e/harness.mjs';

const OUT = 'docs/store';
const poster = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="#1e293b"/><circle cx="600" cy="120" r="55" fill="#fbbf24"/><path d="M0 450 260 180l150 150 90-80 300 200z" fill="#334155"/></svg>',
)}`;
const page = (banner) => `<!doctype html><title>Demo</title><style>
  body { margin: 0; font: 16px/1.6 system-ui, sans-serif; background: #f8fafc; color: #0f172a; }
  header { padding: 14px 32px; background: #0f172a; color: #fff; font-weight: 700; }
  main { display: flex; gap: 24px; padding: 32px; }
  #player { position: relative; width: 840px; height: 472px; }
  video { width: 840px; height: 472px; background: #000; object-fit: cover; }
  ytd-live-chat-frame { display: block; width: 320px; height: 472px; background: #fff;
    border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
  ytd-live-chat-frame p { margin: 0; padding: 6px 16px; }
  #ad { position: absolute; left: 220px; bottom: 40px; width: 400px; padding: 22px 0;
    text-align: center; background: #facc15; border-radius: 8px; font-weight: 700; }
</style><header>Demo Stream</header><main>
  <div id="player"><video poster="${poster}"></video>${banner ? '<div id="ad">Advertisement banner</div>' : ''}</div>
  <ytd-live-chat-frame><p><b>Live chat</b></p><p><b>Mai</b> hello everyone</p><p><b>Sam</b> great view</p><p><b>Lin</b> turn it up!</p></ytd-live-chat-frame>
</main>`;

mkdirSync(OUT, { recursive: true });
const test = await start({ '/': page(false), '/banner': page(true) });
try {
  const tab = await test.newPage(`${test.url}/`);
  await tab.setViewport({ width: 1280, height: 800 });
  const shot = async (name) => {
    await new Promise((done) => setTimeout(done, 800));
    await tab.screenshot({ path: `${OUT}/${name}.png` });
  };

  await test.send(tab, 'editor/set', { active: true });
  await tab.bringToFront();
  await new Promise((done) => setTimeout(done, 1000));
  await tab.mouse.click(300, 250);
  await tab.mouse.move(1100, 300);
  await shot('screenshot-1-editor');

  await test.send(tab, 'editor/set', { active: false });
  await test.send(tab, 'cinema/set', { active: true });
  await shot('screenshot-2-cinema');

  await tab.goto(`${test.url}/banner`);
  await test.send(tab, 'zap/start');
  await tab.bringToFront();
  await tab.mouse.move(440, 450);
  await shot('screenshot-3-banner');

  await tab.goto(`chrome-extension://${test.id}/options.html#welcome`);
  await until(tab, () => document.querySelector('ol'));
  await shot('screenshot-4-welcome');

  await tab.setViewport({ width: 440, height: 280 });
  await tab.goto(`${test.url}/`);
  await tab.setContent(`<body style="margin:0;width:440px;height:280px;display:flex;flex-direction:column;
    align-items:center;justify-content:center;background:#fdf2f8;color:#500724;font-family:system-ui,sans-serif">
    <div style="width:72px;height:72px;border-radius:18px;background:#db2777;display:grid;place-items:center">
      <svg viewBox="0 0 24 24" width="40" height="40" fill="#fff"><path d="M6 4h4v12h8v4H6z"/></svg></div>
    <div style="font-size:34px;font-weight:700;margin-top:14px">Layzen</div>
    <div style="font-size:15px;color:#be185d">Make any website comfortable</div></body>`);
  await shot('promo-440x280');
  console.log('Store images written to docs/store.');
} finally {
  await test.close();
}
