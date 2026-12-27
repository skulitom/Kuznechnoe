import * as T from 'three'
import { drapeAmount, drapes } from './drapes.js'
import { powered } from './powerCut.js'
import { lampGlow, lampNames, lamps } from './flatLamps.js'
import { openings, roomAt, rooms } from './flatPlan.js'
import { halfWidth, stairPoint } from './stairPlan.js'
import { daylightAt } from './daylight.js'

// Light in the flat by lamp, window and hour. How far each of them reaches is worked out once,
// over the floor plan: straight from the source, off the walls of the room, and on through the
// doorways. A small picture then holds their sum, one part for each room, and is drawn
// again only when a switch, the hour or the weather changes.
const { abs, ceil, hypot, max, min, sqrt } = Math
const step = 0.15, size = [128, 64]

const areas = { ...rooms, hall: [rooms.hall[0], rooms.hall[1], rooms.hall[2], rooms.foyer[3]] }
delete areas.foyer
// Points on the plan stand right on the edges of a room, so nothing blends through a wall.
export const tiles = {}
{
  let x = 0, y = 0, tall = 0
  for (const name of ['living', 'computer', 'cactus', 'nyusha', 'passage', 'kitchen', 'hall', 'bath', 'balcony', 'toilet']) {
    const [l, a, r, b] = areas[name], w = ceil((r - l) / step) + 1, h = ceil((b - a) / step) + 1
    if (x + w > size[0]) [x, y, tall] = [0, y + tall, 0]
    tiles[name] = { x, y, w, h, area: areas[name] }
    x += w
    tall = max(tall, h)
  }
}
function each({ x, y, w, h, area: [l, a, r, b] }, visit) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
    visit((y + j) * size[0] + x + i, l + (r - l) * i / (w - 1), a + (b - a) * j / (h - 1))
}

// Doorways, with the rooms on both sides.
const gaps = openings.filter(({ vertical, at }) => !(vertical && at === 0)).map(({ vertical, at, a, b }) => {
  const mid = (a + b) / 2, side = s => vertical ? roomAt(at + s, mid) : roomAt(mid, at + s)
  return { vertical, at, a, b, rooms: [side(-0.2), side(0.2)] }
})

// How much of the view from a point an opening fills: all of it right in the opening, less and
// less farther back and to the side.
export function share(x, d, { vertical, at, a, b }) {
  const n = max(0.02, abs((vertical ? x : d) - at)), u = vertical ? d : x
  return max(0, ((b - u) / hypot(b - u, n) - (a - u) / hypot(a - u, n)) / 2)
}
const smooth = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
// Whether a straight line from the lamp to a point goes through a doorway, with a soft edge.
function through(x, d, [u, v], { vertical, at, a, b }) {
  const [p, q, s, t] = vertical ? [x, d, u, v] : [d, x, v, u]
  const across = t + (q - t) * (at - s) / (p - s || 1e-6), soft = 0.04 + 0.12 * abs(p - at)
  return smooth(a - soft, a + soft, across) * (1 - smooth(b - soft, b + soft, across))
}

// Fills one room so that it is `mean` bright on the whole, then its neighbours through the doors.
function spread(room, light, even, mean, bulbs) {
  const field = new Float32Array(size[0] * size[1])
  const visit = (name, from, shine, hops, scale) => {
    let sum = 0, count = 0
    each(tiles[name], (i, x, d) => {
      const v = shine(x, d)
      field[i] += v
      sum += v
      count++
    })
    // The walls give some of it back, evenly. The first room is brought to its own level.
    const average = sum / count, k = scale ? mean * (1 - even) / average : 1, rest = scale ? mean * even : average * 0.5
    each(tiles[name], i => { field[i] = field[i] * k + rest })
    if (!hops) return
    for (const gap of gaps) {
      const way = gap.rooms.indexOf(name)
      if (way < 0 || gap.rooms[1 - way] === from) continue
      const mid = (gap.a + gap.b) / 2, here = k * shine(...(gap.vertical ? [gap.at, mid] : [mid, gap.at])) + rest
      const beam = scale && bulbs
      visit(gap.rooms[1 - way], name, (x, d) =>
        0.5 * (beam ? rest : here) * share(x, d, gap) + (beam ? 0.42 * k * bulbs.reduce((v, q) => v + shine(x, d) * through(x, d, q, gap) / bulbs.length, 0) : 0),
      hops - 1)
    }
  }
  visit(room, null, light, 3, true)
  return field
}

