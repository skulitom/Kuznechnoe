// Tins, jars, cereals, pasta, tea, coffee, sweets and bottles. Faces are
// 200 units wide. Each department shares one drawing kit.
const cream = '#fff8e2', ink = '#1d2230'

// White, sky blue and indigo facets of the state standard condensed milk tin.
export function facets({ rect, path }, sky, deep, H) {
  rect(0, 0, 200, H, sky)
  const q = H / 200
  rect(16, 10 * q, 168, 180 * q, 'white')
  path(`M16 ${22 * q} L70 ${104 * q} L16 ${186 * q} Z M184 ${22 * q} L130 ${104 * q} L184 ${186 * q} Z`, deep)
  path(`M44 ${122 * q} H156 L176 ${190 * q} H24 Z`, deep)
  path(`M16 ${120 * q} L56 ${190 * q} H16 Z M184 ${120 * q} L144 ${190 * q} H184 Z`, 'white')
  path(`M18 ${118 * q} L60 ${190 * q} M182 ${118 * q} L140 ${190 * q} M18 ${14 * q} L60 ${74 * q} M182 ${14 * q} L140 ${74 * q}`, null, sky, 5)
  const badge = `M100 ${40 * q} L122 ${58 * q} L158 ${50 * q} L192 ${92 * q} L160 ${134 * q} L122 ${138 * q} L100 ${157 * q} L78 ${138 * q} L40 ${134 * q} L8 ${92 * q} L42 ${50 * q} L78 ${58 * q} Z`
  path(badge, sky, sky, 13)
  path(badge, sky, 'white', 6)
  path(`M100 ${50 * q} L110 ${58 * q} H90 Z M100 ${147 * q} L110 ${139 * q} H90 Z`, 'white')
}

const tins = (k) => {
  const { H, rect, oval, path, at, say, lin, rad, gold, cow, daisy, ball, leaf, fish, mountains, rand } = k
  function round(base, rim = gold) {
    rect(0, 0, 200, 200, rim)
    oval(100, 100, 95, 95, base)
  }
  function peas(y, n, colors) {
    for (let i = 0; i < n; i++) ball(rand() * 200, y + rand() * (H - y), 12, ...colors)
  }
  return {
    sgush() {
      facets(k, '#1c9ad8', '#2a1b69', H)
      say('МОЛОКО', 100, 95, 37, 'white', { font: 'black', width: 146 })
      say('ЦЕЛЬНОЕ СГУЩЕННОЕ', 100, 114, 17, 'white', { width: 136 })
      say('С САХАРОМ', 100, 131, 16, 'white', { width: 92 })
      say('ГОСТ', 100, 174, 20, 'white')
      say('31688–2012', 100, 187, 12, 'white')
      say('ЖИРНОСТЬ 8,5%', 40, 160, 7.6, '#1c9ad8', { tilt: 1.02, width: 54 })
      say('ЖИРНОСТЬ 8,5%', 160, 160, 7.6, '#1c9ad8', { tilt: -1.02, width: 54 })
    },
    varenka() {
      rect(0, 0, 200, H, '#8c4a13')
      path('M0 118 Q52 92 104 120 T200 108 V200 H0 Z', lin(0, 104, 0, 150, '#3da4e2', '#d5f0fb'))
      for (const [x, y] of [[40, 130], [120, 134], [176, 126]]) for (const d of [-9, 0, 10]) oval(x + d, y - (d ? 0 : 4), 10, 6, 'white')
      path('M0 150 Q60 132 110 148 T200 142 V200 H0 Z', lin(0, 140, 0, 200, '#8ccb3c', '#3f9a2d'))
      cow(46, 158, 0.62)
      cow(150, 160, 0.6, -1)
      for (const [x, y] of [[18, 190], [96, 187], [118, 193], [184, 189]]) daisy(x, y, 7)
      rect(52, 10, 96, 25, '#22150e', 'white', 2)
      say('ГЛАВПРОДУКТ', 100, 29, 16, 'white', { width: 86, tall: 1.12 })
      path('M56 38 Q100 48 144 38', null, '#d63a2c', 3)
      say('СГУЩЕНКА', 100, 73, 34, 'white', { font: 'black', width: 172, edge: '#5b2b08', weight: 3 })
      say('ВАРЕНАЯ', 100, 96, 23, '#f6c97a', { font: 'black', width: 118 })
      say('с сахаром', 100, 112, 13, 'white', { font: 'script' })
    },
    kakao() {
      facets(k, '#8f5a2b', '#3b1d10', H)
      say('КАКАО', 100, 94, 40, 'white', { font: 'black', width: 140 })
      say('СО СГУЩЕННЫМ МОЛОКОМ', 100, 113, 15, 'white', { width: 140 })
      say('И САХАРОМ', 100, 130, 15, 'white')
      say('ГОСТ', 100, 178, 20, 'white')
    },
    goroshek() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#0f6a37', '#0a4a28'))
      peas(136, 60, ['#d8ec70', '#7ab82b', '#3c7517'])
      oval(100, 54, 38, 38, rad(100, 54, 38, '#7cc4ef', '#1c62ab', '#0c376e'))
      for (const r of [12, 26]) oval(100, 54, r, 38, null, 0, '#ffffff99', 1.6)
      path('M62 54 H138 M68 36 H132 M68 72 H132', null, '#ffffff99', 1.6)
      path('M6 76 Q100 58 194 76 V112 Q100 94 6 112 Z', '#d8232a', 'white', 3)
      say('ГЛОБУС', 100, 101, 34, 'white', { font: 'black', width: 156 })
      say('ЗЕЛЕНЫЙ ГОРОШЕК', 100, 128, 17, '#ffe978', { width: 172 })
    },
    kukuruza() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#0b7a3d', '#07562c'))
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) ball(8 + i * 23 + (j % 2) * 11, 146 + j * 16, 13, '#fff09a', '#f7c51e', '#c77d0b')
      leaf(4, 136, 74, 0.2)
      leaf(196, 138, 74, Math.PI - 0.2)
      oval(100, 58, 88, 34, '#f6e71d')
      oval(100, 58, 82, 29, '#0d7a3d')
      say('Bonduelle', 100, 69, 34, 'white', { font: 'slant', width: 150 })
      say('КУКУРУЗА', 100, 118, 28, '#ffe43c', { font: 'black', width: 164 })
      say('сладкая', 100, 134, 14, 'white', { font: 'script' })
    },
    tushonka() {
      rect(0, 0, 200, H, '#efe0bd')
      rect(0, 0, 200, 9, '#7c2219')
      rect(0, H - 9, 200, 9, '#7c2219')
      // A front-on bull's head on the left of the plain paper label.
      path('M18 32 Q8 18 12 12 Q22 24 32 26 L52 26 Q62 24 72 12 Q76 18 66 32 L62 42 L56 74 Q42 88 28 74 L22 42 Z', '#6b2f16')
      path('M31 62 Q42 56 53 62 L51 76 Q42 82 33 76 Z', '#d79f7c')
      for (const x of [32, 52]) oval(x, 43, 3, 3.6, 'white')
      for (const x of [32, 52]) oval(x, 44, 1.8, 2, '#160b06')
      for (const x of [38, 46]) oval(x, 70, 2, 2.6, '#4a1f10')
      say('ГОВЯДИНА', 136, 41, 27, '#7c2219', { font: 'black', width: 112 })
      say('ТУШЕНАЯ', 136, 66, 24, '#7c2219', { font: 'black', width: 104 })
      say('ВЫСШИЙ СОРТ • ГОСТ', 136, 84, 11, ink, { width: 112 })
    },
    turist() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#ffd94a', '#f59a1f'))
      at(0, 62, 0, () => mountains(44, 66, '#2f6f55', '#5aa0b4'))
      path('M20 92 L46 56 L72 92 Z', '#d7331f')
      path('M46 56 L52 92 H40 Z', '#7c1a10')
      say('ЗАВТРАК', 122, 34, 28, '#c41f16', { font: 'black', width: 132, edge: 'white', weight: 5 })
      say('ТУРИСТА', 122, 60, 28, '#c41f16', { font: 'black', width: 132, edge: 'white', weight: 5 })
      say('РЫБНЫЙ • 240 г', 132, 90, 13, 'white', { edge: '#24543f', weight: 3 })
    },
    shproty() {
      round('#16130f')
      oval(100, 100, 88, 88, null, 0, '#d9ad45', 2)
      // The Riga skyline over a fan of smoked sprats.
      path('M24 98 V84 H38 V74 L43 58 L48 74 V84 H62 V70 H70 V52 L76 26 L82 52 V74 H96 V60 L101 40 L106 60 V78 H122 V66 L128 48 L134 66 V84 H156 V76 H166 V98 Z', '#d9ad45')
      rect(12, 98, 176, 35, '#b81d1b')
      say('ШПРОТЫ', 100, 126, 34, '#ffe9a0', { font: 'black', width: 158 })
      for (let i = 0; i < 4; i++) fish(60 + i * 27, 156 + Math.abs(i - 1.5) * -3, 52, -1.1 + i * 0.12, '#7a5317', '#f2cf72')
      rect(56, 171, 88, 17, '#16130f')
      say('в масле', 100, 184, 17, '#ffe9a0', { font: 'script' })
    },
    kilka() {
      round('#d3281c', '#c4c8ca')
      path('M8 116 Q100 86 192 116 A95 95 0 0 1 8 116 Z', '#f8efe0')
      for (let i = 0; i < 3; i++) fish(74 + i * 24, 128 + i * 13, 98, -0.09, '#3d6076', '#e4ecee')
      ball(42, 154, 17, '#ff8d61', '#dd2c16', '#8c130a')
      say('КИЛЬКА', 100, 66, 38, 'white', { font: 'black', width: 146 })
      say('В ТОМАТНОМ СОУСЕ', 100, 88, 15, '#ffe9a0', { width: 154 })
    },
    saira() {
      round('#1759a4', '#c4c8ca')
      path('M8 118 Q50 104 100 118 T192 114 A95 95 0 0 1 8 118 Z', '#5fb7e2')
      fish(100, 128, 150, -0.1, '#12355f', '#eef4f5')
      say('САЙРА', 100, 76, 42, 'white', { font: 'black', width: 142 })
      say('НАТУРАЛЬНАЯ', 100, 97, 16, '#ffe46b', { width: 130 })
      say('с добавлением масла', 100, 164, 12, 'white', { width: 116 })
    },
    tresk() {
      round('#123f79')
      oval(100, 100, 86, 86, null, 0, '#e2bd58', 3)
      path('M18 128 Q58 112 100 128 T182 126 L170 152 Q100 176 30 152 Z', '#e0a340')
      fish(100, 137, 124, 0, '#6d7544', '#f0ead0')
      say('ПЕЧЕНЬ', 100, 68, 33, '#ffe07a', { font: 'black', width: 140 })
      say('ТРЕСКИ', 100, 99, 33, '#ffe07a', { font: 'black', width: 140 })
      say('натуральная', 100, 179, 13, 'white', { font: 'script' })
    },
    kapusta() {
      round('#0f7a68', '#c4c8ca')
      for (let i = 0; i < 9; i++) path(`M${32 + i * 17} 188 q-16 -22 0 -42 t2 -${34 + i % 3 * 7}`, null, i % 2 ? '#0a3f2b' : '#79b23f', 7)
      path('M12 58 H188 V104 H12 Z', '#fff7df')
      say('МОРСКАЯ', 100, 79, 24, '#0c5a46', { font: 'black', width: 148 })
      say('КАПУСТА', 100, 100, 24, '#0c5a46', { font: 'black', width: 148 })
      say('дальневосточная', 100, 45, 14, 'white', { font: 'script' })
    },
    kabachok() {
      rect(0, 0, 200, H, '#fdf4d6')
      rect(0, 0, 200, 12, '#3f8a34')
      rect(0, H - 12, 200, 12, '#3f8a34')
      at(100, 118, -0.16, () => {
        path('M-68 -8 C-46 -28 34 -26 66 -10 C74 -4 74 8 66 13 C30 28 -48 26 -68 10 Z', lin(0, -24, 0, 24, '#b9d86b', '#6ba238', '#386b20'))
        path('M66 -7 L82 -14 L84 2 L67 8 Z', '#8aa14c')
        for (let i = 0; i < 5; i++) path(`M${-56 + i * 5} ${-9 + i * 5} Q0 ${-20 + i * 9} 62 ${-5 + i * 3}`, null, '#e4f0a866', 2)
      })
      say('ИКРА', 100, 47, 34, '#d2451a', { font: 'black', width: 128 })
      say('КАБАЧКОВАЯ', 100, 78, 27, '#2f6d28', { font: 'black', width: 172 })
      say('ГОСТ', 164, 144, 14, '#d2451a')
    },
    ogurtsy() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#fbf5d4', '#dfe9a6'))
      for (const [x, y, a] of [[60, 118, -0.35], [118, 126, 0.16], [150, 108, -0.62]]) at(x, y, a, () => {
        oval(0, 0, 40, 14, rad(0, 0, 38, '#b2cf56', '#5d9430', '#2d5a1a'))
        for (let i = 0; i < 9; i++) oval(-28 + i * 7, (i * 5) % 13 - 6, 1.7, 1.7, '#dcebaa')
      })
      leaf(8, 100, 46, 0.6)
      for (let i = 0; i < 7; i++) path(`M186 154 L${168 + i * 4} ${134 - i % 2 * 4}`, null, '#4c8f2d', 1.6)
      say('ОГУРЦЫ', 100, 47, 37, '#2c6a24', { font: 'black', width: 172 })
      say('солёные', 100, 74, 27, '#c8371c', { font: 'script' })
    },
    lecho() {
      rect(0, 0, 200, H, '#fff3d3')
      path('M0 98 Q100 76 200 98 V163 H0 Z', '#d2361a')
      for (const [x, y, col] of [[52, 118, '#e33119'], [102, 124, '#f6b51f'], [150, 118, '#4f9a2c']]) {
        path(`M${x} ${y - 20} C${x - 34} ${y - 32} ${x - 32} ${y + 22} ${x - 8} ${y + 32} Q${x} ${y + 24} ${x + 8} ${y + 32} C${x + 32} ${y + 22} ${x + 34} ${y - 32} ${x} ${y - 20} Z`, col, '#00000030', 2)
        path(`M${x} ${y - 21} q-2 -12 8 -15`, null, '#4a7a22', 5)
        path(`M${x - 16} ${y - 12} q-7 14 0 28`, null, '#ffffff88', 4)
      }
      say('ЛЕЧО', 100, 56, 51, '#c12715', { font: 'black', width: 160 })
      say('болгарское', 100, 78, 18, '#2f6d28', { font: 'script' })
    },
  }
}

