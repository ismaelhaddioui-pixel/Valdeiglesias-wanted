import { expect, test, type Page } from '@playwright/test';

type Motor = { ready?: boolean; stats?: { ok: number }; player?: { position: { x: number; y: number; z: number }; camera: { alpha: number; beta: number; radius: number } } };

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('motor.html?calidad=baja');
  await page.waitForFunction(() => (window as unknown as { __motor?: Motor }).__motor?.ready === true, null, { timeout: 90_000 });
  return errors;
}

test('el pueblo carga sin errores y con los edificios del Catastro', async ({ page }) => {
  const errors = await open(page);
  const ok = await page.evaluate(() => ((window as unknown as { __motor: Motor }).__motor.stats!.ok));
  expect(ok).toBeGreaterThan(5000);
  await expect(page.locator('#carga')).toHaveClass(/oculto/);
  await expect(page.locator('#hud')).toContainText('edificios del Catastro');
  expect(errors).toEqual([]);
});

test('el jugador anda con W y se mantiene sobre el suelo', async ({ page }) => {
  await open(page);
  const pos = (): Promise<{ x: number; y: number; z: number }> => page.evaluate(() => { const p = (window as unknown as { __motor: Motor }).__motor.player!.position; return { x: p.x, y: p.y, z: p.z }; });
  await page.waitForTimeout(800); // que se asiente en el suelo
  const a = await pos();
  await page.locator('#lienzo').focus();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(2500);
  await page.keyboard.up('KeyW');
  const b = await pos();
  const hud = await page.locator('#hud').textContent();
  expect(Math.hypot(b.x - a.x, b.z - a.z), `avance (hud: ${hud})`).toBeGreaterThan(4); // 4,2 m/s andando: la velocidad no puede depender de los fps
  expect(Math.abs(b.y - a.y)).toBeLessThan(6); // ni sale volando ni cae al vacío
});

test('la imagen no está en blanco (se dibuja el mundo)', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(1000);
  const png = await page.locator('#lienzo').screenshot();
  // un lienzo vacío o de un solo color comprime a pocos KB; el pueblo con texturas, a cientos
  expect(png.length).toBeGreaterThan(60_000);
});

test('vista fija del casco viejo igual que la de referencia', async ({ page }, info) => {
  // las capturas de referencia se hacen en Windows con Chromium; en otros sistemas cambia el suavizado de fuentes y bordes
  test.skip(info.project.name !== 'chromium' || process.platform !== 'win32', 'referencia solo para Chromium en Windows');
  await open(page);
  await page.evaluate(() => {
    const cam = (window as unknown as { __motor: Motor }).__motor.player!.camera;
    cam.alpha = 0.9; cam.beta = 0.95; cam.radius = 140;
  });
  await page.waitForTimeout(1500);
  await expect(page).toHaveScreenshot('casco-viejo.png', { mask: [page.locator('#hud')], maxDiffPixelRatio: 0.02 });
});
