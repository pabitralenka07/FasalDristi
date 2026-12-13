"""FastAPI server for Fasal Drishti empirical potato price advisor."""

from __future__ import annotations

import importlib.util
import os
import sys
import types
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

# Support launching directly as `main:app` when `backend/` is the service root (e.g., Vercel Services).
if __package__ in (None, "") and "backend" not in sys.modules and importlib.util.find_spec("backend") is None:
    _backend_pkg = types.ModuleType("backend")
    _backend_pkg.__path__ = [str(Path(__file__).resolve().parent)]
    sys.modules["backend"] = _backend_pkg

import numpy as np
import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend import auth, config, decision, messages, outlook, whatsapp
from backend.schemas import (
    ActualDayPoint,
    ActualResponse,
    AdminPingResponse,
    AdviseRequest,
    AdviseResponse,
    ApiAdviceRequest,
    ApiAdviceResponse,
    ApiForecastPoint,
    ApiForecastResponse,
    ApiHistoryPoint,
    ApiHorizonReliability,
    ApiMandi,
    ApiReliabilityResponse,
    ApiStorageDefault,
    ApiTestPeriod,
    HistoryPoint,
    HistoryResponse,
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    MandiInfo,
    MandisResponse,
    MeResponse,
    SendRequest,
    SendResponse,
)

POTATO_ALIASES = frozenset({"potato", "aloo", "ଆଳୁ"})

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000",
    "https://fasaldristi.vercel.app",
]


def _get_cors_origins() -> list[str]:
    extra = [
        origin.strip().rstrip("/")
        for origin in os.environ.get("CORS_ORIGINS", "").split(",")
        if origin.strip()
    ]
    return list(dict.fromkeys([*DEFAULT_CORS_ORIGINS, *extra]))


app = FastAPI(title="Fasal Drishti API", version="1.0.0")
app.state.clean_dir = config.CLEAN_DATA_DIR

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    errors = exc.errors()
    if errors:
        first = errors[0]
        loc = ".".join(str(part) for part in first.get("loc", ()) if part != "body")
        msg = first.get("msg", "Invalid input")
        readable = f"{loc}: {msg}" if loc else str(msg)
    else:
        readable = "Invalid input."
    return JSONResponse(status_code=422, content={"error": readable})


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": str(exc.detail)},
        headers=exc.headers,
    )


def _get_clean_dir(request: Request) -> Path:
    clean_dir = getattr(request.app.state, "clean_dir", None)
    return Path(clean_dir) if clean_dir is not None else config.CLEAN_DATA_DIR


def _resolve_mandi_or_404(mandi: str) -> str:
    key = mandi.strip().lower()
    if key not in config.MANDIS:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown mandi '{mandi}'. Supported mandis: Hindol, Udala.",
        )
    return key


def _load_mandi_df_or_503(mandi_key: str, clean_dir: Path) -> pd.DataFrame:
    csv_path = clean_dir / f"{mandi_key}.csv"
    display_name = config.MANDIS[mandi_key]["name"]
    if not csv_path.exists():
        raise HTTPException(
            status_code=503,
            detail=f"Price data file for {display_name} is missing on the server.",
        )
    try:
        return outlook.load_mandi_prices(mandi_key, clean_dir=clean_dir)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Unable to read price data for {display_name}: {exc}",
        ) from exc


def _validate_crop_or_422(crop: str) -> None:
    normalized = " ".join(crop.strip().lower().split())
    if normalized not in POTATO_ALIASES:
        shown = crop.strip() or "(empty)"
        raise HTTPException(
            status_code=422,
            detail=f"Only potato is supported right now (got '{shown}').",
        )


