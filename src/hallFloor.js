import { away } from './sheet.js'
import { booths, chairRows, entry } from './ticketPlan.js'

export function hallFloor(surface) {
  return away(surface, 'hallFloor')(1536, 1152, (g, W, H) => {
    let seed = 17
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    // Planks under brown-red paint, worn along the way from the door to the windows, as in July 2013.
    const planks = 66, tall = H / planks
    for (let j = 0; j < planks; j++) {
      let x = -random() * 520
      while (x < W) {
        const long = 380 + random() * 420, light = 24 + 6 * random()
        g.fillStyle = `hsl(${10 + 6 * random()} ${38 + 8 * random()}% ${light}%)`
        g.fillRect(x, j * tall, long, tall)
        g.fillStyle = '#1d0f0a'
        g.fillRect(x, j * tall, 2, tall)
        x += long
      }
      g.fillStyle = '#1d0f0acc'
      g.fillRect(0, j * tall, W, 2)
      g.fillStyle = '#c98a6a26'
      g.fillRect(0, j * tall + 2, W, 2)
    }
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = i % 3 ? '#2a130c30' : '#c58f7232'
      g.fillRect(random() * W, random() * H, 4 + random() * 34, 1 + random())
    }
    g.save()
    g.filter = 'blur(26px)'
    g.strokeStyle = '#a98d7a55'
    g.lineWidth = 120
    g.lineJoin = 'round'
    g.beginPath()
    for (const [x, w] of [[entry.x, 3.6], [entry.x + .3, 1], [-1.2, -.1], [1.4, -.55], [4, -.5]]) g.lineTo(W * (.5 + x / 10.8), H * (.5 + w / 7.9))
    g.stroke()
    g.restore()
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
