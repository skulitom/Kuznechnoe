import { dialId, validDial } from './dialPlan.js'
import { bounds, openGround } from './outskirts.js'
import { story } from './gameMode.js'
import { canIds, isCan } from './sprayPlan.js'
import { crackerIds, isCracker } from './crackerPlan.js'
import { findIds, isFind } from './foragePlan.js'
import { food, isFood } from './foodPlan.js'
import { balloons, blocks } from './presents.js'
import { isSkewer } from './firePlan.js'
import { isGlass } from './glassPlan.js'
import { puffs } from './dandelion.js'
import { sparkLife } from './snowPlay.js'
import { isLooseWear, layerIds, looseWear, pairIds } from './apparel.js'
import { isPaper } from './paperPlan.js'
import { helmets } from './powerHousePlan.js'

export { swingTime as flingTime } from './throwPose.js'

// Whatever is in the hand can be thrown. A quick click is a gentle toss to a
// friend, and holding on puts more into it.
export const tapTime = .17, fullTime = 1.15
export const power = held => Math.max(0, Math.min(1, (held - tapTime) / (fullTime - tapTime)))
export const speedOf = force => 2.9 + 11.1 * force
// Sweets are lobbed, and a hard throw goes nearly where you look.
export const loft = force => .07 + .33 * (1 - force) ** 2
// These ride on the air: how fast they leave the hand, how quickly they sink,
// how much of an upward throw they keep, and how far they turn aside.
const balloon = { speed: force => 1.55 + 2.15 * force, sink: 1.65, climb: .79, drift: .29, loft: .31 }
export const gliders = {
  ...Object.fromEntries(Object.keys(balloons).map(id => [id, balloon])),
  samolyotik: { speed: force => 3.3 + 3.3 * force, sink: 1.15, climb: .5, drift: .55 },
  tarelka: { speed: force => 4.6 + 8.6 * force, sink: 2.3, climb: .7, drift: .9 },
}
// These stand up by themselves once they land, and go on moving for so long: a
// roly-poly rocks, and a top spins until it falls over.
export const standing = { nevalyashka: 5.5, yula: 7.2 }

const plain = ['rockets', 'sparklers', 'lens', 'snowball', ...looseWear]
// These are only found in the story.
const storyWear = new Set([...layerIds, ...pairIds, 'token'])
export const isThing = id => plain.includes(id) && (story() || !storyWear.has(id)) || story() && isPaper(id) || isCracker(id) || isCan(id) || isFind(id) || isFood(id)
// Every sheet is thrown away as the same crumpled ball, and nobody else can
// see what is on it.
export const ball = 'paperBall'
export const things = [...plain, ...crackerIds, ...canIds, ...findIds]
// How brown it is, for something on a stick, goes with it as `t`.
// What may be left of it: portions of food, puffs of a dandelion, whether a
// bur is dry, or the seconds a sparkler still burns. A helmet says which one it is.
const most = id => id === 'helmet' ? helmets.length : isFood(id) ? food(id).portions : id === 'clocks' ? puffs : id === 'burs' ? 1 : id === 'sparklers' ? sparkLife : 0

// A handoff gives its recipient the whole automatic catch window. If they
// cannot take it, the gift becomes an ordinary pickup at their feet.
export const handoffGrace = 2
export const canPickUp = (item, slot) => item.to === undefined || item.to === slot ||
  (item.age ?? 0) >= (item.time ?? 0) + handoffGrace

