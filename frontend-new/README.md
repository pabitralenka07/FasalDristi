<div align="center">

# FasalDrishti: Bilingual Potato Hold-or-Sell Advisory PWA

<!-- TODO: Add GitHub repository badge once git remote origin is configured -->
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-15%20passed%20(5%20files)-6E9F18?style=flat&logo=vitest&logoColor=white)

**An offline-ready React and TypeScript Progressive Web App that advises smallholder potato farmers in Odisha on whether to hold their crop, sell immediately, or treat market signals as uncertain.**

<!-- TODO: Add Live Demo URL and Deployment guide link once hosted -->
[API Docs](docs/api-contract.md) • [Architecture](#-system-architecture) • [Quick Start](#-quick-start-local-development) • [Testing](#-testing--quality-assurance)

</div>

---

## 📋 Table of Contents

- [🚀 Overview](#-overview)
- [✨ Key Features](#-key-features)
- [🏗️ System Architecture](#-system-architecture)
- [💻 Technology Stack](#-technology-stack)
- [📂 Project Directory Structure](#-project-directory-structure)
- [⚡ Quick Start (Local Development)](#-quick-start-local-development)
- [📡 API Endpoints Overview](#-api-endpoints-overview)
- [🤖 Special Capabilities](#-special-capabilities)
- [🧪 Testing & Quality Assurance](#-testing--quality-assurance)
- [☁️ Deployment](#-deployment)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [👤 Author](#-author)
- [🙏 Acknowledgments](#-acknowledgments)

---

## 🚀 Overview

FasalDrishti helps potato farmers in Odisha's pilot mandis (**Hindol** in Dhenkanal and **Udala** in Mayurbhanj) compare today's sale payout against expected net returns over 7-day and 14-day forecast horizons after accounting for storage spoilage, cold-storage rent, and transport costs.

- **Make Cautious Hold-or-Sell Decisions:** Weighs worst-case (`p10`) and median (`p50`) forecast returns against immediate sale revenue so farmers do not gamble on thin margins.
- **Work Reliably Offline:** Bundles an installable service worker with `localStorage` fallback caching (`fd:v1:*` and `fasal_drishti_last_advice_v1`) for low-connectivity rural areas.
- **Serve English & Odia Users Equally:** Switches seamlessly between English (`en`) and Odia (`or`), converts live inputs between quintals (`qtl`) and kilograms (`kg`), and bundles local Latin and Odia fonts.
- **Inspect Forecast Track Records:** Surfaces transparent 7-day and 14-day Mean Absolute Error (MAE) comparisons against persistence and seasonal-naive baselines alongside historical time-travel replay.

---

## ✨ Key Features

### 1. Hold-or-Sell Advisory Ledger
- **Three-State Decision Slip:** Renders a `ResultSlip` with clear **HOLD**, **SELL NOW / SELL**, or **NO CLEAR EDGE / NOT SURE** verdicts, animated price reveal (respecting `prefers-reduced-motion`), and stale-slip detection when form inputs diverge from the active calculation.
- **Demo Scenario Presets:** Provides one-tap scenario chips (`sell`, `hold`, `not_sure`) and `?demo=loading|error|nodata|offline` URL states for testing edge cases without a backend.
- **Unit-Aware Cost Modeling:** Converts quantities, storage rent, and transport costs between quintals (`1 qtl = 100 kg`) and kilograms via `src/lib/units.ts` with Indian locale number formatting (`en-IN` / `or-IN`).

### 2. Bilingual & Accessible Mobile-First UI
- **English & Odia Localization:** Powered by `i18next` and `react-i18next` with persistent language preference (`fasaldrishti_lang` in `localStorage`) and bundled `Anek Latin` and `Anek Odia` WOFF2 font weights.
- **Responsive Multi-Layout Shell:** Adapts between a desktop persistent sidebar (`LeftMenuBar`), tablet header tabs, and mobile bottom navigation (`BottomTabBar`) with 48px+ touch targets and skip-to-main navigation.
- **Shareable Advisory Slip:** Generates localized WhatsApp (`https://wa.me/?text=...`) and clipboard messages, plus a consent-gated (`consent === true`) SMS/WhatsApp dispatch preview validating Indian `91[6-9]\d{9}` phone numbers.

### 3. Price History, Forecast Bands & Time Travel
- **Interactive Forecast Chart:** Lazy-loads a `Recharts` `ComposedChart` (`PriceChart`) displaying 30-day, 90-day, or 365-day price history, 14-day `p10`–`p90` uncertainty shading, `p50` median projection, and an accessible full-data HTML table.
- **High-Arrival Shading:** Highlights historical periods where mandi arrival tonnage exceeds the 80th percentile (`0.8` quantile) using `ReferenceArea` bands.
- **Historical Time-Travel Replay:** Lets users evaluate advice as of any past date (`2025-04-01` to `2026-03-14`) and reveal the actual post-date 7-day and 14-day mandi prices via `getActual()`.

### 4. Model Transparency & Offline PWA
- **Backtest Reliability Panel:** Lazy-loads `ReliabilityPanel` to compare model MAE against persistence and seasonal-naive baselines, compute percentage skill, evaluate 80% interval coverage (`0.7`–`0.9`), and display caution banners whenever `model_mae >= persistence_mae`.
- **Offline Caching & Service Worker:** Uses `vite-plugin-pwa` (`registerType: 'prompt'`) with Workbox `StaleWhileRevalidate` caching for `/api/` GET requests and `CacheFirst` for Google Fonts, plus `UpdateToast` for non-disruptive app updates and `InstallPrompt` for Android/desktop and iOS Safari.

---

## 🏗️ System Architecture

```text
+-------------------------------------------------------------------------+
|                       FasalDrishti Client (React PWA)                   |
|                                                                         |
|  +------------------+   +-------------------+   +--------------------+  |
|  |   AdviceForm &   |   |  PriceChart &     |   | Offline Cache      |  |
|  |   ResultSlip     |   |  ReliabilityPanel |   | (localStorage      |  |
|  |   (en / or,      |   |  (Lazy-loaded     |   |  fd:v1:* &         |  |
|  |    qtl / kg)     |   |   Recharts)       |   |  Workbox SW)       |  |
|  +--------+---------+   +---------+---------+   +---------+----------+  |
|           |                       |                       ^             |
|           v                       v                       |             |
|  +--------------------------------------------------------+----------+  |
|  |     API & Hooks Layer (8000ms request timeout)                   |  |
|  |     src/lib/advisorApi.ts  |  src/api/client.ts & src/hooks/*     |  |
|  +-------------------+------------------------------+----------------+  |
+----------------------|------------------------------|-------------------+
                       |                              |
         VITE_USE_MOCK=true (default)   VITE_USE_MOCK=false (HTTP/JSON)
                       |                              |
                       v                              v
         +-------------+------------+   +-------------+----------------+
         | Deterministic Mock Data  |   | External FastAPI Backend     |
         | src/api/mock.ts &        |   | VITE_API_BASE_URL            |
         | src/lib/advisorApi.ts    |   | (e.g. http://localhost:8000) |
         +--------------------------+   +------------------------------+
```

---

## 💻 Technology Stack

| Layer | Technologies | Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React `^18.3.1`, TypeScript `^5.7.3` | Component UI, strict type checking, state hooks |
| **Styling & Icons** | Tailwind CSS `^3.4.17`, Lucide React `^0.475.0` | 8px-baseline responsive styling and accessible iconography |
| **Data Visualization** | Recharts `^2.15.3` | Composed modal history, `p10`–`p90` bands, and arrival highlights |
| **Localization** | i18next `^24.2.3`, react-i18next `^15.4.0` | English (`en`) and Odia (`or`) translations with browser/storage detection |
| **Build & PWA** | Vite `^6.2.0`, vite-plugin-pwa `^0.21.1` | Fast bundling, code splitting, Web App Manifest, Workbox service worker |
| **Testing** | Vitest `^3.0.8`, Testing Library `^16.2.0`, jsdom `^26.0.0` | Unit and integration tests for UI components, formatting, and sharing |
| **Backend (External)** | FastAPI (via `VITE_API_BASE_URL`) | Optional live API serving `/api/mandis`, `/api/forecast`, `/api/advice`, `/api/reliability` |

---

## 📂 Project Directory Structure

```text
fasala/
├── docs/
│   └── api-contract.md          # REST API specification for the external FastAPI backend
├── public/
│   └── icons/                   # PWA app icons (SVG, 192px, 512px, maskable)
├── src/
│   ├── api/                     # HTTP client (8s timeout), TypeScript API types, and deterministic mocks
│   ├── assets/fonts/            # Local Anek Latin and Anek Odia WOFF2 font files
│   ├── components/              # UI panels (AdviceForm, ResultSlip, PriceChart, ReliabilityPanel, PWA prompts)
│   ├── hooks/                   # Custom hooks (useForecast, useReliability, useOnlineStatus, useInstallPrompt)
│   ├── i18n/                    # i18next setup and English/Odia JSON translation dictionaries
│   ├── lib/                     # Unit math, currency/date formatting, cache helpers, mock advisor, share helpers
│   ├── pages/                   # Main Home page and integration test suite
│   ├── styles/                  # Tailwind entry CSS, font-face rules, and ledger slip stylesheets
│   ├── test/                    # Vitest setup file
│   ├── types/                   # Advisory domain types (MandiId, StorageType, AdviseRequest/Response)
│   ├── App.tsx                  # Root application component
│   └── main.tsx                 # React entry point and i18n/CSS bootstrap
├── .env.example                 # Environment variable template (VITE_API_BASE_URL, VITE_USE_MOCK)
├── index.html                   # SPA HTML shell with PWA theme-color and Google Fonts preconnect
├── LICENSE                      # MIT License
├── package.json                 # Dependencies and npm scripts
├── postcss.config.js            # PostCSS Tailwind CSS plugin config
├── tailwind.config.ts           # Custom 8px spacing scale, verdict palette, and Odia/Latin font stacks
├── tsconfig.json                # Strict TypeScript compiler configuration
└── vite.config.ts               # Vite, Vitest, and VitePWA Workbox configuration
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites

- **Node.js** `20+` (verified on `v20.18.0`)
- **npm** `10+` (verified on `10.8.2`)

### 1. Install Dependencies & Configure Environment

```bash
# Clone the repository and enter the project directory
# TODO: Replace with your repository clone URL once hosted
cd fasala

# Install dependencies
npm install

# Copy the environment template (defaults to mock mode)
cp .env.example .env
```

### 2. Run the Frontend Development Server

```bash
# Start Vite dev server with hot module replacement
npm run dev
```

- **Local App URL:** `http://localhost:5173/`
- **Mock Demo States (optional query flags):** `http://localhost:5173/?demo=loading`, `http://localhost:5173/?demo=error`, `http://localhost:5173/?demo=nodata`, or `http://localhost:5173/?demo=offline`

### 3. Connect an External FastAPI Backend (Optional)

```bash
# Update .env to point at your running FastAPI service
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK=false

# Restart the dev server
npm run dev
```

### 🔑 Environment Variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base origin for the external FastAPI backend consumed by `src/api/client.ts` | `http://localhost:8000` |
| `VITE_USE_MOCK` | Uses deterministic local mock data when `true` (default); set `false` for live HTTP calls | `true` |

---

## 📡 API Endpoints Overview

When `VITE_USE_MOCK=false`, `src/api/client.ts` sends `application/json` requests with an **8-second timeout** (`8000ms`) to the backend endpoints defined in [`docs/api-contract.md`](docs/api-contract.md):

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/mandis` | Returns supported Odisha mandis (`id`, `name_en`, `name_or`, `district`) |
| `GET` | `/api/forecast?mandi={id}&crop={crop}` | Returns modal price history, 14-day `p10`/`p50`/`p90` forecasts, arrivals, and storage defaults |
| `POST` | `/api/advice` | Computes `HOLD`, `SELL_NOW`, or `NO_CLEAR_EDGE` verdict, best sell day, and expected gain range |
| `GET` | `/api/reliability?mandi={id}&crop={crop}` | Returns 7-day and 14-day rolling-origin backtest MAE vs. persistence and seasonal-naive baselines |

---

## 🤖 Special Capabilities

### Cautious Hold-or-Sell Decision Logic

In `src/api/mock.ts` and `src/lib/advisorApi.ts`, the advisory engine evaluates net return per quintal across future horizons (`k = 1..14` days in `src/api/mock.ts`, and `7`/`14`-day horizons in `src/lib/advisorApi.ts`) after deducting spoilage, storage cost, price gap, and transport:

1. **Net Hold Gain Formula (`src/api/mock.ts`):**
   `gain = (quantile_price - price_gap) * (1 - spoilage * k) - offer - storage_cost * k - transport_cost`
2. **Decision Thresholds (`src/api/mock.ts`):**
   - **No storage (`storage_id === 'none'`):** Returns `SELL_NOW` if `maxP50 <= 0`, otherwise `NO_CLEAR_EDGE` with `sell_in_parts_or_check_nearby_mandi`.
   - **HOLD:** Triggered only when the conservative 10th-percentile gain exceeds `HOLD_THRESHOLD_PER_QUINTAL` (`55` INR/quintal).
   - **SELL NOW:** Triggered when median expected net gain `maxP50 <= 0`.
   - **NO CLEAR EDGE:** Returned when `p50` is positive but `p10` falls short of the `55` INR/quintal threshold.
3. **Staleness & Storage Guardrails (`src/lib/advisorApi.ts`):**
   - Marks advice as `NOT_SURE` if the latest mandi price record is older than `MAX_STALENESS_DAYS = 5`.
   - Applies horizon spoilage rates of `0%` (`none`), `5%`/`12%` (`home` at 7/14 days), and `1%`/`2%` (`cold` at 7/14 days).

---

## 🧪 Testing & Quality Assurance

Run TypeScript type checking, the Vitest unit/integration suite, and the production PWA build:

```bash
# Typecheck with strict TypeScript flags (noEmit)
npm run typecheck

# Run Vitest suite in jsdom
npm test

# Build production bundle + Workbox service worker into dist/
npm run build

# Preview the production build locally (required to test Service Worker offline mode)
npm run preview
```

Latest verified run results:
- `npm run typecheck`: passed with 0 errors.
- `npm test`: **15 passed (15)** across **5 test files** (`share.test.ts`, `format.test.ts`, `VerdictCard.test.tsx`, `ReliabilityPanel.test.tsx`, `Home.test.tsx`).
- `npm run build`: succeeded in 1.73s, generating `dist/sw.js` and `dist/manifest.webmanifest` (17 precached entries).

---

## ☁️ Deployment

`npm run build` outputs a static SPA and PWA bundle (`index.html`, hashed JS/CSS/font assets, `manifest.webmanifest`, and `sw.js`) into `dist/` that can be served by any static host (Vercel, Netlify, Cloudflare Pages, or Nginx) with HTTPS enabled for Service Worker registration.

<!-- TODO: Add hosting platform configuration (e.g., vercel.json / netlify.toml) and deployment guide link -->

1. Set `VITE_API_BASE_URL` and `VITE_USE_MOCK` in your hosting environment before running `npm run build`.
2. Serve `dist/` with SPA fallback routing to `index.html`.
3. Verify offline caching and the `UpdateToast` service-worker refresh prompt using `npm run build && npm run preview`.

---

## 🤝 Contributing

Contributions are welcome! Please follow this workflow:

1. Fork the repository.
2. Create a feature branch (`git checkout -b feat/your-feature`).
3. Make your changes and run `npm run typecheck`, `npm test`, and `npm run build`.
4. Commit your changes with a clear, descriptive message (`git commit -m "feat: add your feature"`).
5. Push your branch and open a Pull Request.

---

## 📄 License

FasalDrishti is open-source software licensed under the [MIT License](LICENSE).

---

<div align="center">

### 👤 Author

**Pabitra Lenka**

[![GitHub](https://img.shields.io/badge/GitHub-pabitralenka07-181717?style=flat&logo=github)](https://github.com/pabitralenka07)
<!-- TODO: add LinkedIn / portfolio / email -->

⭐ If you find this project useful, please give it a star!

</div>

---

## 🙏 Acknowledgments

- [React](https://react.dev/) & [Vite](https://vite.dev/) for the frontend runtime and build toolchain
- [Vite Plugin PWA](https://vite-pwa-org.netlify.app/) & Workbox for offline service worker generation
- [Tailwind CSS](https://tailwindcss.com/) & [Lucide Icons](https://lucide.dev/) for mobile-first styling and iconography
- [Recharts](https://recharts.org/) for quantile forecast band and price history visualization
- [i18next](https://www.i18next.com/) & [react-i18next](https://react.i18next.com/) for English and Odia localization
- [Anek Latin & Anek Odia](https://fonts.google.com/) typefaces for readable bilingual typography
