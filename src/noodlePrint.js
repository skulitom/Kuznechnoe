// A paper seal seen straight on. The pale edge also supplies the colour
// of the foam sides and base, so a tray uses one rectangle of the sheet.
export function noodleLid(k, chicken) {
  const { H, rect, oval, path, at, say, lin, leaf } = k
  const red = chicken ? '#c72618' : '#ac1322', dark = chicken ? '#9f3615' : '#710d1e'
  const soup = chicken ? '#f6af27' : '#bf4821'
  const inset = 'M19 6 H181 Q194 6 194 19 V109 Q194 122 181 122 H19 Q6 122 6 109 V19 Q6 6 19 6'
  rect(0, 0, 200, H, '#fffbed')
  path(inset, lin(20, 48, 94, 125, chicken ? '#fff084' : '#ff6832', chicken ? '#f7ae17' : '#c61924', chicken ? '#e87711' : dark), '#d5c4a0', 1)
  path('M6 65 V18 Q6 6 19 6 H181 Q194 6 194 19 V41 Q106 69 6 65', lin(7, 5, 166, 53, dark, '#e11d20', red))
  path('M6 65 Q106 69 194 41', null, '#ffe583', 2)
  say('Доширак', 98, 47, 41, '#fffcee', { font: 'slant', width: 157, edge: dark, weight: 4, tilt: -.065 })
  say('ЛАПША', 47, 81, 15, chicken ? dark : '#fffce4', { font: 'black', width: 66 })
  say('со вкусом', 47, 94, 11, chicken ? dark : '#fffce4', { width: 62 })
  path('M9 99 H84 L81 115 H14 Q10 111 9 99', dark)
  say(chicken ? 'КУРИЦЫ' : 'ГОВЯДИНЫ', 46, 111, 12, '#ffe99f', { font: 'black', width: 61 })
  // A shallow bowl, a pair of lacquered chopsticks, loops of noodles,
  // chopped scallion, carrots and either roast chicken or braised beef.
  oval(136, 109, 39, 8, '#5e190d66')
  path('M83 82 Q89 109 122 114 Q138 118 152 113 Q182 108 188 82', lin(84, 81, 180, 90, '#b5af99', '#fffcef', '#ece7da', '#b5ad98'))
  path('M89 94 Q132 113 182 94', null, '#384e73', 2)
  oval(135, 82, 53, 17, '#fffaf1')
  oval(135, 81, 49, 14.5, soup)
  for (let j = 0; j < 4; j++) at(101 - j, 72 + j * 5, -.01, () => {
    const stroke = 'M0 0 q5 -5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0'
    path(stroke, null, '#984118', 4)
    path(stroke, null, j % 2 ? '#ffdd69' : '#fff399', 2.7)
  })
  path('M131 64 L184 47 M135 69 L188 58', null, '#743016', 4)
  path('M131 64 L184 47 M135 69 L188 58', null, '#cf8e42', 1.4)
  for (let i = 0; i < 4; i++) at(130 + i * 4, 78 - i * 1.7, -.18 + i * .08, () => {
    const loop = 'M0 0 C4 -5 -4 -9 0 -14 Q2 -17 4 -14 Q7 -10 4 -4 11 1'
    path(loop, null, '#ab531d', 4.5)
    path(loop, null, '#ffe984', 3)
  })
  for (const [x, y, a] of [[112, 82, .2], [148, 84, -.4], [166, 75, -.1]]) at(x, y, a, () => {
    path('M-9 -4 L3 -6 L9 -3 L8 4 L-5 6 L-10 2Z', chicken ? '#ffcd78' : '#9a4125', '#90411c', 1.5)
    path('M-9 -4 L3 -6 L9 -3 L-4 0Z', chicken ? '#fff2bc' : '#df8654')
  })
  for (const [x, y] of [[99, 78], [122, 87], [129, 82], [160, 84], [174, 79], [117, 72]]) {
    oval(x, y, 3.5, 2, '#b6d448', -.38, '#40792a', 1.4)
    rect(x + 4, y + 2, 4, 3, '#fb601d')
  }
  leaf(101, 75, 14, -.4)
  leaf(153, 76, 12, .7)
  path('M171 121 L193 100 V109 Q193 121 181 121Z', '#fff2d6', '#dfc69b', 1.1)
  path('M180 115 L188 107 M188 107 H182 M188 107 V113', null, red, 1.5)
}

// Small packets keep the familiar logo and foil seams. Draw the serving
// suggestion low on the bag, clear of the two folds at the shoulders.
export function noodlePacket(k, chicken) {
  const { H, rect, path, oval, at, say, lin, leaf, ball, sealed } = k
  const bg = chicken ? ['#ffcf22', '#ffe971', '#db7610'] : ['#940d09', '#f3511a', '#b3100d']
  rect(0, 0, 200, H, lin(0, 0, 200, H, ...bg))
  if (chicken) {
    oval(100, 43, 84, 26, '#d3261d', -.05, 'white', 4)
    say('РОЛЛТОН', 100, 54, 33, 'white', { font: 'black', width: 144, tilt: -.05 })
  } else {
    path('M14 27 L182 14 L190 56 L19 70 Z', '#1a1512', '#ffba27', 2)
    say('БИГБОН', 100, 56, 42, '#ffd62f', { font: 'black', width: 158, tilt: -.068 })
  }
  const bowl = chicken ? '#a71810' : '#211b18'
  oval(99, 120, 62, 11, '#7a1c1380')
  path('M24 90 H176 Q172 129 101 129 T24 90', bowl)
  oval(100, 90, 76, 18, '#fffbe5')
  oval(100, 89, 72, 16, chicken ? '#e29a15' : '#b7340c')
  for (let i = 0; i < 4; i++) at(41 - i, 81 + i * 5, .014, () => {
    const curls = 'M0 0 q8 -8 16 0 t15 -1 t15 0 t15 1 t15 -1 t15 1 t15 0 t12 -2'
    path(curls, null, '#ae5517', 5)
    path(curls, null, i % 2 ? '#fff5ae' : '#fcd461', 3.2)
  })
  for (const [x, y, a] of [[68, 86, -.3], [92, 92, .16], [124, 83, .55]]) at(x, y, a, () => {
    path('M-12 -5 L6 -6 L11 -1 L10 4 L-6 6 L-12 2Z', chicken ? '#fbbc5a' : '#943a1b', '#882e0d', 1.6)
    path('M-12 -5 L6 -6 L11 -1 L-4 0Z', chicken ? '#ffefae' : '#d45b2d')
  })
  for (const [x, y] of [[47, 90], [79, 94], [104, 83], [130, 93]]) {
    oval(x, y, 4, 2.6, '#d3e583', -.21, '#428328', 2)
    rect(x + 5, y - 4, 6, 4, '#fe6f0d')
  }
  leaf(59, 86, 16, -1)
  leaf(114, 88, 16, .32)
  if (chicken) {
    oval(145, 90, 16, 12, '#fff9dd', -.46)
    oval(145, 90, 9, 7, '#ffb821', -.46)
  } else {
    ball(154, 93, 12, '#ff9a6a', '#d82a12', '#7e0d06')
    path('M153 83 L145 79 L152 80 L156 75 L155 81 L163 84Z', '#4a8b29')
    path('M47 91 C69 79 83 99 95 88 S120 85 139 92', null, '#bb210d', 3)
  }
  say(chicken ? 'на домашнем бульоне' : 'говядина + соус', 100, 121, 13, '#ffeeb4', { width: 110 })
  sealed()
}
