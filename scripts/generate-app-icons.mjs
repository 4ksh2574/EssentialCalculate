import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { APP_ICON_REGISTRY, buildAppIconSvgMarkup } from '../src/data/appIconsRegistry.js';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

for (const entry of APP_ICON_REGISTRY) {
  const squircleSvg = buildAppIconSvgMarkup(entry.id, 512, 'squircle');
  const maskableSvg = buildAppIconSvgMarkup(entry.id, 512, 'maskable');

  fs.writeFileSync(path.join(outDir, `${entry.id}.svg`), squircleSvg, 'utf8');

  const squircleBuf = Buffer.from(squircleSvg, 'utf8');
  const maskableBuf = Buffer.from(maskableSvg, 'utf8');

  await sharp(squircleBuf).resize(180, 180).png().toFile(path.join(outDir, `${entry.id}-180.png`));
  await sharp(squircleBuf).resize(192, 192).png().toFile(path.join(outDir, `${entry.id}-192.png`));
  await sharp(squircleBuf).resize(512, 512).png().toFile(path.join(outDir, `${entry.id}-512.png`));
  await sharp(maskableBuf)
    .resize(512, 512)
    .png()
    .toFile(path.join(outDir, `${entry.id}-maskable-512.png`));
}

console.log(`Generated static SVG & PNG PWA/launcher icon assets for ${APP_ICON_REGISTRY.length} icons in public/icons/`);