const cereal = (k) => {
  const { H, rect, oval, path, at, say, lin, wheat, grains, ball, leaf, sealed } = k
  return {
    gerkules() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#f3c33a', '#e2951d'))
      rect(0, 0, 200, 22, '#a5261a')
      rect(0, H - 30, 200, 30, '#a5261a')
      oval(100, 166, 78, 78, '#fdf1c5')
      // The strongman lifts a bowl of porridge over his head.
      path('M58 126 C48 146 62 164 78 168 L74 222 H126 L122 168 C138 164 152 146 142 126 L130 130 C134 142 126 148 116 150 H84 C74 148 66 142 70 130 Z', '#e0a06a', '#7a3c17', 2)
      path('M74 190 Q100 204 126 190 L130 226 H70 Z', '#b73a22')
      path('M80 152 L122 196 L112 200 L74 162 Z', '#8a4d1c')
      oval(100, 134, 16, 18, '#e8ad79', 0, '#7a3c17', 2)
      path('M84 130 Q86 112 100 112 T116 130 Q108 122 100 124 T84 130 Z M86 140 Q100 162 114 140 Q100 150 86 140 Z', '#5a2c12')
      path('M54 104 H146 Q142 128 100 128 T54 104 Z', '#2d6ea8', 'white', 2)
      oval(100, 104, 46, 9, '#fff4d8')
      wheat(24, 236, 92, -0.12, '#b8751a')
      wheat(176, 236, 92, 0.12, '#b8751a')
      say('ГЕРКУЛЕС', 100, 66, 34, '#a5261a', { font: 'black', width: 180, edge: '#fff4cf', weight: 6, tall: 1.25 })
      say('ОВСЯНЫЕ ХЛОПЬЯ', 100, H - 10, 17, 'white', { width: 174 })
    },
    grechka() {
      grains(0, 0, 200, H, 560, ['#8a4b1e', '#a9652c', '#6a3413', '#c08345', '#4e260f'], 7, 5.6)
      rect(0, 0, 200, 126, '#f7f1df')
      path('M0 126 Q100 156 200 126 V118 H0 Z', '#d6261e')
      oval(100, 52, 84, 32, '#d6261e')
      say('УВЕЛКА', 100, 64, 36, 'white', { font: 'black', width: 150 })
      say('ГРЕЧНЕВАЯ', 100, 108, 25, '#5a2b10', { font: 'black', width: 166 })
      for (const x of [30, 172]) wheat(x, 284, 60, x < 100 ? -0.2 : 0.2)
      sealed()
    },
    ris() {
      grains(0, 0, 200, H, 560, ['#fffdf3', '#f3ecd8', '#e6dcc0', '#ffffff', '#d3c7a6'], 8, 3.6)
      rect(0, 64, 200, 116, '#167a45')
      path('M0 64 Q100 42 200 64 M0 180 Q100 202 200 180', '#167a45', '#f2cf4b', 5)
      say('РИС', 100, 126, 60, 'white', { font: 'black', width: 160 })
      say('КУБАНСКИЙ', 100, 156, 24, '#ffe272', { font: 'black', width: 168 })
      say('круглозёрный', 100, 178, 16, 'white', { font: 'script' })
      sealed()
    },
    manka() {
      rect(0, 0, 200, H, '#c9271c')
      path('M0 96 H200 V236 H0 Z', '#fff5d9')
      say('МАННАЯ', 100, 48, 36, 'white', { font: 'black', width: 176 })
      say('КРУПА', 100, 84, 34, '#ffd84a', { font: 'black', width: 150 })
      path('M34 160 H166 Q158 220 100 220 T34 160 Z', '#2b70b4')
      path('M42 172 Q100 184 158 172', null, 'white', 4)
      oval(100, 160, 66, 16, '#fffaf0', 0, '#d9d0bb', 2)
      ball(92, 152, 10, '#ff8a80', '#d5202c', '#7f0c16')
      ball(110, 154, 9, '#ff8a80', '#d5202c', '#7f0c16')
      for (let i = 0; i < 3; i++) path(`M${76 + i * 24} 138 q-10 -12 0 -22 t0 -18`, null, '#c9bfa8', 4)
      say('марка М • 700 г', 100, 272, 19, 'white')
    },
    rafinad() {
      rect(0, 0, 200, H, '#1c63b2')
      path('M0 0 H200 L120 117 H0 Z', '#2c86d5')
      for (const [x, y] of [[132, 78], [160, 82], [146, 56], [174, 60]]) {
        path(`M${x} ${y} l14 -7 l14 7 v16 l-14 8 l-14 -8 Z`, '#dcebf6')
        path(`M${x} ${y} l14 -7 l14 7 l-14 7 Z`, 'white')
        path(`M${x + 14} ${y + 7} v17 l14 -8 v-16 Z`, '#b9d2e6')
      }
      say('САХАР', 74, 48, 38, 'white', { font: 'black', width: 128 })
      say('РАФИНАД', 68, 78, 24, '#ffe272', { font: 'black', width: 118 })
      say('быстрорастворимый', 66, 100, 12, 'white', { width: 118 })
    },
    muka() {
      rect(0, 0, 200, H, '#faf5e6')
      rect(0, 0, 200, 52, '#1a4f94')
      rect(0, 52, 200, 7, '#d2271f')
      rect(0, H - 44, 200, 44, '#1a4f94')
      say('ПРЕДПОРТОВАЯ', 100, 36, 22, 'white', { font: 'black', width: 184 })
      for (const [x, a] of [[70, -0.5], [100, 0], [130, 0.5]]) wheat(100 + (x - 100) * 0.25, 206, 96, a, '#d79a24')
      path('M64 214 Q100 202 136 214 L130 224 Q100 214 70 224 Z', '#d2271f')
      say('МУКА', 100, 252, 42, '#1a4f94', { font: 'black', width: 164 })
      say('ПШЕНИЧНАЯ', 100, 88, 24, '#d2271f', { font: 'black', width: 168 })
      say('ВЫСШИЙ СОРТ • 2 кг', 100, 288, 16, 'white')
    },
    sol() {
      rect(0, 0, 200, H, '#f8fafb')
      path('M0 0 H200 V92 L0 150 Z', '#1f5fa9')
      path('M0 150 L200 92 V108 L0 166 Z', '#d3302a')
      say('СОЛЬ', 100, 78, 60, 'white', { font: 'black', width: 174, tall: 1.12 })
      for (const [x, y, s] of [[60, 236, 36], [118, 244, 30], [150, 224, 22]]) at(x, y, 0.2, () => {
        path('M0 -1 L0.9 -0.45 V0.5 L0 1 L-0.9 0.5 V-0.45 Z', '#cfe2f1')
        path('M0 -1 L0.9 -0.45 L0 0 L-0.9 -0.45 Z', 'white')
        path('M0 0 L0.9 -0.45 V0.5 L0 1 Z', '#9fc1dc')
      }, s)
      say('поваренная', 100, 176, 26, '#1f5fa9', { font: 'script' })
      say('ПИЩЕВАЯ • ЭКСТРА', 100, 294, 17, '#d3302a')
    },
    soda() {
      rect(0, 0, 200, H, '#e8501f')
      path('M0 110 L200 66 V236 L0 280 Z', '#fdfaf1')
      path('M0 110 L200 66 V80 L0 124 Z M0 266 L200 222 V236 L0 280 Z', '#1b57a5')
      say('СОДА', 100, 176, 66, '#1b57a5', { font: 'black', width: 172, tilt: -0.216 })
      say('ПИЩЕВАЯ', 108, 214, 30, '#d9381b', { font: 'black', width: 150, tilt: -0.216 })
      say('натрий двууглекислый', 100, 40, 15, 'white', { width: 176 })
      say('500 г', 152, 290, 26, 'white')
    },
    kisel() {
      rect(0, 0, 200, H, '#a4103c')
      path('M0 0 H200 V52 Q100 82 0 52 Z', '#f7d9d2')
      say('КИСЕЛЬ', 100, 44, 40, '#a4103c', { font: 'black', width: 172 })
      for (let i = 0; i < 9; i++) ball(34 + i * 17, 108 + (i * 7) % 15, 11, '#ff7f86', '#d3112f', '#6d0315')
      for (const x of [22, 168]) leaf(x, 118, 34, x < 100 ? -0.6 : -2.4)
      say('клюквенный', 100, 88, 21, 'white', { font: 'script' })
    },
  }
}

