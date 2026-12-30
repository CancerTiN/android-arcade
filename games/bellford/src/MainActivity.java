package arcade.bellford;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.JsonReader;
import android.util.JsonToken;
import android.view.DisplayCutout;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import org.json.JSONArray;
import org.json.JSONException;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.StringReader;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** The game owns progress. The Activity handles lifecycle, haptics and user-selected documents. */
@SuppressWarnings("deprecation") // Compatibility paths for API 26 through 32.
public final class MainActivity extends Activity {
    private static final Uri ORIGIN = Uri.parse("https://bellford.invalid");
    private static final String HOME = ORIGIN + "/";
    private static final int OPEN = 1, CREATE = 2, MAX_SAVE = 128000;
    private static final int WATER = 0xff102f33;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private FrameLayout frame;
    private WebView web;
    private WebMessagePort files;
    private int picker;
    private String filename;
    private byte[] exportBytes;
    private boolean resumed;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        frame = new FrameLayout(this);
        frame.setBackgroundColor(WATER);
        frame.setOnApplyWindowInsetsListener(this::safeArea);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams params = getWindow().getAttributes();
            params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(params);
        }
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        immersive();
        try {
            web = new WebView(this) {
                @Override public InputConnection onCreateInputConnection(EditorInfo info) {
                    InputConnection result = super.onCreateInputConnection(info);
                    info.imeOptions |= EditorInfo.IME_FLAG_NO_FULLSCREEN | EditorInfo.IME_FLAG_NO_EXTRACT_UI;
                    return result;
                }
            };
            configureWebView();
            frame.addView(web);
        } catch (RuntimeException failure) {
            fail("无法启动 Android System WebView。请检查系统组件是否可用。");
            return;
        }
        io.execute(() -> {
            try (InputStream page = getAssets().open("index.html");
                 InputStream bridge = getResources().openRawResource(
                         getResources().getIdentifier("bridge", "raw", getPackageName()))) {
                String html = preparePage(read(page, 16 * 1024 * 1024), read(bridge, 65536));
                runOnUiThread(() -> {
                    if (web != null) web.loadDataWithBaseURL(HOME, html, "text/html", "UTF-8", HOME);
                });
            } catch (IOException | RuntimeException error) {
                runOnUiThread(() -> fail("无法读取游戏资源。请检查安装包。"));
            }
        });
    }

    // A per-launch nonce admits just the bundled game and the local file adapter.
    static String preparePage(String page, String bridge) throws IOException {
        int script = page.indexOf("<script>");
        if (page.indexOf("<head>") < 0 || script < 0) throw new IOException();
        String nonce = UUID.randomUUID().toString().replace("-", "");
        String tag = "<script nonce=\"" + nonce + "\">";
        String policy = "<meta http-equiv=\"Content-Security-Policy\" content=\""
                + "default-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; "
                + "img-src data: blob:; style-src 'unsafe-inline'; script-src 'nonce-" + nonce + "'\">";
        return page.substring(0, script).replace("<head>", "<head>" + policy)
                + tag + bridge + "</script>" + tag + page.substring(script + "<script>".length());
    }

    private void configureWebView() {
        web.setBackgroundColor(WATER);
        web.setSaveEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setBlockNetworkLoads(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Some WebViews also report loadDataWithBaseURL's initial data: document.
                if ("data".equals(request.getUrl().getScheme())) return null;
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Offline",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (web != view || files != null) return;
                view.evaluateJavascript("(function(){var c=document.getElementById('scene'),"
                        + "b=document.getElementById('boot');"
                        + "if(!c||!c.getContext('webgl2'))return 'webgl';"
                        + "return b&&!b.hidden?'boot':'ok'})()", status -> {
                    if (view != web || files != null) return;
                    if ("\"webgl\"".equals(status)) {
                        fail("设备启动 WebGL 2 失败。请检查硬件加速并更新 Android System WebView。");
                    } else if (!"\"ok\"".equals(status)) {
                        fail("游戏启动失败。请更新 Android System WebView 后重试。");
                    } else {
                        connectFiles();
                    }
                });
            }

            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == web) fail("图形进程已退出。重新打开游戏可从上次存档继续。");
                return true;
            }
        });
    }

    private void connectFiles() {
        // Only this HTTPS main-frame origin can receive the channel. No Java object
        // is exposed to frames, and untrusted saves never become JavaScript source.
        WebMessagePort[] pair = web.createWebMessageChannel();
        files = pair[0];
        files.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                if (port != files) return;
                if ("pulse".equals(message.getData())) {
                    // Honour Android's global touch feedback preference. No vibrate permission.
                    if (resumed && picker == 0 && web != null)
                        web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                    return;
                }
                requestFile(message.getData());
            }
        });
        web.postWebMessage(new WebMessage("bellford:files", new WebMessagePort[]{pair[1]}), ORIGIN);
    }

    private void requestFile(String data) {
        if (!resumed || picker != 0) {
            reply("error", "请回到游戏，完成上一次文件操作后再试。");
            return;
        }
        try {
            if (data == null || data.length() > MAX_SAVE * 2 + 256) throw new IOException();
            JSONArray request = new JSONArray(data);
            Intent intent;
            if ("import".equals(request.getString(0)) && request.length() == 1) {
                picker = OPEN;
                intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES,
                        new String[]{"application/json", "text/plain", "application/octet-stream"});
            } else if ("export".equals(request.getString(0)) && request.length() == 3) {
                filename = request.getString(1);
                String json = request.getString(2);
                exportBytes = json.getBytes(StandardCharsets.UTF_8);
                if (!filename.matches("[a-zA-Z0-9_-]{1,90}[.]json") || exportBytes.length > MAX_SAVE)
                    throw new IOException();
                validateObject(json);
                picker = CREATE;
                intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE, filename);
            } else {
                throw new IOException();
            }
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            startActivityForResult(intent, picker);
        } catch (IOException | JSONException | IllegalStateException error) {
            finishFile("error", "存档格式或文件名错误，单份存档最多 128000 字节。");
        } catch (RuntimeException error) {
            finishFile("error", "无法打开系统文件选择器。请检查设备的文件管理功能。");
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != CREATE && request != OPEN) return;
        if (picker != request) {
            Toast.makeText(this, "文件操作因游戏重启中断，请重新选择文件。", Toast.LENGTH_LONG).show();
            return;
        }
        if (result == RESULT_CANCELED) {
            finishFile("cancel", "");
            return;
        }
        Uri uri = data == null ? null : data.getData();
        if (result != RESULT_OK || uri == null || !"content".equals(uri.getScheme())
                || uri.getAuthority() == null) {
            finishFile("error", "请选择系统文件管理器中的文档。");
            return;
        }
        io.execute(() -> {
            try {
                if (request == CREATE) {
                    try (OutputStream stream = getContentResolver().openOutputStream(uri, "wt")) {
                        if (stream == null) throw new IOException();
                        stream.write(exportBytes);
                    }
                    runOnUiThread(() -> finishFile("export", filename));
                } else {
                    String json;
                    try (InputStream stream = getContentResolver().openInputStream(uri)) {
                        json = read(stream, MAX_SAVE);
                    }
                    validateObject(json);
                    runOnUiThread(() -> finishFile("import", json));
                }
            } catch (IOException | RuntimeException error) {
                runOnUiThread(() -> finishFile("error", request == CREATE
                        ? "写入失败，请检查目标目录和剩余空间。"
                        : "读取失败。请选择不超过 128000 字节的 UTF-8 JSON 存档，原旅程已保留。"));
            }
        });
    }

    static String read(InputStream stream, int limit) throws IOException {
        if (stream == null) throw new IOException();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int count;
        while ((count = stream.read(buffer)) != -1) {
            if (bytes.size() + count > limit) throw new IOException();
            bytes.write(buffer, 0, count);
        }
        return StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes.toByteArray())).toString();
    }

    // Check the envelope only. The game validates the version and hero before replacing a slot.
    static void validateObject(String json) throws IOException {
        try (JsonReader reader = new JsonReader(new StringReader(json))) {
            if (reader.peek() != JsonToken.BEGIN_OBJECT) throw new IOException();
            reader.skipValue();
            if (reader.peek() != JsonToken.END_DOCUMENT) throw new IOException();
        }
    }

    private void finishFile(String status, String payload) {
        picker = 0;
        exportBytes = null;
        filename = null;
        reply(status, payload);
    }

    private void reply(String status, String payload) {
        if (files != null) files.postMessage(new WebMessage(new JSONArray().put(status).put(payload).toString()));
    }

    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    private WindowInsets safeArea(View view, WindowInsets insets) {
        if (Build.VERSION.SDK_INT >= 30) {
            Insets gap = insets.getInsets(WindowInsets.Type.displayCutout()
                    | WindowInsets.Type.systemGestures() | WindowInsets.Type.ime());
            view.setPadding(gap.left, gap.top, gap.right, gap.bottom);
            return WindowInsets.CONSUMED;
        }
        int l = 0, r = 0, t = 0, b = insets.getSystemWindowInsetBottom();
        if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout cutout = insets.getDisplayCutout();
            if (cutout != null) {
                l = cutout.getSafeInsetLeft();
                r = cutout.getSafeInsetRight();
                t = cutout.getSafeInsetTop();
                b = Math.max(b, cutout.getSafeInsetBottom());
            }
        }
        if (Build.VERSION.SDK_INT >= 29) {
            Insets gesture = insets.getSystemGestureInsets();
            l = Math.max(l, gesture.left);
            r = Math.max(r, gesture.right);
            b = Math.max(b, gesture.bottom);
        }
        view.setPadding(l, t, r, b);
        return insets.consumeSystemWindowInsets();
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        immersive();
        frame.requestApplyInsets();
    }

    private void back() {
        if (web == null) {
            finish();
        } else {
            web.evaluateJavascript("window.bellfordBack && window.bellfordBack()", handled -> {
                if (resumed && !"true".equals(handled)) moveTaskToBack(true);
            });
        }
    }

    @Override public void onBackPressed() { back(); }

    @Override protected void onPause() {
        resumed = false;
        if (web != null) {
            web.evaluateJavascript("window.bellfordPause && window.bellfordPause()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (web != null) web.onResume();
        immersive();
    }

    private void releaseWebView() {
        if (files != null) {
            files.close();
            files = null;
        }
        if (web != null) {
            frame.removeView(web);
            web.destroy();
            web = null;
        }
    }

    @Override protected void onDestroy() {
        io.shutdown();
        releaseWebView();
        super.onDestroy();
    }

    private void fail(String reason) {
        if (isFinishing() || isDestroyed()) return;
        releaseWebView();
        LinearLayout message = new LinearLayout(this);
        message.setOrientation(LinearLayout.VERTICAL);
        message.setGravity(Gravity.CENTER);
        TextView hint = new TextView(this);
        hint.setText(reason);
        hint.setTextColor(0xffffedc6);
        hint.setTextSize(17);
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(48, 16, 48, 24);
        message.addView(hint);
        Button retry = new Button(this);
        retry.setText("重新启动");
        retry.setOnClickListener(view -> recreate());
        message.addView(retry);
        frame.addView(message);
    }
}
