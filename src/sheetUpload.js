// The browser turns a painted sheet upside down for the graphics card one
// pixel at a time, and the walk waits for it. Reading the sheet, swapping its
// rows and sending the bytes gives the card exactly the same picture in a
// quarter of the time.
export function quickSheets(gl, read = readable) {
  const send = gl.texSubImage2D.bind(gl)
  let honest
  gl.texSubImage2D = (...args) => {
    const sheet = args.at(-1)
    if (!painted(sheet) || !gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL) || gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL) ||
        args.at(-3) !== gl.RGBA || args.at(-2) !== gl.UNSIGNED_BYTE || !(honest ??= read())) return send(...args)
    const picture = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height)
    upend(picture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    try {
      send(...args.slice(0, -1), picture)
    } finally {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    }
  }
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
