import * as T from 'three'

// Sprays grow from the bottom centre. Leave a gutter for filtered edges.
export const tile = {
  mat: 0,
  pink: 1,
  white: 2,
  divided: 3,
  cream: 4,
  grass: 5,
  fern: 6,
  herb: 7,
  birch: 8,
  willow: 9,
  needles: 10,
  candle: 11,
  bareBirch: 12,
  bareWillow: 13,
  leaves: 14,
  spent: 15,
  heather: 16,
  lingon: 17,
  lichen: 18,
  horsetail: 19,
  lily: 20,
  bells: 21,
  fruit: 22,
  fir: 23,
}
export const atlasRows = 6

const { sin, cos, PI } = Math
function stroke(g, colour, width, x, y, u, v) {
  g.strokeStyle = colour
  g.lineWidth = width
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(u, v)
  g.stroke()
}

function oval(g, colour, x, y, w, h, a = 0) {
  g.fillStyle = colour
  g.beginPath()
  g.ellipse(x, y, w, h, a, 0, 2 * PI)
  g.fill()
}

// Tall fireweed at a meadow edge. A flower spike opens from the bottom
// upwards, leaving pale filaments and dark buds above the open petals.
export function fireweed(g, rand) {
  const heads = []
  for (let i = 0; i < 6; i++) {
    const x = 45 + 79 * i + rand() * 19
    const bottom = 174 + rand() * 164
    const y = [121, 60, 146, 18, 82, 129][i] + rand() * 32
    const lean = (x - bottom) / (506 - y)
    const stem = t => x - lean * t
    stroke(g, '#795038', 3.1, bottom, 506, x, y)
    for (let j = 0; j < 17; j++) {
      const t = 108 + j * (365 - y) / 17
      const side = j % 2 ? 1 : -1
      const length = (19 + 27 * rand()) * (.61 + j / 22)
      oval(g, j % 3 ? '#607e33' : '#90a84c', stem(t) + side * length * .7, y + t - length * .55,
        length, 3 + 2 * rand(), -side * (.42 + .5 * rand()))
    }
    for (let j = 0; j < 18; j++) {
      const t = 6 * j
      const a = stem(t) + (j % 2 ? 1 : -1) * (3 + j * .76) * (.34 + .65 * rand())
      const b = y + t + rand() * 4
      stroke(g, '#c74c77', 1.95, stem(t + 9), y + t + 9, a, b)
      if (j < 5) oval(g, '#b94c74', a, b, 2, 4, lean)
      else {
        const colour = ['#e04592', '#f681b5', '#ac296f', '#f3a3ca'][Math.floor(rand() * 4)]
        for (let k = 0; k < 4; k++) {
          const angle = j + k * PI / 2
          oval(g, colour, a + 3.5 * cos(angle), b + 3.5 * sin(angle), 4, 2.9, angle)
        }
        oval(g, '#fff3d2', a, b, 1.65, 1.7)
        if (j % 4 === 3) heads.push([a, b])
      }
    }
  }
  return heads
}

// A branching bilberry spray for the undergrowth, only leaves and twigs.
export function bilberry(g, rand) {
  // Many thin green stems that fork, with small leaves all the way up.
  const greens = ['#3f6a2b', '#56843a', '#6f9a41', '#4a7634', '#83a84c']
  const leaf = (x, y, a, w) => {
    oval(g, greens[Math.floor(rand() * 5)], x + sin(a) * w, y - cos(a) * w, w * .52, w, a)
    stroke(g, '#93b45f', .9, x, y, x + sin(a) * w * 1.5, y - cos(a) * w * 1.5)
  }
  function shoot(x, y, a, length, thick, fork) {
    const n = Math.round(length / 13)
    for (let i = 1; i <= n; i++) {
      a += (rand() - .5) * .3 - a * .04
      const u = x + sin(a) * length / n, v = y - cos(a) * length / n
      stroke(g, '#66702f', thick * (1.1 - .6 * i / n), x, y, u, v)
      if (i > 1 || !fork) for (const side of [-1, 1]) leaf(u, v, a + side * (.6 + .7 * rand()), 5.5 + 3.4 * rand())
      if (fork && i > 1 && i < n && i % 2 === 0) shoot(u, v, a + (i % 4 ? 1 : -1) * (.5 + .35 * rand()), length * (.34 + .18 * rand()), thick * .6, false)
      x = u
      y = v
    }
    leaf(x, y, a, 8)
  }
  for (let j = -3; j <= 3; j++) shoot(128 + 5 * j, 254, .2 * j + .1 * (rand() - .5), 212 - 13 * Math.abs(j) - 30 * rand(), 3, true)
}

