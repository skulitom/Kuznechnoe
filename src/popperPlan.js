// A хлопушка from the upstairs till at Solnishko: a cardboard tube with a string
// at the bottom. Pull it, and confetti and paper streamers fly out of the top.
export const popperId = 'hlopushka'
export const popperPack = 6
export const smokeLasts = 1.5
export const papers = [0xe23b3b, 0xf2b632, 0x2f9e5b, 0x2f7fd1, 0xe86aa6, 0xf6f1e2, 0x8a55c0, 0xf07f2c]
export const tissue = 0x2f86d6, tissueEdge = 0x9fd0f5
// The tube from the bottom up: a gold rim, red card and a cream band with spots.
export const popperRadius = .0172, popperTall = .146
export const popperBands = [[0, .007, 0xf0b93a], [.007, .058, 0xd42b36], [.058, .062, 0xf0b93a], [.062, .102, 0xfff3d6], [.102, .106, 0xf0b93a], [.106, .139, 0xd42b36], [.139, .146, 0xf0b93a]]
// Paper leaves the tube fast, is stopped by the air within a few steps and then
// flutters down. The sum is exact for any moment, so nothing has to be kept.
export const slowing = 3.4
const { sin, cos, exp, min, max } = Math
const gone = t => (1 - exp(-slowing * t)) / slowing
// The moment when it has come so far, for a speed of 1. Beyond its reach there is none.
export const timeTo = far => -Math.log(1 - slowing * far) / slowing

// `halt` is when a wall stops it, `lands` is when it lies down, at the height
// `land`. Under a ceiling it goes no higher than `top`.
export function flakeAt(p, t, out = {}) {
  const u = min(t, p.lands), adrift = min(u, p.halt), across = gone(adrift)
  out.x = p.x + p.vx * across + p.wx * adrift
  out.z = p.z + p.vz * across + p.wz * adrift
  out.y = u >= p.lands ? p.land : max(p.land, min(p.top, p.y + (p.vy + p.fall) * gone(u) - p.fall * u))
  return out
}
// How high it gets.
export function highest(p) {
  return p.vy <= 0 ? p.y : flakeAt(p, Math.log(1 + p.vy / p.fall) / slowing, {}).y
}
// When something thrown up like this has come down to a height.
export function fallsTo({ y, vy, fall, top }, level) {
  const at = t => min(top, y + (vy + fall) * gone(t) - fall * t)
  let a = 0, b = .05
  // Skip the way up.
  while (at(b) > level && b < 12) {
    a = b
    b *= 1.4
  }
  for (let i = 0; i < 18; i++) {
    const m = (a + b) / 2
    if (at(m) > level) a = m
    else b = m
  }
  return b
}

// Where it points, for eyes that look this way: a little above the line of
// sight, and straight up for somebody who looks up.
export function aimOf({ yaw, pitch }) {
  const up = -pitch + .34 * cos(pitch) ** 2
  return { x: -sin(yaw) * cos(up), y: sin(up), z: -cos(yaw) * cos(up) }
}

export const flakes = 150, streamers = 5, links = 14
// Everything out of one tube, without anything in its way.
export function burst(from, aim, random, { indoors = false, wind = [.2, .08] } = {}) {
  // Two directions across the way it points.
  const flat = Math.hypot(aim.x, aim.z), side = flat > .01 ? [-aim.z / flat, 0, aim.x / flat] : [1, 0, 0]
  const over = [side[1] * aim.z - side[2] * aim.y, side[2] * aim.x - side[0] * aim.z, side[0] * aim.y - side[1] * aim.x]
  const [wx, wz] = indoors ? [0, 0] : wind
  const shoot = (speed, wide, turn) => {
    const a = wide * cos(turn), b = wide * sin(turn)
    return { vx: speed * (aim.x + a * side[0] + b * over[0]), vy: speed * (aim.y + a * side[1] + b * over[1]), vz: speed * (aim.z + a * side[2] + b * over[2]) }
  }
  const loose = { ...from, wx, wz, halt: Infinity, lands: Infinity, land: -Infinity, top: Infinity }
  return {
    flakes: Array.from({ length: flakes }, () => ({
      ...loose, ...shoot(3.4 + 9 * random() ** .8, .44 * Math.sqrt(random()), 6.283 * random()),
      fall: .75 + .6 * random(), size: .0105 + .005 * random(), spin: 6.283 * random(), rate: (6 + 9 * random()) * (random() < .5 ? -1 : 1), color: papers[Math.floor(random() * papers.length)],
    })),
    // The front end of a streamer is the fastest, so it uncurls on the way.
    streamers: Array.from({ length: streamers }, (_, i) => {
      const speed = 8.5 + 4.5 * random(), wide = .1 + .26 * random(), turn = 6.283 * (i + .8 * random()) / streamers, fall = .85 + .3 * random()
      return {
        side, over, color: papers[(i * 3 + Math.floor(random() * 3)) % papers.length], turns: 5 + 3 * random(), curl: .03 + .02 * random(), spin: 6.283 * random(), wide: .0065,
        links: Array.from({ length: links }, (_, j) => ({ ...loose, ...shoot(speed * (.34 + .66 * j / (links - 1)), wide * (.6 + .4 * j / (links - 1)), turn + .35 * j / links), fall })),
      }
    }),
  }
}
