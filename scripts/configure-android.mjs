import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { APP_ICON_REGISTRY, buildAppIconSvgMarkup } from '../src/data/appIconsRegistry.js';
import {
  buildMainActivityJava,
  patchAndroidColors,
  patchAndroidManifest,
  patchAndroidStyles,
} from './androidConfigHelpers.mjs';

const version = process.env.APP_VERSION || '1.0.7';
const versionCode = process.env.ANDROID_VERSION_CODE || '10007';
const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');

if (!fs.existsSync(androidDir)) {
  console.error('android/ directory does not exist yet');
  process.exit(1);
}

const EXPECTED_APP_ID = 'com.axo.essentialcalculate';
const DEFAULT_ICON_ID = 'operators';

// 1. Write ephemeral CI keystore.properties when persistent-signing.keystore exists
const persistentKeystorePath = path.join(androidDir, 'app', 'persistent-signing.keystore');
const hasPersistentKeystore = fs.existsSync(persistentKeystorePath);
if (hasPersistentKeystore) {
  const storePassword = process.env.ANDROID_KEYSTORE_PASSWORD || 'android';
  const keyAlias = process.env.ANDROID_KEY_ALIAS || 'androiddebugkey';
  const keyPassword = process.env.ANDROID_KEY_PASSWORD || storePassword;
  const propsLines = [
    'storeFile=persistent-signing.keystore',
    `storePassword=${storePassword}`,
    `keyAlias=${keyAlias}`,
    `keyPassword=${keyPassword}`,
    '',
  ];
  fs.writeFileSync(path.join(androidDir, 'keystore.properties'), propsLines.join('\n'), 'utf8');
  console.log('Configured persistent Android APK signing properties');
}

