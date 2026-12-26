// The winter bed is anchored to the survey grid, with one metre triangles.
// The walker, marks left in the snow and the surface drawn round the camera
// all use these same three heights, even across a tile boundary.
const { sin, cos, floor, min, max } = Math
export const driftNear = 27, driftFar = 42
// Below this thickness the winter ground and the tread already show
// pressed snow. A second layer would bridge the finer woodland hollows.
export const packedDepth = .026

function smooth(t) {
  t = max(0, min(1, t))
  return t * t * (3 - 2 * t)
}

// Maximum paw or hoof depth in loose powder, in metres. Small birds and
// scattered food stay on the crust. The ground may already be raised.
const sink = { squirrel: .012, hare: .029, cat: .033, fox: .055, dog: .085, elk: .24 }
export function animalFloor(snowDepth, eye, x, z, groundY, kind) {
  if (!snowDepth || eye?.season !== 3) return groundY
  const range = Math.hypot(x - eye.x, z - eye.z)
  if (range >= driftFar) return groundY
  const depth = snowDepth(x, z)
  // Follow the skirt of the local mesh, including its cut-off at paving.
  const edge = smooth((range - driftNear) / (driftFar - driftNear)) * (depth + .04)
  const visible = depth - edge
  if (visible <= packedDepth) return groundY
  const top = snowDepth.surface?.(x, z) ?? groundY + depth
  const press = sink[kind] ?? 0
  return max(groundY, top - edge - min(press, visible * (kind === 'elk' ? .46 : .18)))
}

// Long folds across the prevailing wind. The windward side is scoured
// almost bare, with shorter ripples on the sheltered side of each crest.
function deposit(x, z, y, cover, ground) {
  if (!cover) return { x, z, y, bed: 0, loose: 0 }
  const u = .8 * x - .6 * z, v = .6 * x + .8 * z
  const curl = 1.4 * sin(.14 * v + .05 * u) + .7 * cos(.21 * u - .23 * v)
  const swell = .23 * sin(.39 * u + curl) + .17 * cos(.24 * v - .15 * u) + .12 * sin(.18 * x + .11 * z)
  const ridge = smooth(.42 + 1.58 * swell + .07 * sin(.91 * u + 1.7 * curl))
  // Less collects on a steep face. The thin pressed layer survives a thaw.
  const slope = max(Math.abs(ground(x + 2, z) - y), Math.abs(ground(x, z + 2) - y)) / 2
  const held = cover * (1 - smooth((slope - .28) / .5))
  const bed = held * (.032 + .48 * ridge) + (1 - cover) * .019
  return { x, z, y, bed, loose: held * (.035 + .1 * ridge) }
}

// Protect all three corners of any metre triangle touching the tread,
// allowing for the path's irregular rim. Ease back into loose snow beyond.
const verge = Math.SQRT2 + .25
const packedCatch = .007 // under 24 mm even at the crest of a fresh drift
function landCover(land) {
  if (land === 4 || land === 5 || land === 12) return .08
  if (land === 10 || land === 11) return .16
  if (land === 6 || land === 7) return .55
  if (land === 1 || land === 2 || land === 9) return .72
  return 1
}

export function snowCatch({ trodden, walks, landKind, clear }) {
  return (x, z) => {
    if (trodden.blocked(x, z, null, verge) || clear(x, z)) return 0
    const edge = walks.pavingDistance(x, z, verge + 1)
    if (edge <= verge) return packedCatch
    const cover = landCover(landKind(x, z))
    return packedCatch + (cover - packedCatch) * smooth(edge - verge)
  }
}

export function snowField(ground, cover) {
  // A bounded direct cache. Nothing is surveyed until winter, and after a
  // step only the newly visible strip needs another look at the town plan.
  const cache = []
  let weather
  function site(x, z) {
    const i = (x & 127) + 128 * (z & 127)
    const old = cache[i]
    if (old?.x === x && old.z === z) return old
    return cache[i] = { x, z, cover: cover(x, z) }
  }
  function vertex(x, z) {
    const p = site(x, z)
    if (!p.point) {
      // Round off the lip where a deep drift runs up against a cleared edge.
      const held = p.cover <= .35 ? p.cover : min(p.cover, .35 + min(
        site(x - 1, z).cover, site(x + 1, z).cover, site(x, z - 1).cover, site(x, z + 1).cover))
      p.point = deposit(x, z, ground(x, z), held, ground)
    }
    return p.point
  }
  function sample(x, z, surface) {
    if (weather?.season !== 3) return surface ? ground(x, z) : 0
    const a = floor(x), b = floor(z), u = x - a, v = z - b, fresh = weather.freshSnow || 0
    const first = u + v <= 1
    const p = first ? vertex(a, b) : vertex(a + 1, b + 1)
    const q = vertex(a + 1, b), r = vertex(a, b + 1)
    const i = Math.abs(1 - u - v), j = first ? u : 1 - v, k = first ? v : 1 - u
    const depth = i * (p.bed + fresh * p.loose) + j * (q.bed + fresh * q.loose) + k * (r.bed + fresh * r.loose)
    if (!surface) return depth
    return depth + (depth <= packedDepth ? ground(x, z) : i * p.y + j * q.y + k * r.y)
  }
  return Object.assign((x, z) => sample(x, z, false), {
    weather(state) { weather = state },
    surface: (x, z) => sample(x, z, true),
    vertex,
  })
}
