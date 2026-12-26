const { PI, atan2, sin, cos, abs, max, min, exp } = Math
const wrap = a => atan2(sin(a), cos(a))
const ease = t => t * t * (3 - 2 * t)

// Find a low lip of the lake for a duckling to scramble over. Prefer
// the bank on this side of the lake and reject cliffs and steep drops.
export function lowBank(f, s, water, ground, clear) {
  const toward = atan2(s.x - f.x, s.z - f.z)
  for (const off of [0, .42, -.42, .84, -.84, 1.25, -1.25]) {
    const yaw = toward + off, dx = sin(yaw), dz = cos(yaw)
    const afloat = d => water(f.x + dx * d, f.z + dz * d)?.level === f.level
    let d = 1
    while (d <= 21 && afloat(d)) d++
    if (d > 21) continue
    for (let step = .5; step > .01; step /= 2) if (!afloat(d - step)) d -= step
    const x = f.x + dx * (d - .17), z = f.z + dz * (d - .17), top = .46
    if (!afloat(d - .17) || afloat(d + top - .17) || !clear(x, z, x + dx * top, z + dz * top)) continue
    if ([.18, .32, top].every(u => abs(ground(x + dx * u, z + dz * u) - f.level) < .16)) return { x, z, yaw, dx, dz, top }
  }
}

// Two false starts, a last push over the lip and a short pause before
// sliding back to the family. A fright cuts the struggle short.
export function scramble(b, f, alarm, dt, time, stand) {
  const { x, z, dx, dz, yaw, top } = f.bank, c = b.climb, t = time - c.start
  if (!c.back && (alarm || t > 3.4)) c.back = { at: time, up: c.up }
  const returning = c.back ? min(1, (time - c.back.at) / .65) : 0
  const push = t < 1.8 ? sin(PI * t / .9) ** 2 : ease(min(1, (t - 1.8) / .78))
  c.up = c.back ? c.back.up * (1 - ease(returning)) : push * (t < 1.8 ? .58 : 1)
  const effort = c.back ? 0 : t < 1.8 ? push : sin(PI * min(1, (t - 1.8) / .78))
  b.x = x + dx * top * c.up + (c.x - x) * max(0, 1 - t * 4)
  b.z = z + dz * top * c.up + (c.z - z) * max(0, 1 - t * 4)
  b.yaw = wrap(b.yaw + wrap(yaw + PI * min(1, 2 * returning) - b.yaw) * (1 - exp(-12 * dt)))
  b.pitch = .58 * effort - .33 * sin(PI * returning)
  b.roll = .21 * effort * sin(28 * t)
  b.head = .8 * effort
  b.y = f.level + (max(0, stand(b.x, b.z) - f.level) + .03) * c.up + .05 * effort
  b.speed = 0
  if (returning >= 1) {
    f.bank = b.climb = null
    b.mode = 'swim'
  }
}
