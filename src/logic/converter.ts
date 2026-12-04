import { CONVERTER_CATEGORIES } from '../data/units';
import { ConverterCategory, UnitDef } from '../types/calculator';

export function convertValue(
  value: number,
  category: ConverterCategory,
  fromUnitId: string,
  toUnitId: string,
  customRates?: Record<string, number>,
): number {
  if (!Number.isFinite(value)) return 0;
  if (fromUnitId === toUnitId) return value;

  if (category === 'TEMP') {
    let celsius = value;
    if (fromUnitId === 'F') celsius = (value - 32) * (5 / 9);
    else if (fromUnitId === 'K') celsius = value - 273.15;

    if (toUnitId === 'C') return celsius;
    if (toUnitId === 'F') return celsius * (9 / 5) + 32;
    if (toUnitId === 'K') return celsius + 273.15;
    return celsius;
  }

  const catConfig = CONVERTER_CATEGORIES.find((c) => c.id === category);
  if (!catConfig) return value;

  const fromUnit = catConfig.units.find((u) => u.id === fromUnitId);
  const toUnit = catConfig.units.find((u) => u.id === toUnitId);
  if (!fromUnit || !toUnit) return value;

  if (category === 'CURRENCY' && customRates) {
    // customRates stores 1 USD -> X unit
    const fromRate = customRates[fromUnit.id] ?? 1 / fromUnit.toBase;
    const toRate = customRates[toUnit.id] ?? 1 / toUnit.toBase;
    const inUsd = value / fromRate;
    return inUsd * toRate;
  }

  const inBase = value * fromUnit.toBase;
  return inBase / toUnit.toBase;
}

export function formatConvertedOutput(val: number, isCurrency: boolean): string {
  if (!Number.isFinite(val)) return '0';
  if (Object.is(val, -0) || Math.abs(val) < 1e-15) return '0';

  if (isCurrency) {
    const fixed = Math.abs(val) >= 0.01 ? val.toFixed(2) : val.toFixed(4);
    const num = Number(fixed);
    if (Number.isInteger(num)) {
      return num.toLocaleString('en-US');
    }
    const [intPart, decPart] = fixed.split('.');
    const formattedInt = Number(intPart).toLocaleString('en-US');
    return `${formattedInt}.${decPart}`;
  }

  const abs = Math.abs(val);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return val.toExponential(6).replace(/\.?0+e/, 'e');
  }

  const rounded = Number(val.toPrecision(12));
  const str = String(rounded);
  const [intPart, decPart] = str.split('.');
  const isNeg = intPart.startsWith('-');
  const unsignedInt = isNeg ? intPart.slice(1) : intPart;
  const formattedInt = unsignedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${formattedInt}${decPart ? '.' + decPart : ''}`;
}

export function formatUnitRateLine(
  category: ConverterCategory,
  fromUnit: UnitDef,
  toUnit: UnitDef,
  customRates?: Record<string, number>,
): string {
  const oneConverted = convertValue(1, category, fromUnit.id, toUnit.id, customRates);
  if (category === 'CURRENCY') {
    const rate = oneConverted >= 0.01 ? oneConverted.toFixed(2) : oneConverted.toFixed(4);
    return `1 ${fromUnit.code} = ${rate} ${toUnit.code}`;
  }
  const rounded = Number(oneConverted.toPrecision(14));
  return `1 ${fromUnit.symbol || fromUnit.code.toLowerCase()} = ${rounded} ${toUnit.symbol || toUnit.code.toLowerCase()}`;
}
