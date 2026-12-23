import { defineConfig } from 'vite'
import { firstFiles, packedPictures } from './tools/pagesAssets.mjs'

export default defineConfig(({ command }) => ({
  define: { 'import.meta.env.AVIF': JSON.stringify(command === 'build' ? packedPictures() : []) },
  server: {
    host: '127.0.0.1',
    port: 5177,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.cache/**', '**/progress.md'] },
    watch: { ignored: ['**/.cache/**'] },
  },
  plugins: [{
    name: 'pack-landscape',
    apply: 'build',
    transformIndexHtml: () => firstFiles().map(href => ({ tag: 'link', attrs: { rel: 'preload', as: 'fetch', crossorigin: '', href: './' + href }, injectTo: 'head' })),
    async writeBundle({ dir }) {
      const { pagesAssets } = await import('./tools/pagesAssets.mjs')
      await pagesAssets(dir)
    },
  }],
  // Keep the offline editions self-contained while delaying module evaluation.
  build: { chunkSizeWarningLimit: 850, rolldownOptions: { output: { codeSplitting: false } } },
}))