@app.get("/mandis", response_model=MandisResponse)
def get_mandis(request: Request) -> MandisResponse:
    clean_dir = _get_clean_dir(request)
    items: list[MandiInfo] = []

    for mandi_key, meta in config.MANDIS.items():
        df = _load_mandi_df_or_503(mandi_key, clean_dir)
        first_date = df["date"].iloc[0].isoformat() if not df.empty else None
        last_date = df["date"].iloc[-1].isoformat() if not df.empty else None
        items.append(
            MandiInfo(
                id=meta["name"],
                name=meta["name"],
                district=meta["district"],
                first_date=first_date,
                last_date=last_date,
            )
        )

    return MandisResponse(mandis=items, is_sample=False)


@app.post("/advise", response_model=AdviseResponse)
def post_advise(body: AdviseRequest, request: Request) -> AdviseResponse:
    _validate_crop_or_422(body.crop)
    mandi_key = _resolve_mandi_or_404(body.mandi)
    clean_dir = _get_clean_dir(request)
    df = _load_mandi_df_or_503(mandi_key, clean_dir)

    result = decision.advise(
        mandi=mandi_key,
        quantity_qtl=body.quantity_qtl,
        storage=body.storage,
        rent_per_qtl_week=body.rent_per_qtl_week,
        transport_per_qtl=body.transport_per_qtl,
        as_of=body.as_of,
        df=df,
    )

    msg_en, msg_or = messages.build_messages(
        mandi=mandi_key,
        storage=body.storage,
        result=result,
        unit=body.unit,
    )
    selected_msg = msg_or if body.lang == "or" else msg_en

    return AdviseResponse(
        **result,
        message=selected_msg,
        message_en=msg_en,
        message_or=msg_or,
        is_sample=False,
    )


@app.get("/history", response_model=HistoryResponse)
def get_history(
    request: Request,
    mandi: str = Query(..., min_length=1),
    days: int | None = Query(default=None, gt=0),
    as_of: date | None = Query(default=None),
) -> HistoryResponse:
    mandi_key = _resolve_mandi_or_404(mandi)
    clean_dir = _get_clean_dir(request)
    df = _load_mandi_df_or_503(mandi_key, clean_dir)
    display_name = config.MANDIS[mandi_key]["name"]

    if df.empty:
        raise HTTPException(status_code=404, detail=f"No price data found for {display_name}.")

    cutoff = as_of if as_of is not None else df["date"].max()
    visible = df[df["date"] <= cutoff]
    if days is not None:
        start_day = cutoff - timedelta(days=days - 1)
        visible = visible[visible["date"] >= start_day]

    points = [
        HistoryPoint(date=row_date.isoformat(), modal_price=round(float(row_price), 2))
        for row_date, row_price in zip(visible["date"], visible["modal_price"])
    ]

    return HistoryResponse(
        mandi=display_name,
        as_of=cutoff.isoformat(),
        unit="₹/quintal",
        prices=points,
        is_sample=False,
    )


@app.get("/actual", response_model=ActualResponse)
def get_actual(
    request: Request,
    mandi: str = Query(..., min_length=1),
    as_of: date = Query(...),
) -> ActualResponse:
    mandi_key = _resolve_mandi_or_404(mandi)
    clean_dir = _get_clean_dir(request)
    df = _load_mandi_df_or_503(mandi_key, clean_dir)
    display_name = config.MANDIS[mandi_key]["name"]

    price_by_date: dict[date, float] = {
        row_date: round(float(row_price), 2)
        for row_date, row_price in zip(df["date"], df["modal_price"])
    }
    latest_recorded: date | None = df["date"].max() if not df.empty else None

    def _point_for(offset_days: int) -> ActualDayPoint:
        target = as_of + timedelta(days=offset_days)
        if latest_recorded is None or target > latest_recorded or target not in price_by_date:
            return ActualDayPoint(date=target.isoformat(), modal_price=None)
        return ActualDayPoint(date=target.isoformat(), modal_price=price_by_date[target])

    return ActualResponse(
        mandi=display_name,
        as_of=as_of.isoformat(),
        unit="₹/quintal",
        day_7=_point_for(7),
        day_14=_point_for(14),
        is_sample=False,
    )


