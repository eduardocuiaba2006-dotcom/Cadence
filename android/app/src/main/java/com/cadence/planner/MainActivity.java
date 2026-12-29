package com.cadence.planner;

import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup.MarginLayoutParams;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        dropOldScreensAfterUpdate();
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            keepWebViewClearOfSystemBarsAndKeyboard();
        }
    }

    /**
     * The web app keeps an offline copy of its own files (service worker). After an APK update that
     * copy would still show the previous version, so it is removed before the WebView starts.
     * User data is stored elsewhere and is not touched.
     */
    private void dropOldScreensAfterUpdate() {
        long installedAt;
        try {
            installedAt = getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
        } catch (PackageManager.NameNotFoundException e) {
            return;
        }
        SharedPreferences prefs = getSharedPreferences("cadence_app", MODE_PRIVATE);
        if (prefs.getLong("installedAt", 0) == installedAt) return;

        File webView = new File(getApplicationInfo().dataDir, "app_webview");
        boolean removed =
            deleteTree(new File(webView, "Default/Service Worker")) &
            deleteTree(new File(webView, "Service Worker")); // older WebView versions
        if (removed) prefs.edit().putLong("installedAt", installedAt).apply();
    }

    private static boolean deleteTree(File file) {
        File[] children = file.listFiles();
        if (children != null) {
            for (File child : children) deleteTree(child);
        }
        return !file.exists() || file.delete();
    }

    /**
     * Android 15+ draws apps behind the system bars and no longer shrinks them for the keyboard.
     * Capacitor's adjustMarginsForEdgeToEdge handles only the bars, so text fields near the bottom
     * would stay hidden while typing. This listener replaces Capacitor's and covers both.
     */
    private void keepWebViewClearOfSystemBarsAndKeyboard() {
        ViewCompat.setOnApplyWindowInsetsListener(
            getBridge().getWebView(),
            (view, windowInsets) -> {
                Insets insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() |
                    WindowInsetsCompat.Type.displayCutout() |
                    WindowInsetsCompat.Type.ime()
                );
                MarginLayoutParams params = (MarginLayoutParams) view.getLayoutParams();
                params.setMargins(insets.left, insets.top, insets.right, insets.bottom);
                view.setLayoutParams(params);
                return WindowInsetsCompat.CONSUMED;
            }
        );
    }
}
