// Drawn faces for what the pharmacy sells without a prescription, and for the
// wine and beer that only stand on the shelves of the corner shop.
const remedy = (k) => {
  const { H, rect, oval, path, at, say, lin, daisy, leaf, sealed } = k
  return {
    askorbinka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#ffcd44', '#ffa126', '#e05410'))
      for (const y of [0, H - 6]) {
        rect(0, y, 200, 6, lin(0, y, 0, y + 6, '#aea692', '#fffdec', '#dad1b9'))
        for (let i = 1; i < 6; i++) rect(10 + i * 30, y, 1, 6, '#8c6e566b')
      }
      oval(30, 30, 19, 19, '#fb9920', 0, '#ffefaa', 3)
      for (let i = 0; i < 8; i++) at(30, 30, Math.PI * i / 4, () => {
        path('M0 0L17 0', null, '#fff4c4', 1.5)
        oval(14, 4, 2.2, 1, '#ffdf6b')
      })
      leaf(31, 13, 14, 1.3)
      say('АСКОРБИНКА', 108, 31, 22, '#fffbea', { font: 'black', edge: '#ae3b0c', weight: 3, width: 113 })
      say('с глюкозой', 105, 46, 14, '#fffada', { font: 'script', width: 92 })
      oval(178, 29, 11, 12, '#fff5d5')
      say('C', 178, 35, 16, '#567c2e', { font: 'black' })
    },
    shipovnik() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#ead5a6', '#fff8df', '#fbf1da', '#ecd7ad'))
      rect(0, 0, 200, 22, '#8e2320')
      rect(0, H - 14, 200, 14, '#3f7a3a')
      for (const y of [4, 16, H - 10]) rect(0, y, 200, 2, '#f3cd73')
      say('СИРОП', 100, 47, 21, '#3f7a3a', { width: 160 })
      say('ШИПОВНИКА', 100, 74, 27, '#8e2320', { font: 'black', width: 184 })
      path('M14 152 Q70 96 186 104', null, '#6a8a45', 5)
      path('M34 85 H94 M106 85 H166', null, '#c79342', 1.8)
      path('M100 81L104 85L100 89L96 85Z', '#b06322')
      for (const [x, y, a] of [[58, 118, -2.2], [96, 104, 0.9], [138, 104, -1.9], [170, 106, 0.8], [36, 134, 0.7]]) leaf(x, y, 27, a)
      for (const [x, y] of [[76, 132], [118, 126], [156, 126]]) at(x, y, 0.2, () => {
        path('M-6 17 L0 29 L6 17 Z', '#5a3a20')
        oval(0, 0, 13, 19, lin(-13, 0, 13, 0, '#e2452f', '#f57a55', '#b8241c'))
        oval(-4, -7, 3, 6, '#ffffff77', 0.3)
      })
      say('с витамином C', 100, H - 20, 15, '#5a3a20', { font: 'script' })
    },
    romashka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#cfe9f3', '#f4f8e4'))
      rect(0, 0, 200, 78, '#2f7f55')
      say('РОМАШКА', 100, 46, 34, 'white', { font: 'black', width: 182 })
      say('аптечная', 100, 68, 21, '#ffe58a', { font: 'script' })
      for (const [x, y, r, a] of [[54, 158, 37, -0.1], [140, 142, 41, 0.08], [98, 212, 44, 0]]) {
        path(`M${x} ${y} Q${x + 60 * a} ${(y + H) / 2} ${100 + (x - 100) * 0.5} ${H}`, null, '#5f9a4a', 5)
        leaf(x + 2, y + 34, 32, a * 13 + .3)
        oval(x + 2, y + 4, r * .9, r * .96, '#637b7940')
        daisy(x, y, r)
        for (let i = 0; i < 9; i++) at(x, y, 2 * Math.PI * i / 9, () => oval(r * .16, 0, 1.75, 1.5, '#cd831a'))
      }
      for (const [x, y, a] of [[60, 250, -2.4], [142, 236, -0.6], [156, 264, -0.3]]) leaf(x, y, 34, a, '#6fa552')
      rect(0, H - 42, 200, 42, '#2f7f55')
      say('чай травяной, 20 пакетиков', 100, H - 16, 17, 'white', { width: 184 })
    },
  }
}

