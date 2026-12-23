// Dairy, sausage, fish, ice cream and household goods. Faces are 200 units
// wide. Each department shares one drawing kit.
const milk = (k) => {
  const { H, rect, oval, path, say, lin, cow, daisy, sealed } = k
  function carton(top) {
    rect(0, 0, 200, H, 'white')
    rect(0, 0, 200, 100, top)
    path('M0 100 H200', null, '#00000022', 3)
    rect(0, 0, 200, 20, '#ffffff55')
  }
  function soft(color, title, second, fat) {
    rect(0, 0, 200, H, '#fdfefd')
    rect(0, 0, 200, 58, color)
    rect(0, H - 48, 200, 48, color)
    for (let i = 0; i < 5; i++) path(`M0 ${78 + i * 9} H200`, null, color, 3)
    say(title, 100, 178, 42, color, { font: 'black', width: 182, tall: 1.35 })
    say(second, 100, 210, 21, '#3a4650', { font: 'script', width: 178 })
    say(fat, 100, 43, 32, 'white')
    say('0,5 л', 100, H - 16, 27, 'white')
    sealed()
  }
  function bottle(color, title) {
    rect(0, 0, 200, H, '#fdfcf4')
    path('M0 10 H200 M0 127 H200', null, color, 5)
    say(title, 100, 74, 42, color, { font: 'black', width: 178 })
    say('0,5 л', 100, 110, 25, color)
  }
  return {
    treugolnik() {
      rect(0, 0, 200, H, '#fdfdf9')
      // Soviet half-litre pyramids had bold stripes along the folded edges.
      path('M100 0 L200 182 H172 L100 48 L28 182 H0 Z', '#1f62b0')
      path('M100 48 L172 182 H160 L100 70 L40 182 H28 Z', '#d8322a')
      say('МОЛОКО', 100, 152, 21, '#1f62b0', { font: 'black', width: 76 })
      say('3,2%', 100, 173, 19, '#d8322a')
      path('M100 92 Q115 116 100 126 Q85 116 100 92 Z', '#1f62b0')
    },
    steklo: () => bottle('#1f62b0', 'МОЛОКО'),
    kefirchik: () => bottle('#23823a', 'КЕФИР'),
    prosto() {
      carton('#1d72bf')
      rect(0, 100, 200, 132, '#7cc7ee')
      for (const [x, y] of [[40, 214], [158, 206]]) for (const d of [-14, 0, 15]) oval(x + d, y - (d ? 0 : 7), 17, 11, 'white')
      path('M12 122 Q100 88 188 122 V178 Q100 146 12 178 Z', '#ffd635', '#1d72bf', 5)
      say('Простоквашино', 100, 157, 27, '#1a57a0', { font: 'black', width: 166 })
      path('M0 330 Q60 296 120 322 T200 312 V491 H0 Z', '#67b13d')
      // A grey tabby in a striped sailor's vest.
      path('M52 470 C48 402 66 376 100 374 C134 376 152 402 148 470 Z', 'white')
      for (let i = 0; i < 6; i++) path(`M${58 - i * 1.6} ${392 + i * 14} Q100 ${402 + i * 14} ${142 + i * 1.6} ${392 + i * 14}`, null, '#1b4f97', 6)
      path('M50 306 L48 246 L78 272 Q100 262 122 272 L152 246 L150 306 C158 360 130 382 100 382 C70 382 42 360 50 306 Z', '#8c929a', '#3b3f47', 3)
      for (const x of [-1, 1]) path(`M${100 + x * 12} 270 V292 M${100 + x * 26} 276 L${100 + x * 22} 294 M${100 + x * 52} 318 L${100 + x * 36} 322 M${100 + x * 50} 334 L${100 + x * 36} 334`, null, '#4d525b', 5)
      oval(100, 352, 27, 21, '#f4f1ea')
      for (const x of [80, 120]) {
        oval(x, 317, 11, 14, 'white')
        oval(x, 319, 7, 10, '#6fae3a')
        oval(x, 320, 3, 7, '#14171c')
      }
      path('M92 340 H108 L100 349 Z', '#d9808a')
      path('M100 349 Q90 364 80 354 M100 349 Q110 364 120 354', null, '#3b3f47', 3)
      path('M70 346 L30 338 M70 354 L30 358 M130 346 L170 338 M130 354 L170 358', null, '#f7f7f4', 2)
      say('МОЛОКО', 100, 60, 34, 'white', { font: 'black', width: 160 })
      say('3,2%', 166, 478, 25, 'white')
    },
    domik() {
      carton('#2f86cf')
      rect(0, 100, 200, 391, lin(0, 100, 0, 330, '#8fd0f2', '#f4fbfd'))
      path('M0 316 Q90 280 200 320 V491 H0 Z', '#58a637')
      path('M58 326 V266 H140 V326 Z', '#c98d4a')
      for (let i = 0; i < 5; i++) path(`M58 ${277 + i * 11} H140`, null, '#8c5a26', 2)
      path('M46 270 L99 222 L152 270 L144 276 L99 236 L54 276 Z', '#a5341e')
      rect(86, 282, 26, 26, '#bfe3f4', 'white', 4)
      path('M99 282 V308 M86 295 H112', null, 'white', 3)
      say('Домик', 100, 158, 47, '#1b5fa8', { font: 'script', width: 180, edge: 'white', weight: 7 })
      say('в деревне', 100, 202, 38, '#1b5fa8', { font: 'script', width: 180, edge: 'white', weight: 7 })
      // Granny in her headscarf, with glasses on her nose.
      path('M104 491 C102 424 122 404 146 402 C172 404 190 424 190 491 Z', '#c53a3a')
      path('M112 384 C106 326 184 326 180 384 C178 412 114 412 112 384 Z', '#f4f1ec', '#b9b2a6', 2)
      oval(146, 376, 23, 26, '#f3c6a2')
      for (const x of [137, 155]) oval(x, 374, 8, 8, '#ffffff77', 0, '#5a4632', 2.4)
      for (const x of [137, 155]) oval(x, 374, 2, 2.6, '#31425a')
      path('M137 390 Q146 398 156 390', null, '#b53d3d', 3)
      cow(56, 402, 0.94)
      for (const [x, y] of [[24, 462], [68, 474], [96, 450]]) daisy(x, y, 11)
      say('МОЛОКО', 100, 60, 34, 'white', { font: 'black', width: 160 })
    },
    petmol() {
      carton('#16478f')
      path('M0 140 H200 V250 H0 Z', '#16478f')
      say('ПЕТМОЛ', 100, 212, 42, 'white', { font: 'black', width: 184, tall: 1.2 })
      // The Peter and Paul spire over a wave of milk.
      path('M92 372 V318 L97 306 L99 262 H101 L103 306 L108 318 V372 Z M62 372 V344 H92 V372 Z M108 372 V344 H146 V372 Z M118 344 Q127 326 136 344 Z', '#d9a834')
      path('M0 366 Q50 344 100 366 T200 366 V491 H0 Z', '#2b83cf')
      path('M0 392 Q50 370 100 392 T200 392 V491 H0 Z', 'white')
      say('МОЛОКО', 100, 436, 34, '#16478f', { font: 'black', width: 170 })
      say('2,5%', 100, 474, 33, '#c92d28')
      say('Санкт-Петербург', 100, 64, 21, 'white', { font: 'script' })
    },
    piskar() {
      carton('#c4252b')
      path('M0 100 H200 V208 Q100 252 0 208 Z', '#1d6db8')
      say('ПИСКАРЁВСКОЕ', 100, 170, 23, 'white', { font: 'black', width: 188, tall: 1.4 })
      cow(100, 306, 1.42, -1, '#22252b')
      path('M0 352 Q100 330 200 352 V400 H0 Z', '#58a637')
      say('МОЛОКО', 100, 444, 38, '#1d6db8', { font: 'black', width: 180 })
      say('3,2%', 100, 480, 29, '#c4252b')
    },
    finkefir: () => soft('#1f8a42', 'КЕФИР', 'полезный', '2,5%'),
    ryazhenka: () => soft('#c8671d', 'РЯЖЕНКА', 'из печи', '4%'),
    snezhok() {
      soft('#2b7fd0', 'СНЕЖОК', 'сладкий, кисломолочный', '2,5%')
      for (const [x, y] of [[38, 238], [100, 244], [162, 238]]) k.snow(x, y, 15, '#2b7fd0')
    },
  }
}

