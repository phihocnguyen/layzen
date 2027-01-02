<div align="center">
  <img src="docs/readme/logo.svg" width="112" alt="Layzen logo">
  <h1>Layzen</h1>
  <p>Watch, learn English and browse in comfort. A Chrome extension that does its work on your computer.</p>
  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1d6fe8">
    <img alt="Chrome 116+" src="https://img.shields.io/badge/Chrome-116%2B-1d6fe8">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-1d6fe8">
  </p>
  <p><b>English</b> · <a href="docs/readme/README.vi.md">Tiếng Việt</a> · <a href="docs/readme/README.zh-CN.md">简体中文</a> · <a href="docs/readme/README.ja.md">日本語</a></p>
</div>

## Highlights

### Captions and language learning

- **Live captions**: speech from any tab becomes English and Vietnamese subtitles, recognised and translated on your computer.
- **YouTube subtitles**: a video's own subtitles are used when it has them, exactly in step.
- **Word lookup**: hover to pause, double-click for the meaning and IPA, and hear the word.
- **Vocabulary sets**: save words, review them and export to formatted Excel or PDF files.

### Comfortable browsing

- **Visual editor**: hide, move, resize and restyle parts of a page, remembered per site.
- **Cinema Mode**: the video large on black, with seeking and live chat. `Alt+Shift+C`.
- **Dark mode**: per site, for pages without a dark theme.
- **Banner removal and protection**: removes adverts and blocks click traps, pop-ups and redirects.

## Screenshots

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/readme/screenshots/captions.png" alt="Bilingual captions and their settings"><br><sub>Bilingual captions and their settings</sub></td>
    <td width="50%" align="center"><img src="docs/readme/screenshots/word-card.png" alt="Word card"><br><sub>Word card</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/readme/screenshots/vocabulary.png" alt="Vocabulary page"><br><sub>Vocabulary page</sub></td>
    <td width="50%" align="center"><img src="docs/readme/screenshots/export-pdf.png" alt="PDF export"><br><sub>PDF export</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/readme/screenshots/cinema.png" alt="Cinema Mode"><br><sub>Cinema Mode</sub></td>
    <td width="50%" align="center"><img src="docs/readme/screenshots/popup.png" alt="Popup"><br><sub>Popup</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/readme/screenshots/banners-before.png" alt="Banner removal: before"><br><sub>Banner removal: before</sub></td>
    <td width="50%" align="center"><img src="docs/readme/screenshots/banners-after.png" alt="Banner removal: after"><br><sub>Banner removal: after</sub></td>
  </tr>
</table>

## Installation

1. Install [Node.js](https://nodejs.org) 22.12 or later, then run:

   ```sh
   git clone https://github.com/phihocnguyen/layzen.git
   cd layzen
   npm install
   npm run build
   ```

2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.

## Requirements

- Chrome 116 or later.
- WebGPU is recommended for live captions. Without it the processor is used, which is slower.
- The first use of live captions downloads the models (about 1.4 GB, or 0.65 GB without WebGPU).
- Translations and word meanings are English to Vietnamese.

## Privacy

No account, no server of ours, no analytics. Models are downloaded from huggingface.co, and a YouTube video's subtitles are requested from YouTube. Vocabulary stays in your browser and is deleted if you remove the extension.

[Privacy policy](docs/PRIVACY.md) · [Permissions](docs/PERMISSIONS.md)

## Development

```sh
npm run test:e2e:setup   # once: download the test browser
npm run validate         # lint, unit tests, build, browser tests
npm run package          # zip for the Chrome Web Store
```

React · TypeScript · Vite · Tailwind CSS · ONNX Runtime Web · Transformers.js

## Limits

- Chrome does not let extensions run on its own pages or the Web Store.
- Content inside frames from other sites cannot be edited.
- Speech recognition and machine translation make mistakes.
- YouTube subtitles rely on an unofficial interface, which YouTube may change.

## License

Layzen's code is free software under the [GNU GPL, version 3 or later](LICENSE). Bundled data and fonts keep their own licences: [filter lists](filters/README.md), [dictionary](dictionary/README.md), [Noto Sans](fonts/OFL.txt).

## Credits

[NVIDIA Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) · [VietAI envit5](https://huggingface.co/VietAI/envit5-translation) · [Vietnamese Wiktionary](https://vi.wiktionary.org) · [CMUdict](https://github.com/cmusphinx/cmudict) · [EasyList](https://easylist.to) · [ABPVN](https://abpvn.com) · [Noto Sans](https://github.com/notofonts) · [youtube-transcript](https://github.com/Kakulukian/youtube-transcript)
