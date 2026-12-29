package arcade.nightwatch;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOME = "https://nightwatch.invalid/";
    private WebView view;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff071726);
        frame.setFitsSystemWindows(true);
        view = new WebView(this);
        view.setBackgroundColor(0xff071726);
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = view.getSettings();
        settings.setMinimumFontSize(1);
        settings.setMinimumLogicalFontSize(1);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest req) {
                return !HOME.equals(req.getUrl().toString());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(HOME) && "GET".equals(req.getMethod())) {
                    String file = url.substring(HOME.length());
                    if (file.isEmpty()) file = "index.html";
                    if (file.matches("[a-z0-9-]+[.](html|js|css)")) {
                        String type = file.endsWith(".js") ? "application/javascript" :
                                file.endsWith(".css") ? "text/css" : "text/html";
                        try {
                            return new WebResourceResponse(type, "UTF-8", 200, "OK",
                                    Collections.singletonMap("Cache-Control", "no-store"),
                                    getAssets().open(file));
                        } catch (IOException ignored) { /* Return the local 404 below. */ }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        frame.addView(view);
        setContentView(frame);
        view.loadUrl(HOME);
    }

    @Override protected void onPause() {
        view.evaluateJavascript("window.pausePatrol && window.pausePatrol()", null);
        view.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        view.onResume();
    }

    @Override protected void onDestroy() {
        ((FrameLayout) view.getParent()).removeView(view);
        view.destroy();
        super.onDestroy();
    }
}
