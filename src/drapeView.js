import * as T from 'three'
import { drapeAmount, drapes } from './drapes.js'

// Fix each outer edge to the rail and spread the inner rings. The rings
// stop side by side, but the hems lap by a centimetre or two.
function spread(c, x, edge) {
  const left = x < c.seam
  const outer = left ? c.panels[0][0] : c.panels[1][1], inner = left ? c.panels[0][1] : c.panels[1][0]
  const along = Math.max(0, Math.min(1, (x - outer) / (inner - outer)))
  return (c.seam + (left ? edge : -edge) - inner) * along
}

function hanging(root, make, c) {
  const group = new T.Group(), kit = make(group)
  const { key, d, rail, hem } = c
  for (const [from, to, folds] of c.panels) {
    const [u, v] = d < 0 ? [to, from] : [from, to], width = to - from
    kit.drape(key, [u, d], [v, d], rail - .03, hem, {
      folds, depth: .032, loose: key === 'bronze' ? 1 : 0,
      part: key === 'suns' ? [0, Math.min(1, width * 1.07)] : [0, 1],
    })
    for (let i = 0; i <= folds; i++)
      kit.cylinder(from + width * i / folds, rail - .015, d, .024, .009, 0x393334, 0, Math.PI / 2)
  }
  kit.finish()
  let rings, cloth
  group.traverse(mesh => {
    if (mesh.isInstancedMesh) rings = mesh.instanceMatrix
    else if (mesh.isMesh) cloth = mesh.geometry.attributes.position
  })
  group.name = c.name + 'Drapes'
  root.add(group)

  // Keep the original print, folds and ring diameters. Work in room
  // coordinates so the flat's lighting follows the moving folds.
  const rest = cloth.array.slice(), clips = rings.array.slice()
  let previous = 0
  return s => {
    const t = drapeAmount(s, c)
    if (previous === t) return
    previous = t
    for (let i = 12; i < clips.length; i += 16)
      rings.array[i] = clips[i] + t * spread(c, clips[i], -.006)
    rings.needsUpdate = true
    // The bottom trails the rings a little on the way across.
    const lag = (s[c.open] ? -1 : 1) * .24 * t * (1 - t)
    for (let i = 0; i < rest.length; i += 3) {
      const x = rest[i], y = rest[i + 1], z = rest[i + 2]
      const amount = t + lag * (rail - .03 - y) / (rail - .03 - hem)
      const u = x + amount * spread(c, x, .009)
      cloth.array[i] = u
      // The folds shallow as the cloth opens out. Ease the lower
      // brocade forward to clear the radiator behind the study desk.
      let depth = -z + (d + z) * .4 * amount
      if (c.name === 'computer' && y < 1) {
        const bend = Math.max(0, Math.min(1, (.68 - Math.abs(u - c.x)) / .1))
        depth += bend * (.045 - .58 * (depth - d))
      }
      cloth.array[i + 2] = -depth
    }
    cloth.needsUpdate = true
  }
}

export function drapeView(root, make) {
  const show = drapes.map(c => hanging(root, make, c))
  return s => { for (const update of show) update(s) }
}
