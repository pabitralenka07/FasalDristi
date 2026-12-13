# Fasal Drishti: Architecture

Hold-or-sell advisor for potato farmers (Innovate Odisha 3.0, Problem 3A, team Semantic Syndicate).
Pilot mandis: **Hindol** (Dhenkanal) and **Udala** (Mayurbhanj).
Frontend lives in frontend-new/.

## 1. Rules for the coding agent

- Use the `frontend-design` skill (`.agents/skills/frontend-design/SKILL.md`) for all UI work.
- Follow the file structure and API contract below. Change this document first if either must change.
- Label fake data as **SAMPLE** on screen.
- Never put tokens or phone numbers in code or Git.
- Never use the words "forecast", "prediction", or "AI-predicted" in the app or messages. Always describe the 7-day and 14-day bands as **"likely range from past price movements"**.
- Build in the order given in section 11.

## 2. System overview

```mermaid
flowchart LR
  A[Agmarknet CSV] --> B[Clean and save]
  B --> C[Empirical range & break-even share]
  C --> D[Decision logic]
  E[Browser UI] <-->|JSON over HTTP| F[FastAPI]
  F --> D
  D --> G[Odia / English templates]
  F --> H[WhatsApp Cloud API]
```

There is **no trained model**. One FastAPI server serves both the API and the built frontend (`frontend-new/dist/`) at `http://localhost:8000`, so no CORS setup is needed.

## 3. Evidence (2022–2026 backtests)

Backtests on real cleaned Hindol (2022–2026) and Udala (2021–2026) potato prices showed:

- LightGBM performed worse than the `"same as today"` baseline in **7 of 8** tests, and a seasonal rule also failed to beat `"same as today"`.
- Empirical **10th–90th percentile** change bands from past price movements covered **75% to 85%** of real outcomes.
- Always holding for 7 or 14 days had a negative average net gain in **23 of 24** test rows.
- A HOLD rule limited to prices 15% below the yearly median fired on **0 of 24** test rows. The unconditional `p` rule used by the app was replayed daily over 2025 and 2026 with past data only: HOLD fired on **0 days** at all tested costs (2%, 3.3%, 5%, 8%) in both mandis, and the answer was SELL on most days, with NOT_SURE only for Hindol 14-day at low costs.
- **Test limits:** two mandis (**Hindol**, **Udala**), **7 and 14 day** horizons only, test years **2025 and 2026**, and assumed holding costs of **2%, 5%, and 8%**.
- Note: the backtest results quoted above used the earlier thresholds (`HOLD` at `p >= 50%`, `SELL` at `p < 35%`) and have not been repeated at `30% / 20%`.

> **Note:** Thresholds are assumptions; the result depends on them. Frontend sample cases must be labelled **"example only, not real output"**.

## 4. Dependencies

**Backend (`requirements.txt`)**

| Package | Use |
|---|---|
| fastapi | API |
| uvicorn[standard] | Server |
| pydantic | Input validation |
| pandas, numpy | Load CSVs and compute empirical price-change ranges |
| requests | WhatsApp and data calls |
| python-dotenv | Read `.env` |
| apscheduler | Daily data refresh |
| pytest, httpx | Tests |

After installing, pin versions with `pip freeze > requirements.txt`.

**Frontend:** React, TypeScript, Vite, Chart.js, Anime.js, Anek Latin and Anek Odia fonts. All fonts and libraries are bundled locally in `frontend-new/` (no CDN). Production build outputs to `frontend-new/dist/` so FastAPI can serve it as static files.

## 5. File structure