@app.post("/login", response_model=LoginResponse)
def post_login(body: LoginRequest, request: Request) -> LoginResponse:
    token, role, expires_in = auth.authenticate_user(body.phone, body.password, request)
    return LoginResponse(token=token, role=role, expires_in=expires_in)


@app.get("/me", response_model=MeResponse)
def get_me(session: auth.TokenSession = Depends(auth.get_current_session)) -> MeResponse:
    return MeResponse(role=session.role)


@app.post("/logout", response_model=LogoutResponse)
def post_logout(
    token_and_session: tuple[str, auth.TokenSession] = Depends(auth.get_current_token_and_session),
) -> LogoutResponse:
    token, _ = token_and_session
    auth.revoke_token(token)
    return LogoutResponse(status="logged_out")


@app.get("/admin/ping", response_model=AdminPingResponse)
def get_admin_ping(
    session: auth.TokenSession = Depends(auth.require_role("admin")),
) -> AdminPingResponse:
    return AdminPingResponse(status="ok", role=session.role)


@app.post("/send", response_model=SendResponse)
def post_send(body: SendRequest, request: Request) -> SendResponse:
    if not body.consent:
        raise HTTPException(
            status_code=403,
            detail="Farmer consent is required before sending WhatsApp messages.",
        )

    cleaned_phone = whatsapp.clean_phone(body.phone)
    allowed_numbers = whatsapp.get_allowed_numbers()
    if not cleaned_phone or cleaned_phone not in allowed_numbers:
        raise HTTPException(
            status_code=403,
            detail="This phone number is not allowed to receive messages.",
        )

    try:
        whatsapp.ensure_configured()
    except whatsapp.WhatsAppConfigError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    _validate_crop_or_422(body.advice.crop)
    mandi_key = _resolve_mandi_or_404(body.advice.mandi)
    clean_dir = _get_clean_dir(request)
    df = _load_mandi_df_or_503(mandi_key, clean_dir)

    result = decision.advise(
        mandi=mandi_key,
        quantity_qtl=body.advice.quantity_qtl,
        storage=body.advice.storage,
        rent_per_qtl_week=body.advice.rent_per_qtl_week,
        transport_per_qtl=body.advice.transport_per_qtl,
        as_of=body.advice.as_of,
        df=df,
    )

    msg_en, msg_or = messages.build_messages(
        mandi=mandi_key,
        storage=body.advice.storage,
        result=result,
        unit=body.advice.unit,
    )
    server_message = msg_or if body.advice.lang == "or" else msg_en

    try:
        whatsapp.send_text(cleaned_phone, server_message)
    except whatsapp.WhatsAppConfigError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except whatsapp.WhatsAppSendError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return SendResponse(status="accepted")


_STORAGE_DEFAULTS: list[ApiStorageDefault] = [
    ApiStorageDefault(id="none", cost_per_quintal_per_day=0),
    ApiStorageDefault(id="ventilated", cost_per_quintal_per_day=2),
    ApiStorageDefault(id="cold", cost_per_quintal_per_day=4),
]

_STORAGE_ID_MAP = {
    "none": "none",
    "ventilated": "home",
    "cold": "cold",
}


def _interp_linear(start: float, end: float, fraction: float) -> float:
    return round(start + (end - start) * fraction)


@app.get("/api/mandis", response_model=list[ApiMandi])
def get_api_mandis() -> list[ApiMandi]:
    return [
        ApiMandi(
            id=mandi_key,
            name_en=meta["name"],
            name_or=messages.MANDI_DISPLAY.get(mandi_key, {}).get("or", meta["name"]),
            district=meta["district"],
        )
        for mandi_key, meta in config.MANDIS.items()
    ]