// The words after "pick up".
const names = {
  pompom: ['шапку с помпоном', 'pom-pom hat'], ushanka: ['ушанку', 'ushanka'],
  cap: ['кепку', 'baseball cap'], brim: ['панаму', 'sun hat'],
  jacketBlue: ['синюю куртку', 'blue jacket'], jacketAmber: ['жёлтую куртку', 'amber jacket'],
  jacketPink: ['розовую куртку', 'pink jacket'], jacketGreen: ['зелёную куртку', 'green jacket'],
  starterTrousers: ['брюки', 'trousers'], starterGloves: ['шерстяные перчатки', 'wool gloves'],
  starterBoots: ['коричневые ботинки', 'brown boots'], summerTee: ['летнюю футболку', 'summer T-shirt'],
  trainers: ['кеды', 'canvas trainers'],
  teal: ['свитер', 'sweater'], hoodieOrange: ['худи', 'hoodie'], stripeKnit: ['джемпер', 'jumper'], puffer: ['пуховик', 'puffer jacket'],
  jeans: ['джинсы', 'jeans'], trousers: ['брюки в цветочек', 'floral trousers'],
  coat: ['брезентовую куртку', 'canvas jacket'], hands: ['рабочие перчатки', 'work gloves'], legs: ['гетры', 'gaiters'],
  studs: ['ледоступы', 'ice grips'], rubber: ['резиновые сапоги', 'rubber boots'], felt: ['войлочные тапочки', 'felt slippers'],
  helmet: ['каску', 'helmet'], backpack: ['рюкзак', 'backpack'], watch: ['часы', 'wristwatch'],
  light: ['фонарик', 'flashlight'], token: ['жетон', 'token'], [ball]: ['смятый листок', 'crumpled paper'],
  rockets: ['ракету', 'rocket'], sparklers: ['бенгальский огонь', 'sparkler'], lens: ['бинокль', 'binoculars'], snowball: ['снежок', 'snowball'],
  petards: ['петарду', 'firecracker'], owls: ['петарду «Филин»', 'Eagle Owl banger'],
  berries: ['землянику', 'strawberry'], blueberries: ['чернику', 'blueberries'], raspberries: ['малину', 'raspberry'], lingonberries: ['бруснику', 'lingonberries'],
  burs: ['репей', 'bur'], clocks: ['одуванчик', 'dandelion'], sticks: ['палку', 'stick'], leaves: ['лист подорожника', 'plantain leaf'],
}
export const askFor = id => isFood(id) ? food(id).ask : isCan(id) ? ['баллончик', 'spray can'] : names[isPaper(id) ? ball : id] ?? names.rockets

const trim = (n, scale = 100) => Math.round(n * scale) / scale
// In all legs of a throw together, so that it fits in a message: eight arcs, or more slides.
export const mostNumbers = 56

// Something lying about: where it rests, and how it got there. A leg of seven
// numbers is an arc, with a place, a velocity and a time. One of five is a
// slide, with a place, a time and how many times as fast it is at the
// end. A plane, frisbee or balloon glides first: ten numbers, an arc and then the
// pull it feels in each direction. Places are measured from where it comes to rest.
export function writeThing(thing) {
  const text = write(thing, 100)
  // Fits in one message however often it bounced.
  return text.length < 410 ? text : write(thing, 10)
}
// Settle against the same edges that a save or a friend will see.
export function dropPose(k, { x, z, a }) {
  // Each letter snaps to the previous one. Centimetre rounding builds up
  // across a diagonal word until the next letter misses its place.
  const scale = blocks[k] ? 1000 : 100
  let X = trim(x, scale), Z = trim(z, scale)
  // Keep the rounded position on the same side of a sloping edge.
  if (story() && !openGround(X, Z) && openGround(x, z)) {
    const nearX = trim(X + Math.sign(x - X) / scale, scale), nearZ = trim(Z + Math.sign(z - Z) / scale, scale)
    if (openGround(nearX, Z)) X = nearX
    else if (openGround(X, nearZ)) Z = nearZ
    else [X, Z] = [nearX, nearZ]
  }
  return { x: X, z: Z, a: trim(a ?? 0) }
}
function write({ x, y, z, k, n, r, dial, t, a, s, w, b, g, by, to, legs, swish }, fine) {
  const pose = dropPose(k, { x, z, a })
  return JSON.stringify({
    // Thin things on top of each other need their height to the millimetre.
    x: pose.x, y: Math.round(y * 1000) / 1000, z: pose.z, k, ...(k === dialId && { dial }), ...(n > 1 && { n }), ...(r !== undefined && { r: trim(r) }), ...(t > 0 && { t: trim(t) }), a: pose.a, s, ...(w && { w: 1 }), ...(b !== undefined && { b }), ...(g && { g }), ...(by !== undefined && { by }), ...(to !== undefined && { to }),
    // Keep the point where the ball enters the net even on a long, compressed throw.
    ...(legs?.length && { swish, legs: legs.map((leg, j) => leg.map((v, i) =>
      trim(v, i === (leg.length === 5 ? 3 : 6) ? 1000 : swish && j === swish && i < 3 ? 100 : fine))) }),
  })
}
// A direct exchange carries the same portion, fitted dial or skewer as a
// thrown item, but never a position, owner or flight path.
export function validContents({ k, r, dial, t }) {
  if (!isThing(k) || dial !== undefined && (k !== dialId || !validDial(dial))) return false
  if (t !== undefined && !(isSkewer(k) && Number.isFinite(t) && t >= 0 && t <= 1)) return false
  const rest = most(k)
  return rest ? Number.isFinite(r) && r >= (isFood(k) || k === 'helmet' ? 1 : 0) && r <= rest &&
    (k === 'sparklers' || Number.isInteger(r)) : r === undefined
}