const pasta = (k) => {
  const { H, rect, oval, path, at, say, lin, rand, sealed, wheat, leaf, ball } = k
  function noodles(kind) {
    rect(0, 0, 200, H, '#d79a35')
    for (let i = 0; i < 150; i++) at(rand() * 200, 70 + rand() * (H - 70), rand() * 6, () => {
      if (kind === 'horn') path('M-13 5 Q0 -14 13 5', null, '#a8691b', 11), path('M-13 5 Q0 -14 13 5', null, '#f8cd68', 8)
      else if (kind === 'pen') {
        path('M-17 -5 L13 -5 L18 5 L-12 5 Z', '#f8cf6e', '#a8691b', 1.4)
        path('M-13 -1.6 H14 M-12 1.8 H15', null, '#d99c37', 1.2)
      } else {
        path('M-18 -6 L-10 6 M-4 -6 L4 6 M10 -6 L18 6', null, '#dc9f37', 4.6)
        path('M-11 -6 L-3 6 M3 -6 L11 6', null, '#f9d77e', 4.6)
      }
    })
  }
  function makfa(title) {
    path('M0 0 H200 V92 Q100 128 0 92 Z', '#16499a')
    path('M0 92 Q100 128 200 92 V102 Q100 138 0 102 Z', '#f4c728')
    oval(100, 52, 86, 33, '#d8241f', -0.06, '#f4c728', 4)
    say('МАКФА', 100, 66, 40, 'white', { font: 'black', width: 148, tilt: -0.06 })
    rect(36, 236, 128, 32, '#16499a')
    say(title, 100, 260, 24, 'white')
    sealed()
  }
  function cup(bg, dark, second) {
    rect(0, 0, 200, H, bg)
    path('M0 0 H200 V42 L0 62 Z', dark)
    say('Доширак', 98, 42, 42, 'white', { font: 'slant', width: 182, edge: '#7a0d10', weight: 5 })
    path('M88 76 H190 Q186 122 139 122 T88 76 Z', '#fdfcf6')
    oval(139, 76, 51, 14, '#f4c75c')
    for (let i = 0; i < 7; i++) path(`M${94 + i * 12} 77 q8 -13 16 0 t14 -1`, null, i % 2 ? '#fff0a8' : '#dc9a2c', 3)
    path('M150 74 L190 48 M156 77 L196 54', null, '#7a4a21', 3)
    for (const [x, y] of [[112, 72], [138, 80], [164, 73]]) oval(x, y, 7, 3.6, '#4f9a2c')
    say('КВИСТИ ЛАПША', 45, 82, 11, 'white', { width: 78 })
    say(second, 45, 104, 16, '#fff0a8', { font: 'script', width: 82 })
  }
  return {
    makfa() {
      noodles('horn')
      makfa('РОЖКИ')
    },
    perya() {
      noodles('pen')
      makfa('ПЕРЬЯ')
    },
    shebek() {
      noodles('spiral')
      path('M0 0 H200 V84 H0 Z', '#f5d02c')
      path('M0 84 H200 V94 H0 Z', '#1d7b43')
      say('ЩЕБЕКИНСКИЕ', 100, 52, 25, '#1d7b43', { font: 'black', width: 184 })
      say('макаронные изделия', 100, 74, 14, '#7c4310', { width: 160 })
      wheat(26, 290, 74, -0.15)
      wheat(174, 290, 74, 0.15)
      rect(38, 236, 124, 30, '#1d7b43')
      say('СПИРАЛЬКИ', 100, 258, 19, 'white', { width: 112 })
      sealed()
    },
    doshirak() {
      cup('#c4161c', '#7a0d10', 'говядина')
    },
    kurochka() {
      cup('#e8a317', '#c4161c', 'курица')
    },
    rollton() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#ffd732', '#f29b1d'))
      path('M30 86 H170 Q160 142 100 142 T30 86 Z', '#d3261d')
      oval(100, 86, 70, 17, '#ffe79b', 0, '#fff', 3)
      for (let i = 0; i < 10; i++) path(`M${40 + i * 12} 88 q8 -16 16 0 t12 -2`, null, i % 2 ? '#fff6c5' : '#e2a531', 3.4)
      oval(100, 40, 84, 25, '#d3261d', -0.05, 'white', 4)
      say('РОЛЛТОН', 100, 52, 33, 'white', { font: 'black', width: 144, tilt: -0.05 })
      leaf(120, 88, 26, -0.5)
      say('на домашнем бульоне', 100, 122, 13, 'white', { width: 118 })
      sealed()
    },
    bigbon() {
      rect(0, 0, 200, H, lin(0, 0, 200, H, '#b2120f', '#ef4b17'))
      for (let i = 0; i < 9; i++) path(`M${-10 + i * 24} 146 q18 -34 2 -56 t18 -30`, null, i % 2 ? '#ffd55b' : '#f3a529', 5)
      path('M12 26 L188 12 L182 66 L20 74 Z', '#1a1512')
      say('БИГБОН', 100, 60, 43, '#ffd62f', { font: 'black', width: 158, tilt: -0.06 })
      say('говядина + соус', 100, 108, 19, 'white', { font: 'script', edge: '#7a0d08', weight: 4 })
      ball(162, 122, 13, '#ff9a6a', '#d82a12', '#7e0d06')
      sealed()
    },
  }
}

