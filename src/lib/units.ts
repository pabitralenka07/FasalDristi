import type { Unit } from '../types/advisor';

export const KG_PER_QUINTAL = 100;

function roundToPrecision(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

export function quantityToQuintals(value: number, unit: Unit): number {
  if (!Number.isFinite(value)) return NaN;
  return unit === 'kg' ? roundToPrecision(value / KG_PER_QUINTAL, 4) : value;
}

export function quantityFromQuintals(qtl: number, unit: Unit): number {
  if (!Number.isFinite(qtl)) return NaN;
  return unit === 'kg' ? roundToPrecision(qtl * KG_PER_QUINTAL, 2) : roundToPrecision(qtl, 4);
}

export function convertQuantityBetweenUnits(value: number, from: Unit, to: Unit): number {
  if (from === to) return value;
  const qtl = quantityToQuintals(value, from);
  return quantityFromQuintals(qtl, to);
}

export function perUnitCostToPerQuintal(value: number, unit: Unit): number {
  if (!Number.isFinite(value)) return NaN;
  return unit === 'kg' ? roundToPrecision(value * KG_PER_QUINTAL, 2) : value;
}

export function perUnitCostFromPerQuintal(perQtl: number, unit: Unit): number {
  if (!Number.isFinite(perQtl)) return NaN;
  return unit === 'kg' ? roundToPrecision(perQtl / KG_PER_QUINTAL, 2) : roundToPrecision(perQtl, 2);
}

export function convertPerUnitBetweenUnits(value: number, from: Unit, to: Unit): number {
  if (from === to) return value;
  const perQtl = perUnitCostToPerQuintal(value, from);
  return perUnitCostFromPerQuintal(perQtl, to);
}

export function convertInputString(
  raw: string,
  kind: 'quantity' | 'cost',
  from: Unit,
  to: Unit
): string {
  if (from === to) return raw;
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return raw;

  if (kind === 'quantity') {
    const converted = convertQuantityBetweenUnits(num, from, to);
    return String(roundToPrecision(converted, to === 'kg' ? 2 : 4));
  }

  const converted = convertPerUnitBetweenUnits(num, from, to);
  if (to === 'kg') {
    return converted.toFixed(2);
  }
  return String(roundToPrecision(converted, 2));
}

export function formatPerUnitNumber(
  perQtl: number,
  unit: Unit,
  withCommas = true
): string {
  const value = perUnitCostFromPerQuintal(perQtl, unit);
  if (unit === 'kg') {
    return withCommas
      ? value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : value.toFixed(2);
  }
  const rounded = Math.round(value);
  return withCommas ? rounded.toLocaleString('en-IN') : String(rounded);
}

export function formatPerUnitRupees(
  perQtl: number | null | undefined,
  unit: Unit
): string {
  if (perQtl === null || perQtl === undefined || Number.isNaN(perQtl)) {
    return '—';
  }
  return '₹' + formatPerUnitNumber(perQtl, unit, true);
}

export function formatQuantityDisplay(qtl: number, unit: Unit): string {
  const val = quantityFromQuintals(qtl, unit);
  return val.toLocaleString('en-IN', {
    maximumFractionDigits: unit === 'kg' ? 0 : 2
  });
}
