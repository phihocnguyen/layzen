// Draws the extension icons from the logo. Run after changing it: node scripts/icons.mjs
import puppeteer from 'puppeteer-core';
import { executablePath } from '../e2e/harness.mjs';

const browser = await puppeteer.launch({ executablePath: await executablePath(), headless: true, pipe: true });
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  await page.setViewport({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><svg width="${size}" height="${size}" viewBox="0 0 32 32" style="display:block">
    <path d="M11 3h9l-4.5 19H6.5z" fill="#4c9aff"/><path d="M6.5 22H27l-3 7H4.8z" fill="#1d6fe8"/></svg>`);
  await page.screenshot({ path: `public/icons/icon${size}.png`, omitBackground: true });
}
await browser.close();
console.log('Icons written to public/icons.');
