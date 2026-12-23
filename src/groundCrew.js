import { groundTiles } from './groundTiles.js'
import { bankShapes, openHeath } from './rockWork.js'
import { sampler } from './paving.js'

const newWorker = () => new Worker(new URL('./groundWorker.js', import.meta.url), { type: 'module' })

// Have the ground and the open rock shaped in the background. Each function
// gives one part once it is needed, and shapes it on the page if there is no
// worker, if it fails, or if it stays quiet.
export function groundCrew({ lakes, streams, waterways, infill }, roads, heights, plan, hire = newWorker) {
  const H = sampler(heights), arrived = {}, parts = {}
  for (const name of ['banks', 'heath', 'tiles']) parts[name] = new Promise(resolve => { arrived[name] = resolve })
  const stop = () => { for (const name in arrived) arrived[name](null) }
  let worker
  if (!hire || typeof Worker === 'undefined') stop()
  else try {
    worker = hire()
    worker.onmessage = ({ data: [name, part] }) => arrived[name](part)
    worker.onerror = worker.onmessageerror = stop
    worker.postMessage([{ lakes, streams, waterways, infill, roads }, heights])
  } catch { stop() }
  async function get(name, limit, here) {
    let late
    const part = await Promise.race([parts[name], new Promise(resolve => { late = setTimeout(resolve, limit) })])
    clearTimeout(late)
    return part ?? here()
  }
  return {
    banks: (limit = 1500) => get('banks', limit, () => bankShapes(H)),
    heath: (limit = 1500) => get('heath', limit, () => openHeath(H)),
    // The last part, so the worker can go.
    async now(limit = 10000) {
      const tiles = await get('tiles', limit, () => groundTiles(heights, plan, infill))
      worker?.terminate()
      return tiles
    },
  }
}
