import { crackerBuffer, crackerLevel } from './crackerSound.js'
import { rareBurst } from './burstSound.js'
import { fade } from './nearby.js'
import { popperId } from './popperPlan.js'
import { isRare } from './rarePlan.js'

// Start, spacing and count in fireworks.mp3. Each report has a short
// silent guard. The two continuous sounds have 80 ms of wrap on each end.
export const fireworkRows = {
  pop: [0, .72, 4],
  boom: [2.88, 1.92, 3],
  strike: [8.64, .60, 2],
  lighter: [9.84, .60, 2],
  popper: [11.04, .72, 3],
  launch: [13.20, 1.68, 3],
  burst: [18.24, 2.76, 3],
  fuse: [26.52, 2.16, 1],
  spark: [28.68, 5.76, 1],
}

export function fireworkTake(kind, seed) {
  const row = fireworkRows[kind]
  if (!row) return
  const [first, spacing, count] = row
  if (count === 1) return { offset: first + .08, duration: spacing - .16 }
  // The same rocket sounds the same to everyone, including at New Year.
  const index = seed == null ? Math.floor(Math.random() * count) : seed % count
  return { offset: first + spacing * index, duration: spacing - .04 }
}

const equipped = p => p.rocket || p.cracker || p.sparkler || p.food === popperId || isRare(p.food)
export const expectFireworks = (s, friends) => equipped(s) || s.planted?.length ||
  (s.event === 'new-year' && (s.timeOfDay === 'night' || s.timeOfDay === 'evening')) ||
  friends.some(p => equipped(p) && Math.hypot(p.x - s.x, p.z - s.z) < 100)

// Use the height of the shell too. Directly overhead, the sound is centred
// and the flash leads the report by about a fifth of a second.
export function fireworkMix(kind, point, s, ear, here) {
  const dx = point.x - s.x, dz = point.z - s.z
  const distance = Math.hypot(dx, dz, point.y - ear)
  const muffled = (here ?? null) !== (point.room ?? null)
  const reach = kind === 'launch' ? 190 : kind === 'burst' ? 950 : 0
  const volume = reach ? fade(distance, reach) * (kind === 'launch' ? .29 / (1 + distance / 42) : .54 / (1 + distance / 145))
    : crackerLevel(kind, distance)
  const level = volume * (muffled ? .42 : 1)
  if (level < .004) return
  const pan = .8 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(2, distance)
  return {
    level, pan, delay: distance / 343, dull: (muffled ? 1050 : 15500) / (1 + distance / 85),
    room: point.room === 'stairs' ? 'stairs' : 'hall', echo: point.room ? .32 : 0,
  }
}

