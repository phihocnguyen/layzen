# Live Caption: spike results (task 10.0)

Measured on 2027-01-01, Intel i5-12400F, one thread, CPU only. No extension code was changed.

## Method

25 sentences per language from the FLEURS test set (read speech, clean), fed in
100 ms pieces. Volume brought to a peak of 0.7. "Delay" is audio received when a
token first appears, minus the token's own timestamp, plus compute time. It does
**not** include tab capture, messaging or drawing.

## Node, sherpa-onnx 2.0.4 WASM

| Model | Download | Real-time factor | Delay median / p95 | Word error rate |
| --- | --- | --- | --- | --- |
| en 20M (2023-02-17) | 43 MB | 0.04 | 314 / 475 ms | 34% |
| en (2023-06-26) | 72 MB | 0.09 | 429 / 570 ms | 21% |
| vi 320 ms chunks | 77 MB | 0.10 | 333 / 572 ms | 13% |
| vi 640 ms chunks | 77 MB | 0.07 | 545 / 887 ms | 11% |

## In an extension (Chrome for Testing 159)

sherpa-onnx v1.13.5 web build (`en-asr-zipformer`), in a Web Worker started by an
offscreen document, CSP `'wasm-unsafe-eval'`:

| Model | Load from local files | Real-time factor | Compute per 100 ms, p95 / max |
| --- | --- | --- | --- |
| en (2023-06-26) | 2.1 s | 0.11 | 39 / 72 ms |
| vi 320 ms chunks | 1.7 s | 0.10 | 34 / 52 ms |

WASM memory was 537 MB.

- The web build needs no `SharedArrayBuffer` and no `eval`.
- It ships a 190 MB model in a `.data` file. Emptying the file list in its loader
  and writing our own model with `Module.FS_createDataFile` works.
- The Node package cannot be used in the browser.

## Findings that change the plan

- **Quiet audio gives empty output.** Several FLEURS recordings (peak 0.002 to
  0.008) produced nothing until the volume was raised. The pipeline needs
  automatic gain.
- **English 20M is not good enough;** use the 2023-06-26 model.
- **Models must come from Hugging Face.** It allows cross-origin requests; the
  GitHub release archives do not, and are `.tar.bz2`.
- **Vietnamese is better than expected** on clean read speech. The model is a
  release candidate, its author reports 53% errors on unfiltered YouTube
  captions, and FLEURS may be among the sets used to choose it.

## Chrome on-device recognition: not settled

`SpeechRecognition` exists in an offscreen document and reports `vi-VN` as
downloadable. In the automated browser the language pack stayed "downloading", so
`start(track)` failed with `language-not-supported`. It needs a manual test in a
normal Chrome. sherpa-onnx does not depend on it.

## Not measured

CPU use over time, long sessions, real stream audio (music, several speakers),
slower computers, and delay from tab capture to the drawn caption.

## English model changed (2027-01-01)

Real speech with linked words was often missed: the 70 MB model had only learnt
from audiobooks. Measured as above, on the same 25 sentences:

| Model | Word errors | Delay median / p95 | RTF | Download |
| --- | --- | --- | --- | --- |
| 2023-06-26 (LibriSpeech) | 20.8% | 430 / 571 ms | 0.096 | 74 MB |
| Kroko 2025-08-06 | 15.4% | 996 / 1520 ms | 0.058 | 71 MB |
| 2023-06-21 (LibriSpeech and GigaSpeech), now used | 13.5% | 377 / 517 ms | 0.116 | 190 MB |

These sentences are read aloud. Casual speech will do worse with every model.
