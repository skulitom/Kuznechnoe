// One label goes halfway around a jar. Both sides of the stall and the
// jar in the player's hand use this same drawing.
export const preserveSize = [.092, .134, .092]
export const preserves = {
  honey: { filling: 0xe39a26, lid: 0xf4efe2, ink: '#794112', edge: '#d19229', title: 'МЁД', line: 'ЦВЕТОЧНЫЙ' },
  jam: { filling: 0x8e1f2b, lid: 0xc8a24a, ink: '#802536', edge: '#bb5148', title: 'ВАРЕНЬЕ', line: 'БРУСНИЧНОЕ' },
}

export function preserveLabel({ g, rect, disc, line, text }, id, w, h) {
  const { ink, edge, title, line: subtitle } = preserves[id]
  g.scale(w / 300, h / 96)
  rect(0, 0, 300, 96, id === 'honey' ? '#fff1c2' : '#fff5de')
  for (const y of [4, 89]) {
    rect(0, y, 300, 3, edge)
    for (let i = 0; i < 30; i++) disc(5 + i * 10, y === 4 ? 11 : 85, 1.6, ink)
  }
  for (const x of [42, 258]) {
    if (id === 'honey') {
      for (const y of [29, 65]) for (let i = 0; i < 3; i++)
        disc(x - 18 + 18 * i, y, 7, '#f2cd7a')
      disc(x, 50, 20, ink, 13, -.18)
      disc(x - 10, 52, 5, '#f9bf36', 10, -.18)
      disc(x + 2, 50, 4, '#f9bf36', 11, -.18)
      disc(x + 13, 44, 2, '#fff')
      for (const s of [-1, 1]) {
        disc(x - 4 + 6 * s, 33, 7, edge, 11, s * .55)
        disc(x - 4 + 6 * s, 33, 5, '#fff', 9, s * .55)
      }
    } else {
      line('#41532e', 3, [x - 14, 27], [x + 1, 46], [x + 12, 58])
      disc(x - 11, 32, 15, '#677944', 7, .48)
      disc(x + 9, 30, 15, '#486337', 8, -.66)
      for (const [u, y] of [[-13, 51], [10, 49], [1, 63]]) {
        disc(x + u, y, 11, ink)
        disc(x + u - 1, y - 1, 9, '#c7383b')
        disc(x + u - 4, y - 5, 3, '#ffb483', 2)
        disc(x + u + 3, y + 3, 2, ink)
      }
    }
  }
  text(title, 150, 40, 'bold 39px Georgia', ink, 153)
  text(subtitle, 150, 70, 'bold 16px Arial', ink, 138)
}