```text
12th dec hackathon/        # project root: do not create another project folder
├── AGENTS.md
├── architecture.md
├── skills-lock.json     # existing, do not edit
├── .agents/             # existing skills, do not edit
├── README.md
├── requirements.txt
├── .env.example
├── .gitignore
├── backend/
│   ├── main.py          # app, routes, serves frontend-new/dist/
│   ├── config.py        # mandis, assumed spoilage/rent/thresholds, limits
│   ├── schemas.py       # request and response models
│   ├── data.py          # load backend/data/clean/*.csv with pandas
│   ├── outlook.py       # empirical 7d/14d change percentiles and beat-cost share
│   ├── decision.py      # SELL / HOLD / NOT_SURE rules
│   ├── messages.py      # Odia and English plain-word templates
│   ├── whatsapp.py      # send message
│   ├── scheduler.py     # daily job
│   ├── data/
│   │   ├── raw/         # downloaded Agmarknet CSVs/JSONs (.gitignored)
│   │   └── clean/       # cleaned per-mandi CSVs (hindol.csv, udala.csv)
│   └── scripts/
│       ├── fetch_data.py
│       ├── clean_data.py
│       └── check_data.py
├── frontend-new/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── dist/                # Vite production build served by FastAPI
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── types/
│       │   └── api.ts       # request and response TypeScript interfaces
│       ├── styles/
│       │   ├── fonts.css    # local @font-face declarations
│       │   └── styles.css   # design tokens and layout styles
│       ├── assets/
│       │   └── fonts/       # bundled Anek Latin and Anek Odia .woff2 files
│       ├── lib/
│       │   ├── api.ts       # API client and sample logic matching contract
│       │   ├── i18n.ts      # typed UI labels in en and or
│       │   ├── units.ts     # shared quintal/kg conversion and display helpers
│       │   └── units.test.ts # bidirectional unit conversion tests
│       └── components/
│           ├── HeaderBar.tsx
│           ├── OfflineBanner.tsx
│           ├── AdviceForm.tsx
│           ├── StateBanner.tsx
│           ├── PastModeBanner.tsx
│           ├── ResultSlip.tsx
│           ├── PastPricesChart.tsx
│           ├── MessagePreview.tsx
│           └── TimeTravelSection.tsx
└── tests/
    ├── test_decision.py
    └── test_api.py
```

## 6. Frontend components

| Component | Contents |
|---|---|
| Input form | Crop text box (default Potato with datalist suggestions; other crops show an in-progress notice without calling the API), mandi, quantity with Quintal / kg toggle, storage (none / home / cold), rent, transport, "Get advice" |
| Result card | SELL / HOLD / NOT SURE with colour, icon and word; reason; latest price and data date |
| Price range | 7 and 14 day likely range from past price movements (10th percentile low, latest price centre, 90th percentile high); graph with band |
| Comparison | Rupees from selling now vs holding (low estimate) |
| Language | English / ଓଡ଼ିଆ toggle |
| Message | Phone-style preview, phone number, consent box, send button, status |
| Time travel | Past date picker, advice for that date, "Reveal what happened" |
| States | Loading, error, no data, offline, "Advice only, price not guaranteed" |

Must work on a phone screen. Offline mode shows the last saved results and their date.

> **Migration note:** Frontend labels that currently say "forecast" and `frontend-new/src/types/api.ts` must be updated in a later, separate step to match this contract.

## 7. Backend components

### Data
The backend reads `backend/data/clean/*.csv` (`date,min_price,max_price,modal_price,arrival_qty,outlier_flag`) using `pandas`. Missing days are kept as gaps and never filled or interpolated. Modal price is in ₹ per quintal. For a given `as_of` date, only rows with `date <= as_of` are visible.

### Empirical Price Outlook (`outlook.py`)
- **Centre (`mid`):** equals `latest_price`. **`mid` is NOT a prediction.**
- **Range (`low`, `mid`, `high`) for horizon `h` (7 days and 14 days):**
  - Computed from all valid historical `h`-day percentage price changes `(P_{t+h} - P_t) / P_t`.
  - `mid = latest_price` (**NOT a prediction**)
  - `low = latest_price × (1 + 10th percentile of past h-day changes)`
  - `high = latest_price × (1 + 90th percentile of past h-day changes)`

### Price pairs
- Price at day `t` = the latest recorded price within 3 days up to `t`.
- The price at `t + h` must be recorded **exactly `h` days later**, otherwise skip that pair.
- Only pairs with `t + h <= as_of` are used.
- Gaps are never filled or interpolated.

