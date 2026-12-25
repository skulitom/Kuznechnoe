// Three seamless squares of ground, worked out in the background while the town is built:
// crushed stone in the first layer, in the second the soft dents that feet leave in dry
// sand, and in the third the blades of a meadow from above. Four numbers for each point:
// the slope towards x and towards z, a tone and the height. The slope catches the light, and blurs to level ground in the distance.
export const steepest = 1.6

const dice = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) | 0, (seed >>> 0) / 4294967296)

// Clouds of every size from `first` patches along a side down to single points. Each finer
// step adds `share` of the one before it. `first` and `size` are powers of two.
function clouds(size, first, share, random) {
  let n = first, field = Float32Array.from({ length: n * n }, () => random() - .5), strength = 1
  while (n < size) {
    const m = 2 * n, next = new Float32Array(m * m)
    strength *= share
    for (let y = 0; y < n; y++) {
      const row = y * n, below = ((y + 1) % n) * n
      for (let x = 0; x < n; x++) {
        const right = (x + 1) % n, a = field[row + x], b = field[row + right], c = field[below + x], d = field[below + right], at = 2 * y * m + 2 * x
        next[at] = a + strength * (random() - .5)
        next[at + 1] = (a + b) / 2 + strength * (random() - .5)
        next[at + m] = (a + c) / 2 + strength * (random() - .5)
        next[at + m + 1] = (a + b + c + d) / 4 + strength * (random() - .5)
      }
    }
    field = next
    n = m
  }
  return field
}

// Broken stones lie on top of each other, the small ones underneath. Each is cut by a few
// planes, so it has flat faces and an uneven outline. Sizes are in points of a 1024 square.
export const stoneSizes = [[21000, 3.4, 8], [3400, 8, 17], [300, 17, 31]]
function stones(size, height, tone, random) {
  const scale = size / 1024, sides = 7, ax = new Float32Array(sides), ay = new Float32Array(sides), reach = new Float32Array(sides), steep = new Float32Array(sides)
  for (const [count, small, large] of stoneSizes) for (let i = 0; i < count; i++) {
    const r = scale * (small + (large - small) * random() ** 1.8) / 2, cx = random() * size, cy = random() * size
    const turn = random() * 7, long = 1 + .55 * random(), c = Math.cos(turn), s = Math.sin(turn), n = 5 + Math.floor(random() * 3)
    let far = 0
    for (let k = 0; k < n; k++) {
      const a = turn + (k + .7 * (random() - .5)) * 2 * Math.PI / n, x = Math.cos(a), y = Math.sin(a), along = x * c + y * s
      ax[k] = x
      ay[k] = y
      reach[k] = r * (.72 + .36 * random()) * (1 + (long - 1) * along * along)
      steep[k] = .8 + 1.1 * random()
      far = Math.max(far, reach[k])
    }
    const top = r * (.52 + .3 * random()), tiltX = .5 * (random() - .5), tiltY = .5 * (random() - .5), base = scale * (small < 5 ? 2.4 * random() : .9 * random()), shade = random()
    const box = Math.ceil(1.35 * far)
    for (let j = -box; j <= box; j++) {
      // The planes leave one stretch of each row to the stone.
      const y = Math.floor(cy) + j, dy = y + .5 - cy, row = (y & size - 1) * size
      let left = -box, right = box
      for (let q = 0; q < n; q++) {
        const end = (reach[q] - ay[q] * dy) / ax[q]
        if (ax[q] > 0) right = Math.min(right, end)
        else left = Math.max(left, end)
      }
      for (let x = Math.ceil(cx + left - .5); x + .5 < cx + right; x++) {
        const dx = x + .5 - cx, at = row + (x & size - 1)
        let h = top + tiltX * dx + tiltY * dy
        for (let q = 0; q < n; q++) {
          const side = (reach[q] - ax[q] * dx - ay[q] * dy) * steep[q]
          if (side < h) h = side
        }
        if (h > 0 && h + base > height[at]) {
          height[at] = h + base
          tone[at] = shade
        }
      }
    }
  }
}

// The square of sand is five metres wide. Feet have been everywhere, so hollows of every
// size meet in soft ridges. Dry sand trickles back at once and no side stays steep.
export const dentCount = 1000
function dents(size, height, bent, random) {
  const point = 5 / size, soft = .009 / point
  for (let i = 0; i < dentCount; i++) {
    const cx = Math.floor(random() * size), cy = Math.floor(random() * size), turn = random() * 7, c = Math.cos(turn), s = Math.sin(turn)
    const long = (.08 + .16 * random() ** 1.6) / point, wide = long * (.5 + .4 * random()), deep = long * (.1 + .11 * random()), box = Math.ceil(1.35 * long), tilt = .5 * random()
    for (let j = -box; j <= box; j++) {
      const row = (cy + j & size - 1) * size
      for (let k = -box; k <= box; k++) {
        const u = (k * c + j * s) / long, v = (j * c - k * s) / wide, q = u * u + v * v
        if (q > 1.8) continue
        const at = row + (cx + k & size - 1), was = height[at], next = deep * (q * (1 + 1.1 * bent[at]) - 1 + tilt * u), gap = Math.max(0, 1 - Math.abs(was - next) / soft)
        height[at] = Math.min(was, next) - soft * gap * gap / 4
      }
    }
  }
}
// Twice as many points along each side, with the values in between.
function enlarge(size, field) {
  const m = 2 * size, next = new Float32Array(m * m)
  for (let y = 0; y < size; y++) {
    const row = y * size, below = (y + 1 & size - 1) * size
    for (let x = 0; x < size; x++) {
      const right = x + 1 & size - 1, a = field[row + x], b = field[row + right], c = field[below + x], d = field[below + right], at = 2 * y * m + 2 * x
      next[at] = 2 * a
      next[at + 1] = a + b
      next[at + m] = a + c
      next[at + m + 1] = (a + b + c + d) / 2
    }
  }
  return next
}
// The mean of each point and its neighbours, across the seams as well.
function settle(size, field) {
  const next = new Float32Array(field.length), last = size - 1
  for (let y = 0; y < size; y++) {
    const row = y * size, up = (y - 1 & last) * size, down = (y + 1 & last) * size
    for (let x = 0; x < size; x++) next[row + x] = .5 * field[row + x] + .125 * (field[row + (x - 1 & last)] + field[row + (x + 1 & last)] + field[up + x] + field[down + x])
  }
  return next
}

