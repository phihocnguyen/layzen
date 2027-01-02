# Layzen Roadmap

CLAUDE.md names the eight phases but no tasks. This breakdown is a proposal; edit it before a task starts.

## Phase 0: Foundation & Architecture
- [x] 0.1 Initialize the MV3 extension (tooling, manifest, popup, service worker)
- [x] 0.2 Content script build pipeline and typed messaging
- [x] 0.3 Shared types and versioned `chrome.storage.local` layer
- [x] 0.4 Options dashboard shell and popup navigation

## Phase 1: Visual Website Editor
- [x] 1.1 Editor activation and isolated (Shadow DOM) overlay
- [x] 1.2 Element highlighting and picker
- [x] 1.3 Stable selector generation
- [x] 1.4 Reversible style engine (hide, resize, move, restyle)
- [x] 1.5 Editor panel
- [x] 1.6 Undo, redo and reset

## Phase 2: Website Profiles & Template Engine
- [x] 2.1 Persist per-domain profiles
- [x] 2.2 Apply profiles automatically, including dynamic pages (MutationObserver)
- [x] 2.3 Profile management in the dashboard
- [x] 2.4 Universal templates
- [x] 2.5 Validated template import and export

## Phase 3: Video Zone Detection
- [x] 3.1 Primary player detection
- [x] 3.2 Dynamic and iframe players
- [x] 3.3 Manual player selection fallback

## Phase 4: Cinema Mode
- [x] 4.1 Reversible Cinema Mode overlay
- [x] 4.2 Controls and keyboard shortcut
- [x] 4.3 Per-site Cinema Mode settings

## Phase 5: Anti-Clickbait & Safe Browsing
- [x] 5.1 Deceptive overlay and click-hijack detection
- [x] 5.2 Popup and redirect protection
- [x] 5.3 Per-site controls and allowlist

## Phase 6: Polish & User Experience
- [x] 6.1 Onboarding and empty states
- [x] 6.2 Accessibility pass
- [x] 6.3 Performance pass

## Phase 7: Release & Chrome Web Store
- [x] 7.1 Permission audit and privacy policy
- [x] 7.2 Release packaging
- [x] 7.3 Store listing assets

## Phase 8: Dark Mode
- [x] 8.1 Dark engine and per-site switch
- [ ] 8.2 All websites, with per-site exclusions (skipped: dark mode stays per site)
- [x] 8.3 Compatibility and polish

## Phase 10: Live Caption
- [x] 10.0 Spike: streaming recognition in the browser ([results](LIVE_CAPTION_SPIKE.md))
- [x] 10.1 Tab capture, offscreen document and audio playback
- [x] 10.2 Audio worklet, recognition worker, model download and cache
- [x] 10.3 Captions, Cinema Mode and fullscreen
- [x] 10.4 Popup switch, status, errors and navigation
- [x] 10.7 One subtitle at a time, hidden at a pause
- [x] 10.8 Subtitle settings on the Cinema Mode bar: size, colour, style, position
- [x] 10.9 The Cinema Mode bar fades until it is used
- [x] 10.10 The latest words stand out; earlier ones are fainter
- [x] 10.11 Subtitle settings from the video outside Cinema Mode
- [x] 10.12 Background with its opacity, or a stroke around the letters
- 10.5 Vietnamese: removed on 2027-01-01 at the user's request; captions are English only
- [ ] 10.6 Measurements, documentation and permissions

## Phase 11: English and Vietnamese captions
- [x] 11.0 Spike: choose the models ([results](TRANSLATION_SPIKE.md))
- [x] 11.1 Use YouTube's own subtitles, in step with the video
- [x] 11.2 English to Vietnamese translation on the computer
- [x] 11.3 Two subtitle lines: English, Vietnamese or both
- [x] 11.4 Recognition with Parakeet, feeding the translation
- [x] 11.5 Privacy policy, roadmap and tests on YouTube

## Phase 12: Word lookup and vocabulary
- [x] 12.1 Dictionary: 110,360 words, 2.6 MB; on FLEURS English text 96.2% of words have a meaning
- [x] 12.2 Hover, double-click and the word card
- [x] 12.3 Vocabulary sets
- [x] 12.4 Vocabulary page
- [x] 12.5 Excel export
- [x] 12.6 PDF export
- [x] 12.7 Say a word aloud with an installed voice
