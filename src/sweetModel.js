import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { packs } from './classicRange.js'
import { block, merge, oval, part, round, solid } from './foodParts.js'
import { late } from './liquid.js'

const { PI, min, max, abs, sin, cos, hypot, floor } = Math
const milk = 0xfff7e4, shell = 0x462013, honey = 0xd99d53
const ink = new T.Color(), other = new T.Color()
const mix = (a, b, t) => ink.set(a).lerp(other.set(b), max(0, min(1, t)))
const clamp = t => max(0, min(1, t))
const spot = i => {
  const n = sin(i * 723.019 + 27.53) * 42581.79
  return n - floor(n)
}

// Small repeating tiles on the moulded faces. Cut faces use plain vertex
// colours, so a wafer impression never runs through the filling.
const finishes = {}
function finish(key, draw, gloss = 0, w = 256, h = 128) {
  if (finishes[key]) return finishes[key]
  let map = null
  if (draw && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext('2d')
    c.fillStyle = '#fff'
    c.fillRect(0, 0, w, h)
    draw(c, w, h)
    map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.wrapT = map.wrapS = T.RepeatWrapping
    map.anisotropy = 4
  }
  const options = { userData: late, vertexColors: true, side: T.DoubleSide, map }
  return finishes[key] = gloss ? new T.MeshPhongMaterial({ ...options, shininess: gloss, specular: gloss > 50 ? 0x726254 : 0x35261d }) : new T.MeshLambertMaterial(options)
}
function grain(c, w, h) {
  for (let i = 0; i < w * h / 9; i++) {
    c.fillStyle = i % 5 ? '#74351c1d' : '#632b1138'
    c.fillRect(spot(i) * w, spot(i + 411) * h, 1.4, 1.5)
  }
}
const crumb = () => finish('crumb', grain)
const glaze = () => finish('glaze', null, 32)
const sugar = () => finish('sugar', null, 85)
function ellipse(c, x, y, a, b, angle, color) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, a, b, angle, 0, 2 * PI)
  c.fill()
}

// A smoothed scoring groove and raised shoulder are built into the same
// closed skin as the back of the bar. The stamp repeats on each square.
function tablet([width, height, depth], color, n, m, stamp) {
  const w = width * (m === 1 ? .95 : .96), h = height * (m === 1 ? .82 : .93), d = depth * (m === 1 ? .5 : .78)
  const g = new T.BoxGeometry(w, h, d, n * 6, m * 6, 3)
  const { position: p, normal, uv } = g.attributes
  const score = t => abs(t - Math.round(t))
  const mould = t => Math.round(t) + Math.sign(t - Math.round(t)) * [0, .09, m === 1 ? .14 : .18, .5][Math.round(score(t) * 6)]
  for (let i = 0; i < p.count; i++) {
    const u = mould(n * (.5 + p.getX(i) / w)), v = mould(m * (.5 + p.getY(i) / h))
    const edge = min(score(u), score(v))
    let z = p.getZ(i)
    if (z > .49 * d) z -= edge < .01 ? .0029 : edge < .12 ? .00055 : 0
    p.setXYZ(i, w * (u / n - .5), h * (v / m - .5), z)
    if (normal.getZ(i) > 0) uv.setXY(i, u, v)
    else uv.setXY(i, 0, 0)
  }
  g.computeVertexNormals()
  const skin = part(g, (x, y, z) => mix(color, 0x210d08, z > 0 ? (.5 * d - z) * 170 : .07))
  const material = stamp ? finish(stamp, c => {
    c.translate(64, 64)
    for (const [tone, y] of [['#9f8170', 1.5], ['#fdfaf9', -1.5]]) {
      c.strokeStyle = tone
      c.lineWidth = 3
      c.strokeRect(-40, -40 + y, 80, 80)
      c.save()
      c.translate(0, y)
      for (let i = 0; i < 6; i++) {
        c.rotate(PI / 3)
        c.beginPath()
        c.ellipse(0, -14, stamp === 'bud' ? 7 : 4, 14, stamp === 'bud' ? 0 : .5, 0, 2 * PI)
        c.stroke()
      }
      c.restore()
    }
  }, 34, 128, 128) : glaze()
  const flesh = m === 2 ? (y, z) => sin(y * 583 + z * 217) * cos(z * 911 - y * 133) > .56 ? 0xd7af73 : color : color
  return { skin, material, flesh }
}

