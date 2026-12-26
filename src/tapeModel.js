import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { merge, part } from './foodParts.js'
import { late } from './liquid.js'
import { fitIds } from './fitPlan.js'
import { plain } from './foodParts.js'
import { partShape } from './partModel.js'
import { cassettes, playing, swapping } from './tapePlan.js'
import { badge, blank, faces, marks, mesh as grille, paintTapes, sheet } from './tapePrint.js'

// The cassette player and its cassettes. The player stands on the origin with its front to +Z. All
// of those that are built, on the desk, in a hand or at a friend's side, show the one that there is.
const { PI, min, max, cos, sin } = Math
const smooth = T.MathUtils.smoothstep
export const deckSize = [0.3, 0.155, 0.07], barAt = [0, 0.187, -0.02], tapeSize = [0.1, 0.0638, 0.0088]
const black = 0x26272b, dark = 0x17181b, silver = 0xb4b7b8, chrome = 0xd6d9da
const front = 0.036, slot = { x: 0.064, y: 0.086, w: 0.112, h: 0.072 }, keys = 6
// The little door turns about its lower edge.
export const hinge = [slot.x, slot.y - slot.h / 2 - 0.004, front], wide = 0.55

// Where the parts go: between the two clips on top, clear of the hand on the handle.
export const places = {
  ferrit: [[-0.078, 0.1705, 0.012], [0, 0, PI / 2]], katushka: [[-0.088, 0.2085, 0.012], [0, 0, 0.6]], dinamik: [[-0.092, 0.2105, 0.0305], [0, 0, 2.2]],
}
export function partOn(id) {
  const one = new T.Mesh(partShape(id), plain()), [at, turn] = places[id]
  one.position.set(...at)
  one.rotation.set(...turn)
  return one
}
const eyeAt = [-0.0072, 0.118], brass = 0xc59b46

let paint, glassPaint
function printed() {
  if (paint) return paint
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = sheet
  paintTapes(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return paint = new T.MeshLambertMaterial({ userData: late, map, vertexColors: true })
}
const glass = () => glassPaint ??= new T.MeshLambertMaterial({ userData: late, color: 0x9fb0b6, transparent: true, opacity: 0.2, depthWrite: false })

// Plain parts lie on a white patch of the sheet, so that everything is one mesh.
const u0 = (blank[0] + blank[2] / 2) / sheet[0], v0 = 1 - (blank[1] + blank[3] / 2) / sheet[1]
const white = g => {
  const { uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0, v0)
  return g
}
const solid = (geo, color) => part(geo, color, white)
const box = (x, y, z, w, h, d, color) => solid(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
const soft = (x, y, z, w, h, d, r, color) => solid(new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z), color)
const disc = (x, y, z, r, d, color, sides = 20) => solid(new T.CylinderGeometry(r, r, d, sides).rotateX(PI / 2).translate(x, y, z), color)
const pipe = (points, r, color, bends = 24, sides = 7, closed = false) => solid(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed, 'catmullrom', 0.2), bends, r, sides, closed), color)
const print = (geo, [x, y, w, h], color = 0xffffff) => part(geo, color, g => {
  const { uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / sheet[0], 1 - (y + (1 - uv.getY(i)) * h) / sheet[1])
  return g
})
const sign = (x, y, z, w, h, at) => print(new T.PlaneGeometry(w, h).translate(x, y, z), at)

function cassette(i) {
  const [w, h, d] = tapeSize, { shell } = cassettes[i], thick = [w * 0.62, h * 0.2, d + 0.0026]
  const face = side => {
    const g = new T.PlaneGeometry(w - 0.0016, h - 0.0016).translate(0, 0, d / 2 + 0.0002)
    return print(side < 0 ? g.rotateY(PI) : g, faces(i))
  }
  return merge([soft(0, 0, 0, w, h, d, 0.0016, shell), box(0, -h / 2 + thick[1] / 2 + 0.0004, 0, ...thick, shell), face(1), face(-1),
    // The brown tape along the open edge.
    box(0, -h / 2 + 0.0002, 0, w * 0.5, 0.0012, d * 0.5, 0x4a3527)])
}
const cut = []
// One cassette about its middle, with its first side to +Z.
export const cassetteModel = i => new T.Mesh(cut[i] ??= cassette(i), printed())