export function readThing(raw) {
  let p
  try { p = JSON.parse(raw) } catch { return }
  if (!p || typeof p !== 'object') return
  const { x, y, z, k, n = 1, r, dial, t: toast, a = 0, s, w, b, g, by, to, legs = [] } = p, inside = (v, low, high) => Number.isFinite(v) && v >= low && v <= high
  if (isLooseWear(k) && n !== 1) return
  if (!validContents(p) || !inside(x, bounds.west, bounds.east) || !inside(z, bounds.north, bounds.south) || !inside(y, -50, 300) || !inside(a, -7, 7) ||
      !Number.isInteger(n) || !inside(n, 1, 3) || !Number.isSafeInteger(s) || s < 0 || (by !== undefined && !inside(by, 0, 9)) || (to !== undefined && ![0, 1, 2, 3].includes(to)) || (b !== undefined && !(Number.isInteger(b) && inside(b, 0, 400))) || (g !== undefined && !(isGlass(k) && Number.isInteger(g) && inside(g, 1, mostNumbers / 5))) ||
      !Array.isArray(legs) || legs.flat().length > mostNumbers) return
  let time = 0
  for (const leg of legs) {
    if (!Array.isArray(leg) || ![5, 7, 10].includes(leg.length) || !leg.every(v => inside(v, -160, 160))) return
    const t = spanOf(leg)
    if (t < 0 || (leg.length === 5 && leg[4] < -1)) return
    time += t
  }
  if (time > 24) return
  const { swish } = p
  if (swish !== undefined && (k !== 'myach' || !Number.isInteger(swish) || !inside(swish, 0, legs.length - 1) ||
    swish && legs[swish - 1].length !== 7)) return
  return { x, y, z, k, n, ...(dial !== undefined && { dial }), ...(r !== undefined && { r }), ...(toast && { t: toast }), a, s, ...(w && { w: 1 }), ...(b !== undefined && { b }), ...(by !== undefined && { by }), ...(to !== undefined && { to }), ...(legs.length && { legs }), time,
    ...(swish !== undefined && { swish }),
    // Glass breaks at the end of so many legs, and the pieces drop down from there.
    ...(g && { g, crash: legs.slice(0, g).reduce((sum, leg) => sum + spanOf(leg), 0) }),
    // The moment it first touches something.
    touch: legs.length > 1 && legs[0].length !== 5 ? legs[0][6] : time }
}

// Where it is some time after leaving the hand, and how far it still has to
// turn before it lies still.
const spanOf = leg => leg.length === 5 ? leg[3] : leg[6]
// The share of a slide that it has behind it after a share `f` of the time.
export const share = (f, e) => e < 0 ? f * f : (2 * f + (e - 1) * f * f) / (1 + e)
export function along(thing, age, out) {
  const { x, y, z, legs, time } = thing
  out.rest = 0
  if (!legs || age >= time) return Object.assign(out, { x, y, z, leg: Infinity })
  let i = 0, t = age
  while (i < legs.length - 1 && t > spanOf(legs[i])) t -= spanOf(legs[i++])
  out.leg = i
  const leg = legs[i], [a, b, c] = leg, span = spanOf(leg)
  if (leg.length !== 5) {
    const [, , , vx, vy, vz, , ax = 0, ay = -9.81, az = 0] = leg
    out.x = x + a + vx * t + ax / 2 * t * t
    out.y = y + b + vy * t + ay / 2 * t * t
    out.z = z + c + vz * t + az / 2 * t * t
  } else {
    const next = legs[i + 1] ?? [0, 0, 0], g = share(span ? t / span : 1, leg[4])
    out.x = x + a + (next[0] - a) * g
    out.y = y + b + (next[1] - b) * g
    out.z = z + c + (next[2] - c) * g
  }
  // It tumbles in the air and turns over a little as it slides.
  for (let j = i; j < legs.length; j++) {
    const part = j === i ? spanOf(legs[j]) - t : spanOf(legs[j])
    out.rest += part * (legs[j].length === 5 ? .12 : j ? .7 : 1)
  }
  return out
}
// Whether it can be caught here: somewhere on its way it comes close enough.
export function passes(item, pose, near = 2.6) {
  const at = {}
  for (let t = 0; item.legs && t <= item.time + .05; t += .05) {
    along(item, t, at)
    if (Math.hypot(at.x - pose.x, at.y - pose.y - 1.1, at.z - pose.z) < near) return true
  }
  return false
}
// When it touches something, for the sounds.
export function knocks({ legs }) {
  if (!legs) return []
  let t = 0
  return legs.map((leg, i) => {
    t += spanOf(leg)
    const [, , , vx, vy, vz, span, ax = 0, ay = -9.81, az = 0] = leg, drop = leg.length === 5 ? 0 : Math.hypot(vx + ax * span, vy + ay * span, vz + az * span)
    return { at: t, hard: Math.min(1, drop / 9), last: i === legs.length - 1 }
  }).filter(knock => knock.hard > .12)
}
