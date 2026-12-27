import { schoolHomes, schoolRow } from './schoolHomes.js'
import { terraceHomes, shopCorner } from './terraceHomes.js'
import { tradingBlock } from './tradingBlock.js'
import { terraces } from './terracePlan.js'
import { panels, photoPlane } from './projection.js'
import { doorParts } from './doorParts.js'
import { panelBlocks } from './panelBlocks.js'
import { tiledBlock } from './tiledBlock.js'
import { eaves as tiledEaves, gagarinaPanel, tiledEnd } from './tiledPlan.js'
import { wingId } from './novostroyekPlan.js'
import { railHomes } from './railHomes.js'
import { yubileynaya } from './yubileynaya.js'
import { gagarina } from './gagarina.js'
import { gagarinaOffice } from './gagarinaOffice.js'

// Original and adapted imagery by 3dfxVoodoo3, DomoPhoto, 14 July 2020.
// CC BY-SA 4.0. Source pages in public/licenses.txt. UV coordinates use
// the 1500 × 1000 originals. The atlas only contains masked sections. One
// place on it is empty.
const tiles = [286, 285, 284, 283, 282, 258, null, 318, 319, 302, 303, 304, 305, 306, 307, 308]
export const easternHeights = new Map([
  ...Array.from(terraces.keys(), (id) => [id, 16.05]),
  ...Array.from(schoolRow, ([id, no]) => [id, no === 9 ? 7.05 : 7.38]),
  [132125886, 15.95],
  [23984016, 16.04],
  [138475045, 6.8],
  [138475048, 6.8],
  [138475042, 6.8],
  [138475038, 7.02],
  [223392936, 6.98],
  [wingId, tiledEaves],
  [166152622, 15.96],
  [166152623, 15.96],
  [40810477, 15.92],
  [75039773, 15.87],
  [77045657, 15.96],
  [60382270, 7.51],
  [40810480, 15.97],
  [175525466, 15.97],
  [69713250, 15.97],
])
export const rect = (x, y, r, b) => [
  [x, y],
  [r, y],
  [r, b],
  [x, b],
]
const metal = 0x515153
export function eastHomes(scene, assets, rod, steps, canvas, Batch) {
  const schoolSkin = panels(scene, assets.schoolwork)
  const terraceSkin = panels(scene, assets.terraces, 'terraces')
  const four = panels(scene, assets.endwall)
  const skin = panels(scene, assets.eastwork)
  const tiled = tiledBlock({ scene, surface: canvas, Batch })
  function surface(id, coords, point, n = 4, m = 3, glass) {
    const cell = tiles.indexOf(id)
    if (cell < 0) throw Error('Unknown street photograph')
    const sample = photoPlane(...coords)
    skin.add(
      point,
      (s, t) => {
        const [x, y] = sample(s, t)
        return [(cell % 4) * 1024 + (x * 2) / 3, Math.floor(cell / 4) * 768 + y * 0.75]
      },
      n,
      m,
      glass,
    )
  }
  function decorate(side) {
    const { id, L, angle, box, local, at, terrace, image, shadow, base, eaves } = side
    if (!easternHeights.has(id)) return false
    function wall(k, coords, u, w, lo, hi, off = 0.024, n = 4, m = 3, glass) {
      surface(k, coords, (s, t) => local(u + w * s, hi - t * (hi - lo), off), n, m, glass)
    }
    function tile(k, coords, left, right, bottom, upper, dx, dy, off = 0.013) {
      const nx = Math.max(1, Math.round((right - left) / dx)),
        ny = Math.max(1, Math.round((upper - bottom) / dy))
      const a = (right - left) / nx,
        b = (upper - bottom) / ny
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++)
          wall(k, coords, left + i * a, a, bottom + j * b, bottom + (j + 1) * b, off, 2, 2)
    }
    const tube = (a, b, r = 0.026, c = metal) => rod(local(...a), local(...b), r, c)
    function pipe(u) {
      const y = at(u, 0.36) + 0.34
      tube([u, y, 0.185], [u, eaves - 0.39, 0.185], 0.074, 0x7b8081)
      tube([u, eaves - 0.39, 0.185], [u, eaves - 0.13, 0.39], 0.084, 0x818484)
      tube([u, y, 0.185], [u, y - 0.137, 0.452], 0.084, 0x686c6d)
      for (let h = 1.03; h < eaves - 0.47; h += 2.94) box(u, h, 0.132, 0.19, 0.054, 0.226, metal)
    }
    function entry(u, style = 20, options = {}) {
      const { w = 1.44, d = 1.34, canopy = 0x8d8c89, tent = false, roof = true, threshold = 0.17 } = options
      const y = Math.max(at(u, d) + 0.115, threshold),
        start = at(u, d)
      terrace(u, 0, w + 0.805, d + 2.67)
      const count = Math.max(1, Math.min(8, Math.round((y - start) / 0.148)))
      for (let j = 0; j < count; j++) {
        const z = d + 0.293 * j,
          top = y - (j * (y - start)) / count
        const bottom = Math.min(at(u, z), at(u, 0)) - 0.23
        box(u, (top + bottom) / 2, z / 2, w + 0.52, top - bottom, z, 0x848180)
        box(u, top - 0.046, z - 0.11, w + 0.541, 0.09, 0.246, 0xaaa59e)
        steps.add(local(u, 0, z / 2), angle, w + 0.52, z, base + top)
      }
      box(u, y + 1.09, 0.073, w + 0.14, 2.26, 0.13, 0x4e4a48)
      image(style, u, y, w, 2.147, 0.151)
      doorParts(box, u, y, 0.151, w, 2.147, style)
      const top = y + 2.389,
        r = w * 0.5 + 0.445
      shadow(u, top, 2 * r + 0.45, 1.8)
      if (!roof) return top
      if (tent) {
        for (const sign of [-1, 1]) {
          const a = u + r * sign
          side.solid.face(
            [local(a, top, 0), local(a, top, d), local(u, top + 0.51, d), local(u, top + 0.51, 0)],
            canopy,
          )
          tube([a, top, d], [u, top + 0.51, d])
          tube([a, top - 0.84, 0.055], [a, top, d])
          tube([a, top, 0.04], [a, top, d])
        }
        side.solid.face(
          [local(u - r, top, d), local(u, top + 0.51, d), local(u + r, top, d)],
          0x353033,
          null,
          [0, 1, 2],
        )
      } else {
        box(u, top, d * 0.51, 2 * r, 0.152, d + 0.106, canopy)
        box(u, top + 0.103, d * 0.51, 2 * r + 0.109, 0.054, d + 0.173, metal)
        side.tops?.roof?.ledges?.push([local(u - r, top + .08, d + .1), local(u + r, top + .08, d + .1)])
        for (const sign of [-1, 1])
          tube(
            [u + sign * (r - 0.17), top - 0.59, 0.08],
            [u + sign * (r - 0.17), top - 0.059, d - 0.09],
            0.037,
          )
      }
      box(u, top - 0.13, 0.108, 0.22, 0.096, 0.204, 0xe5d9bb)
      return top
    }
    const data = { ...side, surface, wall, tile, tube, pipe, entry, rect, forward: Math.cos(angle) > 0 }
    if (schoolRow.has(id)) schoolHomes({ ...data, ...tiled.brickWindows(data) }, schoolSkin)
    else if (id === 23984016) tradingBlock({ ...data, ...tiled.brickWindows(data) }, terraceSkin)
    else if (terraces.has(id)) {
      const { tile, window } = tiled.panels(data)
      terraceHomes({ ...data, ...tiled.brickWindows(data), tilePanel: tile, panelWindow: window }, terraceSkin)
    } else if (id === 75039773) yubileynaya({ ...data, ...tiled.brickWindows(data), tilePanel: tiled.panels(data).tile }, four, steps)
    else if (id === wingId) tiled.wall(data)
    else if (tiledEnd(id, L)) tiled.end(data)
    else if (gagarinaPanel(id)) panelBlocks(data, tiled.panels(data))
    else if (id === 138475045 || id === 138475048 || id === 138475042 || id === 138475038 || id === 223392936)
      railHomes(data)
    else if (id === 60382270) gagarinaOffice(data, steps)
    else gagarina({ ...data, ...tiled.brickWindows(data) })
    return true
  }
  return {
    decorate,
    shop: (data) => shopCorner(data, terraceSkin),
    surface,
    finish: () => {
      skin.finish()
      tiled.finish()
      terraceSkin.finish()
      schoolSkin.finish()
      // The end wall is in shade in the source. Restore its albedo before
      // the local sun and shadow map are applied.
      const mesh = four.finish()
      mesh.material.color.setRGB(1.42, 1.35, 1.235)
      mesh.material.emissiveIntensity = 0.416
    },
  }
}
