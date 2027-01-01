import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Keep the renderer cacheable independently of choreography changes.
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
