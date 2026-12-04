import test from 'node:test';
import assert from 'node:assert/strict';
import { convertValue, formatConvertedOutput } from './converter';

test('currency conversion USD -> BDT matches 97,552 * 124.31', () => {
  const res = convertValue(97552, 'CURRENCY', 'USD', 'BDT');
  assert.equal(formatConvertedOutput(res, true), '12,126,852.23');
});

test('length conversion km -> mi', () => {
  const res = convertValue(1, 'LENGTH', 'km', 'mi');
  assert.ok(Math.abs(res - 0.62137119223733) < 1e-12);
});

test('temperature conversions C <-> F <-> K', () => {
  assert.equal(convertValue(0, 'TEMP', 'C', 'F'), 32);
  assert.equal(convertValue(100, 'TEMP', 'C', 'F'), 212);
  assert.equal(convertValue(-40, 'TEMP', 'C', 'F'), -40);
  assert.equal(convertValue(0, 'TEMP', 'C', 'K'), 273.15);
});

test('data and energy conversions', () => {
  assert.equal(convertValue(1, 'DATA', 'GB', 'MB'), 1000);
  assert.ok(Math.abs(convertValue(1, 'ENERGY', 'kcal', 'kJ') - 4.184) < 1e-9);
});
