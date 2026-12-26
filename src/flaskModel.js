import * as T from 'three'
import { gloss, merge, solid } from './foodParts.js'
import { drinkIn, late } from './liquid.js'

// The same two-colour transfer on both sides, just below the thumb.
function enamel() {
  const paint = new T.MeshPhongMaterial({ color: 0x356555, specular: 0x313934, shininess: 48, userData: late })
  if (typeof document === 'undefined') return paint
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const g = canvas.getContext('2d'), ivory = '#f2e5bc', green = '#346455'
  g.fillStyle = green
  g.fillRect(0, 0, 512, 320)
  g.fillStyle = ivory
  for (const y of [9, 14, 302, 307]) g.fillRect(0, y, 512, y === 14 || y === 302 ? 1 : 3)
  for (const x of [128, 384]) {
    g.save()
    g.translate(x, 114)
    g.scale(1.17, 1.17)
    g.fillStyle = '#ef9952'
    g.beginPath()
    g.arc(11, 43, 17, Math.PI, 2 * Math.PI)
    g.fill()
    g.fillStyle = ivory
    for (const [at, h] of [[-35, 19], [-24, 29], [-11, 15], [32, 18], [40, 10]]) {
      for (let k = 0; k < 3; k++) {
        const w = h * (.16 + k * .05), y = 48 - h * (.54 - k * .27)
        g.beginPath()
        g.moveTo(at - w, y)
        g.lineTo(at, y - h * .46)
        g.lineTo(at + w, y)
        g.fill()
      }
    }
    for (const [u, y, w] of [[-50, 48, 100], [-29, 53, 55], [-4, 58, 22]]) g.fillRect(u, y, w, 2)
    g.font = 'bold 26px sans-serif'
    g.textAlign = 'center'
    g.fillText('СЕВЕР', 0, 84)
    g.restore()
    g.textAlign = 'center'
    g.font = 'bold 13px sans-serif'
    g.fillText('0,75 л', x, 290)
  }
  // Little chips where the enamel meets the two rolled steel collars.
  let seed = 726
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 1600; i++) {
    const y = i < 420 ? 24 * random() ** 3 : 320 * random()
    g.fillStyle = i % 3 ? '#15292645' : '#ece3cd80'
    g.fillRect(random() * 512, i % 2 ? 320 - y : y, 1 + 3 * random() ** 3, .3 + random())
  }
  paint.color.set(0xffffff)
  paint.map = new T.CanvasTexture(canvas)
  paint.map.colorSpace = T.SRGBColorSpace
  paint.map.anisotropy = 4
  return paint
}

// Profiles in mm. Darker lines at the folds of the pressed metal.
const shade = new T.Color()
function steel(x, y, z) {
  const a = Math.atan2(x, z)
  return shade.set(0xb9c4c8).multiplyScalar(.8 + .17 * Math.sin(4 * a) + .19 * Math.cos(7 * a) + .06 * Math.sin(13 * a))
}
const turn = (profile, color = steel) => solid(profile, color, 48).scale(.001, .001, .001)
const dark = 0x4c585a
let flask, sleeve, paint, lid
function body() {
  return merge([
    turn([[2, 0], [2, 32], [0, 35], [0, 38], [1, 39.5], [3, 40.5], [5, 40.5], [6, 40], [15, 40], [16, 40.5], [18, 40.5], [19, 39]]),
    turn([[6, 40.1], [7, 40.1]], dark),
    turn([[170, 39], [171, 40.5], [173, 40.5], [174, 40], [182, 40], [184, 39.5], [186, 38.5], [201, 30], [204, 27], [206, 25]]),
    turn([[174, 40.1], [175, 40.1]], dark),
    turn([[205, 25], [213, 25], [214, 21], [225, 21]], 0x283432),
    ...[207, 210, 214, 218].map(y => turn([[y, 21], [y + .6, 25.8], [y + 1.6, 25.8], [y + 2, 21]])),
    turn([[222, 20], [223, 21.5], [229, 21.5], [231, 20], [231, 17], [229, 16]]),
    turn([[229, 16], [216, 16], [214, 0]], 0x2c211b),
  ])
}

// One stainless cup, inverted over the neck when the flask is closed.
function cupShell() {
  lid ??= merge([
    turn([[1, 0], [1, 24], [0, 25], [0, 27], [2, 28.5], [4, 29], [8, 29], [9, 28.6], [39, 32.2], [42, 32.2], [44, 33], [45, 33.8], [47, 33.8], [48, 33], [48, 32], [47, 31.6]]),
    turn([[47, 31.6], [40, 31], [6, 27], [4, 25], [4, 0]], 0x828e92),
    turn([[8, 29.1], [10, 29.1]], dark),
    turn([[12, 29.2], [13, 29.9], [17, 30.4], [18, 29.8]], 0x31554c),
    turn([[41, 32.3], [42, 32.3]], dark),
  ])
  return new T.Mesh(lid, gloss())
}

export function thermos() {
  const group = new T.Group(), bodyMesh = new T.Mesh(flask ??= body(), gloss()), cap = cupShell()
  sleeve ??= turn([[18, 39.5], [171, 39.5]]).rotateY(Math.PI / 2 - .12)
  bodyMesh.position.y = -.11
  cap.rotation.x = Math.PI
  cap.position.y = .252
  bodyMesh.add(cap, new T.Mesh(sleeve, paint ??= enamel()))
  group.add(bodyMesh)
  return { group, hold: ['wrap'], lips: new T.Vector3(0, .121, 0), show(left, open) { cap.visible = !open } }
}

export function cup() {
  const group = new T.Group(), shell = cupShell()
  const tea = drinkIn('flask-tea', {
    outline: [[.004, .026], [.006, .028], [.04, .032], [.047, .0326]], wall: .00135, full: .04, color: 0x76390f,
  })
  shell.position.y = -.006
  shell.add(tea.group)
  group.add(shell)
  return { group, hold: ['wrap'], lips: new T.Vector3(0, .04, 0), show: left => tea.set(left / 3) }
}