function body() {
  const [w, h, d] = deckSize, list = [soft(0, 0.0835, 0, w, h, d, 0.009, black)]
  for (const s of [-1, 1]) for (const v of [-0.022, 0.022]) list.push(solid(new T.CylinderGeometry(0.008, 0.008, 0.008, 12).translate(0.12 * s, 0.004, v), dark))
  // A brushed front with a dark edge all round.
  list.push(box(0, 0.0835, front - 0.0005, 0.286, 0.141, 0.004, silver), box(0, 0.0265, front + 0.0018, 0.286, 0.0022, 0.0022, chrome))
  // The loudspeaker behind its mesh.
  const u = -0.081, v = 0.09, ring = r => Array.from({ length: 24 }, (_, i) => [u + r * cos(i * PI / 12), v + r * sin(i * PI / 12), front + 0.0045])
  list.push(disc(u, v, front + 0.0022, 0.0585, 0.004, dark, 32), print(new T.CircleGeometry(0.0555, 32).translate(u, v, front + 0.0046), grille), pipe(ring(0.0565), 0.0026, chrome, 48, 6, true))
  // Its name, a wheel for the volume, and the little hole of the microphone.
  list.push(sign(0.052, 0.0372, front + 0.0018, 0.1, 0.0118, badge), disc(0.128, 0.0165, front + 0.003, 0.0062, 0.009, dark), disc(0.128, 0.0165, front + 0.008, 0.0044, 0.002, chrome), disc(0.1, 0.0165, front + 0.0014, 0.0022, 0.002, dark, 8))
  // The well for the cassette, with a row of keys on top and their marks below.
  list.push(box(slot.x, slot.y, front - 0.0002, slot.w + 0.008, slot.h + 0.008, 0.004, dark), sign(slot.x, 0.1435, front + 0.0018, 0.118, 0.0115, marks))
  for (let i = 0; i < keys; i++) if (i !== 1) list.push(key(i))
  // Two spring clips on top, for something that is not there.
  for (const u of [-0.122, -0.034]) for (const s of [-1, 1]) list.push(box(u, 0.1622, 0.012, 0.007, 0.0014, 0.018, brass), solid(new T.BoxGeometry(0.007, 0.0115, 0.0012).rotateX(-0.16 * s).translate(u, 0.1672, 0.012 + 0.0082 * s), brass))
  // A round eye that has gone out.
  list.push(disc(eyeAt[0], eyeAt[1], front + 0.0022, 0.0092, 0.004, chrome), disc(eyeAt[0], eyeAt[1], front + 0.0036, 0.0076, 0.002, 0x10201a))
  // The handle stands up on its two pivots.
  const [, y, z] = barAt
  list.push(pipe([[-0.1465, 0.13, -0.004], [-0.1475, 0.17, z + 0.004], [-0.13, y, z], [-0.05, y, z], [0.05, y, z], [0.13, y, z], [0.1475, 0.17, z + 0.004], [0.1465, 0.13, -0.004]], 0.0056, dark, 40, 8))
  for (const s of [-1, 1]) list.push(solid(new T.CylinderGeometry(0.009, 0.009, 0.006, 16).rotateZ(PI / 2).translate(0.1515 * s, 0.13, -0.004), chrome))
  return merge(list)
}
const key = i => soft(slot.x - 0.049 + 0.0196 * i, 0.1625, 0.016, 0.0176, 0.012, 0.024, 0.0015, i ? chrome : 0xb23a30)
function frame() {
  const { w, h } = slot, a = w / 2 + 0.003, b = h / 2 + 0.003, y = h / 2 + 0.004
  return merge([[0, y + b, 2 * a + 0.007, 0.007], [0, y - b, 2 * a + 0.007, 0.007], [a, y, 0.007, 2 * b], [-a, y, 0.007, 2 * b]].map(([u, v, l, s]) => box(u, v, 0.0072, l, s, 0.006, black)))
}
// The hub of a reel: six teeth inside a white ring.
const hub = () => merge([disc(0, 0, 0, 0.0056, 0.001, 0xf2efe6), disc(0, 0, 0.0005, 0.0038, 0.001, dark), ...[0, 1, 2].map(i => solid(new T.BoxGeometry(0.0074, 0.0013, 0.0012).rotateZ(i * PI / 3).translate(0, 0, 0.0008), 0xf2efe6))])

