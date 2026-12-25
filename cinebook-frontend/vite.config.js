import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Dev/preview: forward /api/** to the backend gateway (nginx :80), which routes
// to auth-service (:8081), catalog-service (:8082) and booking-service (:8083).
// Override with VITE_API_PROXY_TARGET in .env.local if your gateway is elsewhere.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiProxy = {
    '/api': {
      target: env.VITE_API_PROXY_TARGET || 'http://localhost:80',
      changeOrigin: true,
      ws: true,
    },
  }

  return {
    plugins: [react()],
    server: {
      proxy: apiProxy,
    },
    preview: {
      proxy: apiProxy,
    },
  }
})
