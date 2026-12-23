import { DataTexture, LinearFilter, RedFormat, Vector2 } from 'three'

// Which ground around the walker lies inside a room. With this, rain and snow fall past
// the windows and never onto the counter. Asking every floor plan takes several
// milliseconds, so a new map is drawn a few rows in each frame, while the old one still
// reaches as far as the weather does.
export const size = 128, step = .375
const across = size * step, near = 4, far = 8
export function shelterMap(covered, rows = 8) {
  const map = new DataTexture(new Uint8Array(size * size), size, size, RedFormat)
  map.minFilter = map.magFilter = LinearFilter
  const next = new Uint8Array(size * size), corner = new Vector2(Infinity, Infinity), goal = new Vector2(Infinity, Infinity)
  const off = (at, x, z) => Math.max(Math.abs(at.x + across / 2 - x), Math.abs(at.y + across / 2 - z))
  let row = size
  return {
    map, corner, across,
    // Returns whether the map can be used from here.
    update(x, z) {
      if (off(corner, x, z) > near) {
        if (row === size || off(goal, x, z) > near) {
          goal.set(x - across / 2, z - across / 2)
          row = 0
        }
        for (const end = Math.min(size, row + rows); row < end; row++) for (let i = 0; i < size; i++)
          next[row * size + i] = covered(goal.x + (i + .5) * step, goal.y + (row + .5) * step) ? 255 : 0
        if (row === size) {
          map.image.data.set(next)
          map.needsUpdate = true
          corner.copy(goal)
        }
      }
      return off(corner, x, z) <= far
    },
  }
}
