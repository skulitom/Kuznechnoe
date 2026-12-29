import { story } from './gameMode.js'

// Surveyed against throughRoute on the graded terrain. Each step faces
// away from the moving train. Change sides at the wider gap on the bend.
export const pressBoard = { x: 729.51859, y: 10.12, z: 1030.60957, yaw: 2.184527, s: 4320 }
export const pressExit = { x: 1036.78947, y: 10.674, z: 1462.66925, yaw: -.790293, s: 4850 }
export const pressMachine = { x: 1039.63582, y: 10.7096, z: 1465.52516, yaw: -2.351697, s: 4854 }

export function pressPoint(site, dx, dy, dz) {
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw)
  return { x: site.x + c * dx + s * dz, y: site.y + dy, z: site.z - s * dx + c * dz }
}

const c = Math.cos(pressMachine.yaw), s = Math.sin(pressMachine.yaw)
export function facesPress(p) {
  const dx = p.x - pressMachine.x, dz = p.z - pressMachine.z
  return Math.abs(dx) < 3.6 && Math.abs(dz) < 3.6 && dx * s + dz * c > .47
}

export function pressBlocks(x, z) {
  const dx = x - pressMachine.x, dz = z - pressMachine.z
  return Math.abs(dx) < .8 && Math.abs(dz) < .8 && story() &&
    Math.abs(c * dx - s * dz) <= .54 && Math.abs(s * dx + c * dz) <= .54
}

function face(p, target) {
  const dx = p.x - target.x, dz = p.z - target.z
  return { ...p, yaw: Math.atan2(dx, dz), pitch: Math.atan2(p.y + 1.77 - target.y, Math.hypot(dx, dz)) }
}

// Leave the first six places close to the controls. The extra rows and
// ends of the line give each stop at least four places over 2 m apart,
// so three people standing between pairs cannot block every exit.
const lever = pressPoint(pressMachine, .4, 1.24, .294)
const ring = pressPoint(pressBoard, .45, 1.35, -.21)
const bend = [1.35, 2.43, 5.04, 7.14, 9.24].flatMap(z => [.53, -.53].map(x =>
  face(pressPoint(pressMachine, x, -.009 * z, z), lever)))
// The slope of the adjacent siding raises the boots ~15 cm at this row.
const station = [0, 1.06, -1.06, 2.12, -2.12, 3.18, -3.18, 4.24, -4.24, 5.3].map(x =>
  face(pressPoint(pressBoard, x, .155, 1.04), ring))

export function pressLandings(direction) {
  return direction === 1 ? bend : station
}

// A step belongs to the person whose feet are on it. Keep each passenger's
// preferred place free until everyone has come down from the wagon.
export function sidingLanding(direction, player, others, slot = 0) {
  const landings = pressLandings(direction)
  const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1
  const free = p => {
    if (!p) return false
    if (others.some(q => near(p, q) || q.told && near(p, q.told))) return false
    const at = player.start(p.x, p.z, 0)
    return !at.error && at.x === p.x && at.z === p.z && Math.abs(player.surface(p.x, p.z) - p.y) < .65
  }
  if (free(landings[slot])) return landings[slot]
  // A shortcut can bring a walker on foot while a wagon is unloading.
  // Keep their usual place free too. Two displaced passengers must agree
  // on different exits before either sees the other step down.
  const waiting = new Set([slot])
  for (const peer of others) {
    const pose = peer.told ?? peer
    if (pose.seatYaw != null || !landings.some(at => near(at, pose))) waiting.add(peer.slot)
  }
  const earlier = landings.filter((at, i) => i < slot && waiting.has(i) && !free(at)).length
  return landings.filter((at, i) => !waiting.has(i) && free(at))[earlier]
}
