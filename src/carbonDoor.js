import { marks } from './claimPlan.js'
import { flatStep } from './flatPlan.js'
import { story } from './gameMode.js'
import { flatRoom, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { spot } from './teaPlan.js'

// The white cupboard at the end of the hall and the maroon service door
// next to the entrance. Local +Z comes out of the paper towards the reader.
const porchPoint = (u, w, height = 0) => {
  const [x, z] = stairPoint(u, w)
  return { x, z, y: stairBay.sill + height }
}
const hall = { id: 'hall', at: spot([5.95, -.057], 1.18), yaw: -stairBay.angle - Math.PI / 2 }
const porch = { id: 'porch', at: porchPoint(-.55, .17, 1.24), yaw: -stairBay.angle }
export const carbonDoors = [hall, porch]

export const carbonFiled = s => story() && marks.includes(s.claimMark) &&
  (s.claimStage === 'pending' || s.claimStage === 'return' || s.claimStage === 'sent')

// The impression on the desk can already catch light. Only matching
// both drawings puts the corresponding strips on the two handles.
export const carbonReady = s => carbonFiled(s) && !!s.doorSketch

const inFront = ({ at, yaw }, s) => (s.x - at.x) * Math.sin(yaw) + (s.z - at.z) * Math.cos(yaw)
const upstairs = spot([0, 0]).y

// The local walker has a stair number. Friends send the height of their
// soles instead. A light in the study mustn't shine through the side wall.
export function onCarbonSide(door, s) {
  if (s.roof || !carbonDoors.includes(door) || !(inFront(door, s) > 0)) return false
  const inside = door === hall
  if (s.stairStep === undefined) {
    if (!(Math.abs(s.y - (inside ? upstairs : stairBay.sill)) < 1)) return false
  } else if (s.stairStep !== (inside ? flatStep : 0)) return false
  return inside ? flatRoom(s.x, s.z) === 'hall' : !!stairLocal(s.x, s.z)
}

export function carbonTarget(s, eye, offBy) {
  if (s.mode !== 'walk' || s.seat || s.seatMotion || s.target || s.binoculars ||
      s.pc || s.jump || s.climb || s.onShoulders || s.wave || s.hold || s.cast || s.ride || s.swimming) return
  const door = s.stairStep === flatStep ? hall : porch
  const { at } = door
  if (Math.abs(s.x - at.x) > 1.9 || Math.abs(s.z - at.z) > 1.9 ||
      !carbonReady(s) || !onCarbonSide(door, s)) return
  const distance = Math.hypot(s.x - at.x, eye() - at.y, s.z - at.z)
  if (distance > 1.9 || inFront(door, s) < .38 * distance) return
  const off = offBy(at)
  if (off < .02 + Math.atan2(.095, distance)) return { kind: 'carbonDoor', what: door, at, off }
}

// Leave the moving doors and the folding rack clear. Each colour has
// its own first choice even before a simultaneous arrival reaches a peer.
const hallStops = [4.64, 5.65, 3.63, 2.62].map(x => spot([x, .14]))
const porchStops = [-.30, -1.32].flatMap(u => [1.58, .56].map(w => porchPoint(u, w)))

export function carbonLanding(door, s, player, others = [], slot = 0) {
  if (!carbonReady(s) || !s.neural || !onCarbonSide(door, s) || player.onRoof) return
  const inside = door === porch
  const stops = inside ? hallStops : porchStops
  const stairStep = inside ? flatStep : 0
  const first = Number.isInteger(slot) && stops[slot] ? slot : 0
  const open = stops.map(({ x, y, z }) => {
    const near = p => Math.hypot(p.x - x, p.z - z) < 1 && (p.y == null || Math.abs(p.y - y) < 1.8)
    if ((s.grandma && near(s.grandma)) || others.some(p => near(p) || p.told && near(p.told))) return
    // A nearest-point search could put the walker on a different floor.
    const at = player.start(x, z, 0, false, false, stairStep)
    if (!at.error && at.x === x && at.z === z)
      return { x, z, stairStep, yaw: (inside ? hall : porch).yaw + Math.PI, pitch: .07 }
  })
  if (open[first]) return open[first]
  // If Grandma is in a normal landing spot, leave the other walkers
  // standing at this very handle their places. Distribute spare spots
  // in colour order so two rerouted walkers agree before the next pose.
  const waiting = new Set([first])
  for (const friend of others) {
    const p = friend.told ?? friend
    if (Number.isInteger(friend.slot) && stops[friend.slot] && !p.busy && onCarbonSide(door, p) &&
        Math.hypot(p.x - door.at.x, p.z - door.at.z) <= 1.9) waiting.add(friend.slot)
  }
  const ahead = open.filter((at, i) => !at && i < first && waiting.has(i)).length
  const spare = open.filter((at, i) => at && !waiting.has(i))
  // If all the other places are spoken for, wait at the handle. The
  // first clear spot may already belong to a simultaneous arrival.
  return spare[ahead]
}
