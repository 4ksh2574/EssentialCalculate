import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { APP_ICON_REGISTRY, buildAppIconSvgMarkup } from '../src/data/appIconsRegistry.js';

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
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android.permission.WRITE_EXTERNAL_STORAGE')) {
    manifest = manifest.replace(
      /(<manifest[^>]*>)/,
      `$1\n    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />`,
    );
  }

  // Strip previously injected alias block if re-running idempotently
  manifest = manifest.replace(
    /\s*<!-- ESSENTIAL_LAUNCHER_ALIASES_START -->[\s\S]*?<!-- ESSENTIAL_LAUNCHER_ALIASES_END -->/g,
    '',
  );

  // Detect targetActivity attribute of MainActivity
  const activityNameMatch = manifest.match(
    /<activity[^>]*android:name="([^"]*MainActivity)"[^>]*>/,
  );
  const targetActivity = activityNameMatch ? activityNameMatch[1] : '.MainActivity';

  // Ensure MainActivity itself has exported="true" and no LAUNCHER intent-filter (so only active alias shows)
  manifest = manifest.replace(
    /(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>)([\s\S]*?)(<\/activity>)/,
    (_full, openTag, inner, closeTag) => {
      let updatedOpen = openTag;
      if (!/android:exported=/.test(updatedOpen)) {
        updatedOpen = updatedOpen.replace(/>$/, ' android:exported="true">');
      }
      const cleanedInner = inner.replace(
        /\s*<intent-filter>[\s\S]*?android\.intent\.category\.LAUNCHER[\s\S]*?<\/intent-filter>/g,
        '',
      );
      return `${updatedOpen}${cleanedInner}${closeTag}`;
    },
  );

  const aliasXmlLines = [
    '        <!-- ESSENTIAL_LAUNCHER_ALIASES_START -->',
    ...APP_ICON_REGISTRY.map((entry) => {
      const enabled = entry.id === DEFAULT_ICON_ID ? 'true' : 'false';
      return `        <activity-alias
            android:name="${entry.androidAlias}"
            android:enabled="${enabled}"
            android:exported="true"
            android:icon="@mipmap/ic_launcher_${entry.androidSlug}"
            android:roundIcon="@mipmap/ic_launcher_${entry.androidSlug}_round"
            android:label="@string/app_name"
            android:targetActivity="${targetActivity}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity-alias>`;
    }),
    '        <!-- ESSENTIAL_LAUNCHER_ALIASES_END -->',
  ].join('\n');

  manifest = manifest.replace(/(<\/application>)/, `${aliasXmlLines}\n    $1`);
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log(
    `Updated AndroidManifest.xml -> targetActivity=${targetActivity}, aliases=${APP_ICON_REGISTRY.length}`,
  );
}

// 5. Patch MainActivity.java:
//    - sticky-immersive fullscreen
//    - native APK DownloadListener
//    - EssentialWallpaperBridge (Android 12+ Material You accent + dark mode sync)
//    - EssentialLauncherBridge (runtime launcher alias switcher + getter)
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

const javaAliasEntries = APP_ICON_REGISTRY.map(
  (entry) => `        ICON_ALIASES.put("${entry.id}", "${entry.androidAlias}");`,
).join('\n');

