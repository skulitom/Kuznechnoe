import { Vector3 } from 'three'
import { pressBoard, pressExit } from './pressSidingPlan.js'

// The centre of the first wagon trails the buffers by a locomotive and
// half a car. The shunter runs round the empties at the other end.
const couplings = 17.4 + 13.92 / 2
export function stopMark(direction, far = false) {
  return (far === (direction > 0) ? pressExit : pressBoard).s + direction * couplings
}

const back = new Vector3(), front = new Vector3()
// Sit on the steel rim on the platform side, facing diagonally over the
// load. Use the same pivot chord as placeTrain, even halfway round a bend.
export function wagonPlace(route, head, direction, slot) {
  const mid = head - direction * couplings
  route.sample(mid - direction * 4.37, back)
  route.sample(mid + direction * 4.37, front)
  const along = .5 + [1.05, -1.05, 3.15, -3.15][slot] / 8.74
  const dx = front.x - back.x, dz = front.z - back.z
  const side = 1.445 / Math.hypot(dx, dz)
  const yaw = Math.atan2(dz, -dx)
  return {
    x: back.x + along * dx + side * dz,
    z: back.z + along * dz - side * dx,
    y: back.y + along * (front.y - back.y) + (direction > 0 ? 3.94 : 3.86),
    yaw, lookYaw: yaw + .98, pitch: .21,
  }
}

export function callShunter(direction, day) {
  return { direction, day, phase: 'approach', dwell: 0 }
}

// Stop the consist on its mark, with room to climb down before the
// diesel pulls away. Only passengers can hold it at the far end.
export function stationLimit(order, head, dt, seated) {
  if (order.phase === 'boarding' || order.phase === 'arrived') {
    order.dwell -= dt
    if (order.dwell > 0 || (order.phase === 'arrived' && seated)) return 0
    order.phase = order.phase === 'boarding' ? 'rolling' : 'leaving'
  }
  if (order.phase === 'leaving') return Infinity
  return Math.max(0, order.direction * (stopMark(order.direction, order.phase === 'rolling') - head))
}

export function halt(order) {
  const first = order.phase === 'approach'
  order.phase = first ? 'boarding' : 'arrived'
  order.dwell = first ? 10 : 2
}
