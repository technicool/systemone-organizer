import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';

const cloudflareProxy = {
  '/cf-api': {
    target: 'https://api.cloudflare.com/client/v4',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/cf-api/, ''),
  },
};

export default defineConfig({
  base: './',
  plugins: [preact(), tailwindcss()],
  server: {
    proxy: cloudflareProxy,
  },
  preview: {
    proxy: cloudflareProxy,
  },
});
