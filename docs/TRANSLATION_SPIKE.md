# English and Vietnamese captions: spike results (task 11.0)

Measured on 2027-01-02: Intel i5-12400F, NVIDIA RTX 3060 (12 GB), Windows 10.
No extension code was changed. Test sentences: FLEURS `en_us` test (read speech),
with the `vi_vn` sentences of the same id as translation references.

## Chosen

| Part | Model | Runs on |
| --- | --- | --- |
| Recognition | Parakeet TDT 0.6b v2 (CC-BY-4.0) | WebGPU |
| Translation | envit5 (openrail), int8 | CPU (WASM), 4 threads |

## Recognition, 100 sentences, outside the browser (CPU, 1 thread)

| Model | Word errors | Real-time factor | Memory |
| --- | --- | --- | --- |
| Zipformer 2023-06-21 (used now) | 14.2% | 0.06 | 0.5 GB |
| Parakeet TDT 0.6b v2, int8 | 4.8% | 0.13 | 1.3 GB |
| Whisper small.en | 6.6% | 0.45 | 1.9 GB |
| Whisper base.en | 8.9% | 0.14 | 0.9 GB |
| Moonshine base | 16.9% | 0.05 | 0.6 GB |

## In Chrome for Testing 159, 100 sentences

| Model | Runs on | Score | Median / p95 per sentence | Chrome memory | Video memory |
| --- | --- | --- | --- | --- | --- |
| Parakeet, fp16 encoder | WebGPU | 5.1% word errors | 0.14 / 0.23 s | 4.5 GB | 2.2 GB |
| Parakeet, int8 | CPU, 4 threads | 5.1% word errors | 0.91 / 1.83 s | 2.9 GB | none |
| envit5, int8 | CPU, 4 threads | chrF 57.8 | 0.63 / 1.14 s | 1.3 GB | none |
| envit5, int8 | CPU, 1 thread | chrF 57.8 | 1.04 / 2.04 s | 1.3 GB | none |

Memory is the summed working set of the browser's processes after the run, so
shared pages are counted more than once.

## Translation models that were not chosen

| Model | chrF | Median per sentence | Why not |
| --- | --- | --- | --- |
| envit5 int8 on WebGPU (5 sentences) | 59.8 | 8.6 s | Too slow |
| OPUS-MT en-vi (100, outside the browser) | 42.8 to 43.2 | 0.3 to 0.6 s | Often changes the meaning |
| NLLB-200 600M q4f16 (20, WebGPU) | 52.5 | 0.8 s | Non-commercial licence, 8 GB Chrome memory |
| Gemma 3 1B q4f16 (20, WebGPU) | 51.2 | 0.5 s | Weaker, broken characters |

envit5 scored 60.1 on the same 20 sentences as NLLB and Gemma.

## What the next tasks must know

- Parakeet does not stream. Speech has to be cut at pauses, so a caption appears
  after a phrase, not word by word.
- transformers.js has no transducer decoder for Parakeet. The spike ran it with
  onnxruntime-web: `nemo128.onnx`, the encoder, then a greedy TDT loop.
- Four CPU threads need a cross-origin isolated extension page
  (`cross_origin_embedder_policy` and `cross_origin_opener_policy`).
- Downloads are about 1.4 GB (Parakeet) and 0.32 GB (envit5).

## Not measured

Both models at once, inside the extension, real stream audio, weaker computers,
long sessions, and envit5 on what Parakeet heard.
