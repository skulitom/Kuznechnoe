import * as T from 'three'
import { washingLines } from './stationGardens.js'
import { gust } from './soundStage.js'
import { raining } from './conditions.js'
import { pieces } from './pickerModel.js'
import { shopPoint, shopAngle, curb } from './shopPlan.js'
import { grocerPoint, grocerAngle } from './grocerPlan.js'

const { sin, cos, PI, hypot } = Math

// The two lines in stationPlots.js sag twelve centimetres in the middle.
// Each towel can move below its pegs. Folds catch the light on both faces.
export function washing(scene, H, still) {
  const air = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const rows = washingLines.map(([[x, z], [a, b]], row) => {
    const angle = Math.atan2(b - z, a - x), span = hypot(a - x, b - z)
    const y = H(x, z), rise = H(a, b) - y
    const cord = u => 2.08 + rise * u / span - .12 * (1 - Math.abs(2 * u / span - 1))
    const cloth = new T.BufferGeometry(), points = [], colours = [], indices = [], pegs = pieces()
    const laundry = row ? [[.14, .89, 0xe2c36b], [.345, .63, 0x6195a6], [.65, 1.14, 0xf4ebd7], [.89, .69, 0xd17565]]
      : [[.24, 1.2, 0xeee9db], [.54, .74, 0xb55048], [.74, .98, 0x6b9db4], [.91, .55, 0xf5ce82]]
    for (const [j, [centre, length, tint]] of laundry.entries()) {
      const width = length > 1 ? 1.74 : length * .8
      for (const side of [-1, 1]) {
        const u = centre * span + side * (width / 2 - .045)
        pegs.slab(0xb78758, u, cord(u) + .013, 0, .03, .088, .044, .08 * side)
      }
      for (let i = 0; i <= 16; i++) for (let k = 0; k <= 12; k++) {
        const u = centre * span + width * (i / 16 - .5), d = k / 12, n = points.length
        points.push({ u, v: cord(u), d, drop: d * length, phase: i * 1.13 + j * 2 + row })
        colours.push(...new T.Color(k === 10 || k === 1 ? (length > 1 ? 0x939baf : 0xf4eddd) : tint).toArray())
        if (i && k) indices.push(n - 14, n - 13, n, n - 14, n, n - 1)
      }
    }
    const p = new T.BufferAttribute(new Float32Array(points.length * 3), 3).setUsage(T.DynamicDrawUsage)
    cloth.setAttribute('position', p)
    cloth.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    cloth.setIndex(indices)
    cloth.computeVertexNormals()
    cloth.boundingSphere = new T.Sphere(new T.Vector3(span / 2, 1.5, 0), span / 2 + 1)
    const bundle = new T.Mesh(cloth, air)
    bundle.add(new T.Mesh(pegs.finish(), air))
    bundle.position.set(x, y, z)
    bundle.rotation.y = -angle
    bundle.visible = false
    scene.add(bundle)
    return (s, time, wind) => {
      bundle.visible = hypot(s.x - x, s.z - z) < 85 && s.season !== 3 && s.weather !== 'snow' && !raining(s.weather) && s.timeOfDay !== 'night'
      if (!bundle.visible) return false
      for (let i = 0; i < points.length; i++) {
        const { u, v, d, drop, phase } = points[i]
        const wave = time * 1.9 - u * 1.8 - 2 * d
        const bend = wind * (.16 + .16 * sin(wave) + .07 * sin(2.4 * wave + d))
        const fold = sin(phase + .8 * d * sin(wave))
        p.setXYZ(i, u + .06 * drop * sin(wave), v - drop * cos(bend), drop * sin(bend) + .035 * fold * d)
      }
      p.needsUpdate = true
      cloth.computeVertexNormals()
      return !still
    }
  })
  return (s, time) => {
    const t = still ? 0 : time, wind = gust(t) * (s.weather === 'mist' ? .42 : s.weather === 'overcast' ? 1.4 : 1)
    let moved = false
    for (const line of rows) if (line(s, t, wind)) moved = true
    return moved
  }
}

