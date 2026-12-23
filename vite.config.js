import { defineConfig } from 'vite'
import { firstFiles, packedPictures } from './tools/pagesAssets.mjs'

// Without knowing which parts of the photographs the walls show, publish whole ones.
async function upToDate() {
  const { usedParts } = await import('./tools/usedPhotos.mjs')
  return packedPictures(await usedParts(16).catch(error => console.warn('The town could not be built to look at its walls:', error)))
}

export default defineConfig(async ({ command }) => {
  const packed = command === 'build' ? await upToDate() : []
  return {
    define: { 'import.meta.env.AVIF': JSON.stringify(packed) },
    server: {
      host: '127.0.0.1',
      port: 5177,
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.cache/**', '**/progress.md'] },
      watch: { ignored: ['**/.cache/**'] },
    },
    plugins: [{
      name: 'pack-landscape',
      apply: 'build',
      transformIndexHtml: () => firstFiles(packed).map(href => ({ tag: 'link', attrs: { rel: 'preload', as: 'fetch', crossorigin: '', href: './' + href }, injectTo: 'head' })),
      async writeBundle({ dir }) {
        const { pagesAssets } = await import('./tools/pagesAssets.mjs')
        await pagesAssets(dir, packed)
      },
    }],
    // Keep the offline editions self-contained while delaying module evaluation.
    build: { chunkSizeWarningLimit: 850, rolldownOptions: { output: { codeSplitting: false } } },
  }
})
