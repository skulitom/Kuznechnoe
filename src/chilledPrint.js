// The moulded packs are all 172 × 126 mm. The flat, heat-sealed rim is
// about 9 drawing units wide. Keep the type on the raised part of the film.
function film({ H, path, rect, lin }) {
  const end = H - 7
  for (const y of [0, end]) {
    rect(0, y, 200, 7, '#d7e0e688')
    for (let i = 0; i < 200; i += 4) rect(i, y, 1, 7, '#ffffffad')
  }
  for (const x of [0, 193]) {
    rect(x, 0, 7, H, '#c0ccd58a')
    for (let i = 0; i < H; i += 4) rect(x, i, 7, 1, '#ffffffad')
  }
  path('M21 10 H179 Q190 10 190 21 V125 Q190 136 179 136 H21 Q10 136 10 125 V21 Q10 10 21 10 Z', null, '#14152159', 3)
  path('M14 112 V26 Q14 14 26 14 H174 M180 17 Q186 18 186 27 V65 M184 106 V120 Q184 132 172 132 H68',
    null, '#fffdea99', 2)
  rect(10, 10, 180, 126, lin(43, 10, 164, 90, '#ffffff26', '#fff0', '#fff0', '#fff2', '#fff0', '#fff0'))
  // Turned-up pull corner.
  path('M190 116 V135 H170 Z', lin(175, 128, 186, 136, '#73746e', '#fffef3', '#a9b9c2'), '#f4f3ec', 1)
}

function cheese(k, color, label, name, fat, large) {
  const { H, rect, path, oval, say, lin, rand } = k
  rect(0, 0, 200, H, lin(0, 12, 28, H, '#a45913', color, '#ffd86e', color, '#a65b21'))
  for (let i = 0; i < 49; i++) {
    const x = 21 + rand() * 158, y = 20 + rand() * 108
    const r = (large ? 3.8 : 1.8) * (.48 + rand())
    oval(x, y + 1.2, r, r * .77, '#ffe896', -.18)
    oval(x, y, r, r * .77, lin(x, y - r, x, y + r, '#ac561490', '#f4b342'), -.18)
  }
  path('M12 47 Q100 23 188 47 V94 Q100 109 12 94 Z', label, '#ffedac', 2)
  path('M16 51 Q100 28 184 51 M16 90 Q100 104 184 90', null, '#ffffff88', 1)
  say(name, 100, 72, 27, 'white', { font: 'black', width: 152 })
  say('СЫР • ' + fat, 100, 91, 16, '#ffeda1')
  film(k)
}

export const cheeses = k => ({
  rossiysky: () => cheese(k, '#f3c652', '#ac241e', 'РОССИЙСКИЙ', '50%', false),
  gollandsky: () => cheese(k, '#f1b83f', '#174d91', 'ГОЛЛАНДСКИЙ', '45%', true),
  kosichka() {
    const { H, rect, path, at, lin, say } = k
    rect(0, 0, 200, H, lin(0, 25, 0, H, '#613616', '#25180e'))
    // Alternating, overlapping loops of golden smoked string cheese.
    for (let i = 0; i < 12; i++) {
      const x = 34 + 12 * i, twist = i % 2 ? .79 : -.79
      at(x, 94, twist, () => {
        path('M-28 3 Q-4 -16 28 3', null, '#5b2f12', 19)
        path('M-28 3 Q-4 -16 28 3', null, lin(0, -14, 0, 7, '#854517', '#f8c671', '#d9933a', '#8f4719'), 16)
        for (const y of [-1, 3, 6]) path('M-26 ' + y + ' q24 -18 51 0', null, '#ffdc8f88', 1.3)
      })
    }
    rect(0, 0, 200, 61, lin(0, 0, 0, 61, '#941e10', '#be3e1b'))
    rect(0, 60, 200, 2, '#f6c976')
    say('КОСИЧКА', 100, 42, 31, '#fff2be', { font: 'black', width: 150 })
    say('сыр копчёный', 100, 56, 14, 'white', { font: 'script' })
    film(k)
  },
})