// The same lobed frond is used in the shade beneath mature trees. Its leaflets
// almost touch and are cut in their turn, longest a third of the way up.
export function frond(g) {
  stroke(g, '#a9bf6a', 2.5, 128, 254, 128, 6)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 25; i++) {
      const t = Math.max(0, (i + .3 * side) / 25)
      const len = 100 * Math.min(1, .5 + 1.7 * t) * (1 - t ** 1.9) ** .85 * (.95 + .05 * sin(i * 23)) + 3
      g.save()
      g.translate(128, 226 - t * 219)
      g.rotate(side * (1.44 - .62 * t))
      const wide = 5.2 - 2.9 * t, light = 37 + 11 * t + 4 * sin(i * 13), cuts = Math.max(3, Math.round(len / 6))
      // One narrow leaflet, with teeth that hardly stand out of it.
      g.fillStyle = 'hsl(108 34% ' + light + '%)'
      g.beginPath()
      g.moveTo(0, 0)
      for (const way of [-1, 1]) for (let k = 0; k <= cuts; k++) {
        const u = way < 0 ? k / cuts : 1 - k / cuts, reach = wide * (1 - u ** 2.2) ** .8
        g.lineTo(way * reach * .8, -u * len + 1.5)
        g.lineTo(way * reach * 1.12, -u * len - 1.6)
      }
      g.fill()
      stroke(g, 'hsl(84 36% ' + (light + 14) + '%)', 1.1, 0, 0, 0, -len * .94)
      g.restore()
    }
  }
}

