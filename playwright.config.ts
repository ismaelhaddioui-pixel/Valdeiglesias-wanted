import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 1 : 2,
  timeout: 120_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173/Valdeiglesias-wanted/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    // se prueba la versión compilada, que es la que se publica (y carga mucho más rápido que el modo desarrollo)
    command: 'npm run build && npm run preview -- --strictPort --port 4173',
    url: 'http://127.0.0.1:4173/Valdeiglesias-wanted/motor.html',
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
