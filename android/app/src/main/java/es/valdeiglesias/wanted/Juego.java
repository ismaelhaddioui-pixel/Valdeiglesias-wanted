package es.valdeiglesias.wanted;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** El juego a pantalla completa. Los archivos salen de dentro de la app: solo hace falta internet para la cuenta, los amigos y las radios. */
public class Juego extends Activity {
    // dominio reservado por Google para esto: nadie puede publicar nada en él, y cuenta como página segura (https)
    private static final String CASA = "appassets.androidplatform.net";
    private static final int ELEGIR = 7;
    private static final int MICRO = 8;
    private PermissionRequest voz;
    private WebView web;
    private ValueCallback<Uri[]> espera;
    private long atras;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        crea();
    }

    private void crea() {
        try { web = new WebView(this); } catch (RuntimeException e) { Toast.makeText(this, R.string.viejo, Toast.LENGTH_LONG).show(); finish(); return; }
        web.setBackgroundColor(getColor(R.color.fondo));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> !(web.getHitTestResult().getType() == WebView.HitTestResult.EDIT_TEXT_TYPE)); // sin menús de copiar al mantener el dedo, salvo al escribir
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // para «Añadir mis canciones»
        s.setTextZoom(100);
        s.setSupportZoom(false);
        web.addJavascriptInterface(new Puente(), "VWApp");
        web.setWebViewClient(new Cliente());
        web.setWebChromeClient(new WebChromeClient() {
            /** Solo el micrófono, solo para el juego y solo si la persona dice que sí. */
            @Override public void onPermissionRequest(PermissionRequest r) {
                boolean micro = false;
                for (String q : r.getResources()) micro |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(q);
                if (!micro || !CASA.equals(r.getOrigin().getHost())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE }); return; }
                if (voz != null) voz.deny();
                voz = r;
                requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MICRO);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (voz == r) voz = null; }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> r, FileChooserParams p) {
                if (espera != null) espera.onReceiveValue(null);
                espera = r;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(i, ELEGIR); } catch (ActivityNotFoundException e) { espera = null; return false; }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + CASA + "/index.html");
    }

    @Override public void onRequestPermissionsResult(int que, String[] p, int[] r) {
        super.onRequestPermissionsResult(que, p, r);
        if (que != MICRO || voz == null) return;
        PermissionRequest v = voz; voz = null;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) v.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE }); else v.deny();
    }

    /** Lo único que la página puede pedirle al móvil: compartir un texto corto. */
    private final class Puente {
        @JavascriptInterface public void comparte(String t) {
            if (t == null) return;
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t.substring(0, Math.min(400, t.length())));
            runOnUiThread(() -> startActivity(Intent.createChooser(i, null)));
        }
    }

    private final class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            if (!CASA.equals(q.getUrl().getHost())) return null;
            String r = Archivos.ruta(q.getUrl().getPath());
            Map<String, String> h = new HashMap<>();
            if (r != null) try {
                String rango = null;
                for (Map.Entry<String, String> e : q.getRequestHeaders().entrySet()) if ("range".equalsIgnoreCase(e.getKey())) rango = e.getValue();
                long largo = -1;
                try (AssetFileDescriptor f = getAssets().openFd(r)) { largo = f.getLength(); } catch (IOException e) { /* va comprimido: se sirve entero */ }
                InputStream in = getAssets().open(r);
                h.put("Cache-Control", "no-cache");
                if (largo >= 0) h.put("Accept-Ranges", "bytes");
                long[] t = Archivos.trozo(rango, largo);
                if (t == null) return new WebResourceResponse(Archivos.tipo(r), texto(r), 200, "OK", h, in);
                for (long n = t[0]; n > 0; ) { long k = in.skip(n); if (k <= 0) break; n -= k; }
                h.put("Content-Range", "bytes " + t[0] + "-" + t[1] + "/" + largo);
                h.put("Content-Length", String.valueOf(t[1] - t[0] + 1));
                return new WebResourceResponse(Archivos.tipo(r), texto(r), 206, "Partial Content", h, new Tope(in, t[1] - t[0] + 1));
            } catch (IOException e) { /* no está: 404 */ }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
        }
        private String texto(String r) { String t = Archivos.tipo(r); return t.startsWith("text/") || t.contains("json") ? "utf-8" : null; }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { // los enlaces de fuera, en el navegador
            Uri u = q.getUrl();
            if (CASA.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
            return true;
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // el móvil se ha quedado sin memoria: se vuelve a abrir en vez de cerrarse
            web.destroy(); crea(); return true;
        }
    }

    /** Lee como mucho n bytes. */
    private static final class Tope extends FilterInputStream {
        private long queda;
        Tope(InputStream in, long n) { super(in); queda = n; }
        @Override public int read() throws IOException { if (queda <= 0) return -1; int b = super.read(); if (b >= 0) queda--; return b; }
        @Override public int read(byte[] b, int o, int l) throws IOException { if (queda <= 0) return -1; int n = super.read(b, o, (int) Math.min(l, queda)); if (n > 0) queda -= n; return n; }
        @Override public int available() throws IOException { return (int) Math.min(queda, super.available()); }
    }

    @Override protected void onActivityResult(int q, int r, Intent d) {
        super.onActivityResult(q, r, d);
        if (q != ELEGIR || espera == null) return;
        Uri[] u = null;
        if (r == RESULT_OK && d != null) {
            ClipData c = d.getClipData();
            if (c != null) { u = new Uri[c.getItemCount()]; for (int i = 0; i < u.length; i++) u[i] = c.getItemAt(i).getUri(); }
            else if (d.getData() != null) u = new Uri[] {d.getData()};
        }
        espera.onReceiveValue(u);
        espera = null;
    }

    /** Atrás: primero cierra lo que haya abierto (como Escape); dos veces seguidas, sale. */
    @Override public void onBackPressed() {
        long t = SystemClock.elapsedRealtime();
        if (t - atras < 2000) { finish(); return; }
        atras = t;
        web.evaluateJavascript("document.getElementById('phone')?.classList.contains('on')?document.getElementById('phClose').click():dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}))", null);
        Toast.makeText(this, R.string.salir, Toast.LENGTH_SHORT).show();
    }

    @SuppressWarnings("deprecation") // en Android 10 y anteriores no hay otra forma
    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (!f) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override protected void onPause() { super.onPause(); if (web != null) { web.onPause(); web.pauseTimers(); } }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.resumeTimers(); web.onResume(); } }
    @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }
}
