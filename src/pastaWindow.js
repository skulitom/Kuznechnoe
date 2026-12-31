// A shallow pile of dry pasta behind a clear window. Stagger the rows so
// the amber shadows stay in the gaps instead of leaving a visible grid.
export function pastaWindow(k, kind) {
  const { H, at, rect, oval, path, lin, rand } = k
  const shadow = '#84430f', dark = '#ae5d0f', pale = '#ffe598'
  const colours = [
    lin(0, -9, 0, 8, '#d78a21', '#ffd96a', '#ecac35', '#c97614'),
    lin(0, -8, 0, 8, '#edaf35', pale, '#ffcc5d', '#d58822'),
  ]
  function horn(gold) {
    const arc = 'M-11 5 C-11 -10 11 -10 11 5'
    path(arc, null, shadow, 13.5)
    path(arc, null, gold, 11.5)
    path('M-13 2 C-11 -12 11 -12 13 2', null, '#fff2aa', 1.5)
    path('M-6 3 Q0 -6 6 3', null, dark, 1.7)
    for (const x of [-11, 11]) oval(x, 5, 5.3, 3, shadow, 0, pale, 1.4)
  }
  function pen(gold) {
    path('M-17 -6 H12 L18 6 H-11Z', gold, shadow, 1.8)
    path('M-14 -4 H10 M-11 -1 H11 M-10 2 H12', null, '#fff0ad', 1.2)
    path('M-11 4 H13', null, dark, 1.4)
    oval(14.6, 0, 2.9, 6.5, shadow, -.45, '#ffda7d', 1.4)
  }
  function spiral(gold) {
    path('M-14 -4 L13 4', null, shadow, 7)
    path('M-14 -4 L13 4', null, gold, 4)
    for (let j = -12; j <= 12; j += 8) at(j, 0, -.21, () => {
      path('M-6 -6 Q1 -11 4 -5 L7 6 Q2 11 -2 5Z', gold, shadow, 1.6)
      path('M-4 -5 Q1 -8 2 -4 L5 5', null, pale, 1.6)
    })
  }
  const piece = { horn, pen, spiral }[kind]
  rect(0, 0, 200, H, '#9c551b')
  for (let i = 0; i < 13; i++) {
    for (let j = 0; j < 8; j++) {
      const x = j * 29 + 12 * (i % 2) - 10 + rand() * 9
      const y = 88 + i * 18 + rand() * 11
      at(x, y, rand() * 6, () => piece(colours[rand() < .63 ? 1 : 0]), .91 + rand() * .26)
    }
  }
  rect(0, 74, 200, H - 74, lin(0, 0, 200, 0, '#5c240970', '#fff1', '#fff0', '#72331320', '#fff3', '#fff0', '#73310a55'))
  path('M19 100 L37 91 L21 202Z M159 288 L185 180 L177 285Z', '#fff3')
}