const yogurt = (k) => {
  const { H, rect, oval, path, say, lin, ball, leaf, gold } = k
  return {
    smetana() {
      rect(0, 0, 200, H, 'white')
      path('M0 0 H200 V44 Q100 66 0 44 Z', '#1d72bf')
      path('M20 8 Q100 -10 180 8 V40 Q100 22 20 40 Z', '#ffd635')
      say('Простоквашино', 100, 32, 21, '#1a57a0', { font: 'black', width: 148 })
      say('СМЕТАНА', 100, 89, 35, '#1d72bf', { font: 'black', width: 180 })
      say('20%', 100, 121, 28, '#d22f2a', { font: 'black' })
    },
    tvorog() {
      rect(0, 0, 200, H, '#fbfaf3')
      for (let i = 0; i < 5; i++) path(`M0 ${4 + i * 7} H200 M0 ${96 + i * 7} H200`, null, i % 2 ? '#2b6fb8' : '#c9302a', 3)
      rect(0, 34, 200, 58, '#fbfaf3')
      say('ТВОРОГ', 80, 72, 37, '#2b6fb8', { font: 'black', width: 144 })
      say('крестьянский', 76, 88, 14, '#444', { font: 'script' })
      say('9%', 176, 72, 24, '#c9302a')
    },
    massa() {
      rect(0, 0, 200, H, '#fdeed0')
      rect(0, 0, 200, 34, '#d58a1e')
      rect(0, H - 20, 200, 20, '#d58a1e')
      say('ТВОРОЖНАЯ', 100, 26, 23, 'white', { font: 'black', width: 172 })
      say('МАССА', 100, 72, 38, '#7b3f12', { font: 'black', width: 128 })
      say('с изюмом', 100, 95, 19, '#a5341e', { font: 'script' })
      for (const [x, y] of [[20, 58], [28, 84], [178, 60], [170, 88], [184, 82]]) oval(x, y, 7, 5, '#5a2618', x)
    },
    chudo() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#e4387a', '#f7a4c0'))
      path('M0 74 Q50 52 100 74 T200 74 V133 H0 Z', '#fff4f2')
      for (const [x, y, r] of [[28, 104, 18], [172, 104, 20], [142, 119, 11]]) {
        path(`M${x} ${y + r} C${x - r * 1.4} ${y} ${x - r} ${y - r} ${x} ${y - r * 0.6} C${x + r} ${y - r} ${x + r * 1.4} ${y} ${x} ${y + r} Z`, '#d81e2f')
        for (let i = 0; i < 6; i++) oval(x - r * 0.5 + (i % 3) * r * 0.5, y - r * 0.2 + Math.floor(i / 3) * r * 0.45, 1.3, 2, '#ffe08a')
        leaf(x, y - r * 0.6, r * 0.8, -0.4)
        leaf(x, y - r * 0.6, r * 0.8, -2.7)
      }
      say('Чудо', 100, 60, 58, 'white', { font: 'script', width: 170, edge: '#a3124c', weight: 6 })
      say('ЙОГУРТ', 90, 108, 18, '#a3124c', { width: 76 })
    },
    rastishka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#ffe04a', '#8fcf3e'))
      // The friendly green dinosaur peeks round the lettering.
      path('M146 133 C142 100 150 84 140 74 C126 70 126 48 144 44 C166 38 184 52 182 72 C196 94 196 116 194 133 Z', '#3f9f3a', '#1d5a22', 2.4)
      oval(156, 58, 8, 9, 'white')
      oval(154, 59, 3.6, 5, '#16202a')
      path('M132 68 Q144 78 158 72', null, '#1d5a22', 2.6)
      for (let i = 0; i < 4; i++) path(`M${176 + i * 5} ${48 + i * 17} l13 3 l-8 11 Z`, '#f08a24')
      say('Растишка', 78, 48, 32, '#d7262b', { font: 'slant', width: 140, edge: 'white', weight: 6, tilt: -0.07 })
      ball(26, 98, 19, '#fff0a0', '#d9cf33', '#8b9a1c')
      path('M26 80 q2 -10 9 -12', null, '#6a4a1c', 4)
      say('творожок', 92, 106, 18, '#2f6d28', { font: 'script', width: 80 })
    },
    syrok() {
      rect(0, 0, 200, H, '#f7e6b8')
      rect(0, 0, 200, 9, '#1f62b0')
      rect(0, H - 9, 200, 9, '#1f62b0')
      path('M144 14 H190 V42 H144 Z', '#4a2411')
      path('M144 14 L154 22 V46 L144 42 Z', '#fff8e8')
      say('СЫРОК', 68, 30, 23, '#1f62b0', { font: 'black', width: 116 })
      say('глазированный', 68, 43, 14, '#a5341e', { font: 'script' })
    },
    aleksandrov() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#241234', '#4b2766', '#241234'))
      rect(4, 4, 192, H - 8, null, gold, 2)
      say('Б. Ю. АЛЕКСАНДРОВ', 100, 26, 16, '#f7dc8c', { font: 'serif', width: 168 })
      say('сырок в тёмном шоколаде', 100, 43, 12, 'white', { font: 'script' })
    },
  }
}

