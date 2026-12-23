import { away } from './sheet.js'

// Painted walls, unrolled in metres: 14 across, and a strip 3.5 high for each row.
export const across = 14, high = 3.5, rows = 4
export function yardPlaster(surface) {
  return away(surface, 'yardPlaster')(1024, 1024, (c, W, H) => {
    let seed = 90217
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const tall = H / rows, m = W / across
    const base = ['#b0966a', '#ab9166', '#8b8b84', '#ad9367']
    for (let row = 0; row < rows; row++) {
      const top = row * tall, foot = top + tall
      c.save()
      c.beginPath()
      c.rect(0, top, W, tall)
      c.clip()
      c.fillStyle = base[row]
      c.fillRect(0, top, W, tall)
      const blot = (x, y, r, squash, colour) => {
        c.fillStyle = colour
        c.beginPath()
        for (let k = 0; k < 13; k++) {
          const t = k * Math.PI * 2 / 13, q = r * (.62 + .5 * random())
          c.lineTo(x + q * Math.cos(t), y + q * squash * Math.sin(t))
        }
        c.fill()
      }
      for (let i = 0; i < 90; i++) blot(random() * W, top + random() * tall, 8 + 46 * random(), .7, ['#fff2d40e', '#4a331512', '#7a542414'][i % 3])
      // Rain has washed the paint off in streaks below the eaves and splashed the foot.
      for (let i = 0; i < 46; i++) {
        const x = random() * W, long = tall * (.15 + .6 * random())
        const fade = c.createLinearGradient(0, top, 0, top + long)
        fade.addColorStop(0, i % 3 ? '#3f362a38' : '#9a978c70')
        fade.addColorStop(1, '#3f362a00')
        c.fillStyle = fade
        c.fillRect(x, top, 2 + 9 * random(), long)
      }
      for (let i = 0; i < 130; i++) blot(random() * W, foot - random() ** 2 * .42 * m, 3 + 12 * random(), .5, i % 3 ? '#6e675a5c' : '#4f4a3f50')
      if (row !== 2) {
        // Bare cement where the paint has let go. The long patch is by the grey door.
        for (let i = 0; i < 17; i++) blot(random() * W, top + (.2 + .75 * random()) * tall, 3 + 11 * random(), 1.3, '#8f8c81d0')
        if (!row) for (const [x, y, r] of [[9.1, 1.5, 12], [9.3, 1.9, 15], [9.2, 2.4, 13], [9.5, 2.8, 12], [8.9, 2.9, 9]]) blot(x * m, top + y * m, r, 2, '#918e84e0')
      }
      c.strokeStyle = '#3d342970'
      c.lineWidth = 1
      for (let i = 0; i < 9; i++) {
        let x = random() * W, y = top + random() * tall
        c.beginPath()
        c.moveTo(x, y)
        for (let k = 0; k < 7; k++) c.lineTo(x += 9 * (random() - .5), y += 4 + 12 * random())
        c.stroke()
      }
      for (let i = 0; i < 6500; i++) {
        c.fillStyle = i % 2 ? '#3a2f1f16' : '#fff7e414'
        c.fillRect(random() * W, top + random() * tall, 1 + 2 * random(), 1 + random())
      }
      c.restore()
    }
  })
}
