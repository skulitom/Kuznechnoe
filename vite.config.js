import { defineConfig } from 'vite'

// Dev loads this config natively so the town modules used only by the build
// don't become config dependencies that restart the server on every edit.
// Without knowing which parts of the photographs the walls show, publish whole ones.
async function upToDate() {
  const { cachedWalls } = await import('./tools/wallCache.mjs')
  const used = await cachedWalls(16).catch(error => console.warn('The town could not be built to look at its walls:', error))
  const { packedPictures } = await import('./tools/pagesAssets.mjs')
  return packedPictures(used)
}

// In one piece our script would be compiled and run only after its last byte. Cut at these
// places, each part is compiled and run while the next ones are still on their way. A part
// takes along whatever it needs that no part before it has. What is imported on demand has to
// stay out of them, because they all run at the start, and PeerJS probes WebRTC when it runs.
// The quicker Math.hypot belongs to the first part: the others take hold of it as they begin.
export const parts = { three: /node_modules.three|src.(hypot|quickShapes)\.js/, food: /src.foodModel\.js/, homes: /src.residences\.js/, model: /src.model\.js/, world: /src.world\.js/ }
const groups = Object.entries(parts).map(([name, test], i) => ({ name, test, priority: 9 - i }))

export default defineConfig(async ({ command, mode }) => {
  const packed = command === 'build' ? await upToDate() : []
  return {
    define: { 'import.meta.env.AVIF': JSON.stringify(packed) },
    // The standalone Friends file can be over 100 MB. It is not a dev entry.
    optimizeDeps: { entries: ['index.html'] },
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
        const { pagesAssets, firstFiles, markFiles } = await import('./tools/pagesAssets.mjs')
        await pagesAssets(dir, packed)
        await markFiles(dir, firstFiles(packed))
      },
    }],
    // The offline edition for friends is a single file, made from a single script.
    // Most functions run before the first picture. The first line asks the browser to
    // compile all of them in the background, and not one by one in the way of the page.
    build: {
      cssCodeSplit: false, chunkSizeWarningLimit: 850,
      rolldownOptions: { output: { codeSplitting: mode !== 'friends' && { groups }, postBanner: '//# allFunctionsCalledOnLoad' } },
      // Otherwise a list of what the imports on demand need would stand before that line.
      modulePreload: { resolveDependencies: (_, files, { hostType }) => hostType === 'html' ? files : [] },
    },
  }
})
