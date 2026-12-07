import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  // three.js lives in its own lazily loaded chunk
  build: { chunkSizeWarningLimit: 900 },
})