export function fireworkAudio(context, master, stage, foley, s, earHeight, roomAt) {
  const special = rare => stage.sound('burst' + rare, () => rareBurst(context, rare))
  function report(kind, point, rare, seed = point.seed) {
    if (kind === 'fuse') {
      if (point.rare) special(point.rare)
      kind = 'lighter'
    }
    const mix = fireworkMix(kind, point, s, earHeight(), roomAt(s))
    if (!mix) return
    const burst = kind === 'burst', rocket = burst || kind === 'launch'
    const take = fireworkTake(kind, seed)
    if (take) foley.prepareFireworks()
    if (rare) {
      // Preserve the timed secondary pops and trails of each rare shell.
      stage.play(special(rare), { ...mix, level: mix.level * .6 })
      if (!foley.fireworks) return
      mix.level *= .55
    }
    const variation = seed == null ? Math.random() : ((seed >>> 4) % 101) / 100
    mix.rate = 1 + (variation - .5) * (rocket ? .075 : .14)
    if (take && foley.fireworks) {
      stage.play(foley.fireworks, { ...mix, ...take })
    } else if (!rare) {
      // A late download must never cause a second report.
      const buffer = rocket ? stage.sound(kind, () => fireworkSound(context, burst))
        : crackerBuffer(context, stage, kind, point.room)
      stage.play(buffer, mix)
    }
  }

  // A thrown fuse stays with the object until the bang or the splash.
  // A friend's interpolated pose can be replaced every frame, so key the
  // sound by their player number. No additional network events are needed.
  const burning = new Map()
  function release(key, sound) {
    sound.gain.gain.setTargetAtTime(0, context.currentTime, .012)
    sound.src.stop(context.currentTime + .07)
    burning.delete(key)
  }
  function follow(key, p, kind, held) {
    const own = p === s
    const dx = p.x - s.x, dz = p.z - s.z
    const distance = own ? 0 : Math.hypot(dx, dz, p.y + (held ? 1 : 0) - earHeight())
    if (distance >= 12) return
    const wall = !own && roomAt(p) !== roomAt(s)
    const gain = (kind === 'spark' ? .23 : .17) * (wall ? .2 : 1) * (1 - distance / 12) ** 2
    const side = own ? .2 : .82 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(1, distance)
    const buffer = foley.fireworks ?? stage.sound('fuse', () => fizz(context))
    let sound = burning.get(key)
    if (sound && (sound.src.buffer !== buffer || sound.kind !== kind)) {
      release(key, sound)
      sound = null
    }
    if (!sound) {
      const src = context.createBufferSource(), volume = context.createGain()
      src.buffer = buffer
      src.loop = true
      if (foley.fireworks) {
        const { offset, duration } = fireworkTake(kind)
        src.loopStart = offset
        src.loopEnd = offset + duration
      }
      volume.gain.value = 0
      const pan = context.createStereoPanner?.()
      if (pan) src.connect(pan).connect(volume)
      else src.connect(volume)
      volume.connect(master)
      src.start(0, src.loopStart)
      sound = { src, gain: volume, pan, kind }
      burning.set(key, sound)
    }
    sound.gain.gain.setTargetAtTime(gain, context.currentTime, .025)
    sound.pan?.pan.setTargetAtTime(side, context.currentTime, .03)
    sound.live = true
  }
  function update(friends, crackers, shells) {
    if (expectFireworks(s, friends) || crackers.length || shells.length) foley.prepareFireworks()
    for (const sound of burning.values()) sound.live = false
    if (s.sparkTime || s.crackerLit) follow(s, s, s.sparkTime ? 'spark' : 'fuse', true)
    for (const p of friends) {
      if (p.sparkTime || (p.cracker && p.lit)) follow(p.slot, p, p.sparkTime ? 'spark' : 'fuse', true)
    }
    for (const p of crackers) if (!p.wet) follow(p, p, 'fuse', false)
    for (const p of shells) if (p.age < 0) follow(p, p, 'fuse', false)
    for (const [key, sound] of burning) if (!sound.live) release(key, sound)
  }
  function stop() {
    for (const [key, sound] of burning) release(key, sound)
  }
  return { report, update, stop }
}

// Synthesized fallbacks for a slow or unavailable sound file.
export function fireworkSound(context, burst) {
  const rate = 24000
  const buffer = context.createBuffer(1, rate * (burst ? 2 : 1.5), rate)
  const wave = buffer.getChannelData(0)
  let low = 0, phase = 0, seed = 713
  for (let i = 0; i < wave.length; i++) {
    const t = i / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    low += .11 * (noise - low)
    if (burst) {
      phase += 2 * Math.PI * (57 + 96 * Math.exp(-19 * t)) / rate
      const crackle = Math.pow(Math.max(0, Math.sin(t * 118) * Math.cos(51 * t)), 12)
      wave[i] = Math.min(1, t * 600) * (.4 * Math.sin(phase) * Math.exp(-9*t) +
        low * Math.exp(-3.8*t) + noise * (.52 * Math.exp(-52*t) + .31 * crackle * Math.exp(-1.9*t)))
    } else {
      phase += 2 * Math.PI * (630 + 720 * t + 14 * Math.sin(38*t)) / rate
      wave[i] = Math.min(1, t * 110) * (1 - t / 1.5) *
        (.44 * noise * Math.exp(-7*t) + low * .45 + .075 * Math.sin(phase) * Math.min(1, t * 5))
    }
  }
  return buffer
}

// A short loop of soft hiss with irregular, fast-decaying pops.
function fizz(context) {
  const rate = 24000, buffer = context.createBuffer(1, rate * 2, rate)
  const wave = buffer.getChannelData(0)
  let pop = 0, low = 0
  for (let i = 0; i < wave.length; i++) {
    const sample = Math.random() * 2 - 1
    if (Math.random() < .003) pop = Math.random() * .48
    low += .58 * (sample - low)
    wave[i] = low * (.065 + pop) * Math.min(1, i / 140, (wave.length - i) / 140)
    pop *= .963
  }
  return buffer
}
