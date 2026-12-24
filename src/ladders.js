import { mast, galleries } from './mastPlan.js'
import { iron, landing, round, tank, tower } from './waterTowerPlan.js'

// Every fixed ladder that is drawn. `x, z` is the middle of a rung and `nx, nz` points to the side
// that it is climbed from. The rungs run from `low` to `high` above the sea, `rise` apart. A ladder
// ends at its exits: a floor at the height `y` and the place on it where the feet go.
// `base(x, z)` is the height of the ground, for plans that only know heights above it.
const line = (x, z, nx, nz, low, high, rise, width, exits) => {
  const l = Math.hypot(nx, nz)
  return { x, z, nx: nx / l, nz: nz / l, low, high, rise, width, exits }
}
function waterTower() {
  const [ax, az] = iron(0, 0), [bx, bz] = iron(0, 1), n = [bx - ax, bz - az], at = (f, r, y) => { const [x, z] = iron(f, r); return { x, z, y } }
  const low = iron(-.32, -1.57), caged = iron(.49, -1.61), wall = round(tank.lining - .16, tank.ladder), rim = round(tank.lining + .42, tank.ladder)
  return [
    line(...low, ...n, 37.2, 41.3, .32, .48, [at(.22, -1.45, landing.y)]),
    line(...caged, ...n, 39.78, 44.26, .32, .38, [at(.55, -.4, tank.floor)]),
    line(...wall, tower.x - wall[0], tower.z - wall[1], tank.rungs[0], tank.rungs[1], .32, .38, [{ x: rim[0], z: rim[1], y: tower.tank + .1 }]),
  ]
}
export function ladders(base) {
  const foot = base(mast.x, mast.z), side = mast.point(0, 1), step = mast.point(-.86, .35)
  return [
    line(mast.x, mast.z, side[0] - mast.x, side[1] - mast.z, foot + 2.57, foot + 63.474, .331, .489,
      galleries.map(({ top }) => ({ y: foot + top, x: step[0], z: step[1] }))),
    // The three of the water tower: up to the landing, through the hatch, and up the lining to the eaves.
    ...waterTower(),
    // The delivery yard of Pyaterochka, and the landing of the outside stair of Gagarina 5A. The rungs
    // there stand at the outer edge, so they are climbed from the side of the house.
    line(1328.31, -13.43, .66, -.75, 22.47, 26.21, .288, .64, [{ y: 25.91, x: 1327.62, z: -12.65 }]),
    line(953.38, -23.47, .35, -.94, 28.81, 32.65, .32, .87, [{ y: 32.18, x: 953.85, z: -24.74 }]),
    // The wing of the House of Culture. Its lowest rung hangs four metres up, too high for a jump
    // from the ground: it takes the shoulders of a friend.
    line(1066.1, -94.59, -.94, -.35, 25.19, 29.34, .297, .79, [{ y: 28.76, x: 1067.38, z: -94.11 }]),
  ]
}

