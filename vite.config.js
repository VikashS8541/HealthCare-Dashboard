import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // `@/components/...` instead of long relative paths
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
    testTimeout: 20000,
    // Tests must NEVER talk to a real backend, whatever is in .env.local: always use the local demo data.
    env: { VITE_DATA_SOURCE: 'mock' },
  },
})
