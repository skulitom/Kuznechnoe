import { dialId } from './dialPlan.js'
import { story } from './gameMode.js'
import { mapperId } from './mapperPlan.js'
import { ropeId } from './ropePlan.js'
import { hookId, wireId } from './strandTools.js'

// Fixed positions on the wire. Zero leaves a slot empty. The pack's strap
// is already described by receiver. Never serialize bag contents or keys.
const shoes = ['studs', 'rubber', 'felt']
const loops = [ropeId, hookId, wireId, 'thermos']
const neck = ['lens', 'whistle'], wrist = ['watch', dialId]
const gloves = 4, gaiters = 8, padded = 16, light = 32, map = 64, ear = 128
// Older saves and packets show the starter pair unless explicitly removed.
// The three special pairs already occupy every nonzero two-bit shoe code.
const bareHands = 1 << 18, socks = 1 << 19, trainers = 1 << 20
const loop = (id, day) => day || id === ropeId ? loops.indexOf(id) + 1 : 0

export function gearMark(s) {
  const day = story(), gear = s.gear
  let code = day ? shoes.indexOf(s.shoes) + 1 : 0
  if (day && s.gloves) code |= gloves
  if (day && s.gaiters) code |= gaiters
  if (day && s.shoes === 'felt' && s.padded) code |= padded
  if (s.bareHands && !(code & gloves)) code |= bareHands
  if (day && s.shoes === 'trainers') code |= trainers
  else if (s.socks && !(code & 3)) code |= socks
  if (!gear) return code
  if (gear.light === 'light') code |= light
  if (day && gear.map === mapperId) code |= map
  if (day && gear.ear === 'token') code |= ear
  code |= (neck.indexOf(gear.neck) + 1) << 8
  if (day || gear.watch === 'watch') code |= (wrist.indexOf(gear.watch) + 1) << 10
  code |= loop(gear.belt, day) << 12
  if (gear.hip !== gear.belt) code |= loop(gear.hip, day) << 15
  return code
}

export function readGear(pose, code) {
  if (!Number.isInteger(code) || code <= 0 || code >= (1 << 21)) return
  const day = story()
  if (day) {
    if (code & 3) pose.shoes = shoes[(code & 3) - 1]
    else if (code & trainers) pose.shoes = 'trainers'
    if (code & gloves) pose.gloves = true
    if (code & gaiters) pose.gaiters = true
    if (pose.shoes === 'felt' && (code & padded)) pose.padded = true
  }
  if (!pose.gloves && (code & bareHands)) pose.bareHands = true
  if (!pose.shoes && (code & socks)) pose.socks = true
  const gear = {}
  if (code & light) gear.light = 'light'
  if (day && (code & map)) gear.map = mapperId
  if (day && (code & ear)) gear.ear = 'token'
  const pendant = neck[((code >> 8) & 3) - 1], watch = wrist[((code >> 10) & 3) - 1]
  const belt = loops[((code >> 12) & 7) - 1], hip = loops[((code >> 15) & 7) - 1]
  if (pendant) gear.neck = pendant
  if (watch && (day || watch === 'watch')) gear.watch = watch
  if (belt && (day || belt === ropeId)) gear.belt = belt
  if (hip && hip !== belt && (day || hip === ropeId)) gear.hip = hip
  if (Object.keys(gear).length) pose.gear = gear
}