const reach = 2.16, off = .36
const top = l => l.exits.length ? Math.max(...l.exits.map(e => e.y)) : l.high
// Hands and boots on the rungs. The same state as on a wall, so the view, the sounds and what
// friends see need nothing new.
export function rungs(list) {
  const local = (l, x, z) => [(x - l.x) * l.nz - (z - l.z) * l.nx, (x - l.x) * l.nx + (z - l.z) * l.nz]
  // The ladder that somebody at x, y, z can take hold of. dx, dz is where they push, if anywhere.
  function at(x, y, z, dx = 0, dz = 0, wide = .45, deep = .95) {
    for (const l of list) {
      const [u, w] = local(l, x, z)
      if (Math.abs(u) > wide || w < -.2 || w > deep || y + reach < l.low || y > top(l) - .1) continue
      if ((dx || dz) && dx * l.nx + dz * l.nz > -.5) continue
      return l
    }
  }
  // Hand over hand: the left hand takes every second rung and the right one those between, and the
  // boots go the other way round. This is the rung of a limb nearest to the height y.
  const odd = limb => (limb.side > 0) === limb.hand ? 1 : 0
  const rung = (l, limb, y) => {
    const last = Math.round((l.high - l.low) / l.rise), k = odd(limb)
    return l.low + l.rise * Math.max(0, Math.min(last, k + 2 * Math.round(((y - l.low) / l.rise - k) / 2)))
  }
  function put(limb, l, y, time) {
    limb.fx = limb.x; limb.fy = limb.y; limb.fz = limb.z
    limb.bx = limb.ax; limb.by = limb.ay; limb.bz = limb.az
    const s = limb.side * Math.min(.17, .5 * l.width - .05), d = limb.hand ? .02 : .03
    limb.x = l.x + l.nz * s + l.nx * d
    limb.y = y + (limb.hand ? .012 : .014)
    limb.z = l.z - l.nx * s + l.nz * d
    limb.ax = l.nx; limb.ay = 0; limb.az = l.nz
    limb.left = limb.bare
    limb.t = 0
    limb.time = time
  }
  function begin(l, y) {
    y = Math.min(top(l) - 1, Math.max(y, l.low - reach + .1))
    const c = { ladder: l, x: l.x + l.nx * off, y, z: l.z + l.nz * off, nx: l.nx, nz: l.nz, turn: 0, turning: 0, vu: 0, vv: 0, lean: 0,
      hold: 1, foot: 1, stuck: 0, age: 0, slipped: 0, stood: false, sway: 0, caught: null }
    c.limbs = [-1, 1, -1, 1].map((side, i) => ({ side, hand: i < 2, pole: true, x: c.x + l.nz * side * .25, y: y + (i < 2 ? 1.2 : .05), z: c.z - l.nx * side * .25,
      fx: 0, fy: 0, fz: 0, ax: l.nx, ay: 0, az: l.nz, bx: l.nx, by: 0, bz: l.nz, q: 1, kind: 0, bare: false, left: true, t: 1, time: .16 }))
    for (const limb of c.limbs) put(limb, l, rung(l, limb, y + want(limb)), .16)
    return c
  }
  // Hands hold on at the height of the chin, and a boot steps up as high as the other knee.
  const want = limb => limb.hand ? 1.5 : .28
  function advance(c, t, side, lift, hurry, arms, floorAt) {
    const l = c.ladder
    c.age += t
    // Whoever has just stepped into a hatch still holds the key that led there.
    if (c.wait && lift > .1) lift = 0
    else c.wait = false
    c.caught = null
    c.turning = 0
    for (const limb of c.limbs) if (limb.t < 1) {
      limb.t = Math.min(1, limb.t + t / limb.time)
      if (limb.t === 1) c.caught = limb
    }
    const pace = (hurry ? 1.7 : .95) * (.55 + .45 * Math.min(1, arms / .25)) * (lift < 0 ? 1.25 : 1)
    c.vv += (Math.abs(lift) > .1 ? lift * pace - c.vv : -c.vv) * (1 - Math.exp(-12 * t))
    if (Math.abs(c.vv) < .01 && !lift) c.vv = 0
    const up = top(l)
    c.y = Math.min(up - 1, c.y + c.vv * t)
    for (const limb of c.limbs) {
      const y = rung(l, limb, c.y + want(limb)), partner = c.limbs[c.limbs.indexOf(limb) ^ 1]
      if (limb.t === 1 && partner.t === 1 && Math.abs(y + .012 - limb.y) > .8 * l.rise) put(limb, l, y, Math.min(.26, .8 * l.rise / (Math.abs(c.vv) + .15)))
    }
    const under = floorAt(c.x, c.z, c.y + .3)
    c.stood = c.y <= under + .03
    if (c.stood) {
      c.y = Math.max(c.y, under)
      if (lift < -.1) return { stand: true }
    }
    // Below the last rung only the hands are left.
    if (c.y < l.low - reach + .05) return { off: true }
    for (const e of l.exits) {
      const more = e.y - c.y
      if (e.y === up || Math.abs(side) > .5 && Math.abs(lift) < .5 ? more < 1.36 && more > -.4 && (lift > .1 || Math.abs(side) > .5) : false) return { over: { x: e.x, z: e.z, top: e.y, ladder: true } }
    }
  }
  // From the floor that a ladder leads to, back on to its rungs.
  function down(x, y, z) {
    const l = list.find(l => l.exits.some(e => Math.abs(e.y - y) < .35 && Math.min(Math.hypot(e.x - x, e.z - z), Math.hypot(l.x + l.nx * off - x, l.z + l.nz * off - z)) < 1.1))
    return l && begin(l, y - 1.05)
  }
  return { at, begin, advance, down }
}
