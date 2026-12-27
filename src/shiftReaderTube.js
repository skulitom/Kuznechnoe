import * as T from 'three'

// One monochrome frame on the curved tube. A small raster keeps the
// scan lines and frozen time legible without a canvas or a video player.
function frame() {
  const w = 128, h = 96, pixels = new Uint8Array(w * h * 4)
  const field = new Uint8Array(w * h)
  const bar = (x, y, width, height, tone = 190) => {
    for (let j = y; j < y + height; j++) field.fill(tone, j * w + x, j * w + x + width)
  }
  // The window at dawn.
  bar(23, 24, 34, 33)
  bar(26, 27, 28, 27, 25)
  for (let y = 0; y < 8; y++) {
    const r = Math.round(Math.sqrt(64 - y * y))
    bar(44 - r, 50 - y, 2 * r, 1, 220)
  }
  bar(26, 50, 28, 2)
  bar(38, 27, 3, 26)
  bar(26, 34, 28, 3)
  bar(19, 57, 42, 3)
  // Printer and the sheet coming through the rollers.
  bar(78, 27, 18, 15)
  bar(80, 29, 14, 11, 45)
  bar(82, 32, 10, 2)
  bar(82, 36, 7, 2)
  bar(70, 39, 34, 18)
  bar(74, 44, 26, 10, 5)
  bar(96, 46, 2, 2, 240)
  bar(79, 48, 14, 10)
  bar(77, 58, 18, 2)
  bar(69, 60, 37, 2)
  bar(64, 42, 2, 10, 235)
  bar(60, 46, 10, 2, 235)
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
    const light = (.96 - .27 * d) * scan * (37 + field[y * w + x])
    const i = ((h - 1 - y) * w + x) * 4
    pixels[i] = .68 * light
    pixels[i + 1] = light
    pixels[i + 2] = .84 * light
    pixels[i + 3] = 255
  }
  const map = new T.DataTexture(pixels, w, h)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function shiftTube() {
  // Match the glass of oldSetParts, just clear of its surface. Its face
  // points down the local -Z axis, so the viewer's right is local -X.
  const shell = new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    .scale(.2, .022, .16).rotateX(-Math.PI / 2)
  const { position, uv } = shell.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, .5 - position.getX(i) / .4, .5 + position.getY(i) / .32)
  const tube = new T.Mesh(shell, new T.MeshBasicMaterial({ map: frame(), toneMapped: false }))
  tube.name = 'frozen broadcast'
  tube.position.set(-.075, .275, -.184)
  tube.raycast = () => {}
  return tube
}
