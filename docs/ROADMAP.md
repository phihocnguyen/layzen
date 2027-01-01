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
- [ ] 3.1 Primary player detection
- [ ] 3.2 Dynamic and iframe players
- [ ] 3.3 Manual player selection fallback

## Phase 4: Cinema Mode
- [ ] 4.1 Reversible Cinema Mode overlay
- [ ] 4.2 Controls and keyboard shortcut
- [ ] 4.3 Per-site Cinema Mode settings

## Phase 5: Anti-Clickbait & Safe Browsing
- [ ] 5.1 Deceptive overlay and click-hijack detection
- [ ] 5.2 Popup and redirect protection
- [ ] 5.3 Per-site controls and allowlist

## Phase 6: Polish & User Experience
- [ ] 6.1 Onboarding and empty states
- [ ] 6.2 Accessibility pass
- [ ] 6.3 Performance pass

## Phase 7: Release & Chrome Web Store
- [ ] 7.1 Permission audit and privacy policy
- [ ] 7.2 Release packaging
- [ ] 7.3 Store listing assets
