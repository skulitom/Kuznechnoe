import { groundTiles } from './groundTiles.js'

const newWorker = () => new Worker(new URL('./groundWorker.js', import.meta.url), { type: 'module' })

// Have the ground shaped in the background. `now` gives the tiles once they
// are needed, and shapes them on the page if there is no worker, if it fails,
// or if it stays quiet.
export function groundCrew({ lakes, streams, waterways, infill }, roads, heights, plan, hire = newWorker) {
  const here = () => groundTiles(heights, plan, infill)
  if (!hire || typeof Worker === 'undefined') return { now: async () => here() }
  let worker
  const work = new Promise((resolve, reject) => {
    worker = hire()
    worker.onmessage = ({ data }) => resolve(data)
    worker.onerror = worker.onmessageerror = reject
    worker.postMessage([{ lakes, streams, waterways, infill, roads }, heights])
  }).catch(() => null)
  return {
    async now(limit = 10000) {
      let late
      const tiles = await Promise.race([work, new Promise(resolve => { late = setTimeout(resolve, limit) })])
      clearTimeout(late)
      worker?.terminate()
      return tiles ?? here()
    },
  }
}