const cheese = (k) => {
  const { H, rect, oval, path, at, say, lin, rad, foil, sealed } = k
  function wedge(bg, label, name, fat, hole) {
    rect(0, 0, 200, H, bg)
    for (let i = 0; i < 26; i++) oval((i * 71) % 200, (i * 43) % H, 3 + i % 4 * hole, 2.4 + i % 3 * hole, '#00000022')
    path('M14 28 H186 V114 H14 Z', label, 'white', 3)
    say(name, 100, 72, 25, 'white', { font: 'black', width: 160 })
    say('СЫР • ' + fat, 100, 98, 19, '#ffe58a')
    sealed()
  }
  function silver(a, b, name, second) {
    rect(0, 0, 200, H, foil)
    path('M0 0 H70 L0 74 Z M200 139 H130 L200 65 Z', a)
    path('M70 0 H92 L0 98 V74 Z M130 139 H108 L200 41 V65 Z', b)
    say(name, 100, 84, 39, a, { font: 'black', width: 180, edge: 'white', weight: 6 })
    say(second, 100, 106, 15, '#39434c', { width: 128 })
  }
  function butter(title, fat, blue, trim) {
    rect(0, 0, 200, H, '#fbfaf1')
    rect(0, 0, 200, 22, blue)
    rect(0, H - 22, 200, 22, blue)
    for (let i = 0; i < 12; i++) for (const y of [11, H - 11]) at(8 + i * 17, y, 0, () => path('M0 -7 L7 0 L0 7 L-7 0 Z', null, 'white', 1.8))
    say('МАСЛО', 100, 48, 25, trim, { font: 'black' })
    say(title, 100, 78, 26, blue, { font: 'script', width: 182 })
    say(fat, 100, 101, 20, trim)
  }
  return {
    druzhba: () => silver('#c9252b', '#f3c332', 'ДРУЖБА', 'СЫР ПЛАВЛЕНЫЙ'),
    volna: () => silver('#1f66b2', '#67bfe6', 'ВОЛНА', 'СЫР ПЛАВЛЕНЫЙ'),
    yantar() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#f6a41d', '#ffd650'))
      oval(100, 68, 92, 44, '#fff4cf', 0, '#a5491a', 4)
      say('ЯНТАРЬ', 100, 77, 36, '#b5521a', { font: 'black', width: 156 })
      say('сыр плавленый', 100, 95, 14, '#6b3310', { font: 'script', width: 104 })
      for (const x of [20, 180]) path(`M${x - 11} 14 l11 -9 l11 9 l-4 13 h-14 Z`, '#d9731a', '#fff0b0', 2)
    },
    viola() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#1f63b5', '#3f97dd'))
      oval(48, 68, 38, 52, '#fdf6e4', 0, '#f1c94d', 4)
      // The smiling blonde from the Finnish tub.
      path('M18 110 C12 40 34 24 50 24 C70 24 86 46 78 110 Z', '#efc24a')
      oval(48, 64, 19, 24, '#f8cfad')
      path('M27 62 C26 34 70 30 70 62 Q60 42 46 46 T27 62 Z', '#f4d36d')
      for (const x of [40, 56]) oval(x, 63, 2.6, 2.6, '#2a5a94')
      path('M39 76 Q48 84 57 76', null, '#c92f3c', 3.4)
      path('M22 112 Q48 88 74 112 Q48 124 22 112 Z', '#c92f3c')
      say('Viola', 138, 72, 45, 'white', { font: 'script', width: 106 })
      say('плавленый сыр', 140, 98, 14, '#ffe58a', { width: 102 })
    },
    rossiysky: () => wedge('#f3c652', '#b5231f', 'РОССИЙСКИЙ', '50%', 1.2),
    gollandsky: () => wedge('#f1b83f', '#1d5a9e', 'ГОЛЛАНДСКИЙ', '45%', 2.6),
    kosichka() {
      rect(0, 0, 200, H, '#3a2413')
      for (let i = 0; i < 9; i++) for (const d of [-1, 1])
        oval(20 + i * 20, 96 + d * 8, 17, 11, rad(20 + i * 20, 96, 20, '#f2c069', '#c98129', '#7c4411'), d * 0.7, '#5b2f0c', 1.4)
      rect(0, 0, 200, 62, '#c23a1d')
      say('КОСИЧКА', 100, 38, 32, '#ffe9a8', { font: 'black', width: 172 })
      say('сыр копчёный', 100, 56, 14, 'white', { font: 'script' })
      sealed()
    },
    vologda: () => butter('Вологодское', '82,5% • ГОСТ', '#1c5aa3', '#c9302a'),
    krestyan: () => butter('Крестьянское', '72,5% • ГОСТ', '#2f7f3a', '#b5521a'),
  }
}

const meat = (k) => {
  const { H, rect, oval, path, say, lin, sealed, leaf, rand } = k
  function sausage(casing, name, second, fleck, letter = 'white') {
    rect(0, 0, 200, H, casing)
    if (fleck) for (let i = 0; i < 120; i++) oval(rand() * 200, rand() * H, 1.6, 1.3, fleck)
    path(`M10 0 V${H} M190 0 V${H}`, null, '#00000033', 3)
    say(name, 100, 34, 22, letter, { font: 'black', width: 152 })
    say(second, 100, 48, 10, letter, { width: 146 })
  }
  return {
    doktor: () => sausage('#d9837c', 'ДОКТОРСКАЯ', 'КОЛБАСА ВАРЁНАЯ • ГОСТ • ВЫСШИЙ СОРТ', null, '#1f3f8f'),
    lyubit: () => sausage('#c96f64', 'ЛЮБИТЕЛЬСКАЯ', 'КОЛБАСА ВАРЁНАЯ • ГОСТ', '#f7d9cc'),
    molochnaya: () => sausage('#e3a49a', 'МОЛОЧНАЯ', 'КОЛБАСА ВАРЁНАЯ • ГОСТ', null, '#8f1d24'),
    servelat: () => sausage('#64190f', 'СЕРВЕЛАТ', 'ВАРЁНО-КОПЧЁНЫЙ • ГОСТ', '#a14a32', '#ffe08a'),
    sosiski() {
      rect(0, 0, 200, H, '#f1ddd2')
      for (let i = 0; i < 6; i++) path(`M${18 + i * 33} 68 V126`, null, '#a84f41', 25)
      for (let i = 0; i < 6; i++) path(`M${17 + i * 33} 68 V126`, null, '#dc8a7a', 21)
      for (let i = 0; i < 6; i++) path(`M${11 + i * 33} 70 V122`, null, '#f3b8a8', 4)
      rect(0, 12, 200, 56, '#b5231f')
      say('СОСИСКИ', 100, 43, 32, 'white', { font: 'black', width: 172 })
      say('молочные • ГОСТ', 100, 61, 15, '#ffe58a', { width: 160 })
      sealed()
    },
    salo() {
      rect(0, 0, 200, H, '#4a3626')
      path('M22 70 H178 V126 H22 Z', '#fbf1e4')
      path('M22 84 Q100 78 178 86 V94 Q100 86 22 93 Z M22 106 Q100 100 178 108 V114 Q100 108 22 113 Z', '#d98e80')
      path('M22 122 H178 V130 H22 Z', '#b98448')
      for (let i = 0; i < 34; i++) oval(26 + rand() * 148, 70 + rand() * 52, 1.7, 1.4, '#2f221a')
      say('САЛО', 100, 48, 45, '#ffe9a8', { font: 'black', width: 150 })
      for (const x of [22, 178]) {
        oval(x, 40, 12, 13, '#f7f0e2', 0, '#b9a58a', 2)
        path(`M${x} 28 V16 M${x - 5} 32 Q${x - 7} 42 ${x - 3} 52 M${x + 5} 32 Q${x + 7} 42 ${x + 3} 52`, null, '#b9a58a', 2)
      }
      sealed()
    },
    vetchina() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#c62b28', '#8d1214'))
      oval(100, 134, 76, 45, '#fdf3e2')
      oval(100, 134, 66, 37, '#e88f8a')
      path('M40 126 Q70 104 108 118 T160 124 M46 146 Q92 132 154 150', null, '#fbd9d0', 7)
      leaf(152, 160, 40, -0.4)
      say('ВЕТЧИНА', 100, 54, 37, 'white', { font: 'black', width: 178 })
      say('любительская', 100, 80, 20, '#ffe58a', { font: 'script' })
    },
  }
}

