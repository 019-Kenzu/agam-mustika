import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 8080,
    proxy: { '/api': 'http://localhost:5000' },
    allowedHosts: [process.env.RAILWAY_PUBLIC_DOMAIN].filter(Boolean),
  },
})
