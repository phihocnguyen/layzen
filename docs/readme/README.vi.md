<div align="center">
  <img src="logo.svg" width="112" alt="Layzen logo">
  <h1>Layzen</h1>
  <p>Xem video, học tiếng Anh và lướt web thoải mái hơn. Tiện ích Chrome xử lý ngay trên máy bạn.</p>
  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1d6fe8">
    <img alt="Chrome 116+" src="https://img.shields.io/badge/Chrome-116%2B-1d6fe8">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-1d6fe8">
  </p>
  <p><a href="../../README.md">English</a> · <b>Tiếng Việt</b> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a></p>
</div>

## Tính năng nổi bật

### Phụ đề và học ngoại ngữ

- **Phụ đề trực tiếp**: tiếng nói trong tab được chuyển thành phụ đề Anh và Việt, nhận dạng và dịch ngay trên máy.
- **Phụ đề YouTube**: dùng luôn phụ đề có sẵn của video, khớp đúng thời gian.
- **Tra từ**: rê chuột để tạm dừng, nhấp đúp để xem nghĩa, IPA và nghe phát âm.
- **Bộ từ vựng**: lưu từ, ôn lại và xuất ra file Excel hoặc PDF trình bày sẵn.

### Lướt web thoải mái

- **Chỉnh sửa trực quan**: ẩn, di chuyển, đổi cỡ và kiểu các phần của trang, ghi nhớ theo từng trang.
- **Cinema Mode**: video lớn trên nền đen, có tua và chat trực tiếp. `Alt+Shift+C`.
- **Chế độ tối**: theo từng trang, cho trang chưa có giao diện tối.
- **Xoá banner và bảo vệ**: gỡ quảng cáo, chặn bẫy nhấp chuột, pop-up và chuyển hướng.

## Ảnh chụp màn hình

<table>
  <tr>
    <td width="50%" align="center"><img src="screenshots/captions.png" alt="Phụ đề song ngữ và cài đặt"><br><sub>Phụ đề song ngữ và cài đặt</sub></td>
    <td width="50%" align="center"><img src="screenshots/word-card.png" alt="Thẻ tra từ"><br><sub>Thẻ tra từ</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/vocabulary.png" alt="Trang từ vựng"><br><sub>Trang từ vựng</sub></td>
    <td width="50%" align="center"><img src="screenshots/export-pdf.png" alt="Xuất PDF"><br><sub>Xuất PDF</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/cinema.png" alt="Cinema Mode"><br><sub>Cinema Mode</sub></td>
    <td width="50%" align="center"><img src="screenshots/popup.png" alt="Popup"><br><sub>Popup</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="screenshots/banners-before.png" alt="Xoá banner: trước"><br><sub>Xoá banner: trước</sub></td>
    <td width="50%" align="center"><img src="screenshots/banners-after.png" alt="Xoá banner: sau"><br><sub>Xoá banner: sau</sub></td>
  </tr>
</table>

## Cài đặt

1. Cài [Node.js](https://nodejs.org) 22.12 trở lên, rồi chạy:

   ```sh
   git clone https://github.com/phihocnguyen/layzen.git
   cd layzen
   npm install
   npm run build
   ```

2. Mở `chrome://extensions` và bật **Developer mode**.
3. Bấm **Load unpacked** và chọn thư mục `dist`.

## Yêu cầu

- Chrome 116 trở lên.
- Nên có WebGPU cho phụ đề trực tiếp. Không có thì chạy bằng CPU, chậm hơn.
- Lần đầu bật phụ đề trực tiếp sẽ tải model (khoảng 1,4 GB, hoặc 0,65 GB nếu không có WebGPU).
- Bản dịch và nghĩa của từ là Anh sang Việt.

## Quyền riêng tư

Không tài khoản, không server của chúng tôi, không theo dõi. Model được tải từ huggingface.co, còn phụ đề của video YouTube được lấy từ YouTube. Từ vựng nằm trong trình duyệt và bị xoá khi bạn gỡ tiện ích.

[Chính sách quyền riêng tư](../PRIVACY.md) · [Các quyền](../PERMISSIONS.md)

## Phát triển

```sh
npm run test:e2e:setup   # một lần: tải trình duyệt kiểm thử
npm run validate         # lint, unit test, build, kiểm thử trên trình duyệt
npm run package          # đóng gói zip cho Chrome Web Store
```

React · TypeScript · Vite · Tailwind CSS · ONNX Runtime Web · Transformers.js

## Giới hạn

- Chrome không cho tiện ích chạy trên trang nội bộ và Web Store.
- Không chỉnh được nội dung trong khung của trang khác.
- Nhận dạng giọng nói và dịch máy có thể sai.
- Phụ đề YouTube dựa vào giao diện không chính thức, YouTube có thể thay đổi.

## Giấy phép

Mã nguồn Layzen là phần mềm tự do theo [GNU GPL phiên bản 3 trở lên](../../LICENSE). Dữ liệu và font đi kèm giữ giấy phép riêng: [danh sách lọc](../../filters/README.md), [từ điển](../../dictionary/README.md), [Noto Sans](../../fonts/OFL.txt).

## Nguồn sử dụng

[NVIDIA Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) · [VietAI envit5](https://huggingface.co/VietAI/envit5-translation) · [Vietnamese Wiktionary](https://vi.wiktionary.org) · [CMUdict](https://github.com/cmusphinx/cmudict) · [EasyList](https://easylist.to) · [ABPVN](https://abpvn.com) · [Noto Sans](https://github.com/notofonts) · [youtube-transcript](https://github.com/Kakulukian/youtube-transcript)
