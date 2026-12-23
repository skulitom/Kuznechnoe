import * as T from 'three'
import { fittingsPaint, signSheet } from './photoPaint.js'

// Only public-domain detail samples from the existing Commons photographs.
// The two source walls are almost frontal. Keep the brick courses horizontal.
export function masonry(surface, assets) {
  const brick = surface(1024, 512, (g, w, h) => {
    g.fillStyle = '#fffaf1'
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.73
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        g.drawImage(assets.town.image, 714, 167, 197, 48, i * 512, j * 256, 512, 256)
      }
    g.globalCompositeOperation = 'multiply'
    g.globalAlpha = 0.16
    g.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
  })
  const concrete = surface(768, 768, (g, w, h) => {
    g.fillStyle = '#f8f7f2'
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.42
    g.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
    // Rain beneath the horizontal joints.
    for (let i = 0; i < 48; i++) {
      let grad = g.createLinearGradient(0, 0, 0, 19 + Math.sin(i * 57) ** 4 * 470)
      grad.addColorStop(0, 'rgba(71,61,47,.24)')
      grad.addColorStop(1, 'rgba(74,60,45,0)')
      g.fillStyle = grad
      g.fillRect((i * 279.3) % w, 0, 2 + (i % 9) * 3, h)
    }
    g.fillStyle = '#585654'
    g.globalAlpha = 0.6
    g.fillRect(0, 0, 6, h)
    g.fillRect(0, 0, w, 7)
    g.fillStyle = '#fff'
    g.fillRect(6, 0, 3, h)
    g.fillRect(0, 7, w, 3)
  })
  return { brick, concrete }
}

export function fittings(surface, assets, buildings, architecture) {
  const plates = buildings.filter(
    ([id, , , , , number]) => number && (architecture[id] || id === 223392967 || id === 223392934),
  )
  const ids = new Map(plates.map(([id], i) => [id, i + 32]))
  const signs = plates.map(([id, , , , , number]) => [architecture[id] ? architecture[id]['addr:street'] || '' : 'Приозерское шоссе', number])
  const { notices, cols, rows } = signSheet(signs)
  const texture = fittingsPaint(surface, assets, signs)
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  function uv(i) {
    const x = i % cols,
      y = Math.floor(i / cols)
    const l = (x + 0.025) / cols,
      r = (x + 0.975) / cols,
      t = 1 - (y + 0.035) / rows,
      b = 1 - (y + 0.965) / rows
    return [l, b, r, b, r, t, l, t]
  }
  return { texture, uv, ids, notices, rows }
}
