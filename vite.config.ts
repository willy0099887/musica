import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { alphaTab } from '@coderline/alphatab-vite'

export default defineConfig({
  base: './',
  plugins: [react(), alphaTab()],
  build: { target: 'es2022', chunkSizeWarningLimit: 2100 },
})
