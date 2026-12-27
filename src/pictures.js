import * as T from 'three'
import { download } from './assets.js'
import { cutouts, landscapeTextures, photographs, sizes, townTextures } from './sceneAssets.js'

// On a software desktop with room to spare, decode the ground and wall
// textures alongside construction. A first terrain draw alone can ask
// for six of these maps at once. Share the 17 MP queue between them and
// keep at most 54 MP of walls resident. Small devices still load on demand.
export function picturePlan(software, coarse, memory) {
  if (software) {
    const early = new Set()
    if (!coarse && memory >= 8) {
      for (const name of landscapeTextures) early.add(name)
      let left = 54e6
      for (const name of photographs) {
        const [w, h] = sizes[name], pixels = w * h
        if (pixels < 8e6 || pixels > 17e6 || pixels > left) continue
        early.add(name)
        left -= pixels
      }
    }
    return { limit: early.size ? 17 : 0, decoded: name => early.has(name) }
  }
  return {
    limit: coarse ? 17 : 72,
    decoded: name => !cutouts.includes(name) && !(coarse && (townTextures.includes(name) || photographs.includes(name))),
  }
}

// Ignored options would leave a picture upside down. Try them on two pixels.
async function flips() {
  const pixels = new ImageData(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]), 1, 2)
  const bitmap = await createImageBitmap(pixels, { imageOrientation: 'flipY' })
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 2
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.drawImage(bitmap, 0, 0)
  bitmap.close()
  return g.getImageData(0, 0, 1, 1).data[0] === 0
}

// The same bytes as an upload of the element, with rows already reversed.
const options = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }

// The page itself has to read each file before the browser will decode it, and
// it has no time for that while it builds the town. A worker always has.
const script = `onmessage = ({ data: [id, blob, options] }) => createImageBitmap(blob, options).then(
  bitmap => postMessage([id, bitmap], [bitmap]),
  () => postMessage([id]))`

export function decoder() {
  const plain = blob => createImageBitmap(blob, options)
  // The offline editions allow no workers.
  if (typeof Worker === 'undefined' || globalThis.bundledAssets) return { decode: plain, close() {} }
  const asked = new Map()
  let worker, count = 0
  function giveUp() {
    worker?.terminate()
    worker = null
    for (const { blob, resolve } of asked.values()) resolve(plain(blob))
    asked.clear()
  }
  try {
    const address = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }))
    worker = new Worker(address)
    URL.revokeObjectURL(address)
    worker.onerror = worker.onmessageerror = giveUp
    worker.onmessage = ({ data: [id, bitmap] }) => {
      const { blob, resolve } = asked.get(id)
      asked.delete(id)
      resolve(bitmap ?? plain(blob))
    }
  } catch { giveUp() }
  return {
    decode(blob) {
      if (!worker) return plain(blob)
      return new Promise(resolve => {
        asked.set(++count, { blob, resolve })
        worker.postMessage([count, blob, options])
      })
    },
    close: giveUp,
  }
}

// Everything the graphics card is told about a picture when it receives it.
const settings = t => [t.colorSpace, t.wrapS, t.wrapT, t.minFilter, t.magFilter, t.anisotropy, t.generateMipmaps, t.premultiplyAlpha, t.format, t.type].join()

// The browser decodes an image element on the main thread, when it is first
// drawn. Decode a second copy in the background while the town is being built
// and hand that to the graphics card. `most` limits the copies that wait there,
// in megapixels. Without it every picture takes the ordinary way. `watch` sees
// each file on its way.
export function pictures(most = 0, watch = file => file) {
  const queue = [], sent = []
  // Count whole pixels. Rounding errors in megapixels can keep an empty
  // queue just above zero and block a picture that must go through alone.
  const limit = most * 1e6
  // Starting a worker needs the page as well, so do that before the page is busy.
  const helper = most ? decoder() : null
  let waiting = 0, supported
  // First come, first served. A picture that slipped past a larger one could
  // hold the room that the larger one is waiting for.
  const line = []
  function admit() {
    // Let a picture larger than the whole allowance through on its own.
    while (line.length && (!waiting || waiting + line[0].size <= limit)) {
      const { size, start } = line.shift()
      waiting += size
      start()
    }
  }
  function release(size) {
    waiting -= size
    admit()
  }
  async function decode(blob, size) {
    supported ??= flips().catch(() => false)
    if (!await supported) return
    // Ask the worker right away. The page may be busy for seconds after this.
    return new Promise(resolve => {
      line.push({ size, start: () => resolve(helper.decode(blob).catch(() => release(size))) })
      admit()
    })
  }

  async function open(url, image) {
    const response = await download(url, { priority: 'low' })
    if (!response.ok) throw new Error(response.status)
    const blob = await response.blob(), local = URL.createObjectURL(blob)
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = reject
      image.src = local
    }).finally(() => URL.revokeObjectURL(local))
    return blob
  }

  // A group of files that some stage of loading depends on. Nobody watches a group that is
  // fetched `after` something else.
  function batch(after) {
    const files = []
    let failed
    function load(url, sent = true) {
      const texture = new T.Texture(), image = new Image()
      const file = (after ? after.then(() => open(url, image)) : open(url, image)).catch(error => {
        // An older browser cannot read an AVIF.
        if (!url.endsWith('.avif')) throw error
        return open(url.replace(/avif$/, 'webp'), image)
      }).then(blob => {
        texture.image = image
        texture.needsUpdate = true
        if (!most || !sent) return blob
        const size = image.naturalWidth * image.naturalHeight
        const picture = { texture, size, bitmap: decode(blob, size) }
        picture.bitmap.then(bitmap => { picture.decoded = bitmap })
        queue.push(picture)
        return blob
      }).catch(() => { failed ??= url })
      // For a painter in a worker, which has no use for an element.
      texture.userData.file = file
      files.push(after ? file : watch(file))
      return texture
    }
    async function ready() {
      await Promise.all(files)
      if (failed) throw new Error('Failed to load ' + failed)
    }
    return { load, ready }
  }

  // The element goes back afterwards, since it only holds the compressed file.
  function send(renderer, { texture, size }, bitmap) {
    const { image } = texture
    texture.image = bitmap
    texture.flipY = false
    renderer.initTexture(texture)
    texture.image = image
    texture.flipY = true
    bitmap.close()
    release(size)
    sent.push({ texture, chosen: settings(texture) })
  }

  // Hand over what is decoded so far, and make room for the rest. Leave out
  // the pictures whose materials come later.
  function uploadSome(renderer, later = [], most = Infinity) {
    for (let i = 0; i < queue.length && most >= 1;) {
      const picture = queue[i]
      if (!picture.decoded || later.includes(picture.texture)) {
        i++
        continue
      }
      queue.splice(i, 1)
      send(renderer, picture, picture.decoded)
      most--
    }
  }

  // Call once the materials have chosen the colour space and filters.
  async function upload(renderer, limit = 10000) {
    // Decode on the page after all if the worker has gone quiet.
    const late = setTimeout(() => helper?.close(), limit)
    while (queue.length) {
      const picture = queue.shift(), bitmap = await picture.bitmap
      if (bitmap) send(renderer, picture, bitmap)
    }
    clearTimeout(late)
    helper?.close()
    // A material may have changed its mind since. Then send the picture again.
    for (const { texture, chosen } of sent.splice(0)) if (settings(texture) !== chosen) texture.needsUpdate = true
  }
  return { batch, uploadSome, upload }
}