const fish = (k) => {
  const { H, rect, oval, path, say, lin, gold, ball, sealed, rand } = k
  return {
    ikra() {
      rect(0, 0, 200, 200, gold)
      oval(100, 100, 95, 95, '#1f5fa6')
      path('M6 114 Q100 92 194 114 A95 95 0 0 1 6 114 Z', '#c5251c')
      for (let i = 0; i < 90; i++) {
        const a = rand() * 6.3, r = Math.sqrt(rand())
        ball(100 + Math.cos(a) * r * 60, 156 + Math.sin(a) * r * 24, 5.4, '#ffc06a', '#f0641c', '#a52a08')
      }
      k.fish(100, 88, 152, -0.04, '#38627f', '#f1c7b4')
      say('ИКРА', 100, 58, 42, 'white', { font: 'black', width: 130 })
      say('ЛОСОСЁВАЯ ЗЕРНИСТАЯ', 100, 124, 13, '#ffe58a', { width: 168 })
    },
    krab() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#1669b5', '#7cc7ea'))
      for (let i = 0; i < 6; i++) {
        path(`M${28 + i * 27} 78 L${44 + i * 27} 126`, null, '#c8371f', 19)
        path(`M${25 + i * 27} 80 L${41 + i * 27} 127`, null, '#fff3ea', 12)
      }
      path('M0 12 H200 V58 L0 70 Z', '#d3281f')
      say('КРАБОВЫЕ', 84, 36, 24, 'white', { font: 'black', width: 146 })
      say('палочки', 84, 57, 22, '#ffe58a', { font: 'script' })
      // A small red crab waves from the corner.
      oval(172, 36, 14, 10, '#f3a51e')
      path('M160 30 q-10 -8 -4 -17 M184 30 q10 -8 4 -17 M162 44 l-8 7 M172 46 v9 M182 44 l8 7', null, '#f3a51e', 4)
      sealed()
    },
    seld() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#0f3f7c', '#1f6db4'))
      for (const [y, a] of [[84, -0.05], [106, 0.03], [124, -0.03]]) k.fish(104, y, 164, a, '#5b7687', '#eef1ee')
      for (const [x, y] of [[36, 116], [168, 74]]) {
        oval(x, y, 14, 14, null, 0, '#f4eef7', 4)
        oval(x, y, 7, 7, null, 0, '#d7c2e0', 3)
      }
      say('СЕЛЬДЬ', 66, 40, 31, 'white', { font: 'black', width: 112 })
      say('Матиас', 158, 40, 22, '#ffe58a', { font: 'script', width: 70 })
      say('филе в масле', 60, 57, 14, 'white', { width: 100 })
      sealed()
    },
    skumbria() {
      rect(0, 0, 200, H, '#1c1a18')
      k.fish(100, 92, 182, 0, '#a3721f', '#f3d583')
      for (let i = 0; i < 9; i++) path(`M${52 + i * 11} 76 q6 5 0 12`, null, '#3b2710', 4)
      say('СКУМБРИЯ', 100, 44, 32, '#ffd35c', { font: 'black', width: 178 })
      say('холодного копчения', 100, 130, 17, 'white', { font: 'script' })
      sealed()
    },
    ikorka() {
      rect(0, 0, 200, H, '#fdfcf6')
      path('M0 0 H200 V52 Q100 74 0 52 Z', '#e4572b')
      say('ИКРА МОЙВЫ', 100, 40, 26, 'white', { font: 'black', width: 178 })
      path('M56 116 C34 96 56 70 88 76 C108 80 108 102 90 100 C78 100 74 90 82 88', null, '#f08a5c', 12)
      path('M56 116 l-12 6 M58 118 l-6 12', null, '#d6552a', 5)
      say('с креветкой', 148, 98, 18, '#1f5fa6', { font: 'script', width: 84 })
      say('180 г', 146, 122, 17, '#444')
    },
  }
}

