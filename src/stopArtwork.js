import { away } from './sheet.js'

// The half screens and open bays follow the 2025 highway view. The small
// timetable and notices are drawn locally without real service times.
export function stopArtwork(surface) {
  return away(surface, 'stopArtwork')(1024, 1024, (c, w, h) => {
    let seed = 137
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const rect = (colour, x, y, a, b) => {
      c.fillStyle = colour
      c.fillRect(x, y, a, b)
    }
    const label = (label, x, y, size, colour = '#ebece4') => {
      c.font = 'bold ' + size + 'px Arial'
      c.textAlign = 'center'
      c.fillStyle = colour
      c.fillText(label, x, y)
    }
    const g = c.createLinearGradient(0, 178, 0, 591)
    g.addColorStop(0, '#234576')
    g.addColorStop(0.22, '#376da3')
    g.addColorStop(0.76, '#305d9c')
    g.addColorStop(1, '#3f5066')
    rect(g, 310, 170, 714, 425)
    for (let j = 0; j < 1300; j++) {
      const x = 310 + rand() * 714
      rect('rgba(49,46,34,.056)', x, 170, rand() * 3, 58 + rand() * 342)
      rect('rgba(65,49,34,.071)', x, 590 - rand() ** 3 * 131, rand() * 4, 135)
    }
    for (let i = 0; i < 22; i++) {
      const x = 316 + 32 * i
      rect('rgba(49,57,61,.29)', x, 170, 4, 425)
      rect('rgba(250,253,250,.32)', x + 4, 170, 3, 425)
    }
    for (const y of [185, 381, 570])
      for (let j = 0; j < 11; j++) {
        rect('#47524e', 324 + j * 64, y, 4, 4)
        rect('#cee0d5', 324 + j * 64, y, 3, 2)
      }
    rect('#31594e', 0, 602, 740, 422)
    label('ОБЪЯВЛЕНИЯ', 370, 670, 52)
    function sheet(x, y, width, height, title) {
      rect('#353e3c', x + 2, y + 3, width, height)
      rect(['#e5e4db', '#dfd8b9', '#dadad9', '#dbd6cc'][Math.floor(rand() * 4)], x, y, width, height)
      if (title) label(title, x + width / 2, y + height * 0.14, width * 0.102, '#3d4145')
      for (let j = 0; j < 11; j++)
        rect(
          j === 0 ? '#434850' : '#777571',
          x + 0.09 * width,
          y + height * (0.18 + 0.068 * j),
          width * (0.48 + 0.36 * rand()),
          1.9,
        )
    }
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 6; i++) {
        c.save()
        c.translate(25 + i * 116 + rand() * 10, 693 + j * 162 + rand() * 9)
        c.rotate(0.11 * (rand() - 0.5))
        sheet(0, 0, 96 + rand() * 12, 122 + rand() * 27, '')
        c.restore()
      }
    rect('#e4dfc6', 748, 602, 276, 422)
    rect('#34588b', 753, 610, 266, 52)
    label('РАСПИСАНИЕ', 886, 648, 31)
    for (let i = 0; i < 13; i++) {
      const y = 682 + i * 23
      rect('#aaa899', 760, y, 248, 2)
      for (let j = 0; j < 5; j++) rect('#716c60', 764 + j * 49, y + 7, 21 + rand() * 17, 8)
    }
    rect('#34588b', 753, 993, 266, 24)
    // Weathering, including on the enamel signs.
    for (let j = 0; j < 94000; j++) {
      rect(
        rand() < 0.47 ? 'rgba(42,38,29,.088)' : 'rgba(245,237,208,.09)',
        w * rand(),
        h * rand(),
        1 + rand() * 3,
        rand() * 3,
      )
    }
  })
}
