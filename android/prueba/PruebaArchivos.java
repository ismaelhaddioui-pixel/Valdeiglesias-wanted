package es.valdeiglesias.wanted;

import java.util.Arrays;

/** Sin dependencias: javac -d /tmp/p app/src/main/java/es/valdeiglesias/wanted/Archivos.java prueba/PruebaArchivos.java && java -cp /tmp/p es.valdeiglesias.wanted.PruebaArchivos */
final class PruebaArchivos {
    private static void es(Object a, Object b) { if (!String.valueOf(a).equals(String.valueOf(b))) throw new AssertionError(a + " no es " + b); }
    private static String t(String r, long n) { return Arrays.toString(Archivos.trozo(r, n)); }
    public static void main(String[] x) {
        es(Archivos.ruta("/"), "index.html"); es(Archivos.ruta("/next/main.js"), "next/main.js");
        es(Archivos.ruta("/../x"), "null"); es(Archivos.ruta("/a\\b"), "null"); es(Archivos.ruta(null), "null");
        es(Archivos.tipo("a/b.JS"), "text/javascript"); es(Archivos.tipo("x.glb"), "model/gltf-binary"); es(Archivos.tipo("raro"), "application/octet-stream");
        es(t("bytes=0-", 100), "[0, 99]"); es(t("bytes=10-19", 100), "[10, 19]"); es(t("bytes=90-500", 100), "[90, 99]"); es(t("bytes=-5", 100), "[95, 99]"); es(t("bytes=-500", 100), "[0, 99]");
        es(t("bytes=100-", 100), "null"); es(t("bytes=-", 100), "null"); es(t("bytes=5-2", 100), "null"); es(t("bytes=0-1,4-5", 100), "null"); es(t(null, 100), "null"); es(t("bytes=0-", -1), "null");
        System.out.println("Archivos: todo bien");
    }
}
