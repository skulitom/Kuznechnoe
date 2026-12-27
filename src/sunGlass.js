// The market stalls and the back of Solnishko share the tree reflections
// in the upper part of shopGlass. Leave a gutter for mip filtering.
export function reflections(left = 0, bottom = 0, right = 1, top = 1) {
  const v = t => (260 + t * 504) / 768
  return [left, v(bottom), right, v(bottom), right, v(top), left, v(top)]
}

// Six narrow sashes followed by the wide bay behind the raised shutter.
export function sunPane(i) {
  const l = (i * 128 + 3) / 1024, r = ((i === 6 ? 8 : i + 1) * 128 - 3) / 1024
  const b = 3 / 768, t = 253 / 768
  return [l, b, r, b, r, t, l, t]
}

// Suggest the stock, curtain folds and geraniums of sunInterior without
// having to furnish either floor when looking across from the flats.
export function paintSunPanes(g, trees) {
  for (let i = 0; i <= 6; i++) {
    g.save()
    g.translate(128 * i, 512)
    const w = i === 6 ? 256 : 128
    g.beginPath()
    g.rect(0, 0, w, 256)
    g.clip()
    function fill(c, ...rect) {
      g.fillStyle = c
      g.fillRect(...rect)
    }
    const sky = g.createLinearGradient(0, 0, 0, 256)
    sky.addColorStop(0, '#697d92')
    sky.addColorStop(.32, '#94aab8')
    sky.addColorStop(.54, '#4b5c62')
    sky.addColorStop(1, '#252b2c')
    fill(sky, 0, 0, w, 256)
    // Reflected sky above the dark rear wall and a pair of strip lights.
    fill('#26202362', 0, 63 + i * 5, w, 224)
    for (const x of [22, 108]) fill('#fff5d39c', x, 72 + i * 5, w * .31, 3)
    if (i >= 4) {
      const labels = ['#ebc590', '#a9553b', '#bca978', '#749494', '#be783b']
      for (let row = 0; row < 3; row++) {
        const y = 159 + row * 36
        fill('#292220', 0, y - 34, w, 34)
        for (let j = 0; j < w / 16; j++) {
          const x = j * 16 + 7, k = (row + i + Math.floor(j / 3)) % 5
          const h = 15 + k * 3
          fill('#9f7448', x, y - h, 12, h)
          fill('#eed8ad', x + 2, y - h - 3, 8, 3)
          fill(labels[k], x, y - h + 3, 12, h - 7)
          fill('#fff5d450', x + 2, y - h + 1, 2, h - 3)
        }
        fill('#d9c3a8', 0, y, w, 4)
      }
    }
    if (i < 4 || i === 6) {
      // Warm folded drapes pulled back unevenly from the centre.
      for (const side of [-1, 1]) {
        const folds = 3 + ((i + side + 1) % 3)
        for (let j = 0; j < folds; j++) {
          const x = side < 0 ? j * 7 : w - (j + 1) * 7
          fill(j % 2 ? '#9a8972' : '#d1c4a7', x, 22, 7, 234)
          fill('#56483952', x + 5, 22, 2, 234)
        }
      }
    }
    const slats = [5, 9, 4, 16, 3, 10, 0][i]
    for (let j = 0; j < slats; j++) {
      fill('#c1bcad', 0, j * 9, w, 8)
      fill('#ede6d6', 0, j * 9, w, 2)
    }
    if (i === 0 || i === 2) {
      const x = i === 0 ? 40 : 88
      fill('#c5623a', x - 9, 226, 18, 23)
      fill('#e49756', x - 12, 225, 24, 5)
      for (const s of [-1, 1]) {
        const y = 198 + s * 6
        fill('#527441', x + s * 4, y, 2, 225 - y)
        for (const [dx, top, rx, ry, c] of [[11, 217, 13, 6, '#65834d'], [7, y, 9, 7, '#e95349'], [10, y - 3, 5, 3, '#ff9985']]) {
          g.fillStyle = c
          g.beginPath()
          g.ellipse(x + s * dx, top, rx, ry, -s * .32, 0, Math.PI * 2)
          g.fill()
        }
      }
    }
    // The same trees run across the panes at different heights.
    g.globalAlpha = .38
    g.drawImage(trees, i % 4 * 768, 0, 768, 768, -73, 41 + (i * 37) % 68, 277, 258)
    g.globalAlpha = 1
    const sheen = g.createLinearGradient(0, 0, w, 43)
    for (const [t, a] of [[0, .05], [.19, .21], [.22, .04], [.53, .18], [.75, .04], [1, .13]])
      sheen.addColorStop(t, `rgba(166,198,220,${a})`)
    fill(sheen, 0, 0, w, 256)
    fill('#211c1b47', 0, 0, w, 16)
    g.restore()
  }
}
