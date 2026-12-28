import { bounds } from './walk.js'
import { workshopRows } from './novYards.js'
import { workshops, workshopSlab } from './garages.js'
import { kniStop, shelterPad } from './kniPlan.js'
import { field, seats } from './stadiumPlan.js'

// Three cans, each beside something already painted its colour. Everything
// here lasts for one visit. A reload cleans the walls and hides them again.
const garage = workshopRows[1]
const door = { bay: 3, half: (garage.w / garage.bays - .69) / 2 }
const doorway = d => garage.point(garage.w * (door.bay + .5) / garage.bays + door.half - .11 - garage.w / 2, garage.d / 2 + d)
// On the concrete, which is levelled up from the ground before the doors.
function apron(x, z, H) {
  const { uv, doors } = workshops(H)[1], [u, w] = uv(x, z)
  return doors.reduce((y, d) => d.height(u - d.u, w, y), H(x, z)) + workshopSlab
}
const shelter = (u, w) => {
  const [x, z, a] = kniStop
  return [x + Math.cos(a) * u - Math.sin(a) * w, z + Math.sin(a) * u + Math.cos(a) * w]
}
export const cans = [
  {
    id: 'sprayRed', paint: 0xb8372b, coat: 0x9c372d, name: ['Красная краска', 'Red spray paint'],
    // Against the lower hinge of the red doors in the quieter garage row.
    // Each is open to view on the side of its second point.
    spot: doorway(.166), open: doorway(1.166),
    y: apron,
  },
  {
    id: 'sprayBlue', paint: 0x2f6fae, coat: 0x4277a5, name: ['Синяя краска', 'Blue spray paint'],
    // On the top rail of the KNI bus shelter, tight against the corner post.
    spot: shelter(-2.27, -.88), open: shelter(-1.96, 0),
    y: (x, z, H) => H(kniStop[0], kniStop[1]) + shelterPad.rise + 1.494,
  },
  {
    id: 'sprayGreen', paint: 0x1f7a5c, coat: 0x29594f, name: ['Зелёная краска', 'Green spray paint'],
    // Under a stadium bench, beside its green leg.
    spot: field.point(34.43, seats[0] - 1.43 + .044 + .037), open: field.point(33.5, seats[0] - 1),
    y: () => field.height,
  },
]
export const canIds = cans.map(c => c.id)
export const isCan = id => canIds.includes(id)
export const canTall = .205

// Seconds from one end of the tin to the other while it is shaken.
export const rattleBeat = .086
// For so long it is in the hand before that.
export const canRest = .15
export const valveTime = .15 // a short squeeze can outlast a single dab

// The can has to be close and near the centre of view. The caller still
// checks that nothing stands in between.
export const pickReach = 2.8
export function aimedAt(s, eye, { x, y, z }) {
  const dx = x - s.x, dy = y + canTall / 2 - eye, dz = z - s.z
  const d = Math.hypot(dx, dy, dz)
  if (d > pickReach) return false
  const c = Math.cos(s.pitch)
  const along = -dx * Math.sin(s.yaw) * c - dy * Math.sin(s.pitch) - dz * Math.cos(s.yaw) * c
  return along > 0 && Math.sqrt(Math.max(0, d * d - along * along)) < .2
}

// Three settings on the nozzle. The collar starts in the middle.
export const nozzles = [
  { size: .42, name: ['Тонкая линия', 'Thin line'] },
  { size: 1, name: ['Средняя линия', 'Medium line'] },
  { size: 1.8, name: ['Широкая линия', 'Wide line'] },
]
// A short burst up close is narrow and dense. Further away it spreads out.
export const sprayReach = 4
export const dabRadius = (distance, nozzle = 1) => (.04 + .042 * distance) * nozzles[nozzle].size
export const dabAlpha = r => Math.max(.34, Math.min(.7, .62 - 1.7 * (r - .04)))

// One packet is a run of neighbouring dabs. Send millimetres from the first
// one in base 36 so a second of painting is about three kilobytes.
export const packetDabs = 12
const mm = n => Math.round(n * 1000).toString(36)
export function writePaint(id, color, dabs) {
  const [{ x, y, z }] = dabs
  return [id.toString(36), color, mm(x), mm(y), mm(z), ...dabs.flatMap(d => [
    mm(d.x - x), mm(d.y - y), mm(d.z - z), mm(d.nx / 10), mm(d.ny / 10), mm(d.nz / 10), mm(d.r)])].join(',')
}
export function readPaint(text) {
  if (typeof text !== 'string' || text.length > 420 || !/^[\da-z]{1,8}(,-?[\da-z]{1,6})+$/.test(text)) return
  const [, color, ...rest] = text.split(',').map(v => parseInt(v, 36))
  const values = rest.map(v => v / 1000), [x, y, z] = values
  const count = (values.length - 3) / 7
  if (!cans[color] || !Number.isInteger(count) || count < 1 || count > packetDabs) return
  if (x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south || y < -50 || y > 300) return
  const dabs = []
  for (let i = 3; i < values.length; i += 7) {
    const [dx, dy, dz, nx, ny, nz, r] = values.slice(i, i + 7)
    const length = Math.hypot(nx, ny, nz)
    if (Math.hypot(dx, dy, dz) > 8 || length < .08 || length > .12 || r < .01 || r > .4) return
    dabs.push({ x: x + dx, y: y + dy, z: z + dz, nx: nx / length, ny: ny / length, nz: nz / length, r, color })
  }
  return dabs
}

// Everyone on a walk ends up with the same walls, whenever they joined. The
// host passes on every packet. A guest only offers what it painted itself.
export function paintLog(limit = 3000) {
  const list = [], known = new Set(), sent = new WeakMap()
  let first = 0
  return {
    get size() { return list.length },
    add(text, from = null) {
      const id = text.slice(0, text.indexOf(','))
      if (known.has(id)) return false
      known.add(id)
      list.push({ id, text, from })
      if (list.length > limit) {
        known.delete(list.shift().id)
        first++
      }
      return true
    },
    next(link, own) {
      let i = Math.max(first, sent.get(link) ?? 0), text
      while (!text && i < first + list.length) {
        const entry = list[i++ - first]
        if (entry.from !== link && !(own && entry.from)) text = entry.text
      }
      sent.set(link, i)
      return text
    },
  }
}
