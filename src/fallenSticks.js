// Dead branches lying under the trees, a few in every corner of the forest.
// They stay in the same places, whatever else is drawn around them.
const { floor, ceil, sin, cos, hypot, PI } = Math
const cell = 9, size = 640, middle = size / 2
const key = (i, j) => (i + middle) * size + j + middle
const inside = i => i >= -middle && i < middle

export const hash = (x, z, k) => {
  const v = sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453
  return v - floor(v)
}
// Smooth hills and hollows between 0 and 1, `size` metres apart.
export function drift(x, z, size, k) {
  const u = x / size, v = z / size, i = floor(u), j = floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b)
  const low = hash(i, j, k) * (1 - p) + hash(i + 1, j, k) * p, high = hash(i, j + 1, k) * (1 - p) + hash(i + 1, j + 1, k) * p
  return low * (1 - q) + high * q
}

// `trees` has x, y, z and a height for each tree, `count` of them, and every
// one is filed under its corner of the forest.
export function treeIndex(trees, count) {
  const start = new Uint32Array(size * size + 1), filed = new Uint32Array(count), where = new Int32Array(count)
  for (let n = 0; n < count; n++) {
    const i = floor(trees[4 * n] / cell), j = floor(trees[4 * n + 2] / cell)
    where[n] = inside(i) && inside(j) ? key(i, j) : -1
    if (where[n] >= 0) start[where[n] + 1]++
  }
  for (let k = 0; k < size * size; k++) start[k + 1] += start[k]
  const next = start.slice()
  for (let n = 0; n < count; n++) if (where[n] >= 0) filed[next[where[n]]++] = n
  const each = (x, z, r, visit) => {
    for (let i = floor((x - r) / cell); i <= floor((x + r) / cell); i++) for (let j = floor((z - r) / cell); j <= floor((z + r) / cell); j++) {
      if (!inside(i) || !inside(j)) continue
      const k = key(i, j)
      for (let n = start[k]; n < start[k + 1]; n++) visit(trees[4 * filed[n]], trees[4 * filed[n] + 2], trees[4 * filed[n] + 3], trees[4 * filed[n] + 1], filed[n])
    }
  }
  return {
    each,
    // From the middle of the nearest trunk.
    trunk(x, z, r) {
      let least = Infinity
      each(x, z, r, (a, b) => { least = Math.min(least, hypot(a - x, b - z)) })
      return least
    },
    // Whether a trunk stands in the way from one place to another. It is about
    // a hundredth of the tree's height across from the middle to the bark.
    between(a, b) {
      const dx = b.x - a.x, dz = b.z - a.z, far = hypot(dx, dz)
      let hidden = false
      if (far) each((a.x + b.x) / 2, (a.z + b.z) / 2, far / 2 + .4, (x, z, tall) => {
        const along = ((x - a.x) * dx + (z - a.z) * dz) / far, r = .012 * tall
        if (along > 0 && along < far && hypot(x - a.x, z - a.z) > r && Math.abs((x - a.x) * dz - (z - a.z) * dx) / far < r) hidden = true
      })
      return hidden
    },
    first: (i, j) => {
      let best, least = Infinity
      const k = key(i, j)
      for (let n = start[k]; n < start[k + 1]; n++) {
        const x = trees[4 * filed[n]], z = trees[4 * filed[n] + 2], h = hash(x, z, 7)
        if (h < least) {
          least = h
          best = [x, z]
        }
      }
      return best
    },
  }
}

// What lies within a radius. Worked out once for each corner that somebody
// comes near, so the same branches keep their place in every list.
export function fallenSticks(woods, ground, clear = () => true) {
  const known = new Map()
  function corner(i, j) {
    const k = key(i, j)
    if (known.has(k)) return known.get(k)
    let found = null
    const tree = woods.first(i, j)
    for (let n = 0; tree && !found && n < 3; n++) {
      const [a, b] = tree, turn = 2 * PI * hash(a, b, 1 + n), away = .9 + 1.4 * hash(a, b, 11 + n)
      const x = a + cos(turn) * away, z = b + sin(turn) * away
      if (hash(a, b, 21) < .1 || !clear(x, z) || woods.trunk(x, z, 1) < .7) continue
      const y = ground(x, z)
      if (!Number.isFinite(y)) continue
      found = { kind: 'branch', x, y, z, seed: hash(x, z, 3), yaw: 2 * PI * hash(x, z, 4), size: .85 + .3 * hash(x, z, 5), crop: hash(x, z, 6) < .45 ? 3 : 7 }
    }
    known.set(k, found)
    return found
  }
  return (x, z, r) => {
    const near = []
    for (let i = floor((x - r) / cell) - 1; i <= ceil((x + r) / cell); i++) for (let j = floor((z - r) / cell) - 1; j <= ceil((z + r) / cell); j++) {
      const p = inside(i) && inside(j) && corner(i, j)
      if (p && hypot(p.x - x, p.z - z) < r) near.push(p)
    }
    return near
  }
}
