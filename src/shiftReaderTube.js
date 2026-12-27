import * as T from 'three'

// A small raster keeps the scan lines and frozen time legible without a canvas.
const w = 128, h = 96
function frame(lit) {
  const pixels = new Uint8Array(w * h * 4)
  const field = new Uint8Array(w * h)
  const bar = (x, y, width, height, tone = 190) => {
    for (let j = y; j < y + height; j++) field.fill(tone, j * w + x, j * w + x + width)
  }
  // The window at dawn.
  bar(20, 24, 34, 33)
  bar(23, 27, 28, 27, 25)
  for (let y = 0; y < 8; y++) {
    const r = Math.round(Math.sqrt(64 - y * y))
    bar(41 - r, 50 - y, 2 * r, 1, 220)
  }
  bar(23, 50, 28, 2)
  bar(35, 27, 3, 26)
  bar(23, 34, 28, 3)
  bar(16, 57, 42, 3)
  // The desk lamp bends at the elbow. Cast the beam behind the printer.
  const white = 218
  if (lit) {
    for (let y = 0; y < 33; y++) bar(65, 25 + y, 10 + Math.floor(.6 * y), 1, 168 - y * 3)
    bar(65, 58, 23, 2, 196)
  }
  bar(61, 57, 11, 3, white)
  for (let i = 0; i < 21; i++) {
    bar(59 + Math.round(.30 * i), 37 + i, 3, 1, white)
    bar(59 + Math.round(.48 * i), 37 - i, 3, 1, white)
  }
  bar(58, 35, 5, 5, white)
  bar(60, 37, 1, 1, 0)
  for (let i = 0; i < 12; i++) {
    const edge = 30 - Math.floor(i * .6), height = 10 - Math.abs(i - 5)
    bar(65 + i, edge - height, 1, height, white)
    bar(65 + i, edge, 1, 2, lit ? white : 52)
  }
  // Printer and the sheet coming through the rollers.
  bar(83, 27, 18, 15)
  bar(85, 29, 14, 11, 45)
  bar(87, 32, 10, 2)
  bar(87, 36, 7, 2)
  bar(75, 39, 34, 18)
  bar(79, 44, 26, 10, 5)
  bar(101, 46, 2, 2, 240)
  bar(84, 48, 14, 10)
  bar(82, 58, 18, 2)
  bar(74, 60, 37, 2)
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
