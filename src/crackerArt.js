// Box art for the two packs, in the loud comic style of the kiosks. A great
// spotted woodpecker knocks on a birch, and an eagle owl says its one word.
const { PI, sin, cos } = Math
const shape = (g, colour, path) => {
  g.fillStyle = colour
  g.fill(new Path2D(path))
}
function oval(g, colour, x, y, rx, ry, turn = 0) {
  g.fillStyle = colour
  g.beginPath()
  g.ellipse(x, y, rx, ry, turn, 0, 2 * PI)
  g.fill()
}
function star(g, colour, x, y, r, points, inner = .55, turn = 0) {
  g.fillStyle = colour
  g.beginPath()
  for (let i = 0; i < 2 * points; i++) {
    const a = turn + i * PI / points, d = i % 2 ? r * inner : r * (.88 + .12 * sin(i * 2.6))
    g.lineTo(x + sin(a) * d, y - cos(a) * d)
  }
  g.fill()
}
function word(g, text, x, y, size, fill, edge, { turn = 0, limit = 280, line = size * .2 } = {}) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.font = `900 ${size}px "Arial Black", Arial, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  if (edge) {
    g.lineWidth = line
    g.strokeStyle = edge
    g.strokeText(text, 0, 0, limit)
  }
  g.fillStyle = fill
  g.fillText(text, 0, 0, limit)
  g.restore()
}
// Draw inside a w × h frame, whatever its size on the sheet.
function frame(g, x, y, w, h, wide, tall, paint) {
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.translate(x, y)
  g.scale(w / wide, h / tall)
  paint()
  g.restore()
}

export function petardFront(g, x, y, w, h) {
  frame(g, x, y, w, h, 300, 440, () => {
    g.fillStyle = '#f5b92c'
    g.fillRect(0, 0, 300, 440)
    g.fillStyle = '#ffd65a'
    for (let i = 0; i < 14; i++) {
      const a = i * PI / 7, b = a + PI / 14
      g.beginPath()
      g.moveTo(196, 214)
      g.lineTo(196 + 500 * cos(a), 214 + 500 * sin(a))
      g.lineTo(196 + 500 * cos(b), 214 + 500 * sin(b))
      g.fill()
    }
    // Birch trunk.
    shape(g, '#f4efdf', 'M214 78 C210 160 220 250 210 372 L276 372 C268 250 276 160 270 78 Z')
    shape(g, '#d9d2bd', 'M250 78 C254 180 246 270 254 372 L276 372 C268 250 276 160 270 78 Z')
    for (const [a, b, c] of [[216, 112, 26], [248, 138, 22], [217, 206, 20], [240, 238, 30], [214, 286, 24], [246, 322, 22], [218, 350, 20]])
      shape(g, '#2a2526', `M${a} ${b} q${c / 2} -7 ${c} 0 q${-c / 2} 6 ${-c} 0 Z`)
    // The knock.
    star(g, '#d6301f', 226, 170, 47, 11, .56)
    star(g, '#fff3c4', 226, 170, 33, 11, .55, .1)
    // Tail, body, wing and red vent of a great spotted woodpecker.
    shape(g, '#1c1a22', 'M118 268 L76 356 L92 351 L98 362 L112 350 L142 290 Z')
    oval(g, '#fff0d2', 150, 236, 35, 68, .2)
    oval(g, '#dc3322', 139, 291, 22, 20, .4)
    shape(g, '#1c1a22', 'M160 158 C108 162 84 226 98 306 C126 306 152 262 158 210 Z')
    oval(g, '#fff0d2', 127, 222, 11, 29, .24)
    for (let i = 0; i < 4; i++) oval(g, '#fff0d2', 104 + 2.4 * i, 296 - 15 * i, 9, 2.7, .3)
    oval(g, '#1c1a22', 160, 152, 35, 32)
    oval(g, '#fff0d2', 171, 162, 20, 14, .1)
    shape(g, '#1c1a22', 'M188 160 C178 170 172 184 160 192 L178 190 C186 182 192 172 194 162 Z')
    shape(g, '#e2331f', 'M126 144 C128 104 176 98 192 132 C172 122 146 126 126 144 Z')
    shape(g, '#e2331f', 'M132 128 L112 112 L136 116 L128 98 L152 110 Z')
    oval(g, '#ffffff', 177, 143, 7.5, 8)
    oval(g, '#141218', 179.5, 143, 4, 4.6)
    shape(g, '#514e5a', 'M190 144 L230 168 L189 164 Z')
    g.strokeStyle = '#8a6a3a'
    g.lineWidth = 5
    g.lineCap = 'round'
    for (const [a, b] of [[178, 236], [172, 266]]) {
      g.beginPath()
      g.moveTo(a, b)
      g.lineTo(214, b - 7)
      g.moveTo(a + 26, b - 5)
      g.lineTo(217, b + 5)
      g.stroke()
    }
    word(g, 'ТУК!', 62, 196, 44, '#ffffff', '#d6301f', { turn: -.24, limit: 104 })
    word(g, 'ТУК!', 54, 256, 32, '#ffffff', '#d6301f', { turn: .12, limit: 78 })
    word(g, 'ДЯТЕЛ', 150, 52, 78, '#e2331f', '#fff6dc', { turn: -.03, limit: 262, line: 17 })
    // Teal foot with the plain facts.
    g.fillStyle = '#167f7a'
    g.fillRect(0, 372, 300, 68)
    g.fillStyle = '#fff6dc'
    g.fillRect(0, 369, 300, 5)
    word(g, 'ПЕТАРДЫ', 112, 407, 40, '#fff6dc', null, { limit: 190 })
    star(g, '#ffd65a', 252, 404, 33, 12, .78)
    word(g, '20', 252, 398, 27, '#b3261a', null, { limit: 44 })
    word(g, 'ШТУК', 252, 417, 12, '#b3261a', null, { limit: 44 })
  })
}

function owlFace(g) {
  // Ear tufts, facial discs and very round eyes, drawn around 0, 0.
  shape(g, '#6e4a2c', 'M-66 -44 L-88 -112 L-34 -72 Q0 -82 34 -72 L88 -112 L66 -44 C92 20 70 104 0 108 C-70 104 -92 20 -66 -44 Z')
  shape(g, '#3b261a', 'M-66 -44 L-88 -112 L-44 -66 Z M66 -44 L88 -112 L44 -66 Z')
  for (let row = 0; row < 3; row++) for (let i = -3 + row; i <= 3 - row; i++)
    shape(g, '#332016', `M${i * 17 - 5} ${54 + 15 * row} l5 13 l5 -13 Z`)
  for (const k of [-1, 1]) {
    oval(g, '#d0a565', 33 * k, -4, 39, 42)
    oval(g, '#8a5d34', 33 * k, -4, 32, 34)
    oval(g, '#1a1213', 33 * k, -4, 29, 30)
    oval(g, '#ff8f16', 33 * k, -4, 25.5, 26.5)
    oval(g, '#ffc33d', 33 * k, -9, 20, 18)
    oval(g, '#0d0a10', 33 * k, -4, 14, 15)
    oval(g, '#ffffff', 33 * k + 6, -11, 4.6, 5)
  }
  shape(g, '#24161a', 'M-76 -58 L-6 -26 L0 -14 L6 -26 L76 -58 L10 -44 L0 -34 L-10 -44 Z')
  shape(g, '#e7dcc4', 'M0 2 L-11 22 Q0 58 11 22 Z')
  shape(g, '#2b2024', 'M0 16 L-7 27 Q0 50 7 27 Z')
}

export function owlFront(g, x, y, w, h) {
  frame(g, x, y, w, h, 400, 300, () => {
    const night = g.createRadialGradient(130, 120, 20, 180, 150, 300)
    night.addColorStop(0, '#2f3a63')
    night.addColorStop(.6, '#171a31')
    night.addColorStop(1, '#0b0a14')
    g.fillStyle = night
    g.fillRect(0, 0, 400, 300)
    shape(g, '#f3e3a4', 'M342 21 A27 27 0 1 0 364 56 A24 24 0 1 1 342 21 Z')
    for (let i = 0; i < 26; i++) oval(g, '#fff6d6', (i * 151.7) % 400, (i * 57.3) % 170, 1 + i % 3 * .3, 1 + i % 3 * .3)
    for (let i = 0; i < 13; i++) {
      const at = 8 + i * 33, tall = 46 + 26 * sin(i * 2.7)
      shape(g, '#0c1512', `M${at} ${250 - tall} L${at + 21} 262 L${at - 21} 262 Z`)
    }
    g.save()
    g.translate(118, 128)
    g.scale(1.06, 1.06)
    owlFace(g)
    g.restore()
    word(g, 'ФИЛИН', 304, 108, 52, '#ffffff', '#c2185b', { limit: 172, line: 11 })
    star(g, '#ec1f78', 302, 186, 70, 13, .62)
    star(g, '#ffd23c', 302, 186, 52, 13, .66, .12)
    word(g, 'УХ!', 300, 187, 40, '#1a1020', null, { turn: -.1, limit: 90 })
    g.fillStyle = '#ec1f78'
    g.fillRect(0, 254, 400, 46)
    word(g, 'БОЛЬШИЕ ПЕТАРДЫ · 4 ШТ', 200, 278, 25, '#ffffff', null, { limit: 372 })
  })
}

// Wrapped once around the fat tube, lettering along its length.
export function owlTube(g, x, y, w, h) {
  frame(g, x, y, w, h, 256, 256, () => {
    g.fillStyle = '#17151d'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      g.fillStyle = i % 2 ? '#ffffff07' : '#00000020'
      g.fillRect((i * 37) % 256, 0, 1 + i % 3, 256)
    }
    for (const side of [64, 192]) {
      g.save()
      g.translate(side, 66)
      g.scale(.5, .5)
      owlFace(g)
      g.restore()
      word(g, 'ФИЛИН', side, 158, 34, '#ffffff', null, { limit: 108 })
      word(g, 'УХ!', side, 204, 38, '#ff3d8f', null, { limit: 70, turn: -.08 })
    }
    g.fillStyle = '#e8c04a'
    g.fillRect(0, 8, 256, 5)
    g.fillRect(0, 240, 256, 5)
  })
}

// The small printed faces of the props share the same sheet as their packs.
// Keep the nicks and scuffs in the same places when a model is rebuilt.
export function crackerFinishes(g, areas) {
  let seed = 629
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const grain = (w, h, count, highlights = '#fff6de30', shadows = '#32180930') => {
    for (let i = 0; i < count; i++) {
      g.fillStyle = random() > .5 ? highlights : shadows
      g.fillRect(random() * w, random() * h, .5 + random() * 2, .5 + random() * 2)
    }
  }
  const shade = (w, h, colors) => {
    const line = g.createLinearGradient(0, 0, w, 0)
    colors.forEach((c, i) => line.addColorStop(i / (colors.length - 1), c))
    g.fillStyle = line
    g.fillRect(0, 0, w, h)
  }
  // Fold marks round the varnished sleeve and the overlap on the owl.
  for (const area of [areas.front, areas.tube]) {
    const [, , w, h] = area
    frame(g, ...area, w, h, () => {
      grain(w, h, 1600, '#ffefcf21', '#16090116')
      g.fillStyle = '#ffefd26b'
      g.fillRect(2, 0, 1.7, h)
      g.fillStyle = '#220e074b'
      g.fillRect(w - 4, 0, 2, h)
    })
  }
  frame(g, ...areas.wrap, 200, 280, () => {
    shade(200, 280, ['#7f3227', '#b84638', '#ad4031', '#b44236', '#9c3429'])
    for (const y of [15, 244]) {
      g.fillStyle = '#772d25'
      g.fillRect(0, y, 200, 12)
      g.fillStyle = '#f2d39c'
      g.fillRect(0, y + 3, 200, 4)
    }
    g.fillStyle = '#ecaf7877'
    g.fillRect(4, 0, 2, 280)
    g.fillStyle = '#712c22'
    g.fillRect(194, 0, 5, 280)
    word(g, 'ДЯТЕЛ', 100, 142, 35, '#f8e5bd', null, { turn: -PI / 2 })
    star(g, '#f2b639', 100, 54, 17, 10)
    grain(200, 280, 2600)
  })
  frame(g, ...areas.tip, 106, 54, () => {
    g.fillStyle = '#dca935'
    g.fillRect(0, 0, 106, 54)
    grain(106, 54, 1600, '#ffe5a186', '#8a461774')
  })
  frame(g, ...areas.cord, 48, 72, () => {
    g.fillStyle = '#266342'
    g.fillRect(0, 0, 48, 72)
    for (let i = -1; i < 13; i++) for (let j = 0; j < 6; j++) {
      const odd = (i + j) & 1
      oval(g, odd ? '#5c9e52' : '#85b660', i * 4, j * 12 + odd * 6, 2.5, 6, odd ? -.45 : .45)
    }
  })
  frame(g, ...areas.fold, 152, 90, () => {
    g.fillStyle = '#c91d5d'
    g.fillRect(0, 0, 152, 90)
    for (let i = 0; i < 90; i++) {
      g.fillStyle = i % 2 ? '#6d173242' : '#ff9ba537'
      g.fillRect(random() * 152, random() * 32, random() * 2, 90)
    }
    grain(152, 90, 540)
  })
  frame(g, ...areas.flap, 160, 100, () => {
    g.fillStyle = '#d8b47c'
    g.fillRect(0, 0, 160, 100)
    shape(g, '#927454', 'M0 0 L35 51 L0 100 Z M160 0 L125 51 L160 100 Z')
    shape(g, '#e4c891', 'M0 100 L36 47 L124 47 L160 100 Z')
    g.fillStyle = '#8f6643'
    g.fillRect(34, 46, 92, 2)
    oval(g, '#705236', 80, 0, 19, 14)
    grain(160, 100, 740)
  })
  frame(g, ...areas.tank, 120, 128, () => {
    shade(120, 128, ['#1d5278', '#236b9d', '#378fc0', '#257eb3', '#246b99', '#19466c'])
    for (const x of [8, 109]) {
      g.fillStyle = '#b4f4ff48'
      g.fillRect(x, 2, 2, 124)
    }
    word(g, 'ИСКРА', 60, 22, 15, '#e2f0ef', null, { limit: 63 })
    grain(120, 128, 490, '#ffffff12', '#000a1011')
  })
  frame(g, ...areas.shield, 106, 128, () => {
    shade(106, 128, ['#747477', '#d0d1ce', '#a3a6a6', '#ebece9', '#989da0'])
    for (const x of [26, 53, 80]) {
      oval(g, '#ebece9', x, 41, 8, 17)
      oval(g, '#2e3030', x, 39, 8, 16)
      oval(g, '#161a1c', x, 34, 7, 11)
    }
    grain(106, 128, 710, '#ffffff2b', '#1f34451c')
  })
}
