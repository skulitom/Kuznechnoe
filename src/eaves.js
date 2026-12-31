import * as T from 'three'
import { roofRunoff } from './conditions.js'
import { hash } from './fallenSticks.js'

// Register only the strips near the walker, at the same seams on every
// visit. Rain caught by a lower canopy falls no further.
function outlets(roof, floor, x, z) {
  const list = []
  for (const [a, b] of roof.ledges) {
    const dx = b.x - a.x, dz = b.z - a.z
    if (Math.abs(x - a.x) > 40 + Math.abs(dx) || Math.abs(z - a.z) > 40 + Math.abs(dz)) continue
    const length = Math.hypot(dx, dz), count = Math.ceil(length / (length < 5 ? .24 : .93))
    for (let j = 0; j < count; j++) {
      const fraction = (j + .18 + .64 * hash(a.x, a.z, j)) / count
      const u = a.x + dx * fraction, v = a.z + dz * fraction
      if (Math.hypot(x - u, z - v) > 40) continue
      const y = a.y + fraction * (b.y - a.y), ground = Math.max(floor(u, v) + .075, roof.height(u, v, false, y - .35))
      if (ground + .3 >= y) continue
      const fall = Math.sqrt((y - ground) / 4.905)
      list.push({ x: u, z: v, y, ground, fall, phase: hash(u, v, 7), cycle: fall + .29 + hash(u, v, 12) * 1.63 })
    }
  }
  return list
}

export function eaves(scene, floor, roof, still) {
  if (still) return () => false
  const wet = roofRunoff()
  const g = new T.BufferGeometry(), p = new T.BufferAttribute(new Float32Array(3072), 3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', p)
  const glint = new T.LineBasicMaterial({ color: 0xc1d9ed, transparent: true, depthWrite: false })
  const rain = new T.LineSegments(g, glint)
  rain.frustumCulled = rain.visible = false
  rain.userData.warmForWeather = true
  scene.add(rain)
  let drops, fromX, fromZ, used
  return (s, time) => {
    const left = wet(s.weather, time)
    rain.visible = false
    if (!left || s.mode !== 'walk') return false
    if (!drops || Math.hypot(s.x - fromX, s.z - fromZ) > 9) {
      fromX = s.x
      fromZ = s.z
      drops = outlets(roof, floor, fromX, fromZ)
    }
    used = 0
    let active = false
    glint.opacity = Math.min(1, 5 * left) * (s.timeOfDay === 'night' ? .23 : .65)
    for (const { x, y, z, ground, fall, phase, cycle } of drops) {
      if (Math.hypot(x - s.x, z - s.z) > 30 || used + 4 > p.count) continue
      const n = time / cycle + phase, age = (n % 1) * cycle
      active = true
      // Fewer drops leave the lip as it dries. Once released, let each
      // complete its fall under gravity before breaking into two flecks.
      if (hash(x, z, Math.floor(n)) > left + age / 45) continue
      if (age < fall) {
        const top = y - 4.905 * age ** 2
        p.setXYZ(used++, x, top, z)
        p.setXYZ(used++, x, Math.min(y, top + .016 + age * .088), z)
      } else if (age < fall + .14) {
        const a = age - fall, up = ground + a * (.7 - 4.905 * a)
        for (const side of [-1, 1]) {
          p.setXYZ(used++, x + a * .54 * side, up, z + a * .34 * side)
          p.setXYZ(used++, x + (a + .028) * .54 * side, up + .009, z + (a + .028) * .34 * side)
        }
      }
    }
    rain.visible = used > 0
    g.setDrawRange(0, used)
    p.needsUpdate = true
    return active
  }
}
