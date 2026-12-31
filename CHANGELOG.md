# Changelog

## v1.1.9 — 2027-01-01

### Improvements

- **Options-only `file://` access reminder** — Moved the local `file://` URL access notice out of the toolbar Popup so internal browser tabs and New Tab pages stay uncluttered, keeping the reminder inside the Options page when local file access is disabled.
- **Close button hit target & hover contrast** — Fixed a stacking-context overlap where sibling paragraph opacity intercepted clicks over `.donate-close`, expanded the close button hit area to `26x26px` (`z-index: 2`), and brightened hover contrast across Dark and Light themes.

---

## v1.1.8 — 2026-12-31

### Bug Fixes

- **File access notice close button styling** — Fixed a CSS specificity collision where `.file-access-notice button` overrode `.donate-close`, applying the accent gradient background and horizontal padding that collapsed the `CloseIcon` SVG on the local `file://` access hint card.

---

## v1.1.7 — 2026-12-31

### New Features

- **Diagonal Grid** — New composition guide with two selectable modes:
  - **Corner (`X`)** — Full corner-to-corner diagonals intersecting at the center (enabled alongside Rule of Thirds by default).
  - **45° Bisectors** — True 45-degree corner bisector lines plotted in real pixel coordinates (`Baroque` / `Sinister` diagonals).
