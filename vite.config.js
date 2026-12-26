import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';

const apiProxy = {
  '/cf-api': {
    target: 'https://api.cloudflare.com/client/v4',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/cf-api/, ''),
  },
  '/ts-api': {
    target: 'https://api.typesafe.ai/v1',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/ts-api/, ''),
  },
};

export default defineConfig({
  base: './',
  plugins: [preact(), tailwindcss()],
  server: {
    proxy: apiProxy,
  },
  preview: {
    proxy: apiProxy,
  },
});
