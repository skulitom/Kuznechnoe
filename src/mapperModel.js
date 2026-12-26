import * as T from 'three'
import { gloss, merge, part } from './foodParts.js'
import { late } from './liquid.js'
import { lampAt } from './mapperPlan.js'
import { bare } from './walkedFog.js'

// The device that draws the map: a chubby box from a tomorrow as somebody once imagined it, in mint
// and cream, with a bulging screen, two fat knobs, a pair of whiskers for an aerial and a lamp.
// It stands on the origin with its front to +Z. All of them show the same picture.
const { PI } = Math
export const mapperSize = [.2, .148, .046]
const [w, h, d] = mapperSize, cream = 0xf1e8d2, chrome = 0xdfe3e2, dark = 0x24383b
const screen = { x: -.023, y: .083, w: .126, h: .0945 }
const lampSpot = [.072, .118, d / 2 + .003]

let printed, picture, glass, off, lamp

// The two mouldings share one sheet. Paint in millimetres from the bottom
// edge, reversing the second half for the back seen by the other walkers.
const scale = 2.5, middle = 392
function plate() {
  if (printed) return printed
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
  canvas.width = 512
  canvas.height = 768
  let seed = 318
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rect = (x, y, w, h, ink, r = 0) => {
    c.fillStyle = ink
    c.beginPath()
    c.roundRect(x - w / 2, -y - h / 2, w, h, r)
    c.fill()
  }
  const words = (label, x, y, ink, font, width) => {
    c.fillStyle = ink
    c.font = font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(label, x, -y, width)
  }
  for (const back of [false, true]) {
    c.save()
    c.translate(256, middle + (back ? 384 : 0))
    c.scale(scale, scale)
    const enamel = c.createLinearGradient(0, -150, 0, -10)
    enamel.addColorStop(0, back ? '#f4ebd6' : '#9fc8b4')
    enamel.addColorStop(.6, back ? '#e5d8bc' : '#73ad9d')
    enamel.addColorStop(1, back ? '#ccb998' : '#599184')
    rect(0, 80, 204, 150, enamel)
    if (back) {
      // Narrow ventilation slots above a recessed battery cover.
      for (const x of [-60, 60]) for (let i = 0; i < 9; i++) {
        const y = 127 - 5.5 * i
        rect(x, y - .7, 43, 2.8, '#fff2d1', 1.3)
        rect(x, y, 43, 2.6, '#493e31', 1.3)
      }
      for (const side of [-1, 1]) for (const y of [24, 135]) {
        c.save()
        c.translate(side * 84, -y)
        c.rotate(y * .17 + side)
        rect(0, 0, 5.5, 5.5, '#594936', 2.75)
        rect(0, 0, 4.2, 4.2, '#b2b4a7', 2.1)
        rect(0, 0, 3.8, .8, '#413f34')
        c.restore()
      }
      rect(0, 105, 58, 32, '#574f41', 2)
      rect(0, 105, 56, 30, '#bbae8d', 1)
      words('ЗАВТРА', 0, 112, '#433c30', 'bold 8px Arial', 47)
      rect(0, 106, 47, .7, '#675341')
      words('№ 018463', 0, 99, '#433c30', 'bold 6px monospace', 44)
      rect(0, 51, 135, 44, '#6a5c46', 3)
      rect(0, 51, 132.5, 41.5, '#dbcbab', 2)
      rect(0, 69, 24, 7, '#5f5546', 1)
      for (let j = 0; j < 4; j++) rect(0, 64 - 2 * j, 19, 1, '#ae9c7c')
    } else {
      // The control strip, a fine ivory line around the tuning scale.
      rect(72, 79, 44, 124, '#243433', 6)
      rect(72, 79, 42, 122, '#b4b09a', 5)
      rect(72, 79, 40, 120, '#324c49', 4)
      const cream = '#f0e2bb'
      words('СИГНАЛ', 72, 133, cream, 'bold 5px Arial', 32)
      for (let i = -10; i <= 10; i++) {
        c.save()
        c.translate(72, -83)
        c.rotate(i * .211)
        rect(0, 17.6, i % 5 ? .6 : 1.2, i % 5 ? 2 : 3.6, cream)
        c.restore()
      }
      for (const x of [61, 83]) rect(x, 69, 4.7, .8, cream)
      rect(83, 69, .8, 4.7, cream)
      for (let j = 0; j < 3; j++) {
        rect(72, 30 - j * 3.6, 29, 2.3, '#608176', 1)
        rect(72, 30.6 - j * 3.6, 29, 2.1, '#131d1c', 1)
      }
      // A fired red transfer on the cream maker's plate.
      rect(-23, 20.5, 98, 14.2, '#436459', 3)
      rect(-23, 20.5, 96, 12.9, '#eee1bf', 2.4)
      const red = '#a13621'
      words('Завтра', -23, 20.8, red, 'italic bold 13px "Onest Variable", Arial, sans-serif', 61)
      for (const side of [-1, 1]) for (let k = -1; k <= 1; k++)
        rect(-23 + side * 36, 20.5 + k * 2, k ? 11 : 15, .8, red)
    }
    // Keep chips off the outermost pixels, which wrap round the sides.
    c.beginPath()
    c.roundRect(-96, -145, 192, 130, 15)
    c.clip()
    for (let i = 0; i < 4800; i++) {
      const x = rand() * 200 - 100, y = rand() * 140 + 10
      const edge = Math.max(Math.abs(x) / 100, Math.abs(y - 80) / 70)
      c.fillStyle = i % 5 ? '#38291942' : '#fff6d365'
      c.fillRect(x, -y, (.35 + rand() * edge ** 6) * (i % 19 ? 1 : 3), .22 + rand() * .44)
    }
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return printed = new T.MeshPhongMaterial({ userData: late, map, shininess: 26, specular: 0x33342f })
}
function rounded(w, h, r) {
  const s = new T.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}
// The cream back and the enamel front meet at a dark gasket.
function shell(back) {
  const shape = back ? rounded(185, 124, 11) : rounded(w * 1000 - 12, h * 1000 - 20, 12)
  const g = new T.ExtrudeGeometry(shape, {
    depth: back ? 4 : 16, bevelSize: 6, bevelThickness: 6, bevelSegments: 3, curveSegments: 6,
  }).translate(0, 80, back ? -17 : 1)
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, (256 + (back ? -1 : 1) * scale * p.getX(i)) / 512, 1 - (middle + (back ? 384 : 0) - scale * p.getY(i)) / 768)
  return g
}
const steel = 0xb2b4a7, rubber = 0x202421, copper = 0xba8950

