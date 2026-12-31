import { Box3, Frustum, Matrix4, Vector3 } from 'three'
import { flatDepth, flatEntry, flatHeight, flatStep, openings, roomAt, rooms, windowSpans } from './flatPlan.js'
import { back as stairBack, ceiling, halfWidth, pitch, rise, stairBay, stairEntry, stairLights, stairLocal, stairPoint } from './stairPlan.js'

const floor = stairBay.sill + flatStep * rise
const c = Math.cos(stairBay.angle), s = Math.sin(stairBay.angle)
// Directions of x and depth on the plan, in world x and z.
const across = [c, s], back = [s, -c]
const stride = .12, margin = stride + .08

// Allow for every door and sash to be open. The plaster above and
// below a window stays put even when both curtains are drawn back.
function framed({ vertical, at, a, b, bottom = floor, top = floor + flatHeight }) {
  const jamb = edge => stairPoint(halfWidth + (vertical ? at : edge), -flatDepth - (vertical ? edge : at))
  return { vertical, at, a, b, bottom, top, start: jamb(a), end: jamb(b) }
}
const windows = Object.fromEntries(Object.entries(windowSpans).map(([name, { from, to, sill, head }]) => {
  const [, a, r, b] = rooms[name]
  const span = from[0] === to[0] ? { vertical: true, at: r, a: from[1], b: to[1] }
    : { vertical: false, at: from[1] < 0 ? a : b, a: from[0], b: to[0] }
  return [name, framed({ ...span, bottom: floor + sill, top: floor + head })]
}))

// Any line to the street has to leave this room first.
function exits(name) {
  const [l, a, r, b] = rooms[name]
  const gaps = openings.filter(o => o.vertical
    ? (o.at === l || o.at === r) && o.b > a && o.a < b
    : (o.at === a || o.at === b) && o.b > l && o.a < r).map(framed)
  if (windows[name]) gaps.push(windows[name])
  return gaps
}
const gaps = Object.fromEntries(['living', 'nyusha', 'balcony', 'cactus', 'kitchen', 'computer', 'bath', 'toilet', 'passage'].map(name => [name, exits(name)]))
// The hall opens into an irregular foyer. Ignore the internal partitions
// there and keep every view out of the flat, including the stairwell.
const entrance = framed(openings.find(o => o.vertical && o.at === flatEntry.x))
const panes = Object.values(windows)
gaps.hall = [...panes, entrance]
// Keep the whole width of the front door and the strip of windows
// above it. Below the first landing the plaster stops short, so
// also allow for both narrow rear corner joints.
const door = stairEntry.x - halfWidth, halfPane = Math.max(...stairLights.map(light => light.half))
const bottom = stairBay.sill, stairs = [-2 * halfWidth, .18 - flatDepth, 0, stairBack - flatDepth]
const stairExits = [
  framed({ vertical: false, at: stairs[1], a: door - stairEntry.width / 2, b: door + stairEntry.width / 2,
    bottom, top: bottom + pitch }),
  framed({ vertical: false, at: stairs[1], a: -halfWidth - halfPane, b: -halfWidth + halfPane,
    bottom: bottom + pitch, top: bottom + ceiling }),
  ...[stairs[0], stairs[2]].map(edge =>
    framed({ vertical: false, at: stairs[3], a: edge, b: edge, bottom, top: bottom + pitch / 2 })),
]
gaps.stairs = [entrance, ...stairExits]
// The apartment door connects two interiors. A view of the street
// through it must also line up with an opening on the far side.
const viaDoor = gap => ({ ...gap, via: entrance })
const landing = [...stairExits, ...panes.map(viaDoor)]
const hallway = [...panes, ...stairExits.map(viaDoor)]
// Only the outer walls must clear the near plane for this test. The
// study is set back a little from the kitchen on the courtyard side.
const shell = [flatEntry.x, rooms.computer[1], rooms.hall[2], rooms.balcony[3]]

// Keep the rooms and the whole stairwell, including the outside faces
// of the walls. The street immediately below a window is outside both.
function building(plans, low, high) {
  const bounds = new Box3()
  for (const [l, a, r, b] of plans) for (const u of [l, r]) for (const d of [a, b]) {
    const [x, z] = stairPoint(u + halfWidth, -flatDepth - d)
    bounds.expandByPoint(new Vector3(x, low, z))
    bounds.expandByPoint(new Vector3(x, high, z))
  }
  return bounds.expandByScalar(.65)
}
const apartment = building(Object.values(rooms), floor, floor + flatHeight)
const stairwell = building([stairs], bottom, bottom + ceiling)