function gingerbread([w, h, d]) {
  const skin = block(w * .92, h * .86, d * .72, 0xffffff, { soft: .009 })
  const { position: p, normal, uv } = skin.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    if (normal.getZ(i - i % 3) < .65) uv.setXY(i, 0, 0)
    const shoulder = min(1, (x / (.46 * w)) ** 6 + (y / (.43 * h)) ** 6)
    if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) * (1 - .19 * shoulder))
  }
  const material = finish('gingerbread', (c, w, h) => {
    c.fillStyle = '#b96c35'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.font = 'italic bold 79px serif'
    for (const [tone, dy] of [['#723511', 4], ['#eed3a2', 0]]) {
      c.fillStyle = c.strokeStyle = tone
      c.lineWidth = 4
      c.strokeRect(32, 27 + dy, w - 64, h - 54)
      c.strokeRect(41, 36 + dy, w - 82, h - 72)
      c.fillText('Тульский', w / 2, h * .59 + dy, w * .75)
      for (const y of [57, h - 57]) for (let i = -8; i <= 8; i++) ellipse(c, w / 2 + 22 * i, y + dy, 9, 4, .55 * (i % 2 ? 1 : -1), tone)
    }
    grain(c, w, h)
  }, 18, 448, 256)
  // The glaze is paler than the baked edge.
  const colors = skin.attributes.color
  for (let i = 0; i < p.count; i++) ink.set(0xffffff).multiplyScalar(.73 + .27 * max(0, normal.getZ(i)) + .045 * sin(p.getX(i) * 152 + p.getY(i) * 103)).toArray(colors.array, i * 3)
  return { skin, material, flesh: (y, z) => abs(z + .0007 * sin(y * 221)) < .0033 && abs(y) < h * .38 ? 0x742418 : 0xc38753 }
}

// Sunflower brittle, peanut fudge and sweet curds with raisins have
// inclusions of very different sizes set into the surface.
function pieces(kind, count, size, shadow, light) {
  return finish(kind, (c, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = spot(i) * w, y = spot(i + 237) * h, a = spot(i + 721) * PI
      const len = size * (.68 + .4 * spot(i + 31)), r = len * (kind === 'kernels' ? .34 : .64)
      ellipse(c, x, y + 1, len + .7, r + .6, a, shadow)
      ellipse(c, x, y, len, r, a, light)
      ellipse(c, x - 1, y - 1, len * .72, r * .52, a, '#fff6de52')
    }
    grain(c, w, h)
  }, kind === 'kernels' ? 27 : 0)
}
function brick([w, h, d], color, material, flesh = color, height = .92, depth = .88, width = .95) {
  return { skin: block(w * width, h * height, d * depth, color), material, flesh }
}
function halva(s) {
  const material = finish('halva', (c, w, h) => {
    for (let i = 0; i < 1050; i++) {
      const x = w * spot(i) - 20, y = h * spot(i + 572)
      c.strokeStyle = i % 3 ? '#aa77413b' : '#603c1b57'
      c.lineWidth = .7 + spot(i + 18)
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 11, y + 7 * sin(x * .05), x + 17 + spot(i + 32) * 24, y + 4 * cos(y * .14))
      c.stroke()
    }
    grain(c, w, h)
  })
  return { ...brick(s, 0xe1c89a, material, 0xd8c393, .9, .86, .94), faceMaterial: material }
}