@app.get("/api/forecast", response_model=ApiForecastResponse)
def get_api_forecast(
    request: Request,
    mandi: str = Query(..., min_length=1),
    crop: str = Query(default="potato"),
) -> ApiForecastResponse:
    _validate_crop_or_422(crop)
    mandi_key = _resolve_mandi_or_404(mandi)
    clean_dir = _get_clean_dir(request)
    df = _load_mandi_df_or_503(mandi_key, clean_dir)
    if df.empty:
        raise HTTPException(status_code=404, detail=f"No price data found for {mandi_key}.")

    status, horizon_map = outlook.compute_empirical_ranges(df)
    latest_price = float(status["latest_price"] or df["modal_price"].iloc[-1])
    anchor_date: date = status["data_date"] or df["date"].iloc[-1]

    recent = df.tail(90)
    history = [
        ApiHistoryPoint(date=row_date.isoformat(), modal=round(float(row_price)))
        for row_date, row_price in zip(recent["date"], recent["modal_price"])
    ]

    h7 = horizon_map.get(7, {"low": latest_price, "mid": latest_price, "high": latest_price})
    h14 = horizon_map.get(14, h7)

    forecast_points: list[ApiForecastPoint] = []
    for k in range(15):
        day = anchor_date + timedelta(days=k)
        if k == 0:
            p10 = p50 = p90 = round(latest_price)
        elif k <= 7:
            frac = k / 7.0
            p10 = _interp_linear(latest_price, float(h7["low"]), frac)
            p50 = _interp_linear(latest_price, float(h7["mid"]), frac)
            p90 = _interp_linear(latest_price, float(h7["high"]), frac)
        else:
            frac = (k - 7) / 7.0
            p10 = _interp_linear(float(h7["low"]), float(h14["low"]), frac)
            p50 = _interp_linear(float(h7["mid"]), float(h14["mid"]), frac)
            p90 = _interp_linear(float(h7["high"]), float(h14["high"]), frac)
        forecast_points.append(ApiForecastPoint(date=day.isoformat(), p10=p10, p50=p50, p90=p90))

    return ApiForecastResponse(
        generated_at=datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        data_source="agmarknet",
        history=history,
        forecast=forecast_points,
        arrivals=None,
        storage_defaults=_STORAGE_DEFAULTS,
    )


@app.post("/api/advice", response_model=ApiAdviceResponse)
def post_api_advice(body: ApiAdviceRequest, request: Request) -> ApiAdviceResponse:
    _validate_crop_or_422(body.crop)
    mandi_key = _resolve_mandi_or_404(body.mandi)
    clean_dir = _get_clean_dir(request)
    df = _load_mandi_df_or_503(mandi_key, clean_dir)

    mapped_storage = _STORAGE_ID_MAP[body.storage_id]
    weekly_rent = body.storage_cost * 7.0 if mapped_storage == "cold" else 0.0
    result = decision.advise(
        mandi=mandi_key,
        quantity_qtl=body.quantity,
        storage=mapped_storage,
        rent_per_qtl_week=weekly_rent,
        transport_per_qtl=body.transport_cost,
        df=df,
    )

    data_date_str = result.get("data_date")
    anchor_date = date.fromisoformat(data_date_str) if data_date_str else date.today()
    chosen_days = int(result["days"] or 0)
    best_day = (anchor_date + timedelta(days=chosen_days)).isoformat()

    ranges = result.get("ranges") or []
    chosen_range = next((r for r in ranges if r["days"] == chosen_days), None)
    if chosen_range is None and ranges:
        chosen_range = ranges[-1]

    sell_now_net = body.offer - body.transport_cost - body.price_gap
    if body.storage_id == "none" or chosen_range is None:
        gain_per_qtl = 0.0
        low_gain = 0.0
        high_gain = 0.0
    else:
        spoil = config.SPOILAGE_RATES[mapped_storage][int(chosen_range["days"])]
        hold_cost = body.storage_cost * int(chosen_range["days"]) + body.transport_cost
        mid_net = float(chosen_range["mid"]) * (1.0 - spoil) - hold_cost
        low_net = float(chosen_range["low"]) * (1.0 - spoil) - hold_cost
        high_net = float(chosen_range["high"]) * (1.0 - spoil) - hold_cost
        gain_per_qtl = round(mid_net - sell_now_net)
        low_gain = round((low_net - sell_now_net) * body.quantity)
        high_gain = round((high_net - sell_now_net) * body.quantity)

    verdict_map = {
        "HOLD": "HOLD",
        "SELL": "SELL_NOW",
        "NOT_SURE": "NO_CLEAR_EDGE",
    }
    verdict = verdict_map[result["decision"]]
    beat_pct = result.get("beat_cost_pct")
    if body.storage_id == "none":
        confidence = "high"
        reason_key = "advice.sell_no_storage"
    elif verdict == "HOLD":
        confidence = "high" if (beat_pct is not None and beat_pct >= 45.0) else "medium"
        reason_key = "advice.hold_rebound"
    elif verdict == "SELL_NOW":
        confidence = "medium"
        reason_key = "advice.sell_now"
    else:
        confidence = "low"
        reason_key = "advice.uncertain"

    return ApiAdviceResponse(
        verdict=verdict,  # type: ignore[arg-type]
        best_day=best_day,
        expected_gain_per_quintal=gain_per_qtl,
        total_gain=round(gain_per_qtl * body.quantity),
        range_low=low_gain,
        range_high=high_gain,
        confidence=confidence,  # type: ignore[arg-type]
        reason_key=reason_key,
        alternative="cold" if body.storage_id == "ventilated" and verdict == "SELL_NOW" else None,
    )