const tea = (k) => {
  const { H, rect, oval, path, at, say, lin, gold, leaf, mountains, glass, star } = k
  function elephant(x, y, s) {
    at(x, y, 0, () => {
      path('M-46 52 V4 C-46 -30 -14 -34 8 -30 C16 -46 46 -48 56 -26 C64 -8 60 8 60 26 C60 42 66 48 74 42 L78 48 C64 62 50 52 50 30 L48 14 Q40 20 34 14 V52 H18 V24 Q-6 32 -26 24 V52 Z', '#6d8296', '#26394a', 2)
      path('M22 -30 C8 -20 10 8 26 10 C38 4 40 -20 34 -30 Z', '#8ba0b2', '#26394a', 1.6)
      path('M48 12 Q58 24 70 14', null, 'white', 5)
      oval(47, -18, 2.4, 2.8, '#101820')
      path('M-38 -22 Q-14 -40 10 -30 L6 6 Q-14 12 -36 4 Z', '#c8231d', '#f3c944', 3)
      path('M-30 4 v9 M-20 7 v9 M-9 8 v9', null, '#f3c944', 3)
      path('M-28 -33 V-52 L-14 -66 L2 -52 V-33 Z', '#f3c944', '#8c4a12', 2)
      path('M-46 6 Q-56 16 -50 28', null, '#26394a', 3)
    }, s)
  }
  return {
    slon() {
      rect(0, 0, 200, H, '#f6d56a')
      path('M0 0 H200 V60 H0 Z', '#c8231d')
      for (let i = 0; i < 16; i++) path(`M100 178 L${100 + 190 * Math.sin(i * 0.39)} ${178 - 190 * Math.cos(i * 0.39)} L${100 + 190 * Math.sin(i * 0.39 + 0.16)} ${178 - 190 * Math.cos(i * 0.39 + 0.16)} Z`, '#fbe9a4')
      rect(0, 0, 200, 58, '#c8231d')
      path('M0 206 V188 H20 Q22 166 34 158 Q46 166 48 188 H62 V206 Z M200 206 V184 H184 Q182 156 168 146 Q154 156 152 184 H140 V206 Z', '#e59a2f')
      rect(0, 204, 200, 85, '#1b6b3a')
      elephant(96, 156, 1.02)
      say('ИНДИЙСКИЙ', 100, 27, 24, '#ffe689', { font: 'black', width: 184 })
      say('ЧАЙ', 100, 54, 27, 'white', { font: 'black', width: 120 })
      say('ЧАЙ', 100, 243, 42, '#ffe689', { font: 'black', width: 150 })
      say('ПЕРВЫЙ СОРТ • 100 г', 100, 268, 14, 'white')
    },
    tea36() {
      rect(0, 0, 200, H, '#f7eed4')
      path('M0 0 H200 L0 156 Z', '#22784a')
      path('M200 289 H0 L200 134 Z', '#c4301f')
      path('M8 150 L194 5 M6 284 L196 137', null, '#d8a531', 4)
      say('ЧАЙ', 58, 62, 46, 'white', { font: 'black', width: 104 })
      oval(100, 146, 58, 58, '#fffaf0', 0, '#d8a531', 5)
      say('№36', 100, 164, 48, '#22784a', { font: 'black', width: 100 })
      say('ГРУЗИНСКИЙ', 128, 250, 21, 'white', { font: 'black', width: 132 })
      say('с индийским', 132, 273, 15, 'white', { font: 'script' })
    },
    krasnodar() {
      rect(0, 0, 200, H, lin(0, 0, 0, 180, '#7fc3e6', '#f6f1cf'))
      mountains(150, 86, '#3d7f62', '#93b6c9')
      rect(0, 148, 200, 141, '#2f7f3a')
      for (let i = 0; i < 6; i++) path(`M-6 ${164 + i * 15} Q100 ${146 + i * 18} 206 ${164 + i * 15}`, null, i % 2 ? '#79b944' : '#1c5a2b', 9)
      rect(12, 14, 176, 60, '#124f2c', '#f2cf57', 3)
      say('КРАСНОДАРСКИЙ', 100, 39, 19, '#ffe689', { font: 'black', width: 164 })
      say('ЧАЙ', 100, 67, 26, 'white', { font: 'black', width: 100 })
      for (const [x, a] of [[92, -2.5], [100, -1.57], [108, -0.64]]) leaf(x, 246, 58, a, '#a4d356')
      say('горный • 100 г', 100, 276, 16, 'white', { font: 'script' })
    },
    nuri() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#c4172a', '#7e0a1b'))
      rect(9, 9, 182, 271, null, '#f0c75b', 3)
      say('Принцесса', 100, 46, 31, '#ffe9a8', { font: 'script', width: 172 })
      say('НУРИ', 100, 84, 40, '#ffe9a8', { font: 'black', width: 150 })
      oval(100, 172, 62, 74, '#f5d27a')
      oval(100, 172, 57, 69, '#164f6b')
      path('M54 226 Q60 184 82 180 L118 180 Q140 184 146 226 Q100 252 54 226 Z', '#e2a32c')
      path('M68 172 C62 116 138 116 132 172 L138 206 H62 Z', '#241410')
      oval(100, 156, 23, 28, '#e7b083')
      path('M76 146 Q100 116 124 146 Q100 132 76 146 Z', '#241410')
      star(100, 132, 8, 4, '#ffe9a8')
      for (const x of [91, 109]) oval(x, 156, 2.6, 2, '#1c0f0b')
      path('M93 170 Q100 175 107 170', null, '#b72a30', 3)
      say('высокогорный', 100, 268, 17, '#ffe9a8', { font: 'script' })
    },
    beseda() {
      rect(0, 0, 200, H, '#f3c42c')
      rect(0, 0, 200, 92, '#b7261c')
      say('БЕСЕДА', 100, 62, 38, 'white', { font: 'black', width: 176, edge: '#6e100b', weight: 4 })
      path('M22 92 H178 V240 H22 Z', '#fff1c4')
      path('M22 92 H178 V120 Q150 108 140 160 Q128 108 100 112 T60 160 Q50 108 22 120 Z', '#e07f63')
      glass(100, 196, 1.62)
      for (let i = 0; i < 2; i++) path(`M${90 + i * 20} 144 q-9 -12 0 -22 t0 -14`, null, '#bfb49a', 4)
      say('ЧЁРНЫЙ БАЙХОВЫЙ', 100, 270, 17, '#7a1a10', { width: 172 })
    },
    ivan() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#e5f0ea', '#a9cfa3'))
      for (const [x, y, s, a] of [[54, 262, 1, -0.12], [104, 270, 1.15, 0.04], [154, 262, 0.92, 0.15]]) at(x, y, a, () => {
        path('M0 0 V-150', null, '#4b7a37', 4)
        for (let i = 0; i < 7; i++) for (const d of [-1, 1]) leaf(0, -14 - i * 11, 28, d > 0 ? -0.5 : Math.PI + 0.5, '#5f9a45')
        for (let i = 0; i < 9; i++) for (const d of [-1, 1]) oval(d * (13 - i), -92 - i * 7, 7 - i * 0.45, 5 - i * 0.3, i % 2 ? '#c94da6' : '#e07fc6', d * 0.5)
      }, s)
      rect(14, 18, 172, 62, '#7c2d74')
      say('ИВАН-ЧАЙ', 100, 50, 30, 'white', { font: 'black', width: 160 })
      say('лесные травы', 100, 72, 17, '#f7d7ef', { font: 'script' })
    },
    maisky() {
      rect(0, 0, 200, H, lin(0, 0, 200, H, '#8d1420', '#c9202b', '#7d101a'))
      oval(100, 58, 88, 34, '#f8e6b4', 0, gold, 5)
      say('Майский', 100, 71, 38, '#8d1420', { font: 'script', width: 158 })
      path('M44 176 H156 Q152 232 100 232 T44 176 Z', '#fffaf0', '#d8a531', 3)
      path('M154 186 Q186 184 178 206 Q170 222 142 218', null, '#fffaf0', 9)
      oval(100, 176, 56, 13, '#b4521a', 0, '#d8a531', 3)
      oval(100, 240, 74, 11, '#fffaf0', 0, '#d8a531', 3)
      for (const [x, a] of [[92, -2.6], [100, -1.57], [108, -0.54]]) leaf(x, 158, 42, a, '#79b93f')
      say('ОТБОРНЫЙ', 100, 274, 20, '#ffe9a8', { font: 'black' })
    },
  }
}

