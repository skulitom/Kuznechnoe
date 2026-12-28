import { tr } from './language.js'
import { dispatchPoint, trail } from './quarryPath.js'
import { topOf } from './summitPlan.js'

// Measured walking lines on the existing benches. At the west end a straight
// sighting from the recorder ends BELOW the case. Approach from the south.
const p = (x, z) => ({ x, z })
const cliff = topOf('cliff')
const front = p(dispatchPoint.x, dispatchPoint.z + 1.5)
export const benches = [
  p(948, -1523.15), p(880, -1490), p(818, -1457), p(802, -1381), p(755, -1320),
  p(679, -1306), p(640, -1300), front,
]
const redLine = p(cliff.x - 1.35, cliff.z)
const fromCliff = [redLine, ...benches]
const up = [...trail.slice(1)].reverse().concat(front)
export const road = [p(826.5, -1216.9), p(860.1, -1199.9), p(822.8, -1000.6), p(799.8, -951.7),
  p(689.1, -649.3), p(652.6, -466.9), p(581.2, -383.7), p(580.1, -118.6)]
// Both lines use the same lip between the fork and the case in both
// directions. Skipping one bend would make the other line appear closer.
const homeward = [...benches.slice(4).reverse(), ...road]
const uphill = homeward.slice().reverse()
const viaRecorder = [redLine, ...benches.slice(0, 5), ...road]
const dist = (s, a) => Math.hypot(s.x - a.x, s.z - a.z)

// One bearing at a time on the paper, only while the walker is near this
// line. The direction comes from the destination. No saved waypoint index.
export function following(s, points, width, reach = 2, turn = reach) {
  let nearest = width, next
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const x = b.x - a.x, z = b.z - a.z
    const t = Math.max(0, Math.min(1, ((s.x - a.x) * x + (s.z - a.z) * z) / (x * x + z * z)))
    const d = Math.hypot(s.x - a.x - t * x, s.z - a.z - t * z)
    if (d > nearest) continue
    nearest = d
    // A circular hand-off can put the turn behind the walker again a
    // step later. Cross a line on the approach, with room to cut the
    // inside corner. The last target still requires an actual arrival.
    if (t === 0 && d > 3) next = a
    else if (i + 1 === points.length) next = dist(s, b) < reach ? undefined : b
    else next = d < 1.5 * turn && (1 - t) * Math.hypot(x, z) < turn ? points[i + 1] : b
  }
  if (next) return { at: next, distance: nearest }
}

const yellow = post => ({
  at: post,
  title: tr('Жёлтый столбик ', 'Yellow post ') + String(trail.indexOf(post)).padStart(2, '0'),
})
function climb(s) {
  if (s.x > 610 || s.x < 538 || s.z < -1512 || s.z > -1310) return
  if (s.x >= front.x - .5 && s.z > front.z - 10) return
  const way = following(s, up, 20, .55)
  if (way && way.at !== front) return yellow(way.at)
  if (way) return { at: front, title: tr('Край карьера', 'Quarry rim') }
}

function turn(at) {
  const title = at === benches[0] ? tr('Самописец', 'Recorder')
    : at === road.at(-1) ? tr('Развилка у прудов', 'Pond fork')
    : road.includes(at) ? tr('Карьерная дорога', 'Haul road')
    : tr('Уступ карьера', 'Quarry bench')
  return { at, title }
}

function nearer(a, b) {
  return !a || b && b.distance < a.distance ? b : a
}

export function rimApproach(s) {
  if (s.z > -85 || s.z < -1580 || s.x < 530 || s.x > 1240 || dist(s, front) < 2) return
  const out = climb(s)
  if (out) return out
  const way = nearer(following(s, fromCliff, 40), following(s, uphill, 36))
  if (way && way.at !== front) return turn(way.at)
  if (way) return { at: front, title: tr('Зелёный ящик', 'Green case') }
}

// At the scales the meter is across the pit and a pond. Count the yellow
// posts backwards, then join the same road a visitor from the recorder takes.
export function pondApproach(s) {
  if (s.z > -118 || s.z < -1580 || s.x < 530 || s.x > 1240 || s.x < 581 && s.z > -122) return
  const out = climb(s)
  if (out) return out
  const way = nearer(following(s, homeward, 40), following(s, viaRecorder, 40))
  if (way) return turn(way.at)
}
