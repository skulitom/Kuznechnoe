import { indoors } from './ambience.js'

export const maxPaws = 160

// Each hind paw comes down close to the print of the front paw on its side.
// Use the same half cycles as catModel, including the longer stride at a trot.
export function pawPrints(s, player, life, sand) {
  const prints = [], tracks = new Map()
  let revision = 0, time = 0, frame = 0

  function press(x, z, y, yaw, side) {
    x += Math.cos(yaw) * .062 * side
    z -= Math.sin(yaw) * .062 * side
    if (indoors(x, z) || player.waterAt?.(x, z) || (sand ? sand(x, z) !== 'sand' : player.sled?.ice(x, z))) return
    const ground = player.snowGround(x, z)
    if (Math.abs(ground - y) > .2 || Math.abs(ground - player.surface(x, z)) > (sand ? .1 : .18)) return
    if (prints.length >= maxPaws) prints.shift()
    prints.push({ x, z, yaw, side, born: time })
    revision++
  }

  function follow(c, prev) {
    const dx = c.x - prev.x, dz = c.z - prev.z, distance = Math.hypot(dx, dz)
    const end = c.cycle < prev.cycle ? c.cycle + 1 : c.cycle, span = end - prev.cycle
    // A turn in place advances the cycle. A network correction can cover
    // metres without advancing it. Neither should stamp a line of prints.
    if (c.pace < .05 || !span || distance < .15 * span || distance > .75 * span + .015 || distance > .4) return
    for (let i = Math.floor(2 * prev.cycle) + 1; i <= 2 * end; i++) {
      const t = (.5 * i - prev.cycle) / span
      press(prev.x + t * dx, prev.z + t * dz, prev.y + t * (c.y - prev.y), Math.atan2(-dx, -dz), i % 2 ? -1 : 1)
    }
  }

  function clear() {
    if (tracks.size) tracks.clear()
    if (!prints.length) return false
    prints.length = 0
    revision++
    return true
  }
  function step(dt, cats) {
    if (sand ? s.season === 3 : s.season !== 3) return clear()
    const before = revision
    time += dt
    frame++
    if (cats && s.mode === 'walk' && !s.target) for (const cat of cats) {
      if ((cat.x - s.x) ** 2 + (cat.z - s.z) ** 2 > 24 ** 2) continue
      let prev = tracks.get(cat.name)
      if (!prev) tracks.set(cat.name, prev = {})
      if (prev.frame === frame - 1) follow(cat, prev)
      prev.x = cat.x
      prev.z = cat.z
      prev.y = cat.y
      prev.cycle = cat.cycle
      prev.frame = frame
    }
    while (prints.length && time - prints[0].born >= life) {
      prints.shift()
      revision++
    }
    return before !== revision || !!prints.length && time - prints[0].born > life - 7 &&
      Math.floor(time * 6) !== Math.floor((time - dt) * 6)
  }
  return {
    prints, step, clear, ground: player.snowGround,
    replacePrints(rows) {
      clear()
      prints.push(...rows)
      revision++
    },
    get time() { return time },
    get revision() { return revision },
  }
}