// A spun metal collar, with an optional fluted skirt for the fingers.
function dial(x, y, profile, fluted = false) {
  const sides = fluted ? 48 : 24
  const g = new T.LatheGeometry(profile.map(([z, r]) => new T.Vector2(r, z)), sides)
  const p = g.attributes.position, colors = new T.BufferAttribute(new Float32Array(3 * p.count), 3), tint = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const [, , ink, grip] = profile[i % profile.length]
    tint.set(ink)
    if (grip && Math.floor(i / profile.length) % 2) {
      p.setXYZ(i, p.getX(i) * .94, p.getY(i), p.getZ(i) * .94)
      tint.multiplyScalar(.61)
    }
    colors.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  return g.setAttribute('color', colors).rotateX(PI / 2).translate(x, y, 0).toNonIndexed()
}

// Round the glass, a dark rubber seal behind a rolled nickel lip.
function surround() {
  const ring = (outer, inner, z, depth, bevel, color) => {
    const shape = rounded(...outer)
    shape.holes.push(rounded(...inner))
    const g = new T.ExtrudeGeometry(shape, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 })
    return part(g.translate(screen.x * 1000, screen.y * 1000, z), color)
  }
  return [
    ring([144, 110, 23], [122, 90.5, 19], 22.5, 2.6, .6, dark),
    ring([140, 106, 22], [129, 96, 20], 24.7, 1.7, 1.1, steel),
    ring([136, 102, 21], [134, 100, 20], 27.3, .25, .14, chrome),
  ]
}

