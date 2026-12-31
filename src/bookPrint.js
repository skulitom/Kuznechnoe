// The exercise book in the shop is the one the player folds planes from.
// The full-size cover is drawn on a 512 × 768 sheet.
export function bookCover(c) {
  c.fillStyle = '#86b995'
  c.fillRect(0, 0, 512, 768)
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = i % 3 ? '#32533920' : '#faf6c92b'
    c.fillRect(512 * (i * .618034 % 1), 768 * (i * .732051 % 1), 1 + i % 4, 1)
  }
  // The rubbed fold and the two blind lines pressed into the card.
  for (const [x, n, fill] of [[0, 19, '#558762'], [18, 3, '#407354'], [22, 2, '#b0d1a6'], [29, 2, '#649767']]) {
    c.fillStyle = fill
    c.fillRect(x, 0, n, 768)
  }
  const ink = '#204d40'
  c.strokeStyle = ink
  c.lineWidth = 2
  c.strokeRect(63, 148, 403, 431)
  c.strokeRect(71, 157, 387, 413)
  c.fillStyle = ink
  c.font = 'bold 63px serif'
  c.textAlign = 'center'
  c.fillText('ТЕТРАДЬ', 264, 251, 338)
  c.font = 'italic 29px serif'
  c.textAlign = 'left'
  for (const [i, text] of ['для', 'ученика', 'класса', 'школы', ''].entries()) {
    c.fillText(text, 99, 323 + i * 52)
    c.fillRect(97, 330 + i * 52, 335, 2)
  }
  c.textAlign = 'center'
  c.font = 'bold 27px serif'
  c.fillText('12 листов', 264, 679)
  // A little pen drawing in the corner, with a looping line of flight.
  c.save()
  c.translate(405, 644)
  c.rotate(-.31)
  c.strokeStyle = '#2a5686'
  c.lineWidth = 3
  c.beginPath()
  for (const [x, y] of [[-39, -14], [49, -30], [-18, 29], [-20, 9], [49, -30], [-12, 16], [-8, 36], [-3, 19]]) c.lineTo(x, y)
  c.moveTo(-39, -14)
  c.lineTo(-3, 0)
  c.stroke()
  c.setLineDash([8, 5])
  c.beginPath()
  c.moveTo(-29, 15)
  c.bezierCurveTo(-132, 71, -24, 88, -51, 50)
  c.bezierCurveTo(-62, 30, -88, 51, -133, 48)
  c.stroke()
  c.restore()
}

// The flat shelf copy uses the outer strips of the print for the spine
// and the cut edges of the paper. The carried book has separate leaves.
export function shelfBook(c, h) {
  c.save()
  c.scale(200 / 512, h / 768)
  bookCover(c)
  c.fillStyle = '#ede4d1'
  c.fillRect(499, 0, 13, 768)
  for (const y of [0, 749]) c.fillRect(18, y, 486, 19)
  for (const y of [168, 600]) {
    c.fillStyle = '#365238'
    c.fillRect(6, y - 31, 11, 62)
    c.fillStyle = '#c4c8c1'
    c.fillRect(6, y - 28, 8, 56)
    c.fillStyle = '#ecece6'
    c.fillRect(7, y - 26, 3, 51)
  }
  c.restore()
}
