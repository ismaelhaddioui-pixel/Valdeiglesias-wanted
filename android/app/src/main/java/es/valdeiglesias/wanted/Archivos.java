package es.valdeiglesias.wanted;

import java.util.HashMap;
import java.util.Map;

/** Cuentas de servir archivos (tipo, ruta segura y trozos): sin nada de Android, para poder probarlas en cualquier ordenador. */
final class Archivos {
    private static final Map<String, String> TIPOS = new HashMap<>();
    static {
        String[] t = {"html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "webmanifest", "application/manifest+json", "webp", "image/webp", "png", "image/png", "jpg", "image/jpeg",
            "svg", "image/svg+xml", "glb", "model/gltf-binary", "mp3", "audio/mpeg", "m4a", "audio/mp4", "ogg", "audio/ogg", "wasm", "application/wasm", "woff2", "font/woff2", "txt", "text/plain"};
        for (int i = 0; i < t.length; i += 2) TIPOS.put(t[i], t[i + 1]);
    }
    private Archivos() { }

    static String tipo(String ruta) {
        String t = TIPOS.get(ruta.substring(ruta.lastIndexOf('.') + 1).toLowerCase());
        return t == null ? "application/octet-stream" : t;
    }

    /** Ruta dentro de la app, o null si intenta salirse. */
    static String ruta(String pedida) {
        if (pedida == null || pedida.contains("..") || pedida.contains("\\")) return null;
        String r = pedida.startsWith("/") ? pedida.substring(1) : pedida;
        return r.isEmpty() ? "index.html" : r;
    }

    /** «bytes=a-b» → {primero, último}, o null si no se pide un trozo o no vale. La música lo necesita para repetirse y saltar. */
    static long[] trozo(String rango, long largo) {
        if (rango == null || !rango.matches("bytes=\\d{0,15}-\\d{0,15}") || largo <= 0) return null;
        int g = rango.indexOf('-');
        String a = rango.substring(6, g), b = rango.substring(g + 1);
        if (a.isEmpty() && b.isEmpty()) return null;
        long de = a.isEmpty() ? Math.max(0, largo - Long.parseLong(b)) : Long.parseLong(a);
        long hasta = a.isEmpty() || b.isEmpty() ? largo - 1 : Math.min(largo - 1, Long.parseLong(b));
        return de > hasta ? null : new long[] {de, hasta};
    }
}
