import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5177,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.cache/**', '**/progress.md'] },
    watch: { ignored: ['**/.cache/**'] },
  },
  build: { chunkSizeWarningLimit: 850 },
})
