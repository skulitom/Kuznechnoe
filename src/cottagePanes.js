// The old sash with a ventilator, a plain pair and a white cross. The
// carpenter's work repeats across the house, what is behind it needn't.
export const dressings = 4
export function sashes(c) {
  const rect = (colour, ...box) => { c.fillStyle = colour; c.fillRect(...box) }
  const oval = (colour, x, y, w, h, turn = 0) => {
    c.fillStyle = colour
    c.beginPath()
    c.ellipse(x, y, w, h, turn, 0, 2 * Math.PI)
    c.fill()
  }
  function geranium(x, size) {
    c.save()
    c.translate(x, 242)
    c.scale(size, size)
    // The two flower heads stand well above the round leaves.
    for (const [u, y] of [[-11, -95], [17, -77]]) {
      c.beginPath()
      c.moveTo(0, -20)
      c.quadraticCurveTo(u - 7, -56, u, y)
      c.strokeStyle = '#546547'
      c.lineWidth = 2.6
      c.stroke()
      for (let i = 0; i < 14; i++)
        oval(['#923a3d', '#bb5044', '#d46a56'][i % 3], u + Math.sin(i * 7) * 9, y + Math.cos(i * 5) * 6, 5, 4)
    }
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4
      oval(['#334637', '#466043', '#647b4f'][i % 3], Math.sin(a) * (13 + i), -37 + Math.cos(a * 4) * 16, 12, 8, Math.cos(a))
    }
    c.fillStyle = '#905743'
    c.beginPath()
    for (const [u, y] of [[-22, -28], [22, -28], [16, 1], [-16, 1]]) c.lineTo(u, y)
    c.fill()
    rect('#643f35', -20, -25, 40, 5)
    rect('#b57452', -24, -30, 48, 7)
    rect('#d39a73', -21, -29, 33, 1.5)
    c.restore()
  }
  function curtain(width, cloth) {
    // Pleats caught up with a ribbon, with a loose hem below the tie.
    for (let u = 0; u < width; u += 9) {
      c.beginPath()
      c.moveTo(15 + u, 4)
      c.quadraticCurveTo(17 + u, 114, 15 + u * .44, 161)
      c.lineTo(14 + u * .76, 246)
      c.lineTo(22 + u * .76, 246)
      c.lineTo(20 + u * .44, 161)
      c.quadraticCurveTo(29 + u, 110, 25 + u, 4)
      c.fillStyle = cloth
      c.fill()
      c.strokeStyle = '#3d33323a'
      c.lineWidth = 1.2
      c.stroke()
    }
    rect('#876246', 14, 158, 4 + width * .44, 6)
    rect('#d6ba84', 14, 159, 4 + width * .44, 1.5)
  }
  function bar(x, y, w, h) {
    rect('#19202a75', x - 2, y - 2, w + 5, h + 7)
    rect('#b3afa3', x, y, w, h)
    rect('#e6e4dc', x + 1, y + 1, w - 3, h - 4)
    rect('#fcf9ea', x + 1, y + 1, w - 3, 1)
  }
  for (let row = 0; row < dressings; row++) for (let i = 0; i < 3; i++) {
    c.save()
    c.translate(i * 256, row * 256)
    c.beginPath()
    c.rect(0, 0, 256, 256)
    c.clip()
    const sky = c.createLinearGradient(0, 0, 64, 256)
    for (const [k, tone] of [[0, '#61747f'], [.48, '#2b383f'], [1, '#212b2e']]) sky.addColorStop(k, tone)
    rect(sky, 0, 0, 256, 256)
    if (row === 2) {
      // A short net at kitchen height, with a scalloped edge.
      for (let x = 10; x < 246; x += 8) {
        oval('#b5ae9b', x + 4, 145, 4.5, 6)
        rect(x % 16 < 8 ? '#d2cbb8ad' : '#b5ad9b9e', x, 145, 8, 102)
        oval('#645952aa', x + 4, 147, 1.5, 2)
      }
      for (const y of [154, 159, 162]) rect('#736351a8', 12, y, 232, 2)
    } else {
      const cloth = ['#e1d9c8a6', '#afc3baac', null, '#c9aa91ad'][row]
      curtain(row === 3 ? 84 : 54, cloth)
      c.save()
      c.translate(256, 0)
      c.scale(-1, 1)
      curtain(row === 3 ? 79 : 46, cloth)
      c.restore()
    }
    if (row === 1) geranium(83, 1)
    if (row === 2) geranium(170, .69)
    if (row === 3) {
      // A few paperbacks left on the sill.
      for (const [x, y, w, colour] of [[51, 233, 58, '#814036'], [55, 223, 57, '#445657'], [49, 216, 60, '#a47747']]) {
        rect(colour, x, y, w, 9)
        rect('#b9aa91', x + 4, y + 2, w - 4, 5)
      }
    }
    if (!i) { bar(120, 76, 16, 174); bar(9, 74, 238, 13) }
    else bar(120, 10, 16, 240)
    if (i === 2) for (const y of [84, 166]) bar(9, y, 238, 10)
    for (const x of [0, 239]) bar(x, 0, 17, 256)
    for (const y of [0, 242]) bar(0, y, 256, 14)
    c.restore()
  }
}