// The windows, between their curtains. `sun` is the same opening as the sun sees it: the plane of
// the glass, both ends, sill, head, the bars, and what a net curtain lets by.
export const lights = {
  kitchen: { vertical: false, at: -5.37, a: 0.935, b: 2.1, mean: 0.8, sun: { at: -5.37, from: 0.94, to: 1.8, sill: 0.9, head: 2.27, bars: [1.491, 1.491], net: 0.95 } },
  computer: { vertical: false, at: -4.38, a: 4.27, b: 5.7, mean: 0.84, sun: { at: -4.4, from: 4.27, to: 5.7, sill: 0.9, head: 2.27, bars: [4.788, 4.788], net: 0.66 } },
  cactus: { vertical: true, at: 6.37, a: 1.53, b: 3.43, mean: 0.9, sun: { at: 6.4, from: 1.55, to: 3.41, sill: 1.01, head: 2.28, bars: [2.068, 2.892], net: 0.72 } },
  living: { vertical: false, at: 8.16, a: 0.7, b: 2.4, mean: 0.76, sun: { at: 8.13, from: 0.72, to: 2.4, sill: 1.01, head: 2.26, bars: [1.236, 1.916], net: 0.66 } },
  balcony: { vertical: false, at: 8.16, a: 3.5, b: 6.04, mean: 1.35, sun: { at: 8.13, from: 3.52, to: 6.02, sill: 1.01, head: 2.26, bars: [4.34, 5.223], net: 1 } },
}

const curtains = Object.fromEntries(drapes.map((c, i) => [c.name, i]))

const sky = ({ weather = 'clear', season }, timeOfDay) => {
  if (timeOfDay === 'whiteNight') return [0.31, 0.37, 0.5]
  if (timeOfDay === 'night') return season === 3 ? [0.075, 0.105, 0.19] : [0.045, 0.068, 0.13]
  const dull = { clear: 1, overcast: 0.8, snow: 0.84, mist: 0.76, rain: 0.66, thunderstorm: 0.42 }[weather] ?? 1
  const tint = weather !== 'clear' ? [0.95, 1, 1.05] : { morning: [1.04, 0.95, 0.89], evening: [1.02, 0.8, 0.74] }[timeOfDay] ?? [0.98, 1.01, 1.06]
  const level = dull * ({ morning: 0.84, evening: 0.5 }[timeOfDay] ?? 1.05)
  return tint.map(v => v * level)
}
// Towards the sun or the moon, along the axes of the flat.
const origin = stairPoint(halfWidth, 0), across = stairPoint(halfWidth + 1, 0), along = stairPoint(halfWidth, -1)
export function sunInside(ray) {
  const on = p => ray.x * (p[0] - origin[0]) + ray.z * (p[1] - origin[1])
  return [on(across), ray.y, on(along)]
}
const beams = {
  morning: new T.Vector3(1.75, 1.28, 0.8), daytime: new T.Vector3(1.55, 1.42, 1.2),
  evening: new T.Vector3(1.42, 0.78, 0.38), night: new T.Vector3(0.17, 0.225, 0.34), whiteNight: new T.Vector3(),
}

