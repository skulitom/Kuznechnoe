import { beds as bedPlan, couches as couchPlan, flatDepth, flatStep, studySleepers } from './flatPlan.js'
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

// A shared morning uses the walker's stable colour slot. These are only
// wake-up poses, so walking up to the floor never offers a spare bed.
const wakePlaces = studySleepers.map(({ head, exit, floor, reverse, look }, wakeSlot) => {
  const yaw = beds[0].yaw + (reverse ? Math.PI : 0)
  return { ...place(...head), y: floor ? y - .5 + .04 : y, yaw, lookYaw: yaw - look,
    eye: beds[0].eye, pitch: -.1, lying: true, woken: true, wakeSlot, exit: place(...exit) }
})

export function studyWake(slot) {
  const seat = wakePlaces[slot]
  if (seat) return { ...seat, exit: { ...seat.exit } }
}

export function studySleeper(p) {
  if (!p?.lying || !p.woken) return false
  const here = q => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < .01
  return p.slot == null ? wakePlaces.some(here) : !!wakePlaces[p.slot] && here(wakePlaces[p.slot])
}

export function occupiedBedding(seat, others) {
  let mask = seat?.wakeSlot == null ? 0 : 1 << seat.wakeSlot
  for (const p of others) {
    if (p.slot != null && studySleeper(p)) mask |= 1 << p.slot
  }
  return mask
}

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
  const taken = room === 'nyusha' && s.grandma?.act === 'sleep'
  return { couches: couches.filter(here).flatMap(c => left(c, s.fort?.list)), beds: taken ? [] : beds.filter(here) }
}
