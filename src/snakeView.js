import * as T from 'three'
import { snakeLength } from './snakePlan.js'
import { sight } from './snakes.js'
import { paintLater } from './latePaint.js'

const { PI, sin, cos, max, min, floor, abs, hypot } = Math
const smooth = T.MathUtils.smoothstep
const around = 14

// Half the width and half the height so far behind the nose, in millimetres.
// The jaws are broader than the neck, and the tail runs out to a point.
const shape = [
  [0, 1.1, .8], [1.5, 2.3, 1.7], [4, 3.6, 2.7], [8, 4.8, 3.5], [12, 5.2, 3.7], [16, 4.5, 3.6], [21, 3.9, 3.6], [32, 4.2, 4],
  [60, 5, 4.8], [110, 5.9, 5.5], [160, 6, 5.6], [205, 5.1, 4.9], [240, 3.6, 3.5], [270, 2.2, 2.2], [292, 1, 1], [300, .2, .2],
]
export function girth(back) {
  const mm = max(0, min(300, back * 1000))
  let i = 1
  while (i < shape.length - 1 && shape[i][0] < mm) i++
  const [a, w, h] = shape[i - 1], [b, v, g] = shape[i], t = (mm - a) / (b - a)
  return [(w + (v - w) * t) / 1000, (h + (g - h) * t) / 1000]
}
// Rings lie close together on the head, where the outline changes most.
export const rings = [...Array(13)].map((_, i) => i * .002).concat([...Array(47)].map((_, i) => .026 + (i + 1) * (snakeLength - .026) / 47))

// Grey, olive and nearly black. All of them wear the yellow collar that tells
// a grass snake from anything worth running from.
const coats = [
  { back: [80, 82, 70], bars: [31, 31, 28], collar: [240, 188, 52], belly: [206, 203, 180] },
  { back: [86, 80, 44], bars: [36, 32, 21], collar: [243, 172, 44], belly: [211, 203, 165] },
  { back: [52, 53, 51], bars: [21, 21, 22], collar: [236, 205, 92], belly: [178, 179, 170] },
]
const nape = [17, 17, 18], long = 512, wide = 56
function* paint(data, { back, bars, collar, belly }) {
  // One pixel, blended in place: new lists for each step of each pixel were most of the work here.
  const c = [0, 0, 0], other = [0, 0, 0]
  const mix = (a, b, t, out = c) => {
    for (let n = 0; n < 3; n++) out[n] = a[n] + (b[n] - a[n]) * t
    return out
  }
  for (let j = 0; j < wide; j++) for (let i = 0; i < long; i++) {
    if (!i) yield
    const mm = (i + .5) / long * 300
    // From the middle of the back (0) round to the belly (1), on either side.
    const turn = (j + .5) / wide * 2 - 1, side = abs(turn)
    // Small dark bars along the flanks, and two rows of dots above them.
    const row = floor(mm / 9.5), jog = sin(row * 12.9 + (turn > 0 ? 4 : 0)) * 1.6, off = abs(mm - (row + .5) * 9.5 - jog)
    const bar = (1 - smooth(off, .9, 2)) * smooth(side, .3, .4) * (1 - smooth(side, .66, .74))
    const dot = (1 - smooth(hypot(off - 4, (side - .17) * 26), .9, 1.9))
    mix(back, bars, mm > 34 ? max(bar, .75 * dot) : 0)
    // A chequered pale belly.
    const chequer = (floor(mm / 5) + (turn > 0 ? 1 : 0)) % 2 ? .75 : .12
    mix(c, mix(belly, bars, side > .86 ? chequer : .1, other), smooth(side, .66, .78))
    // Overlapping scales, with a faint ridge along each.
    const line = turn * 10, scale = hypot(((mm / 2.5 + (floor(line) & 1) * .5) % 1) - .4, (line - floor(line) - .5) * .9)
    const tone = 1.1 - .42 * smooth(scale, .3, .62)
    for (let n = 0; n < 3; n++) c[n] *= tone
    if (mm < 34) {
      // Smooth plates on the head and pale lips with dark seams.
      const plain = mix(back, bars, .25 + .12 * sin(mm * 1.7) * cos(turn * 9), other)
      mix(plain, c, smooth(mm, 15, 21))
      const lip = smooth(side, .47, .55) * (1 - smooth(mm, 11, 14))
      mix(c, abs(mm % 2.6 - 1.3) < .32 && side < .72 ? bars : belly, lip)
      // The collar: a bright patch on each side of the neck and a black one behind.
      const cheek = smooth(side, .1, .2) * (1 - smooth(side, .68, .8)), bend = mm + 7 * (side - .4) ** 2
      mix(c, collar, cheek * smooth(bend, 13.6, 14.8) * (1 - smooth(bend, 20, 21.2)))
      mix(c, nape, smooth(bend, 20.4, 21.6) * (1 - smooth(bend, 27, 31)) * (1 - smooth(side, .7, .82)))
    }
    const k = 4 * (j * long + i)
    for (let n = 0; n < 3; n++) data[k + n] = max(0, min(255, c[n]))
    data[k + 3] = 255
  }
}
// Nobody sees the scales from afar, so they are painted in the pauses of the walk.
function skin(coat) {
  const data = new Uint8Array(long * wide * 4), map = new T.DataTexture(data, long, wide)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.needsUpdate = true
  paintLater(map, paint(data, coat))
  return map
}

