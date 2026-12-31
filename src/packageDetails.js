import * as T from 'three'
import { merge, part, solid } from './foodParts.js'

const { PI, sin, cos } = Math
const lids = new Map()
const steel = 0xc4c5bc, shadow = 0x69685f

// The same bean pressed into the reusable lid as on the shelf print.
function beanStamp(diameter, h, paint) {
  const point = (x, z) => new T.Vector3(diameter * x / 128, h * .942, diameter * z / 128)
  const oval = new T.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => {
    const a = i * PI / 12
    return point(16 * cos(a), 25 * sin(a))
  }), true)
  const seam = new T.CubicBezierCurve3(point(0, -25), point(-11, -3), point(11, 3), point(0, 25))
  const tint = paint.clone().multiplyScalar(.74)
  return merge([part(new T.TubeGeometry(oval, 28, .00082, 5, true), tint),
    part(new T.TubeGeometry(seam, 12, .00082, 5), tint)]).rotateY(-.47)
}

// The shoulder of a crown cap is pressed in 21 places. The narrower
// fluting on plastic caps and foil seals runs right up to the top edge.
export function cap(kind, diameter, height, base, color) {
  const key = [kind, diameter, height, base, color].join()
  if (lids.has(key)) return lids.get(key)
  const crown = kind === 'glass', jar = kind === 'jar', foil = kind === 'milk'
  const teeth = crown ? 21 : jar ? 8 : foil ? 36 : 32, n = teeth * 3
  const profile = [[0, .96], [.055, 1], [.16, .98], [.2, .94], [.23, 1], [.76, crown ? .92 : 1],
    [.91, .95], [1, .91], [1, .83], [.92, .8], [.94, .76], [.94, 0]]
  const g = new T.LatheGeometry(profile.map(([h, w]) => new T.Vector2(w * diameter / 2, h * height)), n)
  const p = g.attributes.position
  for (let i = 0; i <= n; i++) {
    const inset = i % 3 === 1 ? (crown ? .13 : jar ? .012 : .045) : 0
    for (let j = crown || foil ? 0 : 4; j <= 5; j++) {
      const k = i * profile.length + j, scale = 1 - inset * (crown && j === 5 ? .17 : 1)
      p.setXYZ(k, p.getX(k) * scale, p.getY(k), p.getZ(k) * scale)
    }
  }
  g.computeVertexNormals()
  const paint = new T.Color(color), shade = paint.clone().multiplyScalar(.53)
  const shell = part(g, (x, y) => y < height * .21 ? shade : paint)
  const result = (kind === 'snap' ? merge([shell, beanStamp(diameter, height, paint)]) : shell).translate(0, base, 0)
  lids.set(key, result)
  return result
}

// The neck is fused to the juice carton and remains under the cap.
// Two shallow turns of thread catch the light above the tamper ring.
let nozzle
export function spout(h) {
  if (nozzle) return nozzle
  const thread = []
  for (let j = 0; j <= 52; j++) {
    const a = j * PI / 13
    thread.push(new T.Vector3(.0121 * sin(a), .0048 + j * .000114, .0121 * cos(a)))
  }
  nozzle = merge([
    solid([[0, .018], [.0015, .018], [.0028, .014], [.003, .012], [.012, .012],
      [.013, .0114], [.013, .0102], [.001, .0102], [.001, 0]],
    (x, y, z) => Math.hypot(x, z) < .0106 && y < .01 ? 0x30231a : 0xeee8db),
    part(new T.TubeGeometry(new T.CatmullRomCurve3(thread), 52, .0007, 5), 0xdad3c3),
  ]).translate(0, h, .008)
  return nozzle
}

const ends = new Map()
export function tinTop(w, h) {
  if (ends.has(w)) return ends.get(w)
  const top = merge([
    solid([[h - .004, 0], [h - .004, w * .26], [h - .003, w * .28], [h - .004, w * .297],
      [h - .004, w * .34], [h - .003, w * .36], [h - .004, w * .38], [h - .004, w * .43],
      [h - .002, w * .45], [h, w * .452], [h, w * .473], [h - .002, w * .49]].reverse(), steel),
    part(new T.TorusGeometry(.009, .0025, 6, 20).scale(.82, 1.23, .22).rotateX(PI / 2).translate(0, h - .00235, -.007), steel),
    part(new T.CylinderGeometry(.0048, .005, .001, 14).translate(0, h - .0025, .006), shadow),
    part(new T.CylinderGeometry(.0032, .0036, .0015, 14).translate(0, h - .0018, .006), steel),
  ])
  ends.set(w, top)
  return top
}

// A sealed tub has a folded foil skirt and a little tab to peel it back.
export function seal(w, h) {
  const foil = cap('seal', w * 1.025, .0034, h - .0016, 0xb6b1a4)
  const tab = part(new T.CylinderGeometry(.008, .0075, .0005, 14).scale(.95, 1, .8).rotateX(-.09)
    .translate(0, h + .0002, .5 * w), 0xbdbdb5)
  return merge([foil, tab])
}

let cover
export function tubPrint(w, h) {
  if (!cover) {
    cover = new T.CircleGeometry(.449 * w, 40).rotateX(-PI / 2).translate(0, h + .002, 0)
    const uv = cover.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .01 + .98 * uv.getX(i), .04 + .92 * uv.getY(i))
  }
  return cover
}

let lining
export function tinLining(w, h) {
  return lining ??= solid([[h, w * .477], [h, w * .458], [.003, w * .459], [.003, 0]], 0x98978a)
}

// When the foil is off, a dipped spoon leaves shallow sweeping furrows.
export function spread(color) {
  const rings = new T.RingGeometry(.0001, .5, 48, 10), p = rings.attributes.position
  const tint = new T.Color(color), paint = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getY(i), r = Math.hypot(x, z)
    const ripple = sin(27 * r + 5 * x + sin(11 * z)) * r
    const dent = Math.exp(-36 * ((x - .14) ** 2 + (z + .16) ** 2))
    p.setZ(i, .0016 * ripple - .0046 * dent + .002 * (r / .5) ** 8)
    tint.setHex(color).multiplyScalar(1 - .26 * dent + .12 * ripple).toArray(paint, 3 * i)
  }
  rings.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
  rings.computeVertexNormals()
  return rings.rotateX(-PI / 2)
}