export function bicycle(paint) {
  const { rod, slab, ring, oval, wire, finish } = pieces()
  const tyre = 0x282626, silver = 0xb5b6ad, leather = 0x4d3025
  for (const x of [-.52, .52]) {
    ring(tyre, x, .345, 0, .323, .022)
    ring(silver, x, .345, 0, .298, .009)
    rod(silver, [x, .345, -.065], [x, .345, .065], .022)
    for (let i = 0; i < 14; i++) {
      const a = i * PI / 7
      rod(silver, [x, .345, i % 2 ? .032 : -.032], [x + .3 * sin(a), .345 + .3 * cos(a), 0], .0023, .0023, 3)
    }
    const arch = Array.from({ length: 8 }, (_, i) => [x - .373 * cos(i * .37), .345 + .373 * sin(i * .37), 0])
    wire(paint, .019, ...arch)
  }
  const crank = [-.08, .283, 0], post = [-.21, .76, 0], front = [.38, .8, 0]
  for (const side of [-1, 1]) {
    const axle = [-.52, .345, .047 * side]
    rod(paint, axle, post, .012)
    rod(paint, axle, crank, .014)
    rod(paint, [.52, .345, .05 * side], [.416, .69, 0], .014)
    rod(silver, crank, [-.08, .283 + .16 * side, .083 * side], .011)
    slab(tyre, -.08, .283 + .16 * side, .108 * side, .091, .023, .082)
    rod(tyre, [.243, 1.04, .284 * side], [.326, 1.038, .179 * side], .02)
    rod(silver, axle, [-.59, .755, .06 * side], .007)
  }
  rod(paint, post, front, .018)
  rod(paint, crank, [.42, .68, 0], .022)
  rod(paint, crank, post, .021)
  rod(paint, front, [.42, .68, 0], .023)
  rod(silver, post, [-.248, .89, 0], .014)
  oval(leather, -.217, .89, 0, .136, .038, .084)
  rod(silver, front, [.339, 1, 0], .014)
  wire(silver, .013, [.27, 1.04, -.25], [.34, 1, 0], [.27, 1.04, .25])
  oval(0xffecbf, .472, .83, 0, .055, .041, .046)
  slab(silver, -.544, .755, 0, .43, .021, .139)
  slab(0xc5372c, -.767, .743, 0, .027, .055, .065)
  ring(silver, -.08, .283, .058, .09, .009)
  for (const h of [-1, 1]) rod(tyre, [-.52, .345 + h * .037, .058], [-.08, .283 + h * .09, .058], .006)
  return finish()
}

export const racks = [
  [...shopPoint(3.66, curb - .36), shopAngle, 0x436879],
  [...shopPoint(15.65, curb - .36), shopAngle, 0x953c35],
  [...grocerPoint(7.4, -.4), grocerAngle, 0x53735a],
]

// A bicycle comes or goes between visits, never under the walker's eyes.
export function parked(scene, H) {
  const metal = new T.MeshLambertMaterial({ vertexColors: true })
  const bikes = racks.map(([x, z, a, tint], i) => {
    const bike = new T.Mesh(bicycle(tint), metal)
    const foot = u => H(x + u * cos(a), z + u * sin(a))
    const l = foot(-.52), r = foot(.52)
    bike.rotation.set(i === 2 ? -.11 : .11, -a, Math.atan2(r - l, 1.04), 'YZX')
    bike.position.set(x, (l + r) / 2 + .044, z)
    bike.visible = false
    scene.add(bike)
    let present
    return (s, time) => {
      const d = hypot(s.x - x, s.z - z)
      if (d > 90) present = undefined
      else if (present == null) present = s.timeOfDay !== 'night' && s.season !== 3 && s.weather !== 'snow' &&
        !raining(s.weather) && (Math.floor(time / 73) + 2 * i) % 3 !== 2
      bike.visible = !!present
    }
  })
  return (s, time) => { for (const visit of bikes) visit(s, time) }
}

export function neighbourhood(scene, H, still) {
  const laundry = washing(scene, H, still), cycles = parked(scene, H)
  return (s, time) => {
    cycles(s, time)
    return laundry(s, time)
  }
}
