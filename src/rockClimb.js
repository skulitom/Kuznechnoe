// Hands and feet on bare rock. The rock is only known by its height at every place, so a
// face is where that height rises more than a step within an arm's length. The climber
// keeps a hand's breadth away from it and goes up, down or along it, over every ledge.
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math

export const lean = 0.46, tooHigh = 0.37
const pace = { up: 1.1, down: 1.35, along: 0.85, across: 2.2 }, arm = 1.05, fine = 0.05
const fastest = 6.5

// How far ahead the rock rises above the height `y`, or nothing within reach.
export function wallAt(level, x, z, dx, dz, y, far = arm) {
  const rock = d => level(x + dx * d, z + dz * d) > y
  let d = fine
  while (!rock(d)) if ((d += fine) > far + 1e-9) return
  // Exactly, or the body would tremble in front of it.
  let near = d - fine
  for (let i = 0; i < 5; i++) {
    const middle = (near + d) / 2
    if (rock(middle)) d = middle
    else near = middle
  }
  return d
}
const begin = (dx, dz, y) => ({ dx, dz, y, gone: 0, slide: 0, sound: 2, still: 0, fall: 0, fallen: 0 })

// A face to hold on to for somebody whose hands reach up to `reach` without it.
export function rockHold({ level, stone, open }, x, z, dx, dz, feet, reach) {
  const d = wallAt(level, x, z, dx, dz, feet + tooHigh, 0.5)
  // The highest of the first half metre: a thin blade of rock counts as well.
  if (d === undefined || max(...[0.05, 0.2, 0.4].map(more => level(x + dx * (d + more), z + dz * (d + more)))) <= max(reach, feet + tooHigh)) return
  if (!stone(x + dx * (d + 0.15), z + dz * (d + 0.15)) || !open(x, z, feet)) return
  return begin(dx, dz, feet)
}

// Somebody who comes down against a face slides along it, no matter where they look.
export function rockSlide({ level }, x, z, feet, speed) {
  let a = 0, b = 0
  for (let i = 0; i < 12; i++) {
    const c = cos(i * PI / 6), s = sin(i * PI / 6)
    for (const r of [0.3, 0.7]) {
      const rise = max(-1, min(3, level(x + c * r, z + s * r) - feet))
      a += c * rise
      b += s * rise
    }
  }
  const l = hypot(a, b)
  return l < 0.2 ? undefined : { ...begin(a / l, b / l, feet), fall: max(0.5, speed) }
}

// One short step of `t` seconds. `into` and `along` are what the player asks for, from -1 to 1.
// `level` is the rock itself and `floor` what a walker can stand on, which is the same but for
// the ledges of a cliff. Returns where the body is, and 'stand' or 'off' when the climb is over.
export function climbOn(hold, { level, floor = level, stone, open }, x, z, t, into, along, { slick = false, quick = false, chance = Math.random } = {}) {
  const { dx, dz } = hold, from = [x, hold.y, z]
  const share = (slick ? 0.72 : 1) * (quick ? 1.3 : 1), size = max(1, hypot(into, along))
  let end
  // On wet or icy rock a boot shoots off now and then, and the hands catch the next hold.
  if (slick && !hold.slide && !hold.fall && hold.gone > (hold.sure ??= 1.4 + 2.2 * chance())) {
    hold.slide = 0.3 + 0.45 * chance()
    hold.gone = 0
    hold.sure = undefined
    hold.slipped = true
  }
  if (hold.fall) {
    const down = hold.fall * t
    hold.y -= down
    hold.fallen += down
    hold.fall = into > 0.2 && hold.fallen > 0.5 ? 0 : min(fastest, hold.fall + 9 * t)
  } else if (hold.slide) {
    const down = min(hold.slide, 2.6 * t)
    hold.y -= down
    hold.slide = hold.slide - down < 1e-6 ? 0 : hold.slide - down
  } else {
    // Nobody climbs higher than the rock.
    if (into < 0 || into > 0 && !(hold.over > 0)) hold.y += into / size * (into > 0 ? pace.up * (hold.lunge > 0 ? 2.6 : 1) : pace.down) * share * t
    hold.lunge = max(0, (hold.lunge ?? 0) - t)
    if (along) {
      const go = along / size * pace.along * share * t
      // Round a corner the body moves back, and into a corner it moves closer.
      for (const back of [0, 0.1, 0.2, 0.35]) {
        const u = x - dz * go - dx * back, v = z + dx * go - dz * back
        if (level(u, v) > hold.y + 0.02 || !open(u, v, hold.y)) continue
        const d = wallAt(level, u, v, dx, dz, hold.y + 0.25)
        if (d === undefined || !stone(u + dx * (d + 0.15), v + dz * (d + 0.15))) continue
        x = u
        z = v
        break
      }
      // Face the rock again.
      const side = s => wallAt(level, x - dz * s, z + dx * s, dx, dz, hold.y + 0.25)
      const a = side(-0.25), b = side(0.25)
      if (a !== undefined && b !== undefined) {
        const turn = -atan2(b - a, 0.5) * min(1, 7 * t), c = cos(turn), s = sin(turn)
        hold.dx = dx * c - dz * s
        hold.dz = dx * s + dz * c
      }
    }
  }
  // Above the edge it is a step forward on to the rock. Below it the body keeps its distance.
  const inside = level(x, z) > hold.y + 0.25, wall = inside ? 0 : wallAt(level, x, z, hold.dx, hold.dz, hold.y + 0.25)
  const gap = wall === undefined ? (into > 0 && !hold.fall ? 1 : 0) : wall - lean
  const swift = hold.fall ? 7 : inside ? 4 : pace.across, shift = max(-swift * t, min(pace.across * t, gap))
  if (abs(shift) > 1e-4) {
    const u = x + hold.dx * shift, v = z + hold.dz * shift
    if (open(u, v, hold.y)) {
      x = u
      z = v
    }
  }
  // Over the edge the feet come down on to the top. If there is none, the hands let go.
  hold.over = wall === undefined && into > 0 && !hold.fall ? (hold.over ?? 0) + abs(shift) : 0
  const ground = level(x, z), base = floor(x, z)
  if (hold.over > 0.12 && ground > hold.y - 0.6) hold.y = max(ground, hold.y - 2.5 * t)
  if (base >= hold.y - 0.02 || ground >= hold.y - 0.02 && !hold.fall && !inside) {
    hold.y = max(hold.y, min(ground, hold.y + 0.4), base)
    // Feet stand on the top and at the foot. On a ledge in between the hands hold on as well.
    const firm = ground - base < 0.12
    // Whoever goes on pushing climbs the next piece.
    if (firm && (into <= 0 || hold.slide || hold.fall || wallAt(level, x, z, hold.dx, hold.dz, ground + tooHigh, 0.45) === undefined)) end = 'stand'
  } else if (wall === undefined && !hold.fall && (into <= 0 || hold.over > 0.9)) end = 'off'
  const moved = hypot(x - from[0], hold.y - from[1], z - from[2])
  hold.gone += abs(hold.y - from[1]) + abs((z - from[2]) * dx - (x - from[0]) * dz)
  return { x, z, y: hold.y, moved, end }
}
