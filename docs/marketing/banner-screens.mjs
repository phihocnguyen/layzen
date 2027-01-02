// The square banner made from the readme's screenshots. Run from the project root:
//   CHROME_PATH=... node docs/marketing/banner-screens.mjs
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const data = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`;
const shot = (name) => data(`docs/readme/screenshots/${name}.png`, 'image/png');
const font = (name, weight) => `@font-face{font-family:N;font-weight:${weight};src:url(${data(`fonts/${name}`, 'font/ttf')})}`;
const logo = data('docs/readme/logo.svg', 'image/svg+xml');

const text = {
  vi: {
    head: 'Xem video. <em>Học tiếng Anh.</em>', sub: 'Chặn quảng cáo YouTube · Phụ đề song ngữ Anh – Việt · Nhấp đúp tra từ',
    items: [['Bộ từ vựng', 'Lưu từ khi đang xem'], ['Xuất PDF · Excel', 'Trình bày sẵn để ôn tập'], ['Một cú bấm là bật', 'Cinema Mode · Chế độ tối']],
    foot: 'Tiện ích Chrome · Không cần tài khoản · Xử lý trên máy bạn · Mã nguồn mở',
  },
  en: {
    head: 'Watch videos. <em>Learn English.</em>', sub: 'Blocks YouTube ads · English–Vietnamese subtitles · Double-click any word',
    items: [['Vocabulary sets', 'Save words as you watch'], ['Export PDF · Excel', 'Formatted, ready to revise'], ['One click to turn on', 'Cinema Mode · Dark mode']],
    foot: 'Chrome extension · No account · Runs on your computer · Open source',
  },
};

const page_ = (t) => `<!doctype html><meta charset="utf-8"><style>
${font('NotoSans-Regular.ttf', 400)}${font('NotoSans-Bold.ttf', 700)}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1080px;overflow:hidden;font-family:N;color:#f8fafc;padding:36px 44px 0;
  background:radial-gradient(900px 700px at 88% 0,#1d4ed8 0,transparent 62%),radial-gradient(700px 600px at 0 100%,#0c4a9e 0,transparent 60%),#050b1d}
.brand{display:flex;align-items:center;gap:10px;font-size:34px;font-weight:700}
.brand img{width:52px;height:52px}
h1{font-size:57px;line-height:1.25;margin-top:6px;letter-spacing:-1px;white-space:nowrap}
h1 em{font-style:normal;color:#60a5fa}
.sub{font-size:24px;color:#cbd5e1;white-space:nowrap}
.frame{border-radius:20px;overflow:hidden;border:2px solid rgb(147 197 253/35%);box-shadow:0 22px 50px rgb(0 0 0/55%);background:#020617}
.hero{margin-top:18px;width:992px;height:456px}
/* The white strip above the video in the capture is left outside the frame. */
.hero img{display:block;width:100%;margin-top:-100px}
.row{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:16px}
.row .frame{height:250px}
.row img{display:block;width:100%;height:100%;object-fit:cover}
.labels{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:8px;text-align:center}
.labels b{display:block;font-size:22px;line-height:1.35;color:#bfdbfe}.labels span{display:block;font-size:18px;color:#94a3b8}
.foot{text-align:center;color:#cbd5e1;font-size:19px;margin-top:14px}
</style>
<div class="brand"><img src="${logo}" alt="">Layzen</div>
<h1>${t.head}</h1>
<p class="sub">${t.sub}</p>
<div class="frame hero"><img src="${shot('word-card')}" alt=""></div>
<div class="row">
  <div class="frame"><img src="${shot('vocabulary')}" style="object-position:50% 45%;transform:scale(1.55);transform-origin:56% 62%" alt=""></div>
  <div class="frame"><img src="${shot('export-pdf')}" style="object-position:50% 12%;transform:scale(1.22);transform-origin:50% 22%" alt=""></div>
  <div class="frame"><img src="${shot('popup')}" style="object-position:50% 0" alt=""></div>
</div>
<div class="labels">${t.items.map(([name, what]) => `<p><b>${name}</b><span>${what}</span></p>`).join('')}</div>
<p class="foot">${t.foot}</p>`;

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, pipe: true });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1080 });
for (const [lang, t] of Object.entries(text)) {
  await page.setContent(page_(t), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `docs/marketing/banner-screens-${lang}.png` });
  console.log(lang, await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]));
}
await browser.close();
