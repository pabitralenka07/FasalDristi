"""Pydantic request and response models for the Fasal Drishti API."""

from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

StorageLiteral = Literal["none", "home", "cold"]
UnitLiteral = Literal["qtl", "kg"]
LanguageLiteral = Literal["en", "or"]
DecisionLiteral = Literal["SELL", "HOLD", "NOT_SURE"]


class AdviseRequest(BaseModel):
    mandi: str = Field(..., min_length=1)
    storage: StorageLiteral
    quantity_qtl: float = Field(..., gt=0)
    rent_per_qtl_week: float | None = Field(default=None, ge=0)
    transport_per_qtl: float = Field(default=0.0, ge=0)
    as_of: date | None = None
    unit: UnitLiteral = "qtl"
    crop: str = "potato"
    lang: LanguageLiteral = "en"


class RangeHorizon(BaseModel):
    days: int
    low: float
    mid: float
    high: float
    break_even_pct: float | None = None
    beat_cost_pct: float | None = None


class AssumptionItem(BaseModel):
    value: float
    label: str


class AssumptionsBlock(BaseModel):
    spoilage_7d_pct: AssumptionItem
    spoilage_14d_pct: AssumptionItem
    rent_per_qtl_week: AssumptionItem
    transport_per_qtl: AssumptionItem
    hold_threshold_pct: AssumptionItem
    sell_threshold_pct: AssumptionItem


class AdviseResponse(BaseModel):
    decision: DecisionLiteral
    reason: str
    days: int
    latest_price: float | None
    data_date: str | None
    break_even_pct: float | None
    beat_cost_pct: float | None
    ranges: list[RangeHorizon]
    sell_now_total: int | None
    hold_total_low: int | None
    assumptions: AssumptionsBlock
    message: str
    message_en: str
    message_or: str
    is_sample: bool = False


class MandiInfo(BaseModel):
    id: str
    name: str
    district: str
    first_date: str | None
    last_date: str | None


class MandisResponse(BaseModel):
    mandis: list[MandiInfo]
    is_sample: bool = False


class HistoryPoint(BaseModel):
    date: str
    modal_price: float


class HistoryResponse(BaseModel):
    mandi: str
    as_of: str
    unit: str
    prices: list[HistoryPoint]
    is_sample: bool = False


class ActualDayPoint(BaseModel):
    date: str
    modal_price: float | None


class ActualResponse(BaseModel):
    mandi: str
    as_of: str
    unit: str
    day_7: ActualDayPoint
    day_14: ActualDayPoint
    is_sample: bool = False


class ErrorResponse(BaseModel):
    error: str


RoleLiteral = Literal["admin", "user"]


class LoginRequest(BaseModel):
    phone: str
    password: str


class LoginResponse(BaseModel):
    token: str
    role: RoleLiteral
    expires_in: int


class MeResponse(BaseModel):
    role: RoleLiteral


class LogoutResponse(BaseModel):
    status: str


class AdminPingResponse(BaseModel):
    status: str
    role: RoleLiteral


class SendRequest(BaseModel):
    phone: str = Field(..., min_length=1)
    consent: bool
    advice: AdviseRequest


class SendResponse(BaseModel):
    status: Literal["accepted"] = "accepted"


StorageIdLiteral = Literal["none", "ventilated", "cold"]
ApiVerdictLiteral = Literal["HOLD", "SELL_NOW", "NO_CLEAR_EDGE"]
ConfidenceLiteral = Literal["high", "medium", "low"]


class ApiMandi(BaseModel):
    id: str
    name_en: str
    name_or: str
    district: str


class ApiHistoryPoint(BaseModel):
    date: str
    modal: float


class ApiForecastPoint(BaseModel):
    date: str
    p10: float
    p50: float
    p90: float


class ApiArrivalPoint(BaseModel):
    date: str
    tonnes: float


class ApiStorageDefault(BaseModel):
    id: StorageIdLiteral
    cost_per_quintal_per_day: float


class ApiForecastResponse(BaseModel):
    generated_at: str
    data_source: Literal["agmarknet", "mock"]
    history: list[ApiHistoryPoint]
    forecast: list[ApiForecastPoint]
    arrivals: list[ApiArrivalPoint] | None = None
    storage_defaults: list[ApiStorageDefault]


class ApiAdviceRequest(BaseModel):
    mandi: str = Field(..., min_length=1)
    crop: str = "potato"
    offer: float = Field(..., gt=0)
    quantity: float = Field(..., gt=0)
    storage_id: StorageIdLiteral
    storage_cost: float = Field(..., ge=0)
    price_gap: float = Field(default=0.0, ge=0)
    transport_cost: float = Field(default=0.0, ge=0)


class ApiAdviceResponse(BaseModel):
    verdict: ApiVerdictLiteral
    best_day: str
    expected_gain_per_quintal: float
    total_gain: float
    range_low: float
    range_high: float
    confidence: ConfidenceLiteral
    reason_key: str
    alternative: str | None = None


class ApiHorizonReliability(BaseModel):
    days: Literal[7, 14]
    model_mae: float
    persistence_mae: float
    seasonal_naive_mae: float
    coverage_80: float


class ApiTestPeriod(BaseModel):
    start: str
    end: str


class ApiReliabilityResponse(BaseModel):
    horizons: list[ApiHorizonReliability]
    test_period: ApiTestPeriod
    method: str