// Four planes through the eye and the edges of the opening. The
// landing door is only on one floor. A view straight ahead on the
// flights above and below it meets plaster. Widen the opening for
// a stride in any direction, including a step up or down. A line
// nearly parallel to the wall needs the closer edge of that margin.
function through({ vertical, at, a, b, bottom, top }, x, d, y) {
  const distance = at - (vertical ? x : d), along = vertical ? d : x
  const normal = vertical ? across : back, tangent = vertical ? back : across
  function side(sign, end, level = false) {
    const offset = (end - (level ? y : along)) * sign + margin
    const slope = Math.sign(distance) * offset / (Math.abs(distance) - Math.sign(offset) * margin)
    if (level) return { x: slope * normal[0], z: slope * normal[1], y: -sign }
    return { x: slope * normal[0] - sign * tangent[0], z: slope * normal[1] - sign * tangent[1] }
  }
  return [side(-1, a), side(1, b), side(-1, bottom, true), side(1, top, true)]
}

// The study looks across the hall into solid partitions. No window
// beyond the hall lines up with its door. Keep the stairwell whenever
// a line past the left jamb can reach the far edge of the flat entrance.
// Widen both jambs for the plaster, and the eye for a whole stride.
const studyDoor = gaps.computer.find(gap => gap.at === rooms.computer[3])
const studyWindow = gaps.computer.filter(gap => gap !== studyDoor)
function exitsInReach(name, u, d) {
  if (Math.abs(u - flatEntry.x) <= flatEntry.width && Math.abs(d - flatEntry.w) <= flatEntry.width / 2) {
    if (name === 'stairs') return landing
    if (name === 'hall') return hallway
  }
  if (name !== 'computer') return gaps[name]
  const jamb = studyDoor.a - .08
  const width = jamb - (flatEntry.x + margin)
  const depth = flatEntry.w + flatEntry.width / 2 + .08 - studyDoor.at
  if ((u + stride - jamb) * depth < (studyDoor.at - d - stride) * width) return studyWindow
  return gaps.computer
}

export function flatSight() {
  let room, x, y, z, ways, openingsInReach
  function update(eye, camera) {
    const here = camera?.isPerspectiveCamera && stairLocal(eye.x, eye.z)
    if (here) {
      const u = here[0] - halfWidth, d = -here[1] - flatDepth
      const name = roomAt(u, d) ?? 'stairs'
      if (gaps[name]) {
        // A wall cut by the near plane cannot be trusted.
        const shaft = name === 'stairs', above = eye.y - (shaft ? bottom : floor)
        const [l, a, r, b] = shaft ? stairs : name === 'hall' ? shell : rooms[name]
        const lens = camera.projectionMatrix.elements
        const near = camera.near * Math.hypot(1, (1 + Math.abs(lens[8])) / lens[0], (1 + Math.abs(lens[9])) / lens[5])
        if (Math.min(u - l, r - u, d - a, b - d, above, (shaft ? ceiling : flatHeight) - above) > near + margin) {
          if (room === name && Math.hypot(eye.x - x, eye.y - y, eye.z - z) <= stride) return false
          room = name
          x = eye.x
          y = eye.y
          z = eye.z
          openingsInReach = exitsInReach(name, u, d)
          ways = openingsInReach.map(gap => {
            const edges = through(gap, u, d, y)
            if (gap.via) edges.push(...through(gap.via, u, d, y))
            return edges
          })
          return true
        }
      }
    }
    if (!room) return false
    room = null
    return true
  }

  function hidden(box) {
    if (!room || apartment.intersectsBox(box) || stairwell.intersectsBox(box)) return false
    const { min, max } = box
    const left = min.x - x, right = max.x - x, front = min.z - z, rear = max.z - z
    const outside = p => p.x * (p.x > 0 ? right : left) + p.z * (p.z > 0 ? rear : front) +
      (p.y ? p.y * ((p.y > 0 ? max.y : min.y) - y) : 0) < 0
    for (const way of ways) if (!way.some(outside)) return false
    return true
  }
  // A turn can uncover a window even if the eye stayed in place. Only a
  // view missing every exit can discard scenery spanning the entire town.
  const frustum = new Frustum(), view = new Matrix4()
  // The building is at an angle to the map. Test the two jambs at
  // their real depth, keeping eight centimetres clear of the plaster.
  function inView({ start, end, bottom, top }) {
    for (const { normal: { x, y, z }, constant } of frustum.planes) {
      const far = Math.max(x * start[0] + z * start[1], x * end[0] + z * end[1])
      const pad = .08 * (Math.abs(x) + Math.abs(y) + Math.abs(z))
      if (far + y * (y > 0 ? top : bottom) + constant < -pad) return false
    }
    return true
  }
  function closed(camera) {
    if (!room) return false
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth)
    for (const gap of openingsInReach) {
      if (inView(gap) && (!gap.via || inView(gap.via))) return false
    }
    return true
  }
  return { update, hidden, closed, get active() { return !!room } }
}
