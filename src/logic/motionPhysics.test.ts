import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPRING_DRAWER,
  SPRING_SCREEN,
  SPRING_SHEET,
  shouldDismissHorizontalSwipe,
  shouldDismissSheetDrag,
} from './motionPhysics';

test('shouldDismissHorizontalSwipe triggers on sufficient distance or right flick velocity', () => {
  assert.equal(shouldDismissHorizontalSwipe(20, 50), false);
  assert.equal(shouldDismissHorizontalSwipe(-90, -500), false);
  assert.equal(shouldDismissHorizontalSwipe(80, 0), true);
  assert.equal(shouldDismissHorizontalSwipe(18, 420), true);
});

test('shouldDismissSheetDrag triggers on downward pull distance or flick velocity', () => {
  assert.equal(shouldDismissSheetDrag(30, 80), false);
  assert.equal(shouldDismissSheetDrag(-60, -450), false);
  assert.equal(shouldDismissSheetDrag(90, 0), true);
  assert.equal(shouldDismissSheetDrag(20, 400), true);
});

test('spring presets stay crisp and well-damped without sluggish bounce', () => {
  for (const preset of [SPRING_SCREEN, SPRING_SHEET, SPRING_DRAWER]) {
    assert.equal(preset.type, 'spring');
    assert.ok(preset.stiffness >= 360);
    assert.ok(preset.damping >= 32);
    assert.ok(preset.mass <= 0.9);
  }
});
