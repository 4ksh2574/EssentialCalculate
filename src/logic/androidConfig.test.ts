import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_ICON_REGISTRY } from '../data/appIconsRegistry.js';
import {
  buildMainActivityJava,
  patchAndroidColors,
  patchAndroidManifest,
  patchAndroidStyles,
} from '../../scripts/androidConfigHelpers.mjs';

const SAMPLE_CAPACITOR_MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name">
        <activity
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation"
            android:name=".MainActivity"
            android:label="@string/title_activity_main"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:launchMode="singleTask"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

const SAMPLE_STYLES_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
`;

test('patchAndroidManifest locks MainActivity strictly to portrait and stays idempotent', () => {
  const first = patchAndroidManifest(SAMPLE_CAPACITOR_MANIFEST, {
    appIconRegistry: APP_ICON_REGISTRY,
    defaultIconId: 'operators',
  });

  assert.equal(first.targetActivity, '.MainActivity');
  assert.match(first.manifest, /<activity\b[^>]*android:name="\.MainActivity"[^>]*android:screenOrientation="portrait"/);
  assert.match(first.manifest, /<activity\b[^>]*android:exported="true"/);
  const mainActivityBlock = first.manifest.match(
    /<activity\b[^>]*android:name="\.MainActivity"[^>]*>[\s\S]*?<\/activity>/,
  )?.[0];
  assert.ok(mainActivityBlock);
  assert.doesNotMatch(mainActivityBlock, /LAUNCHER/);

  // Re-run with existing landscape attribute to verify replacement and no duplicate aliases
  const mutatedLandscape = first.manifest.replace(
    'android:screenOrientation="portrait"',
    'android:screenOrientation="fullSensor"',
  );
  const second = patchAndroidManifest(mutatedLandscape, {
    appIconRegistry: APP_ICON_REGISTRY,
    defaultIconId: 'operators',
  });

  assert.match(second.manifest, /android:screenOrientation="portrait"/);
  assert.doesNotMatch(second.manifest, /fullSensor/);
  const aliasMatches = second.manifest.match(/<activity-alias\b/g) ?? [];
  assert.equal(aliasMatches.length, APP_ICON_REGISTRY.length);
});

test('patchAndroidStyles matches fullscreen, cutout, and background across NoActionBar and NoActionBarLaunch', () => {
  const patched = patchAndroidStyles(SAMPLE_STYLES_XML);

  const noActionBarBlock = patched.match(
    /<style name="AppTheme\.NoActionBar"[^>]*>([\s\S]*?)<\/style>/,
  )?.[1];
  const launchBlock = patched.match(
    /<style name="AppTheme\.NoActionBarLaunch"[^>]*>([\s\S]*?)<\/style>/,
  )?.[1];

  assert.ok(noActionBarBlock);
  assert.ok(launchBlock);

  for (const block of [noActionBarBlock, launchBlock]) {
    assert.match(block, /<item name="android:windowFullscreen">true<\/item>/);
    assert.match(block, /<item name="android:windowTranslucentNavigation">true<\/item>/);
    assert.match(block, /<item name="android:windowLayoutInDisplayCutoutMode">shortEdges<\/item>/);
    assert.match(block, /<item name="android:windowBackground">@color\/essential_canvas_bg<\/item>/);
  }

  // Idempotent when executed twice
  const repatched = patchAndroidStyles(patched);
  assert.equal(repatched, patched);
});

test('patchAndroidColors preserves existing colors and adds essential_canvas_bg', () => {
  const existing = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="colorPrimary">#3F51B5</color>\n</resources>\n`;
  const light = patchAndroidColors(existing, '#EEF2F7');
  assert.match(light, /<color name="colorPrimary">#3F51B5<\/color>/);
  assert.match(light, /<color name="essential_canvas_bg">#EEF2F7<\/color>/);

  const night = patchAndroidColors('', '#151515');
  assert.match(night, /<color name="essential_canvas_bg">#151515<\/color>/);
});

test('buildMainActivityJava locks portrait, avoids focus relayout flicker, sets canvas color, and short-circuits icon sync', () => {
  const java = buildMainActivityJava({
    packageName: 'com.axo.essentialcalculate',
    defaultIconId: 'operators',
    appIconRegistry: APP_ICON_REGISTRY,
  });

  assert.match(java, /import android\.content\.pm\.ActivityInfo;/);
  assert.match(java, /setRequestedOrientation\(ActivityInfo\.SCREEN_ORIENTATION_PORTRAIT\)/);
  assert.match(java, /webView\.setBackgroundColor\(resolveInitialCanvasColor\(\)\)/);
  assert.match(java, /if \(iconId\.equals\(getLauncherIcon\(\)\)\) \{\s*return "ok";/);

  const onWindowFocusBody = java.match(
    /public void onWindowFocusChanged\(boolean hasFocus\) \{([\s\S]*?)\n    \}/,
  )?.[1];
  assert.ok(onWindowFocusBody);
  assert.match(onWindowFocusBody, /hideSystemBars\(\)/);
  assert.doesNotMatch(onWindowFocusBody, /setDecorFitsSystemWindows|setAttributes/);
});
