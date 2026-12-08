import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SKINS } from '../data/skins';
import {
  buildWebAppManifest,
  computeDisplayTiltEffect,
  generateAppIconSvg,
  getClockAngles,
  getMaterialSoundProfile,
  getSkinSoundProfile,
  parseLaunchMode,
} from './themeEffects';
import { bumpPatchVersion, parseSemVer, toAndroidVersionCode } from './version';
import { AppIconId } from '../types/calculator';

test('getClockAngles calculates exact continuous hour, minute, and second angles', () => {
  // 03:15:30.500
  const sample = new Date(2026, 0, 1, 3, 15, 30, 500);
  const angles = getClockAngles(sample);
  assert.equal(angles.secondDeg, 183);
  assert.ok(Math.abs(angles.minuteDeg - 93.05) < 0.05);
  assert.ok(Math.abs(angles.hourDeg - 97.75) < 0.05);

  // Midnight 00:00:00
  const midnight = new Date(2026, 0, 1, 0, 0, 0, 0);
  const zeroAngles = getClockAngles(midnight);
  assert.equal(zeroAngles.secondDeg, 0);
  assert.equal(zeroAngles.minuteDeg, 0);
  assert.equal(zeroAngles.hourDeg, 0);
});

test('parseLaunchMode handles quick tile, converter deep link, autostart, and skin query params', () => {
  const quick = parseLaunchMode('?quick=1');
  assert.equal(quick.quickTile, true);
  assert.equal(quick.autostart, true);
  assert.equal(quick.initialScreen, 'calculator');

  const conv = parseLaunchMode('?view=converter&skin=reckoning');
  assert.equal(conv.initialScreen, 'converter');
  assert.equal(conv.skinOverride, 'reckoning');

  const vice = parseLaunchMode('?skin=vice6');
  assert.equal(vice.skinOverride, 'vice6');

  const invalidSkin = parseLaunchMode('?skin=nonexistent');
  assert.equal(invalidSkin.skinOverride, null);
});

test('generateAppIconSvg outputs valid SVG markup for all 15 app icons including Material 3, calculator, and kawaii variants', () => {
  const ids: AppIconId[] = [
    'operators',
    'm3-tonal',
    'calc-3d',
    'calc-flat',
    'calc-dark',
    'calc-cyan',
    'classic',
    'keypad',
    'plus',
    'plus-minus',
    'percent',
    'root',
    'ruler',
    'duck-calc',
    'puppy-calc',
  ];
  for (const id of ids) {
    const svg = generateAppIconSvg(id);
    assert.ok(svg.startsWith('<svg '), `Expected <svg> for ${id}`);
    assert.ok(svg.endsWith('</svg>'), `Expected </svg> for ${id}`);
  }
});

test('buildWebAppManifest outputs valid PWA metadata with <= 12 char short_name and Quick Tile shortcut', () => {
  const manifest = buildWebAppManifest({
    baseUrl: '/EssentialCalculate',
    skin: ALL_SKINS.reckoning,
    appIcon: 'operators',
    svgUrl: 'data:image/svg+xml;utf8,mock',
    png192Url: 'data:image/png;base64,mock192',
    png512Url: 'data:image/png;base64,mock512',
  });
  assert.equal(manifest.start_url, '/EssentialCalculate/');
  assert.equal(manifest.display, 'fullscreen');
  assert.deepEqual(manifest.display_override, ['fullscreen', 'standalone']);
  assert.equal(manifest.orientation, 'portrait');
  assert.ok(manifest.short_name.length <= 12);
  assert.equal(manifest.theme_color, ALL_SKINS.reckoning.canvasBg);
  assert.equal(manifest.shortcuts[0].url, '/EssentialCalculate/?quick=1');
  assert.equal(manifest.icons.length, 4);
});

test('skin and material sound profile helpers resolve Vice VI, Reckoning, Mirage, and default pop fallback', () => {
  assert.equal(getSkinSoundProfile('vice6'), 'vice6');
  assert.equal(getSkinSoundProfile('reckoning'), 'reckoning');
  assert.equal(getSkinSoundProfile('mirage'), 'mirage');
  assert.equal(getSkinSoundProfile('marigold'), null);
  assert.equal(getMaterialSoundProfile('default'), 'pop');
});

test('version auto-bump advances patch by 1 and computes monotonic Android versionCode', () => {
  assert.deepEqual(parseSemVer('v1.0.1'), { major: 1, minor: 0, patch: 1 });
  assert.equal(bumpPatchVersion('1.0.0'), '1.0.1');
  assert.equal(bumpPatchVersion('1.0.1'), '1.0.2');
  assert.equal(bumpPatchVersion('1.0.9'), '1.0.10');
  assert.equal(toAndroidVersionCode('1.0.1'), 10001);
  assert.equal(toAndroidVersionCode('1.0.2'), 10002);
  assert.ok(toAndroidVersionCode('1.0.2') > toAndroidVersionCode('1.0.1'));
});

test('computeDisplayTiltEffect produces gentle clamped 3D angles and anchored shadow parallax', () => {
  const rightDown = computeDisplayTiltEffect({
    normX: 1,
    normY: 1,
    isTilting: true,
    liteEffectsMode: false,
    baseShadowDx: 3.6,
    baseShadowDy: 4.4,
  });
  assert.equal(rightDown.rotateXDeg, -7.5);
  assert.equal(rightDown.rotateYDeg, 8.5);
  assert.equal(rightDown.scale, 1.015);
  assert.ok(rightDown.shadowDx >= 1.0 && rightDown.shadowDx <= 6.0);
  assert.ok(rightDown.shadowDy >= 2.0 && rightDown.shadowDy <= 7.0);

  // Even extreme out-of-range inputs are clamped safely to [-1, 1]
  const clamped = computeDisplayTiltEffect({
    normX: 25,
    normY: -25,
    isTilting: true,
    liteEffectsMode: false,
    baseShadowDx: 3.6,
    baseShadowDy: 4.4,
  });
  assert.equal(clamped.rotateXDeg, 7.5);
  assert.equal(clamped.rotateYDeg, 8.5);

  const lite = computeDisplayTiltEffect({
    normX: 0.8,
    normY: -0.6,
    isTilting: true,
    liteEffectsMode: true,
    baseShadowDx: 3.6,
    baseShadowDy: 4.4,
  });
  assert.equal(lite.rotateXDeg, 0);
  assert.equal(lite.rotateYDeg, 0);
  assert.equal(lite.transform, 'none');
  assert.equal(lite.shadowDx, 3.6);
});
