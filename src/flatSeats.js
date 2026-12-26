import { beds as bedPlan, couches as couchPlan, flatDepth, flatStep } from './flatPlan.js'
import { homes, seatRows } from './fortPlan.js'
import { flatRoom, halfWidth, rise, stairBay, stairPoint } from './stairPlan.js'

// Place the couches and beds of the flat in the town. Upholstery and
// blankets are half a metre above its floor.
const y = stairBay.sill + flatStep * rise + 0.5
const place = (x, d) => {
  const [X, z] = stairPoint(halfWidth + x, -flatDepth - d)
  return { x: X, z }
}

const turn = { x: -Math.PI / 2, '-x': Math.PI / 2, d: Math.PI, '-d': 0 }
const couches = couchPlan.map(({ room, name, x, d, width, faces, pitch = 0.04, aim }) => ({
  ...place(x, d), a: stairBay.angle + turn[faces], width, y, back: -1, pitch, room, aim, name, at: [x, d],
}))
const beds = bedPlan.map(({ room, sofa, head, feet, eye, look, exits }) => {
  const from = place(...head), to = place(...feet)
  const yaw = Math.atan2(from.x - to.x, from.z - to.z)
  return { room, sofa, y, eye, head: from, feet: to, yaw, lookYaw: yaw - look, exits: exits.map(p => place(...p)) }
})

// Beside one's own bed, looking at the pillow. The days of the story begin here.
const [{ head, exits: [beside] }] = beds
export const bedside = { ...beside, stairStep: flatStep, yaw: Math.atan2(beside.x - head.x, beside.z - head.z) }

// There is no sitting where the cushion of the big sofa has been taken away.
function left(couch, list) {
  const parts = list && seatRows[couch.name]
  if (!parts || parts.every(i => list[i].at === 'home')) return couch
  return parts.filter(i => list[i].at === 'home').map(i => ({ ...couch, ...place(couch.at[0], homes[i].at[2]), width: 0.8 }))
}

// Walls are thinner than the reach to a seat, so stay within one room.
export function restingPlaces(s) {
  const room = s.stairStep === flatStep && flatRoom(s.x, s.z)
  if (!room) return
  const here = p => p.room === room
  const taken = room === 'cactus' && s.grandma?.act === 'sleep'
  return { couches: couches.filter(here).flatMap(c => left(c, s.fort?.list)), beds: taken ? [] : beds.filter(here) }
}