export const cuts = k => ({
  sosiski() {
    const { H, rect, path, lin, say } = k
    rect(0, 0, 200, H, '#7a3726')
    for (let i = 0; i < 5; i++) {
      const x = 38 + i * 31
      path('M' + x + ' 47 q-4 32 0 71', null, lin(x - 16, 0, x + 15, 0, '#a64e3d', '#f9b7a1', '#df8c76', '#ca7662', '#873f2d'), 30)
      path('M' + (x - 9) + ' 69 q-2 16 0 47', null, '#ffe9ce9e', 2)
    }
    rect(0, 0, 200, 61, lin(0, 0, 100, 54, '#8e1016', '#be2925'))
    rect(0, 61, 200, 2, '#ffce55')
    say('СОСИСКИ', 100, 42, 30, 'white', { font: 'black', width: 141 })
    say('молочные • ГОСТ', 100, 57, 14, '#ffe58a', { width: 145 })
    film(k)
  },
  salo() {
    const { H, rect, path, oval, lin, say, rand } = k
    rect(0, 0, 200, H, lin(0, 0, 0, H, '#7b4f2f', '#392414', '#190f09'))
    for (let i = 0; i < 5; i++) {
      const y = 68 + i * 12
      rect(22, y, 156, 14, lin(22, y, 22, y + 13, '#aa6a38', '#faefe1', '#f5dfc3'))
      path('M22 ' + (y + 7) + ' q25 -5 80 0 t76 0', null, '#de8978', 3)
      for (let j = 0; j < 10; j++) oval(23 + rand() * 150, y + rand() * 10, 1.1, 1.4, '#43281f')
    }
    say('САЛО', 100, 47, 37, '#ffe9a8', { font: 'black', width: 94 })
    say('с чесноком', 100, 61, 14, '#fff', { font: 'script' })
    for (const x of [37, 163]) {
      oval(x, 45, 12, 13, '#f7f0e2', 0, '#b9a58a', 2)
      path('M' + x + ' 32 v-9 m-5 14 q-2 10 2 19 m8 -19 q2 10 -2 19', null, '#b9a58a', 2)
    }
    film(k)
  },
})

function fillets(k, smoked) {
  const { H, rect, oval, at, path, say, lin } = k
  rect(0, 0, 200, H, smoked ? '#1f1a16' : lin(0, 0, 0, H, '#0e4584', '#0c3464', '#347392'))
  for (let i = 0; i < 4; i++) {
    at(48 + 34 * i, 94, .2, () => {
      const flesh = smoked ? ['#d0863a', '#f4cf97', '#c1874a'] : ['#b77453', '#efd6b8', '#d9987f']
      path('M-16 -30 Q-2 -37 16 -30 L17 26 Q10 33 -16 30 Z', lin(-16, 0, 16, 0, ...flesh), '#452e25', 1.4)
      for (let y = -24; y < 27; y += 7) path('M-10 ' + y + ' q15 -3 24 5', null, '#fff4d7b5', 1.4)
      path('M-16 -29 Q-4 -22 -10 30 L-17 30 Z', smoked ? '#9a5e23' : '#647a87')
      if (smoked) for (let y = -27; y < 28; y += 10) path('M-16 ' + y + ' q5 -2 9 6', null, '#4a3929', 2.6)
      path('M-12 -22 L-13 18', null, '#ffe9ca80', 1.3)
    })
  }
  if (smoked) {
    say('СКУМБРИЯ', 100, 40, 29, '#ffd35c', { font: 'black', width: 148 })
    say('холодного копчения', 100, 55, 14, 'white', { font: 'script' })
    path('M23 59 H177', null, '#ffd35c', 1)
  } else {
    for (const [x, y] of [[43, 107], [145, 84]]) {
      oval(x, y, 15, 13, null, 0, '#f4eef7', 3)
      oval(x, y, 9, 7, null, 0, '#d7c2e0', 2)
    }
    say('СЕЛЬДЬ', 70, 44, 27, 'white', { font: 'black', width: 98 })
    say('Матиас', 150, 43, 20, '#ffe58a', { font: 'script', width: 54 })
    say('филе в масле', 100, 57, 14, 'white')
  }
  film(k)
}

export const seafood = k => ({
  seld: () => fillets(k, false),
  skumbria: () => fillets(k, true),
  krab() {
    const { H, rect, oval, path, say, lin } = k
    rect(0, 0, 200, H, lin(0, 0, 0, H, '#1669b5', '#73bada'))
    for (let i = 0; i < 6; i++) {
      const x = 35 + i * 25
      rect(x - 11, 46, 22, 75, lin(x - 11, 0, x + 11, 0, '#ab4c38', '#db5b49', '#f89071', '#e05037', '#b93425'))
      rect(x - 7, 57, 2, 66, '#fff6e199')
      oval(x, 121, 11, 5, '#fff4e8', 0, '#d48765', 1)
      oval(x, 121, 6, 2.5, null, 0, '#deb594', 1)
    }
    path('M0 0 H200 V56 L0 67 Z', '#bd221d', '#ffdf8b', 2)
    say('КРАБОВЫЕ', 87, 40, 22, 'white', { font: 'black', width: 127 })
    say('палочки', 87, 56, 18, '#ffe58a', { font: 'script' })
    oval(163, 37, 11, 9, '#ffb539')
    path('M154 33 q-10 -8 -4 -12 M172 33 q10 -8 4 -12 M156 44 l-5 7 M163 46 v8 M170 44 l5 7', null, '#ffb539', 3)
    film(k)
  },
})