function fittings() {
  const parts = [
    part(new T.ExtrudeGeometry(rounded(193, 132, 16), { depth: 6, bevelEnabled: false, curveSegments: 5 }).translate(0, 80, -9), dark),
    ...surround(),
    dial(72, 118, [[22, 10.8, dark], [24, 10.8, rubber], [25, 9.6, steel], [26.5, 8.7, chrome],
      [26.5, 7.3, copper], [26, 6.6, dark]]),
    dial(72, 83, [[22, 15.6, dark], [24, 15.6, rubber], [25, 15, steel], [25.5, 13.8, copper],
      [26, 13.9, cream, true], [32, 13.1, cream, true], [33, 12.2, cream], [34, 7.4, cream],
      [34.3, 6.8, dark], [35, 6.4, steel], [36, 5.6, chrome], [36.5, 0, steel]], true),
    dial(72, 46, [[22, 11.8, dark], [24, 11.8, steel], [25, 10.7, chrome], [25.5, 9.8, rubber],
      [26, 9.7, 0x862c1e, true], [31, 9.4, 0xb9432d, true], [32, 8.4, 0xdc5637], [33, 0, 0xb9432d]], true),
  ]
  const pointer = (y, z, r, tilt, angle, ink) => {
    const line = new T.BoxGeometry(1.6, 5.1, .62).rotateX(tilt).translate(0, r, z)
    parts.push(part(line.rotateZ(angle).translate(72, y, 0), ink))
  }
  pointer(83, 33.76, 9.75, -.2, -.7, 0xa53421)
  pointer(46, 32.47, 5.6, -.12, .53, cream)
  for (const side of [-1, 1]) {
    for (const [y, r, height, ink] of [[2.2, 10, 3.8, rubber], [7.9, 11, 8, steel]])
      parts.push(part(new T.CylinderGeometry(r, r - .5, height, 16).scale(1, 1, 1.2).translate(side * 66, y, 2), ink))
  }

  // Both telescopic rods pivot in the same ball on top of the case.
  parts.push(part(new T.CylinderGeometry(13.2, 14.7, 4, 20).translate(-45, 151, 0), dark),
    part(new T.SphereGeometry(11, 16, 6, 0, 2 * PI, 0, PI / 2).scale(1, .73, 1).translate(-45, 153, 0), steel))
  for (const [x, up] of [[-98, 64], [8, 58]]) {
    const base = new T.Vector3(-45, 154, 0), to = new T.Vector3(x, 148 + up, -4)
    const way = to.clone().sub(base), axis = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())
    const rod = (from, end, radius, ink) => {
      const center = base.clone().addScaledVector(way, (from + end) / 2)
      parts.push(part(new T.CylinderGeometry(radius, radius, (end - from) * way.length(), 8).applyQuaternion(axis).translate(...center), ink))
    }
    rod(.07, .24, 3.2, rubber)
    rod(.24, .58, 1.85, steel)
    rod(.55, .59, 2.25, copper)
    rod(.59, .96, 1.15, chrome)
    rod(.93, 1, 2.4, dark)
    parts.push(part(new T.SphereGeometry(3.8, 12, 6).translate(...to.addScaledVector(way, .024)), 0x993928))
  }
  return merge(parts).scale(.001, .001, .001)
}