let reaches
export function* survey() {
  if (reaches) return
  const near = far => (x, d) => 1 / (1 + (x * x + d * d) / far ** 2), found = { lamps: {}, windows: {} }
  for (const [name, { room, bulbs, over, far = over ? 1.1 : 3.3, mean = over ? 0.13 : 1, even = over ? 0.55 : 0.4 }] of Object.entries(lamps)) {
    const glow = near(far)
    found.lamps[name] = spread(room, (x, d) => bulbs.reduce((v, [u, w]) => v + glow(x - u, d - w), 0), even, mean, bulbs)
    yield
  }
  for (const [name, gap] of Object.entries(lights)) {
    found.windows[name] = spread(name, (x, d) => share(x, d, gap) ** 0.65, 0.33, gap.mean)
    yield
  }
  // Nyusha's room has the balcony for a window, so more comes through that door than a doorway in
  // the middle of the flat would pass on.
  const door = gaps.find(({ rooms: q }) => q.includes('nyusha') && q.includes('balcony'))
  const beyond = spread('nyusha', (x, d) => sqrt(share(x, d, door)), 0.45, 0.42)
  found.windows.balcony = found.windows.balcony.map((v, i) => v + beyond[i])
  reaches = found
}
// The fibres and the garland of the New Year tree.
const tree = [[2.7, 2.6]], garland = [0.2, 0.15, 0.085]

export function flatLight() {
  const data = new Uint16Array(4 * size[0] * size[1]), sums = new Float32Array(3 * size[0] * size[1])
  const map = new T.DataTexture(data, ...size, T.RGBAFormat, T.HalfFloatType)
  map.minFilter = map.magFilter = T.LinearFilter
  const uniforms = { flatLight: { value: map }, flatSun: { value: new T.Vector4() }, flatBeam: { value: new T.Vector3() }, flatDrapes: { value: new T.Vector3() }, flatPools: { value: new T.Vector3() }, flatCandles: { value: new T.Vector3() } }
  let before, fir
  function update(state, ray) {
    const { weather = 'clear', season } = state
    const light = daylightAt(state), { from, to, blend, white } = light
    // The narrow bands on the floor track the moving sun and cloth every
    // frame, independently of the more costly diffuse light map.
    const sun = uniforms.flatSun.value, beam = uniforms.flatBeam.value
    const drawn = uniforms.flatDrapes.value
    for (let i = 0; i < drapes.length; i++) drawn.setComponent(i, drapeAmount(state, drapes[i]))
    const shines = weather === 'clear' && white < 1 && ray
    let moved = false
    if (shines) {
      const [x, y, d] = sunInside(ray)
      moved = sun.x !== x || sun.y !== y || sun.z !== -d
      // In leaf, the trees behind the house let through only patches of sun.
      sun.set(x, y, -d, season === 3 ? 1 : 0.5)
      beam.lerpVectors(beams[from], beams[to], blend)
    } else {
      moved = sun.w !== 0
      sun.set(0, 1, 0, 0)
      beam.setScalar(0)
    }
    // A small number of texture uploads per game minute, even when
    // the sun direction changes on every frame.
    const diffuse = i => Math.round(drawn.getComponent(i) * 32) / 32
    const amount = Math.round(blend * 256) / 256
    const on = lampNames.map(name => Math.round(lampGlow(state, name, light) * 128) / 128)
    const key = [from, to, amount, weather, season === 3, powered(state), ...on,
      diffuse(0), diffuse(1), diffuse(2)].join()
    if (key === before) return moved
    before = key
    for (const _ of survey());
    const found = reaches
    sums.fill(0)
    const add = (field, [r, g, b], strength = 1) => {
      for (let i = 0; i < field.length; i++) {
        const v = field[i] * strength
        if (!v) continue
        sums[3 * i] += r * v
        sums[3 * i + 1] += g * v
        sums[3 * i + 2] += b * v
      }
    }
    const day = sky(state, from)
    if (amount) {
      const next = sky(state, to)
      for (let i = 0; i < 3; i++) day[i] += (next[i] - day[i]) * amount
    }
    for (const name in lights) {
      const i = curtains[name]
      // More light is transmitted by the thin yellow kitchen print.
      const dim = i == null ? 0 : diffuse(i) * (name === 'kitchen' ? .43 : .58)
      add(found.windows[name], day, 1 - dim)
    }
    lampNames.forEach((name, i) => on[i] && add(found.lamps[name], lamps[name].tint, on[i]))
    if (season === 3 && powered(state)) add(fir ??= spread('living', (x, d) => 1 / (1 + ((x - tree[0][0]) ** 2 + (d - tree[0][1]) ** 2) / 1.7), 0.35, 1, tree), garland)
    const half = T.DataUtils.toHalfFloat, faint = [0.014, 0.017, 0.026]
    // Eyes and cameras get used to bright light, so a sum of many lamps levels off.
    for (let i = 0; i < sums.length; i += 3) {
      const top = max(sums[i], sums[i + 1], sums[i + 2]), k = top > 0.85 ? (0.85 + 0.5 * (1 - Math.exp((0.85 - top) / 0.5))) / top : 1
      for (let j = 0; j < 3; j++) data[4 * i / 3 + j] = half(sums[i + j] * k + faint[j])
    }
    // The last number of a room tells its bulbs and shades whether they are lit.
    for (const name in tiles) {
      const lit = half(on[lampNames.indexOf(name)] ?? 0)
      each(tiles[name], i => { data[4 * i + 3] = lit })
    }
    map.needsUpdate = true
    uniforms.flatPools.value.set(+on[lampNames.indexOf('homework')], +on[lampNames.indexOf('ring')], +on[lampNames.indexOf('desk')])
    return true
  }
  return { uniforms, update, map }
}