function glazed([w, h, d], color, ice = false) {
  const a = w * .95, b = h * (ice ? .92 : .84), depth = d * (ice ? .86 : .84)
  const skin = block(a, b, depth, (x, y, z) => mix(color, 0x260e06, .17 * sin(x * 317 + y * 94) + .18 * cos(342 * z - y * 122)), { soft: ice ? .004 : .006, fine: .0042 })
  const { position: p, normal } = skin.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const crown = clamp(2 * z / depth), slope = 7 * cos(x * 437 + y * 114)
    p.setY(i, y * (1 - .08 * crown))
    p.setZ(i, z - crown * (.00035 + .00035 * sin(x * 437 + y * 114)))
    normal.setX(i, normal.getX(i) + crown * .014 * slope)
  }
  skin.normalizeNormals()
  const flesh = (y, z) => abs(z) > depth / 2 - .0025 || abs(y) > b / 2 - .0022 ? color : milk
  return { skin, material: glaze(), flesh }
}

function processed(s, color) {
  const material = finish('pressed', (c, w, h) => {
    c.strokeStyle = '#a1784450'
    c.lineWidth = 2
    c.beginPath()
    for (const x of [0, w]) {
      c.moveTo(x, 0)
      c.lineTo(w * .5, h * .53)
      c.lineTo(x, h)
    }
    c.stroke()
  }, 18)
  const { skin } = brick(s, (x, y, z) => mix(color, 0xffedab, .25 + .19 * sin(y * 163 - z * 57)), material)
  const { uv, normal } = skin.attributes
  for (let i = 0; i < uv.count; i++) if (normal.getZ(i) > -.85) uv.setXY(i, .25, .6)
  return { skin, material, flesh: color }
}

function cheese([w, h, d], dutch) {
  const color = dutch ? 0xf9da84 : 0xf2c35e
  const eyes = Array.from({ length: dutch ? 15 : 33 }, (_, i) => {
    const r = .0014 + spot(i + 4) * (dutch ? .0036 : .0029)
    return [(spot(i) - .5) * .75 * w, (spot(i + 97) - .5) * .67 * h, r, r * (dutch ? .91 : .55)]
  })
  const material = finish(dutch ? 'dutch' : 'russian', (c, width, height) => {
    for (const [x, y, rx, ry] of eyes) {
      const a = (.5 + x / (w * .84)) * width, b = (.5 - y / (h * .8)) * height
      const u = width * rx / (w * .84), v = height * ry / (h * .8), tilt = .37 * sin(127 * x)
      ellipse(c, a, b, u, v, tilt, '#dfa257')
      ellipse(c, a, b - .7, u * .88, v * .74, tilt, '#c7904a')
      ellipse(c, a, b + .8, u * .63, v * .34, tilt, '#eca857')
    }
    c.globalAlpha = .23
    grain(c, width, height)
  }, 16, 320, 224)
  const skin = block(w * .84, h * .8, d * .84, (x, y, z) => mix(color, 0xb76d20, (abs(y) / h - .36) * 15), {
    soft: .003,
    relief: (x, y) => {
      let depth = 0
      for (const [cx, cy, a, b] of eyes) depth = max(depth, 1 - ((x - cx) / a) ** 2 - ((y - cy) / b) ** 2)
      return depth * .0016
    },
  })
  const { uv, normal } = skin.attributes
  for (let i = 0; i < uv.count; i++) if (abs(normal.getZ(i)) < .5) uv.setXY(i, .012, .012)
  return { skin, material, flesh: (y, z) => sin(y * 207 + 1) * sin(z * 279 + y * 93) > (dutch ? .88 : .79) ? 0xcb8731 : color }
}

function waffle() {
  return finish('waffle', (c, w, h) => {
    for (const [color, width, offset] of [['#af6230', 8, 0], ['#ffebbb', 6, -1], ['#fff9d4', 2, -3]]) {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      for (let x = -w; x <= w * 2; x += 32) for (const k of [-1, 1]) {
        c.moveTo(x, offset)
        c.lineTo(x + k * h, h + offset)
      }
      c.stroke()
    }
    grain(c, w, h)
    c.fillStyle = '#fff'
    c.fillRect(13, 13, 6, 6)
  }, 0, 128, 128)
}

