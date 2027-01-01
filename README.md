# Layzen

A Chrome extension (Manifest V3) for making websites comfortable to use.
Everything stays in your browser: there is no account and no server.

- **Edit a page:** hide, move, resize and restyle elements. Saved per site.
- **Remove a banner:** click it away, even when it lies over a video.
- **Cinema Mode:** the video large on a black backdrop, with seeking and live
  chat beside it. `Alt+Shift+C` toggles it.
- **Dark mode:** per site, darkens pages that have no dark theme of their own.
- **Protection:** per site, blocks invisible click traps, pop-ups and redirects.

Layout templates are built but hidden for now.

## Install in Chrome

1. Run `npm install` and `npm run build`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `dist` folder.

After rebuilding, press the reload button on the extension's card and refresh
the web page.

## Develop

Requires Node.js 22.12 or later.

```sh
npm install
npm run test:e2e:setup   # once: download the test browser
npm run validate         # lint, unit tests, type check, build, browser tests
npm run package          # build release/layzen-<version>.zip for the store
```

## Limits

- Chrome does not let extensions run on its own pages or the Web Store.
- Videos and banners inside another site's frame cannot be reached; only the
  whole frame can.
- Dark mode leaves gradients, background pictures, shadow DOM content and
  frames from other sites as they are.
- Pop-up protection deters ordinary scripts; it is not a security boundary.

See [docs/ROADMAP.md](docs/ROADMAP.md), [docs/PRIVACY.md](docs/PRIVACY.md) and
[docs/PERMISSIONS.md](docs/PERMISSIONS.md).
