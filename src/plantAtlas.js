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
  cowwheat: 24,
  blades: 25,
  plume: 26,
  bramble: 27,
  rowan: 28,
  juniper: 29,
  polypody: 30,
  orpine: 31,
  maylily: 32,
  hairgrass: 33,
  seal: 34,
  meadowsweet: 35,
  whiteclover: 36,
  silverweed: 37,
  tallhawkweed: 38,
  dock: 39,
  bogbean: 40,
  cinquefoil: 41,
  calla: 42,
  loosestrife: 43,
  hawkmat: 44,
}
export const atlasRows = 12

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
  const greens = ['#46713a', '#588a4e', '#6f9f58', '#4d7d45', '#86ad63']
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

// The same lobed frond is used in the shade beneath mature trees. There is light between
// its leaflets, which are cut in their turn and longest a third of the way up.
export function frond(g) {
  stroke(g, '#a9bf6a', 2.5, 128, 254, 128, 6)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const t = Math.max(0, (i + .3 * side) / 19)
      const len = 100 * Math.min(1, .5 + 1.7 * t) * (1 - t ** 1.9) ** .85 * (.95 + .05 * sin(i * 23)) + 3
      g.save()
      g.translate(128, 226 - t * 219)
      g.rotate(side * (1.44 - .62 * t))
      const wide = 5 - 2.6 * t, light = 36 + 11 * t + 6 * sin(i * 13), cuts = Math.max(3, Math.round(len / 6))
      // One narrow leaflet, with teeth that hardly stand out of it.
      g.fillStyle = 'hsl(108 29% ' + light + '%)'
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
      oval(g, 'hsl(' + (86 + 27 * rand()) + ' 27% ' + (33 + 18 * rand()) + '%)', 0, -l, l * 0.77, l)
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
  // Heather is painted last. The lots it used to draw here keep the pictures that follow as they were.
  for (let i = 0; i < 1425; i++) rand()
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
  // The lots that reindeer lichen used to draw here do the same.
  for (let i = 0; i < 2496; i++) rand()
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
  // The plants of the last rows are drawn from photographs of the woods round Kuznechnoe.
  // Cow-wheat: thin stems with narrow leaves in pairs, and yellow tubes that all look one way.
  paint(tile.cowwheat, () => {
    for (let i = 0; i < 3; i++) {
      const foot = 106 + 44 * rand(), x = 44 + 76 * i + 18 * rand(), y = 30 + 78 * rand(), way = i ? -1 : 1
      const at = t => [foot + (x - foot) * t ** 1.25, 254 + (y - 254) * t]
      for (let k = 0; k < 6; k++) stroke(g, k < 3 ? '#5c4a4e' : '#6b6a4a', 3.4 - .3 * k, ...at(k / 6), ...at((k + 1) / 6))
      // The pairs of leaves are crossed, so every other one points at us and looks short.
      for (let k = 0; k < 7; k++) {
        const t = .16 + .84 * k / 7, [u, v] = at(t), l = (k % 2 ? 15 : 30) - 9 * t
        for (const side of [-1, 1]) {
          const a = side * (1.36 - .35 * t + .3 * rand()), hue = ['#527a43', '#688f55', '#86ab6b'][Math.floor(3 * rand())]
          oval(g, hue, u + sin(a) * l, v - cos(a) * l, k % 2 ? 6 : 5.4, l, a)
        }
        if (k !== 5 - i) continue
        for (const lift of [0, 8]) {
          oval(g, '#dcc348', u + way * 11, v - 8 - lift, 3.2, 9, way * 1.05)
          oval(g, '#f0e06a', u + way * 18, v - 11.5 - lift, 3.3, 3.9, way * .6)
        }
      }
    }
  })
  // The arching leaves of small-reed, bowed over to both sides, and its narrow plume.
  paint(tile.blades, () => {
    for (let i = 0; i < 22; i++) {
      const u = -1 + 2 * i / 21 + .16 * (rand() - .5), foot = 128 + 17 * u, x = 128 + 116 * u, y = 18 + 104 * u * u + 62 * rand()
      const colour = i % 9 === 4 ? '#a39a69' : ['#4f7046', '#637f55', '#769768', '#8fae7c'][Math.floor(4 * rand())]
      const bent = t => [(1 - t) ** 2 * foot + 2 * t * (1 - t) * (foot + 20 * u) + t * t * x, (1 - t) ** 2 * 256 + 2 * t * (1 - t) * (y - 18) + t * t * y]
      for (let k = 0; k < 9; k++) stroke(g, colour, 4.3 - 2.6 * k / 9, ...bent(k / 9), ...bent((k + 1) / 9))
      stroke(g, colour, 1.5, x, y, x + 9 * u, y + 9 + 9 * rand())
    }
  })
  paint(tile.plume, () => {
    for (let i = 0; i < 3; i++) {
      const foot = 118 + 10 * i, x = 74 + 54 * i + 12 * rand(), y = 10 + 34 * rand()
      const at = t => [foot + (x - foot) * t ** 1.6, 254 + (y - 254) * t]
      for (let k = 0; k < 8; k++) stroke(g, '#7f8d58', 3.4 - .24 * k, ...at(k / 8), ...at((k + 1) / 8))
      // A narrow loose head, silvery green with some violet in it.
      for (let k = 0; k < 34; k++) {
        const t = .84 + .165 * k / 34, [u, v] = at(t), side = (k % 2 ? 1 : -1) * (.25 + .75 * rand()), wide = 8.5 * Math.sin(PI * Math.min(1, (1.03 - t) * 5.2)) + 1
        oval(g, ['#8f9e76', '#a3ae88', '#938b8a', '#b4bc98'][Math.floor(4 * rand())], u + side * wide, v + 3 * rand(), 1.6, 3.7, side * .5)
      }
    }
  })
  // One leaf of stone bramble from above: three toothed leaflets with deep veins.
  function leaflet(x, y, a, l, w, greens, teeth) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    for (const side of [-1, 1]) {
      g.fillStyle = greens[side < 0 ? 0 : 1]
      g.beginPath()
      g.moveTo(0, 0)
      for (let k = 1; k <= 2 * teeth; k++) {
        const t = k / (2 * teeth)
        g.lineTo(side * w * Math.sin(PI * t ** .8) ** .8 * (k % 2 ? 1.08 : .93), -t * l)
      }
      g.fill()
      for (let k = 1; k < 7; k++) stroke(g, greens[2], 1.6, 0, -l * (.07 + .115 * k), side * w * .86 * Math.sin(PI * (k / 7.6) ** .8), -l * (.17 + .125 * k))
    }
    stroke(g, greens[2], 2.4, 0, 0, 0, -l * .96)
    g.restore()
  }
  paint(tile.bramble, () => {
    const greens = ['#6f9a63', '#83ad72', '#b4ce95']
    stroke(g, '#8f6a55', 5, 128, 254, 128, 150)
    leaflet(126, 156, -1.24, 116, 41, greens, 9)
    leaflet(130, 156, 1.24, 116, 41, greens, 9)
    leaflet(128, 154, 0, 146, 52, greens, 10)
  })
  // One leaf of a rowan, thirteen or fifteen narrow leaflets along a stalk.
  paint(tile.rowan, () => {
    stroke(g, '#93805a', 3.4, 128, 254, 128, 44)
    for (let i = 0; i < 7; i++) for (const side of [-1, 1])
      leaflet(128, 206 - 25 * i, side * (1.24 - .05 * i), 92 - 5 * Math.abs(i - 2.4), 14.5, ['#668a5c', '#7da06d', '#a9c491'], 9)
    leaflet(128, 48, 0, 44, 13, ['#668a5c', '#7da06d', '#a9c491'], 7)
  })
  // Juniper: loose twigs with short sharp needles on every side, light at the tips, and dead
  // brown ones among them.
  paint(tile.juniper, () => {
    const twig = (x, y, a, l, dry) => {
      const n = Math.max(4, Math.round(l / 4))
      for (let i = 0; i < n; i++) {
        const u = x + sin(a) * l / n, v = y - cos(a) * l / n, tip = i / n
        stroke(g, dry ? '#7d5a42' : '#6b5038', 2.3 - 1.3 * tip, x, y, u, v)
        for (let k = 0; k < 5; k++) {
          const b = a + (k % 2 ? 1 : -1) * (.35 + .95 * rand()), long = 5 + 6.5 * rand(), t = rand()
          const hues = dry ? ['#94613f', '#7d5439', '#6a4e3b'] : tip + rand() > 1.05 ? ['#83a067', '#9ab57c', '#6f8f58'] : ['#4a6440', '#5b774b', '#3d5535']
          stroke(g, hues[Math.floor(3 * rand())], 1.8, x + (u - x) * t, y + (v - y) * t, x + (u - x) * t + sin(b) * long, y + (v - y) * t - cos(b) * long)
        }
        // The tips hang a little.
        a += (a > 0 ? 1 : -1) * .035 + .16 * (rand() - .5)
        x = u
        y = v
      }
    }
    for (let i = 0; i < 6; i++) stroke(g, '#7a5a44', 5 - .6 * i, 128 + 3 * sin(i), 256 - 36 * i, 128 + 3 * sin(i + 1), 220 - 36 * i)
    for (let i = 0; i < 15; i++) {
      const way = i % 2 ? 1 : -1, t = i / 15, y = 232 - 178 * t + 9 * (rand() - .5), l = (104 - 66 * t) * (.7 + .4 * rand())
      twig(128 + 2 * sin(i), y, way * (1.05 - .5 * t + .5 * (rand() - .5)), i === 2 ? .5 * l : l, i === 2)
    }
    for (const a of [-.32, .3, 0]) twig(128, 78, a, 66 - 60 * Math.abs(a), false)
  })
  // Polypody: a leathery frond cut to the rib into blunt lobes.
  paint(tile.polypody, () => {
    stroke(g, '#a3a863', 3.6, 128, 254, 128, 12)
    for (let i = 0; i < 17; i++) for (const side of [-1, 1]) {
      const t = (i + .5 * (side > 0)) / 17, l = 74 * Math.min(1, .55 + 2.2 * t) * (1 - t ** 2.4) + 7
      const y = 214 - 200 * t, a = side * (1.36 - .3 * t)
      oval(g, ['#4f7440', '#5f864b', '#6c9455'][Math.floor(3 * rand())], 128 + sin(a) * l * .5, y - cos(a) * l * .5, 6.6 - 1.6 * t, l * .54, a)
      stroke(g, '#93b071', 1.3, 128, y, 128 + sin(a) * l * .9, y - cos(a) * l * .9)
    }
  })
  // Orpine: a thick stem with fleshy grey-green leaves and a flat head of small yellow-white flowers.
  paint(tile.orpine, () => {
    for (let i = 0; i < 3; i++) {
      const foot = 112 + 16 * i, x = 62 + 66 * i, y = 44 + 26 * rand()
      const at = t => [foot + (x - foot) * t, 254 + (y - 254) * t]
      stroke(g, '#8f5a5c', 5, ...at(0), ...at(1))
      for (let k = 0; k < 11; k++) {
        const [u, v] = at(.1 + .8 * k / 11), side = k % 2 ? 1 : -1, l = 21 - 8 * k / 11, a = side * (1.15 - .04 * k)
        oval(g, ['#66876a', '#7b9b77', '#567759'][Math.floor(3 * rand())], u + sin(a) * l, v - cos(a) * l, l * .52, l, a)
      }
      for (let k = 0; k < 46; k++) {
        const a = 2.4 * k, r = 30 * Math.sqrt(k / 46)
        oval(g, ['#dcd7a2', '#c9c98c', '#eee9c4'][k % 3], x + r * cos(a), y - 6 + .42 * r * sin(a), 3.1, 3.1)
      }
    }
  })
  // May lily from above: heart-shaped leaves in pairs, and the short white spikes between them.
  paint(tile.maylily, () => {
    for (let i = 0; i < 13; i++) {
      const r = 98 * Math.sqrt((i + .3) / 13), x = 128 + r * cos(2.4 * i), y = 128 + r * sin(2.4 * i), l = 25 + 12 * rand()
      g.save()
      g.translate(x, y)
      g.rotate(6.28 * rand())
      for (const side of [-1, 1]) {
        g.fillStyle = ['#44703f', '#5d8a55', '#74a465', '#86b86e'][Math.floor(4 * rand())]
        g.beginPath()
        g.moveTo(0, l * .72)
        g.bezierCurveTo(side * l * .5, l * 1.02, side * l * .98, l * .42, side * l * .6, -l * .1)
        g.quadraticCurveTo(side * l * .3, -l * .62, 0, -l)
        g.fill()
        stroke(g, '#b7d29a', 1.1, side * l * .3, l * .62, side * l * .12, -l * .6)
      }
      stroke(g, '#4f7449', 2, 0, l * .72, 0, -l)
      g.restore()
    }
    for (let i = 0; i < 9; i++) {
      const x = 48 + 160 * rand(), y = 44 + 150 * rand()
      for (let k = 0; k < 9; k++) oval(g, k % 2 ? '#ffffff' : '#ecefdc', x + 5 * cos(2.4 * k), y + 26 - 5.4 * k, 3.7 - .2 * k, 3.7 - .2 * k)
    }
  })
  // Wavy hair-grass: a tuft of threads and thin stems with loose silvery heads.
  paint(tile.hairgrass, () => {
    for (let i = 0; i < 80; i++) {
      const u = -1 + 2 * rand(), foot = 128 + 26 * u, tall = 58 + 62 * rand()
      g.strokeStyle = ['#5f8248', '#78995a', '#8fae6b', '#b9b47c'][Math.floor(3.4 * rand())]
      g.lineWidth = 1.7
      g.beginPath()
      g.moveTo(foot, 256)
      g.quadraticCurveTo(foot + 22 * u, 254 - tall, foot + 74 * u, 262 - tall * (1 - .34 * u * u))
      g.stroke()
    }
    for (let i = 0; i < 4; i++) {
      const foot = 112 + 32 * rand(), x = 38 + 58 * i, y = 12 + 46 * rand()
      const at = t => [foot + (x - foot) * t ** 1.5, 254 + (y - 254) * t]
      for (let k = 0; k < 8; k++) stroke(g, '#a88f6c', 1.8, ...at(k / 8), ...at((k + 1) / 8))
      for (let k = 0; k < 17; k++) {
        const t = .68 + .32 * k / 17, [u, v] = at(t), l = 24 * (1.08 - t) / .4 + 3, a = (k % 2 ? 1 : -1) * (.75 + .3 * rand())
        stroke(g, '#b39b7c', 1, u, v, u + sin(a) * l, v - cos(a) * l)
        oval(g, ['#a08d77', '#8b7763', '#b3a48d'][k % 3], u + sin(a) * l, v - cos(a) * l, 1.7, 3.9, a)
      }
    }
  })
  // A cushion of reindeer lichen from above, like dry foam: ivory tips over grey hollows, all round to a ragged edge.
  paint(tile.lichen, () => {
    for (let i = 0; i < 420; i++) {
      const a = 2.4 * i, r = 112 * Math.sqrt(1 - i / 420) * (.93 + .1 * rand()), x = 128 + r * cos(a), y = 128 + r * sin(a), w = 9 + 5 * rand()
      oval(g, ['#8f8d73', '#9b997f', '#85836b'][i % 3], x, y, w, w * .9)
      // Each tuft ends in a few curled tips.
      for (let k = 0; k < 5; k++) {
        const b = 1.257 * k + 6 * rand(), u = x + .62 * w * cos(b), v = y + .62 * w * sin(b)
        oval(g, ['#c9c5a8', '#dad6bd', '#b9b69a', '#e6e2cf', '#ccccb6'][Math.floor(5 * rand())], u, v, 2.6 + 2 * rand(), 2 + 1.3 * rand(), b)
      }
    }
  })
  // Heather: a brush of thin shoots on bare grey wood, green farther up, with short rows of
  // pale bells near the ends and a green tip beyond them.
  paint(tile.heather, () => {
    for (let i = 0; i < 26; i++) {
      const back = i < 13, foot = 96 + 64 * rand(), x = 14 + 17.6 * (i % 13) + 12 * rand(), y = (back ? 14 : 58) + 74 * rand()
      const at = t => [foot + (x - foot) * t ** 1.35, 254 + (y - 254) * t]
      for (let k = 0; k < 7; k++) stroke(g, ['#8d8276', '#7a6a5a', '#9b9084'][i % 3], 3.2 - .3 * k, ...at(k / 7), ...at((k + 1) / 7))
      const bare = .24 + .2 * rand(), blooms = rand() < .62
      if (blooms) flower(tile.heather, ...at(.88))
      for (let k = 0; k < 40; k++) {
        const t = bare + (1 - bare) * k / 40, [u, v] = at(t), side = k % 2 ? 1 : -1, l = 4 + 11 * (1 - t) + 4 * rand(), a = side * (.35 + .5 * rand())
        stroke(g, (back ? ['#55692f', '#647a38', '#4a5d2c'] : ['#6d8740', '#7f9a4c', '#93ab5b'])[Math.floor(3 * rand())], 2.5, u, v, u + sin(a) * l, v - cos(a) * l)
      }
      if (blooms) for (let k = 0; k < 17; k++) {
        const [u, v] = at(.66 + .29 * k / 17), side = k % 3 ? 1 : -1
        oval(g, ['#d9afc6', '#e6c6d6', '#c797b4', '#ead3dc'][Math.floor(4 * rand())], u + side * (2 + 3 * rand()), v + 2 * rand(), 2.5, 3.3, side * .5)
      }
    }
  })
  // Angular Solomon's seal: one stem bends over and carries its broad leaves in two rows.
  paint(tile.seal, () => {
    const at = t => [70 + 150 * t ** 1.7, 254 - 214 * Math.sin(1.32 * t) + 10 * t]
    const leaf = (x, y, a, l, w, hue) => {
      g.save()
      g.translate(x, y)
      g.rotate(a)
      g.fillStyle = hue
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(w * 1.15, -l * .42, 0, -l)
      g.quadraticCurveTo(-w * 1.15, -l * .42, 0, 0)
      g.fill()
      for (const v of [-.5, 0, .5]) {
        g.strokeStyle = '#8fb385'
        g.lineWidth = v ? .9 : 1.4
        g.beginPath()
        g.moveTo(0, -2)
        g.quadraticCurveTo(w * v * 1.05, -l * .44, 0, -l * .95)
        g.stroke()
      }
      g.restore()
    }
    for (let k = 0; k < 12; k++) stroke(g, '#8aa06c', 4.2 - .22 * k, ...at(k / 12), ...at((k + 1) / 12))
    for (let k = 0; k < 11; k++) {
      const t = .3 + .068 * k, [x, y] = at(t), side = k % 2 ? 1 : -1, l = 80 - 34 * Math.abs(t - .55) * 1.6
      leaf(x, y, side > 0 ? 1.15 - .1 * k * .4 : -.42 + .035 * k, l, 19, side > 0 ? '#456f45' : ['#578452', '#66935c'][k % 4 ? 0 : 1])
    }
  })
  // Meadowsweet: wine-red stems, leaves with a big lobed end leaflet, and heads of cream foam.
  paint(tile.meadowsweet, () => {
    const leaflet = (x, y, a, l, w) => {
      const hue = ['#4f7a41', '#5d8a49', '#70a058'][Math.floor(3 * rand())]
      oval(g, hue, x + sin(a) * l * .5, y - cos(a) * l * .5, w, l * .52, a)
      stroke(g, '#86aa76', 1, x, y, x + sin(a) * l * .9, y - cos(a) * l * .9)
    }
    for (let i = 0; i < 3; i++) {
      const foot = 116 + 12 * i, x = [58, 134, 200][i], y = [52, 30, 62][i]
      const at = t => [foot + (x - foot) * t ** 1.5, 254 + (y - 254) * t]
      for (let k = 0; k < 6; k++) stroke(g, '#83404a', 4.4 - .4 * k, ...at(k / 6), ...at((k + 1) / 6))
      for (let k = 0; k < 6; k++) {
        const [u, v] = at(.08 + .13 * k), side = (k + i) % 2 ? 1 : -1, a = side * (1.12 - .05 * k), l = 58 - 5.5 * k
        const tip = [u + sin(a) * l, v - cos(a) * l]
        stroke(g, '#8a5a50', 1.7, u, v, ...tip)
        for (const t of [.35, .68]) for (const s of [-1, 1]) leaflet(u + sin(a) * l * t, v - cos(a) * l * t, a + s * 1.05, 17 - k, 4.6)
        for (const s of [-1, 0, 1]) leaflet(...tip, a + .75 * s, s ? 21 - k : 27 - k, 6.2)
      }
      for (let k = 0; k < 90; k++) {
        const a = 2.4 * k, r = Math.sqrt(k / 90), u = x + 21 * r * cos(a) * (1 + .3 * sin(5 * a)), v = y - 10 + 27 * r * sin(a)
        oval(g, ['#e9e3bd', '#f4f0cf', '#d6d1a2', '#c3c78f'][Math.floor(4 * rand())], u + 5 * rand(), v, 2.7, 2.4)
      }
    }
  })
  // Mouse-ear hawkweed from above. Its blunt leaves have a pale rib and rim, and the rosettes close
  // into a mat over dark litter. Here and there one has turned red or a dry straw lies on top.
  paint(tile.hawkmat, () => {
    // Its outline runs out in every direction, or a carpet of these would look like a pond of lilies.
    const out = a => .74 + .16 * sin(3 * a + 1) + .12 * sin(5 * a)
    for (let i = 0; i < 70; i++) {
      const a = 6.28 * rand(), r = 84 * Math.sqrt(rand()) * out(a)
      oval(g, ['#3d3226', '#4a3d2c', '#34331f'][i % 3], 128 + r * cos(a), 128 + r * sin(a), 9 + 9 * rand(), 5 + 6 * rand(), 3 * rand())
    }
    for (let i = 0; i < 50; i++) {
      const r = 118 * Math.sqrt((i + .4) / 50) * out(2.4 * i), x = 124 + r * cos(2.4 * i) + 7 * rand(), y = 124 + r * sin(2.4 * i) + 7 * rand(), n = 5 + Math.floor(3 * rand()), turn = 6.28 * rand(), long = 10 + 8 * rand()
      for (let k = 0; k < n; k++) {
        const a = turn + (k + .5 * (rand() - .5)) * 6.28 / n, l = long * (.75 + .45 * rand()), w = l * (.33 + .1 * rand()), u = x + l * sin(a), v = y - l * cos(a)
        const hue = rand() < .035 ? '#a0664c' : ['#5a7b50', '#668a58', '#759962', '#83a56c', '#6b8a50'][Math.floor(5 * rand())]
        if (r < 70) oval(g, '#3f4d31', u + 1.2, v + 2, w + .5, l, a)
        oval(g, '#9cb58b', u, v, w, l, a)
        oval(g, hue, u, v, w - 1, l - 1, a)
        stroke(g, '#adc49a', .9, x + .3 * l * sin(a), y - .3 * l * cos(a), x + 1.8 * l * sin(a), y - 1.8 * l * cos(a))
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = 50 + 150 * rand(), y = 50 + 150 * rand(), a = 6.28 * rand()
      stroke(g, '#a5946a', 1.3, x, y, x + 46 * cos(a), y + 46 * sin(a))
    }
  })
  // Plants of road edges and railway banks, painted in a sequence of their own.
  seed = 7321
  // White clover. The lower three quarters are its mat from above: loose leaves of three, each with a pale
  // mark, and round heads. The strip over it holds the same heads from the side, on their stalks.
  paint(tile.whiteclover, () => {
    const greens = ['#4f743f', '#5f8752', '#709a62', '#82ab73', '#97bd88']
    const head = (x, y, r, old, side) => {
      for (let k = 0; k < 24; k++) {
        const a = 2.4 * k, t = Math.sqrt(k / 24), low = side ? sin(a) * t > (old ? -.3 : .4) : old && t > .5
        oval(g, low ? ['#c2a088', '#b08a70', '#cdb79c'][k % 3] : ['#dbded3', '#f1f2e9', '#e6e8d8'][k % 3], x + r * t * cos(a), y + r * t * sin(a), r * .3, r * .42, side ? .5 * PI + a : a)
      }
    }
    // Leaves shrink towards the ends of the runners, and there the ground shows between them.
    const three = (x, y, l, hue) => {
      const turn = 6.28 * rand()
      for (let j = 0; j < 3; j++) {
        const b = turn + 2.094 * j, u = x + sin(b) * l * .9, v = y - cos(b) * l * .9
        oval(g, '#3d5a35', u + .8, v + 1, l * .78, l * .9, b)
        oval(g, greens[Math.min(4, hue + (j === 1))], u, v, l * .74, l * .86, b)
        for (const side of [-1, 1])
          stroke(g, '#b5cda6', .8, u + side * .5 * l * cos(b) - .05 * l * sin(b), v + side * .5 * l * sin(b) + .05 * l * cos(b), u + .3 * l * sin(b), v - .3 * l * cos(b))
      }
    }
    g.save()
    g.translate(128, 160)
    g.scale(1, .75)
    const edge = a => 88 + 13 * sin(2 * a + 1) + 11 * sin(3 * a + .4) + 6 * sin(7 * a + 2)
    for (let i = 0; i < 60; i++) {
      const a = 2.4 * i, r = .62 * edge(a) * Math.sqrt((i + .5) / 60)
      oval(g, ['#476640', '#3f5b38', '#52734a'][i % 3], r * cos(a), r * sin(a), 13 + 5 * rand(), 10 + 4 * rand(), a)
    }
    for (let i = 0; i < 300; i++) {
      const a = 2.4 * i, t = Math.sqrt((i + .5) / 300) * (.94 + .2 * rand()), r = t * edge(a), x = r * cos(a), y = r * sin(a)
      if (rand() < 1.6 * (t - .72)) continue
      if (t > .66) stroke(g, '#8f8560', 1, x, y, .8 * x, .8 * y)
      three(x, y, (7.4 - 2.2 * t) * (.8 + .4 * rand()), Math.floor(4.4 * rand()))
    }
    for (let i = 0; i < 14; i++) {
      const a = 2.4 * i + .4, r = .9 * edge(a) * Math.sqrt((i + .6) / 14)
      head(r * cos(a), r * sin(a), 3.6 + rand(), i % 3 === 0, false)
    }
    g.restore()
    for (let i = 0; i < 10; i++) {
      const x = 16 + 25 * i + 7 * rand(), y = 9 + 34 * rand()
      stroke(g, '#7f9d62', 1.5, x + 5 - 10 * rand(), 63, x, y + 2)
      head(x, y, 4.8, i % 4 === 1, true)
    }
  })
  // Silverweed: two feather leaves side by side, of which the second turns red in autumn. Right of them
  // are its yellow flower from above and a piece of a runner with a young plant on it.
  paint(tile.silverweed, () => {
    // Leaflets with teeth almost as deep as a comb.
    const comb = (x, y, a, l, w, [dark, light, rib], n) => {
      g.save()
      g.translate(x, y)
      g.rotate(a)
      oval(g, dark, -w * .22, -l * .5, w * .5, l * .5)
      oval(g, light, w * .22, -l * .5, w * .5, l * .5)
      for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
        const t = (k + .6) / n, out = w * Math.sin(PI * (.12 + .8 * t) ** .8)
        stroke(g, side < 0 ? dark : light, 1.9 + l * .02, 0, -l * (t - .08), side * out, -l * Math.min(1, t + .1))
      }
      stroke(g, rib, 1.2, 0, 0, 0, -l * .9)
      g.restore()
    }
    for (const [i, x] of [47, 144].entries()) {
      const greens = i ? ['#64885a', '#80a274', '#b0c5a0'] : ['#6c935f', '#8bb17d', '#bbd0ad']
      stroke(g, '#a9905f', 3, x, 254, x, 24)
      for (let k = 0; k < 9; k++) {
        const t = k / 8.6, y = 224 - 180 * t, l = 13 + 29 * Math.min(1, 1.6 * t) - 9 * Math.max(0, t - .76) / .24 + 4 * rand()
        for (const side of [-1, 1]) {
          comb(x, y + 4 * side, side * (1.2 - .45 * t), l, l * .2 + 1.4, greens, 7)
          if (k < 8) comb(x, y - 10 + 2 * side, side * 1.2, 5 + 4 * rand(), 2, greens, 2)
        }
      }
      comb(x, 47, 0, 37, 8.5, greens, 7)
    }
    for (let k = 0; k < 5; k++) {
      const a = 1.257 * k + .3
      oval(g, k % 2 ? '#f7ea1c' : '#fbf50c', 223 + 13.5 * cos(a), 33 + 13.5 * sin(a), 11.5, 13, a)
    }
    for (let k = 0; k < 12; k++) oval(g, '#d3a916', 223 + 5 * cos(2.4 * k) * Math.sqrt(k / 12), 33 + 5 * sin(2.4 * k) * Math.sqrt(k / 12), 1.8, 1.8)
    const at = t => [223 + 9 * sin(5 * t), 252 - 178 * t]
    for (let k = 0; k < 10; k++) stroke(g, k % 3 ? '#a4503d' : '#8c4334', 4, ...at(k / 10), ...at((k + 1) / 10))
    for (let k = 0; k < 6; k++) comb(...at(.8), 1.05 * k - 2.6, 21 + 5 * rand(), 5, ['#6c935f', '#8bb17d', '#bbd0ad'], 5)
  })
  // Narrow-leaved hawkweed: stiff stems with narrow leaves up to the top, few of them in flower yet.
  // Drawn in centimetres, as wide as the shape that carries it.
  paint(tile.tallhawkweed, () => {
    g.translate(128, 254)
    g.scale(4.9, 2.72)
    const leaf = (x, y, a, l, w, hue) => {
      const u = x + sin(a) * l, v = y - cos(a) * l + .14 * l, p = x + sin(a * .8) * l * .52, q = y - cos(a * .8) * l * .52
      g.fillStyle = hue
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(p - cos(a) * w, q - sin(a) * w, u, v)
      g.quadraticCurveTo(p + cos(a) * w, q + sin(a) * w, x, y)
      g.fill()
    }
    const greens = ['#526930', '#627a37', '#728c44', '#819d4f', '#91ae62', '#a0bd78']
    for (const [i, [foot, x, y, open]] of [[-6, -17, 64, 0], [7, 18, 60, 1], [-3, -8, 76, 3], [4, 10, 73, 0], [1, 1, 68, 0]].entries()) {
      const at = t => [foot + (x - foot) * t ** 1.4, -y * t]
      for (let k = 0; k < 6; k++) stroke(g, i % 2 ? '#7d8a4e' : '#6f7c45', .62 - .06 * k, ...at(k / 6), ...at((k + 1) / 6))
      for (let k = 0; k < 46; k++) {
        const t = .03 + .95 * k / 46, side = k % 2 ? 1 : -1, l = (9.6 - 4.2 * t) * (.8 + .4 * rand())
        leaf(...at(t), side * (.48 + .5 * rand()), l, .95, greens[Math.min(5, Math.floor(6 * rand() * (.5 + .6 * t)))])
      }
      const [u, v] = at(1)
      for (let k = 0; k < 6; k++) {
        const flower = k < open, a = flower ? [-.35, .3, .02][k] : -.8 + .3 * k + .25 * rand(), l = flower ? 8 + 2 * k : 3.4 + 4 * rand(), p = u + sin(a) * l, q = v - cos(a) * l
        stroke(g, '#7d8a4e', .32, u, v + 1.5, p, q)
        if (flower) for (let j = 0; j < 15; j++) stroke(g, ['#efd02a', '#f0c81a', '#e2d435'][j % 3], .6, p, q + .2, p + 1.6 * sin(-1.4 + .2 * j), q - 1.9 * cos(-1.4 + .2 * j))
        oval(g, k % 2 ? '#66763a' : '#4d602d', p, q + (flower ? .8 : 0), .6, 1)
      }
    }
  })
  // Northern dock. Left are its stems with dense columns of fruit, green and tan with a red flush, right
  // is one of the long wavy leaves of its foot.
  paint(tile.dock, () => {
    const greens = ['#4f7a35', '#5f9242', '#74a656', '#8ab56c']
    // Half a leaf on each side of the rib, the upper one in the light.
    const leaf = (x, y, a, l, w, turn, dim) => {
      const n = 26, at = t => { const b = a + turn * t * t; return [x + sin(b) * l * t, y - cos(b) * l * t] }
      for (const side of [-1, 1]) {
        g.fillStyle = greens[(side < 0 ? 1 : 2) - dim]
        g.beginPath()
        g.moveTo(...at(0))
        for (let k = 1; k <= n; k++) {
          const t = k / n, [u, v] = at(t), wide = w * (.13 + .87 * Math.min(1, 4 * Math.max(0, t - .12))) * Math.sqrt(Math.max(0, 1 - t ** 3)) * (1 + .13 * sin(2.3 * k + side))
          g.lineTo(u + side * wide * cos(a + turn * t), v + side * wide * sin(a + turn * t))
        }
        for (let k = n; k >= 0; k--) g.lineTo(...at(k / n))
        g.fill()
        for (let k = 0; k < 9; k++) {
          const t = .2 + .082 * k, [u, v] = at(t), b = a + turn * t + side * 1.1, r = w * .8 * Math.sqrt(1 - t ** 3)
          stroke(g, greens[3 - dim], .5 + w * .02, u, v, u + sin(b) * r, v - cos(b) * r)
        }
      }
      for (let k = 0; k < 8; k++) stroke(g, k < 2 ? '#b98a6c' : '#c5d6a4', w * (.14 - .012 * k), ...at(k / 8), ...at((k + 1) / 8))
    }
    leaf(208, 253, 0, 238, 33, .1, 0)
    g.save()
    g.beginPath()
    g.rect(0, 0, 162, 256)
    g.clip()
    g.translate(79, 254)
    // Drawn in centimetres from here on.
    g.scale(4.1, 2.62)
    const fruit = (at, from, to, wide) => {
      for (let k = 0; k < 330; k++) {
        const t = k / 330, [u, v] = at(from + (to - from) * t), r = wide * (1 - .72 * t ** 1.8) * (.72 + .28 * Math.abs(sin(9 * t + from * 7))) * (t < .05 ? .6 : 1) * Math.sqrt(rand()), a = 2.4 * k
        oval(g, ['#b7c668', '#c9c58a', '#a5b659', '#c98a86', '#bfa872', '#93a34c', '#b8b378'][Math.floor(7 * rand())], u + r * cos(a), v + .8 * r * sin(a), .55, .62, a)
      }
    }
    for (const [i, [foot, x, y]] of [[-1.5, -11, 70], [1, 8, 82], [0, -1, 94]].entries()) {
      const at = t => [foot + (x - foot) * t ** 1.3, -y * t]
      for (let k = 0; k < 8; k++) stroke(g, k % 2 ? '#a0674a' : '#94593f', 1.1 - .08 * k, ...at(k / 8), ...at((k + 1) / 8))
      for (let k = 0; k < 3; k++) leaf(...at(.16 + .11 * k), (k + i) % 2 ? .8 : -.8, 17 - 3.5 * k, 2 - .35 * k, (k + i) % 2 ? .5 : -.5, k ? 0 : 1)
      // Short branches stand close to the stem below the column.
      for (const [t, side] of [[.42, 1], [.47, -1], [.54, 1]]) {
        const [u, v] = at(t), up = s => [u + side * (4.2 * s ** .6 + .6 * s), v - 21 * s]
        stroke(g, '#a0674a', .5, u, v, ...up(.5))
        fruit(up, .1, 1, 1.5)
      }
      fruit(at, .46, 1, 3)
    }
    g.restore()
  })
  // The plants of the lake shore, from photographs of lake Okunovka, with random numbers of their
  // own. Each picture is a whole bunch of leaves on their stalks, because they grow in closed
  // carpets. The flowers in the lower corners are cut out by the shader and shown on their own.
  seed = 94127
  // A smooth leaf, its two halves in different light. `broad` is how far along it is widest.
  function blade(x, y, a, l, w, [dark, light, vein], broad = .58) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    for (const side of [-1, 1]) {
      g.fillStyle = side < 0 ? dark : light
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(side * w * .5, -l * .12, side * w * 1.1, -l * (broad - .28), side * w, -l * broad)
      g.bezierCurveTo(side * w * .9, -l * (broad + .25), side * w * .4, -l * .96, 0, -l)
      g.fill()
    }
    stroke(g, vein, 1.5, 0, 0, 0, -l * .93)
    g.restore()
  }
  const stalk = (colour, wide, x, y, u, v) => {
    g.strokeStyle = colour
    g.lineWidth = wide
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + .35 * (u - x), y + .75 * (v - y), u, v)
    g.stroke()
  }
  // Where the leaves of a bunch sit, with their stalks behind them. The lowest come first, because
  // the upper ones hang over them. The sides hang a little lower.
  const bunch = (count, reach, top, depth, colours, wide) => {
    const leaves = Array.from({ length: count }, (_, i) => {
      const t = 1 - (i + .7 * rand()) / count, u = 2 * ((.618 * i + .2 * rand() + .4) % 1) - 1
      return [128 + reach * u * (1 - .4 * t), top + depth * t + 20 * u * u, u, t]
    })
    for (const [x, y, , t] of leaves) stalk(colours[t > .5 ? 0 : 1], wide, 114 + 28 * rand(), 256, x, y)
    return leaves
  }
  // Bogbean: three smooth leaflets on every stalk, half folded together, so that one side of them
  // is in the light. It gets dark between the lower ones.
  paint(tile.bogbean, () => {
    const greens = [['#4d7a47', '#79a077', '#a5c9a4'], ['#5d8757', '#97be9c', '#cbe3cb'], ['#3f643a', '#6c916c', '#93b68f'], ['#2a4529', '#406545', '#5c8059']]
    for (const [n, [x, y, u, t]] of bunch(9, 66, 80, 84, ['#3f5a33', '#5d7d49'], 3.6).entries()) {
      const hues = greens[t > .6 ? 2 + n % 2 : [1, 0, 2, 1, 0][n % 5]], lean = .5 * u + .9 * (rand() - .5), l = 56 + 14 * rand(), fold = .8 + .5 * rand()
      for (const way of rand() < .5 ? [-1, 1, 0] : [1, -1, 0]) blade(x, y, lean + way * (fold + .3 * rand()), l * (way ? .94 : 1), 18 * (.75 + .35 * rand()), hues)
    }
    // A spike of fringed white stars, pink in the bud.
    stroke(g, '#8d9b66', 3, 30, 256, 30, 172)
    for (let k = 0; k < 17; k++) {
      const x = 30 + (k % 2 ? 1 : -1) * (10 - .45 * k) * (.6 + .5 * rand()), y = 244 - 4.4 * k
      if (k > 13) oval(g, '#dba9b0', x, y, 3.2, 4)
      else for (let n = 0; n < 5; n++) oval(g, n % 2 ? '#fbfaf6' : '#ecebe4', x + 4 * cos(1.257 * n), y + 4 * sin(1.257 * n), 3.8, 2.1, 1.257 * n)
    }
  })
  // Marsh cinquefoil: stems with leaves like a hand, five to seven toothed leaflets each, and
  // dark red stars at the top.
  paint(tile.cinquefoil, () => {
    const greens = [['#4c7341', '#6c9b6b', '#a0c79c'], ['#5d8f66', '#95c298', '#cbe6cd'], ['#3d6038', '#5a8a58', '#8db38a'], ['#29462b', '#4b6e4d', '#6d9370']]
    const finger = (x, y, a, l, w, [dark, light, vein]) => {
      g.save()
      g.translate(x, y)
      g.rotate(a)
      for (const side of [-1, 1]) {
        g.fillStyle = side < 0 ? dark : light
        g.beginPath()
        g.moveTo(0, 0)
        for (let k = 1; k <= 12; k++) g.lineTo(side * w * Math.sin(PI * (k / 12.6) ** 1.25) * (k % 2 ? 1.16 : .84), -l * k / 12)
        g.lineTo(0, -l)
        g.fill()
      }
      stroke(g, vein, 1.2, 0, 0, 0, -l * .92)
      g.restore()
    }
    for (const [x, y, u, t] of bunch(17, 94, 54, 146, ['#5e4436', '#8a6450'], 2.3)) {
      const hues = greens[t > .6 ? 2 + Math.floor(2 * rand()) : Math.floor(3 * rand())], lean = .8 * u + .9 * (rand() - .5), l = 30 + 13 * rand(), count = rand() < .4 ? 7 : 5
      for (let k = count - 1; k >= 0; k--) {
        const way = (k % 2 ? 1 : -1) * Math.ceil(k / 2) / Math.floor(count / 2)
        finger(x, y, lean + 1.7 * way, l * (1 - .24 * Math.abs(way)), 7, hues)
      }
    }
    for (const [x, y] of [[92, 20], [148, 14], [182, 30]]) {
      stalk('#7d5648', 2, 128, 150, x, y)
      for (let n = 0; n < 5; n++) blade(x, y, 1.257 * n + .3, 11, 4.2, ['#89324e', '#9b405f', '#733639'], .4)
      oval(g, '#5a2233', x, y, 3.6, 3.6)
    }
  })
  // Water arum: glossy heart-shaped leaves, each on its own stalk.
  paint(tile.calla, () => {
    const greens = [['#476e24', '#67943a', '#9dbd70'], ['#5a8434', '#86ad5c', '#c2d9a4'], ['#3a5c1e', '#54802e', '#82a558'], ['#2a4518', '#43692a', '#64883f']]
    const heart = (x, y, a, l, wide, [dark, light, vein]) => {
      g.save()
      g.translate(x, y)
      g.rotate(a)
      g.scale(wide, 1)
      for (const side of [-1, 1]) {
        g.fillStyle = side < 0 ? dark : light
        g.beginPath()
        g.moveTo(0, 0)
        g.bezierCurveTo(side * l * .12, l * .24, side * l * .52, l * .16, side * l * .5, -l * .22)
        g.bezierCurveTo(side * l * .47, -l * .56, side * l * .16, -l * .66, 0, -l * .84)
        g.fill()
        for (const k of [.2, .36]) {
          g.strokeStyle = vein
          g.lineWidth = .8
          g.beginPath()
          g.moveTo(0, 0)
          g.bezierCurveTo(side * l * k * 1.2, -l * .05, side * l * k * 1.1, -l * .5, 0, -l * .8)
          g.stroke()
        }
      }
      stroke(g, vein, 2, 0, 0, 0, -l * .8)
      // The sky on the wax of the leaf.
      oval(g, '#dcebd455', l * .24, -l * .3, l * .11, l * .27, -.15)
      g.restore()
    }
    for (const [x, y, u, t] of bunch(6, 80, 92, 64, ['#55713a', '#7d9a4e'], 4.4))
      heart(x, y, .5 * u + 1.1 * (rand() - .5), 88 + 24 * rand(), .72 + .22 * rand(), greens[t > .6 ? 2 + Math.floor(2 * rand()) : Math.floor(3 * rand())])
    // The white bract with its short club of flowers, and the red berries.
    stroke(g, '#7d9a4e', 4, 30, 256, 30, 232)
    heart(30, 233, .1, 52, .86, ['#e4e4d2', '#f2f1e4', '#cfd4b4'])
    oval(g, '#c3cc6a', 31, 220, 5, 11.5, .1)
    stroke(g, '#7d9a4e', 4, 226, 256, 226, 226)
    oval(g, '#8f2f42', 226, 211, 11, 17)
    for (let k = 0; k < 30; k++) {
      const t = k / 30, out = 12 * Math.sqrt(1 - (2 * t - 1) ** 2) * cos(2.4 * k)
      oval(g, ['#bb4960', '#a93a4d', '#cf6a78'][k % 3], 226 + out, 229 - 37 * t, 4.4, 4.4)
      oval(g, '#e39aa2', 225 + out, 227.8 - 37 * t, 1.3, 1.3)
    }
  })
  // Yellow loosestrife: one stem with leaves in twos and threes under a pyramid of yellow
  // flowers. The card is about half as wide as high, so everything is drawn wider than it is.
  paint(tile.loosestrife, () => {
    const greens = [['#4b5f36', '#5d7541', '#8fa66b'], ['#718e44', '#7d915a', '#b3cc86'], ['#8aa862', '#c7dd99', '#d9ebb4']]
    g.translate(128, 254)
    g.scale(1.75, 1)
    stroke(g, '#7d8a4c', 3, 0, 0, 0, -238)
    for (let k = 0; k < 11; k++) {
      const y = -26 - 15.5 * k, l = 34 - 13 * Math.abs(k / 10 - .45)
      for (const a of k % 2 ? [-1.1, .95] : [-.8, .3, 1.15]) blade(0, y, a + .5 * (rand() - .5), l * (Math.abs(a) < .5 ? .6 : 1), 5.6, greens[k > 7 ? 1 + Math.floor(2 * rand()) : Math.floor(2.4 * rand())], .42)
    }
    for (let k = 0; k < 46; k++) {
      const t = k / 46, y = -176 - 66 * t, reach = 17 * (1 - t) ** .8 + 2, x = reach * (2 * rand() - 1)
      if (k % 3 === 0) stroke(g, '#8b9a4a', 1, 0, y + 7, x, y)
      for (let n = 0; n < 5; n++) oval(g, ['#ddc926', '#f8ea2e', '#e8d62a'][(n + k) % 3], x + 2.6 * cos(1.257 * n + k), y + 2.6 * sin(1.257 * n + k), 2.4, 1.6, 1.257 * n + k)
      oval(g, '#c39a1e', x, y, .9, .9)
    }
  })
  const texture = new T.CanvasTexture(canvas)
  texture.premultiplyAlpha = true
  texture.anisotropy = 2
  texture.userData.heads = heads
  return texture
}
