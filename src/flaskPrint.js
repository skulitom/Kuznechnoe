// The green flask from the beach has siblings in the household goods
// and lake displays. Draw a full turn, with the transfer on both sides.
const colours = ['#af3328', '#285991', '#346455', '#d68e23', '#723950']
export const steelLight = a => .8 + .17 * Math.sin(4 * a) + .19 * Math.cos(7 * a) + .06 * Math.sin(13 * a)

export function flaskEnamel(g, coat = colours[2], chips = 1600) {
  const ivory = '#f2e5bc'
  g.fillStyle = coat
  g.fillRect(0, 0, 512, 320)
  g.fillStyle = ivory
  for (const y of [9, 14, 302, 307]) g.fillRect(0, y, 512, y === 14 || y === 302 ? 1 : 3)
  for (const x of [128, 384]) {
    g.save()
    g.translate(x, 114)
    g.scale(1.17, 1.17)
    g.fillStyle = '#ef9952'
    g.beginPath()
    g.arc(11, 43, 17, Math.PI, 2 * Math.PI)
    g.fill()
    g.fillStyle = ivory
    for (const [at, h] of [[-35, 19], [-24, 29], [-11, 15], [32, 18], [40, 10]]) {
      for (let k = 0; k < 3; k++) {
        const w = h * (.16 + k * .05), y = 48 - h * (.54 - k * .27)
        g.beginPath()
        g.moveTo(at - w, y)
        g.lineTo(at, y - h * .46)
        g.lineTo(at + w, y)
        g.fill()
      }
    }
    for (const [u, y, w] of [[-50, 48, 100], [-29, 53, 55], [-4, 58, 22]]) g.fillRect(u, y, w, 2)
    g.font = 'bold 26px sans-serif'
    g.textAlign = 'center'
    g.fillText('СЕВЕР', 0, 84)
    g.restore()
    g.textAlign = 'center'
    g.font = 'bold 13px sans-serif'
    g.fillText('0,75 л', x, 290)
  }
  // Little chips where the enamel meets the two rolled steel collars.
  let seed = 726
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < chips; i++) {
    const y = i < chips * .2625 ? 24 * random() ** 3 : 320 * random()
    g.fillStyle = i % 3 ? '#15292645' : '#ece3cd80'
    g.fillRect(random() * 512, i % 2 ? 320 - y : y, 1 + 3 * random() ** 3, .3 + random())
  }
}

export function flaskTransfer({ g }, i, w, h) {
  g.save()
  g.scale(w / 512, h / 320)
  flaskEnamel(g, colours[i], 260)
  g.restore()
}
