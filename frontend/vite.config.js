import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'CONTACT_API_PROXY_TARGET')
  const target = env.CONTACT_API_PROXY_TARGET || 'http://127.0.0.1:3001'

  return {
    base: './',
    plugins: [react()],
    server: {
      proxy: { '/api': { target, changeOrigin: true } },
    },
  }
})