function sandwich([w, h, d], cake = false) {
  const layer = (y, z) => {
    if (!cake) return abs(z) > .30 * d ? honey : milk
    return floor((z / d + .5) * 10) % 2 ? 0x6b3419 : 0xe5b674
  }
  const skin = block(.95 * w, (cake ? .93 : .92) * h, (cake ? .84 : .86) * d,
    (x, y, z) => abs(z) > .37 * d ? cake ? 0x582910 : 0xe2aa60 : layer(y, z), { soft: .004 })
  const { uv, position: p, normal } = skin.attributes
  for (let i = 0; i < uv.count; i++) {
    if (abs(normal.getZ(i - i % 3)) > .58) uv.setXY(i, p.getX(i) * 24, p.getY(i) * 24)
    else uv.setXY(i, .125, .875)
    if (!cake && abs(p.getZ(i)) < .23 * d) p.setXY(i, p.getX(i) * .989, p.getY(i) * .98)
  }
  return { skin, flesh: layer, material: waffle() }
}

function cupSkin(h, top, bottom, turns, display) {
  // On the shelf a few raised ribs stand in for the waffle texture. The
  // rolled lip, vanilla curl and footprint follow the cup in the player's hand.
  const wall = t => [h * (.62 * t - .5), bottom + (top - bottom) * t]
  const ribs = [0, .025, .04, .315, .33, .345, .645, .66, .675, .976, 1]
  const rows = [
    ...(display ? ribs.map(wall) : round(18, wall)),
    [h * .128, top + .0024], [h * .14, top + .003], [h * .167, top + .003],
    [h * .18, top + .0023], [h * .19, top - .001],
    ...round(display ? 8 : 14, t => [h * (.19 + .31 * sin(t * PI / 2)), (top - .0015) * cos(t * PI / 2) ** .72]),
  ]
  const skin = solid(rows, (x, y, z) => y > .184 * h ? mix(0xecd4a5, 0xfff9e9, .81 + .17 * sin(y * 488)) : y > .12 * h ? honey : 0xe2a655, display ? 20 : 36)
  const { position: p, normal, uv, color } = skin.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // Keep each triangle on a single part of the tile at the rolled rim.
    const start = i - i % 3
    if (max(p.getY(start), p.getY(start + 1), p.getY(start + 2)) <= .121 * h) {
      if (display) {
        const t = (y / h + .5) / .62
        const raised = Math.round(uv.getX(i) * 20) % 4 === 0 || [.025, .33, .66].some(band => abs(t - band) < .001)
        if (raised) {
          p.setXYZ(i, x * 1.032, y, z * 1.032)
          color.setXYZ(i, 1, .62, .25)
        } else color.setXYZ(i, .72, .32, .068)
      } else uv.setXY(i, uv.getX(i) * 5, (y + .5 * h) * 24)
      continue
    }
    uv.setXY(i, .125, .875)
    if (y <= .19 * h) continue
    const t = (y / h - .19) / .31, a = Math.atan2(x, z), curl = turns * a - t * 1.8 + .75
    const ridge = sin(t * 23 + a - sin(2 * a) * .25) * sin(t * PI)
    if (display) {
      const light = .9 + .10 * cos(curl) + .12 * ridge
      color.setXYZ(i, light, .96 * light, .83 * light)
    }
    const r = 1 + .074 * cos(curl) + .039 * ridge
    p.setXYZ(i, x * r + .003 * t ** 3, y, z * r)
    const flute = .28 * sin(curl) * (1 - t ** 4)
    normal.setXYZ(i, normal.getX(i) + cos(a) * flute, normal.getY(i) - .19 * ridge, normal.getZ(i) - sin(a) * flute)
  }
  skin.normalizeNormals()
  return skin
}

const vanilla = [.038, .026, 6]
let displayCup
export function waferCup() {
  return displayCup ??= mergeVertices(cupSkin(packs.cup.size[1], ...vanilla, true).deleteAttribute('uv'))
}

function cup(h, top, bottom, turns) {
  const skin = cupSkin(h, top, bottom, turns, false)
  return { skin, material: waffle(), flesh: (x, z) => hypot(x, z) > top - .004 ? honey : milk, size: [2 * top + .006, h, 2 * top + .006] }
}

