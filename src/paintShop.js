// Painting a sheet takes the page up to a fifth of a second, and there are more
// than a hundred of them. While the town is built, painters that need nothing
// from the page work in the background instead. The page gets the texture at
// once and the picture when it is dry.
const newWorker = () => new Worker(new URL('./paintWorker.js', import.meta.url), { type: 'module' })

export function paintShop(hire = newWorker, hands = 2) {
  const asked = new Map(), waiting = []
  let workers = [], count = 0, open = true, warm = 0, start
  const started = new Promise(resolve => { start = resolve })
  function finish(id, bitmap) {
    const order = asked.get(id)
    if (!order) return
    asked.delete(id)
    const { texture, paint } = order
    if (bitmap) {
      texture.image = bitmap
      // Its rows are already in the order the graphics card wants.
      texture.flipY = false
      texture.needsUpdate = true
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
      worker.onmessage = ({ data: [id, bitmap] }) => {
        if (id !== 'ready') finish(id, bitmap)
        else if (++warm === hands) start()
      }
      worker.onerror = worker.onmessageerror = close
    }
  } catch { close() }
  return {
    // A worker cannot begin while the page is busy, so give them a moment first.
    async ready(limit = 500) {
      const late = setTimeout(start, limit)
      await started
      clearTimeout(late)
    },
    // False means that the page has to paint this one itself.
    order(texture, [name, ...args], paint) {
      if (!open) return false
      asked.set(++count, { texture, paint })
      workers[count % workers.length].postMessage([count, name, args])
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
