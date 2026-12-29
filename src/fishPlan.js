import { clearLine } from './clearLine.js'

// The rules of fishing: what lives in the lakes round Kuznechnoe, how long it
// takes to bite, what the float does then, and how a fish is brought in.
const { hypot, sin, cos, abs, min, max, floor, round, PI } = Math
const clamp = (v, a, b) => max(a, min(b, v))

export const rodId = 'udochka', rodPrice = 560
// `odds` is how often each one comes, `long` its length in metres, `bite` the
// seconds that it holds the bait, and `sign` what the float does meanwhile.
// `fight` is how hard it pulls. Pike and bream need more room than a pond has.
export const fish = {
  shchuryonok: { name: ['щурёнок', 'щурёнка', 'young pike'], long: .37, odds: 32, bite: 2.5, sign: 'away', fight: .35, open: true },
  shchuka: { name: ['щука', 'щуку', 'pike'], long: .62, odds: 18, bite: 2.7, sign: 'away', fight: 1, open: true },
  okun: { name: ['окунь', 'окуня', 'perch'], long: .23, odds: 20, bite: 1.8, sign: 'under', fight: .1 },
  plotva: { name: ['плотва', 'плотву', 'roach'], long: .19, odds: 14, bite: 1.5, sign: 'twitch', fight: 0 },
  lesch: { name: ['лещ', 'леща', 'bream'], long: .36, odds: 7, bite: 2.8, sign: 'lift', fight: .55, open: true },
  yorsh: { name: ['ёрш', 'ерша', 'ruffe'], long: .12, odds: 9, bite: 1.9, sign: 'under', fight: 0 },
}
export const fishIds = Object.keys(fish)
export const isFish = id => Object.hasOwn(fish, id ?? '')
// Cut into pieces for the fire. Smaller ones go on the stick whole.
export const inPieces = ['shchuryonok', 'shchuka', 'lesch']
export const wholeFish = fishIds.filter(id => !inPieces.includes(id))

// What the rod is doing. Friends are told the number.
export const stages = ['ready', 'swing', 'flying', 'waiting', 'nibble', 'bite', 'playing', 'lifting', 'caught', 'back']
// Seconds that some of them last.
export const lasts = { flying: .95, nibble: .62, lifting: 1.05, back: .7 }
// The line is in the water, or on its way there or back.
export const lineOut = stage => stages.indexOf(stage) > 1 && stage !== 'caught'

// Holding the button sends the float further, and the most takes a second and
// a bit. Nobody has to hold it to fish.
export const nearest = 4.5, furthest = 14, fullSwing = 1.25
export const swing = held => clamp(held / fullSwing, 0, 1)
export const reachOf = force => nearest + (furthest - nearest) * force ** .8
// Walking further from the float than this brings it back.
export const longest = 21, steepest = 7

// Where a cast comes down: as far as it was meant to go, or as near to that as
// there is water deep enough, straight ahead and with nothing in between.
// `edge` is the last of the water on the way back.
export function castAt({ x, z, yaw, y }, force, { waterAt, wallAt = () => false }) {
  const dx = -sin(yaw), dz = -cos(yaw), aim = reachOf(force)
  // Check fences between depth samples, including the first metre from the bank.
  const previous = { x, z }
  let best, height = y + 1.4
  for (let far = 1; far <= furthest + 1; far += .15) {
    if (best && far - aim >= abs(best.far - aim)) break
    const a = x + dx * far, b = z + dz * far, water = waterAt(a, b)
    const next = water ? max(y, water.level) + 1.2 : y + 1.4
    if (wallAt(a, next, b) || !clearLine(wallAt, previous, { x: a, z: b }, height, next)) break
    previous.x = a
    previous.z = b
    height = next
    if (!water || water.depth < .22 || y - water.level > steepest || water.level - y > 1.2) continue
    if (!best || abs(far - aim) < abs(best.far - aim)) best = { x: a, z: b, far, level: water.level }
  }
  return best
}

// A lake, rather than a pond or a flooded pit: water all round, a good way off.
export function openWater(waterAt, x, z) {
  let wet = 0
  for (let i = 0; i < 12; i++) if (waterAt(x + 22 * sin(i * PI / 6), z + 22 * cos(i * PI / 6))) wet++
  return wet >= 6
}

// One cast in six brings nothing, however long the wait.
export const nothing = .17
export function pickFish(random, { open = true, far = 8 } = {}) {
  // Bream keep away from the bank, and ruffe and perch stay close to it.
  const share = id => (fish[id].open && !open ? 0 : fish[id].odds) * (id === 'lesch' ? clamp((far - 4) / 6, .2, 1.5) : 1)
  let left = random() * fishIds.reduce((sum, id) => sum + share(id), 0)
  return fishIds.find(id => (left -= share(id)) < 0) ?? 'okun'
}
// The wait until the next bite, with a few small touches on the way that come to
// nothing. Morning, evening and rain are better. `again` counts missed bites.
export function nextBite(random, { open, far, dim = false, wet = false, again = 0 } = {}) {
  const wait = (9 + 21 * random()) * (dim ? .72 : 1) * (wet ? .85 : 1) * (1 + .3 * min(3, again))
  const id = random() < nothing ? null : pickFish(random, { open, far })
  const touches = []
  for (let n = floor(3 * random()); n > 0; n--) touches.push(wait * (.3 + .6 * random()))
  return { id, wait: id ? wait : Infinity, touches: touches.sort((a, b) => a - b).filter((t, i, all) => !i || t - all[i - 1] > 1.6) }
}

