import { defineConfig } from 'vite';

export default defineConfig({
  root: 'frontend',
  base: './',
  build: { outDir: '../public/build', emptyOutDir: true },
  server: {
    proxy: { '/api': process.env.PHP_DEV_URL || 'http://127.0.0.1:8000' },
  },
});
