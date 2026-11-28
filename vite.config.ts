import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(({ mode }) => {
  const alias: Record<string, string> = {
    '@': path.resolve(__dirname, './src')
  }

  return {
    plugins: [vue(), tailwindcss()],
    resolve: { alias },
    build: { minify: 'esbuild' },
    server: { port: 5173, host: true }
  }
})
