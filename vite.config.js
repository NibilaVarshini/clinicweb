import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    server: {
      // The browser calls /api/v1/... on the dev server, which forwards it to
      // the Express API, so no CORS setup is needed during development.
      proxy: {
        '/api': { target: env.API_PROXY_TARGET || 'http://localhost:5000', changeOrigin: true },
      },
    },
  }
})