const coffee = (k) => {
  const { H, rect, oval, path, at, say, lin, gold, wheat, star, leaf } = k
  function bean(x, y, r, a) {
    oval(x, y, r, r * 0.68, '#5a2c12', a, '#2a1106', 1.4)
    at(x, y, a, () => path(`M${-r * 0.8} 0 Q0 ${r * 0.34} ${r * 0.8} 0`, null, '#2a1106', 2))
  }
  return {
    yarlyk() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#4a1c10', '#7a3218', '#4a1c10'))
      rect(10, 10, 180, H - 20, null, gold, 4)
      path('M100 48 L176 86 V182 L100 220 L24 182 V86 Z', gold)
      path('M100 58 L168 92 V176 L100 210 L32 176 V92 Z', '#b0201b')
      say('ЗОЛОТОЙ', 100, 126, 25, '#ffe9a0', { font: 'black', width: 128 })
      say('ЯРЛЫК', 100, 156, 29, '#ffe9a0', { font: 'black', width: 122 })
      say('КАКАО', 100, 40, 26, '#ffe9a0', { font: 'black' })
      say('порошок', 100, 254, 32, '#ffe9a0', { font: 'script' })
      say('натуральный • 100 г', 100, 282, 14, '#f3d9a2')
    },
    indian() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#4b1d0c', '#7d3616', '#4b1d0c'))
      // A temple dancer in gold, with bells at her ankles.
      oval(100, 100, 47, 62, '#e09b27')
      oval(100, 100, 42, 57, '#5b220d')
      at(100, 104, 0, () => {
        path('M0 -34 C10 -24 6 -10 12 0 C22 14 26 24 14 36 L20 46 H10 L4 34 L-8 44 L-16 38 L-4 24 C-16 14 -10 0 -8 -8 C-10 -20 -8 -28 0 -34 Z', '#f3c357')
        path('M-6 -22 L-30 -8 L-26 -32 M6 -22 L30 -34 L22 -50', null, '#f3c357', 5)
        oval(0, -40, 7.5, 9, '#f3c357')
        oval(0, -50, 4.5, 4.5, '#f3c357')
        path('M-14 14 Q0 20 18 12', null, '#b0201b', 4)
      })
      say('INDIAN', 100, 31, 29, '#f8cf63', { font: 'black', width: 150 })
      say('INSTANT COFFEE', 100, 180, 19, '#f8cf63', { font: 'black', width: 172 })
      for (const x of [24, 176]) for (let j = 0; j < 4; j++) bean(x, 66 + j * 24, 9, 0.6 + j)
    },
    pele() {
      rect(0, 0, 200, H, '#d81e24')
      path('M0 112 Q90 78 200 124 V200 H0 Z', '#f7c21d')
      path('M0 140 Q90 108 200 152 V200 H0 Z', '#3b1a0c')
      say('Café', 66, 46, 36, 'white', { font: 'script' })
      say('Pelé', 112, 100, 60, 'white', { font: 'slant', width: 156, edge: '#7e0b10', weight: 5 })
      for (let i = 0; i < 12; i++) bean(16 + (i * 37) % 176, 164 + (i * 13) % 28, 11, i)
      say('растворимый', 100, 184, 17, '#ffe7a8', { width: 150, edge: '#3b1a0c', weight: 5 })
    },
    nescafe() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#6e1015', '#c41e23', '#6e1015'))
      rect(0, 10, 200, 44, '#26140e')
      say('NESCAFÉ', 100, 46, 37, 'white', { font: 'black', width: 172 })
      say('CLASSIC', 100, 80, 24, '#ffdf7d', { font: 'black', width: 130 })
      path('M60 100 H140 L132 144 Q100 154 68 144 Z', '#d6251f', '#ffdf7d', 2)
      oval(100, 100, 40, 9, '#3a1a0c')
      path('M138 108 Q160 108 154 124 Q148 134 134 132', null, '#d6251f', 7)
      for (const x of [22, 178]) bean(x, 122, 15, x / 60)
    },
    jockey() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#d9251d', '#8e100e'))
      oval(100, 168, 82, 82, '#f8d14b')
      path('M20 210 Q60 192 100 206 T180 204 A82 82 0 0 1 20 210 Z', '#3f8f3a')
      // Horse and rider clearing the last fence.
      path('M34 190 C44 168 62 160 88 162 C108 164 120 156 132 136 L148 122 L152 130 L164 140 L160 150 L146 148 C140 166 134 176 120 184 L140 200 L136 206 L112 192 L78 188 L56 206 L48 204 L60 186 Q46 184 34 190 Z', '#4a230f')
      path('M88 160 L98 134 L118 128 L126 138 L108 146 L104 166 Z', '#1d54a5')
      path('M118 136 L138 144', null, '#1d54a5', 6)
      oval(116, 118, 10, 11, '#eebd92')
      path('M104 114 Q116 98 128 114 L136 118 H106 Z', '#d9251d')
      say('ЖОКЕЙ', 100, 60, 46, 'white', { font: 'black', width: 176 })
      say('КОФЕ МОЛОТЫЙ', 100, 278, 21, '#ffe58a', { font: 'black', width: 174 })
    },
    tsikory() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#f5ecc9', '#e0c98e'))
      for (const [x, y, r] of [[62, 190, 44], [138, 176, 40], [106, 236, 34]]) {
        for (let i = 0; i < 14; i++) at(x, y, i * 0.449, () => path(`M-3 -4 L${-r * 0.17} ${-r} L0 ${-r * 0.88} L${r * 0.17} ${-r} L3 -4 Z`, i % 2 ? '#3f6fd2' : '#6d98ea'))
        star(x, y, r * 0.3, 9, '#22428e')
      }
      leaf(24, 276, 54, -0.7)
      leaf(176, 276, 54, -2.4)
      say('ЦИКОРИЙ', 100, 68, 36, '#5a2c12', { font: 'black', width: 178 })
      say('растворимый', 100, 102, 25, '#2d5fae', { font: 'script' })
      say('100 г', 160, 292, 17, '#5a2c12')
    },
    yachmen() {
      rect(0, 0, 200, H, '#d98a24')
      path('M0 0 H200 V118 H0 Z', '#6a3413')
      say('КОЛОС', 100, 58, 42, '#ffe08a', { font: 'black', width: 174 })
      say('кофейный напиток', 100, 90, 20, 'white', { font: 'script', width: 176 })
      for (let i = -3; i <= 3; i++) wheat(100 + i * 10, 268, 130 - Math.abs(i) * 8, i * 0.2, '#f6c84c')
      path('M62 246 Q100 232 138 246 L134 258 Q100 246 66 258 Z', '#b0261a')
      say('ЯЧМЕННЫЙ', 100, 296, 22, '#5a2407', { font: 'black' })
    },
  }
}

