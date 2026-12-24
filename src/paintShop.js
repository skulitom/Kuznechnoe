import { letGo, pendingPaint } from './latePaint.js'

// Painting a sheet takes the page up to a fifth of a second, and there are more
// than a hundred of them. While the town is built, painters that need nothing
// from the page work in the background instead. The page gets the texture at
// once and the picture when it is dry.
const newWorker = () => new Worker(new URL('./paintWorker.js', import.meta.url), { type: 'module' })

export function paintShop(hire = newWorker, hands = 2) {
  const asked = new Map(), waiting = [], dry = [], load = new Map()
  let workers = [], count = 0, open = true, warm = 0, start
  const started = new Promise(resolve => { start = resolve })
  function finish(id, bitmap) {
    const order = asked.get(id)
    if (!order) return
    const { texture, paint, photos, worker } = order
    if (!bitmap && photos) {
      // The page cannot paint from a photograph that is still on its way either.
      order.photos = null
      return void photos.then(() => finish(id))
    }
    asked.delete(id)
    load.set(worker, load.get(worker) - 1)
    if (bitmap) {
      texture.image = bitmap
      // Its rows are already in the order the graphics card wants.
      texture.flipY = false
      texture.needsUpdate = true
      texture.onUpdate = () => letGo(texture, paint)
      dry.push(texture)
    } else paint()
    if (!asked.size) for (const resolve of waiting.splice(0)) resolve()
  }
  // Whatever the workers have not delivered gets painted on the page.
  function close() {
    open = false
    start()
    for (const worker of workers.splice(0)) worker.terminate()
    for (const id of [...asked.keys()]) finish(id)
  }
  try {
    while (workers.length < hands) {
      const worker = hire()
      workers.push(worker)
      load.set(worker, 0)
      worker.onmessage = ({ data: [id, bitmap] }) => {
        if (id !== 'ready') finish(id, bitmap)
        else if (++warm === hands) start()
      }
      worker.onerror = worker.onmessageerror = close
    }
  } catch { close() }
  return {
    // The finished sheets that nobody has fetched so far, up to this many pixels at a time.
    collect(pixels = 4e6) {
      const some = []
      while (dry.length && pixels > 0) {
        const texture = dry.shift()
        // It may have been drawn in the meantime. Asking for its picture would paint it again.
        if (pendingPaint(texture)) continue
        pixels -= texture.image.width * texture.image.height
        some.push(texture)
      }
      return some
    },
    // A worker cannot begin while the page is busy, so give them a moment first.
    async ready(limit = 500) {
      const late = setTimeout(start, limit)
      await started
      clearTimeout(late)
    },
    // False means that the page has to paint this one itself.
    order(texture, [name, ...args], paint) {
      if (!open) return false
      // Some sheets take ten times as long as others, so go by what is left to do.
      const id = ++count, worker = workers.reduce((a, b) => load.get(b) < load.get(a) ? b : a), names = Object.keys(args[0]?.files ?? {})
      const photos = names.length ? Promise.all(Object.values(args[0].files)) : null
      load.set(worker, load.get(worker) + 1)
      asked.set(id, { texture, paint, photos, worker })
      if (photos) photos.then(files => worker.postMessage([id, name, [{ files: Object.fromEntries(names.map((n, i) => [n, files[i]])) }, ...args.slice(1)]]))
      else worker.postMessage([id, name, args])
      return true
    },
    // The page takes over from a worker that has gone quiet.
    async done(limit = 10000) {
      const late = setTimeout(close, limit)
      if (asked.size) await new Promise(resolve => waiting.push(resolve))
      clearTimeout(late)
      close()
    },
  }
}
