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