const ice = (k) => {
  const { c, H, rect, oval, path, at, say, lin, foil, snow, cornet, sealed, wheat, specks, rand } = k
  return {
    lasunka() {
      rect(0, 0, 200, H, '#f7fafc')
      // White, cyan and indigo diagonals, with the name reading up the packet.
      path('M0 118 L200 6 V88 L0 214 Z', '#262a72')
      path('M0 330 L200 214 V318 L0 430 Z', '#262a72')
      path('M30 94 H170 L184 214 L170 356 H30 L16 214 Z', '#1d95d8', 'white', 7)
      path('M0 214 L16 214 M184 214 H200', null, '#1d95d8', 8)
      cornet(132, 56, 1.12, 0.62)
      say('МОЛОКО • МАСЛО • ЦУКОР', 44, 46, 12, '#262a72', { width: 104, tilt: -0.5 })
      say('ПЛОМБІР', 122, 226, 58, 'white', { font: 'black', width: 252, tilt: -Math.PI / 2, tall: 1.15 })
      say('МОРОЗИВО У ВАФЕЛЬНОМУ СТАКАНІ', 156, 226, 15, 'white', { width: 236, tilt: -Math.PI / 2 })
      oval(68, 400, 46, 24, '#d3202a', -0.12, 'white', 4)
      say('Ласунка', 68, 409, 25, 'white', { font: 'script', width: 78, tilt: -0.12 })
      say('70 г', 156, 414, 24, '#262a72')
      sealed()
    },
    vafli() {
      rect(0, 0, 200, H, '#fcfdfb')
      path('M0 9 q10 -9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 M0 120 q10 9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0', null, '#2b62ad', 2.4)
      path('M104 96 L196 62 V98 L122 126 Z', '#fffaf0', '#d9cfb8', 1.4)
      c.save()
      path('M104 94 L186 60 L200 66 L120 102 Z', '#f3b851', '#c67d22', 1.4)
      for (let i = 0; i < 9; i++) path(`M${110 + i * 9} ${94 - i * 3.8} l14 7`, null, '#c67d22', 1.2)
      c.restore()
      say('МОРОЖЕНОЕ', 74, 32, 13, '#2b62ad', { width: 112 })
      say('Пломбир', 84, 64, 38, '#2b62ad', { font: 'script', width: 152 })
      say('на вафлях', 66, 88, 22, '#2b62ad', { font: 'script', width: 112 })
      say('15%', 38, 112, 18, '#2b62ad')
      for (let i = 0; i < 5; i++) at(176, 34, i * 1.257, () => path('M0 0 Q-8 -14 0 -21 Q8 -14 0 0 Z', '#f9cf3c', '#d9941e', 1))
      oval(176, 34, 4, 4, '#e07f1c')
    },
    sovcup() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#dfe7ef', '#ffffff', '#fbfdff', '#d5dfe9'))
      for (const [x, y, r] of [[58, 26, 9], [128, 46, 11], [34, 84, 7], [170, 96, 9], [92, 70, 7], [24, 176, 7], [182, 190, 8], [40, 286, 8], [164, 280, 9], [100, 298, 6], [152, 18, 6]]) oval(x, y, r * 1.25, r, '#8fbde8')
      for (const [x, y, r] of [[92, 32, 15], [164, 64, 13], [52, 58, 13], [128, 92, 12], [28, 128, 13], [172, 152, 13], [26, 236, 13], [178, 240, 14], [70, 290, 12], [132, 284, 13]]) snow(x, y, r, '#7fb1e3', 2.2)
      path('M14 107 Q100 122 186 107', null, '#b9c8d8', 3)
      oval(68, 142, 34, 13, '#e2622a', -0.2)
      say('EISPROM', 68, 148, 15, 'white', { font: 'slant', tilt: -0.2, width: 60 })
      say('ПЛОМБИР', 100, 206, 42, '#d8331f', { font: 'black', width: 172, tilt: -0.24, edge: '#ffd873', weight: 9, tall: 1.2 })
      path('M66 238 L170 212 L174 234 L70 260 Z', '#c62a20')
      say('Советский', 121, 243, 21, 'white', { font: 'script', tilt: -0.24, width: 96 })
      oval(146, 128, 23, 15, '#d8331f')
      say('80 г', 146, 134, 16, 'white')
    },
    stakan() {
      // An open cup: firm vanilla ice cream over a ribbed golden wafer.
      rect(0, 0, 200, 112, lin(0, 0, 200, 0, '#e5dccb', '#fffdf7', '#ffffff', '#eee4d2'))
      for (let i = 0; i < 90; i++) path(`M${rand() * 200} ${rand() * 104} q${8 + rand() * 10} ${-5 + rand() * 8} ${18 + rand() * 18} ${rand() * 4 - 2}`, null, i % 2 ? '#d9cdb799' : '#ffffff', 1.5 + rand() * 2)
      rect(0, 102, 200, H, lin(0, 0, 200, 0, '#c77b20', '#f2b04a', '#ffd27e', '#e79f38', '#b96d1a'))
      specks(500, 104, 207, 2.2, 2.2, ['#9c5a1428', '#fff0b640'])
      for (const [y, h] of [[102, 15], [134, 7], [206, 5], [262, 5]]) {
        rect(0, y, 200, h, lin(0, y, 0, y + h, '#ffe09a', '#d18a2c'))
        rect(0, y + h, 200, 3, '#8f551799')
      }
      for (const x of [40, 98, 160]) {
        rect(x, 142, 4, 169, '#ffe0a0')
        rect(x + 4, 142, 3, 169, '#99591688')
      }
    },
    leningrad() {
      rect(0, 0, 200, H, foil)
      path('M0 0 H200 V20 H0 Z M0 108 H200 V128 H0 Z', '#17407f')
      // Bridges and the Admiralty spire in blue on silver foil.
      path('M0 104 V94 H26 V84 H36 V74 L39 40 L42 74 V84 H52 V94 H88 L112 62 L118 66 L98 94 H140 L120 66 L126 62 L150 94 H176 Q182 80 188 94 H200 V104 Z', '#17407f55')
      say('ЛЕНИНГРАДСКОЕ', 100, 64, 25, '#17407f', { font: 'black', width: 188, tall: 1.35, edge: 'white', weight: 5 })
      say('мороженое в шоколадной глазури', 100, 89, 14, '#6b2c16', { font: 'script', width: 184 })
      say('ПЛОМБИР', 100, 16, 14, 'white')
    },
    lakomka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#5a2a14', '#3a180a'))
      path('M0 90 H200 V352 H0 Z', '#fbf3df')
      at(100, 222, -1.2, () => {
        path('M-104 -28 H92 Q112 0 92 28 H-104 Q-116 0 -104 -28 Z', '#4a2210', '#2a1006', 3)
        path('M-92 -18 Q0 -26 86 -18', null, '#9a6238', 6)
        oval(-104, 0, 12, 27, '#fffaf0', 0, '#d9cbb0', 2)
      })
      say('Лакомка', 100, 58, 46, '#ffe08a', { font: 'script', width: 180 })
      say('ПЛОМБИР', 100, 390, 30, 'white', { font: 'black', width: 170 })
      say('в глазури', 100, 420, 23, '#ffe08a', { font: 'script' })
      sealed()
    },
    kopeek() {
      rect(0, 0, 200, H, lin(0, 0, 200, H, '#123c86', '#2a6fc4'))
      path('M0 98 H200 V128 H0 Z', 'white')
      oval(50, 58, 41, 41, '#e8c25a', 0, '#9a6a1c', 3)
      oval(50, 58, 33, 33, null, 0, '#9a6a1c', 1.8)
      say('48', 50, 74, 45, '#7b4a10', { font: 'black', width: 60 })
      say('КОПЕЕК', 144, 52, 27, 'white', { font: 'black', width: 102 })
      say('пломбир', 144, 82, 27, '#ffe08a', { font: 'script', width: 100 })
      say('НАСТОЯЩЕЕ МОРОЖЕНОЕ', 100, 118, 14, '#123c86', { width: 186 })
      for (const [x, y] of [[106, 20], [190, 24], [102, 92]]) snow(x, y, 9, '#ffffffaa', 1.6)
    },
    fruktovoe() {
      rect(0, 0, 200, H, '#f6e4d0')
      for (let i = 0; i < 9; i++) rect(i * 24, 0, 11, H, '#ef9aa4')
      rect(0, 38, 200, 46, '#fffaf2')
      say('ФРУКТОВОЕ', 77, 71, 27, '#c2203a', { font: 'black', width: 140 })
      // A penguin, as on the old ice cream kiosks.
      path('M152 126 C142 80 158 50 174 50 C190 50 204 80 194 126 Z', '#1d2a3c')
      path('M161 126 C156 94 166 76 174 76 C182 76 192 94 187 126 Z', 'white')
      oval(174, 64, 10, 9, 'white')
      for (const x of [170, 178]) oval(x, 62, 1.6, 2.2, '#111')
      path('M170 67 H178 L174 74 Z', '#f09a1c')
      say('7 коп.', 74, 112, 25, '#c2203a', { font: 'script' })
    },
    russkie() {
      rect(0, 0, 200, H, '#c5281f')
      path('M0 74 H200 V117 H0 Z', '#1f5a9e')
      path('M0 70 H200 V78 H0 Z', 'white')
      say('РУССКИЕ', 62, 32, 25, 'white', { font: 'black', width: 104 })
      say('ПЕЛЬМЕНИ', 62, 60, 25, '#ffe27a', { font: 'black', width: 106 })
      oval(156, 62, 40, 34, 'white', 0, '#1f5a9e', 4)
      for (const [x, y] of [[142, 50], [165, 47], [153, 67], [176, 65], [134, 73]]) dumpling(x, y, 12)
      wheat(24, 114, 34, 0.3, '#ffe27a')
      say('350 г', 74, 104, 21, 'white')
    },
    sibirskie() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#0c3f7b', '#4b98d0'))
      for (const [x, h] of [[14, 96], [44, 124], [160, 116], [188, 90]]) for (let i = 0; i < 4; i++)
        path(`M${x} ${190 - h + i * h * 0.17} L${x + h * (0.12 + i * 0.05)} ${190 - h * 0.62 + i * h * 0.2} H${x - h * (0.12 + i * 0.05)} Z`, i % 2 ? '#dcebf4' : '#2d6a70')
      path('M0 180 Q100 156 200 182 V271 H0 Z', '#f2f8fb')
      for (let i = 0; i < 14; i++) snow(10 + (i * 47) % 186, 88 + (i * 29) % 70, 6, '#ffffffcc', 1.4)
      say('СИБИРСКИЕ', 100, 45, 29, 'white', { font: 'black', width: 182 })
      say('пельмени', 100, 78, 35, '#ffe27a', { font: 'script', width: 170 })
      for (let i = 0; i < 9; i++) dumpling(34 + (i % 5) * 34, 214 + Math.floor(i / 5) * 26 + i % 2 * 5, 18)
      sealed()
    },
    vareniki() {
      rect(0, 0, 200, H, '#f6ecd2')
      rect(0, 0, 200, 88, '#c62c27')
      for (let i = 0; i < 13; i++) path(`M${i * 17 - 4} 96 l8 -8 l8 8 l-8 8 Z`, i % 2 ? '#c62c27' : '#1d1d1f')
      say('ВАРЕНИКИ', 100, 48, 32, 'white', { font: 'black', width: 182 })
      say('с картошкой', 100, 74, 21, '#ffe58a', { font: 'script' })
      for (let i = 0; i < 8; i++) at(44 + (i % 3) * 56 + (i > 5 ? 26 : 0), 142 + Math.floor(i / 3) * 42, i % 2 ? 0.2 : -0.24, () => {
        path('M-30 10 C-28 -22 28 -22 30 10 Q0 21 -30 10 Z', '#fbf4e2', '#c9b58c', 2)
        for (let j = 0; j < 7; j++) path(`M${-24 + j * 8} ${12 + (3 - Math.abs(j - 3)) * 1.1} l-2 -6`, null, '#c9b58c', 2)
      })
      sealed()
    },
  }
  function dumpling(x, y, r) {
    oval(x, y, r, r * 0.86, '#fdf6e6', 0, '#cdb78f', 2)
    oval(x, y + r * 0.08, r * 0.46, r * 0.4, '#efe0c0', 0, '#cdb78f', 1.6)
  }
}

