import fs from 'node:fs';
import path from 'node:path';

const version = process.env.APP_VERSION || '1.0.2';
const versionCode = process.env.ANDROID_VERSION_CODE || '10002';
const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');

if (!fs.existsSync(androidDir)) {
  console.error('android/ directory does not exist yet');
  process.exit(1);
}

const EXPECTED_APP_ID = 'com.axo.essentialcalculate';

// 1. Write ephemeral CI keystore.properties when persistent-signing.keystore exists
const persistentKeystorePath = path.join(androidDir, 'app', 'persistent-signing.keystore');
const hasPersistentKeystore = fs.existsSync(persistentKeystorePath);
if (hasPersistentKeystore) {
  const storePassword = process.env.ANDROID_KEYSTORE_PASSWORD || 'android';
  const keyAlias = process.env.ANDROID_KEY_ALIAS || 'androiddebugkey';
  const keyPassword = process.env.ANDROID_KEY_PASSWORD || storePassword;
  const storeType = process.env.SIGNING_STORE_TYPE || '';

  const propsLines = [
    'storeFile=persistent-signing.keystore',
    `storePassword=${storePassword}`,
    `keyAlias=${keyAlias}`,
    `keyPassword=${keyPassword}`,
  ];
  if (storeType) {
    propsLines.push(`storeType=${storeType}`);
  }
  propsLines.push('');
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
                storeFile file(persistentKeystoreProps['storeFile'])
                storePassword persistentKeystoreProps['storePassword']
                keyAlias persistentKeystoreProps['keyAlias']
                keyPassword persistentKeystoreProps['keyPassword']
                if (persistentKeystoreProps.containsKey('storeType')) {
                    storeType persistentKeystoreProps['storeType']
                }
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

// 3. Patch AndroidManifest.xml cleanly for legacy external download support (Android <= 9)
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android.permission.WRITE_EXTERNAL_STORAGE')) {
    manifest = manifest.replace(
      /(<manifest[^>]*>)/,
      `$1\n    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />`,
    );
    fs.writeFileSync(manifestPath, manifest, 'utf8');
    console.log('Updated AndroidManifest.xml with scoped legacy download permission');
  }
}

// 4. Patch MainActivity.java for sticky-immersive fullscreen + native APK DownloadListener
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
  const pkgDecl = pkgMatch ? `package ${pkgMatch[1]};` : `package ${EXPECTED_APP_ID};`;

  const immersiveMainActivity = `${pkgDecl}

import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enableImmersiveMode();
        attachUpdateDownloadListener();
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

    private void attachUpdateDownloadListener() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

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
  fs.writeFileSync(activityPath, immersiveMainActivity, 'utf8');
  console.log(`Patched sticky-immersive fullscreen & DownloadListener in ${path.relative(rootDir, activityPath)}`);
}

// 5. Patch styles.xml so cold splash & window launch fullscreen cleanly with no status bar flash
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
