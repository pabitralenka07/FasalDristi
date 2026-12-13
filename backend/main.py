"""FastAPI server for Fasal Drishti empirical potato price advisor."""

from __future__ import annotations

import importlib.util
import sys
import types
from datetime import date, timedelta
from pathlib import Path

# Support launching directly as `main:app` when `backend/` is the service root (e.g., Vercel Services).
if __package__ in (None, "") and "backend" not in sys.modules and importlib.util.find_spec("backend") is None:
    _backend_pkg = types.ModuleType("backend")
    _backend_pkg.__path__ = [str(Path(__file__).resolve().parent)]
    sys.modules["backend"] = _backend_pkg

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

app = FastAPI(title="Fasal Drishti API", version="1.0.0")
app.state.clean_dir = config.CLEAN_DATA_DIR

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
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
