# Layzen

A Chrome extension (Manifest V3) for visual website customization. See [docs/ROADMAP.md](docs/ROADMAP.md) for progress.

## Develop

Requires Node.js 22.12 or later and Google Chrome.

```sh
npm install
npm run test:e2e:setup   # once: download the test browser
npm run validate   # lint, unit tests, type check, build, browser smoke test
```

## Install in Chrome

1. Run `npm run build`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `dist` folder.