const mainActivities = findFiles(path.join(androidDir, 'app', 'src', 'main', 'java'), 'MainActivity.java');
for (const activityPath of mainActivities) {
  const current = fs.readFileSync(activityPath, 'utf8');
  const pkgMatch = current.match(/^package\s+([^;]+);/m);
  const pkgDecl = pkgMatch ? `package ${pkgMatch[1]};` : `package ${EXPECTED_APP_ID};`;

  const patchedMainActivity = `${pkgDecl}

import android.app.DownloadManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends BridgeActivity {
    private static final String DEFAULT_ICON_ID = "${DEFAULT_ICON_ID}";
    private static final Map<String, String> ICON_ALIASES = new LinkedHashMap<>();
    static {
${javaAliasEntries}
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enableImmersiveMode();
        attachWebViewFeatures();
    }

    @Override
    public void onResume() {
        super.onResume();
        notifyWallpaperChanged();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        notifyWallpaperChanged();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveMode();
        }
    }

    private void enableImmersiveMode() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    private void notifyWallpaperChanged() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;
        webView.post(new Runnable() {
            @Override
            public void run() {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('essential-wallpaper-changed'));",
                    null
                );
            }
        });
    }

    private boolean isSystemNightMode() {
        int nightFlags = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return nightFlags == Configuration.UI_MODE_NIGHT_YES;
    }

    private String resolveComponentClassName(String aliasName) {
        if (aliasName != null && aliasName.startsWith(".")) {
            return getPackageName() + aliasName;
        }
        return aliasName;
    }

    private class EssentialWallpaperBridge {
        @JavascriptInterface
        public String getWallpaperPaletteJson() {
            boolean isDark = isSystemNightMode();
            String seedHex = "#2F6FED";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                try {
                    int accentColor = ContextCompat.getColor(
                        MainActivity.this,
                        android.R.color.system_accent1_500
                    );
                    seedHex = String.format(Locale.US, "#%06X", (accentColor & 0xFFFFFF));
                } catch (Exception ignored) {
                }
            }
            return "{\\"seedHex\\":\\"" + seedHex + "\\",\\"isDark\\":" + isDark + "}";
        }
    }

    private class EssentialLauncherBridge {
        @JavascriptInterface
        public String getLauncherIcon() {
            PackageManager pm = getPackageManager();
            for (Map.Entry<String, String> entry : ICON_ALIASES.entrySet()) {
                ComponentName cn = new ComponentName(
                    MainActivity.this,
                    resolveComponentClassName(entry.getValue())
                );
                int state = pm.getComponentEnabledSetting(cn);
                if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
                    return entry.getKey();
                }
                if (state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && DEFAULT_ICON_ID.equals(entry.getKey())) {
                    return entry.getKey();
                }
            }
            return DEFAULT_ICON_ID;
        }

        @JavascriptInterface
        public String setLauncherIcon(String iconId) {
            if (iconId == null || !ICON_ALIASES.containsKey(iconId)) {
                return "error";
            }
            PackageManager pm = getPackageManager();
            String targetAlias = ICON_ALIASES.get(iconId);
            ComponentName targetCn = new ComponentName(
                MainActivity.this,
                resolveComponentClassName(targetAlias)
            );

            // Enable selected alias BEFORE disabling others so launchers keep the home-screen shortcut
            pm.setComponentEnabledSetting(
                targetCn,
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                PackageManager.DONT_KILL_APP
            );

            for (Map.Entry<String, String> entry : ICON_ALIASES.entrySet()) {
                if (entry.getKey().equals(iconId)) continue;
                ComponentName otherCn = new ComponentName(
                    MainActivity.this,
                    resolveComponentClassName(entry.getValue())
                );
                pm.setComponentEnabledSetting(
                    otherCn,
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                    PackageManager.DONT_KILL_APP
                );
            }
            return "ok";
        }
    }

    private void attachWebViewFeatures() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        webView.addJavascriptInterface(new EssentialWallpaperBridge(), "EssentialWallpaper");
        webView.addJavascriptInterface(new EssentialLauncherBridge(), "EssentialLauncher");

        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(
                String url,
                String userAgent,
                String contentDisposition,
                String mimeType,
                long contentLength
            ) {
                if (url == null) return;
                Uri parsed = Uri.parse(url);
                String scheme = parsed.getScheme() != null ? parsed.getScheme().toLowerCase(Locale.US) : "";
                String host = parsed.getHost() != null ? parsed.getHost().toLowerCase(Locale.US) : "";
                boolean isAllowedHost = host.equals("github.com")
                    || host.endsWith(".github.com")
                    || host.equals("githubusercontent.com")
                    || host.endsWith(".githubusercontent.com");

                if (!"https".equals(scheme) || !isAllowedHost) {
                    return;
                }

                String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
                if (fileName == null || !fileName.toLowerCase(Locale.US).endsWith(".apk")) {
                    fileName = "EssentialCalculate-update.apk";
                }

                DownloadManager.Request request = new DownloadManager.Request(parsed);
                request.setMimeType("application/vnd.android.package-archive");
                if (userAgent != null) {
                    request.addRequestHeader("User-Agent", userAgent);
                }
                request.setTitle(fileName);
                request.setDescription("Downloading EssentialCalculate update");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);

                DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (dm != null) {
                    dm.enqueue(request);
                    Toast.makeText(
                        MainActivity.this,
                        "Downloading " + fileName + "...",
                        Toast.LENGTH_SHORT
                    ).show();
                }
            }
        });
    }
}
`;
  fs.writeFileSync(activityPath, patchedMainActivity, 'utf8');
  console.log(`Patched MainActivity.java with EssentialWallpaper, EssentialLauncher, fullscreen & DownloadListener`);
}

// 6. Patch styles.xml so cold splash & window launch fullscreen cleanly with no status bar flash
const stylesPath = path.join(androidDir, 'app', 'src', 'main', 'res', 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowFullscreen')) {
    styles = styles.replace(
      /<style name="AppTheme\.NoActionBar"[^>]*>/,
      (m) =>
        `${m}\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowTranslucentNavigation">true</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>`,
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
    console.log('Patched styles.xml for fullscreen cold launch');
  }
}
