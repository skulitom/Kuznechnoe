import { away } from './sheet.js'
import { booths, chairRows } from './ticketPlan.js'

export function hallFloor(surface) {
  return away(surface, 'hallFloor')(1536, 1152, (g, W, H) => {
    let seed = 17
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    g.fillStyle = '#91877a'
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 18; j++) {
        const border = i === 1 || i === 22 || j === 1 || j === 16
        g.fillStyle = border ? '#885d4b' : (i + j) % 2 ? '#d6c7ae' : '#c4b7a1'
        g.fillRect(i * 64 + 1, j * 64 + 1, 62.5, 62.5)
        if (!border && i > 1 && j > 1 && i < 22 && j < 16 && i % 2 === 0 && j % 2 === 0) {
          g.save()
          g.translate(i * 64, j * 64)
          g.rotate(Math.PI / 4)
          g.fillStyle = '#694535'
          g.fillRect(-8, -8, 16, 16)
          g.restore()
        }
      }
    for (let i = 0; i < 120000; i++) {
      g.fillStyle = i % 2 ? '#583b3035' : '#fff5dc61'
      g.fillRect(random() * W, random() * H, random() * 3 + 1, random() * 3 + 1)
    }
    g.save()
    g.filter = 'blur(30px)'
    g.fillStyle = '#26160eaa'
    g.fillRect(W * (0.5 + booths.left / 10.8), 0, W / 2, H * (0.5 + booths.front / 7.9))
    g.restore()
    for (const [x, w, angle, count] of chairRows) {
      g.save()
      g.translate(W * (0.5 + x / 10.8), H * (0.5 + w / 7.9))
      g.rotate(angle)
      g.filter = 'blur(21px)'
      g.fillStyle = '#26160ea6'
      g.fillRect(-count * 50, -47, count * 100, 94)
      g.restore()
    }
    for (const v of [
      [0, 0, 145, 0],
      [W, 0, W - 145, 0],
      [0, 0, 0, 145],
      [0, H, 0, H - 145],
    ]) {
      const darken = g.createLinearGradient(...v)
      darken.addColorStop(0, '#2a160e52')
      darken.addColorStop(1, '#2a160e00')
      g.fillStyle = darken
      g.fillRect(0, 0, W, H)
    }
  })
}
