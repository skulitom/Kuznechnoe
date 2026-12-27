// The mist that gathers over damp ground on a clear summer night. Cold air runs down the
// slopes and lies in the hollows, over the meadows, the ponds and the brooks, about as deep
// as a person is tall. The lie of the land decides where. There is none among houses.
import { whiteNight } from './summerNight.js'

const { max, min, hypot } = Math
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export const mistReach = 2800, mistCells = 400
const cell = 2 * mistReach / mistCells
export const mistiness = (s, white = whiteNight(s)) => white ? { clear: 1, overcast: .45 }[s.weather ?? 'clear'] ?? 0 : 0
// How readily mist forms over each kind of land in the map: open ground, wood, scrub, wetland,
// rock, quarry, industry, gardens, meadow, park, pitch and beach.
const damp = [.35, .1, .4, .95, 0, .08, 0, .3, 1, .3, .45, .4]

// Smooth a square map in place, over so many cells to each side.
function blur(map, r) {
  const n = mistCells, line = new Float32Array(n)
  for (const [step, next] of [[1, n], [n, 1]]) for (let j = 0; j < n; j++) {
    const first = j * next, at = i => map[first + max(0, min(n - 1, i)) * step]
    let sum = 0
    for (let i = -r; i <= r; i++) sum += at(i)
    for (let i = 0; i < n; i++) {
      line[i] = sum / (2 * r + 1)
      sum += at(i + r + 1) - at(i - r)
    }
    for (let i = 0; i < n; i++) map[first + i * step] = line[i]
  }
}

// How thick the mist is and how high its floor lies, two numbers for every 14 metres. It
// takes a while, so it comes in steps.
export function* layMist({ height, kind, house, water, brook = () => false }) {
  const n = mistCells, thick = new Float32Array(n * n), level = new Float32Array(n * n)
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + .5) * cell - mistReach, z = (j + .5) * cell - mistReach, lake = water(x, z), k = j * n + i
      level[k] = lake ? lake.level : height(x, z)
      thick[k] = lake ? .85 : max(damp[kind(x, z)] ?? .3, brook(x, z) ? .9 : 0) * smooth(9, 44, house(x, z))
    }
    yield
  }
  const around = level.slice()
  blur(around, 5)
  yield
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, a = level[j * n + max(0, i - 1)], b = level[j * n + min(n - 1, i + 1)], c = level[max(0, j - 1) * n + i], d = level[min(n - 1, j + 1) * n + i]
    thick[k] *= (1 - smooth(.05, .17, hypot(b - a, d - c) / (2 * cell))) * max(.12, min(1.25, .62 + .3 * (around[k] - level[k])))
  }
  yield
  blur(thick, 1)
  blur(thick, 1)
  yield
  blur(level, 1)
  const both = new Float32Array(2 * n * n)
  for (let k = 0; k < n * n; k++) {
    both[2 * k] = min(1, thick[k])
    both[2 * k + 1] = level[k]
  }
  return both
}
// The same two numbers at one place, as the graphics chip reads them.
export function mistAt(map, x, z) {
  const u = max(0, min(mistCells - 1.001, (x + mistReach) / cell - .5)), v = max(0, min(mistCells - 1.001, (z + mistReach) / cell - .5)), i = u | 0, j = v | 0, f = u - i, g = v - j
  const at = c => (map[2 * (j * mistCells + i) + c] * (1 - f) + map[2 * (j * mistCells + i + 1) + c] * f) * (1 - g) + (map[2 * ((j + 1) * mistCells + i) + c] * (1 - f) + map[2 * ((j + 1) * mistCells + i + 1) + c] * f) * g
  return { thick: at(0), level: at(1) }
}

// `mist`: how thick, one over the height in which it thins out, the time and a glow in the north.
// `mistEye`: how thick it is around the camera and how high the camera is over its floor.
// A ray is followed in two pieces, from the eye to its middle and from there to its end.
export const mistGLSL = `
  uniform vec4 mist;
  uniform vec2 mistEye;
  float mistBank(vec2 p) {
    return .66 + .34 * sin(p.x * .043 + .06 * mist.z + 1.7 * sin(p.y * .019)) * sin(p.y * .057 - .045 * mist.z + 1.3 * sin(p.x * .023));
  }
  float mistPiece(float a, float b) {
    a = max(a, 0.); b = max(b, 0.);
    return abs(b - a) < .03 ? exp(-.5 * (a + b)) : (exp(-a) - exp(-b)) / (b - a);
  }
  // From the eye along a ray in metres, with what the map says at its middle and its end.
  vec4 groundMist(vec3 ray, vec2 middle, vec2 end) {
    vec3 eye = cameraPosition;
    float a = mistEye.y * mist.y, b = (eye.y + .5 * ray.y - middle.y) * mist.y, c = (eye.y + ray.y - end.y) * mist.y;
    float half_ = middle.x * mistBank(eye.xz + .5 * ray.xz), far = end.x * mistBank(eye.xz + ray.xz);
    float depth = .25 * length(ray) * mist.x * ((mistEye.x + half_) * mistPiece(a, b) + (half_ + far) * mistPiece(b, c));
    vec2 way = ray.xz / max(length(ray.xz), .001);
    float north = .5 + .5 * dot(way, vec2(.2, -.98));
    return vec4(mix(vec3(.36, .425, .51), vec3(.66, .60, .585), .62 * mist.w * north * north), .95 * (1. - exp(-depth)));
  }
`