// How far the door is open, what is behind it and whether the key is down, at this moment.
export function innards(deck) {
  const t = deck.swap > 0 ? swapping - deck.swap : Infinity
  return { open: t === Infinity ? 0 : smooth(t, 0.38, 0.62) * (1 - smooth(t, 1.9, 2.1)), inside: t < 0.8 ? deck.old ?? deck.tape : t < 1.6 ? null : deck.tape, down: deck.on && t > 2.58, runs: playing(deck),
    fit: deck.fit ?? null, eye: deck.air ? 0.12 + 0.88 * Math.sqrt(max(...Object.values(deck.air))) : 0 }
}

let shapes
const built = new Set()
export function deckModel(shadows = false) {
  shapes ??= { body: body(), key: key(1), door: frame(), hub: hub(), pane: new T.PlaneGeometry(slot.w + 0.004, slot.h + 0.004).translate(0, slot.h / 2 + 0.004, 0.0082), lamp: new T.SphereGeometry(0.0026, 8, 6), eye: new T.CircleGeometry(0.0068, 20) }
  const group = new T.Group(), mesh = (geo, material = printed()) => new T.Mesh(geo, material)
  const door = new T.Group(), press = mesh(shapes.key), lamp = mesh(shapes.lamp, new T.MeshBasicMaterial({ userData: late, color: 0x5a1712 }))
  const reels = [-1, 1].map(s => {
    const reel = mesh(shapes.hub)
    reel.position.set(0.0212 * s * 0.98, slot.h / 2 + 0.0034, 0.0061)
    return reel
  })
  door.position.set(...hinge)
  door.add(mesh(shapes.door), mesh(shapes.pane, glass()), ...reels)
  lamp.position.set(0.082, 0.0165, front + 0.002)
  const eye = mesh(shapes.eye, new T.MeshBasicMaterial({ userData: late, color: 0 }))
  eye.position.set(...eyeAt, front + 0.0049)
  group.add(mesh(shapes.body), press, door, lamp, eye)
  const inside = [], fitted = {}
  function show({ open, inside: tape, down, fit, eye: glow }, turn) {
    // In the hands a part may still be on its way.
    const part = fitIds[deck.waits ? null : fit]
    if (part && !fitted[part]) {
      group.add(fitted[part] = partOn(part))
      fitted[part].castShadow = fitted[part].receiveShadow = shadows
    }
    for (const id in fitted) fitted[id].visible = id === part
    // The more there is in the air, the wider it opens.
    eye.visible = glow > 0
    eye.scale.setScalar(0.45 + 0.55 * glow)
    eye.material.color.setRGB(0.08 + 0.25 * glow, 0.3 + 0.7 * glow, 0.16 + 0.34 * glow)
    door.rotation.x = wide * open
    press.position.y = down ? -0.0042 : 0
    lamp.material.color.setHex(down ? 0xff4a2c : 0x5a1712)
    if (tape !== null && !inside[tape]) {
      const one = inside[tape] = cassetteModel(tape)
      one.position.set(0, slot.h / 2 + 0.004, 0.0012)
      door.add(one)
    }
    inside.forEach((one, i) => { one.visible = i === tape })
    reels.forEach((reel, i) => {
      reel.visible = tape !== null
      reel.rotation.z = -turn * (i ? 1.9 : 2.7)
    })
  }
  const deck = { group, show, waits: false }
  built.add(deck)
  show(latest, turned)
  return deck
}
// All of them follow the one of this walk.
let latest = { open: 0, inside: 0, down: false, runs: false, fit: null, eye: 0 }, turned = 0, shownAt = 0
export function syncDecks(deck, time) {
  if (!built.size) return
  latest = innards(deck)
  if (latest.runs) turned += min(0.1, max(0, time - shownAt))
  shownAt = time
  for (const one of built) one.show(latest, turned)
}

// As things in a hand. The player hangs from its handle, across the palm.
export function deckInHand() {
  const { group } = deckModel()
  return { group, hold: ['bar'], lips: new T.Vector3(), show() {},
    cord() {
      const hung = new T.Group()
      group.position.set(-barAt[1], 0, -barAt[2])
      group.rotation.z = -PI / 2
      hung.add(group)
      return hung
    } }
}
export function tapeInHand(i) {
  const group = new T.Group(), tape = cassetteModel(i)
  // The hand has it by its right edge.
  tape.position.set(0.034 - tapeSize[0] / 2, -0.012, 0)
  group.add(tape)
  return { group, hold: ['edge'], lips: new T.Vector3(), show() {} }
}
