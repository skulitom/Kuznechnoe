import * as T from 'three'
import { washingLines } from './stationGardens.js'
import { gust } from './soundStage.js'
import { raining } from './conditions.js'
import { pieces } from './pickerModel.js'
import { cycleStands, cycleTints, racks, roadsterId } from './cyclePlan.js'
import { bicycle, cycleModel } from './cycleModel.js'
import { trailWalker, walkerClothes } from './trailWalker.js'

export { racks, bicycle }

const { sin, cos, hypot } = Math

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

// A bicycle comes or goes between visits, never under the walker's eyes.
export function parked(scene, H) {
  const metal = new T.MeshLambertMaterial({ vertexColors: true })
  function stand([x, z, a, tint], i) {
    const bike = new T.Mesh(bicycle(tint), metal)
    const foot = u => H(x + u * cos(a), z + u * sin(a))
    const l = foot(-.52), r = foot(.52)
    bike.rotation.set(i === 2 ? -.11 : .11, -a, Math.atan2(r - l, 1.04), 'YZX')
    bike.position.set(x, (l + r) / 2 + .044, z)
    bike.visible = false
    scene.add(bike)
    return bike
  }
  const bikes = cycleTints.map((tint, i) => {
    const rack = cycleStands[i], bike = rack && stand(rack, i)
    let present, moving
    return (s, time, play) => {
      const d = rack ? hypot(s.x - rack[0], s.z - rack[1]) : Infinity
      if (d > 90) present = undefined
      else if (present == null) present = i > roadsterId || s.timeOfDay !== 'night' && s.season !== 3 && s.weather !== 'snow' &&
        !raining(s.weather) && (i !== 0 || Math.floor(time / 73) % 3 !== 2)
      const left = play?.left(i), busy = play?.occupied(i)
      const mine = s.mode === 'walk' && s.seat?.cycle?.id === i && s.seat.cycle
      const here = mine || (!busy && left && hypot(s.x - left.x, s.z - left.z) < 90 && left)
      if (bike) bike.visible = !!present && !left && !busy
      if (here) (moving ??= cycleModel(scene, tint)).pose(here)
      if (moving) moving.visible = !!here
      if (play) play.visible[i] = !!bike?.visible || !!here && !mine
    }
  })
  return (s, time, play) => { for (const visit of bikes) visit(s, time, play) }
}

export function neighbourhood(scene, H, still, ready = root => scene.add(root)) {
  const laundry = washing(scene, H, still), cycles = parked(scene, H)
  let rider, last = 0
  return (s, time, play, slot) => {
    cycles(s, time, play)
    const seat = s.mode === 'walk' && !s.target && s.seat
    const p = seat?.cycle || seat?.play && seat
    if (p && !rider) ready((rider = trailWalker(still, true)).root)
    if (p) rider.update({ x: p.x, y: p.y, z: p.z, yaw: s.yaw, pitch: s.pitch, depth: 0,
      crouch: 0, cycle: seat.cycle, play: seat.play, seatYaw: p.yaw, slot, ...walkerClothes(s, slot) }, Math.min(.1, Math.max(0, time - last)), slot, null, true)
    else rider?.update(null)
    last = time
    return laundry(s, time)
  }
}
