<p align="center">
  <img src="public/icons/icon128.png" alt="Composition Grid Logo" width="96" height="96" />
</p>

<h1 align="center">Composition Grid</h1>

<p align="center">
  <strong>Rule of Thirds, Golden Ratio, Fibonacci Spiral, Golden Triangle, Fifths, Center, Diagonal & Aspect Ratio guides for any image & video on the web</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/manifest-v3-blue" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/version-1.1.8-green" alt="Version" />
  <img src="https://img.shields.io/badge/license-MIT-yellow" alt="License" />
  <img src="https://img.shields.io/badge/lang-14%20languages-blueviolet" alt="Languages" />
  <img src="https://img.shields.io/badge/users-3425%2B-brightgreen" alt="Users" />
  <a href="https://app.netlify.com/projects/verdant-dolphin-649972/deploys"><img src="https://api.netlify.com/api/v1/badges/8b28cbe6-2074-485d-ab8a-dc2d6e9a527a/deploy-status" alt="Netlify Status" /></a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/composition-grid-rule-of/jogbipaobeabiebmceafacioemlincdl"><img src="https://img.shields.io/badge/Chrome-Install-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Web Store" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/keaefbocibpijkfgjlbcdlgahplmekof"><img src="https://img.shields.io/badge/Edge-Install-0078D7?logo=microsoftedge&logoColor=white" alt="Edge Add-ons" /></a>
  <a href="https://addons.mozilla.org/en-US/firefox/addon/composition-grid-rule-of-third/"><img src="https://img.shields.io/badge/Firefox-Install-FF7139?logo=firefox&logoColor=white" alt="Firefox Add-ons" /></a>
</p>

---

A lightweight, privacy-friendly Chrome, Edge & Firefox extension that overlays **Rule of Thirds**, **Golden Ratio**, **Fibonacci Spiral**, **Golden Triangle**, **Fifths**, **Center Crosshair**, **Diagonal**, and **Aspect Ratio** composition guides directly onto images and videos on any website. Built for photographers, cinematographers, designers, and visual artists who want to study compositional balance right in the browser.

## Features

