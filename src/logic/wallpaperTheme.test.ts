import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDynaprintSkin,
  contrastRatio,
  extractSeedFromRgbaPixels,
} from './wallpaperTheme.ts';

test('buildDynaprintSkin produces adaptive Material 3 light & dark SYSTEM palettes with WCAG contrast', () => {
  const seeds = ['#2563EB', '#15803D', '#D9482B', '#9333EA', '#EAB308', '#6B7280'];

  for (const mode of ['light', 'dark'] as const) {
    for (const seed of seeds) {
      const skin = buildDynaprintSkin(seed, mode);
      assert.equal(skin.id, 'dynaprint');
      assert.equal(skin.name, 'SYSTEM');
      assert.equal(skin.isDark, mode === 'dark');

      const inkContrast = contrastRatio(skin.ink, skin.canvasBg);
      assert.ok(inkContrast >= 10, `Expected strong ${mode} ink contrast for ${seed}, got ${inkContrast}`);

      const accContrast = contrastRatio(skin.accent, skin.canvasBg);
      assert.ok(accContrast >= 4.0, `Expected crisp ${mode} accent contrast for ${seed}, got ${accContrast}`);

      const accTextContrast = contrastRatio(skin.accentText, skin.accent);
      assert.ok(
        accTextContrast >= 4.2,
        `Expected legible ${mode} accent text for ${seed}, got ${accTextContrast}`,
      );
    }
  }
});

test('extractSeedFromRgbaPixels identifies vibrant emerald wallpaper color over dark shadows', () => {
  const pixels = [
    12, 14, 12, 255,
    18, 20, 18, 255,
    240, 242, 240, 255,
    20, 180, 95, 255,
    24, 190, 102, 255,
    18, 175, 90, 255,
    22, 185, 98, 255,
  ];
  const seed = extractSeedFromRgbaPixels(pixels);
  const r = parseInt(seed.slice(1, 3), 16);
  const g = parseInt(seed.slice(3, 5), 16);
  const b = parseInt(seed.slice(5, 7), 16);
  assert.ok(g > r && g > b, `Expected emerald-dominant hex, got ${seed}`);
});
