import { Box3, Frustum, Matrix4, Vector3 } from 'three'
import { flatDepth, flatEntry, flatHeight, flatStep, openings, roomAt, rooms, windowSpans } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'

const floor = stairBay.sill + flatStep * rise
const c = Math.cos(stairBay.angle), s = Math.sin(stairBay.angle)
// Directions of x and depth on the plan, in world x and z.
const across = [c, s], back = [s, -c]
const stride = .12, margin = stride + .08

// Treat every door and window as open from floor to ceiling.
function framed({ vertical, at, a, b }) {
  const box = new Box3()
  for (const edge of [a, b]) {
    const [x, z] = stairPoint(halfWidth + (vertical ? at : edge), -flatDepth - (vertical ? edge : at))
    box.expandByPoint(new Vector3(x, floor, z))
    box.expandByPoint(new Vector3(x, floor + flatHeight, z))
  }
  return { vertical, at, a, b, box: box.expandByScalar(.08) }
}
const windows = Object.fromEntries(Object.entries(windowSpans).map(([name, { from, to }]) => {
  const [, a, r, b] = rooms[name]
  return [name, framed(from[0] === to[0] ? { vertical: true, at: r, a: from[1], b: to[1] }
    : { vertical: false, at: from[1] < 0 ? a : b, a: from[0], b: to[0] })]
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
gaps.hall = [...Object.values(windows), framed(openings.find(o => o.vertical && o.at === flatEntry.x))]
// Only the outer walls must clear the near plane for this test. The
// study is set back a little from the kitchen on the courtyard side.
const shell = [flatEntry.x, rooms.computer[1], rooms.hall[2], rooms.balcony[3]]

// Two planes through the eye and the jambs. Widen the gap in both
// directions to include all eye positions within one stride. A line
// nearly parallel to the wall needs the closer edge of that margin.
function through({ vertical, at, a, b }, x, d) {
  const distance = at - (vertical ? x : d), along = vertical ? d : x
  const normal = vertical ? across : back, tangent = vertical ? back : across
  function side(sign, end) {
    const offset = (end - along) * sign + margin
    const slope = Math.sign(distance) * offset / (Math.abs(distance) - Math.sign(offset) * margin)
    return { x: slope * normal[0] - sign * tangent[0], z: slope * normal[1] - sign * tangent[1] }
  }
  return [side(-1, a), side(1, b)]
}

// The study looks across the hall into solid partitions. No window
// beyond the hall lines up with its door. Keep the stairwell whenever
// a line past the left jamb can reach the far edge of the flat entrance.
// Widen both jambs for the plaster, and the eye for a whole stride.
const studyDoor = gaps.computer.find(gap => gap.at === rooms.computer[3])
const studyWindow = gaps.computer.filter(gap => gap !== studyDoor)
function exitsInReach(name, u, d) {
  if (name !== 'computer') return gaps[name]
  const jamb = studyDoor.a - .08
  const width = jamb - (flatEntry.x + margin)
  const depth = flatEntry.w + flatEntry.width / 2 + .08 - studyDoor.at
  if ((u + stride - jamb) * depth < (studyDoor.at - d - stride) * width) return studyWindow
  return gaps.computer
}

export function flatSight() {
  let room, x, z, ways, openingsInReach
  function update(eye, camera) {
    const here = camera?.isPerspectiveCamera && stairLocal(eye.x, eye.z)
    if (here) {
      const u = here[0] - halfWidth, d = -here[1] - flatDepth, y = eye.y - floor
      const name = roomAt(u, d)
      if (gaps[name]) {
        // A wall cut by the near plane cannot be trusted.
        const [l, a, r, b] = name === 'hall' ? shell : rooms[name], lens = camera.projectionMatrix.elements
        const near = camera.near * Math.hypot(1, (1 + Math.abs(lens[8])) / lens[0], (1 + Math.abs(lens[9])) / lens[5])
        if (Math.min(u - l, r - u, d - a, b - d, y, flatHeight - y) > near + margin) {
          if (room === name && Math.hypot(eye.x - x, eye.z - z) <= stride) return false
          room = name
          x = eye.x
          z = eye.z
          openingsInReach = exitsInReach(name, u, d)
          ways = openingsInReach.map(gap => through(gap, u, d))
          return true
        }
      }
    }
    if (!room) return false
    room = null
    return true
  }

  function hidden({ min, max }) {
    if (!room) return false
    const left = min.x - x, right = max.x - x, front = min.z - z, rear = max.z - z
    // Always keep the whole flat and anything that reaches into it.
    if (left < 16 && right > -16 && front < 16 && rear > -16) return false
    const outside = p => p.x * (p.x > 0 ? right : left) + p.z * (p.z > 0 ? rear : front) < 0
    for (const [a, b] of ways) if (!outside(a) && !outside(b)) return false
    return true
  }
  // A turn can uncover a window even if the eye stayed in place. Only a
  // view missing every exit can discard scenery spanning the entire town.
  const frustum = new Frustum(), view = new Matrix4()
  function closed(camera) {
    if (!room) return false
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth)
    for (const gap of openingsInReach) if (frustum.intersectsBox(gap.box)) return false
    return true
  }
  return { update, hidden, closed, get active() { return !!room } }
}
