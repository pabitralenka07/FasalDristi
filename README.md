<div align="center">

# FasalDrishti: Bilingual Hold-or-Sell Mandi Advisor for Odisha Farmers

[![GitHub Repo](https://img.shields.io/badge/GitHub-FasalDristi-181717?style=flat&logo=github&logoColor=white)](https://github.com/pabitralenka07/FasalDristi)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?logo=opensourceinitiative&logoColor=white)](LICENSE)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7.3-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2.0-646CFF?style=flat&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.17-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Vitest-40_passing-1E5631?style=flat&logo=vitest&logoColor=white)](package.json)

**An offline-ready, bilingual (English & Odia) Progressive Web App built with React, TypeScript, Vite, Tailwind CSS, Recharts, and Motion to help Odisha potato farmers decide when to hold or sell, track mandi prices and weather, browse 17 farmer schemes, and plan rural agri-businesses.**

<!-- TODO: replace with live hosted demo URL once deployed -->
[API Docs](docs/api-contract.md) • [Architecture](#-system-architecture) • [Quick Start](#-quick-start-local-development) • [Deployment](#-deployment)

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
- [🔒 Security & Compliance](#-security--compliance)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [👤 Author](#-author)
- [🙏 Acknowledgments](#-acknowledgments)

---

## 🚀 Overview

FasalDrishti empowers Odisha farmers—starting with potato growers in pilot mandis like Hindol and Udala—to make profitable post-harvest decisions without relying on continuous internet access.

- **Hold-or-Sell Decision Support**: Compares today's buyer rate against 7-day and 14-day forecast prices net of storage rent, transport cost, and spoilage loss in a tactile "parchi" result slip.
- **Bilingual Offline-First Experience**: Switches cleanly between English (`en`) and Odia (`or`) with bundled local WOFF2 fonts (`Anek Latin` and `Anek Odia`) and Workbox PWA caching.
- **All-in-One Farmer Hub**: Combines interactive Recharts price trends, live/offline location weather, 17 Central & Odisha government schemes, and an interactive agri-business planner with a profit & payback estimator.
- **Role-Protected `/admin` CMS**: Allows authorized administrators to update site photos, localized labels, and latest mandi price overrides stored locally without touching code.

---

## ✨ Key Features

### 1. Opening Welcome Flow & Animated UI
- **Interactive Circular Emblem**: Uses React Bits `<CircularText />` powered by `motion/react` with hover acceleration, draggable inertia fling, and 3D pointer tilt around the farm image in [IntroFlowPage.tsx](src/pages/IntroFlowPage.tsx).
- **Light Sliding Photo Showcase**: Auto-advances through 3 crop and mandi photography slides every `3500ms` (paused on hover, respecting `prefers-reduced-motion`).
- **Curved Bilingual Footer Marquee**: Renders React Bits `<CurvedLoop />` SVG arc marquee text switching automatically between `"JAY JAWAN JAY KISAN"` (`en`) and `"ଜୟ ଜବାନ ଜୟ କିଷାନ"` (`or`), plus social sharing links.

### 2. Hold-or-Sell Mandi Advisor & Time-Travel Backtest
- **Quick Presets & Unit Switching**: Supports 1-tap presets (`SELL`, `HOLD`, `NOT_SURE`), Hindol/Udala mandi selection, quintal (`qtl`) and kilogram (`kg`) unit conversions, and `none` / `home` / `cold` storage modes in [AdviceForm.tsx](src/components/AdviceForm.tsx).
- **Animated Parchi Slip & WhatsApp Preview**: Displays net comparison totals (`sell_now_total` vs. `hold_total_low`), tabular numbers, copy/Web Share support, and a ready-to-send bilingual advisory message in [ResultSlip.tsx](src/components/ResultSlip.tsx) and [MessagePreview.tsx](src/components/MessagePreview.tsx).
- **Past-Date Time Travel**: Lets farmers test historical dates (`TimeTravelSection.tsx`) and reveal actual mandi outcomes 7 and 14 days later.

### 3. Price Trends & Location Weather
- **Quantile Price & Arrival Chart**: Built with Recharts (`ComposedChart`) in [PriceChart.tsx](src/components/PriceChart.tsx) to show historical modal rates, `p10`–`p90` confidence bands, arrival-spike markers, and `30` / `90` / `365` day ranges.
- **Previous, Present & Future Weather**: Accepts any village, town, or mandi in [WeatherPanel.tsx](src/components/WeatherPanel.tsx), fetching 5 past days, current conditions, and 5 future days from Open-Meteo (`30`-minute `localStorage` TTL) with deterministic offline fallbacks and localized English/Odia weekday names.

### 4. Government Schemes & Agri-Business Planner
- **17 Central & Odisha Farmer Schemes**: Searchable, topic-grouped directory in [SchemesPanel.tsx](src/components/SchemesPanel.tsx) and [schemes.ts](src/data/schemes.ts) with expandable plain-language summaries and Odisha examples.
- **Start Your Own Agri-Business**: 6 rural Odisha agri-business models in [BusinessPanel.tsx](src/components/BusinessPanel.tsx) and [businesses.ts](src/data/businesses.ts) featuring a 3-step Quick Finder (land, budget, type), local application guidance linked to Schemes, and a live Profit & Payback Estimator.

### 5. Farmer Accounts & Admin-Only `/admin` Route
- **Local Farmer Auth**: Validates Indian mobile numbers (`^[6-9]\d{9}$`), hashes passwords with salted SHA-256 via Web Crypto (`crypto.subtle`) in [auth.ts](src/lib/auth.ts), and stores sessions locally for offline use.
- **Restricted `/admin` CMS**: `/admin` presents an Admin-only login view when unauthenticated (`adminOnly` mode in [AuthPage.tsx](src/pages/AuthPage.tsx)) and unlocks [AdminPage.tsx](src/pages/AdminPage.tsx) only for `role === 'admin'`, hiding the menu shortcut from guests and farmer accounts.

---

## 🏗️ System Architecture

```text
+-------------------------------------------------------------------------+
|                  Browser / Installable PWA (React 18 + Vite)            |
|                                                                         |
|  [IntroFlowPage] ──(Enter)──> [Home Workspace] <──(/admin URL)──> [Admin]|
|    CircularText               │  AdviceForm / ResultSlip / PriceChart   |
|    Photo Slider               │  WeatherPanel / SchemesPanel / Business |
|    CurvedLoop                 └──────────────┬──────────────────────────┘
|                                              │                          |
|         ┌────────────────────┬───────────────┼───────────────┐          |
|         ▼                    ▼               ▼               ▼          |
|  [advisorApi / client]  [Open-Meteo]   [localStorage]  [Workbox SW]     |
|   VITE_USE_MOCK=true     Geocoding +    Auth, Admin     Precache +      |
|   or REST (/api/*, 8s)   Forecast API   & Offline Cache StaleWhileReval |
+-------------------------------------------------------------------------+
```

---

## 💻 Technology Stack

| Layer | Technologies | Responsibility |
| :--- | :--- | :--- |
| Frontend UI | React `18.3.1`, TypeScript `5.7.3` | Component UI, lazy route/panel splitting, strict static typing |
| Styling & Animation | Tailwind CSS `3.4.17`, Motion `15.0.2`, Lucide React `0.475.0` | Beige/forest-green 8px design system, CSS Parchi slip, `CircularText`, `CurvedLoop` |
| Charts | Recharts `2.15.3` | Quantile forecast band (`p10`/`p50`/`p90`), historical modal price & arrival charts |
| Localization | i18next `24.2.3`, react-i18next `15.4.0` | Bilingual English (`en`) and Odia (`or`) copy, weekdays, and number formatting |
| Fonts & Typography | Bundled `Anek Latin` & `Anek Odia` WOFF2, Google Fonts fallback | Readable bilingual Latin and Odia rendering online and offline |
| Offline & Build | Vite `6.2.0`, `vite-plugin-pwa` `0.21.1` (Workbox) | Fast HMR bundling, service worker precaching (`33` assets), runtime caching |
| Testing | Vitest `3.0.8`, Testing Library React `16.2.0`, `jsdom` `26.0.0` | Unit and integration tests across pages, components, and formatters |

---

## 📂 Project Directory Structure

```text
fasala/
├── docs/
│   └── api-contract.md          # REST API request/response contract specification
├── public/
│   ├── icons/                   # PWA app icons (SVG, 192px, 512px, maskable)
│   └── images/                  # Crop, mandi, farmer mobile & intro slider photos
├── src/
│   ├── api/                     # HTTP client (8s timeout), TypeScript DTOs & mock API
│   ├── assets/fonts/            # Self-hosted Anek Latin & Anek Odia WOFF2 fonts
│   ├── components/              # AdviceForm, ResultSlip, WeatherPanel, SchemesPanel, BusinessPanel, CircularText, CurvedLoop, etc.
│   ├── data/                    # Static datasets (17 farmer schemes, 6 agri-business models)
│   ├── hooks/                   # Custom hooks (useForecast, useReliability, useOnlineStatus, useInstallPrompt)
│   ├── i18n/                    # i18next initialization and en.json / or.json locale bundles
│   ├── lib/                     # Advisor engine, Open-Meteo weather client, auth, cache, units, formatting
│   ├── pages/                   # IntroFlowPage, Home, AuthPage, AdminPage and integration tests
│   ├── styles/                  # Tailwind entry, font-face declarations, and Parchi slip CSS
│   ├── test/                    # Vitest & jsdom setup
│   ├── types/                   # Shared TypeScript advisor domain types
│   ├── App.tsx                  # Root router toggling IntroFlowPage, Home, and /admin
│   └── main.tsx                 # React StrictMode mount and stylesheet imports
├── .env.example                 # Sample frontend environment variables
├── index.html                   # App shell HTML with metadata and font links
├── package.json                 # Dependencies and npm scripts
├── tailwind.config.ts           # Custom 8px spacing scale, colors, and font stacks
├── tsconfig.json                # Strict TypeScript compiler configuration
└── vite.config.ts               # Vite, Vitest, and VitePWA Workbox configuration
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites
- **Node.js**: `v20.18.0` (or Node.js 18+ LTS)
- **npm**: `10.8.2` (or compatible npm)

### 1. Frontend Setup

```bash
# 1. Clone the repository
git clone https://github.com/pabitralenka07/FasalDristi.git
cd FasalDristi

# 2. Install dependencies
npm install

# 3. Copy environment configuration (uses built-in mock data by default)
cp .env.example .env

# 4. Start the Vite development server
npm run dev
```

Exposed local development URLs:
- **App (Intro Flow Page)**: `http://localhost:5173/`
- **Admin Sign-In & CMS**: `http://localhost:5173/admin`

### 🔑 Environment Variables

Defined in [`.env.example`](.env.example) and supported via `import.meta.env` in source code:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Optional backend API base URL when mock mode is disabled | `http://localhost:8000` |
| `VITE_USE_MOCK` | Uses built-in Odisha mock mandi data when `'true'` (default `'true'`) | `true` |
| `VITE_ADMIN_PASSWORD` | Optional custom Admin login password (defaults to `FasalAdmin@2026` in `src/lib/auth.ts`) | `FasalAdmin@2026` |
| `VITE_INSTAGRAM_URL` | Optional profile URL for the footer Instagram button (defaults to `https://www.instagram.com/`) | `https://www.instagram.com/` |

### 🔑 Demo & Seeded Credentials

The local administrator login in [src/lib/auth.ts](src/lib/auth.ts) accepts the following credentials on `/admin`:
- **Mobile Number**: `9999999999`
- **Password**: `FasalAdmin@2026` *(override with `VITE_ADMIN_PASSWORD`)*

*(Tip: You can also append `?demo=offline`, `?demo=loading`, `?demo=error`, or `?demo=nodata` to the URL to preview built-in UI states.)*

---

## 📡 API Endpoints Overview

When `VITE_USE_MOCK` is set to `'false'`, [src/api/client.ts](src/api/client.ts) communicates with the backend contract documented in [`docs/api-contract.md`](docs/api-contract.md), while [src/lib/weather.ts](src/lib/weather.ts) queries Open-Meteo when online:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/mandis` | List supported Odisha mandis (`id`, `name_en`, `name_or`, `district`) |
| `GET` | `/api/forecast?mandi={id}&crop={crop}` | Fetch historical modal prices, `p10`/`p50`/`p90` forecast bands, arrivals, and storage defaults |
| `POST` | `/api/advice` | Compute Hold vs. Sell verdict, expected gain range, confidence tier, and reason key |
| `GET` | `/api/reliability?mandi={id}&crop={crop}` | Retrieve 7-day and 14-day model MAE and 80% coverage benchmarks vs. baselines |
| `GET` | `https://geocoding-api.open-meteo.com/v1/search` | Resolve farmer-entered village, town, or mandi name to coordinates |
| `GET` | `https://api.open-meteo.com/v1/forecast` | Fetch 5 past days (`past_days=5`), current conditions, and 5 future forecast days |

---

## 🤖 Special Capabilities

### Hold-or-Sell Decision & Spoilage Model ([`src/lib/advisorApi.ts`](src/lib/advisorApi.ts))
The advisor compares net revenue from selling immediately (`today_price - transport_per_qtl`) against holding for `7` or `14` days after accounting for storage spoilage, weekly rent, and transport:

| Storage Mode | 7-Day Spoilage | 14-Day Spoilage | Weekly Rent Applied | Verdict Rule |
| :--- | :--- | :--- | :--- | :--- |
| **No storage** (`none`) | `0%` | `0%` | `₹0` | Always recommends **SELL** immediately to avoid spoilage |
| **Home / Ventilated** (`home`) | `5%` | `12%` | `₹0` | Evaluates `((price * (1 - spoilage)) - rent * weeks - transport)` |
| **Cold storage** (`cold`) | `1%` | `2%` | User rent (`₹/qtl/week`) | **HOLD** if conservative low-band net > sell now; **SELL** if mid-band ≤ sell now; else **NOT_SURE** |

### Agri-Business Profit & Payback Estimator ([`src/components/BusinessPanel.tsx`](src/components/BusinessPanel.tsx))
- Computes **Net Setup Cost** = `round(setupCost * (1 - subsidyPct / 100))` (capped at `0%–90%` subsidy).
- Computes **Monthly Profit** = `round(monthlySales - monthlyCost)` and **Payback Months** = `max(1, ceil(netSetupCost / monthlyProfit))` when profitable.

---

## 🧪 Testing & Quality Assurance

Run typechecking, the full Vitest suite, and the production Vite + PWA build:

```bash
# TypeScript strict check
npm run typecheck

# Run all unit and integration tests
npm test

# Typecheck + production bundle + Workbox service worker build
npm run build
```

Latest verified run results:
- `npm run typecheck`: passed with `0` errors.
- `npm test`: **40 passed (40)** across **12 test files** (`Home.test.tsx`, `IntroFlowPage.test.tsx`, `WeatherPanel.test.tsx`, `BusinessPanel.test.tsx`, `SchemesPanel.test.tsx`, `AdminPage.test.tsx`, `AuthPage.test.tsx`, `CurvedLoop.test.tsx`, `VerdictCard.test.tsx`, `ReliabilityPanel.test.tsx`, `format.test.ts`, `share.test.ts`).
- `npm run build`: exited with code `0`, generating `dist/sw.js` and `dist/manifest.webmanifest` with `33` precached entries.

---

## ☁️ Deployment

`npm run build` compiles a static SPA and PWA bundle (`index.html`, hashed assets, `manifest.webmanifest`, and `sw.js`) into `dist/` ready for static hosts such as Vercel, Netlify, or Cloudflare Pages over HTTPS.

<!-- TODO: add platform deployment config (vercel.json / netlify.toml) and deployment guide URL -->

1. Configure optional `VITE_API_BASE_URL`, `VITE_USE_MOCK`, `VITE_ADMIN_PASSWORD`, and `VITE_INSTAGRAM_URL` environment variables in your host settings.
2. Run `npm run build` and deploy `dist/` with SPA fallback routing to `index.html` (required for direct `/admin` visits).
3. Test the production build locally via `npm run build && npm run preview`.

---

## 🔒 Security & Compliance

- **Password Hashing & Storage**: Farmer registration and sign-in in [src/lib/auth.ts](src/lib/auth.ts) validate 10-digit Indian mobile numbers (`^[6-9]\d{9}$`), enforce minimum 6-character passwords, and hash passwords with salted SHA-256 via `crypto.subtle.digest` before persisting to `localStorage`.
- **Role-Gated Admin Route**: `/admin` opens `AdminPage` only when `isAdminSession(session)` (`role === 'admin'`) is verified; non-admin logins are rejected when `requireAdmin: true`, and the **Admin Panel** menu item is hidden from guests and farmer accounts.
- **Network Timeout Safety**: Live API calls in [src/api/client.ts](src/api/client.ts) and [src/lib/weather.ts](src/lib/weather.ts) enforce `AbortController` timeouts (`8000ms` and `5000ms`).

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository.
2. Create a feature branch (`git checkout -b feat/your-feature`).
3. Make your changes and verify with `npm run typecheck && npm test && npm run build`.
4. Commit your changes (`git commit -m "feat: describe your change"`).
5. Push your branch (`git push origin feat/your-feature`) and open a Pull Request.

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

- [React](https://react.dev/) & [Vite](https://vite.dev/) for the UI runtime and build tooling
- [Tailwind CSS](https://tailwindcss.com/) & [Lucide Icons](https://lucide.dev/) for responsive styling and iconography
- [Motion](https://motion.dev/) & [React Bits](https://reactbits.dev/) for `<CircularText />` and `<CurvedLoop />` animations
- [Recharts](https://recharts.org/) for price history and confidence band visualization
- [Open-Meteo](https://open-meteo.com/) for keyless geocoding and weather forecasts
- [i18next](https://www.i18next.com/) & [react-i18next](https://react.i18next.com/) for English and Odia localization
- [Vite Plugin PWA](https://vite-pwa-org.netlify.app/) & Workbox for offline service worker caching
- [Anek Latin & Anek Odia](https://fonts.google.com/) typefaces for readable bilingual typography