const f = v => { const text = String(+v.toFixed(4)); return /[.e]/.test(text) ? text : text + '.' }
const vec = (...list) => `vec${list.length}(${list.map(f).join()})`
const tile = name => {
  const { x, y, w, h, area } = tiles[name]
  return `area=${vec(...area)};part=${vec((x + 0.5) / size[0], (y + 0.5) / size[1], (w - 1) / size[0], (h - 1) / size[1])};`
}
const bulb = name => vec(lamps[name].bulbs[0][0], lamps[name].over, lamps[name].bulbs[0][1])
const warmth = name => vec(...lamps[name].tint.map(v => v * lamps[name].power))
// The light close to a small lamp. A candle in the same room takes its place while that is off.
const pool = (name, k) => `pool=vec4(${bulb(name)},flatPools.${k});warm=${warmth(name)};`
const flame = (name, k) => `if(pool.w==0.){pool=vec4(${bulb(name)},flatCandles.${k});warm=${warmth(name)};bare=1.;}`
const glass = name => {
  const { from, to, sill, head, bars, net, at } = lights[name].sun, i = curtains[name]
  const opening = `sash=${vec(from, sill, to, head)};bars=${vec(...bars, net, at)};`
  if (i == null) return opening
  return opening + `sash.xz=mix(sash.xz,vec2(${f(drapes[i].seam)}),flatDrapes[${i}]);bars.z*=smoothstep(0.,.05,sash.z-sash.x);`
}
const doorway = (x, y) => { const { at, a, b } = gaps.find(({ rooms: q }) => q.includes(x) && q.includes(y)); return `door=${vec(a, b, at, 1)};` }

