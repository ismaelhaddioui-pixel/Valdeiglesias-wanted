// Monta el juego y lo mete en la app de Android.   node scripts/app-android.mjs
// Hace falta Java 21, Gradle 8.13 o más y el SDK de Android 36 (ANDROID_HOME). Para instalarla encima de la anterior tiene que
// llevar la misma firma: android/firma.properties (archivo=…, clave=…, alias=…). Ni ese archivo ni la clave se suben al repositorio.
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..'), android = resolve(raiz, 'android'), firma = existsSync(resolve(android, 'firma.properties'));
execFileSync(process.execPath, [resolve(raiz, 'scripts/next-navegador.mjs')], { stdio: 'inherit' });
execFileSync('gradle', ['--no-daemon', '--max-workers=2', firma ? 'assembleRelease' : 'assembleDebug'], { cwd: android, stdio: 'inherit' });
const apk = resolve(android, firma ? 'app/build/outputs/apk/release/app-release.apk' : 'app/build/outputs/apk/debug/app-debug.apk');
console.log(`\n${apk} · ${(statSync(apk).size / 1e6).toFixed(0)} MB${firma ? '' : '\nSin firma propia: sirve para probar, pero no se instala encima de la buena.'}`);
