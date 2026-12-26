// The ordinary paper and the five special ones, in the order of rarePlan.
// Each has its own inks and a little picture of the burst above the name.
const papers = [
  ['САЛЮТ', '#192e50', '#b53629', '#edaf45'],
  ['ЗОЛОТАЯ ИВА', '#123c38', '#b9842b', '#f4cc62'],
  ['СВЕРЧОК', '#2a3b2a', '#72923a', '#b1d854'],
  ['ХРИЗАНТЕМА', '#63203d', '#ba355e', '#ff9c9f'],
  ['БУКЕТ', '#40315e', '#6c5093', '#ffb869'],
  ['СНЕЖИНКА', '#214b72', '#92bade', '#a4d9fb'],
]
const cream = '#f6e4bc'

// Wrap the sleeve from the seam at the back. The cap goes underneath it
// on the sheet. Both pictures also fit in a corner of the shop's atlas.
export function rocketPrint(g, rare = 0) {
  const [name, ink, cap, light] = papers[rare]
  const { sin, cos, PI } = Math
  let seed = 731 + rare
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function rect(x, y, w, h, colour) {
    g.fillStyle = colour
    g.fillRect(x, y, w, h)
  }
  function text(words, x, y, size, width, colour) {
    g.fillStyle = colour
    g.font = '900 ' + size + 'px Arial, sans-serif'
    g.fillText(words, x, y, width)
  }
  function flash(x, y, r, colour) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, d = i % 2 ? r * .26 : r
      g.lineTo(x + d * cos(a), y + d * sin(a))
    }
    g.fill()
  }
  function burst(x, y, r, colour) {
    const snow = rare === 5, willow = rare === 1, count = snow ? 6 : rare === 2 ? 11 : 25
    g.lineCap = 'round'
    for (let i = 0; i < count; i++) {
      const a = i * 2 * PI / count, length = r * (snow ? 1 : .5 + random() * .5)
      const dx = sin(a) * length, dy = -cos(a) * length
      g.strokeStyle = i % 3 ? colour : cream
      g.lineWidth = snow ? 5 : 1.4 + random() * 2
      g.beginPath()
      g.moveTo(x, y)
      if (willow) {
        const reach = (i % 2 ? -1 : 1) * length * (.35 + .65 * random())
        g.quadraticCurveTo(x + reach, y - length * 1.65, x + reach, y + length)
      } else {
        g.lineTo(x + dx, y + dy)
        if (snow) for (const k of [-1, 1]) {
          g.moveTo(x + dx * .59, y + dy * .59)
          g.lineTo(x + dx * .77 + k * dy * .2, y + dy * .77 - k * dx * .2)
        }
      }
      g.stroke()
      if (!snow && !willow) flash(x + dx * 1.18, y + dy * 1.18, 2 + 5 * random(), cream)
    }
    flash(x, y, r * .38, cream)
  }

  g.save()
  g.beginPath()
  g.rect(0, 0, 384, 504)
  g.clip()
  g.textAlign = 'center'
  rect(0, 0, 384, 416, ink)
  // Thin keylines and a fan of colour coming up from the bottom edge.
  for (const y of [11, 18, 386, 393]) rect(0, y, 384, 3, light)
  for (let i = -4; i <= 4; i++) {
    g.fillStyle = i % 2 ? light : cap
    g.beginPath()
    g.moveTo(192 + 3 * i, 382)
    g.lineTo(192 + i * 35 - 10, 204)
    g.lineTo(192 + i * 35 + 10, 204)
    g.fill()
  }
  for (let i = 0; i < 48; i++) flash(random() * 384, 42 + random() * 165, 2 + 5 * random(), i % 2 ? light : cream)
  if (rare === 4) {
    burst(149, 151, 44, '#ee7387')
    burst(228, 145, 40, '#9db7ff')
    burst(191, 97, 47, light)
  } else burst(192, 131, 78, light)
  // Two passes of ink on the diagonal title panel.
  g.save()
  g.translate(192, 254)
  g.rotate(-.14)
  rect(-176, -49, 352, 98, cap)
  rect(-176, -40, 352, 80, cream)
  text(name, 0, 21, 61, 145, ink)
  g.restore()
  text('Р А К Е Т А', 192, 45, 16, 118, cream)
  rect(132, 342, 120, 24, ink)
  text('СЕРИЯ  •  0' + (rare + 1), 192, 360, 15, 106, cream)
  // The small print runs along the back, next to the glued edge.
  g.save()
  g.translate(49, 204)
  g.rotate(-PI / 2)
  rect(-148, -27, 296, 54, cream)
  text('ОГНЕОПАСНО', 0, -2, 24, 246, ink)
  text('БЕРЕЧЬ ОТ ДЕТЕЙ  •  ХРАНИТЬ В СУХОМ МЕСТЕ', 0, 16, 12, 269, ink)
  g.restore()
  rect(0, 424, 384, 80, cap)
  rect(0, 496, 384, 8, '#cda885')
  rect(0, 493, 384, 3, '#4e271a88')
  // Scuffed ink and the slight ridges of the overlap on each piece of paper.
  for (const [y, h, seam] of [[0, 416, 7], [424, 80, 120]]) {
    rect(seam, y, 4, h, '#170f0c55')
    rect(seam + 4, y, 2, h, '#ffe0ac88')
    for (let i = 0; i < 5 * h; i++) {
      const v = random() * (h - 2)
      const edge = v < 8 || v > h - 8
      rect(random() * 380, y + v, 1 + random() * 4, 1 + random(), edge ? '#e5c69866' : i % 3 ? '#f5e0bb26' : '#110d0a30')
    }
  }
  g.restore()
}