export const flatLightGLSL = {
  head: `uniform sampler2D flatLight; uniform vec4 flatSun; uniform vec3 flatBeam, flatDrapes, flatPools, flatCandles; uniform float flatBulb;
    float edge(float a, float soft, float v) { return smoothstep(a - soft, a + soft, v); }
  `,
  // Needs `p`, a point on the plan with its height, and gives `lit` and `field`.
  body: `
    vec4 area, part, sash = vec4(0.), bars = vec4(0.), door = vec4(0.), pool = vec4(0.);
    vec3 warm = vec3(1.);
    float bare = 0.;
    if (p.z < ${f(rooms.hall[1])}) {
      if (p.x > ${f(rooms.computer[0])}) { ${tile('computer')}${glass('computer')}${pool('desk', 'z')} }
      else if (p.z < ${f(rooms.kitchen[3])}) { ${tile('kitchen')}${glass('kitchen')}${flame('candleKitchen', 'x')} }
      else if (p.x > ${f(rooms.passage[0])}) { ${tile('passage')} }
      else if (p.z < ${f(rooms.bath[3])}) { ${tile('bath')} }
      else { ${tile('toilet')} }
    } else if (p.x > ${f(rooms.cactus[0])} && p.z > ${f(rooms.cactus[1])}) {
      if (p.z < ${f(rooms.cactus[3])}) { ${tile('cactus')}${glass('cactus')}${pool('ring', 'y')}${flame('candleCactus', 'z')} }
      else if (p.z < ${f(rooms.nyusha[3])}) { ${tile('nyusha')}${glass('balcony')}${doorway('nyusha', 'balcony')} }
      else { ${tile('balcony')}${glass('balcony')} }
    } else if (p.z > ${f(rooms.living[1])}) { ${tile('living')}${glass('living')}${pool('homework', 'x')}${flame('candleLounge', 'y')} }
    else { ${tile('hall')}${glass('living')}${doorway('hall', 'living')} }
    vec4 field = texture2D(flatLight, part.xy + part.zw * clamp((p.xz - area.xy) / (area.zw - area.xy), 0., 1.));
    vec3 lit = field.rgb;
    if (pool.w > 0.) {
      // A small lamp throws its light down, under its shade. A flame has none.
      vec3 r = pool.xyz - p;
      float far2 = dot(r, r);
      lit += warm * .13 * pool.w * mix(smoothstep(-.02 - .22 * sqrt(far2), .04 + .3 * sqrt(far2), r.y) * (.25 + .75 * max(r.y, 0.) * inversesqrt(far2)), 1., bare) / (.035 + far2);
    }
    if (flatSun.w > 0. && bars.z > 0.) {
      // Follow the ray back to the glass. Through it, between the bars, the sun reaches this far.
      vec3 ray = vec3(flatSun.xy, -flatSun.z);
      bool end = area.z > 6. && area.w == ${f(rooms.cactus[3])};
      float across = end ? ray.x : ray.z;
      float t = abs(across) < 1.e-5 ? -1. : (bars.w - (end ? p.x : p.z)) / across;
      if (t > 0.) {
        vec3 q = p + ray * t;
        float u = end ? q.z : q.x, soft = .008 + .011 * t, thin = min(1., .045 / (.045 + soft));
        float sun = edge(sash.x, soft, u) * (1. - edge(sash.z, soft, u)) * edge(sash.y, soft, q.y) * (1. - edge(sash.w, soft, q.y));
        sun *= (1. - thin * (1. - edge(.045, soft, abs(u - bars.x)))) * (1. - thin * (1. - edge(.045, soft, abs(u - bars.y))));
        if (flatSun.w < 1. && p.z > ${f(rooms.hall[1])}) {
          float gaps = sin(u * 11. + 2. * sin(q.y * 7.)) * sin(q.y * 13. + 1.7 * sin(u * 9.));
          sun *= mix(.2, 1., smoothstep(-.1 - 3. * soft, .4 + 3. * soft, gaps));
        }
        if (door.w > 0.) {
          float s = (door.z - p.z) / ray.z;
          vec3 way = p + ray * s;
          sun *= edge(door.x, .03, way.x) * (1. - edge(door.y, .03, way.x)) * (1. - edge(2.06, .03, way.y));
        }
        vec3 n = cross(dFdx(vFlat), dFdy(vFlat));
        float facing = dot(n, flatSun.xyz) * inversesqrt(max(dot(n, n), 1.e-20));
        // Curtains and leaves by the window glow from behind.
        facing = t < .5 ? max(facing, .55 * abs(facing) + .12) : max(facing, 0.);
        lit += flatBeam * sun * facing * bars.z;
      }
    }
  `,
}
