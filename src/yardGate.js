import { panelHeight, site } from './allotmentPlan.js'

// A field gate between two existing posts on the shed lane south of
// Novostroyek 4. Positive local depth faces the lane.
export const gateRun = [1252, 195, 1256, 215]
const [ax, az, bx, bz] = gateRun
const run = site((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az), .115, Math.atan2(bz - az, bx - ax))
const panel = 6, span = run.w / Math.ceil(run.w / 2.327), left = span * panel - run.w / 2
const [x, z] = run.point(left + span / 2, 0), width = span - .18
const [hx, hz] = run.point(left + .09, 0)
const c = Math.cos(run.a), n = Math.sin(run.a), turn = Math.PI / 2
const bottom = .22, top = panelHeight(42), latch = width - .13, grip = .88

// Split only the collision and map outlines. The painter still visits the
// original run once, including the original post spacing and random draws.
export function splitGate(f) {
  if (Math.abs(f.x - run.x) > .001 || Math.abs(f.z - run.z) > .001 || Math.abs(f.w - run.w) > .001) return f
  const gateFence = { ...f, gatePanel: panel }
  return [[-run.w / 2, left], [left + span, run.w / 2]].map(([a, b]) => ({
    ...site(...f.point((a + b) / 2, 0), b - a, f.d, f.a), i: f.i, gateFence,
  }))
}

const point = (u, v) => run.point(left + span / 2 + u, v)
const near = (X, Z) => Math.hypot(X - x, Z - z)
// Leave the full swing and a step on either side of the threshold clear.
function passage(X, Z, spread) {
  const dx = X - x, dz = Z - z
  return Math.abs(dx) < 5 && Math.abs(dz) < 5 &&
    Math.abs(dx * c + dz * n) < width / 2 + spread &&
    Math.abs(dz * c - dx * n) < width + .45 + spread
}
const outward = (X, Z) => (Z - hz) * c - (X - hx) * n < 0
const level = terrain => terrain?.(x, z) ?? 0
const smooth = t => t * t * (3 - 2 * t)
const angle = t => turn * smooth(Math.max(0, (t - .12) / .88))
const side = s => s.yardGateClosingFrom ?? s.yardGateOut
const moving = s => s.yardGateClosingFrom != null || (s.yardGateSwing || 0) !== +!!s.yardGateOpen
const rotation = s => run.a + (side(s) ? 1 : -1) * angle(s.yardGateSwing || 0)
function handle(s, terrain) {
  const a = rotation(s)
  return { x: hx + latch * Math.cos(a), y: level(terrain) + grip, z: hz + latch * Math.sin(a) }
}

// Closest distance to a finite leaf, including the ends. With a range of
// angles this checks the whole swept area, even for reduced-motion turns.
function distance(X, Z, out, lo, hi) {
  const dx = X - hx, dz = Z - hz, u = dx * c + dz * n, v = (dz * c - dx * n) * (out ? 1 : -1)
  const a = lo === hi ? lo : Math.max(lo, Math.min(hi, Math.atan2(v, u)))
  const cs = Math.cos(a), sn = Math.sin(a)
  const t = Math.max(0, Math.min(width, u * cs + v * sn))
  return Math.hypot(u - t * cs, v - t * sn)
}

// A moving leaf must leave as much room as a stationary one.
const body = .42, halfDepth = .04, room = body + halfDepth
function blocked(X, Z, s, clearance, terrain, radius = body) {
  if (Math.abs(X - hx) > 3 || Math.abs(Z - hz) > 3) return false
  const a = angle(s.yardGateSwing || 0)
  if (distance(X, Z, side(s), a, a) >= radius + halfDepth) return false
  const y = clearance - level(terrain)
  return y < top && (radius > .1 || y >= bottom)
}

function clear(open, out, others = []) {
  return !others.some(p => distance(p.x, p.z, out, 0, turn) < room)
}

// The host can check another player's request without their camera.
function valid(s, open, out, others) {
  if (typeof open !== 'boolean' || typeof out !== 'boolean' || open === !!s.yardGateOpen) return false
  if (out !== (open ? outward(s.x, s.z) : !!s.yardGateOut)) return false
  const a = open ? 0 : turn
  return distance(s.x, s.z, out, a, a) <= 2.45 &&
    distance(s.x, s.z, out, 0, turn) >= room && clear(open, out, others)
}

function action(s, eyeY, terrain) {
  if (s.mode !== 'walk' || s.target || s.jump || s.seat || s.wave || s.binoculars || near(s.x, s.z) > 5) return
  const open = !!s.yardGateOpen, out = open ? !!s.yardGateOut : outward(s.x, s.z)
  if (moving(s) || !valid(s, !open, out)) return
  // Aim at the moving panel anywhere between the latch and the hinges.
  // At a grazing angle the latch is easier to reach than the plane.
  const a = rotation(s), ux = Math.cos(a), uz = Math.sin(a)
  const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), cross = fx * uz - fz * ux
  const along = Math.abs(cross) < .05 ? latch : (fx * (s.z - hz) - fz * (s.x - hx)) / cross
  const u = Math.max(.08, Math.min(latch, along)), X = hx + u * ux, Z = hz + u * uz
  const dx = X - s.x, dz = Z - s.z, away = Math.hypot(dx, dz)
  const base = level(terrain), eye = eyeY ?? base + 1.77, pitch = s.pitch || 0
  const y = Math.max(base + bottom, Math.min(base + top, eye - away * Math.tan(pitch)))
  if (Math.hypot(away, y - eye) > 2.65) return
  const off = Math.hypot(Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz), Math.atan2(eye - y, away) - pitch)
  if (off < .28) return { act: 'gate', at: { x: X, y, z: Z }, off, open, out }
}

// A guest can still be in the doorway when the host reopens the gate
// from the other side. Share the destination straight away, but finish
// closing on the original side before starting the second turn.
function move(s, open, out, settle = false) {
  const from = side(s)
  if (open || settle) s.yardGateOut = out
  s.yardGateOpen = open
  s.yardGateClosingFrom = !settle && s.yardGateSwing > 0 && from !== s.yardGateOut ? from : undefined
  if (settle) s.yardGateSwing = +open
}

function use(s, others, terrain, eyeY) {
  const what = action(s, eyeY, terrain)
  if (!what || !valid(s, !what.open, what.out, others)) return false
  move(s, !what.open, what.out)
  return true
}

function advance(s, dt, reduced, others = []) {
  const old = s.yardGateSwing || 0, target = s.yardGateClosingFrom != null ? 0 : +!!s.yardGateOpen
  if (old === target) return false
  const next = reduced ? target : old + Math.sign(target - old) * Math.min(dt * 1.4, Math.abs(target - old))
  const lo = angle(Math.min(old, next)), hi = angle(Math.max(old, next))
  const stops = p => distance(p.x, p.z, side(s), lo, hi) < room
  if (stops(s) || others.some(stops)) return false
  s.yardGateSwing = next
  if (!next) s.yardGateClosingFrom = undefined
  return true
}

export const yardGate = {
  x, z, hx, hz, width, bottom, top, latch, grip, point, level, rotation, handle, near, outward,
  clear, valid, action, move, moving, use, advance, blocked, passage,
}
