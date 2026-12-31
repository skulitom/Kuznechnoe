import { tools } from './sheet.js'

// The physical carton is much taller than its patch of the print sheet.
// Work in a square inside the label so orange slices stay round at both sizes.
export function juiceFruit(g, fruit, y) {
  const { line, disc, shape } = tools(g)
  const draw = (x, cy, size, angle, paint) => {
    g.save()
    g.translate(x, cy)
    g.rotate(angle)
    g.scale(size, size)
    paint()
    g.restore()
  }
  const path = (d, fill) => {
    g.fillStyle = fill
    g.fill(new Path2D(d))
  }
  const shade = (r, ...colors) => {
    const light = g.createRadialGradient(-.39 * r, -.53 * r, 0, 0, 0, r)
    colors.forEach((color, i) => light.addColorStop(i / (colors.length - 1), color))
    return light
  }
  const leaf = () => {
    path('M0 0Q18 -32 60 -12Q37 21 0 0Z', shade(54, '#16461a', '#73ab19', '#286921'))
    line('#d4e962aa', 1.8, [2, 0], [29, -7], [51, -10])
  }
  const stalk = () => {
    line('#683111', 5, [0, -32], [0, -50], [5, -60])
    draw(0, -45, .9, -.12, leaf)
  }
  const apple = green => {
    const colors = green ? ['#fff88f', '#bfd931', '#71ae17', '#356917'] : ['#ffb638', '#ed381b', '#ce1207', '#7b170b']
    path('M0 -37C-71 -72 -62 53 -12 45Q0 41 13 45C57 55 71 -75 0 -37Z', shade(57, ...colors))
    disc(0, -34, 11, '#60160155', 3.8)
    stalk()
    path('M-35 -6Q-35 -37 -14 -32Q-26 -30 -35 -6', '#fff9ba')
  }
  const slice = green => {
    path('M-59 -8Q0 70 59 -8Z', green ? '#68982b' : '#c22908')
    disc(0, -8, 59, '#ffe78c', 19)
    disc(0, -8, 55, '#fffdd8', 16)
    disc(0, -8, 14, '#fbdf9f', 5)
    for (const i of [-1, 1]) disc(5 * i, -8, 3, '#63280e', 5, .72 * i)
  }
  const cherry = () => {
    disc(0, 0, 27, shade(27, '#ff946f', '#f41e36', '#bf0814', '#72001e'), 25)
    disc(-11, -13, 7, '#fff7dccc', 3, -.7)
    disc(1, -20, 6, '#811025', 3)
  }
  const cherries = () => {
    draw(6, -61, .94, -.04, leaf)
    for (const [x, h] of [[-24, 13], [23, 30]]) {
      line('#4f6c1b', 3.5, [7, -65], [x * .35, -43], [x, h - 16])
      draw(x, h, 1, x / 140, cherry)
    }
  }
  const orange = () => {
    disc(0, 0, 48, shade(48, '#fff39b', '#ffb421', '#ff9012', '#d34804'))
    for (let i = 0; i < 64; i++) {
      const r = Math.sqrt(i) * 5.6
      disc(r * Math.sin(2.4 * i), r * Math.cos(2.4 * i), 1.3, i % 2 ? '#ffdf5988' : '#d269134c')
    }
  }
  const wheel = () => {
    disc(0, 0, 48, '#ef6f0b')
    disc(0, 0, 44, '#fff5c7')
    for (let i = 0; i < 10; i++) draw(0, 0, 1, i * Math.PI / 5, () => {
      path('M6 2Q2 0 6 -2L37 -11Q44 0 37 11Z', i % 2 ? '#ff9813' : '#ffb117')
      line('#ffe263', 2, [10, -1], [31, -6])
      line('#e8710a88', 1.5, [20, 3], [35, 6])
    })
  }
  const strawberry = () => {
    path('M0 -30C-57 -43 -45 9 0 50C45 10 57 -43 0 -30', shade(49, '#ff9255', '#f92c1c', '#b60021'))
    for (let j = -2; j < 4; j++) for (let i = -3; i <= 3; i++) {
      const x = i * 11 + (j % 2 ? 5 : 0)
      if (Math.abs(x) < 28 - j * 5) disc(x, j * 10 + 1, 1.8, '#ffe49b', 3, x * .015)
    }
    path('M0 -29Q-23 -47 -39 -25L-16 -25L-28 -15L-6 -22L-2 -10L9 -24L31 -14L21 -28L41 -31Q29 -43 0 -29', '#457d1d')
    line('#639724', 4, [0, -49], [3, -29])
  }
  const mango = () => {
    path('M-14 -48C24 -55 31 -18 47 1Q43 50 -4 50C-67 43 -51 -43 -14 -48', shade(60, '#fff899', '#ffb321', '#ec6022', '#b61c12'))
    path('M-32 -13Q-31 -38 -11 -39Q-25 -30 -32 -13', '#fff5a5')
  }

  g.save()
  g.translate(100, y)
  g.scale(1, .49)
  disc(2, 64, 79, '#54280b32', 13)
  draw(18, -25, 1.21, -.54, leaf)
  draw(-20, -12, 1.25, -2.58, leaf)
  if (fruit === 'pear') {
    draw(-22, 7, 1.24, .23, () => {
      path('M-17 -38Q0 -84 18 -36C20 -2 46 1 40 34C34 65 -30 67 -40 33C-47 -2 -23 -4 -17 -38', shade(59, '#fff988', '#d1df34', '#a9bc1e', '#6b871c'))
      draw(0, -22, .86, -.23, stalk)
      disc(-23, 5, 6, '#fff9afa1', 18, .58)
      for (let i = 0; i < 25; i++) disc(15 + 16 * Math.sin(i * 2.34), 10 + i * 1.4, 1, '#a4770a')
    })
    draw(42, 16, .94, .6, () => {
      const half = 'M-14 -41Q-3 -71 14 -46C13 -15 32 -9 32 19C29 63 -29 64 -32 20C-32 -6 -15 -18 -14 -41'
      path(half, '#b3bc24')
      g.scale(.88, .94)
      path(half, '#fffbcc')
      disc(0, 12, 12, '#f9de91', 15)
      for (const i of [-1, 1]) disc(5 * i, 12, 3.6, '#703a14', 7, -.24 * i)
    })
  } else if (fruit === 'tomato') {
    draw(-23, 10, 1.21, -.13, () => {
      disc(0, 0, 51, shade(51, '#ff995f', '#ff3517', '#c90d0a', '#740907'), 47)
      path('M4 -34L-38 -25L-8 -40L-25 -50L3 -43L17 -61L14 -42L40 -31L12 -33L8 -16Z', '#306914')
    })
    draw(42, 30, .97, -.36, () => {
      disc(0, 0, 47, '#c60d14')
      disc(0, 0, 43, '#ff7840')
      for (let i = 0; i < 3; i++) draw(0, 0, 1, i * 2 * Math.PI / 3, () => {
        path('M7 -4L21 -28Q46 -1 22 27Z', '#cf1914')
        for (let j = -2; j <= 2; j++) disc(27 - j * j, 7 * j, 3.1, '#ffc766', 1.9, j * .36)
      })
      disc(0, 0, 10, '#ffc16c')
    })
  } else if (fruit === 'mango') {
    draw(-26, 4, 1.33, .45, mango)
    draw(39, 26, 1.17, -.74, () => {
      disc(0, 0, 34, '#db6514', 49)
      for (let j = -2; j <= 2; j++) for (let i = -1; i <= 1; i++) {
        const x = i * (22 - 1.5 * j * j)
        shape('#ffb110', [x - 9, 19 * j - 5], [x - 1, 19 * j + 7], [x + 9, 19 * j + 7], [x + 9, 19 * j - 5])
        disc(x, 19 * j - 2, 11 - j * j * .8, '#ffdb31', 8.5)
        disc(x - 2, 19 * j - 5, 6 - j * j * .7, '#fff187', 2.6)
      }
    })
  } else if (fruit === 'strawberry') {
    draw(-29, -1, 1.32, .45, strawberry)
    draw(36, 27, 1.04, -.37, strawberry)
  } else if (fruit === 'berries') {
    for (let i = 0; i < 9; i++) draw(60 * Math.cos(2.4 * i), 43 * Math.sin(2.4 * i), .88, i * .42, () => {
      if (i % 2) cherry()
      else {
        disc(0, 0, 26, shade(26, '#adb4fc', '#5f5da2', '#201449'))
        disc(5, -11, 8, '#2d193d', 5)
      }
    })
    draw(0, 21, 1.2, .29, strawberry)
  } else if (fruit === 'cherry' || fruit === 'cherryApple') {
    if (fruit === 'cherryApple') draw(-29, -1, 1.11, -.14, () => apple(true))
    else draw(-31, -5, 1.06, .08, cherries)
    draw(31, 17, 1.08, -.16, cherries)
  } else if (fruit === 'orange') {
    draw(-29, -5, 1.21, 0, orange)
    draw(36, 21, 1.08, -.27, wheel)
  } else if (fruit === 'mix' || fruit === 'tropical') {
    if (fruit === 'mix') draw(-32, -10, .98, -.13, () => apple(false))
    else draw(-36, -2, .99, .32, mango)
    draw(29, -8, 1.04, 0, orange)
    draw(-12, 35, .82, .38, wheel)
    if (fruit === 'mix') draw(51, 27, .86, .27, strawberry)
    else draw(49, 35, .92, -.42, () => {
      disc(0, 0, 39, '#762756')
      disc(0, 0, 34, '#fff9d1')
      disc(0, 0, 28, '#ffad12')
      for (let j = 0; j < 23; j++) {
        const r = 5 * Math.sqrt(j)
        disc(r * Math.cos(j * 2.4), r * Math.sin(j * 2.4), 2.4, '#793508', 3.3, j)
      }
    })
  } else {
    draw(32, 0, .96, .29, () => apple(true))
    draw(-30, 4, 1.18, -.16, () => apple(fruit === 'green'))
    draw(17, 49, .98, -.21, () => slice(fruit === 'green'))
  }
  g.restore()
}
