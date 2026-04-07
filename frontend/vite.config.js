import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // Ensure Monaco Editor is pre-bundled correctly
    include: ['@monaco-editor/react'],
  },
  server: {
    // Proxy API requests to the FastAPI backend during local development
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