// Bringing it in. Holding the button winds the line. A strong fish makes off
// now and then: winding against it strains the line, and in the end it gets
// away. Each run is shorter than the last. Returns metres towards the bank.
export const windPace = 1.35, snaps = 1
export const hooked = id => ({ id, strain: 0, running: false, runs: 0, rest: .5 })
export function haul(f, dt, winding, random) {
  const { fight } = fish[f.id]
  f.rest -= dt
  if (fight && f.rest < 0) {
    f.running = !f.running
    if (f.running) f.runs++
    f.rest = f.running ? (.7 + 1.1 * fight * random() + .3 * fight) / (1 + .22 * (f.runs - 1)) : 1.9 + 1.6 * random()
  }
  f.strain = clamp(f.strain + dt * (f.running && winding ? .85 * fight : -.55), 0, snaps)
  if (f.running) return winding ? .12 * dt : -.85 * fight * dt
  return winding ? windPace * (1 - .35 * fight) * dt : 0
}
// How much the rod bends, from 0 to 1.
export const bendOf = (f, winding) => clamp(.16 + .5 * fish[f.id].fight + (f.running ? .22 : 0) + (winding ? .12 : 0) + .15 * f.strain, 0, 1)

const ease = (v, a, b) => {
  const f = clamp((v - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
// How far the float is under its usual line, in metres, how far it leans over,
// and how far it has been pulled along.
export function floatPose(stage, age, id) {
  const still = { sink: .004 * sin(age * 1.7), lean: .05 * sin(age * 1.13), along: 0 }
  if (stage === 'nibble') return { sink: .045 * (ease(age, 0, .1) - ease(age, .14, .3) + .7 * ease(age, .3, .38) - .7 * ease(age, .42, .6)), lean: .16 * ease(age, 0, .1) * (1 - ease(age, .3, .6)), along: 0 }
  if (stage !== 'bite') return still
  const { sign, bite } = fish[id] ?? fish.okun, end = ease(age, bite - .25, bite)
  // A pike makes off with it and takes it down on the way. A perch pulls it
  // straight under. A roach tugs, and a bream lifts it until it lies flat.
  if (sign === 'away') return { sink: .22 * ease(age, .45, .9) * (1 - end), lean: .7 * ease(age, 0, .4) * (1 - end), along: 1.1 * ease(age, .1, bite) }
  if (sign === 'under') return { sink: (.06 * ease(age, 0, .1) - .04 * ease(age, .14, .28) + .2 * ease(age, .3, .46)) * (1 - end), lean: .22 * (1 - end), along: .15 * ease(age, .3, bite) }
  if (sign === 'twitch') return { sink: (.06 + .05 * sin(age * 17)) * ease(age, 0, .08) * (1 - end), lean: .3 * sin(age * 13) * (1 - end), along: .1 * ease(age, 0, bite) }
  return { sink: (-.055 * ease(age, 0, .5) + .16 * ease(age, 1.2, 1.7)) * (1 - end), lean: 1.35 * ease(age, .1, .7) * (1 - ease(age, 1.1, 1.5)) * (1 - end), along: .7 * ease(age, 1, bite) }
}

// How the rod is held: how far it leans over from upright, how far it is
// pulled out, and how quickly it gets there. `out` is beside the water.
const waits = 1.13
export function rodPose({ stage, age = 0, force = 0, out = false }) {
  if (stage === 'swing') return { tilt: .8 - 1.25 * force, long: 1, pace: 14 }
  if (stage === 'flying') return { tilt: age < .26 ? 1.36 : waits, long: 1, pace: age < .26 ? 26 : 5 }
  if (stage === 'playing') return { tilt: .72, long: 1, pace: 6 }
  if (stage === 'lifting') return { tilt: .42, long: 1, pace: 5 }
  if (stage === 'caught') return { tilt: .62, long: 1, pace: 5 }
  if (stage === 'back') return { tilt: .74, long: 1, pace: 7 }
  if (stage === 'ready') return out ? { tilt: .8, long: 1, pace: 5 } : { tilt: .42, long: 0, pace: 5 }
  return { tilt: waits, long: 1, pace: 6 }
}

// For friends: the stage, the fish, the bend and where the float is. The first
// stage only counts beside the water, where the rod has been pulled out.
export function writeLine({ stage, out, id, bend = 0, x = 0, z = 0 }) {
  const n = stages.indexOf(stage)
  if (n > 0 || out) return [n, fishIds.indexOf(id) + 1, round(20 * bend), round(10 * x) / 10, round(10 * z) / 10]
}
export function readLine(line, me) {
  if (!Array.isArray(line) || line.length !== 5 || !line.every(Number.isFinite)) return
  const [n, id, bend, x, z] = line, stage = stages[n]
  if (!stage || !(id === 0 || fishIds[id - 1]) || !(bend >= 0 && bend <= 20)) return
  // It is never far from whoever holds the rod.
  if (lineOut(stage) && hypot(x - me.x, z - me.z) > longest + 3) return
  if (['bite', 'playing', 'lifting', 'caught'].includes(stage) && !id) return
  return { line: stage, fish: id ? fishIds[id - 1] : null, bend: bend / 20, floatX: x, floatZ: z }
}
