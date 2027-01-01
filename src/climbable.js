import { iron } from './cragField.js'
import { railPoint, yardTowers } from './stationPlan.js'
import { faceFields } from './surfaces.js'

// Everything near a place that hands can take hold of. Cliffs, boulders and outcrops know their own
// faces, down to the last chipped corner. The rest of what stands still is taken from the meshes that
// are drawn, once somebody comes close. The lattice of the floodlight towers is the only iron that
// hands go up without rungs.
const lattices = yardTowers.map(([u, w]) => railPoint(u, w)), around = 3.4
export function climbable(rocks, drawn, barred, towers = lattices) {
  return {
    barred,
    near: (x, z) => rocks.some(rock => rock.near(x, z)),
    faces(x0, y0, z0, x1, y1, z1, add) {
      for (const rock of rocks) rock.faces(x0, y0, z0, x1, y1, z1, add)
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2
      if (!drawn || barred?.(x, z)) return
      const kind = towers.some(([a, b]) => Math.hypot(a - x, b - z) < around) ? iron : 0
      const { data, count } = drawn.contact(x0, y0, z0, x1, y1, z1, { rocky: false })
      for (let i = 0, o = 0; i < count; i++, o += faceFields)
        add(data[o], data[o + 1], data[o + 2], data[o + 3], data[o + 4], data[o + 5], data[o + 6], data[o + 7], data[o + 8], kind)
    },
  }
}
