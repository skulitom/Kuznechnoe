import { swingDoor } from './swingDoor.js'
import { nearFitting } from './shopClearance.js'

// A room that can be walked into from the street. x runs to the right along
// the front as seen from outside and d runs in from it, in metres. Doors,
// porches and rails name the wall they belong to and are measured from
// outside that wall: u to the right along it and w out from its face.
export const walls = {
  front: { turn: 0, to: (shell, x, d) => [x, shell.front - d] },
  right: { turn: -Math.PI / 2, to: (shell, x, d) => [d, x - shell.right] },
  back: { turn: Math.PI, to: (shell, x, d) => [-x, d - shell.back] },
  left: { turn: Math.PI / 2, to: (shell, x, d) => [-d, shell.left - x] },
}
// Inverse of walls[wall].to for drawing the wall and clearing its approach.
export const wallPoint = (shell, name, u, w = 0) => ({
  front: [u, shell.front - w], right: [shell.right + w, u], back: [-u, shell.back + w], left: [shell.left - w, -u],
})[name]
const skin = 0.3
const within = (r, x, d, space) => x > r.left - space && x < r.right + space && d > r.front - space && d < r.back + space
function near({ from: [a, b], to: [p, q] }, u, w, space) {
  const dx = p - a, dw = q - b
  const t = Math.max(0, Math.min(1, ((u - a) * dx + (w - b) * dw) / (dx * dx + dw * dw)))
  return Math.hypot(u - a - t * dx, w - b - t * dw) < space
}