// The tongue: a thin stalk with two tips.
function tongueShape() {
  const w = .0004, g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([
    -w, 0, 0, w, 0, 0, w, 0, .0055, -w, 0, .0055,
    -w, 0, .0055, w * .2, 0, .0055, -.0019, .0006, .0095,
    -w * .2, 0, .0055, w, 0, .0055, .0019, .0006, .0095,
  ], 3))
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 7, 8, 9])
  g.computeVertexNormals()
  return g
}

export function snakeBody(material, trim, shade) {
  const group = new T.Group(), count = rings.length, row = around + 1
  const body = new T.BufferGeometry(), position = new Float32Array(count * row * 3), normal = new Float32Array(count * row * 3)
  const uv = [], index = []
  rings.forEach((back, i) => {
    for (let j = 0; j <= around; j++) {
      uv.push(back / snakeLength, j / around)
      if (!i || !j) continue
      const a = (i - 1) * row + j - 1, b = a + row
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  })
  body.setAttribute('position', new T.BufferAttribute(position, 3).setUsage(T.DynamicDrawUsage))
  body.setAttribute('normal', new T.BufferAttribute(normal, 3).setUsage(T.DynamicDrawUsage))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setIndex(index)
  const flesh = new T.Mesh(body, material)
  flesh.receiveShadow = true
  // A soft dark line where the belly meets the ground.
  const under = new T.BufferGeometry(), strip = new Float32Array(count * 9), tone = new Float32Array(count * 12), faces = []
  rings.forEach((_, i) => {
    if (!i) return
    for (const j of [0, 1]) {
      const a = (i - 1) * 3 + j, b = a + 3
      faces.push(a, b, a + 1, a + 1, b, b + 1)
    }
  })
  under.setAttribute('position', new T.BufferAttribute(strip, 3).setUsage(T.DynamicDrawUsage))
  under.setAttribute('color', new T.BufferAttribute(tone, 4).setUsage(T.DynamicDrawUsage))
  under.setIndex(faces)
  const shadow = new T.Mesh(under, shade)
  const skull = new T.Group(), tongue = new T.Mesh(tongueShape(), trim.tongue)
  for (const side of [-1, 1]) {
    const ring = new T.Mesh(trim.ball, trim.iris), eye = new T.Mesh(trim.ball, trim.eye)
    ring.position.set(side * .0033, .0016, -.0062)
    ring.scale.setScalar(.00125)
    eye.position.set(side * .00375, .0017, -.0061)
    eye.scale.setScalar(.00095)
    skull.add(ring, eye)
  }
  tongue.position.set(0, -.0004, -.0008)
  skull.add(tongue)
  group.add(shadow, flesh, skull)
  for (const mesh of [flesh, shadow]) mesh.frustumCulled = false

  const spine = rings.map(() => new T.Vector3()), p = [0, 0, 0]
  const way = new T.Vector3(), side = new T.Vector3(), top = new T.Vector3(), up = new T.Vector3(0, 1, 0), turn = new T.Matrix4(), back = new T.Vector3()
  const lifted = .075
  // The group stands at the snake's head, so the numbers stay small.
  function pose(c, point) {
    const { size } = c
    point(c, 0, p)
    const [ox, oy, oz] = p
    rings.forEach((r, i) => {
      point(c, r * size, p)
      spine[i].set(p[0] - ox, p[1] - oy + girth(r)[1] * size, p[2] - oz)
    })
    // The raised neck and the turned head replace the way along the ground.
    const from = rings.findIndex(r => r > lifted)
    if (c.lift > .002 || abs(c.look) > .002) for (let i = from - 1; i >= 0; i--) {
      const f = 1 - rings[i] / lifted
      point(c, rings[i + 1] * size, p)
      const [ax, , az] = p
      point(c, rings[i] * size, p)
      const a = Math.atan2(p[0] - ax, p[2] - az) + c.look * smooth(f, .1, .8), rise = .85 * c.lift * sin(PI * smooth(f, 0, 1.05))
      const run = (rings[i + 1] - rings[i]) * size
      spine[i].copy(spine[i + 1]).add(way.set(sin(a) * cos(rise) * run, sin(rise) * run, cos(a) * cos(rise) * run))
    }
    rings.forEach((r, i) => {
      way.subVectors(spine[max(0, i - 1)], spine[min(count - 1, i + 1)]).normalize()
      side.crossVectors(up, way).normalize()
      top.crossVectors(way, side)
      if (!i) {
        skull.position.copy(spine[0])
        skull.quaternion.setFromRotationMatrix(turn.makeBasis(side, top, back.copy(way)))
        skull.scale.setScalar(size)
      }
      const [w, h] = girth(r)
      for (let j = 0; j <= around; j++) {
        // The seam runs along the belly.
        const a = (j / around - .5) * 2 * PI, u = sin(a), v = cos(a), k = 3 * (i * row + j)
        const nx = u / w, ny = v / h, n = hypot(nx, ny)
        for (let axis = 0; axis < 3; axis++) {
          const sx = side.getComponent(axis), tx = top.getComponent(axis)
          position[k + axis] = spine[i].getComponent(axis) + (sx * u * w + tx * v * h) * size
          normal[k + axis] = (sx * nx + tx * ny) / n
        }
      }
      point(c, r * size, p)
      const y = p[1] - oy, clear = max(0, spine[i].y - y - h * size)
      const dark = .5 * (1 - smooth(clear, 0, .03)) * smooth(r, 0, .004) * (1 - smooth(r, .27, .3)), reach = (w * 1.5 + .0025 + clear * .4) * size
      for (let j = 0; j < 3; j++) {
        const k = 3 * (3 * i + j)
        strip[k] = spine[i].x + side.x * (j - 1) * reach
        strip[k + 1] = y + .0012
        strip[k + 2] = spine[i].z + side.z * (j - 1) * reach
        tone[4 * (3 * i + j) + 3] = j === 1 ? dark : 0
      }
    })
    group.position.set(ox, oy, oz)
    tongue.visible = c.tongue > .02
    tongue.scale.set(1, 1, max(.01, c.tongue))
    tongue.rotation.x = .35 * sin(c.tongue * 9)
    for (const g of [body, under]) for (const name in g.attributes) if (name !== 'uv') g.attributes[name].needsUpdate = true
  }
  return { group, pose }
}

export function snakeView(scene) {
  const paints = coats.map(coat => new T.MeshLambertMaterial({ map: skin(coat) }))
  const shade = new T.MeshBasicMaterial({ color: 0x0b0a07, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  const trim = { ball: new T.SphereGeometry(1, 10, 8), eye: new T.MeshLambertMaterial({ color: 0x0c0b0a }),
    iris: new T.MeshLambertMaterial({ color: 0xc99a3c }), tongue: new T.MeshLambertMaterial({ color: 0x2a1015, side: T.DoubleSide }) }
  const spare = paints.map(() => []), shown = new Map()
  function make(coat) {
    const body = snakeBody(paints[coat], trim, shade)
    body.group.name = 'grass snake'
    body.group.visible = false
    scene.add(body.group)
    return body
  }
  paints.forEach((_, coat) => spare[coat].push(make(coat)))
  // Only those near the camera have a body.
  return (snakes, eye) => {
    for (const [c, body] of shown) {
      if (snakes?.list.includes(c) && c.mood !== 'gone' && hypot(c.x - eye.x, c.z - eye.z) < sight) continue
      body.group.visible = false
      spare[c.coat].push(body)
      shown.delete(c)
    }
    for (const c of snakes?.list ?? []) {
      if (c.mood === 'gone' || hypot(c.x - eye.x, c.z - eye.z) >= sight) continue
      if (!shown.has(c)) shown.set(c, spare[c.coat].pop() ?? make(c.coat))
      const body = shown.get(c)
      body.group.visible = true
      body.pose(c, snakes.point)
    }
  }
}
