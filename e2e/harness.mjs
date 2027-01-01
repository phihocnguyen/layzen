// Shared setup for browser tests that drive the extension through its own pages.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { getInstalledBrowsers } from '@puppeteer/browsers';
import puppeteer from 'puppeteer-core';

export async function executablePath() {
  const [downloaded] = await getInstalledBrowsers({ cacheDir: resolve('.chrome') });
  const path = process.env.CHROME_PATH ?? downloaded?.executablePath;
  assert.ok(path, 'No test browser found. Run: npm run test:e2e:setup');
  return path;
}

/**
 * Starts a server and a browser with a copy of the build that already has access to
 * the server, because a script cannot answer Chrome's permission prompt.
 */
export async function start(pages, hosts = ['*://127.0.0.1/*', '*://localhost/*']) {
  const directory = mkdtempSync(join(tmpdir(), 'layzen-e2e-'));
  cpSync(resolve('dist'), directory, { recursive: true });
  const manifestPath = join(directory, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.host_permissions = hosts;
  writeFileSync(manifestPath, JSON.stringify(manifest));

  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html; charset=utf-8');
    const body = pages[new URL(request.url, 'http://x').pathname];
    // A page given as a function answers for itself, for example slowly.
    if (typeof body === 'function') return body(response);
    response.statusCode = body === undefined ? 404 : 200;
    response.end(body ?? '');
  });
  await new Promise((done) => server.listen(0, done));
  const url = `http://127.0.0.1:${server.address().port}`;

  const browser = await puppeteer.launch({
    executablePath: await executablePath(),
    headless: !process.env.HEADED,
    pipe: true,
    enableExtensions: true,
    defaultViewport: { width: 1000, height: 700 },
  });
  const { id } = await browser.installExtension(directory);
  const worker = await (
    await browser.waitForTarget((target) => target.type() === 'service_worker')
  ).worker();

  await closeWelcome(browser);

  const errors = [];
  async function newPage(address) {
    const page = await browser.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !/404|ERR_BLOCKED_BY_CLIENT/.test(message.text())) errors.push(message.text());
    });
    if (address) await page.goto(address);
    return page;
  }

  /** An extension page, used to call extension APIs. */
  const extension = await newPage(`chrome-extension://${id}/popup.html`);

  /** Sends a message to the content script of the tab showing `page`, injecting it first. */
  async function send(page, type, payload = null) {
    await page.bringToFront();
    const result = await extension.evaluate(
      async (address, messageType, body) => {
        const tabs = await chrome.tabs.query({});
        const tab = tabs.find((candidate) => candidate.url === address);
        await chrome.runtime.sendMessage({ type: 'page/connect', payload: { tabId: tab.id } });
        return chrome.tabs.sendMessage(tab.id, { type: messageType, payload: body });
      },
      page.url(),
      type,
      payload,
    );
    assert.ok(result.ok, result.error);
    return result.data;
  }

  async function close() {
    await browser.close();
    server.close();
    rmSync(directory, { recursive: true, force: true });
    assert.deepEqual(errors, []);
  }

  return { browser, id, url, worker, extension, newPage, send, close };
}

/** Waits until the function returns a truthy value in the page. */
export const until = (page, fn, ...args) => 
  // Timed polling, because animation frames stop in background tabs.
  page.waitForFunction(fn, { timeout: 5000, polling: 100 }, ...args);

/** A fresh install opens a welcome tab, which would otherwise take focus mid-test. */
export async function closeWelcome(browser) {
  const welcome = await browser.waitForTarget((target) => target.url().endsWith('#welcome'));
  const page = await welcome.asPage();
  await page.waitForSelector('ol');
  await page.close();
}