const candy = (k) => {
  const { H, rect, oval, path, at, say, lin, rad, gold, cow, sweet, ball, leaf, star, sealed, daisy, rand } = k
  function pine(x, y, h, color) {
    for (let i = 0; i < 4; i++) path(`M${x} ${y - h + i * h * 0.17} L${x + h * (0.12 + i * 0.05)} ${y - h * 0.62 + i * h * 0.2} H${x - h * (0.12 + i * 0.05)} Z`, color)
    rect(x - h * 0.025, y - h * 0.05, h * 0.05, h * 0.07, '#5a3a22')
  }
  function bear(x, y, s, flip = 1) {
    at(x, y, 0, () => {
      path('M-34 22 C-42 -6 -24 -24 2 -22 C14 -22 20 -18 24 -12 L38 -14 C48 -12 52 -2 48 4 L36 8 C34 16 32 20 32 28 H20 L18 16 H-10 L-14 28 H-30 Z', '#5a2d14')
      oval(26, -15, 5, 5, '#5a2d14')
      oval(38, -4, 1.6, 1.6, '#120904')
      oval(49, -1, 3, 2.4, '#120904')
      path('M-24 -8 Q-4 -20 16 -12', null, '#8a5128', 4)
    }, s * flip, s)
  }
  return {
    alenka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#f7efdc', '#eadcb8'))
      for (let i = 0; i < 9; i++) path(`M${-10 + i * 26} 0 L${4 + i * 26} 12 L${18 + i * 26} 0 Z`, ['#d22b28', '#2b7cc0', '#3e9a43'][i % 3])
      rect(0, H - 9, 200, 9, '#b98b3d')
      // A round-cheeked little girl in a patterned headscarf.
      path('M64 97 C22 90 24 22 64 13 C104 22 106 90 64 97 Z', '#e8b428')
      path('M64 97 C30 88 32 28 64 20 C96 28 98 88 64 97 Z', '#d6332b')
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236
        daisy(64 + Math.sin(a) * 31, 55 - Math.cos(a) * 37, 6, '#f8c51d', i % 2 ? '#fff6e5' : '#7cc3ec')
      }
      oval(64, 57, 24, 28, '#f7c9a4')
      path('M43 44 Q52 32 64 38 Q78 30 85 44 Q74 40 64 44 T43 44 Z', '#a8652c')
      for (const x of [54, 74]) {
        oval(x, 55, 5, 5.4, 'white')
        oval(x, 55.6, 3.5, 4, '#3a78b4')
        oval(x + 0.4, 55.8, 1.7, 2, '#14202c')
        oval(x + 1.4, 53.8, 1, 1, 'white')
        path(`M${x - 6} 47 Q${x} 43 ${x + 6} 47`, null, '#9c6431', 1.4)
      }
      for (const x of [47, 81]) oval(x, 66, 6, 4.4, '#f08f7d88')
      path('M61 64 Q64 67 67 64', null, '#cf8761', 1.6)
      path('M57 73 Q64 77 71 73 Q64 81 57 73 Z', '#cf3b3d')
      say('Алёнка', 146, 58, 32, '#b3202a', { font: 'script', width: 98, edge: 'white', weight: 5 })
      say('МОЛОЧНЫЙ ШОКОЛАД', 146, 76, 10, '#5a2c12', { width: 96 })
    },
    babaev() {
      rect(0, 0, 200, H, lin(0, 0, 200, H, '#2c1210', '#5b1d17', '#2c1210'))
      rect(6, 6, 188, H - 12, null, gold, 3)
      path('M30 50 Q100 8 170 50 Q100 92 30 50 Z', '#7e1318', gold, 3)
      say('Бабаевский', 100, 59, 31, '#ffe7a0', { font: 'script', width: 160 })
      say('ФИРМЕННЫЙ ШОКОЛАД', 100, 82, 11, '#ffe7a0')
      star(100, 24, 7, 5, '#ffe7a0')
    },
    vdohnov() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#10356f', '#2c67ab', '#10356f'))
      // Theatre portico and a dancer.
      path('M116 48 L152 32 L188 48 Z M118 51 H186 V55 H118 Z M114 84 H190 V90 H114 Z', '#f3e0ae')
      for (let i = 0; i < 6; i++) rect(120 + i * 12, 55, 5, 29, '#f3e0ae')
      at(34, 53, 0, () => {
        path('M0 -22 L4 -2 L24 6 Q0 14 -24 6 L-4 -2 Z', '#fdf6ec')
        path('M2 8 L4 40 M-2 8 L-24 26 M0 -16 L18 -34 M0 -16 L-18 -30', null, '#f4c9a8', 3.4)
        oval(0, -28, 5, 6, '#f4c9a8')
        path('M-5 -30 Q0 -40 5 -30 Z', '#3b1d10')
      }, 0.9)
      say('Вдохновение', 104, 24, 24, '#ffe7a0', { font: 'script', width: 148 })
    },
    mishka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#74b8df', '#e8f4f6'))
      for (let i = 0; i < 9; i++) pine(8 + i * 24, 186, 112 + (i * 37) % 46, i % 2 ? '#2f6b4a' : '#4a8b66')
      path('M0 176 Q100 160 200 178 V271 H0 Z', '#6da046')
      // A fallen pine and the bear family.
      path('M10 206 L168 164 L174 176 L16 220 Z', '#8c5a30', '#4e2e14', 2)
      bear(60, 178, 0.74)
      bear(126, 160, 0.66, -1)
      bear(142, 216, 1.02, -1)
      rect(0, 0, 200, 76, '#1c5fa8')
      say('МИШКА', 100, 43, 31, 'white', { font: 'black', width: 160 })
      say('косолапый', 100, 67, 25, '#ffe272', { font: 'script' })
      sealed()
    },
    shapochka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#f8e7b0', '#d4e6ac'))
      for (let i = 0; i < 6; i++) pine(6 + i * 38, 220, 126 + i % 2 * 30, '#5c9a58')
      rect(0, 214, 200, 57, '#4c8d3e')
      path('M60 254 Q64 188 84 178 H116 Q136 188 140 254 Z', '#c8201f')
      path('M84 176 H116 L122 250 H78 Z', '#fdf3e4')
      path('M66 166 C54 104 146 104 134 166 Q100 192 66 166 Z', '#dc2a24', '#8c1010', 2)
      oval(100, 156, 23, 25, '#f8cba8')
      path('M78 150 Q88 132 100 140 Q112 132 122 150 Q110 144 100 148 T78 150 Z', '#d9a03a')
      for (const x of [91, 109]) oval(x, 157, 3, 3.6, '#2f5a86')
      path('M93 168 Q100 174 107 168', null, '#c03038', 2.6)
      path('M130 220 H166 L160 244 H136 Z', '#b5762c', '#6e4110', 2)
      path('M134 220 Q148 194 162 220', null, '#6e4110', 4)
      rect(0, 0, 200, 76, '#c8201f')
      say('КРАСНАЯ', 100, 36, 28, 'white', { font: 'black', width: 164 })
      say('ШАПОЧКА', 100, 65, 28, 'white', { font: 'black', width: 172 })
      sealed()
    },
    belochka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#1d7a55', '#0c4c36'))
      oval(100, 166, 78, 78, '#f3e9bf')
      path('M112 232 C160 226 178 164 144 128 C136 118 122 124 124 136 C126 146 138 142 138 156 C138 176 122 186 116 196 Z', '#c4571b', '#7c300b', 2)
      path('M74 232 C62 204 70 180 88 170 C76 160 78 138 92 132 L94 116 L104 130 C120 134 122 156 112 168 C128 182 130 212 118 232 Z', '#d9702a', '#7c300b', 2)
      path('M86 228 C78 208 84 188 96 184 C108 192 110 214 104 228 Z', '#fbe6cc')
      oval(91, 147, 3.4, 4, '#1a0e08')
      oval(78, 154, 3, 2.4, '#3c160a')
      path('M88 192 Q74 194 74 186', null, '#7c300b', 5)
      ball(70, 184, 10, '#e7b678', '#a8682c', '#5c3310')
      say('БЕЛОЧКА', 100, 46, 34, '#ffe27a', { font: 'black', width: 176, edge: '#07301f', weight: 4 })
      say('с фундуком', 100, 72, 18, 'white', { font: 'script' })
      sealed()
    },
    karakum() {
      rect(0, 0, 200, H, lin(0, 0, 0, 180, '#f6a531', '#ffe6a0'))
      oval(152, 104, 24, 24, '#fff6cc')
      path('M0 180 Q60 150 110 176 T200 162 V271 H0 Z', '#e2a13f')
      path('M0 214 Q80 186 200 218 V271 H0 Z', '#c97f26')
      for (const [x, y, s] of [[60, 170, 1], [132, 176, 0.74]]) at(x, y, 0, () => {
        path('M-36 30 L-30 -4 Q-24 -30 -14 -8 Q-8 2 -2 -8 Q8 -32 16 -4 Q30 2 32 -22 L30 -36 Q42 -42 50 -32 L46 -26 L40 -24 Q42 8 22 12 L24 34 H18 L12 14 H-18 L-22 34 H-28 L-26 12 Z', '#8d4a17')
      }, s)
      rect(0, 0, 200, 64, '#8c1d18')
      say('КАРА-КУМ', 100, 44, 35, '#ffe27a', { font: 'black', width: 178 })
      for (let i = 0; i < 4; i++) sweet(38 + i * 42, 244 - i % 2 * 8, 0.62, '#f0b63f', '#8c1d18', i * 0.4 - 0.5)
      sealed()
    },
    korovka() {
      rect(0, 0, 200, H, '#fbf1d0')
      for (let i = 0; i < 12; i++) rect(i * 17, 0, 8.5, H, '#f7dc83')
      oval(100, 158, 90, 66, '#fffdf4', 0, '#d9941e', 4)
      path('M20 182 Q100 160 180 182 Q158 224 100 224 T20 182 Z', '#6fb03d')
      cow(98, 156, 1.18, 1, '#c26a22')
      say('КОРОВКА', 100, 62, 38, '#b5521a', { font: 'black', width: 180, edge: 'white', weight: 6 })
      say('молочная', 100, 84, 18, '#7a3b14', { font: 'script' })
      for (let i = 0; i < 4; i++) sweet(34 + i * 44, 246, 0.6, '#fff3c4', '#d9941e', 0.3 - i % 2 * 0.6)
      sealed()
    },
    klyuchik() {
      rect(0, 0, 200, H, '#2b2e6c')
      oval(100, 150, 84, 60, '#f6d14e')
      at(100, 150, -0.32, () => {
        oval(-42, 0, 24, 24, null, 0, '#a86a10', 13)
        oval(-42, 0, 24, 24, null, 0, '#ffe58d', 7)
        path('M-18 0 H62 M44 2 V20 M56 2 V16', null, '#a86a10', 13)
        path('M-18 0 H62 M44 2 V20 M56 2 V16', null, '#ffe58d', 7)
      })
      say('ЗОЛОТОЙ', 100, 40, 30, '#ffe272', { font: 'black', width: 168 })
      say('КЛЮЧИК', 100, 72, 30, '#ffe272', { font: 'black', width: 168 })
      for (let i = 0; i < 4; i++) sweet(34 + i * 44, 238, 0.66, '#d98e2c', '#f6d14e', i % 2 ? 0.4 : -0.4)
      sealed()
    },
    barbaris() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#fbdde0', '#f1a5ad'))
      for (const [x, y] of [[60, 112], [90, 128], [118, 112], [146, 130], [76, 150], [106, 158], [134, 160]]) {
        path(`M${x} ${y - 14} Q100 88 102 74`, null, '#5a8a32', 2.4)
        oval(x, y, 9, 15, rad(x, y, 15, '#ff7a72', '#d2142c', '#80061a'))
      }
      for (const [x, a] of [[92, -2.8], [104, -0.4], [98, -1.9]]) leaf(x, 82, 46, a)
      rect(0, 176, 200, 40, '#c0142e')
      say('БАРБАРИС', 100, 206, 31, 'white', { font: 'black', width: 180 })
      for (let i = 0; i < 4; i++) sweet(34 + i * 44, 240, 0.64, i % 2 ? '#d2142c' : '#fff4f2', '#d2142c', 0.3 - i % 2 * 0.5)
      say('карамель', 100, 46, 28, '#a00f26', { font: 'script' })
      sealed()
    },
    sushki() {
      rect(0, 0, 200, H, '#f4e2bd')
      for (let i = 0; i < 64; i++) {
        const x = rand() * 200, y = 76 + rand() * 196
        oval(x, y, 16, 14, null, rand() * 3, '#8f4f15', 11)
        oval(x, y - 1, 16, 14, null, 0, '#e2a24a', 8)
        oval(x - 2, y - 4, 13, 10, null, 0, '#f8d694', 2)
      }
      rect(0, 0, 200, 82, '#c8321e')
      say('СУШКИ', 100, 48, 42, 'white', { font: 'black', width: 172 })
      say('Малютка с маком', 100, 71, 18, '#ffe9a8', { font: 'script' })
      sealed()
    },
    ptichka() {
      rect(0, 0, 200, H, lin(0, 0, 200, H, '#0f4f8f', '#2f8ccb'))
      for (let i = 0; i < 16; i++) star(12 + (i * 53) % 188, 8 + (i * 31) % 100, 3.4, 4, '#ffffff99', 0.25)
      // The firebird spreads her tail across the lid.
      at(-3, 14, 0, () => {
        for (let i = 0; i < 7; i++) at(46, 72, -2.6 + i * 0.28, () => {
          path('M0 0 Q30 -13 62 0 Q30 13 0 0 Z', i % 2 ? '#f8c43a' : '#fff2c0')
          oval(50, 0, 6, 4, '#d5402a')
        })
        path('M32 78 Q50 54 74 66 Q80 46 94 52 L106 58 L94 62 Q94 88 64 92 Q40 94 32 78 Z', '#fff7df', '#e0a42a', 2)
        oval(92, 56, 2, 2, '#1b2a44')
      }, 0.92)
      say('Птичье', 144, 48, 30, 'white', { font: 'script', width: 98 })
      say('молоко', 146, 84, 31, '#ffe272', { font: 'script', width: 100 })
    },
    zefir() {
      rect(0, 0, 200, H, '#f7c5d4')
      rect(12, 48, 176, 58, '#fff6f4', '#e58aa5', 3)
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++)
        oval(30 + i * 28, 94 - j * 7, 13.5 - j * 2.7, 5.4, j % 2 ? (i % 2 ? '#ffdbe5' : '#ffffff') : (i % 2 ? '#f6adc3' : '#ece6e2'))
      say('ЗЕФИР', 64, 36, 33, '#c22a5c', { font: 'black', width: 104 })
      say('бело-розовый', 155, 33, 15, '#a3335a', { font: 'script', width: 74 })
    },
    pryanik() {
      rect(0, 0, 200, H, '#7b1f16')
      rect(11, 10, 178, 97, lin(0, 0, 200, 100, '#a55b1f', '#d4893b', '#8f4915'), '#f3d08c', 3)
      rect(20, 19, 160, 79, null, '#f8e2b2', 2)
      // The town and a samovar pressed into a glazed gingerbread.
      at(36, 57, 0, () => path('M-14 22 H14 L11 14 Q20 4 16 -8 H-16 Q-20 4 -11 14 Z M-8 -10 H8 L5 -19 H-5 Z M16 -2 Q28 -5 26 7', '#c67a30', '#fbe9c2', 2.4), 0.92)
      at(166, 60, 0, () => path('M-9 20 V-2 L0 -18 L9 -2 V20 Z M0 -18 V-27', null, '#fbe9c2', 2.4))
      say('ТУЛЬСКИЙ', 104, 55, 19, '#fff3d6', { font: 'black', width: 98 })
      say('ПРЯНИК', 104, 79, 23, '#fff3d6', { font: 'black', width: 98 })
    },
    limon() {
      rect(0, 0, 200, 200, '#f7e36a')
      oval(100, 100, 97, 97, '#fdf6c7')
      for (let i = 0; i < 10; i++) at(100, 100, i * Math.PI / 5, () => at(0, -67, 0, () => {
        const col = ['#f6cf1c', '#f39a1e', '#8cc63c'][i % 3]
        path('M-25 -9 A25 25 0 0 0 25 -9 Z', col, 'white', 3)
        for (const a of [-0.75, -0.25, 0.25, 0.75]) path(`M0 -8 L${21 * Math.sin(a)} ${-9 + 20 * Math.cos(a)}`, null, '#fffbd0', 2)
      }))
      oval(100, 100, 46, 46, '#2f8f3d', 0, 'white', 4)
      say('ЛИМОННЫЕ', 100, 95, 16, 'white', { font: 'black', width: 80 })
      say('ДОЛЬКИ', 100, 115, 18, '#ffee7a', { font: 'black', width: 76 })
    },
    halva() {
      rect(0, 0, 200, H, '#f3d27a')
      path('M0 0 H200 V56 L0 78 Z', '#2f7a3b')
      say('ХАЛВА', 100, 51, 45, '#fff2b8', { font: 'black', width: 170, tilt: -0.09 })
      for (let i = 0; i < 14; i++) at(152, 92, i * 0.449, () => oval(0, -25, 6, 13, '#f5b41d'))
      oval(152, 92, 16, 16, '#5a3212')
      path('M18 122 L32 88 L74 82 L96 98 L88 124 Z', '#b98e55', '#7d5a2c', 2)
      for (let i = 0; i < 8; i++) path(`M${28 + i * 8} ${92 + i % 3 * 5} l6 18`, null, '#8b6636', 1.8)
    },
    gematogen() {
      rect(0, 0, 200, H, '#fff5dd')
      path('M0 0 H148 L128 55 H0 Z', '#c2201d')
      say('ГЕМАТОГЕН', 68, 34, 23, 'white', { font: 'black', width: 126 })
      say('детский', 58, 49, 12, '#ffe58a', { font: 'script' })
      oval(172, 28, 17, 19, '#f8cda8')
      path('M154 24 Q158 6 174 8 Q190 8 190 24 Q172 14 154 24 Z', '#c9812f')
      for (const x of [166, 179]) oval(x, 27, 2, 2.4, '#27405c')
      path('M165 36 Q172 43 180 36', null, '#c2201d', 2.4)
    },
  }
}

