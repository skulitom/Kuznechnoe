import { letGo, paintOnDemand, pendingPaint } from './latePaint.js'

// Painting a sheet takes the page up to a fifth of a second, and there are more
// than a hundred of them. While the town is built, painters that need nothing
// from the page work in the background instead. The page gets the texture at
// once and the picture when it is dry.
const newWorker = () => {
  // The painter could only fail there. The page paints instead.
  if (!globalThis.OffscreenCanvas) throw Error('No OffscreenCanvas')
  return new Worker(new URL('./paintWorker.js', import.meta.url), { type: 'module' })
}

export function paintShop(hire = newWorker, hands = 2) {
  const asked = new Map(), finished = [], load = new Map()
  let workers = [], count = 0, open = true, warm = 0, start
  const started = new Promise(resolve => { start = resolve })
  function finish(id, bitmap) {
    const order = asked.get(id)
    // Somebody could not wait for this one.
    if (!order) return void bitmap?.close?.()
    const { texture, paint, photos, worker, settle } = order
    if (photos) {
      // Timeouts and worker failures can overlap. Only the photograph's
      // arrival can release this order to the page.
      order.byHand = true
      return
    }
    asked.delete(id)
    if (worker) load.set(worker, load.get(worker) - 1)
    if (bitmap) {
      texture.image = bitmap
      // Its rows are already in the order the graphics card wants.
      texture.flipY = false
      texture.needsUpdate = true
      texture.onUpdate = () => letGo(texture, paint)
      finished.push(texture)
    } else if (!order.missing) paint()
    settle()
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
    // Whether anybody is there to paint.
    get open() { return open },
    // The finished sheets that nobody has fetched so far, up to this many pixels at a time.
    collect(pixels = 4e6) {
      const some = []
      while (finished.length && pixels > 0) {
        const texture = finished.shift()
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
      // A painter may have failed while the town was taking shape. Keep
      // tracking new orders that cannot be drawn synchronously yet.
      if (!open && !args[0]?.pendingPhotos) return false
      // Some sheets take ten times as long as others, so go by what is left to do.
      const id = ++count, names = Object.keys(args[0]?.files ?? {})
      const worker = open && workers.reduce((a, b) => load.get(b) < load.get(a) ? b : a)
      const photos = names.length ? Promise.all(Object.values(args[0].files)) : null
      if (worker) load.set(worker, load.get(worker) + 1)
      const order = { texture, paint, photos, worker }
      order.settled = new Promise(resolve => { order.settle = resolve })
      asked.set(id, order)
      // Whoever draws with it before it is dry gets it from the page.
      if (!photos) {
        paintOnDemand(texture, () => finish(id))
        texture.needsUpdate = true
      }
      if (photos) photos.then(files => {
        order.photos = null
        // The batch reports a missing source by URL. Drawing it here
        // would instead throw from the canvas with a null image.
        order.missing = files.includes(undefined)
        if (order.missing || order.byHand || !open) return finish(id)
        worker.postMessage([id, name, [{ files: Object.fromEntries(names.map((n, i) => [n, files[i]])) }, ...args.slice(1)]])
      })
      else worker.postMessage([id, name, args])
      return true
    },
    // Everything that has been ordered so far. After a while the page paints what is missing. A
    // worker that has gone quiet may only be slow, so it goes on with what is ordered later.
    async dry(limit = 10000) {
      const orders = [...asked], late = setTimeout(() => orders.forEach(([id]) => finish(id)), limit)
      await Promise.all(orders.map(([, { settled }]) => settled))
      clearTimeout(late)
    },
    close,
  }
}

// While software WebGL builds the town, a single worker can paint the
// sheets in upload order. Take one finished bitmap per loading pause.
// Uploading releases the bitmap. Anything beyond the budget is still
// available to its material on first sight.
export function stagePaint(renderer, shop, pixels = 64e6) {
  return () => {
    if (!pixels) return
    const [sheet] = shop.collect(1)
    if (!sheet) return
    const { width, height } = sheet.image
    if (width * height > pixels) return
    renderer.initTexture(sheet)
    pixels -= width * height
  }
}
