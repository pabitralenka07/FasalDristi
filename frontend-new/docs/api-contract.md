# FasalDrishti API Contract

Base URL is configured via `VITE_API_BASE_URL` (e.g., `http://localhost:8000`).  
When `VITE_USE_MOCK` is `true` (default), the frontend client delegates to stubbed handlers in `src/api/mock.ts` instead of making network calls.  
All live HTTP requests use an **8-second timeout** (`8000ms`).

---

## 1. List Supported Mandis

`GET /api/mandis`

Returns the list of supported agricultural markets (mandis) in Odisha.

### Response (`200 OK`)

`Mandi[]`

```json
[
  {
    "id": "jeypore",
    "name_en": "Jeypore",
    "name_or": "ଜୟପୁର",
    "district": "Koraput"
  }
]
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique mandi identifier |
| `name_en` | `string` | Mandi display name in English |
| `name_or` | `string` | Mandi display name in Odia |
| `district` | `string` | District name |

---

## 2. Get Price & Arrival Forecast

`GET /api/forecast?mandi={mandi_id}&crop={crop_id}`

Returns recent modal price history, quantile forecast bands (`p10`, `p50`, `p90`), optional arrival volume history, and default daily storage costs.

### Query Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `mandi` | `string` | Yes | Mandi ID (e.g., `jeypore`) |
| `crop` | `string` | Yes | Crop ID (e.g., `potato`) |

### Response (`200 OK`)

```json
{
  "generated_at": "2026-12-12T10:00:00Z",
  "data_source": "agmarknet",
  "history": [
    { "date": "2026-12-10", "modal": 1200 }
  ],
  "forecast": [
    { "date": "2026-12-13", "p10": 1150, "p50": 1280, "p90": 1410 }
  ],
  "arrivals": [
    { "date": "2026-12-10", "tonnes": 42.5 }
  ],
  "storage_defaults": [
    { "id": "none", "cost_per_quintal_per_day": 0 },
    { "id": "ventilated", "cost_per_quintal_per_day": 3 },
    { "id": "cold", "cost_per_quintal_per_day": 8 }
  ]
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `generated_at` | `string` | ISO 8601 timestamp of forecast generation |
| `data_source` | `"agmarknet" \| "mock"` | Origin of market data |
| `history` | `{ date: string, modal: number }[]` | Historical modal prices (INR per quintal) |
| `forecast` | `{ date: string, p10: number, p50: number, p90: number }[]` | Forecast quantile prices (INR per quintal) |
| `arrivals` | `{ date: string, tonnes: number }[] \| null` | Daily arrivals in tonnes, or `null` when unavailable |
| `storage_defaults` | `{ id: "none" \| "ventilated" \| "cold", cost_per_quintal_per_day: number }[]` | Default daily storage cost assumptions |

---

## 3. Compute Hold-or-Sell Advice

`POST /api/advice`

Evaluates whether a farmer should hold or sell based on current buyer offer, crop quantity, storage option, and optional market friction parameters.

### Request Body

```json
{
  "mandi": "jeypore",
  "crop": "potato",
  "offer": 950,
  "quantity": 10,
  "storage_id": "ventilated",
  "storage_cost": 3,
  "price_gap": 50,
  "transport_cost": 40
}
```

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `mandi` | `string` | Yes | Mandi ID |
| `crop` | `string` | Yes | Crop ID |
| `offer` | `number` | Yes | Current offered price (INR per quintal) |
| `quantity` | `number` | Yes | Quantity to sell/hold (quintals) |
| `storage_id` | `"none" \| "ventilated" \| "cold"` | Yes | Selected storage mode |
| `storage_cost` | `number` | Yes | Daily storage cost per quintal (INR) |
| `price_gap` | `number` | No | Optional farmgate-to-mandi price gap (INR/quintal) |
| `transport_cost` | `number` | No | Optional transport cost (INR/quintal) |

### Response (`200 OK`)

```json
{
  "verdict": "HOLD",
  "best_day": "2026-12-20",
  "expected_gain_per_quintal": 185,
  "total_gain": 1850,
  "range_low": 900,
  "range_high": 2700,
  "confidence": "medium",
  "reason_key": "advice.hold_rebound",
  "alternative": null
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `verdict` | `"HOLD" \| "SELL_NOW" \| "NO_CLEAR_EDGE"` | Decision classification |
| `best_day` | `string` | Recommended sell date (`YYYY-MM-DD`) |
| `expected_gain_per_quintal` | `number` | Net expected gain per quintal (INR) |
| `total_gain` | `number` | Net expected total gain for `quantity` (INR) |
| `range_low` | `number` | Lower-bound total gain estimate (INR) |
| `range_high` | `number` | Upper-bound total gain estimate (INR) |
| `confidence` | `"high" \| "medium" \| "low"` | Confidence tier |
| `reason_key` | `string` | i18n key explaining the verdict |
| `alternative` | `string \| null` | Optional alternative suggestion or `null` |

---

## 4. Model Reliability Benchmarks

`GET /api/reliability?mandi={mandi_id}&crop={crop_id}`

Returns transparent backtest error metrics comparing the forecasting model against persistence and seasonal-naive baselines.

### Query Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `mandi` | `string` | Yes | Mandi ID |
| `crop` | `string` | Yes | Crop ID |

### Response (`200 OK`)

```json
{
  "horizons": [
    {
      "days": 7,
      "model_mae": 84.2,
      "persistence_mae": 112.5,
      "seasonal_naive_mae": 129.0,
      "coverage_80": 0.81
    },
    {
      "days": 14,
      "model_mae": 118.6,
      "persistence_mae": 154.0,
      "seasonal_naive_mae": 162.3,
      "coverage_80": 0.79
    }
  ],
  "test_period": {
    "start": "2025-11-01",
    "end": "2026-04-30"
  },
  "method": "rolling_origin_backtest"
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `horizons` | `HorizonReliability[]` | Error metrics for `7` and `14` day horizons |
| `horizons[].days` | `7 \| 14` | Forecast horizon in days |
| `horizons[].model_mae` | `number` | Model Mean Absolute Error (INR/quintal) |
| `horizons[].persistence_mae` | `number` | Persistence baseline MAE (INR/quintal) |
| `horizons[].seasonal_naive_mae` | `number` | Seasonal-naive baseline MAE (INR/quintal) |
| `horizons[].coverage_80` | `number` | Empirical 80% prediction interval coverage (`0` to `1`) |
| `test_period` | `{ start: string, end: string }` | Backtest date window (`YYYY-MM-DD`) |
| `method` | `string` | Evaluation methodology identifier |