export function shopFloor({
  name, id, title, corner, angle, along = 0, ground, sill, height, room, doors, porch = [], rails = [], leaves = [],
  partitions = [], fittings = [], posts = [], underfoot = 'tile', freestanding = false,
  // The outer faces of its walls. A shop inside a larger block only has its
  // front to itself: the other three are shared with the neighbours.
  shell = { left: room.left, right: room.right, front: 0, back: room.back },
}) {
  const c = Math.cos(angle), s = Math.sin(angle), level = ground + sill
  const middle = [(shell.left + shell.right) / 2, (shell.front + shell.back) / 2]
  const far = Math.hypot(shell.right - shell.left, shell.back - shell.front) / 2 + 7
  function point(x, d) {
    const u = along + x
    return [corner[0] + c * u + s * d, corner[1] + s * u - c * d]
  }
  const centre = point(...middle)
  function coords(x, z) {
    if (Math.abs(x - centre[0]) > far || Math.abs(z - centre[1]) > far) return
    const a = x - corner[0], b = z - corner[1]
    return [c * a + s * b - along, s * a - c * b]
  }
  const from = (wall, x, d) => walls[wall].to(shell, x, d)
  const depth = { front: room.front - shell.front, back: shell.back - room.back, left: room.left - shell.left, right: shell.right - room.right }
  const leavesIn = doors.map(({ name, entry, opening, wall = 'front', sound = 'shop', standing = false }) => {
    // A door hung on its left side is the same door seen in a mirror. Of a pair
    // that opens together only the right leaf is given: the left half of the
    // doorway is its reflection.
    const left = entry.hinge === 'left', middle = entry.x - (entry.pair ? entry.width / 2 : 0)
    const flip = u => entry.pair ? middle + Math.abs(u - middle) : left ? 2 * entry.x - u : u
    const door = swingDoor({ ...entry, level }, (x, z) => {
      const p = coords(x, z)
      if (!p) return
      const [u, w] = from(wall, ...p)
      return [flip(u), w]
    }, angle + walls[wall].turn, name)
    return {
      ...door, rotation: s => (left ? -1 : 1) * door.rotation(s), blocked: (u, w, s) => door.blocked(flip(u), w, s),
      name, entry, opening, wall, sound, standing, deep: depth[wall], middle, half: entry.width / (entry.pair ? 1 : 2),
    }
  })
  const inRoom = (x, d) => x > room.left && x < room.right && d > room.front && d < room.back
  // The threshold under a door, from the outer face of the wall to the room.
  const doorway = (x, d) => leavesIn.find(({ opening, wall, deep }) => {
    const [u, w] = from(wall, x, d)
    return w < 0.05 && w >= -deep && u > opening.left && u < opening.right
  })
  function inside(x, z) {
    const p = coords(x, z)
    if (!p) return false
    if (inRoom(...p)) return true
    const door = doorway(...p)
    return !!door && from(door.wall, ...p)[1] < -0.05
  }
  function floor(x, z) {
    const p = coords(x, z)
    if (!p) return
    if (inRoom(...p) || doorway(...p)) return level
    let top
    for (const step of porch) {
      const [u, w] = from(step.wall ?? 'front', ...p)
      if (w >= 0 && u > step.left && u < step.right && w >= step.near && w < step.far) top = Math.max(top ?? -Infinity, step.top)
    }
    return top == null ? undefined : ground + top
  }
  // Roofs and flats above can be walked on. Their weight of walls and
  // ceilings only counts from below.
  const over = feet => feet > level + 2.2
  function ceiling(x, z, feet = level) {
    const p = coords(x, z)
    if (!p || over(feet)) return Infinity
    const door = !inRoom(...p) && doorway(...p)
    if (door) return level + door.entry.height
    return inRoom(...p) ? level + (typeof height === 'function' ? height(...p) : height) : Infinity
  }
  // This part of a larger block answers for its own walls. A house of its
  // own may have doors on any side.
  const reach = wall => freestanding || leavesIn.some(door => door.wall === wall) ? 0.6 : skin
  const round = { left: reach('left'), right: reach('right'), back: reach('back') }
  function beside(x, z) {
    const p = coords(x, z)
    return !!p && p[0] > shell.left - round.left && p[0] < shell.right + round.right && p[1] > shell.front - 0.6 && p[1] < shell.back + round.back
  }
  function blocked(x, z, state, _height, measured = false) {
    const p = coords(x, z)
    if (!p) return false
    const [u, d] = p
    if (leavesIn.some(door => door.blocked(...from(door.wall, u, d), state))) return true
    for (const list of [rails, leaves]) for (const r of list) {
      const [a, w] = from(r.wall ?? 'front', u, d)
      if (w > -0.2 && near(r, a, w, r.space ?? (list === rails ? 0.22 : 0.27))) return true
    }
    if (!within(shell, u, d, skin)) return false
    for (const { middle, half, wall, deep } of leavesIn) {
      const [a, w] = from(wall, u, d)
      if (w < skin && w > -deep - skin && Math.abs(a - middle) <= half - 0.255) return false
    }
    // The drawn faces already account for fittings, posts and shopkeepers.
    // Still stop at walls and partitions, even when made of glass.
    const edge = measured ? .03 : skin
    if (u < room.left + edge || u > room.right - edge || d < room.front + edge || d > room.back - edge) return true
    if (partitions.some(r => within(r, u, d, measured ? .03 : .27))) return true
    return !measured && (posts.some(([a, b, r]) => Math.hypot(u - a, d - b) < r) ||
      fittings.some(r => nearFitting(r, u, d)))
  }
  // The ground under its porches and in front of its doors, as lines with a
  // width. Nothing grows there. See keepClear in footpaths.js.
  const strip = (wall, left, right, near, far) => {
    const u = (left + right) / 2, w = (near + far) / 2, along = right - left > far - near
    const width = Math.min(right - left, far - near), reach = Math.max(0.02, Math.abs(right - left - far + near) / 2)
    return [[-reach, reach].map(t => point(...wallPoint(shell, wall, u + (along ? t : 0), w + (along ? 0 : t)))), width]
  }
  const doorsteps = [
    ...porch.map(step => strip(step.wall ?? 'front', step.left, step.right, step.near, step.far)),
    ...leavesIn.map(({ wall, opening }) => strip(wall, opening.left - 0.2, opening.right + 0.2, -0.2, 1.3)),
  ]
  // A house of its own blocks the way with its own walls, not the mapped ones.
  const outline = freestanding ? [[shell.left, shell.front], [shell.right, shell.front], [shell.right, shell.back], [shell.left, shell.back]].map(p => point(...p)) : undefined
  return {
    name: name ?? doors[0].name, outline, id, title, underfoot, level, angle, corner, along, sill, room, shell, point, coords, inside, floor, ceiling, over, beside, blocked, doorsteps,
    doors: leavesIn, door: leavesIn[0],
  }
}
