import * as T from 'three'

// A small raster keeps the scan lines and frozen time legible without a canvas.
const w = 128, h = 96
function frame(lit) {
  const pixels = new Uint8Array(w * h * 4)
  const field = new Uint8Array(w * h)
  const bar = (x, y, width, height, tone = 190) => {
    for (let j = y; j < y + height; j++) field.fill(tone, j * w + x, j * w + x + width)
  }
  // The view from the chair. Match the desk in the flat and the drawing
  // seen up close. Nothing in the fixed 05:59 row changes with the lamp.
  const white = 218
  bar(16, 12, 55, 32, 120)
  bar(18, 14, 51, 28, 28)
  bar(42, 14, 2, 27, 120)
  bar(18, 24, 51, 2, 120)
  // The printer in front of the window.
  bar(23, 31, 13, 12)
  bar(25, 33, 9, 8, 5)
  bar(17, 40, 24, 14)
  bar(21, 46, 16, 6, 5)
  bar(19, 43, 2, 2, 245)
  bar(24, 49, 10, 8)
  bar(20, 57, 18, 1)
  // White monitor, little camera, two wooden speakers.
  bar(49, 22, 29, 23, white)
  bar(51, 25, 25, 18, 3)
  bar(61, 19, 5, 3, 240)
  bar(62, 45, 3, 5, white)
  bar(58, 50, 11, 2, white)
  for (const x of [43, 79]) {
    bar(x, 37, 5, 14, 155)
    bar(x + 1, 40, 3, 2, 15)
    bar(x + 1, 45, 3, 4, 15)
  }
  bar(49, 55, 29, 4, 120)
  bar(89, 52, 5, 3)
  bar(86, 55, 11, 2, white)
  // The beam falls on the carbon by the saucer, clear of the monitor.
  if (lit) {
    for (let y = 0; y < 30; y++) bar(89 - Math.floor(.14 * y), 30 + y, 10 + Math.floor(.5 * y), 1, 175 - y * 3)
    bar(87, 58, 21, 2, white)
  }
  bar(99, 55, 13, 3, white)
  for (let i = 0; i < 22; i++) {
    bar(98 + Math.round(.33 * i), 34 + i, 3, 1, white)
    bar(98 + Math.round(.31 * i), 34 - i, 3, 1, white)
  }
  bar(94, 13, 13, 3, white)
  bar(94, 15, 3, 6, white)
  bar(97, 32, 5, 5, white)
  bar(99, 34, 1, 1, 0)
  for (let i = 0; i < 12; i++) {
    const edge = 27 + Math.floor(i * .25), height = 10 - Math.abs(i - 5)
    bar(88 + i, edge - height, 1, height, white)
    bar(88 + i, edge, 1, 2, lit ? white : 52)
  }
  bar(14, 60, 100, 2)
  bar(47, 58, 33, 7, 16)
  bar(49, 58, 29, 1, 135)
  // 05:59. The picture never advances to the next minute.
  const digits = { 0: [7, 5, 5, 5, 7], 5: [7, 4, 7, 1, 7], 9: [7, 5, 7, 1, 7] }
  for (const [i, key] of [...'05:59'].entries()) {
    const x = 36 + 12 * i
    const glyph = digits[key] ?? [0, 2, 0, 2, 0]
    for (let y = 0; y < 5; y++) for (let col = 0; col < 3; col++)
      if (glyph[y] & (4 >> col)) bar(x + 3 * col, 68 + y * 3, 3, 3, 235)
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const scan = y % 2 ? .82 : 1, d = ((x - 64) / 64) ** 2 + ((y - 48) / 48) ** 2
    const tone = field[y * w + x], light = (.96 - .27 * d) * scan * (37 + tone)
    const i = ((h - 1 - y) * w + x) * 4
    pixels[i] = tone === white ? light : .68 * light
    pixels[i + 1] = light
    pixels[i + 2] = tone === white ? light : .84 * light
    pixels[i + 3] = 255
  }
  return pixels
}

export function shiftTube(lit = false) {
  // Match the glass of oldSetParts, just clear of its surface. Its face
  // points down the local -Z axis, so the viewer's right is local -X.
  const shell = new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    .scale(.2, .022, .16).rotateX(-Math.PI / 2)
  const { position, uv } = shell.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, .5 - position.getX(i) / .4, .5 + position.getY(i) / .32)
  // Keep one texture. Only a change at the lamp requires another upload.
  const pictures = []
  const picture = on => pictures[+on] ??= frame(on)
  const map = new T.DataTexture(picture(lit), w, h)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const tube = new T.Mesh(shell, new T.MeshBasicMaterial({ map, toneMapped: false }))
  tube.userData.setLamp = on => {
    if (on === lit) return
    lit = on
    map.image.data = picture(on)
    map.needsUpdate = true
  }
  tube.name = 'frozen broadcast'
  tube.position.set(-.075, .275, -.184)
  tube.raycast = () => {}
  return tube
}
