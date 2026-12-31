package net.giradisco.dj;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.net.Uri;
import android.os.*;
import android.view.WindowManager;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.Arrays;

public final class DJ extends Activity implements SensorEventListener {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private WebView web;
    private SensorManager sensors;
    private long lastSample;
    private boolean foreground;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        sensors = getSystemService(SensorManager.class);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xff191528);
        // Reserve system UI outside the WebView. Its HTML viewport ignores view padding.
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff191528);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsetsIgnoringVisibility(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                int bottom = Math.max(safe.bottom, insets.getInsets(WindowInsets.Type.ime()).bottom);
                view.setPadding(safe.left, safe.top, safe.right, bottom);
                return WindowInsets.CONSUMED;
            });
        }
        // On older Android releases the non-fullscreen decor already fits system bars.
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        frame.requestApplyInsets();
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                if (ORIGIN.equals(r.getOrigin().toString().replaceFirst("/$", "")) &&
                        checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED &&
                        Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                    r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else r.deny();
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("data".equals(u.getScheme()) || "blob".equals(u.getScheme())) return null;
                if (u.toString().startsWith(ORIGIN + "/") && u.getPath().matches("/[a-zA-Z0-9.-]+")) {
                    String name = u.getPath().substring(1);
                    String mime = name.endsWith(".js") ? "application/javascript" :
                        name.endsWith(".css") ? "text/css" : name.endsWith(".svg") ? "image/svg+xml" :
                        name.endsWith(".woff2") ? "font/woff2" : "text/html";
                    try { return new WebResourceResponse(mime, null, getAssets().open(name)); }
                    catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found", null, null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                if (foreground && req.isForMainFrame() && view.getUrl() != null &&
                        view.getUrl().startsWith(ORIGIN + "/")) openPlayer(req.getUrl());
                return true;
            }
        });
        web.loadUrl(ORIGIN + "/index.html#dj");
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(Build.VERSION.SDK_INT >= 33 ?
                    new String[]{Manifest.permission.CAMERA, Manifest.permission.POST_NOTIFICATIONS} :
                    new String[]{Manifest.permission.CAMERA}, 1);
        }
    }

    private void openPlayer(Uri url) {
        String target = Clip.player(url.toString());
        if (target == null) {
            Toast.makeText(this, "Link incompatível com o DJ.", Toast.LENGTH_LONG).show();
            return;
        }
        Intent pause = new Intent(this, Pause.class);
        try {
            startForegroundService(pause);
            startActivity(new Intent(Intent.ACTION_VIEW, url).setPackage(target));
        } catch (android.content.ActivityNotFoundException e) {
            stopService(pause);
            Toast.makeText(this, "Instale o player ou escolha outro na engrenagem.", Toast.LENGTH_LONG).show();
        } catch (RuntimeException e) {
            stopService(pause);
            Toast.makeText(this, "Não foi possível iniciar o player com pausa.", Toast.LENGTH_LONG).show();
        }
    }

    @Override public void onConfigurationChanged(android.content.res.Configuration config) {
        super.onConfigurationChanged(config);
        getWindow().getDecorView().requestApplyInsets();
    }
    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        web.onResume();
        getWindow().getDecorView().requestApplyInsets();
        Sensor sensor = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (sensor != null) sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
    }
    @Override protected void onPause() {
        foreground = false;
        sensors.unregisterListener(this);
        web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
    @Override public void onAccuracyChanged(Sensor s, int accuracy) {}
    @Override public void onSensorChanged(SensorEvent e) {
        if (!foreground || e.timestamp - lastSample < 80_000_000L) return;
        lastSample = e.timestamp;
        float z = e.values[2];
        // The shared DJ detector requires a raised sample and a stable face-down hold.
        int angle = z < -7.7f ? 180 : 0;
        web.evaluateJavascript("window.dispatchEvent(Object.assign(new Event('giraface'),{beta:"+
                angle+",gamma:0}))", null);
    }
}