// 2. Update android/app/build.gradle versionCode, versionName, applicationId, and persistent signingConfigs
const gradlePath = path.join(androidDir, 'app', 'build.gradle');
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');

  if (!/\bversionCode(?:\s*=|\s+)\d+/.test(gradle)) {
    throw new Error('Could not locate versionCode in android/app/build.gradle');
  }
  gradle = gradle.replace(/\bversionCode(?:\s*=|\s+)\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/\bversionName(?:\s*=|\s+)["'][^"']*["']/, `versionName "${version}"`);
  gradle = gradle.replace(
    /\bapplicationId(?:\s*=|\s+)["'][^"']*["']/,
    `applicationId "${EXPECTED_APP_ID}"`,
  );

  if (hasPersistentKeystore && !gradle.includes('signingConfigs.persistent')) {
    const signingHelper = `
def persistentKeystorePropsFile = rootProject.file("keystore.properties")
def persistentKeystoreProps = new Properties()
if (persistentKeystorePropsFile.exists()) {
    persistentKeystorePropsFile.withInputStream { stream ->
        persistentKeystoreProps.load(stream)
    }
}
`;
    gradle = gradle.replace(/(android\s*\{)/, `${signingHelper}\n$1
    signingConfigs {
        persistent {
            if (persistentKeystoreProps.containsKey('storeFile')) {
                storeFile file(persistentKeystoreProps.getProperty('storeFile'))
                storePassword persistentKeystoreProps.getProperty('storePassword')
                keyAlias persistentKeystoreProps.getProperty('keyAlias')
                keyPassword persistentKeystoreProps.getProperty('keyPassword')
            }
        }
    }`);

    if (/buildTypes\s*\{[\s\S]*?debug\s*\{/.test(gradle)) {
      gradle = gradle.replace(
        /(buildTypes\s*\{[\s\S]*?debug\s*\{)/,
        `$1\n            signingConfig signingConfigs.persistent`,
      );
    } else {
      gradle = gradle.replace(
        /(buildTypes\s*\{)/,
        `$1\n        debug {\n            signingConfig signingConfigs.persistent\n        }`,
      );
    }

    gradle = gradle.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{)/,
      `$1\n            signingConfig signingConfigs.persistent`,
    );
  }

  fs.writeFileSync(gradlePath, gradle, 'utf8');
  console.log(
    `Updated build.gradle -> appId=${EXPECTED_APP_ID}, versionCode=${versionCode}, versionName=${version}`,
  );
}

// 3. Generate native Android mipmap icons (legacy squircle, round circular, adaptive fg/bg, v26 xml)
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
const DENSITIES = [
  { folder: 'mipmap-mdpi', legacy: 48, adaptive: 108 },
  { folder: 'mipmap-hdpi', legacy: 72, adaptive: 162 },
  { folder: 'mipmap-xhdpi', legacy: 96, adaptive: 216 },
  { folder: 'mipmap-xxhdpi', legacy: 144, adaptive: 324 },
  { folder: 'mipmap-xxxhdpi', legacy: 192, adaptive: 432 },
];

const roundMasks = new Map();
function getRoundMaskSvg(size) {
  if (!roundMasks.has(size)) {
    const r = size / 2;
    roundMasks.set(
      size,
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`,
        'utf8',
      ),
    );
  }
  return roundMasks.get(size);
}

const anyDpiDir = path.join(resDir, 'mipmap-anydpi-v26');
fs.mkdirSync(anyDpiDir, { recursive: true });

for (const entry of APP_ICON_REGISTRY) {
  const squircleBuf = Buffer.from(buildAppIconSvgMarkup(entry.id, 512, 'squircle'), 'utf8');
  const maskableBuf = Buffer.from(buildAppIconSvgMarkup(entry.id, 512, 'maskable'), 'utf8');
  const fgBuf = Buffer.from(buildAppIconSvgMarkup(entry.id, 432, 'foreground'), 'utf8');
  const bgBuf = Buffer.from(buildAppIconSvgMarkup(entry.id, 432, 'background'), 'utf8');

  const slug = entry.androidSlug;

  for (const d of DENSITIES) {
    const dir = path.join(resDir, d.folder);
    fs.mkdirSync(dir, { recursive: true });

    const legacyPng = await sharp(squircleBuf).resize(d.legacy, d.legacy).png().toBuffer();
    const roundPng = await sharp(maskableBuf)
      .resize(d.legacy, d.legacy)
      .composite([{ input: getRoundMaskSvg(d.legacy), blend: 'dest-in' }])
      .png()
      .toBuffer();
    const fgPng = await sharp(fgBuf).resize(d.adaptive, d.adaptive).png().toBuffer();
    const bgPng = await sharp(bgBuf).resize(d.adaptive, d.adaptive).png().toBuffer();

    fs.writeFileSync(path.join(dir, `ic_launcher_${slug}.png`), legacyPng);
    fs.writeFileSync(path.join(dir, `ic_launcher_${slug}_round.png`), roundPng);
    fs.writeFileSync(path.join(dir, `ic_launcher_${slug}_foreground.png`), fgPng);
    fs.writeFileSync(path.join(dir, `ic_launcher_${slug}_background.png`), bgPng);

    if (entry.id === DEFAULT_ICON_ID) {
      fs.writeFileSync(path.join(dir, 'ic_launcher.png'), legacyPng);
      fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), roundPng);
      fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), fgPng);
      fs.writeFileSync(path.join(dir, 'ic_launcher_background.png'), bgPng);
    }
  }

  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_${slug}_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_${slug}_foreground"/>
</adaptive-icon>
`;
  fs.writeFileSync(path.join(anyDpiDir, `ic_launcher_${slug}.xml`), adaptiveXml, 'utf8');
  fs.writeFileSync(path.join(anyDpiDir, `ic_launcher_${slug}_round.xml`), adaptiveXml, 'utf8');

  if (entry.id === DEFAULT_ICON_ID) {
    const defaultAdaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
    fs.writeFileSync(path.join(anyDpiDir, 'ic_launcher.xml'), defaultAdaptiveXml, 'utf8');
    fs.writeFileSync(path.join(anyDpiDir, 'ic_launcher_round.xml'), defaultAdaptiveXml, 'utf8');
  }
}
console.log(`Generated Android adaptive/legacy launcher mipmaps for ${APP_ICON_REGISTRY.length} icons`);

// 4. Patch AndroidManifest.xml cleanly:
//    - Scoped legacy external storage permission
//    - Strip MAIN/LAUNCHER from MainActivity (keeping exported="true")
//    - Inject <activity-alias> entries for all switchable launcher icons
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  const currentManifest = fs.readFileSync(manifestPath, 'utf8');
  const { manifest, targetActivity } = patchAndroidManifest(currentManifest, {
    appIconRegistry: APP_ICON_REGISTRY,
    defaultIconId: DEFAULT_ICON_ID,
  });
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log(
    `Updated AndroidManifest.xml -> portrait locked, targetActivity=${targetActivity}, aliases=${APP_ICON_REGISTRY.length}`,
  );
}

// 5. Patch MainActivity.java:
//    - strict portrait orientation lock
//    - one-time edge-to-edge & cutout setup in onCreate + transient bar hiding only on focus changes
//    - dark/light canvas color on DecorView & WebView before first HTML paint
//    - native APK DownloadListener
//    - EssentialWallpaperBridge (Android 12+ Material You accent + dark mode sync)
//    - EssentialLauncherBridge (runtime launcher alias switcher + getter, no-op when unchanged)
function findFiles(dir, filename) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findFiles(full, filename));
    } else if (entry.name === filename) {
      results.push(full);
    }
  }
  return results;
}

const mainActivities = findFiles(path.join(androidDir, 'app', 'src', 'main', 'java'), 'MainActivity.java');
for (const activityPath of mainActivities) {
  const current = fs.readFileSync(activityPath, 'utf8');
  const pkgMatch = current.match(/^package\s+([^;]+);/m);
  const packageName = pkgMatch ? pkgMatch[1] : EXPECTED_APP_ID;

  const patchedMainActivity = buildMainActivityJava({
    packageName,
    defaultIconId: DEFAULT_ICON_ID,
    appIconRegistry: APP_ICON_REGISTRY,
  });
  fs.writeFileSync(activityPath, patchedMainActivity, 'utf8');
  console.log(`Patched MainActivity.java with portrait lock, anti-flicker window setup & bridges`);
}

// 6. Write day/night canvas background colors & patch styles.xml for both NoActionBar and NoActionBarLaunch
const valuesDir = path.join(resDir, 'values');
const nightValuesDir = path.join(resDir, 'values-night');
fs.mkdirSync(valuesDir, { recursive: true });
fs.mkdirSync(nightValuesDir, { recursive: true });

const lightColorsPath = path.join(valuesDir, 'colors.xml');
const existingLightColors = fs.existsSync(lightColorsPath)
  ? fs.readFileSync(lightColorsPath, 'utf8')
  : '';
fs.writeFileSync(lightColorsPath, patchAndroidColors(existingLightColors, '#EEF2F7'), 'utf8');

const nightColorsPath = path.join(nightValuesDir, 'colors.xml');
const existingNightColors = fs.existsSync(nightColorsPath)
  ? fs.readFileSync(nightColorsPath, 'utf8')
  : '';
fs.writeFileSync(nightColorsPath, patchAndroidColors(existingNightColors, '#151515'), 'utf8');

const stylesPath = path.join(valuesDir, 'styles.xml');
if (fs.existsSync(stylesPath)) {
  const styles = fs.readFileSync(stylesPath, 'utf8');
  fs.writeFileSync(stylesPath, patchAndroidStyles(styles), 'utf8');
  console.log('Patched styles.xml (NoActionBar & NoActionBarLaunch) for flicker-free cold launch');
}
