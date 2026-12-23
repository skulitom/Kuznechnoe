import * as T from 'three'
import { bilberry, frond } from './plantAtlas.js'

// Each square starts at the branch collar (bottom centre). Draw dormant
// twigs separately so winter keeps the very same forks behind the leaves.
export function branchAtlas() {
  const sheet = document.createElement('canvas')
  sheet.width = 1536
  sheet.height = 1024
  const g = sheet.getContext('2d', { willReadFrequently: true })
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
    if (!pine) g.drawImage(sheet, i * 512, 0, 512, 512, i * 512, 512, 512, 512)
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
  frond(g)
  g.translate(256, 0)
  bilberry(g, rand)
  g.restore()
  const texture = new T.CanvasTexture(sheet)
  texture.anisotropy = 2
  return texture
}

// Layer smaller sprays at different angles on existing street-tree forks.
// The fourth row is only used by attached clusters, leaving ground shrubs intact.
export function drawCrowns(g, sheet) {
  for (let i = 0; i < 4; i++) {
    g.save()
    g.translate(i * 512, 0)
    g.beginPath()
    g.rect(4, 4, 504, 504)
    g.clip()
    for (let j = 0; j < 13; j++) {
      const a = 2.4 * j + i * 1.57
      const y = 235 + 22 * Math.cos(j * 2.12)
      const size = 206 + 55 * Math.sin(a * 2.78)
      g.save()
      g.translate(249 + 37 * Math.sin(a), y)
      g.rotate(a)
      g.drawImage(sheet, 512 * (1 + ((i + j) % 2)), 0, 512, 512, -size * 0.57, -size, size * 1.14, size)
      g.restore()
    }
    g.restore()
  }
}

// The same clusters in winter, for the free top row of the bare sheet. The shoots rise and
// spread from the end of the branch, about a third of the way up, and none is cut off.
export function drawShoots(g, sheet) {
  const twigs = document.createElement('canvas')
  twigs.width = 1024
  twigs.height = 512
  const c = twigs.getContext('2d')
  c.drawImage(sheet, 512, 512, 1024, 512, 0, 0, 1024, 512)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = '#4b4139'
  c.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 4; i++) {
    g.save()
    g.translate(i * 512, 0)
    g.beginPath()
    g.rect(6, 6, 500, 500)
    g.clip()
    for (let j = 0; j < 13; j++) {
      const a = 1.95 * Math.sin(2.4 * j + i * 1.57)
      const size = 246 + 58 * Math.cos(a) + 22 * Math.sin(j * 2.12 + i)
      g.save()
      g.translate(256 + 12 * Math.sin(a), 334)
      g.rotate(a)
      g.drawImage(twigs, 512 * ((i + j) % 2), 0, 512, 512, -size * 0.45, -size, size * 0.9, size)
      g.restore()
    }
    g.restore()
  }
}

// Red stores longitudinal fissures, green the lenticels and areas of
// peeling white bark. Wrap the marks across both seams of the trunk.
let bark
export function barkTexture() {
  if (bark) return bark
  const w = 512,
    h = 1024,
    data = new Uint8Array(w * h * 4)
  let seed = 4921
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 130 + rand() * 50
    data[i + 1] = 221 + rand() * 32
  }
  function mark(channel, x, y, length, width, value) {
    let offset = 0
    for (let j = 0; j < length; j++) {
      offset = offset * 0.94 + rand() * 2 - 1
      const r = width * (0.4 + 0.6 * Math.sin((j / length) * Math.PI)) * (0.57 + rand() * 0.75)
      for (let k = -Math.ceil(r); k < r; k++) {
        const u = (x + (channel ? j : k + offset)) & (w - 1)
        const v = (y + (channel ? k + offset : j)) & (h - 1)
        const idx = (v * w + u) * 4 + channel
        data[idx] += (value - data[idx]) * 0.82
      }
    }
  }
  for (let i = 0; i < 3800; i++) {
    const x = rand() * w,
      y = rand() * h
    const len = 10 + rand() ** 2 * 85
    mark(0, x, y, len, 1 + rand() * 8, 70 + rand() * 166)
    mark(0, x - 3, y, len, 1.14, rand() * 67)
  }
  for (let i = 0; i < 780; i++) {
    const x = rand() * w,
      y = rand() * h
    const len = 3 + rand() ** 3 * 60
    mark(1, x, y, len, 1 + rand() ** 5 * 6, rand() * 180)
    if (i % 15 === 0)
      for (let j = 0; j < 19; j++) {
        mark(1, x + rand() * 24, y + rand() * 29, rand() * 41, 1 + rand() * 5, rand() * 84)
      }
  }
  const texture = new T.DataTexture(data, w, h)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  bark = texture
  return texture
}
