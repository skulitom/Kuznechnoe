import * as T from 'three'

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

// The browser decodes an image element on the main thread, when it is first
// drawn. Decode a second copy in the background while the town is being built
// and hand that to the graphics card. `most` limits the copies that wait there,
// in megapixels. Without it every picture takes the ordinary way. `watch` sees
// each file on its way.
export function pictures(most = 0, watch = file => file) {
  const queue = []
  let waiting = 0, supported
  const free = []
  const room = () => new Promise(resolve => free.push(resolve))
  async function decode(blob, size) {
    supported ??= flips().catch(() => false)
    if (!await supported) return
    // Let a picture larger than the whole allowance through on its own.
    while (waiting && waiting + size > most) await room()
    waiting += size
    // The same bytes as an upload of the element, with rows already reversed.
    return createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      .catch(() => release(size))
  }
  function release(size) {
    waiting -= size
    for (const resolve of free.splice(0)) resolve()
  }

  // A group of files that some stage of loading depends on.
  function batch() {
    const files = []
    let failed
    function load(url) {
      const texture = new T.Texture(), image = new Image()
      const file = fetch(url, { priority: 'low' }).then(async response => {
        if (!response.ok) throw new Error(response.status)
        const blob = await response.blob(), local = URL.createObjectURL(blob)
        await new Promise((resolve, reject) => {
          image.onload = resolve
          image.onerror = reject
          image.src = local
        }).finally(() => URL.revokeObjectURL(local))
        texture.image = image
        texture.needsUpdate = true
        const size = image.naturalWidth * image.naturalHeight / 1e6
        if (most) queue.push({ texture, size, bitmap: decode(blob, size) })
      }).catch(() => { failed ??= url })
      files.push(watch(file))
      return texture
    }
    async function ready() {
      await Promise.all(files)
      if (failed) throw new Error('Failed to load ' + failed)
    }
    return { load, ready }
  }

  // Call once the materials have chosen the colour space and filters. The
  // element goes back afterwards, since it only holds the compressed file.
  async function upload(renderer) {
    while (queue.length) {
      const { texture, size, bitmap } = queue.shift()
      const decoded = await bitmap
      if (!decoded) continue
      const { image } = texture
      texture.image = decoded
      texture.flipY = false
      renderer.initTexture(texture)
      texture.image = image
      texture.flipY = true
      decoded.close()
      release(size)
    }
  }
  return { batch, upload }
}
