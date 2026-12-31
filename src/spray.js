import { eyeHeight } from './walk.js'
import { canRest, valveTime, cans, canIds, canTall, aimedAt, dabAlpha, dabRadius, nozzles, packetDabs, paintLog, readPaint, sprayReach, writePaint } from './sprayPlan.js'
import { cast, within } from './surfaces.js'

const flow = 400 // dabs in a second, enough for a thin line drawn quickly
const burst = 30 // dabs in one frame
const spacing = .34 // of the radius, from one dab to the next
const soak = 8 // dabs in one place before the paint is opaque
const steady = .024 // seconds for the line to catch up with the hand
const near = 45 // metres within which paint from friends is laid
const room = sprayReach + 1.2

const { hypot, min, max, sin, cos } = Math
// Part of the way from one line of sight to another, by the shorter turn.
const between = (a, b, f) => ({
  x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f,
  yaw: a.yaw + Math.atan2(sin(b.yaw - a.yaw), cos(b.yaw - a.yaw)) * f, pitch: a.pitch + (b.pitch - a.pitch) * f,
})
const apart = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)

// Holding the button paints along the line of sight. The paint is not stored and
// lasts until the page is reloaded.
export function sprayPaint({ s, player, view, surfaces, found, bag, blocked = () => false, needed = () => false }) {
  const log = paintLog()
  let set, centre, revision, moving, age = 0
  let stroke = null, tokens = 0, soaked = 0, pressed = false
  let nozzle = 1, shown = null
  let batch = [], held = 0
  const waiting = []

  const eye = () => player.surface(s.x, s.z) + eyeHeight(s) + s.jump
  const line = () => ({ x: s.x, y: eye(), z: s.z, yaw: s.yaw, pitch: s.pitch })
  const free = () => s.mode === 'walk' && !s.wave && !s.swimming && !s.seat && !s.binoculars && !player.climbing && !blocked()
  // The whole square returned by around() must fit in the measured circle.
  const ready = () => surfaces.measured(s.x, s.z, room * Math.SQRT2)

  // Keep the faces around the walker, and search those for every droplet.
  function around(x, y, z) {
    if (!set || revision !== surfaces.revision || age > .5 || hypot(x - centre.x, y - centre.y, z - centre.z) > .45) {
      set = surfaces.layers(x - room, y - room, z - room, x + room, y + room, z + room)
      revision = surfaces.revision
      moving = null
      centre = { x, y, z }
      age = 0
    }
    moving ??= set.moving()
    return set.fixed
  }
  function trace(x, y, z, dx, dy, dz, reach) {
    const a = x + dx * reach, b = y + dy * reach, e = z + dz * reach
    const path = within(around(x, y, z), min(x, a), min(y, b), min(z, e), max(x, a), max(y, b), max(z, e))
    const hit = cast(path, x, y, z, dx, dy, dz, reach)
    return cast(moving, x, y, z, dx, dy, dz, hit?.distance ?? reach) ?? hit
  }
  function look({ x, y, z, yaw, pitch }, reach = sprayReach) {
    const c = cos(pitch), dx = -sin(yaw) * c, dy = -sin(pitch), dz = -cos(yaw) * c
    const hit = trace(x, y, z, dx, dy, dz, reach)
    // The bed of a lake can be seen through the water but not painted.
    if (hit && player.waterAt(hit.x, hit.z)?.level > hit.y + .02) return
    return hit
  }
  // Only one can of each colour fits. A pickup or a refused gift can
  // arrive between seeing the prompt and reaching for the can.
  const available = id => !found.has(id) && !bag?.cans.has(id) && !bag?.incoming.has(id)
  function target() {
    if (!free() || !ready()) return
    const y = eye()
    for (const { id } of cans) {
      if (!available(id)) continue
      const p = view.place(id)
      if (!aimedAt(s, y, p)) continue
      const dx = p.x - s.x, dy = p.y + canTall / 2 - y, dz = p.z - s.z, d = hypot(dx, dy, dz)
      if (!trace(s.x, y, s.z, dx / d, dy / d, dz / d, d - .06)) return id
    }
  }
  function take(id) {
    found.add(id)
    view.take(id)
  }

  function find(id) {
    if (!available(id)) return false
    bag.cans.add(id)
    take(id)
    return true
  }

  // Back in its hiding place.
  function bring(id) {
    if (found.delete(id)) view.bring(id)
  }

  function lay(dab, faces) {
    const { x, y, z, r } = dab, d = r * 1.8
    view.paint.lay(within(faces, x - d, y - d, z - d, x + d, y + d, z + d), dab, dabAlpha(r))
  }
  function send() {
    if (batch.length) log.add(writePaint(1 + Math.floor(Math.random() * (36 ** 8 - 1)), batch[0].color, batch))
    batch = []
    held = 0
  }
  function emit(hit) {
    const { x, y, z, nx, ny, nz, distance } = hit
    // The first few dabs swell to the full width, so a line starts rounded.
    const dab = { x, y, z, nx, ny, nz, r: dabRadius(distance, nozzle) * stroke.swell, color: canIds.indexOf(stroke.can) }
    stroke.swell = min(1, stroke.swell + .08)
    lay(dab, set.fixed)
    batch.push(dab)
    if (batch.length === packetDabs) send()
  }
  // Lay a curve from the end of the line towards a new point. The last corner
  // pulls it round, so quick turns stay smooth at any frame rate.
  function follow(corner, end, hit, distance) {
    const from = stroke.end, d = distance ?? sprayReach
    const turn = (a, b) => hypot(Math.atan2(sin(b.yaw - a.yaw), cos(b.yaw - a.yaw)), b.pitch - a.pitch) * d + apart(a, b)
    // On ground seen at a low angle a small turn covers a long way. A jump to
    // something further off is not a line at all.
    const moved = hit && stroke.hit ? apart(hit, stroke.hit) : 0
    const length = max(turn(from, corner) + turn(corner, end), moved < 2 ? moved : 0)
    const steps = max(1, min(Math.floor(tokens), Math.ceil(length / (spacing * dabRadius(d, nozzle)))))
    for (let i = 1; i <= steps; i++) {
      const f = i / steps, point = look(between(between(from, corner, f), between(corner, end, f), f))
      if (point?.holds) emit(point)
    }
    tokens = max(0, tokens - steps)
    stroke.end = end
  }
  function paint(dt) {
    const now = line()
    tokens = min(burst, tokens + flow * dt)
    if (!stroke) {
      const hit = look(now)
      s.spraying = hit?.distance ?? sprayReach
      stroke = { can: s.can, aim: now, corner: now, end: now, hit, swell: .7 }
      if (hit?.holds) emit(hit)
      return
    }
    // Small shakes of the hand are evened out.
    const aim = stroke.aim = between(stroke.aim, now, 1 - Math.exp(-dt / steady))
    const hit = look(aim)
    s.spraying = hit?.distance ?? sprayReach
    const gap = spacing * dabRadius(s.spraying, nozzle)
    const still = hit && stroke.hit ? apart(hit, stroke.hit) < gap : !hit && !stroke.hit
    if (still) {
      if (stroke.end !== stroke.corner) follow(stroke.corner, stroke.corner, hit, hit?.distance)
      if (!hit?.holds || soaked >= soak || (soaked += dt * 18) % 1 >= dt * 18) return
      return emit(hit)
    }
    soaked = 0
    follow(stroke.corner, between(stroke.corner, aim, .5), hit, hit?.distance)
    stroke.corner = aim
    stroke.hit = hit
  }
  function release() {
    // Finish the line where the hand stopped.
    if (stroke && s.can === stroke.can && free() && ready()) {
      moving = null
      const now = line(), hit = look(now)
      if (!hit || !stroke.hit || apart(hit, stroke.hit) > spacing * dabRadius(hit.distance, nozzle) || stroke.end !== stroke.corner)
        follow(stroke.corner, now, hit, hit?.distance)
    }
    // Preserve the brief plume for a tap between frames. Never use it
    // to lay paint or to extend a stroke on the wire.
    if (s.valveAge < valveTime && s.spraying) s.sprayPuff = s.spraying
    pressed = false
    stroke = null
    s.spraying = 0
    send()
  }

  // Paint from friends arrives anywhere in town. Lay it once we are close.
  function receive(text, from) {
    const dabs = readPaint(text)
    if (!dabs || !log.add(text, from)) return false
    waiting.push(dabs)
    return true
  }
  const close = ([{ x, z }]) => hypot(x - s.x, z - s.z) < near
  function catchUp() {
    const end = performance.now() + 3
    let changed = false
    for (let i = 0; i < waiting.length && performance.now() < end; i++) {
      const dabs = waiting[i]
      if (!close(dabs)) continue
      const box = [0, 1].map(k => ['x', 'y', 'z'].map(axis =>
        Math[k ? 'max' : 'min'](...dabs.map(d => d[axis] + (k ? 1.8 : -1.8) * d.r))))
      const faces = surfaces.collect(...box[0], ...box[1])
      for (const dab of dabs) lay(dab, faces)
      waiting.splice(i--, 1)
      changed = true
    }
    return changed
  }

  // A can that comes to hand gets a shake.
  function shake(dt) {
    if (s.can !== shown) {
      if (pressed) release()
      shown = s.can
      s.canAge = -canRest
      s.sprayPuff = 0
      s.valveAge = valveTime
      s.capDial = s.nozzle = nozzle
      s.capReach = 0
    } else if (!s.can || s.canAge > 1) return false
    s.canAge += dt
    return true
  }
  // The width in use changes immediately. The other hand turns the
  // collar to meet it, even if the wheel changes direction partway.
  function adjust(dt) {
    const tap = s.valveAge < valveTime
    if (tap) {
      s.valveAge += dt
      if (s.valveAge >= valveTime) s.sprayPuff = 0
    }
    if (s.capDial === nozzle && !s.capReach) return tap
    if (s.capDial === nozzle) s.capReach = max(0, s.capReach - dt / (pressed || s.sprayPuff ? .09 : .19))
    else if (s.canAge > .1) {
      const toCap = (1 - s.capReach) * .13
      s.capReach = min(1, s.capReach + dt / .13)
      const by = max(0, dt - toCap) / .105
      s.capDial += max(-by, min(by, nozzle - s.capDial))
    }
    return true
  }
  let refreshed = 0
  function step(dt) {
    // Share the moving faces between all the dabs made in this frame.
    moving = null
    age += dt
    if (s.mode !== 'walk') {
      if (pressed || s.spraying) release()
      return false
    }
    // Throws and friends' paint can land further away. Finding or using
    // a can only needs the same neighbourhood as the walker's hands.
    const far = s.cracker || needed() || waiting.some(close)
    const wanted = far || s.can || cans.some(c => !found.has(c.id) && hypot(c.spot[0] - s.x, c.spot[1] - s.z) < 30)
    let changed = false
    if (wanted) {
      const was = ready()
      if (far) surfaces.prepare()
      else if (!was) surfaces.prepareNear(s.x, s.z)
      // Prompts and hints can appear once the search is ready.
      if (ready() !== was) changed = true
      if (far && (refreshed += dt) > 2) {
        refreshed = 0
        surfaces.refresh()
      }
    } else set = null
    const extend = Number(!!s.spraying)
    if (Math.abs(extend - (s.canReach || 0)) > .002) {
      s.canReach = (s.canReach || 0) + (extend - (s.canReach || 0)) * (1 - Math.exp(-20 * dt))
      changed = true
    }
    if (shake(dt)) changed = true
    if (s.can && adjust(dt)) changed = true
    if (!ready()) return changed
    if (pressed && (!s.can || !free())) release()
    if (pressed) {
      paint(dt)
      if ((held += dt) > .25) send()
      changed = true
    }
    return waiting.length && surfaces.ready && catchUp() || changed
  }
  return {
    target, find, take, bring, step, release, receive,
    next: (link, own) => log.next(link, own),
    // A quick tap still leaves one dab.
    press() {
      if (!s.can || !free()) return false
      moving = null
      shake(0)
      pressed = true
      s.capDial = nozzle
      s.sprayPuff = 0
      s.valveAge = 0
      tokens = 2
      soaked = 0
      stroke = null
      if (ready()) paint(0)
      return true
    },
    aim: () => s.can && free() && ready() ? look(line()) : null,
    // Step through the caps, or round and round without a direction.
    change(by) {
      const next = by ? max(0, min(nozzles.length - 1, nozzle + by)) : (nozzle + 1) % nozzles.length
      if (next === nozzle) return false
      if (s.can) shake(0)
      s.nozzle = nozzle = next
      if (pressed) s.capDial = next
      return true
    },
    get nozzle() { return nozzle },
    // How wide the solid part of the line looks from here, as an angle.
    // Half the width of a line, as an angle. Without a surface, at arm's length.
    spread: hit => .5 * dabRadius(hit?.distance ?? sprayReach, nozzle) / (hit?.distance ?? sprayReach),
    status: () => ({
      found: [...found], held: s.can ?? null, spraying: !!s.spraying, pickup: target() ?? null, line: nozzles[nozzle].name[1],
      dabs: view.paint.dabs, faces: view.paint.faces, waiting: waiting.length, ready: ready(),
    }),
  }
}
