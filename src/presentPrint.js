// The same little pictures go on the shelf and on the lid you take home.
// Draw in the units of the shop sheet, also when enlarged for inspection.
const paint = color => '#' + color.toString(16).padStart(6, '0')
const blue = '#2f75b8', yellow = '#efb52b', red = '#d8443c', green = '#409a63'
const dark = '#292f3c', ivory = '#fcf5dc'
const rainbow = [red, '#e87725', yellow, green, '#54babb', blue, '#8855ab', '#9c442e']

export function letterPrint(t, { letter, color }) {
  const ink = paint(color)
  t.rect(0, 0, 48, 48, ink)
  t.rect(4, 4, 40, 40, ivory)
  t.rect(6, 6, 36, 36, ink)
  t.rect(7, 7, 34, 34, ivory)
  t.text(letter, 24, 26, 'bold 32px Arial', color === 0xe9ab2e ? '#b5700c' : ink, 33)
}

export function coverPrint(t, { title, color, accent }) {
  const ink = paint(accent), base = paint(color)
  t.rect(0, 0, 180, 120, base)
  t.rect(5, 5, 170, 110, ink)
  t.rect(6.5, 6.5, 167, 107, base)
  t.text(title.toUpperCase(), 90, 26, 'bold 24px Arial', ink, 153)
  t.rect(11, 44, 158, 65, ivory)
  if (title === 'лото') {
    t.rect(22, 52, 136, 48, red)
    for (let n = 0; n < 10; n++) {
      const x = 24 + n % 5 * 27, y = 54 + 23 * Math.floor(n / 5)
      t.rect(x, y, 24, 20, ivory)
      if (n % 3 !== 1) t.text([8, 16, 31, 57, 79][n % 5] + (n < 5 ? 0 : 1), x + 12, y + 11, 'bold 16px Georgia', dark)
      else t.disc(x + 12, y + 10, 9, red)
    }
  } else if (title === 'домино') {
    for (let row = 0; row < 3; row++) {
      const x = 36 + row * 41
      t.rect(x, 51, 26, 51, dark)
      t.rect(x + 2, 76, 22, 1, ivory)
      for (const half of [0, 1]) {
        const y = 63 + half * 26, n = row + half * 3 + 1
        if (n % 2) t.disc(x + 13, y, 2.5, ivory)
        for (const s of [-1, 1]) {
          if (n >= 2) t.disc(x + 13 + 7 * s, y + 7 * s, 2.5, ivory)
          if (n >= 4) t.disc(x + 13 + 7 * s, y - 7 * s, 2.5, ivory)
          if (n === 6) t.disc(x + 13 + 7 * s, y, 2.5, ivory)
        }
      }
    }
  } else if (title === 'конструктор' || title === 'сказки') {
    const tale = title === 'сказки'
    t.disc(32, 62, 9, yellow)
    for (const [x, y] of [[54, 76], [90, 65], [126, 76]]) {
      t.rect(x - 15, y, 30, 103 - y, tale ? '#efa742' : blue)
      t.shape(red, [x - 17, y], [x, y - 18], [x + 17, y])
      t.rect(x - 6, y + 8, 12, 95 - y, ivory)
      if (tale) {
        t.shape(green, [x + 19, 104], [x + 30, 72], [x + 41, 104])
        t.rect(x - 7, y + 21, 14, 103 - (y + 21), '#8b4834')
      }
    }
  } else if (title === 'мозаика' || title === 'краски') {
    for (let i = 0; i < 16; i++) {
      const x = 27 + i % 8 * 18, y = i < 8 ? 64 : 89
      const c = rainbow[(i < 8 ? i : 15 - i)]
      t.disc(x, y, 8, c)
      t.disc(x - 2, y - 3, 2, '#ffffff85')
    }
    if (title === 'краски') {
      t.line(dark, 4, [50, 102], [132, 56])
      t.disc(138, 53, 9, blue, 4, -.5)
    }
  } else if (title === 'пластилин' || title === 'карандаши') {
    rainbow.forEach((c, i) => {
      const x = 27 + 18 * i, y = 66 + (i * 5) % 9
      if (title === 'карандаши') {
        t.shape('#e2b379', [x - 6, y], [x, y - 16], [x + 6, y])
        t.shape(c, [x - 3, y - 8], [x, y - 16], [x + 3, y - 8])
      }
      t.rect(x - 6, y, 12, 103 - y, c)
      t.rect(x - 4, y, 3, 103 - y, '#ffffff68')
    })
  } else if (title === 'азбука') {
    ;[...'АБВ'].forEach((letter, i) => t.text(letter, 46 + 44 * i, 80, 'bold 51px Georgia', [red, blue, green][i]))
  } else if (title === 'пазлы') {
    for (let k = 0; k < 4; k++) {
      const x = 28 + k * 31, c = [red, yellow, green, blue][k]
      t.rect(x, 62, 30, 32, c)
      t.disc(x + 15, 62, 7, c)
      t.disc(x + 15, 94, 7, ivory)
      t.disc(x, 78, 7, k ? [red, yellow, green][k - 1] : ivory)
    }
    t.disc(152, 78, 7, blue)
  } else {
    for (let i = 0; i < 3; i++) {
      const x = 44 + i * 46
      t.line(green, 3, [x, 76], [x, 101])
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3, xx = x + Math.sin(a) * 11, y = 70 + Math.cos(a) * 11
        t.disc(xx, y, 7, dark)
        t.disc(xx, y, 5.7, [red, blue, ivory][i])
      }
      t.disc(x, 70, 7, yellow)
    }
  }
}
