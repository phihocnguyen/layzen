<div align="center">
  <img src="logo.svg" width="112" alt="Layzen logo">
  <h1>Layzen</h1>
  <p>動画視聴、英語学習、快適なブラウジング。処理は自分のパソコン上で行う Chrome 拡張機能です。</p>
  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1d6fe8">
    <img alt="Chrome 116+" src="https://img.shields.io/badge/Chrome-116%2B-1d6fe8">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-1d6fe8">
  </p>
  <p><a href="../../README.md">English</a> · <a href="README.vi.md">Tiếng Việt</a> · <a href="README.zh-CN.md">简体中文</a> · <b>日本語</b></p>
</div>

## 主な機能

### 字幕と語学学習

- **ライブ字幕**：タブの音声を英語とベトナム語の字幕にします。認識も翻訳も端末内で行います。
- **YouTube 字幕**：動画に字幕があればそれを使い、映像にぴったり同期します。
- **単語検索**：カーソルを合わせると一時停止、ダブルクリックで意味と発音記号を表示し、読み上げもできます。
- **単語帳**：単語を保存して復習し、整形済みの Excel や PDF に書き出せます。

### 快適なブラウジング

- **ビジュアルエディター**：ページの要素を非表示・移動・サイズ変更・装飾し、サイトごとに記憶します。
- **シネマモード**：黒い背景に動画を大きく表示し、シークとライブチャットに対応。`Alt+Shift+C`。
- **ダークモード**：ダークテーマのないページ向けに、サイトごとに設定します。
- **バナー除去と保護**：広告を取り除き、クリックの罠、ポップアップ、リダイレクトを防ぎます。

## スクリーンショット

<table>
  <tr>
    <td width="50%" align="center"><img src="screenshots/captions.png" alt="二言語字幕と設定"><br><sub>二言語字幕と設定</sub></td>
    <td width="50%" align="center"><img src="screenshots/word-card.png" alt="単語カード"><br><sub>単語カード</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/vocabulary.png" alt="単語帳ページ"><br><sub>単語帳ページ</sub></td>
    <td width="50%" align="center"><img src="screenshots/export-pdf.png" alt="PDF 書き出し"><br><sub>PDF 書き出し</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/cinema.png" alt="シネマモード"><br><sub>シネマモード</sub></td>
    <td width="50%" align="center"><img src="screenshots/popup.png" alt="ポップアップ"><br><sub>ポップアップ</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/banners-before.png" alt="バナー除去：適用前"><br><sub>バナー除去：適用前</sub></td>
    <td width="50%" align="center"><img src="screenshots/banners-after.png" alt="バナー除去：適用後"><br><sub>バナー除去：適用後</sub></td>
  </tr>
</table>

## インストール

1. [Node.js](https://nodejs.org) 22.12 以降をインストールして実行します：

   ```sh
   git clone https://github.com/phihocnguyen/layzen.git
   cd layzen
   npm install
   npm run build
   ```

2. `chrome://extensions` を開き、**デベロッパー モード**を有効にします。
3. **パッケージ化されていない拡張機能を読み込む**をクリックし、`dist` フォルダーを選びます。

## 動作環境

- Chrome 116 以降。
- ライブ字幕には WebGPU を推奨します。ない場合は CPU で動作し、遅くなります。
- ライブ字幕の初回利用時にモデルをダウンロードします（約 1.4 GB、WebGPU がない場合は約 0.65 GB）。
- 翻訳と語義は英語からベトナム語のみです。

## プライバシー

アカウントも当方のサーバーもアクセス解析もありません。モデルは huggingface.co から取得し、YouTube 動画の字幕は YouTube に要求します。単語帳はブラウザー内に保存され、拡張機能を削除すると消えます。

[プライバシーポリシー](../PRIVACY.md) · [権限](../PERMISSIONS.md)

## 開発

```sh
npm run test:e2e:setup   # 初回のみ：テスト用ブラウザーを取得
npm run validate         # lint、単体テスト、ビルド、ブラウザーテスト
npm run package          # Chrome ウェブストア用の zip を作成
```

React · TypeScript · Vite · Tailwind CSS · ONNX Runtime Web · Transformers.js

## 制限事項

- Chrome の内部ページとウェブストアでは拡張機能は動作しません。
- 他サイトのフレーム内のコンテンツは編集できません。
- 音声認識と機械翻訳には誤りがあります。
- YouTube 字幕は非公式の仕組みに依存しており、YouTube 側の変更で使えなくなる可能性があります。

## ライセンス

Layzen のコードは [GNU GPL バージョン 3 以降](../../LICENSE)の自由ソフトウェアです。同梱のデータとフォントはそれぞれのライセンスに従います：[フィルターリスト](../../filters/README.md)、[辞書](../../dictionary/README.md)、[Noto Sans](../../fonts/OFL.txt)。

## クレジット

[NVIDIA Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) · [VietAI envit5](https://huggingface.co/VietAI/envit5-translation) · [Vietnamese Wiktionary](https://vi.wiktionary.org) · [CMUdict](https://github.com/cmusphinx/cmudict) · [EasyList](https://easylist.to) · [ABPVN](https://abpvn.com) · [Noto Sans](https://github.com/notofonts) · [youtube-transcript](https://github.com/Kakulukian/youtube-transcript)
