import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  build: { outDir: 'docs' },
  plugins: [vue(), tailwindcss()],
  server: { host: '127.0.0.1', port: 5357, strictPort: true },
  preview: { host: '127.0.0.1', port: 4357, strictPort: true },
})