const house = (k) => {
  const { H, rect, oval, path, at, say, lin, rad, gold, leaf, star, specks } = k
  return {
    hozmylo() {
      // An unwrapped brown bar with the numbers pressed in.
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#c08a45', '#94622a'))
      specks(240, 0, H, 3, 1.4, ['#6b431a2c', '#e6bc7a34'])
      rect(12, 11, 176, 117, null, '#6b431a', 3)
      rect(14, 13, 176, 117, null, '#e0b06a88', 2)
      for (const [d, col] of [[1.6, '#e8bd7c'], [0, '#5f3a15']]) {
        say('ХОЗЯЙСТВЕННОЕ', 100 + d, 40 + d, 18, col, { font: 'black', width: 158 })
        say('72%', 100 + d, 92 + d, 55, col, { font: 'black' })
        say('МЫЛО', 100 + d, 118 + d, 20, col, { font: 'black' })
      }
    },
    detmylo() {
      rect(0, 0, 200, H, '#fbeef0')
      rect(0, 0, 200, 14, '#e07a94')
      rect(0, H - 14, 200, 14, '#e07a94')
      say('ДЕТСКОЕ', 100, 52, 34, '#d2456b', { font: 'black', width: 172 })
      say('мыло', 146, 84, 27, '#3f78b4', { font: 'script' })
      // A yellow duckling in the suds.
      oval(56, 96, 27, 19, '#fbd23c')
      oval(80, 76, 14, 14, '#fbd23c')
      path('M92 74 L107 79 L92 84 Z', '#f0861c')
      oval(83, 73, 2.4, 3, '#1d1a14')
      path('M42 90 Q56 104 70 92', null, '#d9a01c', 4)
      for (const [x, y, r] of [[30, 114, 9], [52, 117, 11], [78, 114, 9], [112, 106, 7], [126, 116, 9]]) oval(x, y, r, r, '#ffffffcc', 0, '#a9cbe0', 1.4)
    },
    zemlyanika() {
      rect(0, 0, 200, H, '#f8f6dc')
      for (const [x, y, r] of [[40, 92, 23], [150, 98, 26], [104, 112, 16]]) {
        path(`M${x} ${y + r} C${x - r * 1.3} ${y} ${x - r} ${y - r} ${x} ${y - r * 0.6} C${x + r} ${y - r} ${x + r * 1.3} ${y} ${x} ${y + r} Z`, rad(x, y, r, '#ff8a70', '#d9222c', '#97101c'))
        for (let i = 0; i < 9; i++) oval(x - r * 0.5 + (i % 3) * r * 0.5, y - r * 0.25 + Math.floor(i / 3) * r * 0.36, 1.4, 2.2, '#ffe08a')
        for (const a of [-2.8, -1.57, -0.35]) leaf(x, y - r * 0.6, r * 0.95, a)
      }
      rect(0, 14, 200, 44, '#c22336')
      say('ЗЕМЛЯНИЧНОЕ', 100, 45, 24, 'white', { font: 'black', width: 182 })
    },
    lotos() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#1d74bb', '#0e3f7c'))
      path('M0 176 Q100 144 200 176 V303 H0 Z', '#2f9a62')
      for (let i = 0; i < 9; i++) at(100, 206, -1.35 + i * 0.3375, () => path('M0 0 C-18 -34 -13 -72 0 -92 C13 -72 18 -34 0 0 Z', i % 2 ? '#ffd9e6' : 'white', '#e79ab8', 2))
      for (let i = 0; i < 5; i++) at(100, 210, -0.8 + i * 0.4, () => path('M0 0 C-15 -24 -11 -50 0 -62 C11 -50 15 -24 0 0 Z', '#fff3f7', '#e79ab8', 2))
      say('ЛОТОС', 100, 76, 48, 'white', { font: 'black', width: 182, tall: 1.2 })
      say('стиральный порошок', 100, 254, 21, 'white', { font: 'script', width: 184 })
      say('450 г', 100, 284, 21, '#ffe27a')
    },
    nyan() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#ffe35a', '#ffc228'))
      // The big-eared toy sits in a tub of washing.
      for (const s of [-1, 1]) {
        oval(100 + s * 46, 138, 26, 34, '#c98744', s * 0.35, '#7a4a1c', 2.4)
        oval(100 + s * 46, 140, 15, 22, '#f8d3a4', s * 0.35)
      }
      oval(100, 158, 39, 37, '#d89a55', 0, '#7a4a1c', 2.4)
      oval(100, 172, 24, 18, '#fbe6c6')
      for (const x of [86, 114]) {
        oval(x, 150, 7, 9, 'white')
        oval(x, 152, 4, 5.6, '#1d2026')
      }
      oval(100, 165, 5, 4, '#3b2212')
      path('M88 176 Q100 188 112 176', null, '#3b2212', 3)
      path('M34 204 H166 L152 252 H48 Z', '#2f82cf', 'white', 4)
      for (const [x, y, r] of [[44, 202, 14], [68, 196, 13], [132, 196, 13], [156, 202, 14], [100, 204, 14]]) oval(x, y, r, r, 'white')
      say('УШАСТЫЙ', 100, 46, 31, '#d8322a', { font: 'black', width: 180, edge: 'white', weight: 6 })
      say('НЯНЬ', 100, 86, 40, '#1f62b0', { font: 'black', width: 150, edge: 'white', weight: 6 })
      say('для детского белья', 100, 282, 19, '#7a3b14', { font: 'script' })
    },
    pemolux() {
      rect(0, 0, 200, H, '#fdfdf6')
      rect(0, 0, 200, 70, '#2f8a37')
      rect(0, H - 80, 200, 80, '#2f8a37')
      path('M0 118 L200 74 V258 L0 302 Z', '#f6d42f')
      say('ПЕМОЛЮКС', 100, 214, 30, '#c5281f', { font: 'black', width: 164, tall: 1.8, tilt: -0.216 })
      for (let i = 0; i < 9; i++) star(28 + (i * 67) % 160, 324 + (i * 31) % 64, 13, 4, i % 2 ? '#7cc7ea' : '#f6d42f', 0.2)
      say('лимон', 100, H - 46, 36, 'white', { font: 'script' })
      say('480 г', 100, H - 14, 24, '#ffe58a')
    },
    belizna() {
      rect(0, 0, 200, H, 'white')
      rect(0, 0, 200, 30, '#2a66b3')
      rect(0, H - 30, 200, 30, '#2a66b3')
      say('БЕЛИЗНА', 100, 92, 40, '#2a66b3', { font: 'black', width: 188, tall: 1.2 })
      path('M40 118 H160 V176 H40 Z', '#d3e8f6')
      path('M76 124 H124 L140 136 L130 148 L122 142 V172 H78 V142 L70 148 L60 136 Z', 'white', '#7fb0d8', 2)
      star(148, 130, 13, 4, '#f6c92f', 0.2)
      say('отбеливатель', 100, H - 9, 18, 'white')
    },
    troynoy() {
      rect(0, 0, 200, H, '#1f6b3d')
      rect(9, 9, 182, 271, null, gold, 4)
      oval(100, 136, 74, 84, '#f7efd2', 0, gold, 5)
      path('M80 122 H120 V104 H112 V92 H88 V104 H80 Z M72 126 H128 V196 H72 Z', '#59a26a', '#1f6b3d', 3)
      rect(78, 146, 44, 32, '#fff8e2', '#a87429', 2)
      say('III', 100, 171, 24, '#a5261a', { font: 'serif' })
      for (const a of [-0.6, -2.54]) leaf(100, 214, 56, a)
      say('ТРОЙНОЙ', 100, 46, 31, '#ffe08a', { font: 'black', width: 172 })
      say('одеколон', 100, 258, 32, '#ffe08a', { font: 'script' })
    },
    zhemchug() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#1767ad', '#6cc0ea', 'white'))
      say('ЖЕМЧУГ', 78, 33, 29, 'white', { font: 'black', width: 136 })
      for (const [x, y, r] of [[162, 23, 13], [182, 30, 8], [145, 34, 6]]) oval(x, y, r, r, rad(x, y, r, 'white', '#e3ebf3', '#9fb4c8'))
    },
    spichki() {
      rect(0, 0, 200, H, '#e9d6a5')
      rect(0, 0, 200, 14, '#4a2a1e')
      rect(0, H - 14, 200, 14, '#4a2a1e')
      rect(12, 20, 176, 100, '#c5281f')
      // A propeller plane on the classic label.
      at(100, 62, -0.2, () => {
        path('M-62 0 Q-40 -11 40 -8 Q58 -4 60 0 Q56 6 40 7 Q-40 8 -62 0 Z M-58 -2 L-70 -22 L-60 -22 L-42 -5 Z M-6 -4 L-24 -40 L-10 -40 L18 -5 Z M-4 4 L-26 34 L-12 34 L20 5 Z', '#fbeec6')
        path('M64 -17 V17', null, '#fbeec6', 3)
      }, 0.84)
      say('СПИЧКИ', 100, 113, 22, '#fbeec6', { font: 'black', width: 124 })
    },
  }
}