### Time-travel rule
- For any past `as_of` date, percentiles (`low`, `high`) and `p` use **only** past `h`-day price changes whose end date (`t + h`) is on or before `as_of`.
- Rule 1 (data missing, OR latest recorded price older than 3 days before `as_of`, OR under 2 years of history before `as_of`) is also measured at `as_of`.

### Decision (`decision.py`)

Assumed holding parameters in `config.py` (**ASSUMPTIONS**, to be confirmed with a farmer or horticulture officer):
- Spoilage over holding period `h`:
  - `none`: `0%`
  - `home`: `5%` over 7 days, `12%` over 14 days (**ASSUMPTION**)
  - `cold`: `1%` over 7 days, `2%` over 14 days (**ASSUMPTION**)
- Home storage rent is `0`. Default cold storage rent is `₹10` per quintal per week (**ASSUMPTION**).
- Decision thresholds: `HOLD` at `p >= 30%`, `SELL` at `p < 20%` (**ASSUMPTIONS**, to be confirmed).

For holding period `h` (7 or 14 days):
- **Break-even rise `b`:** combined cost of spoilage, rent, and transport for the holding period as a percentage of `latest_price`:
  ```text
  b = spoilage(storage, h) + (rent_per_week * (h / 7) + transport) / latest_price
  ```
- **`p`:** share of past `h`-day periods (with `t + h <= as_of`) where the price rose by more than `b` (`(P_{t+h} - P_t) / P_t > b`).

Apply rules in this exact order:

1. Data missing, OR latest recorded price older than **3 days** before `as_of`, OR **under 2 years of history** before `as_of`: `NOT_SURE`.
2. Storage is `none`: `SELL`.
3. Compute `b` and `p` for 7-day and 14-day holding periods:
   - If `p >= 30%` for any horizon: `HOLD` (pick the horizon with the highest `p`).
   - Else if `p < 20%` for every horizon: `SELL`.
   - Otherwise (`20% <= p < 30%`): `NOT_SURE`.

### Messages (`messages.py`)
Fixed templates, no live translation. Never use the words `"forecast"`, `"prediction"`, or `"AI-predicted"`. Messages must show the **likely range from past price movements**, the **break-even % (`b`)**, and **`p`** in plain words. A fluent Odia reader must check them.

