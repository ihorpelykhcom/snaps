import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const GO_API = process.env.SNAPS_GO_API_URL || 'http://127.0.0.1:8080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/v1/snaps': { target: GO_API, changeOrigin: true },
      '/mockups': {
        target: GO_API,
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/mockups/, '/v1/snaps/mockups'),
      },
    },
  },
})
