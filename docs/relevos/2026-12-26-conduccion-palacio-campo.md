# Relevo · tanda I (app 0.7)

**Rama:** `valdeiglesias-next` · **Estado:** hecho.
**Hecho:** conducción y daños (`next/fisica.js`), motores y armas con grabaciones reales (`next/motor.js`, `next/disparos.js`), mansión nueva (`next/palacio.js`), salto con paracaídas o ala delta (`next/salto.js`), riscos y secretos (`next/cumbres.js`), encargos que te llaman (`next/guia.js`), neones (`next/neones.js`), casas más altas y el Zaeta 3.0 Biturbo. Apuntado al hombro, mira y primera persona (`next/vista.js`), y página de presentación (`presenta/`).
**Probado:** escalar, saltar y posarse en la diana; ala delta; cofre (paga una vez), secretos y traje desde la caída libre; entrar y salir de la mansión en coche sin golpes; la policía recorta de 131 a 9 m con tres estrellas.
**Sin probar:** el Honor, el Pixel y un iPhone de verdad, y el sonido con oídos humanos: se ha revisado por sus formas de onda.
**Decisiones que puede cambiar el dueño:** el «Palacio de neón» sale por defecto (en Reformas se vuelve gratis al anterior); el tráfico no entra en la carretera de la mansión; los nombres de los riscos son inventados; el plano de las calles no se ha estirado.
**Pendiente:** crear la versión `v0.7` en Releases con `ValdeiglesiasWanted.apk` y `ValdeiglesiasWanted-PC.zip` antes de enseñar `/presenta/`, o sus descargas no existirán; cabeceras del dominio (`docs/seguridad-web.md`); y que Said despliegue `nube/database.rules.json`.
**Ojo:** el sitio de cada risco se afina al llegar (`s.coloca()`); hasta entonces lleva `lejos: -99`.
