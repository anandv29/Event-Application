import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // All requests starting with /api/v1 are forwarded to Django.
      // From the browser's POV, they appear same-origin (localhost:5173).
      // This solves the SameSite=Lax cookie restriction in development.
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})

