import { CatmullRomCurve3, Vector3 } from 'three'
import { raining } from './conditions.js'

const { PI, abs, atan2, hypot, min, max, round, sqrt } = Math

// The southern pond on the causeway above Zelyonaya. The bank falls away
// just behind Kolya's toes. The float lands well beyond the shallows.
export const bank = { x: 570, z: -116.66, level: 16.43 }
export const park = { x: 570, z: -118.98 }
export const roadsterTint = 0x228883
export const visit = 42
export const fishingDay = (s, day) => s.season !== 3 && !raining(s.weather) && s.weather !== 'snow' &&
  (s.timeOfDay === 'morning' || s.timeOfDay === 'evening' || s.timeOfDay === 'daytime' && (s.season === 1 || day === 0 || day === 6))

// Push off along the causeway and turn on its wide shoulder. At the far
// bend the rider loops back, arriving facing west, ready to put a foot down.
const track = [
  [park.x, park.z], [568, -118.98], [566.98, -119.4], [566.56, -120.42], [566.98, -121.44], [568, -121.86],
  [571.7, -121.15], [576.5, -119.89], [580.4, -119.16], [586, -115.78], [596.55, -109.55],
  [606, -105.82], [618.28, -100.84], [632.3, -93.39], [639, -90.12], [642, -88.88],
  [643.15, -88.11], [643.44, -87.36], [643.16, -86.5], [642.43, -85.97], [641.52, -86.06],
  [638.2, -87.97], [631.6, -92.07], [617.72, -99.76], [605.7, -104.62], [595.9, -108.48],
  [585.64, -114.54], [579.8, -118.02], [576.8, -118.39], [573.6, -118.82],
]

// The two visits can be a few seconds apart when a walker has held up
// the rider on just one screen. Check a pickup against the lane itself.
export function onRidePath(x, z, reach = .8) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false
  let [a, b] = track.at(-1)
  for (const [u, v] of track) {
    const dx = u - a, dz = v - b
    const k = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    if (hypot(x - a - dx * k, z - b - dz * k) <= reach) return true
    a = u
    b = v
  }
  return false
}

// Integrate a speed profile once by distance. Wheel and crank rotations use
// the same distance, so slowing for bends and braking never changes the stride.
export function ridePath() {
  const path = new CatmullRomCurve3(track.map(([x, z]) => new Vector3(x, 0, z)), true)
  path.arcLengthDivisions = 6000
  const length = path.getLength(), rolls = round(length / (2 * PI * .345)), turns = round(rolls / 2.5)
  const n = Math.ceil(length * 8), times = new Float64Array(n + 1)
  const at = (d, p) => path.getPointAt(((d / length) % 1 + 1) % 1, p)
  const p = new Vector3(), a = new Vector3(), b = new Vector3()
  let last = 0
  for (let i = 1; i <= n; i++) {
    const d = length * i / n
    at(d, p)
    const slow = min(hypot(p.x - 567, p.z + 120.42), hypot(p.x - 643, p.z + 87.36))
    const v = min(4.85, sqrt(2.9 * min(d, max(0, length - d))), sqrt(1.45 + 2 * max(0, slow - 1.4)))
    times[i] = times[i - 1] + 2 * length / n / (last + v)
    last = v
  }
  const duration = times[n]
  function distance(t) {
    if (t <= 0) return 0
    if (t >= duration) return length
    let lo = 0, hi = n
    while (hi - lo > 1) {
      const i = (hi + lo) >> 1
      if (times[i] < t) lo = i
      else hi = i
    }
    const u = (t - times[lo]) / (times[hi] - times[lo])
    return length * (lo + (lo === 0 ? u * u : hi === n ? 1 - (1 - u) ** 2 : u)) / n
  }
  function sample(t, surface, walked = 0) {
    const d = distance(t) + walked
    at(d, p)
    at(d - .52, a)
    at(d + .52, b)
    const back = surface(a.x, a.z), front = surface(b.x, b.z), yaw = atan2(a.x - b.x, a.z - b.z)
    const bend = atan2((b.x - p.x) * (p.z - a.z) - (b.z - p.z) * (p.x - a.x), .27)
    const speed = abs(distance(t + .04) - distance(t - .04)) / .08
    return { x: p.x, y: (front + back) / 2 + .045, z: p.z, yaw, pitch: atan2(front - back, 1.04),
      steer: bend * 1.8, lean: bend * min(1.2, speed * speed / 5), crank: turns * 2 * PI * d / length, wheel: rolls * 2 * PI * d / length, speed }
  }
  return { length, duration, sample }
}
