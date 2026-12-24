import { faceFields } from './surfaces.js'

// Everything near a place that hands can take hold of. Cliffs, boulders and outcrops know their own
// faces, down to the last chipped corner. The rest of what stands still is taken from the meshes that
// are drawn, once somebody comes close.
export function climbable(rocks, drawn, barred) {
  return {
    barred,
    near: (x, z) => rocks.some(rock => rock.near(x, z)),
    faces(x0, y0, z0, x1, y1, z1, add) {
      for (const rock of rocks) rock.faces(x0, y0, z0, x1, y1, z1, add)
      if (!drawn || barred?.((x0 + x1) / 2, (z0 + z1) / 2)) return
      const { data, count } = drawn.collect(x0, y0, z0, x1, y1, z1, false, false)
      for (let i = 0, o = 0; i < count; i++, o += faceFields)
        add(data[o], data[o + 1], data[o + 2], data[o + 3], data[o + 4], data[o + 5], data[o + 6], data[o + 7], data[o + 8])
    },
  }
}
