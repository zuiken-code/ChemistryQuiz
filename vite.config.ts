import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { ranking } from './ranking.ts'
export default defineConfig({
  base: './',
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.quiz.local/**'] } },
  plugins: [
    react(),
    {
      name: 'bond-ranking',
      configureServer(server) {
        server.middlewares.use(ranking)
      },
      configurePreviewServer(server) {
        server.middlewares.use(ranking)
      },
    },
  ],
})
