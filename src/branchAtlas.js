import * as T from 'three'
import { barkMarks } from './barkMarks.js'
import { bilberry, frond } from './plantAtlas.js'
import { away } from './sheet.js'

// Each square starts at the branch collar (bottom centre). Draw dormant
// twigs separately so winter keeps the very same forks behind the leaves.
export const branchPaint = surface => away(surface, 'branchPaint')(1536, 1024, g => {
  let seed = 71
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  g.lineCap = 'round'
  function stroke(x, y, a, b, r, colour) {
    g.strokeStyle = colour
    g.lineWidth = r
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(a, b)
    g.stroke()
  }
  // The red channel separates the woody skeleton from green growth.
  function blade(x, y, angle, length, width, value) {
    const dx = Math.sin(angle),
      dy = -Math.cos(angle)
    const tipX = x + dx * length,
      tipY = y + dy * length
    const a = x + dx * length * 0.45,
      b = y + dy * length * 0.45
    g.fillStyle = 'rgb(0,' + Math.round(value) + ',0)'
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(a + dy * width, b - dx * width, tipX, tipY)
    g.quadraticCurveTo(a - dy * width, b + dx * width, x, y)
    g.fill()
  }

  for (let i = 0; i < 3; i++) {
    g.save()
    g.translate(i * 512, 0)
    const pine = i === 0,
      birch = i === 1
    const leaves = []
    function grow(x, y, angle, len, size, order) {
      const n = order === 0 ? 7 : 8
      const bend = (rand() - 0.5) * 0.61 + Math.sign(angle) * (order === 0 && birch ? 0.96 : pine ? 0.04 : 0.17)
      const light = 0.66 + rand() * 0.34
      let sign = rand() > 0.5 ? 1 : -1
      for (let j = 0; j < n; j++) {
        const t = (j + 1) / n
        angle += bend / n + (rand() - 0.5) * 0.24
        const u = x + (Math.sin(angle) * len) / n,
          v = y - (Math.cos(angle) * len) / n
        stroke(x, y, u, v, Math.max(0.95, size * (1 - 0.88 * t)), '#e93a00')
        if (order > 0 && j >= 1) {
          const side = angle + sign * (0.49 + rand() * 0.58)
          grow(u, v, side, len * (pine ? 0.5 : 0.44) * (1.32 - 0.65 * t), size * 0.41, order - 1)
          sign = -sign
        } else if (!order) {
          for (let k = 0; k < (pine ? 7 : 4); k++) {
            const turn = (k % 2 ? 1 : -1) * (0.28 + rand() * 1.44)
            const l = pine ? 9 + rand() * 15 : 7 + rand() * (birch ? 10 : 13)
            const f = rand()
            leaves.push([
              x + (u - x) * f,
              y + (v - y) * f,
              angle + turn,
              l,
              pine ? 1.5 + rand() * 1.7 : l * (0.37 + rand() * 0.38),
              light * (89 + rand() * 160),
            ])
          }
        }
        x = u
        y = v
      }
    }
    // Fit the outermost leaves inside the tile even for a crooked spray.
    g.beginPath()
    g.rect(4, 4, 504, 504)
    g.clip()
    for (const a of [0, -0.31, 0.33]) {
      grow(256, 508, a, a === 0 ? 365 : 302, 8.5, 2)
    }
    g.restore()
    if (!pine) g.drawImage(g.canvas, i * 512, 0, 512, 512, i * 512, 512, 512, 512)
    g.save()
    g.translate(i * 512, 0)
    g.beginPath()
    g.rect(4, 4, 504, 504)
    g.clip()
    for (const leaf of leaves) blade(...leaf)
    g.restore()
  }
  g.save()
  g.translate(0, 512)
  // Split the ground layer in two without growing the crown atlas.
  g.scale(1, 2)
  for (const draw of [frond, bilberry]) {
    g.save()
    g.beginPath()
    g.rect(3, 2, 250, 253)
    g.clip()
    draw(g, rand)
    g.restore()
    g.translate(256, 0)
  }
  g.restore()
})

// The sheet of twigs and the bark are made once, by the paint shop if there is one. So
// whoever asks first brings the shop along.
let twigs, bark
export function branchAtlas(shop) {
  if (twigs) return twigs
  const texture = twigs = new T.Texture()
  texture.anisotropy = 2
  branchPaint((width, height, draw, { away: order }) => {
    function paint() {
      const sheet = document.createElement('canvas')
      sheet.width = width
      sheet.height = height
      draw(sheet.getContext('2d', { willReadFrequently: true }))
      texture.image = sheet
      texture.needsUpdate = true
    }
    if (!shop?.order(texture, order, paint)) paint()
  })
  return texture
}

export function barkTexture(shop) {
  if (bark) return bark
  const texture = bark = new T.DataTexture(null, 512, 1024)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  function paint() {
    texture.image = barkMarks()
    // The page does not turn plain numbers over either.
    texture.flipY = false
    texture.needsUpdate = true
  }
  if (!shop?.order(texture, ['barkMarks'], paint)) paint()
  return texture
}
