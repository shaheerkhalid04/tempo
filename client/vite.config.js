import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  server: {
    port: 5173,
    // In development, forward API calls to the Express server.
    proxy: { '/api': `http://localhost:${process.env.API_PORT || 3001}` },
  },
})
