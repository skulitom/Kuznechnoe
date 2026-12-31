import { tools } from './sheet.js'

// In the inspection texture the right third holds the same small print
// as the side cell of the supermarket sheet.
export const frontShare = 2 / 3
export function sidePanel(g) {
  const { rect, text, line, shape } = tools(g)
  const ink = '#243139'
  g.save()
  rect(0, 0, 200, 260, '#fbf7ed')
  for (const x of [0, 184]) {
    rect(x, 0, 16, 260, '#e7e3da')
    line('#a9a598', 1, [x + 7, 0], [x + 7, 260])
    line('#ffffff', 2, [x + 10, 0], [x + 10, 260])
  }
  text('ПИЩЕВАЯ ЦЕННОСТЬ', 100, 24, 'bold 12px Arial', ink, 146)
  rect(23, 35, 154, 58, '#e5e7e1')
  for (const [i, name] of ['Белки', 'Жиры', 'Углеводы', 'Энергия'].entries()) {
    const y = 35 + i * 14
    rect(23, y, 154, 1, ink)
    text(name, 29, y + 8, '9px Arial', ink, 76, 'left')
    rect(143 + i * 3, y + 6, 26 - i * 3, 2, '#596060')
  }
  rect(23, 92, 154, 2, ink)
  text('УСЛОВИЯ ХРАНЕНИЯ', 24, 108, 'bold 10px Arial', ink, 150, 'left')
  for (let i = 0; i < 9; i++) {
    const count = i % 5 === 4 ? 3 : 6
    for (let j = 0; j < count; j++) rect(24 + j * 25, 119 + i * 5, 16 + (i + j * 3) % 7, 1.7, '#4f585a')
  }
  text('СРОК ГОДНОСТИ СМ. НА УПАКОВКЕ', 100, 175, 'bold 9px Arial', ink, 154)
  rect(18, 187, 110, 50, '#fff')
  for (let i = 0; i < 40; i++) {
    const guard = i < 2 || i > 37 || i === 19 || i === 20
    rect(23 + i * 2.5, 191, guard ? 1.2 : [1, 2, .75, 1.4, 2][i % 5], guard ? 41 : 36, ink)
  }
  text('EAC', 152, 223, 'bold 20px Arial', ink, 37)
  for (let i = 0; i < 3; i++) {
    g.save()
    g.translate(152, 199)
    g.rotate(i * Math.PI * 2 / 3)
    shape(ink, [-2, -11], [1, -11], [8, -3], [10, -5], [10, 2], [3, 2], [5, 0])
    g.restore()
  }
  for (const y of [7, 251]) {
    line('#c0b6a7', 2, [3, y], [197, y])
    line('#fff', 1, [3, y + 2], [197, y + 2])
  }
  g.restore()
}

// Printed folds catch a fine line of light beside the darker score. Keep
// both on the margin, clear of the illustration and the lettering.
export function paperEdges(g, w, h) {
  const { rect, line } = tools(g)
  const width = Math.min(w, h)
  for (const sign of [-1, 1]) {
    g.save()
    if (sign === 1) { g.translate(w, h); g.rotate(Math.PI) }
    rect(0, 0, w, width * .021, '#2916032e')
    rect(0, width * .021, w, width * .007, '#fff9dc71')
    rect(w * .016, 0, w * .005, h, '#23160d51')
    rect(w * .021, 0, w * .007, h, '#fffbdf7c')
    line('#170d062e', 1, [w * .016, 0], [w * .054, width * .039], [w * .945, width * .039], [w * .984, 0])
    g.restore()
  }
}

// Even when packs share a shape, paper, cellophane and aluminium respond
// differently to the two light strips above the aisle.
const foil = new Set(['druzhba', 'volna', 'vologda', 'krestyan', 'tvorog', 'massa'])
export function wrapping(pack, key) {
  if (foil.has(key)) return 'foil'
  if (pack === 'slab') return 'chocolate'
  if (pack === 'bar' || pack === 'strip') return 'bar'
  if (pack === 'brick' || pack === 'small') return 'wax'
  if (pack === 'gift') return 'cellophane'
  return 'paper'
}
export const paperGloss = { paper: .08, cellophane: .21, chocolate: .17, bar: .31, foil: .45, wax: .16 }

export function wrapperFolds({ c, H, rect, lin, path }, kind) {
  paperEdges(c, 200, H)
  if (kind === 'paper') return
  if (kind === 'cellophane') {
    path('M0 0H28L104 ' + H + 'H61Z', '#ffffff17')
    path('M156 0H162L200 67V91Z', '#ffffff1a')
    return
  }
  const metal = kind === 'foil' || kind === 'chocolate'
  for (let end = 0; end < 2; end++) {
    c.save()
    if (end) { c.translate(200, H); c.rotate(Math.PI) }
    if (kind === 'chocolate') {
      // Crinkled inner silver paper, just proud of the printed band.
      rect(0, 0, 8, H, lin(0, 0, 8, H, '#8c9699', '#fefffa', '#a5a598', '#fafafa', '#899394', '#f8f2df'))
      for (let i = 0; i < 18; i++) rect(1, i * H / 18, 4 + i % 4, .8, i % 3 ? '#fff8' : '#37240e70')
      rect(7.5, 0, 2, H, '#25110266')
      rect(9.5, 0, 1.1, H, '#fff6d68a')
    } else if (kind === 'bar') {
      rect(0, 0, 9, H, '#20180d42')
      for (let x = 2; x < 10; x += 2) rect(x, 0, .9, H, '#fff7d187')
      for (let y = 1; y < H; y += 4) rect(0, y, 6, 1.4, '#26211d4d')
      path('M9 3L21 0L9 8Z M9 ' + (H - 2) + 'l16 -1l-16 -6Z', '#fff9de77')
    } else {
      // Fold the two short ends into triangles under the long flap.
      const n = Math.min(23, H * .2)
      c.save()
      c.translate(0, H / 2)
      c.scale(n, H / 2)
      path('M0 -1L1 0L0 1Z', metal ? '#34303345' : '#34251430')
      path('M0 -1L1 0L.84 -.05Z M0 .99L1 0L.91 .24Z', metal ? '#ffffefd1' : '#fff9e47a')
      path('M0 -1L1 0L1 .05Z M0 1L1 0L1 .045Z', '#240c1640')
      c.restore()
      rect(0, 0, 6, H, lin(0, 0, 6, 0, '#17080366', '#fff8', '#37260d3f'))
    }
    if (metal || kind === 'bar') {
      const a = 0.095 * H
      for (let i = 0; i < 10; i++) {
        const x = 5 + (i * 53) % 189
        const depth = a * (.65 + i % 4 * .26)
        path('M' + x + ' 0l' + (i % 2 ? 6 : -5) + ' ' + depth + 'l3 -' + depth + 'Z', i % 3 ? '#fff4' : '#28211d39')
      }
    }
    c.restore()
  }
}