@app.get("/api/reliability", response_model=ApiReliabilityResponse)
def get_api_reliability(
    request: Request,
    mandi: str = Query(..., min_length=1),
    crop: str = Query(default="potato"),
) -> ApiReliabilityResponse:
    _validate_crop_or_422(crop)
    mandi_key = _resolve_mandi_or_404(mandi)
    clean_dir = _get_clean_dir(request)
    df = _load_mandi_df_or_503(mandi_key, clean_dir)
    if df.empty:
        raise HTTPException(status_code=404, detail=f"No price data found for {mandi_key}.")

    price_by_date: dict[date, float] = {
        row_date: float(row_price)
        for row_date, row_price in zip(df["date"], df["modal_price"])
    }
    latest_date: date = df["date"].iloc[-1]
    test_start = max(df["date"].iloc[0], latest_date - timedelta(days=180))
    eval_dates = [d for d in df["date"] if d >= test_start]

    horizons: list[ApiHorizonReliability] = []
    for h in (7, 14):
        model_errs: list[float] = []
        persist_errs: list[float] = []
        seasonal_errs: list[float] = []
        covered = 0

        changes = outlook.compute_price_pair_changes(df, horizon=h, as_of=test_start)
        if changes:
            q10, q50, q90 = np.percentile(changes, [10.0, 50.0, 90.0])
        else:
            q10, q50, q90 = -0.05, 0.0, 0.05

        for d in eval_dates:
            target = d + timedelta(days=h)
            if target not in price_by_date:
                continue
            actual = price_by_date[target]
            current = price_by_date[d]
            pred_low = current * (1.0 + float(q10))
            pred_mid = current * (1.0 + float(q50))
            pred_high = current * (1.0 + float(q90))
            seasonal_day = target - timedelta(days=365)
            seasonal_pred = price_by_date.get(seasonal_day, current)

            model_errs.append(abs(actual - pred_mid))
            persist_errs.append(abs(actual - current))
            seasonal_errs.append(abs(actual - seasonal_pred))
            if pred_low <= actual <= pred_high:
                covered += 1

        n = len(model_errs)
        horizons.append(
            ApiHorizonReliability(
                days=h,
                model_mae=round(sum(model_errs) / n, 1) if n else 0.0,
                persistence_mae=round(sum(persist_errs) / n, 1) if n else 0.0,
                seasonal_naive_mae=round(sum(seasonal_errs) / n, 1) if n else 0.0,
                coverage_80=round(covered / n, 2) if n else 0.8,
            )
        )

    return ApiReliabilityResponse(
        horizons=horizons,
        test_period=ApiTestPeriod(start=test_start.isoformat(), end=latest_date.isoformat()),
        method="rolling_origin_backtest",
    )