const paper = (k) => {
  const { H, rect, oval, path, say, rad, daisy, sealed, specks } = k
  return {
    chelny() {
      // Rough grey paper with a narrow blue band.
      rect(0, 0, 200, H, '#c9c4b8')
      specks(500, 0, H, 5, 1.4, ['#8f8a7e48', '#efebdf6c'])
      rect(0, 34, 200, 104, '#2c6cb0')
      rect(0, 41, 200, 90, null, 'white', 2.4)
      say('НАБЕРЕЖНЫЕ', 100, 70, 23, 'white', { font: 'black', width: 158 })
      say('ЧЕЛНЫ', 100, 99, 31, 'white', { font: 'black', width: 160 })
      say('туалетная бумага', 100, 122, 16, '#d9ebf8', { font: 'script' })
    },
    znak() {
      rect(0, 0, 200, H, '#fdfbf6')
      rect(0, 24, 200, 124, '#e2638b')
      say('Ь', 38, 118, 90, 'white', { font: 'black', width: 60 })
      say('МЯГКИЙ', 134, 82, 27, 'white', { font: 'black', width: 114 })
      say('ЗНАК', 134, 115, 33, '#ffe58a', { font: 'black', width: 108 })
      for (let i = 0; i < 9; i++) path(`M${6 + i * 24} 10 q6 -7 12 0`, null, '#e2638b88', 3)
    },
    salfetki() {
      rect(0, 0, 200, H, '#f4faf5')
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) daisy(14 + i * 25, 14 + j * 26, 9, '#f3c332', (i + j) % 2 ? '#f29bb0' : '#8fc7e6')
      rect(0, 40, 200, 48, '#2f9a62')
      say('САЛФЕТКИ', 100, 74, 31, 'white', { font: 'black', width: 184 })
    },
    tetrad() {
      // The green covers of a twelve-sheet school exercise book.
      rect(0, 0, 200, H, '#7fae86')
      specks(420, 0, H, 3, 1.4, ['#5d8c6644', '#a9cfae48'])
      rect(0, 0, 9, H, '#5f9168')
      say('ТЕТРАДЬ', 104, 72, 33, '#24402b', { font: 'black', width: 160, tall: 1.2 })
      for (let i = 0; i < 5; i++) path(`M34 ${108 + i * 22} H176`, null, '#24402b', 1.8)
      for (const [text, y] of [['для', 105], ['ученика', 127], ['класса', 149], ['школы', 171]]) say(text, 34, y, 14, '#24402b', { font: 'script', align: 'left' })
      say('12 листов', 104, 232, 16, '#24402b')
    },
    vata() {
      rect(0, 0, 200, H, '#2a6fb9')
      oval(100, 184, 72, 74, '#dcebf8')
      for (const [x, y, r] of [[68, 192, 30], [130, 194, 31], [98, 166, 34], [100, 214, 28]]) oval(x, y, r, r, rad(x, y, r, 'white', '#f1f5f8', '#cfdbe5'))
      say('ВАТА', 100, 68, 46, 'white', { font: 'black', width: 150 })
      say('хлопковая', 100, 98, 25, 'white', { font: 'script' })
      say('100 г', 100, 282, 25, 'white')
      sealed()
    },
  }
}