function tube([, h]) {
  const rows = [[-.47 * h, 0], [-.47 * h, .019], [-.469 * h, .021], [-.463 * h, .024],
    ...round(27, t => [h * .89 * (t - .5), .0244 + .00058 * cos(t * 49)]),
    [.463 * h, .024], [.47 * h, .022], [.47 * h, .019], [.47 * h, 0]]
  const core = (x, z) => hypot(x, z) > .0205 ? shell : milk
  const skin = solid(rows, (x, y, z) => hypot(x, z) < .0205 ? milk : mix(0x482011, 0x713b20, .38 + .22 * sin(y * 209 + x * 66)))
  return { skin, material: glaze(), flesh: core }
}

function fruitIce([w, h]) {
  // The pack starts at the base, but bite geometry is centred on the grip.
  // Leave a pale liner with a berry stain as the level drops below the rim.
  const lining = solid([[.008, 0], [.008, .403], [.921, .467], [.94, .493], [1, .493]].map(([y, r]) => [h * y, w * r]),
    (x, y, z) => mix(0xfff7e6, 0xf096a0, clamp(.72 - y / h + .2 * sin(x * 300 + z * 84))), 32)
  const rows = [[-.48, .403], [-.27, .417], [.02, .438], [.32, .458], [.435, .461], [.484, .42], [.525, .31], [.55, .14], [.56, 0]]
  const skin = solid(rows.flatMap(([y, r], i) => i ? round(4, t => [h * (rows[i - 1][0] + t * (y - rows[i - 1][0])), w * (rows[i - 1][1] + t * (r - rows[i - 1][1]))]).slice(1) : [[h * y, w * r]]),
    (x, y, z) => mix(0xdb415e, 0xffadc0, .55 + .28 * sin(4 * Math.atan2(x, z) + y * 129) + .18 * sin(z * 162)))
  return { skin, lining, material: crumb(), flesh: 0xee8092 }
}

const stick = (length, y) => part(new T.CylinderGeometry(.0021, .0021, length, 9).translate(0, y, 0), 0xf3e9d1)
function roosterCast(shelf = false) {
  // A shallow double-sided sugar mould, in millimetres.
  const shape = new T.Shape()
  shape.moveTo(-23.8, 44)
  shape.lineTo(-18.8, 46)
  shape.quadraticCurveTo(-19, 50, -16.8, 50)
  for (const x of [-17, -13, -9]) shape.quadraticCurveTo(x + 1, 59.5, x + 4, 51)
  shape.quadraticCurveTo(-1, 48, -2.5, 41)
  shape.bezierCurveTo(-2, 35, 5, 24, 12, 29)
  shape.bezierCurveTo(13, 34, 6, 42, 10, 47)
  shape.bezierCurveTo(16, 47, 21, 40, 20, 34)
  shape.quadraticCurveTo(26, 45, 32, 42)
  shape.quadraticCurveTo(35, 40, 24, 30)
  shape.quadraticCurveTo(34, 33, 35, 26)
  shape.quadraticCurveTo(34, 23, 22, 19)
  shape.quadraticCurveTo(14, 9, 7, 8)
  shape.lineTo(5, 3)
  shape.quadraticCurveTo(0, 1, -7, 3)
  shape.lineTo(-8, 8)
  shape.bezierCurveTo(-23, 16, -19, 28, -12, 34)
  shape.lineTo(-13, 39)
  shape.quadraticCurveTo(-20, 31, -18, 42)
  shape.closePath()
  const cast = new T.ExtrudeGeometry(shape, { depth: 3.5, bevelSegments: shelf ? 1 : 2, bevelSize: 1.1, bevelThickness: 1.3, curveSegments: shelf ? 2 : 5 })
  cast.scale(.001, .001, .001).translate(0, 0, -.00175)
  const parts = [stick(.072, -.026), part(cast, (x, y, z) => mix(0x9d2108, 0xec5718, abs(z) * 269))]
  for (const side of [-1, 1]) {
    const drop = (x, y, a, b, r, shade) => parts.push(oval(x, y, side * .003, a, b, .0016, shade, [0, 0, r], shelf ? .18 : .38))
    drop(-.013, .045, .002, .002, 0, 0x891b0c)
    drop(-.006, .033, .0045, .009, .32, 0xe35316)
    for (let i = 0; i < 3; i++) drop(.001 + i * .002, .016 + .0036 * i, .0105, .0027, .27, i === 1 ? 0xe95313 : 0xf47722)
    drop(.016, .034, .0019, .007, .31, 0xf66f1a)
    drop(.022, .029, .002, .0085, -.78, 0xe94910)
  }
  return merge(parts)
}

