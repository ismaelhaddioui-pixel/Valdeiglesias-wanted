import { expect, test, type Page } from '@playwright/test';

type Motor = { ready?: boolean; stats?: { ok: number }; player?: { position: { x: number; y: number; z: number }; camera: { alpha: number; beta: number; radius: number } } };

async function open(page: Page, extra = ''): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('motor.html?calidad=baja&res=fija' + extra);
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
  await open(page, '&trafico=0');
  await page.evaluate(() => {
    const cam = (window as unknown as { __motor: Motor }).__motor.player!.camera;
    cam.alpha = 0.9; cam.beta = 0.35; cam.radius = 30; // casi cenital: el rayo anti-paredes no la acerca
  });
  await page.waitForTimeout(1500);
  await expect(page).toHaveScreenshot('casco-viejo.png', { mask: [page.locator('#hud')], maxDiffPixelRatio: 0.02 });
});

type Car = { position: { x: number; y: number; z: number; add(v: unknown): unknown; constructor: new (x: number, y: number, z: number) => unknown }; forward: { x: number; z: number }; speed: number; flipped: boolean };
type MotorCars = Motor & { cars: Car[]; player: Motor['player'] & { vehicle: unknown; ctl: { setPosition(p: unknown): void } } };

test('subir a un coche con E, acelerar y bajar', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(1500); // que los coches se asienten
  // poner al jugador junto a la puerta del primer coche
  await page.evaluate(() => {
    const m = (window as unknown as { __motor: MotorCars }).__motor, c = m.cars[0]!, f = c.forward;
    const V = c.position.constructor;
    m.player.ctl.setPosition(c.position.add(new V(f.z * 2.2, 0.8, -f.x * 2.2)));
  });
  await page.waitForTimeout(400);
  await page.locator('#lienzo').focus();
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __motor: MotorCars }).__motor.player.vehicle !== null)).toBe(true);
  await page.keyboard.down('KeyW');
  let top = 0;
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(150);
    top = Math.max(top, await page.evaluate(() => (window as unknown as { __motor: MotorCars }).__motor.cars[0]!.speed * 3.6));
  }
  await page.keyboard.up('KeyW');
  expect(top).toBeGreaterThan(15); // km/h
  // frenar y bajar
  await page.keyboard.down('Space');
  await page.waitForTimeout(2500);
  await page.keyboard.up('Space');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => { const m = (window as unknown as { __motor: MotorCars }).__motor; return { inCar: m.player.vehicle !== null, flipped: m.cars[0]!.flipped }; });
  expect(st).toEqual({ inCar: false, flipped: false });
});

test.describe('móvil', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('joystick táctil mueve al jugador', async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'la emulación de móvil (isMobile) solo existe en Chromium');
    await open(page);
    await expect(page.locator('.tc-stick')).toBeVisible();
    await page.waitForTimeout(800);
    const pos = (): Promise<{ x: number; z: number }> => page.evaluate(() => { const p = (window as unknown as { __motor: Motor }).__motor.player!.position; return { x: p.x, z: p.z }; });
    const a = await pos();
    const box = (await page.locator('.tc-stick').boundingBox())!;
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    // arrastrar el joystick hacia arriba (andar hacia delante) con un toque
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx, y: cy - 60 }] });
    await page.waitForTimeout(2000);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const b = await pos();
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(3);
  });
});
