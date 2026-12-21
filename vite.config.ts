import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Valdeiglesias-wanted/',
  publicDir: false,
  optimizeDeps: { exclude: ['@babylonjs/core', '@babylonjs/havok'] },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        motor: resolve(process.cwd(), 'motor.html'),
      },
    },
  },
});