- **Aspect Ratio Frame Guides** — Cinema and photography crop-frame overlays (`16:9`, `4:3`, `1:1`, `3:2`, `21:9`, `9:16`, `4:5`) with subtle letterbox/pillarbox shading and crisp frame borders.
- **Upgraded Golden Triangle** — Now computes true 90-degree mathematical perpendicular altitudes in pixel space (instead of fixed midpoint approximations) and adds a direction toggle (`/` Bottom-Left to Top-Right vs `\` Top-Left to Bottom-Right).
- **Display Modes (`Always` / `Hover` / `Alt + Hover`)** — Choose between persistent overlays, reveal-on-hover, or reveal only while holding `Alt` and hovering. Pierces transparent protective wrappers commonly layered over gallery photos via `document.elementsFromPoint()`.
- **Auto-Contrast Mode** — Optional dual-stroke contrasting halo behind lines and intersection dots so grids remain sharp across both bright highlights and deep shadows.
- **Current Site Quick Toggle** — One-click switch at the top of the popup to allow or block the active website immediately without opening the Options page.
- **In-App 14-Language Switcher** — Select `Auto` (browser language) or any of the 14 supported languages directly inside Popup and Options, with live right-click context menu localization.
- **Safe Reset Confirmation** — Clicking "Reset to Defaults" now prompts for inline confirmation (`Confirm` / `Cancel` / `Esc`) across all 14 languages to prevent accidental resets.
- **Expanded 12-Step Interactive Guide** — Updated guided tour covering Current Site, Display Mode, Auto-Contrast, all 8 grid guides, Reset confirmation, and Theme/Language, with automatic target detection on internal browser pages.

### Privacy & Permissions

- **Removed `"tabs"` permission** — Extension now operates with only `storage` and `contextMenus` permissions. Active hostname syncing uses scoped content-script messaging rather than broad browser tab access.

### Bug Fixes

- **Automatic grid rendering on lazy-loaded & SPA photo galleries (e.g. 500px)** — Added document-level capture-phase `load` tracking, post-load `fade-in` (`opacity: 0 -> 1`) settle checks, `transitionend`/`animationend` listeners, `<picture>`/`currentSrc` handling, and in-place `LQIP -> HD` / lightbox `src` swap re-syncing so grids appear automatically as soon as photos finish loading without requiring clicks.
- **Cross-world SPA navigation detection** — Replaced ineffective isolated-world `history` patching and pre-commit `navigate` checks with post-commit Navigation API hooks (`currententrychange`, `navigatesuccess`) and staged route-hydration scans, plus automatic rescan on tab visibility wakeup.
- **Accurate image filtering** — Replaced broad substring matching on `alt` text and `thumb` classes with word-bounded UI chrome detection on `class`, `id`, and URL pathnames so valid gallery photos (e.g. `photo-thumbnail` cards or titles containing `"Iconic"`) are never skipped.
- **Boundary-safe domain matching** — Rebuilt site-rule matching on normalized host boundaries so short domains (such as `x.com`) never accidentally match unrelated domains (`500px.com`), with automatic `www.` normalization.
- **Clamped `object-fit` bounds & reference-counted parent styles** — Clamped `cover` / `none` overflow to the visible media box, respected custom `object-position` percentages/keywords, and reference-counted parent `position` / `isolation` styles so sibling media cleanups never break adjacent overlays.
- **Immediate settings flush on popup close** — Flushes pending debounced storage writes on `pagehide`, `visibilitychange`, and component unmount so quick slider edits before closing the popup are never lost.

### Performance & Architecture

- **Consolidated Single-`<svg>` Grid Engine** — Combined all active grid lines, Fibonacci curves, Aspect Ratio masks, Auto-Contrast halos, and intersection dots into a single `<svg>` element per media target (`src/content/grids/`), dramatically reducing injected DOM nodes when multiple grids are active.
- **Zero-cost idle hover controller** — Document pointer/key listeners attach only when `Display Mode` is set to `Hover` or `Alt + Hover` (`0` overhead in default `Always` mode).
- **On-demand locale loading** — Non-English translations load lazily from `_locales/<lang>/messages.json` so adding the full 14-language selector adds zero extra locale payload to the JS bundle.
- **Shared `SettingsPanel` architecture** — Unified Popup and Options settings panels into modular reusable sections (`src/components/settings-panel/`).

### Testing & Tooling

- **Expanded unit test suite to 79 tests** — Added regression coverage for all 8 grid geometries, `object-fit` math, parent style ref-counting, boundary-safe site rules, `useSettings` unmount flush, capture-phase lazy/fade-in image loading, Reset confirmation, Interactive Guide navigation, and 14-language parity.
- **Strict static analysis** — Configured ESLint 9 (`typescript-eslint`, `react-hooks`, `--max-warnings=0`), Prettier, and strict `tsc --noEmit` checks in CI.

---

## v1.1.6 — 2026-06-16

### Changed

- **Localized store/extension description** — The manifest `description` now resolves via `__MSG_appDesc__`, so each browser locale shows the store description in its own language (14 languages) instead of a hardcoded English string.

### Technical

- **Added `appDesc` message** to all 14 `_locales/<lang>/messages.json` files, sourced from the per-language Short description.
- **Trimmed long descriptions** — Shortened the Spanish, French, Russian, and Portuguese (Brazil) descriptions to stay within Chrome's 132-character manifest limit while keeping the full meaning.

---

## v1.1.4 — 2026-06-10

### New Features

- **14 Languages** — The interface now ships in 14 languages: English, Vietnamese, Spanish, Portuguese (Brazil), French, German, Russian, Japanese, Korean, Simplified Chinese, Traditional Chinese, Hindi, Indonesian, and Arabic.
- **Follows the browser language** — The UI automatically matches the browser's language via Chrome's native i18n. No setup needed.
- **Quick "switch to English"** — When the browser is set to a non-English language, the popup shows a one-tap toggle to read the UI in English without changing the browser language. Hidden when the browser is already English.

### Changed

- **Migrated to Chrome native i18n (`_locales`)** — Translations moved from a bundled TypeScript object to standard `_locales/<lang>/messages.json` files. The previous manual EN/VI in-app switcher was replaced by the browser-driven model above.
- **Localized manifest command descriptions** — Keyboard-shortcut descriptions on `chrome://extensions/shortcuts` are now translated per language.
- **Localized accessibility labels & tooltips** — `aria-label`s and the Fibonacci spiral-direction tooltips are now translated.

### Technical

- **Single source of content** — `public/_locales` is the only translation source; `src/i18n/index.ts` slimmed to ~40 lines and derives `TranslationKey` from the English file.
- **Auto-discovering tests** — `locales.test.ts` discovers every `_locales/<lang>` folder and enforces key parity with English, so adding a language needs no test changes.
- **Zero-maintenance language switch** — The popup detects a non-English browser locale by comparing `chrome.i18n` output to the bundled English, removing the hardcoded language list.

---

## v1.1.3 — 2026-05-12

### New Features

- **Interactive Tooltip Tour** — Step-by-step guided tour that highlights each popup control for new users
  - Auto-triggers on first install (stored in `chrome.storage.local`)
  - 8-step walkthrough covering: Image/Video Overlay, Grid Type, Line Color, Line Width, Opacity, Quick Color, and Site Rules
  - Smooth slide transitions between steps with animated highlight cutout
  - Progress bar and keyboard navigation (Arrow keys, Enter, Escape)
  - Replay anytime via "Guide" button below Language setting
  - Full i18n support (EN/VI)
  - Zero external dependencies — custom lightweight implementation

### Technical

- **Box-shadow cutout technique** — Uses `box-shadow: 0 0 0 9999px` for backdrop dimming with element highlight, avoiding clip-path limitations
- **Scroll-aware positioning** — Tooltip and highlight recalculate on scroll/resize via debounced RAF
- **Batched state updates** — Single `setLayout()` call for highlight + tooltip positions to minimize re-renders
- **Auto-detect tooltip direction** — Tooltip automatically positions above or below target based on available viewport space
- **Design system consistency** — Tour buttons reuse existing `reset-btn`, `--btn-bg`, `--border` design tokens

---

## v1.1.2 — 2026-05-11

### New Features

- **Auto-open Options on Install** — Options page now opens automatically when the extension is first installed, helping new users discover settings and configure the extension right away. Does not trigger on extension updates.

---

## v1.1.0 — 2026-04-06

### Improvements

- **Dot coordinate constants** — Extracted all hardcoded dot positions into named constants (`FIFTHS_DOTS`, `CENTER_DOT`), eliminating magic numbers across grid builders.
- **Shared `CENTER_DOT`** — Golden Triangle and Center Grid now share a single `CENTER_DOT` constant instead of duplicating `[50, 50]` inline.
- **Removed Fibonacci dots** — Fibonacci Spiral no longer renders intersection dots (cleaner spiral-only overlay). Removed unused `GOLDEN_DOTS` constant.
- **`GRID` enum constant** — Added `GRID` const object (`GRID.THIRDS`, `GRID.GOLDEN`, etc.) in `types.ts` with `as const` literal types. Replaced all hardcoded grid type strings across `grid-renderer.ts`, `App.tsx`, `DEFAULT_SETTINGS`, and test files.

### Testing

- **Test suite rewrite** — Rewrote `grid-renderer.test.ts` from 22 to 44 tests. Added coverage for all 4 Fibonacci orientations, no-dots behavior, line color/width/vector-effect, quarter guidelines, total multi-grid dot count, and SVG attributes. All tests use `GRID.*` constants.

---

> **v1.0.9** — Skipped (GitHub immutable release conflict on tag).

## v1.0.8 — 2026-03-31

### New Features

- **Fifths Grid (Rule of Fifths)** — 5x5 grid overlay (lines at 20/40/60/80%) commonly used in cinematography. Includes 4 power point dots at corner intersections.
- **Center Grid (Crosshair)** — Center crosshair overlay with quarter guidelines (25/75%) at reduced opacity. Ideal for symmetry-focused composition (architecture, portraits, product photography).
- **Opacity Slider** — Adjustable grid opacity (10%–100%, default 75%). Applies to both lines and dots.
- **Grid Type Reset Button** — Reset icon next to "Grid Type" label that restores default grid selection. Only appears when selection differs from default.

### Performance

- **Content script size reduced by 93%** — Replaced React-based grid rendering with a vanilla DOM/SVG renderer. `content.js` dropped from 204 KB to 14.5 KB.
- **Single MutationObserver** — Merged two separate MutationObservers (image + video) into one centralized observer in `shared.ts`, halving DOM mutation callback overhead.
- **Throttled interaction detection** — Replaced `mousemove` debounce (fires hundreds of times/sec) with `click` + `scroll` listeners using a throttle flag. Eliminates unnecessary `clearTimeout`/`setTimeout` churn.
- **Single `getComputedStyle` per image** — `shouldInject()` now computes styles once and passes them to `isVisibleInDOM()`, avoiding a redundant second call.
- **`ResizeObserver` disconnect on detach** — Added `isConnected` guard so observers auto-disconnect when elements are removed from the DOM.
- **Build target `chrome100`** — Vite now targets Chrome 100+ for content and background builds, eliminating unnecessary compatibility transforms.
- **TypeScript strict mode** — Enabled `noUnusedLocals` and `noUnusedParameters` to catch dead code at compile time.

### Improvements

- **DRY `syncOverlayPosition`** — Consolidated duplicate overlay positioning logic (image + video) into a single shared function in `shared.ts`.
- **Centralized event system** — Added `onMutation()` callback registration alongside existing `onRenderAll`, `onNavigate`, and `onInteraction` hooks.
- **Dead code removal** — Removed unused `src/components/` folder (5 React grid component files) replaced by the vanilla DOM renderer.

### Testing

- **Vitest test suite** — Added 33 unit tests covering types/defaults validation, i18n translations, and all 6 grid renderers.
- **CI integration** — Added `npm test` step to GitHub Actions pipeline (runs before build).

### Landing Page

- **Non-blocking Google Fonts** — Fonts now load asynchronously via `preload` + `media="print"` trick, improving LCP.
- **Reduced font weights** — Trimmed from 6 weights (400–900) to 4 (400, 600, 700, 800), saving ~30–40 KB of font download.
- **Parallel GitHub API calls** — Star count and version tag fetches now run via `Promise.all` instead of sequentially.

---

## v1.0.7 — 2026-03-30

### New Features

- **File URL support notice** — Popup shows a helpful notice when extension is opened on `file://` pages without file access permission, with a direct link to settings.
- **Donate notice** — Dismissable "Buy Me a Coffee" card with 24h cooldown in popup footer.

### Improvements

- **Icon consistency** — Popup logo now uses the original SVG icon, preserving colors across both dark and light themes.
- **Footer readability** — Improved text visibility in popup footer and hint labels.
- **Updated description** — Manifest description now includes "video" alongside images.

---

## v1.0.6 — 2026-03-29

### Bug Fixes

- **Conditional overlay injection** — CSS and grid elements are now only injected when the respective overlay (Image/Video) is actually enabled. Previously, overlays were created and hidden via `display:none` even when disabled.
- **Parent style restoration** — `isolation: isolate` and `position: relative` are now properly restored to their original values when overlays are removed. Previously, these styles were left behind after disabling the extension.
- **Independent context menu** — Right-click grid toggle no longer changes the global `enabled` state. It works independently per image regardless of the Image Overlay toggle, and is temporary (cleared on page reload).

### Improvements

- **Smarter re-enable** — When toggling Image Overlay back on, images are re-scanned only on the OFF→ON transition, not on every settings change (e.g. color, line size).
- **Context-menu grids persist** — Grids added via right-click are preserved even when the global Image Overlay is toggled off. Only auto-injected grids are removed.
- **Cleaner DOM** — Disabling the extension now fully removes all injected DOM elements, React roots, ResizeObservers, and restores parent element styles — zero leftover artifacts.

---

## v1.0.5 — 2026-03-24

### New Features

- **Video Overlay** — Composition grid overlay on `<video>` elements
  - Independent toggle (default: off) — separate from image overlay
  - Keyboard shortcut `Alt+V` to toggle video overlay
  - Instant re-enable — grids appear immediately when toggling back on
- **Separate Image & Video Controls** — "Enable Grid" renamed to "Image Overlay", fully independent toggles
- **Updated Keyboard Shortcuts**:
  - `Alt+I` — Toggle image overlay (was `Alt+G`)
  - `Alt+V` — Toggle video overlay (new)
  - `Alt+L` — Toggle line style (restored)
  - `Alt+C` — Quick color toggle (unchanged)
  - Removed: `Alt+G` (grid), `Alt+D` (dots)

### Bug Fixes

- **TikTok compatibility** — Video overlay no longer breaks pages with `position: absolute` videos
  - Separated `createImageOverlay` / `createVideoOverlay` to avoid modifying parent layout on absolute-positioned elements
  - Removed `isolation: isolate` from video overlay to prevent stacking context issues

### Improvements

- **Constants extraction** — Message types (`MSG`) and DOM constants (`ATTR`, `PENDING`, `CSS_OVERLAY_ROOT`) moved to dedicated files (`constants/messages.ts`, `constants/dom.ts`)
- **Centralized event listeners** — `mousemove`/`scroll` listeners consolidated in `shared.ts` via `onInteraction` callback (reduced from 4 listeners to 2)
- **Shared module architecture** — `shared.ts` provides state management, overlay helpers, and event system for both image and video modules
- **Show Dots always visible** — Toggle is always shown regardless of overlay state; Dot Color/Size shown only when dots are enabled

---

## v1.0.4 — 2026-03-23

### New Features

- **Quick Color Toggle** — Instantly swap grid color between two presets with `Alt+C`
  - Customizable color pair — pick any two colors in the popup (default: white / black)
  - Toggles both line color and dot color simultaneously

### Bug Fixes

- **Grid injection on lazy-loaded sites** — Fixed images not getting grids on sites like 35awards.com that swap `src` from placeholder to real URL via JavaScript
- **Background-image photo support** — Fixed grid not appearing on lightbox images that use `src="spacer.gif"` + CSS `background-image` for the real photo
- **Spacer image context menu** — Right-click now correctly finds the real image even when a spacer overlay intercepts the click
- **Duplicate grid prevention** — Skip injection if the parent already has a grid overlay (e.g. lightbox with multiple `<img>` tags)
- **Object-fit aware overlay** — Grid now correctly matches the visible photo area when images use `object-fit: contain/cover/scale-down`
- **Stacking context isolation** — Grid overlays no longer escape above modal/lightbox backdrops using `isolation: isolate`

### Improvements

- **Better Color Swatch Visibility** — Increased border contrast on color pickers so dark colors are visible in dark mode
- Added `--swatch-border` CSS variable for consistent swatch styling across themes
- **MutationObserver watches `src` attribute** — Detects lazy-loaded images that swap their `src` dynamically
- **Deferred injection** — `tryInjectOrDefer` waits for image `load` event when `shouldInject` fails due to incomplete loading
- **Dimension guard** — `syncOverlayPosition` skips updates when image dimensions are zero
- **Merged `getComputedStyle` calls** — Single call per `shouldInject` check instead of two
- **ResizeObserver** — Grid overlay stays aligned when images resize (e.g. window resize in modals)

### Performance

- **Native visibility check** — Replaced JS ancestor traversal with `checkVisibility()` API
- **Debounced ResizeObserver** — Uses `requestAnimationFrame` to batch resize events
- **Eliminated double rendering** — Shortcut handlers no longer trigger redundant re-renders via `onSettingsChanged`
- **Optimized check order** — Cheap size check runs before expensive visibility/style checks in `shouldInject`
- **Smart ResizeObserver lifecycle** — Disconnected when grid is hidden, reconnected when shown
- **MutationObserver guards** — Skips already-injected and pending images on `src` attribute changes

---

## v1.0.3 — 2026-03-22

### New Features

- **Dark / Light Theme** — Switch between dark and light interface for popup & options page
  - New segmented control in the popup to toggle theme
  - Theme preference saved to Chrome Storage and persists across sessions

### Improvements

- Refactored CSS variables to support both themes — extracted hardcoded `rgba()` values into reusable custom properties
- Fixed toggle switch text readability on active state in light theme

---

## v1.0.2 — 2026-03-22

### New Features

- **Site Mode** — Control where the grid appears with three modes:
  - **All Sites** — Grid works on every website (default)
  - **Block List** — Grid works everywhere except listed sites
  - **Allow List** — Grid only works on listed sites
- **Separate Block & Allow Lists** — Each mode maintains its own independent site list
- **Options Page** — Dedicated full-page settings with tabbed navigation (Settings + Allowed Sites)
- **Allowed Sites Button** — Quick access from popup to the options page site management tab
- **Additional Keyboard Shortcuts**:
  - `Alt+D` — Toggle intersection dots
  - `Alt+L` — Switch between solid and dashed lines
- **Dynamic Context Menu** — Right-click menu automatically hides on blocked/disabled sites

### Improvements

- **Grid Components Refactor** — Extracted grid overlays into dedicated component files (`StandardGrid`, `FibonacciSpiral`, `GoldenTriangle`, `IntersectionDot`)
- **Shared Settings Hook** — New `useSettings` hook with debounced saves to avoid Chrome storage rate limits
- **Smart Tab Reuse** — "Allowed Sites" button reuses existing options tab instead of opening duplicates
- **Cleaner Build Output** — Banner folder and `.DS_Store` excluded from `dist/`
- **Minimal Permissions** — Removed `activeTab` and `scripting` permissions; only requires `storage`, `contextMenus`, and `tabs`

### Cleanup

- Removed `alert()` on blocked sites — replaced with hidden context menu
- Removed dead CSS classes (`.cg-grid-wrapper`, `.site-rules-row`, `.reset-link`)
- Removed unused code from previous iterations

### Docs & Landing Page

- Updated README with new features, project structure, settings table, and keyboard shortcuts
- Landing page: updated feature cards (Site Control, Keyboard Shortcuts), added Buy Me a Coffee and Privacy links to footer
- Added Edge shortcuts URL alongside Chrome in documentation

---

## v1.0.1 — 2026-03-20

### New Features

- **Fibonacci Spiral** — New grid overlay with configurable orientation (4 directions)
- **Golden Triangle** — Diagonal composition guide overlay
- **Context Menu** — Right-click any image to toggle grid
- **Keyboard Shortcut** — `Alt+G` to toggle grid
- **Line Style** — Switch between solid and dashed lines (`Alt+L`)
- **Skip Small Images** — Configurable minimum image size threshold

### Improvements

- Bilingual support (English & Vietnamese)
- Custom line width and dot size controls
- IntersectionObserver for efficient lazy injection

---

## v1.0.0 — Initial Release

- Rule of Thirds grid overlay
- Golden Ratio grid overlay
- Intersection dots with custom colors
- Works on all websites
- Chrome & Edge support (Manifest V3)
