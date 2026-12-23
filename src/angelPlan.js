// Snow angels: how a body lies in the snow, and the hollow it leaves. The
// middle of an angel is between the shoulders. `yaw` is the way the feet point,
// which is also the way its maker was facing before falling over backwards.
const { sin, cos, hypot, abs, min, max, PI } = Math

// Metres ahead of the eyes of somebody lying down.
export const neck = .22, soles = 1.66
export const most = 24, steps = 20, strokes = 9
// How far the arms and the legs swing out from the body, in radians.
export const armRest = .14, armSwing = 2.02, legRest = .05, legSwing = .5
export const armAngle = f => armRest + armSwing * f, legAngle = f => legRest + legSwing * f

// Side and forward of the shoulders, in metres, for a spot in the world.
export const across = ({ x, z, yaw }, u, v) => ({ x: x + u * cos(yaw) - v * sin(yaw), z: z - u * sin(yaw) - v * cos(yaw) })
export const eyesOf = angel => across(angel, 0, -neck)

// Everything the arms and legs can reach has to be open, level snow.
export const outline = []
for (let v = -.6; v <= 1.65; v += .25) for (let u = -.9; u <= .91; u += .3)
  if (abs(u) < (v < .5 ? 1 : .7)) outline.push([u, v])
export function lies(angel, snow) {
  let low = Infinity, high = -Infinity
  for (const [u, v] of outline) {
    const { x, z } = across(angel, u, v), y = snow(x, z)
    if (y == null) return
    low = min(low, y)
    high = max(high, y)
    if (high - low > .2) return
  }
  return (low + high) / 2
}

const round = (v, n) => Math.round(v * n) / n
// `arm` and `leg` are the widest swing so far, in twentieths. More strokes
// clear more of the snow away.
export const writeAngel = ({ x, z, yaw, arm, leg, rub }) => [round(x, 100), round(z, 100), round(Math.atan2(sin(yaw), cos(yaw)), 1000), arm, leg, rub].join(' ')
export function readAngel(text) {
  if (typeof text !== 'string' || !/^-?\d{1,4}(\.\d{1,2})? -?\d{1,4}(\.\d{1,2})? -?\d(\.\d{1,3})?( \d{1,2}){3}$/.test(text)) return
  const [x, z, yaw, arm, leg, rub] = text.split(' ').map(Number)
  if (abs(yaw) > PI + .001 || arm > steps || leg > steps || rub > strokes) return
  return { x, z, yaw, arm, leg, rub }
}

// The angels in one world, the oldest first. The same body in the same place is
// the same angel, which only ever grows.
export function angelField() {
  const list = []
  let revision = 0
  return {
    list,
    get revision() { return revision },
    near: (x, z, r) => list.find(a => {
      const v = max(-.4, min(1.4, -(x - a.x) * sin(a.yaw) - (z - a.z) * cos(a.yaw))), at = across(a, 0, v)
      return hypot(at.x - x, at.z - z) < r
    }),
    // Whether anything is new.
    add(angel) {
      const old = list.find(a => hypot(a.x - angel.x, a.z - angel.z) < .05 && cos(a.yaw - angel.yaw) > .99)
      if (old) {
        if (angel.arm <= old.arm && angel.leg <= old.leg && angel.rub <= old.rub) return false
        for (const key of ['arm', 'leg', 'rub']) old[key] = max(old[key], angel[key])
      } else {
        list.push({ ...angel })
        if (list.length > most) list.shift()
      }
      revision++
      return true
    },
    clear() {
      if (list.length) revision++
      list.length = 0
    },
  }
}