let counterCast
export function sugarRooster() {
  return counterCast ??= mergeVertices(roosterCast(true).deleteAttribute('uv'))
}

function rooster() {
  return { skin: roosterCast(), flesh: 0xe95419, material: sugar(), size: [.018, .118, .018] }
}

const swirl = (x, y, z) => mix(0xd9164a, 0xfff3e4, clamp((sin(4 * Math.atan2(x, z) + y * 308) - .04) * 3))
let pop
export function sugarPop() {
  if (!pop) {
    const candy = oval(0, 0, 0, .0165, .0165, .0165, swirl, undefined, .75)
    pop = mergeVertices(candy.deleteAttribute('uv'))
  }
  return pop
}

function lollipop() {
  const candy = oval(0, .03, 0, .0165, .0165, .0165, (x, y, z) => swirl(x, y - .03, z))
  return { skin: merge([candy, stick(.074, -.022)]), flesh: 0xf48aa5, material: sugar(), size: [.018, .108, .018] }
}

// Each product has a single pack size. The model and its skin are shared
// by everybody holding it, while the bite stages belong to the instance.
function shared(make) {
  let result
  return size => result ??= { smooth: .004, ...make(size) }
}
export const sweets = {
  alenka: shared(s => tablet(s, 0x7d4627, 5, 3, 'bud')),
  babaev: shared(s => tablet(s, 0x3a1d12, 6, 3, 'rosette')),
  vdohnov: shared(s => tablet(s, 0x5a2f1b, 5, 2)),
  pryanik: shared(gingerbread),
  halva: shared(halva),
  gematogen: shared(s => tablet(s, 0x4b2115, 6, 1)),
  kozinaki: shared(s => brick(s, 0xffdf95, pieces('kernels', 520, 8, '#ac631c', '#ffe998'),
    (y, z) => sin(y * 900) * cos(z * 800) > .1 ? 0xf0dfb4 : 0xb77c31, .84, .62)),
  shcherbet: shared(s => brick(s, 0xe6c18e, pieces('nuts', 24, 11, '#a65e24', '#f5dda4'),
    (y, z) => sin(y * 330) * cos(z * 410) > .66 ? 0xbb8144 : 0xe6c592)),
  tort: shared(s => sandwich(s, true)),
  petushok: shared(rooster),
  ledenets: shared(lollipop),
  tvorog: shared(s => brick(s, 0xfffcf3, crumb())),
  massa: shared(s => brick(s, 0xffefc8, pieces('raisins', 19, 10, '#4e2713', '#633419'),
    (y, z) => sin(y * 480) * cos(z * 610) > .82 ? 0x5e3520 : 0xf6ebcd)),
  syrok: shared(s => glazed(s, 0x482113)),
  aleksandrov: shared(s => glazed(s, 0x321709)),
  druzhba: shared(s => processed(s, 0xf3d57c)),
  volna: shared(s => processed(s, 0xf4dc92)),
  rossiysky: shared(s => cheese(s, false)),
  gollandsky: shared(s => cheese(s, true)),
  vafli: shared(s => sandwich(s)),
  leningrad: shared(s => glazed(s, 0x4a2516, true)),
  kopeek: shared(s => brick(s, 0xfff8e6, crumb())),
  lakomka: shared(tube),
  lasunka: shared(([, h]) => cup(h * .94, .032, .024, 6)),
  sovcup: shared(([, h]) => cup(h, .038, .026, 8)),
  stakan: shared(([, h]) => cup(h, ...vanilla)),
  kisel: shared(s => brick(s, (x, y, z) => mix(0xc13a55, 0xf5abb1, .42 + .27 * sin(1140 * x - 681 * y) * cos(z * 993 + y * 378)), crumb(), 0xe28195)),
  fruktovoe: shared(fruitIce),
}
