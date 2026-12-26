import { groundTiles } from './groundTiles.js'

const newWorker = () => new Worker(new URL('./groundWorker.js', import.meta.url), { type: 'module' })
// Hire one before there is any work, so that its script is there in time.
export function groundWorker(hire = newWorker) {
  try {
    const worker = hire()
    // If its script cannot be fetched, it says so only once, long before anybody asks it for a part.
    worker.onerror = () => { worker.failed = true }
    return worker
  } catch {
    return null
  }
}

// Have the ground, the open rock with its stones, the oldest trees and the growth by the water and
// the roads shaped in the background. Each function gives one part once it is needed, and shapes it on
// the page if there is no worker, if it fails, or if it stays quiet. `plan` gives the plan of
// the streams, which the page may still be working out.
export function groundCrew({ lakes, streams, waterways, infill, crags, outcrops, doorways, roads: streets, trails }, roads, heights, plan, hire = newWorker) {
  const arrived = {}, parts = {}
  for (const name of ['banks', 'shore', 'high', 'heath', 'trees', 'growth', 'cliffs', 'stones', 'late', 'tiles', 'stands', 'grass', 'little', 'groves']) parts[name] = new Promise(resolve => { arrived[name] = resolve })
  let worker
  // What has not come by then never will, so let nobody wait for it.
  const stop = () => {
    worker?.terminate()
    worker = null
    for (const name in arrived) arrived[name](null)
  }
  if (!hire || typeof Worker === 'undefined') stop()
  else try {
    worker = hire()
    worker.onmessage = ({ data: [name, part] }) => arrived[name]?.(part)
    worker.onerror = worker.onmessageerror = stop
    if (worker.failed) stop()
    else worker.postMessage([{ lakes, streams, waterways, infill, crags, outcrops, doorways, roads, streets, trails }, heights])
  } catch { stop() }
  async function get(name, here, limit = 1500) {
    let late
    const part = await Promise.race([parts[name], new Promise(resolve => { late = setTimeout(resolve, limit) })])
    clearTimeout(late)
    // Handed over for good. A phone lets go of the numbers of a shape as soon as the graphics card has them.
    delete parts[name]
    delete arrived[name]
    return part ?? here()
  }
  return {
    // Without these shapes each rock works out its own.
    banks: limit => get('banks', () => [], limit),
    shore: limit => get('shore', () => [], limit),
    high: limit => get('high', () => [], limit),
    heath: (here, limit) => get('heath', here, limit),
    trees: (here, limit) => get('trees', here, limit),
    growth: (here, limit) => get('growth', here, limit),
    cliffs: (here, limit) => get('cliffs', here, limit),
    stones: (here, limit) => get('stones', here, limit),
    late: (here, limit) => get('late', here, limit),
    // After ten seconds without the ground, do the rest without the worker too.
    now: (limit = 10000) => get('tiles', () => (stop(), groundTiles(heights, plan(), infill)), limit),
    // The trees of the survey have a file of their own. The worker looks for their places once it is here.
    survey: trees => worker?.postMessage(trees),
    stands: limit => get('stands', () => null, limit),
    // Tell the worker what grass there is and on which paths and yards none may grow, so that it cuts it back.
    mow(lists, ways, yards) {
      if (!worker) return
      const [grass, flowers, meadow] = [lists.grass, lists.flowers, lists.meadow].map(list => Float64Array.from(list))
      worker.postMessage([{ grass, flowers, meadow }, ways, yards], [grass.buffer, flowers.buffer, meadow.buffer])
    },
    grass: (here, limit) => get('grass', here, limit),
    // Whatever is missing here is worked out where it is needed.
    little: limit => get('little', () => ({}), limit),
    // Tell the worker where the trees stand in the end and how green the open ground is, for all that covers it.
    planted: (...stand) => worker?.postMessage(stand),
    // The last part, so the worker can go.
    async groves(limit) {
      const near = await get('groves', () => null, limit)
      stop()
      return near
    },
  }
}
