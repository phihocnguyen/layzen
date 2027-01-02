<div align="center">
  <img src="logo.svg" width="112" alt="Layzen logo">
  <h1>Layzen</h1>
  <p>看视频、学英语、舒适浏览。一款在你自己电脑上运行的 Chrome 扩展。</p>
  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1d6fe8">
    <img alt="Chrome 116+" src="https://img.shields.io/badge/Chrome-116%2B-1d6fe8">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-1d6fe8">
  </p>
  <p><a href="../../README.md">English</a> · <a href="README.vi.md">Tiếng Việt</a> · <b>简体中文</b> · <a href="README.ja.md">日本語</a></p>
</div>

## 主要功能

### 字幕与语言学习

- **实时字幕**：将标签页中的语音转成英语和越南语字幕，识别和翻译都在本机完成。
- **YouTube 字幕**：视频自带字幕时直接使用，时间完全同步。
- **查词**：悬停即暂停，双击查看释义和音标，还可以听发音。
- **生词本**：保存单词、复习，并导出排版好的 Excel 或 PDF 文件。

### 舒适浏览

- **可视化编辑器**：隐藏、移动、缩放页面元素并修改样式，按网站记忆。
- **影院模式**：黑色背景上放大视频，支持快进和直播聊天。`Alt+Shift+C`。
- **深色模式**：按网站开启，适用于没有深色主题的页面。
- **移除横幅与防护**：去除广告，拦截点击陷阱、弹窗和跳转。

## 截图

<table>
  <tr>
    <td width="50%" align="center"><img src="screenshots/captions.png" alt="双语字幕与设置"><br><sub>双语字幕与设置</sub></td>
    <td width="50%" align="center"><img src="screenshots/word-card.png" alt="单词卡片"><br><sub>单词卡片</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/vocabulary.png" alt="生词本页面"><br><sub>生词本页面</sub></td>
    <td width="50%" align="center"><img src="screenshots/export-pdf.png" alt="导出 PDF"><br><sub>导出 PDF</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/cinema.png" alt="影院模式"><br><sub>影院模式</sub></td>
    <td width="50%" align="center"><img src="screenshots/popup.png" alt="弹出窗口"><br><sub>弹出窗口</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/banners-before.png" alt="移除横幅：之前"><br><sub>移除横幅：之前</sub></td>
    <td width="50%" align="center"><img src="screenshots/banners-after.png" alt="移除横幅：之后"><br><sub>移除横幅：之后</sub></td>
  </tr>
</table>

## 安装

1. 安装 [Node.js](https://nodejs.org) 22.12 或更高版本，然后运行：

   ```sh
   git clone https://github.com/phihocnguyen/layzen.git
   cd layzen
   npm install
   npm run build
   ```

2. 打开 `chrome://extensions` 并启用**开发者模式**。
3. 点击**加载已解压的扩展程序**，选择 `dist` 文件夹。

## 运行要求

- Chrome 116 或更高版本。
- 实时字幕建议使用支持 WebGPU 的设备，否则使用 CPU，速度较慢。
- 首次使用实时字幕需下载模型（约 1.4 GB，无 WebGPU 时约 0.65 GB）。
- 翻译和单词释义目前仅支持英语到越南语。

## 隐私

无需账号，没有我们的服务器，不做统计分析。模型从 huggingface.co 下载，YouTube 视频字幕向 YouTube 请求。生词保存在浏览器中，卸载扩展时一并删除。

[隐私政策](../PRIVACY.md) · [权限说明](../PERMISSIONS.md)

## 开发

```sh
npm run test:e2e:setup   # 仅需一次：下载测试浏览器
npm run validate         # 代码检查、单元测试、构建、浏览器测试
npm run package          # 打包为 Chrome 应用商店的 zip
```

React · TypeScript · Vite · Tailwind CSS · ONNX Runtime Web · Transformers.js

## 限制

- Chrome 不允许扩展在浏览器内部页面和应用商店中运行。
- 无法编辑来自其他网站的内嵌框架内容。
- 语音识别和机器翻译可能出错。
- YouTube 字幕依赖非官方接口，YouTube 可能随时更改。

## 许可证

Layzen 的代码是自由软件，采用 [GNU GPL 第 3 版或更高版本](../../LICENSE)。附带的数据和字体沿用各自的许可证：[过滤列表](../../filters/README.md)、[词典](../../dictionary/README.md)、[Noto Sans](../../fonts/OFL.txt)。

## 致谢

[NVIDIA Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) · [VietAI envit5](https://huggingface.co/VietAI/envit5-translation) · [Vietnamese Wiktionary](https://vi.wiktionary.org) · [CMUdict](https://github.com/cmusphinx/cmudict) · [EasyList](https://easylist.to) · [ABPVN](https://abpvn.com) · [Noto Sans](https://github.com/notofonts) · [youtube-transcript](https://github.com/Kakulukian/youtube-transcript)