const snack = (k) => {
  const { H, rect, oval, path, at, say, lin, rad, sealed, rand } = k
  return {
    kirieshki() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#1f7a3a', '#0c4a22'))
      path('M0 74 L200 42 V118 L0 146 Z', '#f6cf2c')
      say('Кириешки', 100, 112, 42, '#c5281f', { font: 'slant', width: 188, tilt: -0.15, edge: 'white', weight: 6 })
      for (let i = 0; i < 26; i++) at(24 + rand() * 152, 176 + rand() * 92, rand() * 6, () => {
        rect(-19, -8, 38, 16, '#5c2f10')
        rect(-19, -8, 38, 10, '#b5712a')
        rect(-17, -7, 34, 3, '#e8b566')
      })
      say('холодец и хрен', 100, 166, 20, 'white', { font: 'script' })
      sealed()
    },
    kartofel() {
      rect(0, 0, 200, H, '#f4d064')
      for (let i = 0; i < 34; i++) at(rand() * 200, 100 + rand() * 170, rand() * 6, () => {
        path('M-27 -4 C-22 -24 24 -22 27 3 C20 24 -24 20 -27 -4 Z', rad(0, 0, 28, '#ffe89a', '#f4c74c', '#c98a1f'), '#b0761c', 1.4)
      })
      rect(0, 0, 200, 108, '#b8281f')
      path('M0 108 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 l10 9 l10 -9 Z', '#b8281f')
      say('МОСКОВСКИЙ', 100, 46, 29, 'white', { font: 'black', width: 184 })
      say('КАРТОФЕЛЬ', 100, 78, 29, '#ffe27a', { font: 'black', width: 180 })
      say('хрустящий, в ломтиках', 100, 100, 15, 'white', { font: 'script' })
      sealed()
    },
    palochki() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#57b4e4', '#d9f1fa'))
      for (let i = 0; i < 40; i++) at(rand() * 200, 154 + rand() * 110, rand() * 6, () => {
        path('M-22 0 H22', null, '#cf9418', 17)
        path('M-21 -1 H21', null, '#ffe173', 13)
        path('M-17 -4 H14', null, '#fff5bd', 3)
      })
      rect(0, 22, 200, 82, '#e2392b')
      say('КУКУРУЗНЫЕ', 100, 58, 27, 'white', { font: 'black', width: 184 })
      say('ПАЛОЧКИ', 100, 91, 32, '#ffe27a', { font: 'black', width: 176 })
      say('сладкие', 100, 130, 24, '#1a57a0', { font: 'script' })
      sealed()
    },
    semechki() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#2a2320', '#120d0b'))
      for (let i = 0; i < 80; i++) at(rand() * 200, 214 + rand() * 90, rand() * 6, () => {
        path('M0 -13 C10 -2 8 12 0 14 C-8 12 -10 -2 0 -13 Z', '#1c1a1a', '#c9c2b4', 1.4)
        path('M0 -9 V11', null, '#d9d2c4', 1.4)
      })
      // Granny in a flowered kerchief.
      oval(100, 156, 60, 58, '#f6c92f')
      path('M56 170 C44 104 156 104 144 170 C146 200 54 200 56 170 Z', '#c5281f')
      for (const [x, y] of [[64, 142], [82, 122], [118, 122], [136, 142], [100, 116]]) oval(x, y, 5, 5, '#ffe9a8')
      oval(100, 162, 27, 28, '#f1c39c')
      for (const x of [89, 111]) oval(x, 158, 3, 3.4, '#28405c')
      path('M86 174 Q100 188 114 174', null, '#a8332c', 3.4)
      path('M80 150 Q89 144 96 150 M104 150 Q111 144 120 150', null, '#8c6a50', 2.4)
      say('БАБКИНЫ', 100, 50, 34, '#f6c92f', { font: 'black', width: 180 })
      say('семечки', 100, 84, 34, 'white', { font: 'script', width: 172 })
      sealed()
    },
    polosatik() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#1b5f8c', '#0c3350'))
      for (let i = 0; i < 9; i++) path(`M0 ${188 + i * 16} q25 -10 50 0 t50 0 t50 0 t50 0`, null, '#ffffff1f', 3)
      say('ЖЁЛТЫЙ', 100, 66, 37, '#ffd63a', { font: 'black', width: 176 })
      say('ПОЛОСАТИК', 100, 104, 31, 'white', { font: 'black', width: 186 })
      // Gilded slices behind a clear window, each with its darker stripes.
      rect(18, 168, 164, 214, '#e9d9a8')
      for (let i = 0; i < 26; i++) at(34 + rand() * 132, 184 + rand() * 182, rand() * 3 - 1.5, () => {
        path('M-32 -7 Q0 -15 32 -5 Q34 4 30 9 Q0 4 -31 9 Z', i % 3 ? '#e2a02a' : '#f2c04a', '#9a5f10', 1.4)
        path('M-26 -3 Q0 -9 27 -1 M-26 4 Q0 -1 26 5', null, '#a86a14aa', 2)
      })
      say('солёно-сушёный', 100, 138, 22, '#bfe3f4', { font: 'script' })
      say('к картошечке', 100, H - 26, 22, 'white', { font: 'script' })
      sealed()
    },
    kalmar() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#d8443c', '#8e1f1f'))
      rect(12, 62, 176, 68, '#f3e3c0')
      for (let i = 0; i < 40; i++) at(20 + rand() * 160, 68 + rand() * 56, rand() * 2 - 1, () => {
        path('M-20 -1 Q0 -7 21 1 Q0 -1 -20 3 Z', i % 2 ? '#f9edcf' : '#d9b67a', '#b98a4a', 0.8)
      })
      say('КАЛЬМАР', 96, 44, 36, 'white', { font: 'black', width: 178 })
      say('сушёный', 150, 59, 15, '#ffe27a', { font: 'script' })
      sealed()
    },
    fistashki() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#3f8a45', '#1c5228'))
      rect(0, 34, 200, 74, '#f7f2da')
      say('ФИСТАШКИ', 100, 74, 34, '#1c5228', { font: 'black', width: 186 })
      say('жареные, солёные', 100, 98, 20, '#8a5a1c', { font: 'script' })
      for (let i = 0; i < 34; i++) at(24 + rand() * 152, 140 + rand() * 128, rand() * 6, () => {
        path('M0 -17 C15 -14 16 11 0 17 C-16 11 -15 -14 0 -17 Z', '#ead7ac', '#a8854a', 1.4)
        path('M1 -14 C8 -8 8 8 1 14 C-3 6 -3 -6 1 -14 Z', '#8fb84a', '#5f7f2c', 1)
      })
      sealed()
    },
    arahis() {
      rect(0, 0, 200, H, '#f2c62c')
      for (let i = 0; i < 30; i++) at(16 + rand() * 168, 74 + rand() * 50, rand() * 6, () => {
        path('M-14 -5 C-18 -13 -4 -14 0 -8 C5 -14 18 -13 15 -2 C18 10 4 12 0 6 C-5 12 -18 9 -14 -5 Z', '#d9a45a', '#8f5f24', 1.3)
      })
      rect(0, 14, 200, 44, '#1f4f9a')
      say('АРАХИС', 100, 50, 38, 'white', { font: 'black', width: 172 })
      say('жареный, солёный', 100, 75, 17, '#7c2d08', { font: 'script' })
      sealed()
    },
  }
}

export const chiller = { milk, yogurt, cheese, meat, fish, ice, house, paper, snack }
