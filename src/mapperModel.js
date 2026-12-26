import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gloss, merge, part } from './foodParts.js'
import { late } from './liquid.js'
import { lampAt } from './mapperPlan.js'
import { bare } from './walkedFog.js'

// The device that draws the map: a chubby box from a tomorrow as somebody once imagined it, in mint
// and cream, with a bulging screen, two fat knobs, a pair of whiskers for an aerial and a lamp.
// It stands on the origin with its front to +Z. All of them show the same picture.
const { PI } = Math
export const mapperSize = [.2, .148, .046]
const [w, h, d] = mapperSize, mint = 0x8fc3b1, cream = 0xf1e8d2, chrome = 0xdfe3e2, dark = 0x24383b
const screen = { x: -.023, y: .083, w: .126, h: .0945 }
const lampSpot = [.072, .118, d / 2 + .003]

let printed, picture, glass, off, lamp
const built = []
function plate() {
  if (printed) return printed
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
  canvas.width = 256
  canvas.height = 48
  c.fillStyle = '#f1e8d2'
  c.fillRect(0, 0, 256, 48)
  c.font = 'italic 750 41px "Onest Variable", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#c2452d'
  c.fillText('Завтра', 126, 25)
  c.fillRect(22, 43, 212, 3)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return printed = new T.MeshLambertMaterial({ userData: late, map })
}
function rounded(w, h, r) {
  const s = new T.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}
let shapes
function make() {
  const box = (x, y, z, w, h, d, r, color) => part(new RoundedBoxGeometry(w, h, d, 4, r).translate(x, y, z), color)
  const knob = (x, y, r, long, color) => part(new T.CylinderGeometry(r * .86, r, long, 20).rotateX(PI / 2).translate(x, y, d / 2 + long / 2), color)
  const rod = (from, to, r, color) => {
    const a = new T.Vector3(...from), way = new T.Vector3(...to).sub(a)
    return part(new T.CylinderGeometry(r, r, way.length(), 8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())).translate(...a.addScaledVector(way, .5)), color)
  }
  const ring = rounded(screen.w + .014, screen.h + .014, .024)
  ring.holes.push(rounded(screen.w - .004, screen.h - .004, .019))
  const rim = new T.ExtrudeGeometry(ring, { depth: .004, bevelEnabled: true, bevelSize: .0016, bevelThickness: .0016, bevelSegments: 2, curveSegments: 8 }).translate(screen.x, screen.y, d / 2 - .001)
  const body = merge([
    box(0, h / 2 + .006, .003, w, h - .008, d - .006, .02, mint), box(0, h / 2 + .006, -d / 2 + .009, w - .006, h - .014, .018, .008, cream),
    // Its little feet.
    ...[-1, 1].map(s => part(new T.SphereGeometry(.011, 12, 8).scale(1, .7, 1.2).translate(s * .066, .008, .002), cream)),
    part(rim, chrome),
    knob(.072, .083, .0155, .011, cream), knob(.072, .083, .006, .0135, chrome), knob(.072, .046, .0105, .009, 0xc2452d),
    part(new T.TorusGeometry(.0085, .0022, 8, 18).translate(...lampSpot), chrome),
    // A row of slots to hear it through.
    ...[0, 1, 2].map(i => box(.072, .0275 - .0052 * i, d / 2, .03, .0022, .002, .0009, dark)),
    // The aerial.
    part(new T.SphereGeometry(.014, 14, 8, 0, 2 * PI, 0, PI / 2).scale(1, .75, 1).translate(-.045, h, 0), chrome),
    ...[[-.098, .064], [.008, .058]].flatMap(([x, up]) => [rod([-.045, h + .006, 0], [x, h + up, -.004], .0014, chrome), part(new T.SphereGeometry(.0052, 12, 8).translate(x, h + up, -.004), 0xc2452d)]),
  ])
  const pane = new T.PlaneGeometry(screen.w, screen.h, 14, 10), { position } = pane.attributes
  for (let i = 0; i < position.count; i++) {
    const u = 2 * position.getX(i) / screen.w, v = 2 * position.getY(i) / screen.h
    position.setZ(i, .0065 * (1 - u * u) * (1 - v * v) + .0012)
  }
  pane.computeVertexNormals()
  pane.translate(screen.x, screen.y, d / 2)
  const sign = new T.PlaneGeometry(.102, .019).translate(screen.x, .0205, d / 2 + .0006)
  const bulb = new T.SphereGeometry(.0068, 14, 8, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2).translate(...lampSpot)
  return { body, pane, sign, bulb }
}
// `asleep` is one that nobody has picked up yet: the screen is dark, and only the lamp shows.
export function mapperModel({ asleep = false } = {}) {
  shapes ??= make()
  lamp ??= new T.MeshBasicMaterial({ userData: late, color: 0x5a1712 })
  if (!glass) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
    canvas.width = canvas.height = 4
    c.fillStyle = bare
    c.fillRect(0, 0, 4, 4)
    picture = new T.CanvasTexture(canvas)
    picture.colorSpace = T.SRGBColorSpace
    picture.generateMipmaps = false
    picture.minFilter = T.LinearFilter
    glass = new T.MeshBasicMaterial({ userData: late, map: picture, toneMapped: false, fog: false })
  }
  off ??= new T.MeshPhongMaterial({ userData: late, color: 0x16282c, shininess: 90, specular: 0x9fb8b8 })
  const group = new T.Group()
  for (const [shape, paint] of [[shapes.body, gloss()], [shapes.pane, asleep ? off : glass], [shapes.sign, plate()], [shapes.bulb, lamp]]) {
    const m = new T.Mesh(shape, paint)
    m.castShadow = shape === shapes.body
    group.add(m)
  }
  built.push(group)
  return group
}
// The small screen takes its picture from here as soon as there is one. True if there is anything to redraw.
let shone = -1
export function syncMappers({ canvas, fresh }, time) {
  if (!built.length) return false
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
