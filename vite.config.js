import { defineConfig } from 'vite'
import { firstFiles, markFiles, packedPictures } from './tools/pagesAssets.mjs'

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
      async writeBundle({ dir }) {
        const { pagesAssets } = await import('./tools/pagesAssets.mjs')
        await pagesAssets(dir, packed)
        await markFiles(dir, firstFiles(packed))
      },
    }],
    // Keep the offline editions self-contained while delaying module evaluation.
    // Most functions run before the first picture. The first line asks the browser to
    // compile all of them in the background, and not one by one in the way of the page.
    build: { chunkSizeWarningLimit: 850, rolldownOptions: { output: { codeSplitting: false, postBanner: '//# allFunctionsCalledOnLoad' } } },
  }
})