| Key | English | Odia |
|---|---|---|
| SELL (no storage) | Sell now. Potato price at {mandi} is ₹{price} per {unit}. Without storage, waiting risks spoilage. | ଏବେ ବିକ୍ରି କରନ୍ତୁ। {mandi} ମଣ୍ଡିରେ ଆଳୁ ଦର {unit} ପିଛା ₹{price}। ସଂରକ୍ଷଣ ନଥିବାରୁ ଅପେକ୍ଷା କଲେ ନଷ୍ଟ ହୋଇପାରେ। |
| SELL (low chance) | Sell now. Latest price at {mandi} is ₹{price} per {unit}. Likely range from past price movements over {days} days is ₹{low} to ₹{high} per {unit}. Covering costs needs a {break_even}% rise, which happened in {beat_pct}% of past periods. | ଏବେ ବିକ୍ରି କରନ୍ତୁ। {mandi} ମଣ୍ଡିରେ ସର୍ବଶେଷ ଦର {unit} ପିଛା ₹{price}। ପୂର୍ବ ଦର ଗତିବିଧି ଅନୁଯାୟୀ {days} ଦିନରେ ସମ୍ଭାବ୍ୟ ପରିସର ₹{low} ରୁ ₹{high}। ଖର୍ଚ୍ଚ ଉଠାଇବାକୁ {break_even}% ବୃଦ୍ଧି ଦରକାର, ଯାହା ପୂର୍ବରୁ ମାତ୍ର {beat_pct}% ସମୟରେ ହୋଇଥିଲା। |
| HOLD | Hold {days} days. Likely range from past price movements is ₹{low} to ₹{high} per {unit}. Covering costs needs a {break_even}% rise, which happened in {beat_pct}% of past {days}-day periods. | {days} ଦିନ ରଖନ୍ତୁ। ପୂର୍ବ ଦର ଗତିବିଧି ଅନୁଯାୟୀ {unit} ପିଛା ସମ୍ଭାବ୍ୟ ପରିସର ₹{low} ରୁ ₹{high}। ଖର୍ଚ୍ଚ ଉଠାଇବାକୁ {break_even}% ବୃଦ୍ଧି ଦରକାର, ଯାହା ପୂର୍ବରୁ {beat_pct}% ସମୟରେ ହୋଇଥିଲା। |
| NOT_SURE (mixed) | Not sure — decide carefully. Likely range from past price movements over {days} days is ₹{low} to ₹{high} per {unit}. Covering costs needs a {break_even}% rise, which happened in {beat_pct}% of past periods. | ନିଶ୍ଚିତ ନୁହେଁ — ଭାବିଚିନ୍ତି ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ। ପୂର୍ବ ଦର ଗତିବିଧି ଅନୁଯାୟୀ {days} ଦିନରେ ସମ୍ଭାବ୍ୟ ପରିସର ₹{low} ରୁ ₹{high}। ଖର୍ଚ୍ଚ ଉଠାଇବାକୁ {break_even}% ବୃଦ୍ଧି ଦରକାର, ଯାହା ପୂର୍ବରୁ {beat_pct}% ସମୟରେ ହୋଇଥିଲା। |
| NOT_SURE (incomplete data) | Not sure — recent price history is missing, older than 3 days, or under 2 years. Please decide carefully. | ନିଶ୍ଚିତ ନୁହେଁ — ସର୍ବଶେଷ ଦର ତଥ୍ୟ ନାହିଁ, ୩ ଦିନରୁ ଅଧିକ ପୁରୁଣା, କିମ୍ବା ୨ ବର୍ଷରୁ କମ୍ ତଥ୍ୟ ଅଛି। ଭାବିଚିନ୍ତି ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ। |

When `unit` is `"kg"`, `{unit}` is `kg` (`କିଗ୍ରା`) and per-kg prices are shown with 2 decimals (e.g. `₹12.00`); default `"qtl"` uses `quintal` (`କ୍ୱିଣ୍ଟାଲ`).

## 8. How frontend and backend communicate

The frontend calls the API with `fetch`, using relative URLs and JSON.

```mermaid
sequenceDiagram
  participant U as Farmer
  participant F as Frontend
  participant B as FastAPI
  participant W as WhatsApp
  U->>F: Fill form
  F->>B: POST /advise
  B->>B: compute empirical range, decide, write message
  B-->>F: decision and numbers
  F->>B: GET /history
  B-->>F: past prices for graph
  U->>F: Tap Send
  F->>B: POST /send
  B->>W: message
  W-->>B: accepted or error
  B-->>F: status
```

| Endpoint | Purpose |
|---|---|
| `GET /mandis` | List of mandis |
| `POST /advise` | Decision, empirical price-change range, break-even %, beat-cost share, and message |
| `GET /history?mandi=Hindol&as_of=2026-12-12` | Prices up to `as_of` |
| `GET /actual?mandi=Hindol&as_of=2026-12-12` | Prices after `as_of` (reveal button only) |
| `POST /send` | Send WhatsApp message |

`as_of` is optional and defaults to the latest data date.

### `POST /advise`

Request:

```json
{
  "mandi": "Hindol",
  "quantity_qtl": 10,
  "storage": "cold",
  "rent_per_qtl_week": 10,
  "transport_per_qtl": 0,
  "as_of": "2026-12-12",
  "lang": "or",
  "unit": "qtl"
}
```

`unit` is optional (`"qtl"` or `"kg"`, default `"qtl"`) and is used only for message wording; all numeric request and response values remain in quintals.

Response (sample structure):