const oil = (k) => {
  const { H, rect, oval, path, at, say, lin, ball, leaf, sealed, star } = k
  function sunflower(x, y, r) {
    for (let i = 0; i < 18; i++) at(x, y, i * 0.349, () => oval(0, -r * 0.72, r * 0.15, r * 0.36, i % 2 ? '#f7b318' : '#ffd43c'))
    oval(x, y, r * 0.45, r * 0.45, '#5a3212')
    for (let i = 0; i < 20; i++) oval(x + Math.cos(i * 2.4) * r * 0.08 * Math.sqrt(i), y + Math.sin(i * 2.4) * r * 0.08 * Math.sqrt(i), 1.6, 1.6, '#c08a3a')
  }
  return {
    zlato() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#c3201d', '#8d1010'))
      path('M0 14 H200 M0 205 H200', null, '#ffd43c', 5)
      say('ЗЛАТО', 100, 76, 50, '#ffe27a', { font: 'black', width: 180, edge: '#5e0808', weight: 5 })
      sunflower(66, 144, 46)
      sunflower(138, 158, 36)
      say('подсолнечное', 100, 100, 18, 'white', { font: 'script' })
    },
    oleina() {
      rect(0, 0, 200, H, '#f8cf2d')
      path('M0 0 H200 V96 Q100 124 0 96 Z', '#1b4f9f')
      say('Олейна', 100, 72, 48, 'white', { font: 'slant', width: 178 })
      sunflower(100, 154, 50)
      say('рафинированное', 100, 210, 14, '#1b4f9f')
    },
    sloboda() {
      rect(0, 0, 200, H, '#fdf8e6')
      path('M0 0 H200 V86 H0 Z', '#2f8a37')
      say('Слобода', 100, 60, 44, 'white', { font: 'script', width: 176 })
      sunflower(56, 146, 44)
      path('M108 176 V146 L136 122 L164 146 V176 Z', '#d99a4e')
      path('M100 148 L136 116 L172 148 L166 154 L136 128 L106 154 Z', '#b53a22')
      rect(128, 150, 16, 18, '#8fcbe6', 'white', 3)
      path('M84 180 Q140 166 200 182 V219 H0 V190 Q40 176 84 180 Z', '#7fba45')
      say('живая польза', 120, 208, 15, 'white', { font: 'script' })
    },
    provansal() {
      rect(0, 0, 200, H, '#fdfaef')
      for (const [y, c] of [[0, '#1a5aa6'], [10, '#f0c32c'], [H - 16, '#f0c32c'], [H - 8, '#1a5aa6']]) rect(0, y, 200, 8, c)
      say('МАЙОНЕЗ', 100, 62, 34, '#1a5aa6', { font: 'black', width: 154 })
      say('Провансаль', 100, 98, 32, '#c12a1e', { font: 'script', width: 156 })
      oval(56, 124, 17, 11, '#8a9c2a', -0.3)
      oval(86, 129, 17, 11, '#71861f', 0.2)
      leaf(100, 122, 38, -0.2)
      say('67%', 158, 138, 27, '#1a5aa6')
    },
    mayonez() {
      rect(0, 0, 200, H, '#fffdf2')
      path('M0 0 H200 V104 Q100 138 0 104 Z', '#2f8a37')
      say('Слобода', 100, 70, 45, 'white', { font: 'script', width: 180 })
      say('МАЙОНЕЗ', 100, 100, 21, '#ffe272', { font: 'black' })
      oval(68, 208, 40, 48, lin(30, 160, 110, 250, '#fff5e2', '#ecc79c'))
      path('M112 170 C96 186 98 244 134 250 C174 252 184 200 160 176 Z', '#fbf5e6', '#d9cba8', 2)
      oval(138, 214, 21, 20, '#f6b41c')
      say('на желтках', 100, 284, 21, '#2f8a37', { font: 'script' })
      sealed()
    },
    ketchup() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#d5201a', '#990d0d'))
      path('M0 30 L200 14 V98 L0 114 Z', '#1a3f7d')
      say('Балтимор', 100, 80, 42, 'white', { font: 'slant', width: 186, tilt: -0.08 })
      for (const [x, y, r] of [[66, 208, 46], [140, 192, 42], [122, 248, 38]]) {
        ball(x, y, r, '#ff9a72', '#e2301a', '#8a0c08')
        star(x + 2, y - r * 0.8, r * 0.52, 5, '#3f8a30', 0.3)
      }
      say('КЕТЧУП', 100, 146, 33, '#ffe27a', { font: 'black', width: 164 })
      sealed()
    },
    gorchitsa() {
      rect(0, 0, 200, H, '#f6d437')
      rect(0, 0, 200, 12, '#b5231b')
      rect(0, H - 12, 200, 12, '#b5231b')
      say('ГОРЧИЦА', 100, 62, 38, '#b5231b', { font: 'black', width: 182 })
      say('Русская', 100, 98, 32, '#5e3410', { font: 'script' })
    },
    hren() {
      rect(0, 0, 200, H, '#eef4dd')
      rect(0, 0, 200, 12, '#3f8f43')
      rect(0, H - 12, 200, 12, '#3f8f43')
      say('ХРЕН', 78, 72, 50, '#2f7a35', { font: 'black', width: 130 })
      say('столовый', 74, 100, 25, '#a3301c', { font: 'script' })
      path('M160 40 C152 70 158 96 166 118 C174 96 176 70 172 40 Z', '#e7d3a4', '#a78a52', 2)
      for (const a of [-2.1, -1.57, -1.05]) leaf(166, 44, 32, a)
    },
    uksus() {
      rect(0, 0, 200, H, '#fbf9ef')
      rect(0, 0, 200, 60, '#246b9e')
      rect(0, H - 56, 200, 56, '#246b9e')
      say('УКСУС', 100, 146, 52, '#246b9e', { font: 'black', width: 184, tall: 1.4 })
      say('СТОЛОВЫЙ', 100, 190, 28, '#b5231b', { font: 'black', width: 176 })
      say('9%', 100, 268, 70, '#b5231b', { font: 'black' })
      say('0,5 л', 100, H - 20, 26, 'white')
    },
  }
}