// The square of grass is 2.4 metres wide. Its blades come up between each other, lean over to
// every side and end in a tip. Each has a fold along the middle with one side in the light.
// One in nine is a dry one of last year, pale and lower down than the rest.
export const bladeCount = 9000
function blades(size, height, tone, random) {
  const scale = size / 1024, last = size - 1
  for (let n = 0; n < bladeCount; n++) {
    const old = n % 9 === 0, long = scale * (45 + 85 * random()), wide = scale * (1.1 + 1.5 * random() ** 2), from = 6 * random(), rise = old ? .8 + .5 * random() : 2.5 + 5.5 * random(), shade = old ? .86 + .12 * random() : .24 + .38 * random()
    let x = size * random(), y = size * random(), turn = 7 * random()
    const bend = (random() - .5) * 2.4 / long, steps = Math.ceil(1.7 * long)
    for (let k = 0; k < steps; k++) {
      const t = k / steps, c = Math.cos(turn), s = Math.sin(turn), half = wide * Math.min(1, .55 + 2 * t, 3.2 * (1 - t)), level = from + rise * Math.sin(2.3 * t) / .95
      for (let q = -Math.ceil(half); q <= Math.ceil(half); q++) {
        const off = q / half
        if (off < -1 || off > 1) continue
        const at = (Math.floor(y + q * c) & last) * size + (Math.floor(x - q * s) & last), h = level - .35 * Math.abs(off)
        if (h <= height[at]) continue
        height[at] = h
        // Light from one side: a blade that runs across it is brighter on that side of its fold.
        tone[at] = shade + (old ? .02 : .1) * Math.sign(off) * (.6 * c - .8 * s) + .06 * t
      }
      x += c * long / steps
      y += s * long / steps
      turn += bend * long / steps
    }
  }
}

// Slopes come from the neighbours on either side, across the seam as well.
function write(data, from, size, height, tone, low, high) {
  const code = v => Math.max(0, Math.min(255, Math.round(v)))
  for (let y = 0; y < size; y++) {
    const row = y * size, up = (y - 1 & size - 1) * size, down = (y + 1 & size - 1) * size
    for (let x = 0; x < size; x++) {
      const at = row + x, out = from + 4 * at
      data[out] = code(127.5 + 127.5 * (height[row + (x + 1 & size - 1)] - height[row + (x - 1 & size - 1)]) / (2 * steepest))
      data[out + 1] = code(127.5 + 127.5 * (height[down + x] - height[up + x]) / (2 * steepest))
      data[out + 2] = code(255 * tone[at])
      data[out + 3] = code(255 * (height[at] - low) / (high - low))
    }
  }
}

export function gritLayers(size) {
  const data = new Uint8Array(size * size * 12), scale = size / 1024
  const random = dice(90210)
  const height = new Float32Array(size * size), tone = new Float32Array(size * size)
  // Fines fill the gaps, and every face is a little rough.
  const dust = clouds(size, 64, .8, random)
  for (let i = 0; i < tone.length; i++) tone[i] = .42 + .22 * dust[i]
  stones(size, height, tone, random)
  for (let i = 0; i < tone.length; i++) {
    height[i] += .35 * scale * dust[i]
    tone[i] += .1 * dust[i]
  }
  write(data, 0, size, height, tone, 0, 11 * scale)
  // The dents are smooth, so half as many points are enough for them.
  const half = size / 2, pressed = new Float32Array(half * half)
  dents(half, pressed, clouds(half, 8, .55, random), random)
  const lie = settle(size, enlarge(half, settle(half, pressed)))
  const patches = clouds(size, 4, .74, random), crumbs = clouds(size, 32, .8, random)
  for (let i = 0; i < lie.length; i++) {
    lie[i] += scale * crumbs[i]
    tone[i] = .5 + .26 * patches[i]
  }
  write(data, size * size * 4, size, lie, tone, -9 * scale, 2 * scale)
  const grass = new Float32Array(size * size), sheen = new Float32Array(size * size).fill(.2)
  blades(size, grass, sheen, random)
  write(data, size * size * 8, size, grass, sheen, 0, 14)
  return { data, width: size, height: size, depth: 3 }
}