let shapes
function make() {
  const body = merge([shell(false), shell(true)]).scale(.001, .001, .001)
  const pane = new T.PlaneGeometry(screen.w, screen.h, 20, 16), { position } = pane.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    const u = 2 * x / screen.w, v = 2 * y / screen.h
    const rise = (1 - u * u) * (1 - v * v)
    // Turn the very corners under the seal without stretching the map.
    const corner = Math.hypot(Math.max(Math.abs(x) - .044, 0), Math.max(Math.abs(y) - .02825, 0))
    position.setZ(i, .0065 * rise + .0012 - Math.max(0, corner - .019))
    const light = .63 + .37 * T.MathUtils.smoothstep(rise, 0, .31)
    colors.push(light, light, light)
  }
  pane.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  pane.computeVertexNormals()
  pane.translate(screen.x, screen.y, d / 2)
  // A bright curved centre and a tiny reflection high on the pilot lens.
  // The same lamp colour drives the whole lens as it pulses.
  const bulb = new T.SphereGeometry(.0068, 20, 10, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2).translate(...lampSpot)
  const n = bulb.attributes.normal, lens = []
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i)
    const shine = Math.max(0, -.35 * x + .46 * y + .815 * z) ** 65
    const light = .48 + .75 * z * z
    lens.push(light + 2 * shine, light + 6 * shine, light + 10 * shine)
  }
  bulb.setAttribute('color', new T.Float32BufferAttribute(lens, 3))
  return { body, pane, trim: fittings(), bulb }
}
// `asleep` is one that nobody has picked up yet: the screen is dark, and only the lamp shows.
export function mapperModel({ asleep = false } = {}) {
  shapes ??= make()
  lamp ??= new T.MeshBasicMaterial({ userData: late, color: 0x5a1712, vertexColors: true })
  if (!glass) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
    canvas.width = canvas.height = 4
    c.fillStyle = bare
    c.fillRect(0, 0, 4, 4)
    picture = new T.CanvasTexture(canvas)
    picture.colorSpace = T.SRGBColorSpace
    picture.generateMipmaps = false
    picture.minFilter = T.LinearFilter
    glass = new T.MeshBasicMaterial({ userData: late, map: picture, vertexColors: true, toneMapped: false, fog: false })
  }
  off ??= new T.MeshPhongMaterial({ userData: late, color: 0x16282c, vertexColors: true, shininess: 90, specular: 0x9fb8b8 })
  const group = new T.Group()
  for (const [shape, paint] of [[shapes.body, plate()], [shapes.pane, asleep ? off : glass], [shapes.trim, gloss()], [shapes.bulb, lamp]]) {
    const m = new T.Mesh(shape, paint)
    m.castShadow = shape === shapes.body || shape === shapes.trim
    group.add(m)
  }
  return group
}
export const mapperPicture = () => picture?.image

// The small screen takes its picture from here as soon as there is one. True if there is anything to redraw.
let shone = -1
export function syncMappers({ canvas, fresh }, time) {
  if (!picture) return false
  if (picture.image !== canvas) {
    picture.dispose()
    picture.image = canvas
    fresh = true
  }
  if (fresh) picture.needsUpdate = true
  const now = Math.round(12 * lampAt(time)) / 12, changed = now !== shone
  if (changed) lamp.color.setRGB(.3 + .7 * now, .045 + .25 * now, .035 + .06 * now)
  shone = now
  return changed || fresh
}

// The light of the lamp in the air round it, for whoever looks from a window across the yard.
export function lampGlow() {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
  canvas.width = canvas.height = 64
  const light = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, strength] of [[0, 1], [.12, .75], [.3, .22], [.6, .05], [1, 0]]) light.addColorStop(at, 'rgba(255,96,58,' + strength + ')')
  c.fillStyle = light
  c.fillRect(0, 0, 64, 64)
  const glow = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }))
  glow.position.set(lampSpot[0], lampSpot[1], lampSpot[2] + .02)
  // From far away it takes up more room than it has.
  glow.userData.shine = (time, far) => {
    const now = lampAt(time)
    glow.visible = now > .02
    glow.material.opacity = now
    glow.scale.setScalar(.16 + .022 * Math.min(40, far))
  }
  return glow
}

// Whoever looks at the map has it in both hands, in place of the paper one. See paperMap in busyModel.js.
export function mapperInBoth() {
  const group = new T.Group(), one = mapperModel(), size = 1.3
  one.scale.setScalar(size)
  one.position.y = -size * h / 2
  group.add(one)
  group.userData.open = () => {}
  group.userData.edge = (side, open, out) => out.set(side * size * w / 2, -.03, .01)
  return group
}
// In a hand it is held by its right edge, with the screen towards whoever holds it.
export function mapperInHand() {
  const group = new T.Group(), one = mapperModel()
  one.position.set(.034 - w / 2, -.052, 0)
  group.add(one)
  return { group, hold: ['edge'], lips: new T.Vector3(), show() {} }
}