```json
{
  "decision": "SELL",
  "reason": "Price needed to rise 3.3% to cover costs, which happened in 24% of past 14-day periods.",
  "days": 14,
  "latest_price": 1500,
  "data_date": "2026-12-12",
  "break_even_pct": 3.3,
  "beat_cost_pct": 24.0,
  "ranges": [
    {
      "days": 7,
      "low": 1350,
      "mid": 1500,
      "high": 1680,
      "break_even_pct": 1.7,
      "beat_cost_pct": 21.0
    },
    {
      "days": 14,
      "low": 1290,
      "mid": 1500,
      "high": 1770,
      "break_even_pct": 3.3,
      "beat_cost_pct": 24.0
    }
  ],
  "sell_now_total": 15000,
  "hold_total_low": 12442,
  "assumptions": {
    "spoilage_7d_pct": {"value": 1, "label": "assumption, not confirmed"},
    "spoilage_14d_pct": {"value": 2, "label": "assumption, not confirmed"},
    "rent_per_qtl_week": {"value": 10, "label": "assumption, not confirmed"},
    "transport_per_qtl": {"value": 0, "label": "assumption, not confirmed"},
    "hold_threshold_pct": {"value": 30, "label": "assumption, not confirmed"},
    "sell_threshold_pct": {"value": 20, "label": "assumption, not confirmed"}
  },
  "message": "ଏବେ ବିକ୍ରି କରନ୍ତୁ। ହିନ୍ଦୋଳ ମଣ୍ଡିରେ ସର୍ବଶେଷ ଦର କ୍ୱିଣ୍ଟାଲ ପିଛା ₹1500। ପୂର୍ବ ଦର ଗତିବିଧି ଅନୁଯାୟୀ 14 ଦିନରେ ସମ୍ଭାବ୍ୟ ପରିସର ₹1290 ରୁ ₹1770। ଖର୍ଚ୍ଚ ଉଠାଇବାକୁ 3.3% ବୃଦ୍ଧି ଦରକାର, ଯାହା ପୂର୍ବରୁ ମାତ୍ର 24% ସମୟରେ ହୋଇଥିଲା।",
  "is_sample": false
}
```

- **`mid` equals `latest_price` and is NOT a prediction.**
- `low = latest_price × (1 + 10th percentile of past h-day changes)` and `high = latest_price × (1 + 90th percentile of past h-day changes)`.
- `hold_total_low` applies the assumed spoilage, rent, and transport costs to `ranges[chosen].low`.

### `POST /send`

```json
{"phone": "91XXXXXXXXXX", "consent": true, "advice": { "...same fields as /advise": "" }}
```

Response: `{"status": "accepted"}`. The server rebuilds the message itself and never sends free text from the browser.

### Errors

All errors return `{"error": "readable message"}`.

| Code | Meaning |
|---|---|
| 422 | Invalid input (override FastAPI's default error shape) |
| 403 | No consent, or number not on the allowed list |
| 404 | No data for that mandi or date |
| 502 | WhatsApp call failed |

## 9. Configuration

`.env.example`:

```text
WA_TOKEN=
PHONE_ID=
API_VERSION=
ALLOWED_NUMBERS=
DATA_GOV_API_KEY=
```

`.gitignore` must include `.env`, `.venv/`, `__pycache__/`, `backend/data/raw/`, `node_modules/`, and `frontend-new/dist/`.

WhatsApp test mode: add recipients on the Meta developer page, and have each send "hi" to the test number before free-form messages can reach them. The temporary token expires in 24 hours.

## 10. Run and build

**Frontend (Vite + React + TypeScript):**

```bash
cd frontend-new
npm install
npm run dev       # local dev server with sample API
npm run build     # type-check and build production bundle to frontend-new/dist/
```

**Full app (FastAPI serving `frontend-new/dist/`):**

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

Open `http://localhost:8000`.

## 11. Build order

1. Clean data loading (`backend/data.py`) reading `backend/data/clean/*.csv` with `pandas`
2. Empirical range and break-even share calculation (`backend/outlook.py`)
3. `decision.py` and `messages.py` with tests
4. FastAPI routes (`POST /advise`, `GET /mandis`, `GET /history`, `GET /actual`) serving `frontend-new/dist/`
5. Update frontend labels that say "forecast" and `frontend-new/src/types/api.ts` in a later, separate step to match the empirical contract
6. WhatsApp send and daily scheduler
7. Time travel and offline mode verification