const water = (k) => {
  const { H, rect, oval, path, at, say, lin, gold, mountains, wheat } = k
  function deer(x, y, s) {
    at(x, y, 0, () => {
      path('M-30 30 L-26 4 Q-28 -10 -12 -10 L10 -10 L20 -30 L34 -26 L32 -18 L24 -16 L20 2 L24 30 H18 L12 8 H-14 L-20 30 Z', '#fff')
      path('M22 -30 Q10 -44 16 -56 M16 -44 L6 -50 M28 -30 Q36 -44 30 -58 M33 -44 L42 -50', null, '#fff', 3)
    }, s)
  }
  function spring(no, accent) {
    rect(0, 0, 200, H, '#f8f8f2')
    rect(0, 0, 200, 66, accent)
    rect(0, H - 46, 200, 46, accent)
    say('ЕССЕНТУКИ', 100, 46, 30, 'white', { font: 'black', width: 186 })
    at(0, 78, 0, () => mountains(110, 92, '#3f7f55', '#8fb7cf'))
    path('M66 120 q-8 -20 18 -26 q14 -22 34 -10 l26 -8 q-6 16 -22 18 q8 14 -8 22 l-6 14 l-8 -12 q-20 8 -34 2 Z', '#3b2413')
    say('№' + no, 100, 262, 74, accent, { font: 'black', width: 168 })
    say('лечебно-столовая', 100, 294, 20, '#33414a', { font: 'script' })
    say('0,5 л', 100, H - 14, 24, 'white')
  }
  return {
    borjomi() {
      rect(0, 0, 200, H, '#f8f3e4')
      rect(0, 0, 200, 34, '#b9252c')
      rect(0, H - 34, 200, 34, '#b9252c')
      oval(100, 122, 74, 74, '#1d7f86', 0, gold, 6)
      path('M34 152 L62 122 L88 146 L122 106 L166 152 Q142 192 100 194 T34 152 Z', '#55b0a4')
      deer(98, 128, 1.15)
      rect(0, 212, 200, 58, '#b9252c')
      say('БОРЖОМИ', 100, 255, 37, 'white', { font: 'black', width: 186 })
      say('природная', 100, 296, 27, '#1d7f86', { font: 'script' })
      say('минеральная вода', 100, 318, 19, '#5e4a35', { width: 176 })
    },
    ess4: () => spring(4, '#2461a8'),
    ess17: () => spring(17, '#b3282a'),
    narzan() {
      rect(0, 0, 200, H, '#f7f7f1')
      path('M0 0 H200 V104 L0 142 Z', '#1e5fa8')
      path('M0 260 L200 222 V359 H0 Z', '#c4262a')
      say('НАРЗАН', 100, 204, 48, '#c4262a', { font: 'black', width: 186, tall: 1.45, tilt: -0.1 })
      // Prometheus's eagle over the double summit of Elbrus.
      path('M34 100 L72 54 L92 78 L120 44 L168 100 Z', '#a9cbe4')
      path('M72 54 L60 70 L70 68 L78 76 L84 68 Z M120 44 L106 62 L118 60 L126 70 L134 62 Z', 'white')
      say('КИСЛОВОДСК', 100, 298, 24, 'white', { width: 176 })
      say('минеральная', 100, 330, 24, 'white', { font: 'script' })
    },
    polustrovo() {
      rect(0, 0, 200, H, '#f4efe0')
      rect(0, 0, 200, 20, '#8c4a1e')
      rect(0, H - 20, 200, 20, '#8c4a1e')
      say('ПОЛЮСТРОВО', 100, 66, 28, '#1e5a96', { font: 'black', width: 188 })
      // The pavilion over the iron-rich spring.
      path('M46 118 L100 82 L154 118 Z M50 122 H150 V130 H50 Z M46 176 H154 V184 H46 Z', '#c79a55')
      for (const x of [58, 80, 112, 134]) rect(x, 130, 8, 46, '#e2bd7f')
      path('M96 144 Q104 160 96 176 M104 144 Q98 160 106 176', null, '#4aa3d4', 4)
      say('Санкт-Петербург', 100, 38, 14, '#8c4a1e', { font: 'script' })
      say('железистая • 1,5 л', 100, H - 5, 14, 'white')
    },
    istochnik() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#0f57ae', '#2f9ade'))
      path('M0 150 Q40 128 84 150 T170 146 L200 140 V219 H0 Z', '#a8dcf4')
      path('M0 176 Q50 154 100 176 T200 170 V219 H0 Z', '#e6f7fd')
      say('Святой', 100, 58, 46, 'white', { font: 'script', width: 170 })
      say('ИСТОЧНИК', 100, 98, 30, 'white', { font: 'black', width: 180 })
      for (const [x, y] of [[44, 128], [158, 122]]) path(`M${x} ${y - 16} Q${x + 13} ${y + 4} ${x} ${y + 10} Q${x - 13} ${y + 4} ${x} ${y - 16} Z`, 'white')
      say('природная • 1,5 л', 100, 206, 16, '#0f57ae')
    },
    nikola() {
      rect(0, 0, 200, H, '#c9211d')
      path('M0 44 H200 V136 H0 Z', '#fff9ea')
      path('M0 38 H200 M0 142 H200', null, '#f3c63c', 6)
      say('Никола', 100, 108, 58, '#c9211d', { font: 'script', width: 186 })
      say('КВАС', 100, 32, 27, '#ffe27a', { font: 'black' })
      path('M64 160 H112 V206 H64 Z M112 168 Q132 166 130 184 Q128 198 112 196', '#8b4310', '#ffe27a', 4)
      for (let i = 0; i < 5; i++) oval(66 + i * 11, 158, 9, 8, '#fff4d6')
      wheat(158, 212, 58, 0.18)
    },
    ochakovo() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#5a2a0b', '#a8611d', '#5a2a0b'))
      rect(7, 10, 186, H - 20, null, gold, 4)
      say('Очаковский', 100, 74, 34, '#ffe9a8', { font: 'script', width: 176 })
      say('КВАС', 100, 128, 54, '#ffd64f', { font: 'black', width: 160, edge: '#3a1804', weight: 4 })
      for (const [x, a] of [[70, -0.9], [130, 0.9], [84, -0.45], [116, 0.45]]) wheat(x, 206, 62, a)
      say('живого брожения', 100, 152, 15, 'white', { font: 'script' })
    },
  }
}

const lemonade = (k) => {
  const { H, rect, oval, path, at, say, lin, gold, mountains, star, leaf } = k
  return {
    buratino() {
      rect(0, 0, 200, H, '#f8d23a')
      rect(0, 0, 200, 78, '#c8281c')
      say('БУРАТИНО', 100, 54, 33, 'white', { font: 'black', width: 186 })
      // The wooden boy with his long nose and striped cap.
      oval(96, 196, 46, 50, '#eab273', 0, '#8c5420', 3)
      path('M132 188 L190 172 L134 204 Z', '#eab273', '#8c5420', 3)
      path('M50 178 Q48 118 96 116 Q146 118 142 172 Q96 152 50 178 Z', '#d3301f', '#7c140c', 3)
      for (let i = 0; i < 4; i++) path(`M${60 + i * 22} ${162 - i % 2 * 4} Q${68 + i * 14} 136 ${86 + i * 7} 119`, null, 'white', 7)
      path('M92 118 Q60 84 36 118', null, '#d3301f', 12)
      star(32, 124, 13, 8, '#fff')
      for (const x of [88, 118]) {
        oval(x, 190, 7, 9, 'white', 0, '#5a3010', 2)
        oval(x + 2, 191, 3.4, 4.6, '#1d2c3c')
      }
      path('M80 220 Q104 240 126 214', null, '#a42415', 5)
      path('M48 252 Q96 238 144 252 L150 286 H42 Z', '#2f7ec0')
      path('M74 250 L96 266 L118 250 L122 262 L96 276 L70 262 Z', 'white')
      say('ЛИМОНАД', 100, 320, 31, '#c8281c', { font: 'black', width: 176 })
      say('напиток детства', 100, 344, 19, '#5a3010', { font: 'script' })
    },
    kremsoda() {
      rect(0, 0, 200, H, '#fdf3d3')
      path('M0 0 H200 V118 Q100 158 0 118 Z', '#7a3a7e')
      say('КРЕМ', 100, 70, 54, 'white', { font: 'black', width: 170 })
      say('СОДА', 100, 114, 42, '#ffe08c', { font: 'black', width: 150 })
      for (let i = 0; i < 26; i++) oval(20 + (i * 47) % 164, 176 + (i * 61) % 128, 4 + i % 5 * 2, 4 + i % 5 * 2, '#e9c98299', 0, '#c99a4a', 1.4)
      for (const a of [-0.5, 0, 0.5]) at(100, 292, a, () => path('M-4 0 Q-9 -50 0 -98 Q9 -50 4 0 Z', '#5a341a'))
      for (let i = 0; i < 6; i++) at(100, 214, i * Math.PI / 3, () => path('M0 0 Q-15 -22 0 -40 Q15 -22 0 0 Z', '#fffdf2', '#d8b04c', 1.6))
      oval(100, 214, 8, 8, '#f3b62c')
      say('с ванилью', 100, 338, 26, '#7a3a7e', { font: 'script' })
    },
    sayany() {
      rect(0, 0, 200, H, lin(0, 0, 0, 230, '#f7e58e', '#fdf8de'))
      at(0, 60, 0, () => mountains(150, 132, '#2d7a4b', '#8db8c6'))
      rect(0, 208, 200, 82, '#1f6a3c')
      say('САЯНЫ', 100, 268, 50, '#ffe272', { font: 'black', width: 184, tall: 1.2 })
      say('с левзеей и лимоном', 100, 318, 18, '#1f6a3c', { font: 'script' })
      oval(150, 60, 24, 24, '#f6b82a')
      for (const a of [-2.6, -1.57, -0.5]) leaf(100, 352, 30, a)
    },
    pepsi() {
      rect(0, 0, 200, H, '#fbfbf8')
      path('M0 72 Q50 38 100 72 T200 72 V148 Q150 182 100 148 T0 148 Z', '#1b4aa0')
      path('M0 210 Q50 176 100 210 T200 210 V286 Q150 320 100 286 T0 286 Z', '#cf2830')
      say('ПЕПСИ', 100, 124, 42, 'white', { font: 'black', width: 178 })
      say('КОЛА', 100, 262, 44, 'white', { font: 'black', width: 160 })
      say('освежающий напиток', 100, 194, 17, '#1b4aa0', { width: 180 })
      say('0,33 л', 100, 342, 24, '#1b4aa0')
    },
    shampan() {
      rect(0, 0, 200, H, '#14120f')
      rect(8, 10, 184, H - 20, null, gold, 5)
      oval(100, 88, 46, 46, gold)
      oval(100, 88, 39, 39, '#14120f')
      for (let i = 0; i < 10; i++) oval(100 + (i % 4 - 1.5) * 13 + (i > 6 ? 6 : 0), 76 + Math.floor(i / 4) * 13, 7, 7, '#e2bd58')
      leaf(100, 66, 22, -0.8)
      say('СОВЕТСКОЕ', 100, 186, 28, '#f3d67c', { font: 'black', width: 172 })
      say('ШАМПАНСКОЕ', 100, 226, 25, '#f3d67c', { font: 'black', width: 176, tall: 1.3 })
      say('полусладкое', 100, 268, 28, 'white', { font: 'script' })
      say('0,75 л', 100, 318, 22, '#f3d67c')
    },
  }
}

export const pantry = { tins, cereal, pasta, tea, coffee, candy, oil, water, lemonade }
