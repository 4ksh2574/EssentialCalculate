export function patchAndroidManifest(
  manifestXml,
  { appIconRegistry, defaultIconId = 'operators' },
) {
  let manifest = manifestXml;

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

  // Ensure MainActivity has exported="true", screenOrientation="portrait", and no LAUNCHER intent-filter
  manifest = manifest.replace(
    /(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>)([\s\S]*?)(<\/activity>)/,
    (_full, openTag, inner, closeTag) => {
      let updatedOpen = openTag;
      if (!/android:exported=/.test(updatedOpen)) {
        updatedOpen = updatedOpen.replace(/>$/, ' android:exported="true">');
      }
      if (/android:screenOrientation=/.test(updatedOpen)) {
        updatedOpen = updatedOpen.replace(
          /android:screenOrientation="[^"]*"/,
          'android:screenOrientation="portrait"',
        );
      } else {
        updatedOpen = updatedOpen.replace(/>$/, ' android:screenOrientation="portrait">');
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
    ...appIconRegistry.map((entry) => {
      const enabled = entry.id === defaultIconId ? 'true' : 'false';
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
  return { manifest, targetActivity };
}

export function patchAndroidColors(existingXml, hexColor) {
  const colorTag = `<color name="essential_canvas_bg">${hexColor}</color>`;
  if (!existingXml || !existingXml.trim()) {
    return `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    ${colorTag}\n</resources>\n`;
  }
  if (/<color\s+name="essential_canvas_bg"[^>]*>[\s\S]*?<\/color>/.test(existingXml)) {
    return existingXml.replace(
      /<color\s+name="essential_canvas_bg"[^>]*>[\s\S]*?<\/color>/,
      colorTag,
    );
  }
  return existingXml.replace(/(<\/resources>)/, `    ${colorTag}\n$1`);
}

const LAUNCH_STYLE_ITEMS = [
  ['android:windowFullscreen', 'true'],
  ['android:windowTranslucentNavigation', 'true'],
  ['android:windowLayoutInDisplayCutoutMode', 'shortEdges'],
  ['android:windowBackground', '@color/essential_canvas_bg'],
  ['android:statusBarColor', '@android:color/transparent'],
  ['android:navigationBarColor', '@android:color/transparent'],
];

export function patchAndroidStyles(stylesXml) {
  let next = stylesXml;
  for (const styleName of ['AppTheme.NoActionBar', 'AppTheme.NoActionBarLaunch']) {
    const escapedStyle = styleName.replace('.', '\\.');
    const styleRegex = new RegExp(
      `(<style\\b[^>]*name="${escapedStyle}"[^>]*>)([\\s\\S]*?)(<\\/style>)`,
    );
    next = next.replace(styleRegex, (_full, openTag, inner, closeTag) => {
      let updatedInner = inner;
      for (const [itemName, itemValue] of LAUNCH_STYLE_ITEMS) {
        const escapedItem = itemName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const itemRegex = new RegExp(
          `<item\\s+name="${escapedItem}"[^>]*>[\\s\\S]*?<\\/item>`,
        );
        const itemTag = `<item name="${itemName}">${itemValue}</item>`;
        if (itemRegex.test(updatedInner)) {
          updatedInner = updatedInner.replace(itemRegex, itemTag);
        } else {
          updatedInner = `\n        ${itemTag}${updatedInner}`;
        }
      }
      return `${openTag}${updatedInner}${closeTag}`;
    });
  }
  return next;
}

export function buildMainActivityJava({
  packageName = 'com.axo.essentialcalculate',
  defaultIconId = 'operators',
  appIconRegistry,
}) {
  const pkgDecl = packageName.startsWith('package ')
    ? packageName
    : `package ${packageName};`;

  const javaAliasEntries = appIconRegistry
    .map((entry) => `        ICON_ALIASES.put("${entry.id}", "${entry.androidAlias}");`)
    .join('\n');

  return `${pkgDecl}

import android.app.DownloadManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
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
    private static final String DEFAULT_ICON_ID = "${defaultIconId}";
    private static final Map<String, String> ICON_ALIASES = new LinkedHashMap<>();
    static {
${javaAliasEntries}
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        if (getRequestedOrientation() != ActivityInfo.SCREEN_ORIENTATION_PORTRAIT) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        }
        super.onCreate(savedInstanceState);
        configureEdgeToEdgeWindow();
        hideSystemBars();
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
            hideSystemBars();
        }
    }

    private int resolveInitialCanvasColor() {
        return isSystemNightMode()
            ? Color.parseColor("#151515")
            : Color.parseColor("#EEF2F7");
    }

    private void configureEdgeToEdgeWindow() {
        getWindow().getDecorView().setBackgroundColor(resolveInitialCanvasColor());
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            if (lp.layoutInDisplayCutoutMode != WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES) {
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                getWindow().setAttributes(lp);
            }
        }
    }

    private void hideSystemBars() {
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
            if (iconId.equals(getLauncherIcon())) {
                return "ok";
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

        webView.setBackgroundColor(resolveInitialCanvasColor());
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
}
