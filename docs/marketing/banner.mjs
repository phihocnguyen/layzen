// The square marketing banner. Run from the project root:
//   CHROME_PATH=... node docs/marketing/banner.mjs
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const font = (name, weight) =>
  `@font-face{font-family:N;font-weight:${weight};src:url(data:font/ttf;base64,${readFileSync(`fonts/${name}`).toString('base64')})}`;
const logo = readFileSync('docs/readme/logo.svg', 'utf8').replace(/width="128" height="128"/, 'width="76" height="76"');

const text = {
  vi: {
    head: 'Xem video. <em>Học tiếng Anh.</em>', sub: 'Phụ đề song ngữ Anh – Việt · Nhấp đúp tra nghĩa, IPA, phát âm',
    said: 'Every great journey starts with a single <mark>step</mark>.', meant: 'Mọi hành trình lớn đều bắt đầu từ một bước chân.',
    type: 'DANH TỪ', meaning: 'Bước chân, bước đi', add: '+ Thêm vào bộ từ vựng',
    chips: [['Chặn quảng cáo YouTube', 'Bỏ quảng cáo video'], ['Phụ đề trực tiếp', 'Nghe và dịch trên máy bạn'], ['Bộ từ vựng', 'Lưu từ, xuất Excel · PDF'], ['Xoá banner', 'Chặn cả pop-up, bẫy nhấp chuột'], ['Cinema Mode', 'Video lớn trên nền đen'], ['Chế độ tối', 'Và tự chỉnh sửa trang web']],
    foot: 'Tiện ích Chrome · Xử lý trên máy bạn · Mã nguồn mở',
  },
  en: {
    head: 'Watch videos. <em>Learn English.</em>', sub: 'English–Vietnamese subtitles · Double-click for meaning and IPA',
    said: 'Every great journey starts with a single <mark>step</mark>.', meant: 'Mọi hành trình lớn đều bắt đầu từ một bước chân.',
    type: 'NOUN', meaning: 'Bước chân, bước đi', add: '+ Add to vocabulary',
    chips: [['Blocks YouTube ads', 'Skips video adverts'], ['Live captions', 'Translated on your computer'], ['Vocabulary sets', 'Export to Excel and PDF'], ['Banner removal', 'Stops pop-ups and click traps'], ['Cinema Mode', 'The video large on black'], ['Dark mode', 'And a visual page editor']],
    foot: 'Chrome extension · Runs on your computer · Open source',
  },
};

const page_ = (t) => `<!doctype html><meta charset="utf-8"><style>
${font('NotoSans-Regular.ttf', 400)}${font('NotoSans-Bold.ttf', 700)}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1080px;overflow:hidden;font-family:N;color:#f8fafc;padding:46px 64px 0;
  background:radial-gradient(900px 700px at 88% 0,#1d4ed8 0,transparent 62%),radial-gradient(700px 600px at 0 100%,#0c4a9e 0,transparent 60%),#050b1d}
.brand{display:flex;align-items:center;gap:14px;font-size:44px;font-weight:700}
h1{font-size:60px;line-height:1.25;margin-top:10px;letter-spacing:-1px;white-space:nowrap}
h1 em{font-style:normal;color:#60a5fa}
.sub{font-size:26px;color:#cbd5e1;white-space:nowrap}
.screen{position:relative;margin-top:22px;height:420px;border-radius:26px;overflow:hidden;border:2px solid rgb(255 255 255/14%);
  box-shadow:0 30px 70px rgb(0 0 0/55%);background:linear-gradient(#1e3a8a,#7c3aed 45%,#fb923c 78%,#fdba74)}
.screen svg{position:absolute;inset:0}
.card{position:absolute;right:28px;top:26px;width:348px;background:#111827;border-radius:20px;border:1px solid rgb(255 255 255/14%);
  box-shadow:0 18px 50px rgb(0 0 0/55%);overflow:hidden}
.card header{background:#1f2937;padding:14px 22px;display:flex;align-items:baseline;gap:12px}
.card b{font-size:36px}.card span{font-size:21px;color:#93c5fd}
.card .in{padding:14px 22px 20px}.card h3{font-size:15px;color:#60a5fa;letter-spacing:1px}
.card p{font-size:23px;margin:4px 0 14px}
.card .add{background:#2563eb;border-radius:12px;text-align:center;font-size:20px;font-weight:700;padding:11px}
.subs{position:absolute;left:0;right:0;bottom:24px;display:flex;flex-direction:column;align-items:center;gap:8px}
.subs div{background:rgb(3 7 18/82%);border-radius:10px;padding:5px 18px;font-size:29px;font-weight:700;white-space:nowrap}
.subs div+div{color:#fde047;font-size:27px}
mark{background:#2563eb;color:#fff;border-radius:6px;padding:0 6px}
.chips{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:22px}
.chips div{border:1px solid rgb(147 197 253/30%);background:rgb(30 58 138/35%);border-radius:18px;padding:10px 22px;height:86px}
.chips b{display:block;font-size:26px;line-height:1.35}.chips span{display:block;font-size:19px;color:#cbd5e1}
.foot{text-align:center;color:#94a3b8;font-size:23px;margin-top:22px}
</style>
<div class="brand">${logo}Layzen</div>
<h1>${t.head}</h1>
<p class="sub">${t.sub}</p>
<div class="screen">
  <svg width="952" height="420" viewBox="0 32 952 420">
    <circle cx="250" cy="250" r="62" fill="#fef3c7"/>
    <path d="M0 330 190 190 330 300 500 150 700 320 820 240 952 330V452H0Z" fill="#312e81"/>
    <path d="M0 390 160 300 360 400 560 290 760 400 952 330V452H0Z" fill="#0f172a"/>
  </svg>
  <div class="card"><header><b>step</b><span>/stɛp/ 🔊</span></header>
    <div class="in"><h3>${t.type}</h3><p>${t.meaning}</p><div class="add">${t.add}</div></div></div>
  <div class="subs"><div>${t.said}</div><div>${t.meant}</div></div>
</div>
<div class="chips">${t.chips.map(([name, what]) => `<div><b>${name}</b><span>${what}</span></div>`).join('')}</div>
<p class="foot">${t.foot}</p>`;

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, pipe: true });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1080 });
for (const [lang, t] of Object.entries(text)) {
  await page.setContent(page_(t), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `docs/marketing/banner-square-${lang}.png` });
  console.log(lang, await page.evaluate(() => ({ height: document.body.scrollHeight, width: document.body.scrollWidth })));
}
await browser.close();
