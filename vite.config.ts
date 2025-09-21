import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import viteCsp from 'vite-plugin-csp' // Plugin ko import karein


// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    viteCsp({
      policy: {
        // Double quotes hata diye gaye hain
        'default-src': ['self'],
        'connect-src': ['self', 'http://127.0.0.1:5000', 'https://generativelanguage.googleapis.com', 'https://tts-server-d5l5.onrender.com'],
        'media-src': ['self', 'blob:'],
        'script-src': ['self', 'unsafe-inline', 'unsafe-eval'],
        'style-src': ['self', 'unsafe-inline'],
      }
    })
  ],
  define: {
    'process.env': {},
  },
  server: {
    host: true,
    proxy: {
      '/api/murf': {
        target: 'https://api.murf.ai',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/murf/, ''),
      },
    },
  },
})