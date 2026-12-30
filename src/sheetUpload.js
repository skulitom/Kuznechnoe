// A later strip bypasses the outer WebGL wrapper. Keep its actual upload
// calls together so an opt-in freeze recording can time those too.
const transfers = new WeakMap()
export const textureTransfers = gl => transfers.get(gl) ?? gl

// The browser turns a painted sheet upside down for the graphics card one
// pixel at a time, and the walk waits for it. Reading the sheet, swapping its
// rows and sending the bytes gives the card exactly the same picture in a
// quarter of the time.
export function quickSheets(gl, read = readable) {
  const write = { texSubImage2D: gl.texSubImage2D.bind(gl), generateMipmap: gl.generateMipmap.bind(gl) }
  transfers.set(gl, write)
  const bind = gl.bindTexture.bind(gl), drop = gl.deleteTexture.bind(gl)
  const halfway = new Map()
  let honest, opened = null, reset = false
  function finish(texture) {
    const sheet = halfway.get(texture)
    if (sheet) {
      halfway.delete(texture)
      arrived(sheet.picture)
    }
  }
  gl.canvas?.addEventListener('webglcontextlost', () => {
    // A new renderer uploads from the first row. Abandon the old strips
    // even if the context comes back before their next turn.
    reset = true
    for (const texture of halfway.keys()) finish(texture)
  })
  // A way to send some rows of a sheet, counted from the bottom, if there is one.
  function rowsOf(sheet, format, type) {
    if (format !== gl.RGBA || type !== gl.UNSIGNED_BYTE) return
    const { width, height } = sheet
    // A picture from a worker has its rows in order already.
    if (typeof ImageBitmap !== 'undefined' && sheet instanceof ImageBitmap) return opened && ((from, count) => {
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, from)
      try {
        write.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, width, count, format, type, sheet)
      } finally {
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
      }
    })
    if (!painted(sheet) || !gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL) || gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL) || !(honest ??= read())) return
    return (from, count) => {
      const picture = sheet.getContext('2d').getImageData(0, height - from - count, width, count)
      upend(picture)
      // By the time of a later part, the settings may be those of another picture.
      const kept = [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL].filter(key => gl.getParameter(key))
      for (const key of kept) gl.pixelStorei(key, false)
      try {
        write.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, width, count, format, type, new Uint8Array(picture.data.buffer))
      } finally {
        for (const key of kept) gl.pixelStorei(key, true)
      }
    }
  }
  function goOn(texture, most = Infinity) {
    const sheet = halfway.get(texture), before = gl.getParameter(gl.TEXTURE_BINDING_2D), count = Math.min(most, sheet.height - sheet.sent)
    bind(gl.TEXTURE_2D, texture)
    sheet.rows(sheet.sent, count)
    sheet.sent += count
    if (sheet.sent === sheet.height) {
      if (sheet.blurred) write.generateMipmap(gl.TEXTURE_2D)
      finish(texture)
    }
    bind(gl.TEXTURE_2D, before)
  }
  gl.texSubImage2D = (...args) => {
    const [target, level, x, y, format, type, sheet] = args
    const rows = args.length === 7 && target === gl.TEXTURE_2D && !level && !x && !y && rowsOf(sheet, format, type)
    if (!rows) return write.texSubImage2D(...args)
    const { width, height } = sheet
    // The smaller copies of a sheet that cannot be halved evenly would be rounded in another way.
    if (!opened || width * height <= 2 * portion || width % 8 || height % 8) return rows(0, height)
    opened.texture = gl.getParameter(gl.TEXTURE_BINDING_2D)
    if (!opened.texture) return
    underway.set(sheet, (underway.get(sheet) ?? 0) + 1)
    finish(opened.texture)
    halfway.set(opened.texture, Object.assign(opened, { rows, width, height, picture: sheet, sent: 0 }))
  }
  gl.generateMipmap = target => {
    const sheet = opened?.texture && target === gl.TEXTURE_2D && halfway.get(gl.getParameter(gl.TEXTURE_BINDING_2D))
    if (sheet) sheet.blurred = true
    else write.generateMipmap(target)
  }
  // Something draws with a sheet that is still on its way. It gets the rest at once.
  gl.bindTexture = (target, texture) => {
    if (halfway.size && !opened && halfway.has(texture)) goOn(texture)
    bind(target, texture)
  }
  gl.deleteTexture = texture => {
    finish(texture)
    // Three can still have a dispose listener from the old context.
    if (reset && gl.isTexture?.(texture) === false) return
    drop(texture)
  }
  slowly.set(gl, function* (start) {
    const mine = opened = {}
    try { start() } finally { opened = null }
    const { texture } = mine
    while (halfway.get(texture) === mine) {
      goOn(texture, Math.ceil(portion / mine.width))
      yield
    }
  })
}

// A large sheet still takes longer than a frame has to spare. During a walk it
// can go to the graphics card a few rows at a time, with a pause after each part.
const slowly = new WeakMap(), portion = 256 * 1024
export const sendSheet = (renderer, map) => {
  const start = () => renderer.initTexture(map), gradual = slowly.get(renderer.getContext?.())
  if (gradual) return gradual(start)
  start()
  return []
}

// A bitmap keeps its memory until it is closed. One that is still on its way to
// the graphics card has to arrive first.
const underway = new WeakMap(), unwanted = new WeakSet()
export function discard(picture) {
  if (underway.has(picture)) unwanted.add(picture)
  else picture?.close?.()
}
function arrived(picture) {
  const count = underway.get(picture)
  if (count > 1) return underway.set(picture, count - 1)
  underway.delete(picture)
  if (unwanted.delete(picture)) picture.close?.()
}

// Only a sheet that is kept in memory. One on the graphics card would have to
// come back first. Asking a canvas for the wrong kind of context gives null.
const painted = sheet => typeof HTMLCanvasElement !== 'undefined' && sheet instanceof HTMLCanvasElement &&
  !!sheet.getContext('2d')?.getContextAttributes?.().willReadFrequently

export function upend({ data, width, height }) {
  const pixels = new Uint32Array(data.buffer), row = new Uint32Array(width)
  for (let top = 0, low = (height - 1) * width; top < low; top += width, low -= width) {
    row.set(pixels.subarray(top, top + width))
    pixels.copyWithin(top, low, low + width)
    pixels.set(row, low)
  }
}

// Some browsers add noise to what a page reads, so that it cannot recognise
// the visitor. Leave the pictures to the browser there.
function readable() {
  const canvas = document.createElement('canvas'), side = canvas.width = canvas.height = 32
  const g = canvas.getContext('2d', { willReadFrequently: true })
  const tone = (x, y) => [x * 8, y * 8, (x * y) % 256]
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    g.fillStyle = `rgb(${tone(x, y)})`
    g.fillRect(x, y, 1, 1)
  }
  const { data } = g.getImageData(0, 0, side, side)
  return data.every((value, i) => value === [...tone(i / 4 % side | 0, i / 4 / side | 0), 255][i % 4])
}