const wine = (k) => {
  const { H, rect, oval, path, at, say, lin, gold, leaf, mountains, wheat, star } = k
  const frame = (paper, edge) => {
    rect(0, 0, 200, H, paper)
    rect(9, 9, 182, H - 18, null, edge, 4)
    rect(15, 15, 170, H - 30, null, edge, 1.5)
  }
  const grapes = (x, y, r, light, dark) => {
    leaf(x, y - r, r * 4, -0.5, '#5d8a3a')
    leaf(x, y - r, r * 4, -2.5, '#4c7a30')
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j; i++) {
      const u = x + (i - (4 - j) / 2) * r * 1.8, v = y + j * r * 1.6
      oval(u, v, r, r, dark)
      oval(u - r * 0.2, v - r * 0.2, r * 0.62, r * 0.62, light)
      oval(u - r * 0.35, v - r * 0.4, r * 0.2, r * 0.2, '#ffffffaa')
    }
  }
  return {
    saperavi() {
      frame('#f6ecd6', '#7c1d2c')
      grapes(100, 66, 13, '#6a3a78', '#371942')
      say('САПЕРАВИ', 100, 216, 33, '#7c1d2c', { font: 'serif', width: 158 })
      say('красное сухое', 100, 246, 20, '#4a2a1c', { font: 'script' })
      at(0, 0, 0, () => mountains(312, 44, '#a8707a', '#d9b8b4'))
      say('0,75 л', 100, 336, 18, '#4a2a1c')
    },
    kindz() {
      frame('#7c1826', '#e2bd58')
      star(100, 82, 44, 12, '#e2bd58', 0.72)
      oval(100, 82, 29, 29, '#7c1826')
      grapes(100, 66, 6, '#f3d67c', '#c8923a')
      say('КИНДЗ-', 100, 170, 31, '#f3d67c', { font: 'serif', width: 154 })
      say('МАРАУЛИ', 100, 204, 31, '#f3d67c', { font: 'serif', width: 158 })
      say('красное', 100, 246, 22, 'white', { font: 'script' })
      say('полусладкое', 100, 272, 22, 'white', { font: 'script' })
      say('0,75 л', 100, 326, 18, '#f3d67c')
    },
    kagor() {
      frame('#23161a', '#c8923a')
      rect(26, 40, 148, 56, gold)
      say('КАГОР', 100, 83, 42, '#3a1016', { font: 'serif', width: 136 })
      grapes(100, 140, 13, '#8c3a5a', '#4a1430')
      say('десертное', 100, 276, 25, '#f3d67c', { font: 'script' })
      say('0,75 л', 100, 326, 18, '#f3d67c')
    },
    muskat() {
      frame('#fffbe9', '#b88a2c')
      grapes(100, 62, 13, '#e6dc74', '#a8a03a')
      say('МУСКАТ', 100, 216, 36, '#8a6414', { font: 'serif', width: 156 })
      say('белое', 100, 250, 23, '#4f6a2c', { font: 'script' })
      say('полусладкое', 100, 278, 23, '#4f6a2c', { font: 'script' })
      say('0,75 л', 100, 326, 18, '#8a6414')
    },
    rkats() {
      frame('#eef3e6', '#2f6a4a')
      mountains(150, 96, '#5d8f74', '#b9d2cc')
      rect(17, 148, 166, 6, '#2f6a4a')
      say('РКАЦИТЕЛИ', 100, 206, 29, '#2f6a4a', { font: 'serif', width: 158 })
      say('белое сухое', 100, 240, 23, '#6a5a1c', { font: 'script' })
      grapes(100, 272, 6, '#e6dc74', '#a8a03a')
      say('0,75 л', 100, 338, 17, '#2f6a4a')
    },
    zhiguli() {
      rect(0, 0, 200, H, '#f4e3b2')
      rect(0, 0, 200, 14, '#b3241c')
      rect(0, H - 14, 200, 14, '#b3241c')
      oval(100, 128, 84, 92, '#f9efcf', 0, '#c8923a', 5)
      for (const s of [-1, 1]) wheat(100 + s * 46, 200, 118, s * 0.32)
      path('M72 88 H124 V166 Q98 174 72 166 Z', lin(72, 0, 124, 0, '#d98a1c', '#f7c552', '#e09a24'))
      path('M124 102 C150 100 150 150 124 150', null, '#e9eef0', 7)
      for (const [x, y, r] of [[78, 86, 13], [98, 80, 16], [118, 86, 13]]) oval(x, y, r, r * 0.8, '#fffdf2')
      rect(0, 216, 200, 62, '#b3241c')
      say('ЖИГУЛЁВСКОЕ', 100, 257, 27, 'white', { font: 'black', width: 188 })
      say('пиво светлое', 100, 308, 23, '#6a3a14', { font: 'script' })
      say('0,5 л', 100, 334, 18, '#6a3a14')
    },
  }
}

export const cellar = { remedy, wine }