- **Eight Composition Guides** — Combine one or more guides simultaneously:
  - **Rule of Thirds** (`3x3` power lines & intersections)
  - **Golden Ratio** (`1 : 0.618 : 1` Phi grid)
  - **Fibonacci Spiral** (true Golden Arc spiral with 4 corner orientations)
  - **Golden Triangle** (main diagonal with 90-degree perpendicular altitudes and `/` or `\` direction flip)
  - **Fifths** (`5x5` cinematography grid)
  - **Center Crosshair** (center axes with subtle quarter guidelines)
  - **Diagonal** (`Corner` center `X` diagonals or true `45°` corner bisectors)
  - **Aspect Ratio Frames** (`16:9`, `4:3`, `1:1`, `3:2`, `21:9`, `9:16`, `4:5` crop masks)
- **Display Modes** — Show overlays **Always**, on **Hover**, or on **Alt + Hover** (pierces transparent protective wrappers on photo galleries)
- **Auto-Contrast** — Optional dual-stroke contrasting halo keeps lines and dots legible across bright highlights and dark shadows
- **Video Overlay** — Independent composition grid toggle for `<video>` players (`Alt+V`)
- **Current Site Quick Toggle** — Allow or block the active website in one click from the top of the popup, backed by boundary-safe domain rules (`All Sites` / `Block List` / `Allow List`)
- **Custom Styling & Quick Color** — Customize line/dot colors, thickness (`0.5–5px`), solid/dashed stroke (`Alt+L`), dot size, opacity (`10%–100%`), and two `Alt+C` quick-swap color presets
- **Context Menu** — Right-click any image to toggle its grid overlay independently
- **Safe Reset Confirmation** — Inline `Confirm` / `Cancel` (`Esc`) prompt prevents accidental resets
- **Dark / Light Theme** — Clean dark and light interface themes synced across sessions
- **12-Step Interactive Guide** — Built-in guided walkthrough highlighting every control
- **14 Languages with In-App Selector** — Automatically follows the browser language (`Auto`) or switches directly between English, Tiếng Việt, Español, Português (BR), Français, Deutsch, Русский, 日本語, 한국어, 简体中文, 繁體中文, हिन्दी, Bahasa Indonesia, and العربية
- **Single-SVG Engine & Smart Lazy/SPA Detection** — Renders all active guides into a single `<svg>` per media element and automatically detects lazy-loaded, `LQIP -> HD`, `<picture>`, CSS `fade-in`, and SPA-navigated images
- **Minimal Permissions (Manifest V3)** — Requires only `storage` and `contextMenus` (zero `tabs` permission)

## How It Works

1. Install the extension on Chrome, Edge, or Firefox.
2. Open any webpage with photos or videos — grids render automatically as soon as images finish loading.
3. Control overlays using your preferred workflow:
   - **Popup** — Click the toolbar icon to toggle the current site, switch display modes (`Always` / `Hover` / `Alt + Hover`), combine grid types, or tweak colors and language.
   - **Keyboard Shortcuts** — `Alt+I` (image overlay), `Alt+V` (video overlay), `Alt+L` (solid/dashed), `Alt+C` (quick color swap).
   - **Context Menu** — Right-click any individual image to toggle its grid on or off.
4. Replay the **12-step Interactive Guide** anytime from the **Guide** button in the popup.

## Tech Stack

| Technology | Purpose |
|---|---|
| **Vite 7** | Multi-target bundling (Popup/Options, Content Script, Service Worker) |
| **React 19** | Popup & Options UI |
| **TypeScript 5** | Strict type-safe codebase |
| **Vitest 4** | Unit & DOM lifecycle regression testing |
| **Manifest V3** | Chrome, Edge & Firefox extension standard |

## Project Structure

```
composition-grid/
├── public/
│   ├── _locales/                   # Translations for 14 languages (messages.json per locale)
│   ├── icons/                      # Extension icons (16, 48, 128px PNG & SVG)
│   └── manifest.json               # Extension manifest (Chrome/Edge; Firefox generated at build)
├── src/
│   ├── background/
│   │   └── index.ts                # Service worker (localized context menu & keyboard commands)
│   ├── components/
│   │   ├── Tour/                   # 12-step interactive tooltip guide
│   │   ├── icons/                  # Vector SVG UI icons
│   │   └── settings-panel/         # Shared SettingsPanel sections (Popup & Options)
│   ├── constants/
│   │   ├── dom.ts                  # DOM data-attribute & class constants
│   │   └── messages.ts             # Runtime message protocol types
│   ├── content/
│   │   ├── grids/                  # Modular single-SVG renderer for all 8 grid guides
│   │   ├── hover-controller.ts     # Delegated Hover & Alt+Hover controller
│   │   ├── index.ts                # Image detection, capture-load & fade-in lifecycle
│   │   ├── video.ts                # Video overlay detection & injection
│   │   ├── shared.ts               # Object-fit bounds, parent style ref-counting & SPA bus
│   │   └── content.css             # Overlay positioning & hover visibility rules
│   ├── hooks/
│   │   ├── useLocale.ts            # Dynamic on-demand locale loader hook
│   │   └── useSettings.ts          # Debounced storage hook with unmount flush
│   ├── i18n/
│   │   └── index.ts                # Translation resolver backed by public/_locales
│   ├── options/
│   │   ├── Options.tsx             # Full-page settings & Allowed/Blocked sites manager
│   │   ├── main.tsx                # Options entry point
│   │   └── options.css             # Options page styles
│   ├── popup/
│   │   ├── App.tsx                 # Toolbar popup root
│   │   ├── SiteQuickToggle.tsx     # 1-click current website toggle & file:// access hint
│   │   ├── main.tsx                # Popup entry point
│   │   └── popup.css               # Theme tokens & UI styles
│   ├── utils/
│   │   ├── site-rules/             # Boundary-safe hostname normalization & matching
│   │   ├── extension-tabs.ts       # Tab helpers without "tabs" permission
│   │   └── storage.ts              # Chrome storage sync wrapper
│   └── types.ts                    # Settings schema, grid constants & locale definitions
├── landing-src/                    # Multilingual landing page templates & i18n JSON
├── landing/                        # Generated static SEO landing pages
├── scripts/
│   ├── build-firefox.js            # Firefox Manifest V3 generator (dist -> dist-firefox)
│   └── build-landing.js            # Static multilingual landing generator
├── popup.html                      # Popup HTML shell
├── options.html                    # Options HTML shell
├── eslint.config.mjs               # ESLint 9 flat configuration
├── vite.config.ts                  # Vite multi-target build configuration
├── vitest.config.ts                # Vitest jsdom test configuration
├── tsconfig.json
└── package.json
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) >= 18
- [npm](https://www.npmjs.com/) >= 9

### Install Dependencies

```bash
npm install
```

### Build for Production

```bash
# Chrome & Edge (outputs to dist/)
npm run build

# Firefox (outputs to dist-firefox/)
npm run build:firefox
```

### Load in Chrome

1. Open `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select the `dist/` folder

### Load in Microsoft Edge

1. Open `edge://extensions/`
2. Enable **Developer mode** (left sidebar)
3. Click **Load unpacked** and select the `dist/` folder

### Load in Firefox

1. Run `npm run build:firefox`
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on** and select `dist-firefox/manifest.json`

### Development & Verification

```bash
# Run unit & regression tests
npm test
npm run test:watch

# Lint, typecheck & format verification
npm run lint:check
npm run typecheck
npm run format:check

# Create store distribution zip packages
npm run zip            # Chrome/Edge zip
npm run zip:firefox    # Firefox zip
```

## Settings

| Setting | Description | Default |
|---|---|---|
| Current Site | Quickly allow or block grids on the active website | Allowed |
| Image Overlay | Toggle image grid on/off (`Alt+I`) | On |
| Video Overlay | Toggle video grid on/off (`Alt+V`) | Off |
| Display Mode | `Always`, `Hover`, or `Alt + Hover` | Always |
| Show Dots | Toggle power-point intersection dots | On |
| Auto-Contrast | Dual-stroke contrasting halo for bright & dark areas | Off |
| Grid Type | Rule of Thirds, Golden Ratio, Fibonacci Spiral, Golden Triangle, Fifths, Center, Diagonal, Aspect Ratio (multi-select) | Rule of Thirds, Diagonal |
| Spiral Direction | Fibonacci spiral corner orientation (4 directions) | Top-Left |
| Triangle Direction | Golden Triangle main diagonal (`/` or `\`) | `/` (Bottom-Left to Top-Right) |
| Diagonal Style | `Corner` (center `X`) or `45°` corner bisectors | Corner |
| Frame Ratio | Aspect ratio preset (`16:9`, `4:3`, `1:1`, `3:2`, `21:9`, `9:16`, `4:5`) | `16:9` |
| Line Color | Color of grid lines | `#ffffff` |
| Dot Color | Color of intersection dots | `#ffffff` |
| Dot Size | Diameter of intersection dots (`2–20px`) | `8px` |
| Line Width | Thickness of grid lines (`0.5–5px`) | `1px` |
| Line Style | `Solid` or `Dashed` (`Alt+L`) | Solid |
| Opacity | Overlay transparency (`10%–100%`) | `75%` |
| Quick Color | Two preset colors for instant `Alt+C` swap | `#ffffff` / `#000000` |
| Skip Small Images | Minimum image dimension threshold (`50–500px`) | `200px` |
| Site Mode | `All Sites` / `Block List` / `Allow List` | All Sites |
| Theme | `Dark` or `Light` UI theme | Dark |
| Language | `Auto` (browser language) or manual selection across 14 languages | Auto |

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Alt+I` | Toggle image overlay on/off |
| `Alt+V` | Toggle video overlay on/off |
| `Alt+L` | Switch between solid and dashed lines |
| `Alt+C` | Quick color toggle (swap both line and dot colors between two presets) |

Customize shortcuts anytime at `chrome://extensions/shortcuts`, `edge://extensions/shortcuts`, or Firefox `about:addons` -> Manage Extension Shortcuts.

## Contributing

Contributions are welcome!

1. Fork this repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

## Author

**Quy Nguyen**

- Website: [ngocquy.dev](https://ngocquy.dev/?ref=github-composition-grid)
- Email: [contact@ngocquy.dev](mailto:contact@ngocquy.dev)

<a href="https://buymeacoffee.com/ngocquy.dev/?ref=github-composition-grid" target="_blank">
  <img src="https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png" alt="Buy Me A Coffee" style="height: auto !important;width: auto !important;" >
</a>

---
