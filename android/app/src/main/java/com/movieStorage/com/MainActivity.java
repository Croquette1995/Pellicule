package com.movieStorage.com;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    private int lastTopDp = 0;
    private int lastRightDp = 0;
    private int lastBottomDp = 0;
    private int lastLeftDp = 0;
    private boolean hasAppliedInsets = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            EdgeToEdge.enable(
                this,
                SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
                SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
            );
        }

        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            setupLegacySafeAreaBridge();
        }
    }

    private void setupLegacySafeAreaBridge() {
        if (this.bridge == null || this.bridge.getWebView() == null) {
            return;
        }

        final WebView webView = this.bridge.getWebView();
        final View parentView = webView.getParent() instanceof View ? (View) webView.getParent() : webView;

        ViewCompat.setOnApplyWindowInsetsListener(parentView, (v, insets) -> {
            Insets safeArea = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            boolean imeVisible = insets.isVisible(WindowInsetsCompat.Type.ime());

            int top = safeArea.top;
            int right = safeArea.right;
            int bottom = imeVisible ? 0 : safeArea.bottom;
            int left = safeArea.left;

            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) {
                density = 1f;
            }

            lastTopDp = Math.round(top / density);
            lastRightDp = Math.round(right / density);
            lastBottomDp = Math.round(bottom / density);
            lastLeftDp = Math.round(left / density);
            hasAppliedInsets = true;

            injectSafeAreaCss();

            if (imeVisible) {
                Insets imeInsets = insets.getInsets(WindowInsetsCompat.Type.ime());
                setViewMargins(v, Insets.of(0, 0, 0, imeInsets.bottom));
            } else {
                setViewMargins(v, Insets.NONE);
            }

            return WindowInsetsCompat.CONSUMED;
        });

        this.bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    super.onPageCommitVisible(view, url);
                    ViewCompat.requestApplyInsets(parentView);
                    if (hasAppliedInsets) {
                        injectSafeAreaCss();
                    }
                }

                @Override
                public void onPageLoaded(WebView view) {
                    super.onPageLoaded(view);
                    if (hasAppliedInsets) {
                        injectSafeAreaCss();
                    } else {
                        ViewCompat.requestApplyInsets(parentView);
                    }
                }
            }
        );

        parentView.post(() -> ViewCompat.requestApplyInsets(parentView));
    }

    private void setViewMargins(View view, Insets insets) {
        ViewGroup.LayoutParams params = view.getLayoutParams();
        if (params instanceof ViewGroup.MarginLayoutParams mlp) {
            if (
                mlp.leftMargin != insets.left ||
                mlp.topMargin != insets.top ||
                mlp.rightMargin != insets.right ||
                mlp.bottomMargin != insets.bottom
            ) {
                mlp.leftMargin = insets.left;
                mlp.topMargin = insets.top;
                mlp.rightMargin = insets.right;
                mlp.bottomMargin = insets.bottom;
                view.setLayoutParams(mlp);
            }
        }
    }

    private void injectSafeAreaCss() {
        if (this.bridge == null || this.bridge.getWebView() == null) {
            return;
        }

        final String script = String.format(
            Locale.US,
            """
            try {
              document.documentElement.style.setProperty("--safe-area-inset-top", "%dpx");
              document.documentElement.style.setProperty("--safe-area-inset-right", "%dpx");
              document.documentElement.style.setProperty("--safe-area-inset-bottom", "%dpx");
              document.documentElement.style.setProperty("--safe-area-inset-left", "%dpx");
            } catch (e) {}
            """,
            lastTopDp,
            lastRightDp,
            lastBottomDp,
            lastLeftDp
        );

        this.bridge.executeOnMainThread(() -> {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().evaluateJavascript(script, null);
            }
        });
    }
}