export function plantAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256 * atlasRows
  const g = canvas.getContext('2d', { willReadFrequently: true })
  let seed = 1483
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  g.lineCap = 'round'
  // Where the flowers are in each picture: across from -1 to 1, and up from 0 to 1.
  const heads = {}
  const flower = (id, x, y) => (heads[id] ??= []).push([x / 128 - 1, 1 - y / 256])
  function paint(id, draw) {
    g.save()
    g.translate((id % 4) * 256, Math.floor(id / 4) * 256)
    g.beginPath()
    g.rect(3, 3, 250, 250)
    g.clip()
    draw()
    g.restore()
  }
  function clover(x, y, r) {
    g.save()
    g.translate(x, y)
    g.rotate(rand() * 6.28)
    for (let j = 0; j < 3; j++) {
      g.rotate(2.094)
      const l = r * (0.8 + rand() * 0.2)
      oval(g, '#142d1ab5', 0.5, -l + 1, l * 0.82, l * 1.06)
      oval(g, 'hsl(' + (96 + 43 * rand()) + ' 35% ' + (27 + 18 * rand()) + '%)', 0, -l, l * 0.77, l)
      for (const side of [-1, 1]) stroke(g, '#d6f6ad60', l * 0.14, 0, -l * 1.28, side * l * 0.6, -0.92 * l)
      stroke(g, '#e5efb94b', 0.72, 0, 0, 0, -l * 1.84)
    }
    g.restore()
  }
  paint(tile.mat, () => {
    for (let j = 0; j < 93; j++) {
      const r = 94 * Math.sqrt(rand()),
        a = rand() * 6.28
      const x = 128 + r * cos(a),
        y = 128 + r * sin(a)
      stroke(g, '#597d32', 1.6, x, y, (x + 128) * 0.5, (y + 128) * 0.5)
      clover(x, y, 8 + rand() * 10)
    }
  })
  // Keep the same stems under budding, flowering and spent clover.
  const clump = Array.from({ length: 9 }, (_, j) => [38 + j * 22, 32 + rand() * 104, 93 + rand() * 70])
  for (const id of [tile.pink, tile.white, tile.leaves, tile.spent])
    paint(id, () => {
      for (const [i, [x, y, foot]] of clump.entries()) {
        stroke(g, '#799148', 2, foot, 255, x, y)
        for (const f of [0.32, 0.64, 1]) clover(foot + (x - foot) * f, 255 + (y - 255) * f, 10 + 5 * rand())
        if (i % 4 !== 1 || id === tile.leaves) continue
        flower(id, x, y - 16)
        const hues =
          id === tile.spent
            ? ['#71483a', '#b0855b', '#d3af78']
            : id === tile.white
              ? ['#b1a889', '#f2eacc', '#fffef3']
              : ['#973359', '#de6597', '#ffbdd6']
        for (let k = 0; k < 52; k++) {
          const a = 2.4 * k,
            r = Math.sqrt(k / 52)
          oval(
            g,
            hues[Math.max(0, Math.min(2, Math.round(1 - r * sin(a) + 0.41 * cos(7 * k))))],
            x + 11 * r * cos(a),
            y - 9 + 13 * r * sin(a),
            2.6,
            4,
            r * cos(a),
          )
        }
      }
    })
  // Long, deeply divided leaves around a reddish central rib.
  function divided(x, y, scale, angle) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.scale(scale, scale)
    for (let j = 0; j < 6; j++) {
      const t = j / 6
      for (const s of [-1, 1]) {
        const len = 120 * (1 - t * 0.83)
        const a = s * (1.05 - t * 0.55)
        const base = -36 - t * 193 + s * 2
        const dx = sin(a) * len,
          dy = -cos(a) * len
        oval(g, j % 2 ? '#548050' : '#659265', dx * 0.5, base + dy * 0.5, 7.7 - t * 5, len * 0.53, a)
        for (const f of [0.31, 0.58]) oval(g, '#638d5e', dx * f, base + dy * f - 10, 5, len * 0.21, a * 0.37)
        stroke(g, '#9bb785', 1.6, 0, base, dx, base + dy)
      }
    }
    stroke(g, '#a8bc8a', 3, 0, 0, 0, -232)
    oval(g, '#7c9f62', 0, -210, 6, 39)
    g.restore()
  }
  paint(tile.divided, () => divided(128, 254, 1, 0))
  paint(tile.herb, () => {
    stroke(g, '#6d3e3e', 4, 128, 254, 128, 31)
    for (let j = 0; j < 12; j++)
      divided(128, 241 - 17 * j, 0.39 - 0.023 * j, (j % 2 ? 1 : -1) * (1.35 - 0.094 * j))
  })
  paint(tile.fern, () => frond(g))
  for (const id of [tile.cream, tile.grass])
    paint(id, () => {
      const grass = id === tile.grass
      for (let j = 0; j < (grass ? 36 : 8); j++) {
        const x = 38 + 178 * rand(),
          y = 41 + rand() ** 1.5 * 128
        const foot = 90 + rand() * 76
        g.strokeStyle = grass ? (j % 2 ? '#78944a' : '#617939') : '#809142'
        g.lineWidth = 1.3 + rand()
        g.beginPath()
        g.moveTo(foot, 254)
        g.quadraticCurveTo(foot, 166, x, y)
        g.stroke()
        if (grass && j % 6) {
          oval(g, g.strokeStyle, x + (x - foot) * 0.13, y - 12, 1.9, 20, (x - foot) * 0.009)
          continue
        }
        if (!grass) flower(id, x, y - 16)
        for (let k = 0; k < 11; k++) {
          const u = x + (rand() - 0.5) * (grass ? 14 : 42)
          const v = y - k * (grass ? 3.2 : 1.94)
          stroke(g, '#afab66', 1.1, x, y + 2, u, v)
          if (grass) oval(g, k % 3 ? '#a09868' : '#d4ca99', u, v, 1.7, 4, 0.26)
          else
            for (let f = 0; f < 5; f++)
              oval(g, f % 2 ? '#ddd486' : '#fff6c5', u + rand() * 9, v + rand() * 6, 2.1, 2.1)
        }
      }
    })
  // Alternating pointed birch and oval willow leaves with a folded margin.
  function leaf(x, y, angle, l, birch) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    const w = (birch ? 0.38 : 0.26) * l
    const light = 28 + rand() * 19,
      hue = birch ? 85 : 110
    for (const side of [-1, 1]) {
      g.beginPath()
      g.moveTo(0, 0)
      for (let k = 1; k <= 26; k++) {
        const t = k / 26
        const width = birch ? Math.pow(sin(PI * t), 0.65) * (1.5 - t) : sin(PI * t) ** 0.7
        g.lineTo(side * width * w * (k % 2 ? 1 : 0.91), -t * l)
      }
      g.fillStyle = 'hsl(' + hue + ' 47% ' + (light + side * 4) + '%)'
      g.fill()
      for (const t of [0.16, 0.32, 0.48, 0.64])
        stroke(g, '#d0eaaa70', 0.85, 0, -t * l, w * side * (1.13 - t), -(t + 0.21) * l)
    }
    stroke(g, '#d7e9a995', 1.25, 0, 0, 0, -l)
    g.restore()
  }
  for (const birch of [true, false]) {
    const leaves = []
    const id = birch ? tile.birch : tile.willow
    paint(id, () => {
      stroke(g, '#634839', 4, 128, 254, 128, 52)
      for (let j = 0; j < 6; j++) {
        const s = j % 2 ? -1 : 1
        const dx = s * (68 - 6 * j),
          y = 221 - j * 27
        stroke(g, '#665645', 2, 128, y, 128 + dx, y - 63)
        for (let k = 1; k <= 5; k++) {
          const a = s * (k % 2 ? 1.27 : -0.38) + rand() * 0.72
          leaves.push([128 + (dx * k) / 5, y - k * 12.6, a, 27 + rand() * 24, birch])
        }
      }
    })
    paint(id + 4, () => g.drawImage(canvas, (id % 4) * 256, 512, 256, 256, 0, 0, 256, 256))
    paint(id, () => {
      for (const args of leaves) leaf(...args)
    })
  }
  for (const id of [tile.needles, tile.candle])
    paint(id, () => {
      const tips =
        id === tile.needles
          ? [
              [128, 245, 48, 104],
              [128, 212, 202, 77],
              [128, 254, 132, 38],
            ]
          : [[128, 254, 128, 46]]
      for (const [x, y, u, v] of tips) {
        stroke(g, '#805334', 5, x, y, u, v)
        for (let j = 0; j < 181; j++) {
          const t = 0.12 + rand() * 0.88,
            a = x + t * (u - x),
            b = y + t * (v - y)
          const angle = Math.atan2(u - x, y - v) + (rand() - 0.5) * 2.6
          const len = (19 + rand() * 32) * (1 - 0.38 * t)
          const c = 'hsl(' + (117 - 36 * t) + ' 34% ' + (17 + 14 * t + rand() * 22) + '%)'
          stroke(g, c, 1.1 + rand(), a, b, a + sin(angle) * len, b - cos(angle) * len)
        }
        stroke(g, '#c2ac66', 3, u, v, u + (u - x) * 0.1, v - 24)
      }
    })
  // Wiry heather. Small scale leaves below, spikes of mauve bells above.
  paint(tile.heather, () => {
    for (let i = 0; i < 15; i++) {
      const foot = 88 + 80 * rand(), x = 18 + 15.6 * i + 10 * rand(), y = 16 + 92 * rand()
      const at = (t) => [foot + (x - foot) * t ** 1.4, 254 + (y - 254) * t]
      flower(tile.heather, x, y)
      for (let k = 0; k < 6; k++) stroke(g, '#6b4a35', 3 - 0.3 * k, ...at(k / 6), ...at((k + 1) / 6))
      for (let k = 0; k < 46; k++) {
        const t = 0.16 + 0.84 * (k / 46), [u, v] = at(t), side = k % 2 ? 1 : -1, bloom = t > 0.52 + 0.1 * rand()
        const colour = bloom
          ? ['#b0689c', '#cf93bf', '#8f4c80', '#d9a9cb'][Math.floor(4 * rand())]
          : ['#4f6636', '#6d8147', '#3c5130'][Math.floor(3 * rand())]
        const l = bloom ? 5.5 : 8
        oval(g, colour, u + side * l * 0.8, v - l * 0.5, bloom ? 3.4 : 2, bloom ? 4.6 : l * 0.8, side * 0.8)
      }
    }
  })
  // Lingonberry: short stems with thick, shiny oval leaves.
  paint(tile.lingon, () => {
    for (let i = 0; i < 11; i++) {
      const foot = 78 + 100 * rand(), x = 22 + 21 * i + 12 * rand(), y = 34 + 88 * rand()
      stroke(g, '#7c5a3e', 2.6, foot, 254, x, y)
      for (let k = 0; k < 11; k++) {
        const t = 0.18 + 0.082 * k, u = foot + (x - foot) * t, v = 254 + (y - 254) * t
        const side = k % 2 ? 1 : -1, a = side * (0.7 + 0.5 * rand()), l = 13 + 5 * rand()
        const p = u + sin(a) * l, q = v - cos(a) * l
        oval(g, ['#2f5527', '#3f6b2f', '#547f3a', '#6d9346'][Math.floor(4 * rand())], p, q, l * 0.56, l * 0.92, a)
        stroke(g, '#a9c58c', 1.6, p - sin(a) * l * 0.6, q + cos(a) * l * 0.6, p + sin(a) * l * 0.6, q - cos(a) * l * 0.6)
      }
    }
  })
  // Reindeer lichen seen from above: grey-green tufts that fork again and again.
  paint(tile.lichen, () => {
    for (let i = 0; i < 64; i++) {
      const a = 2.4 * i, r = 96 * Math.sqrt(i / 64), x = 128 + r * cos(a), y = 128 + r * sin(a)
      oval(g, '#59604c', x, y, 17, 15)
      for (let k = 0; k < 13; k++) {
        const b = 6.28 * rand(), l = 9 + 10 * rand(), u = x + l * cos(b), v = y + l * sin(b)
        const c = ['#b9bda3', '#d3d6c0', '#9ca38a', '#e3e5d3'][Math.floor(4 * rand())]
        stroke(g, c, 3, x, y, u, v)
        for (const s of [-0.7, 0.7]) stroke(g, c, 2, u, v, u + 7 * cos(b + s), v + 7 * sin(b + s))
      }
    }
  })
  // Wood horsetail: a jointed stem with rings of fine branches that hang at the ends.
  paint(tile.horsetail, () => {
    stroke(g, '#8fa45a', 5, 128, 254, 128, 20)
    for (let i = 0; i < 12; i++) {
      const y = 214 - 16.5 * i, l = 96 * (1 - (i / 12.6) ** 1.6) * (i ? 1 : .8)
      stroke(g, '#5f5434', 5.4, 128, y + 3, 128, y - 1)
      for (let k = 0; k < 15; k++) {
        const u = -1 + 2 * k / 14 + .06 * (rand() - .5), x = 128 + u * l, up = 20 * (1 - Math.abs(u)) + 7
        g.strokeStyle = ['#5d7f36', '#7a9a48', '#8fae58'][Math.floor(3 * rand())]
        g.lineWidth = 2.5
        g.beginPath()
        g.moveTo(128, y)
        g.quadraticCurveTo(128 + u * l * .55, y - up, x, y + 13 * Math.abs(u))
        g.stroke()
        for (const t of [.45, .7]) stroke(g, '#86a653', 1.7, 128 + u * l * t, y - up * .55 * (1 - t * t), 128 + u * l * (t + .13), y - up * .4 + 11 * t)
      }
    }
  })
  // One leaf of lily of the valley, broad and pointed, with veins from end to end.
  paint(tile.lily, () => {
    const edge = t => 62 * Math.sin(PI * Math.min(1, .1 + .9 * t) ** .82) + 2
    g.fillStyle = '#4f7f35'
    g.beginPath()
    g.moveTo(128, 254)
    for (let t = 0; t <= 1; t += .05) g.lineTo(128 - edge(t), 246 - 238 * t)
    g.lineTo(128, 4)
    for (let t = 1; t >= 0; t -= .05) g.lineTo(128 + edge(t), 246 - 238 * t)
    g.fill()
    for (let k = -6; k <= 6; k++) for (let t = 0; t < .97; t += .05) stroke(g, k ? k % 2 ? '#6d9a4a' : '#42702c' : '#9dbb72', k ? 2.2 : 3.4, 128 + k / 7 * edge(t), 246 - 238 * t, 128 + k / 7 * edge(t + .05), 246 - 238 * (t + .05))
  })
  // Its flowers hang to one side of a bent stalk, and turn into red berries.
  for (const id of [tile.bells, tile.fruit]) paint(id, () => {
    const at = t => [96 + 74 * t ** 2.2, 254 - 236 * t + 26 * t ** 6]
    for (let t = 0; t < 1; t += .05) stroke(g, id === tile.fruit ? '#a58a4e' : '#86a653', 5, ...at(t), ...at(t + .05))
    for (let i = 0; i < 8; i++) {
      const [x, y] = at(.36 + .084 * i), r = 14.5 - i, u = x + 19 - .6 * i, v = y + 13
      stroke(g, '#93ad63', 2.4, x, y, u, v - r * .6)
      if (id === tile.fruit) {
        if (i % 3 === 1) continue
        oval(g, '#a8240f', u, v + 2, r * .85, r * .85)
        oval(g, '#e8583a', u - r * .25, v - r * .1, r * .4, r * .35)
        continue
      }
      oval(g, '#dfe5cf', u, v + 1, r * .95, r)
      oval(g, '#ffffff', u - r * .15, v - 1, r * .74, r * .8)
      for (const k of [-1, 0, 1]) oval(g, '#f7f8ee', u + k * r * .62, v + r * .92, r * .36, r * .3)
    }
  })
  // A flat fir spray: short needles on both sides of every twig, lighter at the ends.
  paint(tile.fir, () => {
    const twig = (x, y, a, l) => {
      const u = x + sin(a) * l, v = y - cos(a) * l, n = Math.round(l / 3.4)
      stroke(g, '#5a4027', 3, x, y, u, v)
      for (let i = 0; i <= n; i++) for (const way of [-1, 1]) {
        const t = i / n, b = a + way * (.95 - .35 * t), k = 14 + 3 * rand()
        stroke(g, 'hsl(' + (128 - 26 * t) + ' ' + (30 + 8 * rand()) + '% ' + (17 + 13 * t + 9 * rand()) + '%)', 2.5, x + (u - x) * t, y + (v - y) * t, x + (u - x) * t + sin(b) * k, y + (v - y) * t - cos(b) * k)
      }
    }
    for (let i = 0; i < 7; i++) for (const way of [-1, 1]) twig(128, 226 - 27 * i, way * (.98 - .035 * i), 104 * (1 - (i / 7.6) ** 1.5) + 8)
    twig(128, 254, 0, 232)
  })
  const texture = new T.CanvasTexture(canvas)
  texture.premultiplyAlpha = true
  texture.anisotropy = 2
  texture.userData.heads = heads
  return texture
}
