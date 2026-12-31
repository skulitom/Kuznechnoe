// Small enamel dishes and grocery packets for the bag, kitchen and recipe box.
// Use the bag's SVG frame and register each drawing once, outside menu refreshes.
export function addKitchenArt(add) {
  const ink = '#27353b', cream = '#ffedc8', white = '#fffbea', mint = '#77cabb', shade = '#428795'
  const gold = '#ffbe44', red = '#da5335', brown = '#804128', green = '#458250'
  const path = (fill, d, edge = ink) => `<path fill="${fill}" stroke="${edge}" d="${d}"/>`
  const paint = (fill, d) => path(fill, d, 'none')
  const line = (stroke, d, width = 2) => `<path fill="none" stroke="${stroke}" stroke-width="${width}" d="${d}"/>`
  const oval = (fill, x, y, rx, ry, edge = 'none') =>
    `<ellipse fill="${fill}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" stroke="${edge}"/>`
  const turn = (angle, art) => `<g transform="rotate(${angle} 24 24)">${art}</g>`
  const butter = path(gold, 'M19 17 29 14 32 20 22 23Z', '#ba7223') + line(cream, 'M21 17 28 15')
  const sprig = line(green, 'M23 18 29 22M24 15 25 19 20 20M27 17 27 21 23 23', 2.4)

  add('home-pie', turn(-8,
    path('#d4803a', 'M4 18 22 9 44 17V32L26 42 4 33Z') +
    paint('#f8ce80', 'M5 22 26 31V40L5 32Z') +
    path('#52214d', 'M4 18 22 8 44 16V24L26 34 4 26Z') +
    path('#684385', 'M4 18 22 8 44 16 26 28Z') +
    oval('#322353', 14, 18, 3, 2.4) + oval('#322353', 31, 15, 3, 2.3) +
    line('#f4b362', 'M5 18 22 9 43 16M10 15L33 24M17 12L39 20M11 21L29 11M19 24L36 14', 2.8) +
    line(cream, 'M7 28 15 31M16 32 19 33', 1.6)))

  // Faceted glasses. The spoon and highlight stay visible at belt size.
  const glass = (id, liquid, top, garnish) => add('home-' + id,
    path('#a7e2da', 'M7 11Q23 5 39 11L35 39Q23 46 11 39Z') +
    paint(liquid, 'M9 16H37L34 37Q23 42 12 37Z') +
    oval(top, 23, 16, 14, 4, brown) +
    line('#fbffffa6', 'M13 21 15 34M19 23 20 36M33 23 32 32', 2.5) +
    line(ink, 'M28 16 39 4', 5) + line('#e0e9ed', 'M28 16 39 4', 2.2) + garnish)
  glass('tea', '#c4561e', '#f2892f', path('#ffe567', 'M5 18Q16 24 23 11Q11 1 5 18Z', brown) + line(white, 'M9 16 15 12 15 17'))
  glass('coffee', '#572e21', '#351d1b', line('#f5ce91', 'M13 16Q17 12 24 14', 2.5))
  glass('barley', '#aa643b', '#e0aa6e', oval(cream, 19, 16, 7, 2) + oval('#a96635', 21, 16, 4, 1))
  glass('cocoa', '#845037', '#f5d4a0', line(brown, 'M16 16h1M21 14h2M24 17h1'))
  glass('kisel', '#9b1d46', '#d7315b', oval('#f25361', 15, 13, 4, 4, '#7e1836') + oval('#ef3454', 21, 16, 4, 4, '#7e1836'))

  const dish = (id, base, topping, deep = false) => add('home-' + id,
    path(white, deep ? 'M2 21Q7 42 24 42T46 21Z' : 'M2 24Q4 39 24 39T46 24Z') +
    paint(shade, deep ? 'M7 29Q24 42 41 29L38 34Q24 46 10 34Z' : 'M8 31Q24 40 40 31Q24 42 8 31Z') +
    oval(white, 24, 22, 22, 12, ink) + oval(mint, 24, 22, 19, 10) + oval(base, 24, 21, 17, 9, '#aa7545') + topping)
  const noodles = line('#a55920', 'M10 21q5 -10 11 -3t13 0M12 25q3 -6 9 -1t15 -2', 4) +
    line('#fff292', 'M10 20q5 -10 11 -3t13 0M12 24q3 -6 9 -1t15 -2')
  dish('noodles', '#f8b84b', noodles + line(green, 'M14 18l2 2M19 23l3 -2M31 17v3M30 25l2 -2'), true)
  const dumplings = d => [[13, 20], [22, 14], [33, 20], [21, 24]].map(([x, y]) =>
    `<g transform="translate(${x} ${y})">${path(cream, d, '#a97037')}</g>`).join('')
  dish('pelmeni', '#e1a964', dumplings('M-6 0C-6 -9 7 -9 6 0Q6 6 0 4T-6 0M-2 -1Q0 2 2 -1') + sprig, true)
  dish('vareniki', '#ce8e46', dumplings('M-7 2Q-2 -11 7 -2Q7 6 -7 2Z') + line(white, 'M20 19l6 -2', 4), true)
  dish('oats', '#edc48c', line('#c88a46', 'M13 17l2 1M19 14h2M31 15v3M14 23h2M20 25l2 -1M30 24h2M34 20l1 1') + butter)
  dish('buckwheat', '#995837', line('#ebae60', 'M12 18h1M17 22l1 -1M21 14h1M19 26h1M27 24h1M34 20l-1 2', 3) + sprig)
  dish('rice', cream, line('#dcb273', 'M13 19l2 -1M17 23l1 -1M31 15h1M26 25h2M34 20l-1 2') + butter)
  dish('semolina', '#fff6dc', line('#b84d45', 'M13 21Q16 15 24 15T34 21Q32 26 24 25T20 20L25 20', 3))
  dish('pasta', gold, noodles + line(red, 'M13 20l10 -5 -2 8 8 -6 -1 8 7 -4', 3))
  dish('pancakes', '#f5c680', [23, 19, 15].map(y => oval('#efac4f', 24, y, 16, 7, '#9a5624')).join('') +
    line('#ffe2a1', 'M12 14Q17 9 28 11') + butter)
  dish('potatoes', '#c5782e', line('#ffda65', 'M11 21l8 -6M21 24l-4 -3M24 14l4 10M32 15l4 5M32 24h2', 4) + sprig)
  dish('borsch', '#aa1f39', line('#ed723d', 'M13 20l6 -5M19 24l5 1M31 23l4 -3') + oval(white, 24, 19, 7, 4) + sprig, true)
  dish('shchi', '#e1bc59', line('#ffe7a2', 'M14 22l2 -6 5 1M24 25l7 -4 3 2', 4) + sprig, true)
  dish('peppers', '#f6b262', [12, 22, 33].map((x, i) => `<g transform="translate(${x} ${i === 1 ? 16 : 11})">` +
    path(i === 1 ? green : red, 'M-6 0Q-7 18 0 15Q7 19 6 0Z', brown) + oval(cream, 0, 1, 6, 3, brown) + '</g>').join(''))
  dish('olivier', '#f6dfa1', line(green, 'M15 20h1M19 13h1M24 23h1M33 17h1M30 24h1', 4) +
    line('#ea8231', 'M12 23l2 1M21 18h1M28 14l1 1M34 22h1', 3) + sprig)
  dish('mushrooms', '#d99b52', dumplings('M-2 4V0H-6Q0 -12 6 0H2V4Z') +
    line(brown, 'M9 19h8M18 13h8M29 19h8M17 23h8', 4) + sprig)

  const packet = (id, color, mark) => add(id, turn(-8,
    path(color, 'M10 5H38L37 13L40 36V43H8V36L11 13Z') +
    line(cream, 'M12 9H36M12 39H36', 2.5) + paint('#091e3526', 'M32 10L35 37H39L36 10Z') +
    oval(cream, 24, 24, 11, 10, ink) + mark))
  const leaf = paint(green, 'M17 30Q13 19 31 17Q33 31 17 30') + line('#bddf75', 'M17 30L27 21')
  const bean = oval(brown, 24, 24, 8, 6) + line('#ffcf86', 'M21 18Q28 25 24 30')
  const seed = line('#d18429', 'M21 31L27 17M20 21l4 5 5 -3M19 26l3 3 5 -2')
  const packs = (ids, mark, colors) => ids.split(' ').forEach((id, i) => packet(id, colors[i], mark))
  packs('slon tea36 krasnodar nuri beseda ivan maisky romashka', leaf,
    [gold, '#439cbc', green, '#562e76', red, '#7d9b46', '#dc8037', '#fff6d9'])
  packs('indian pele nescafe jockey tsikory yachmen yarlyk', bean,
    ['#398695', '#39613e', red, '#531e2e', '#81c2de', gold, '#7cc89f'])
  packs('gerkules grechka ris manka makfa perya shebek muka', seed,
    [red, '#9b6033', mint, '#e6b26f', green, '#527bb5', '#b2312e', '#83adc6'])
  const curls = line('#bb6733', 'M17 22q4 -5 7 0t7 0M17 27q4 -5 7 0t7 0')
  packs('rollton bigbon', curls, ['#f7bd26', '#c9311c'])
  for (const [id, colour] of [['doshirak', red], ['kurochka', gold]]) {
    add(id, turn(-8,
      path(cream, 'M8 12H40Q45 12 45 17V34Q45 39 39 39H9Q3 39 3 34V17Q3 12 8 12Z') +
      path(white, 'M8 9H40Q45 9 45 14V31Q45 36 39 36H9Q3 36 3 31V14Q3 9 8 9Z') +
      paint(colour, 'M6 14Q6 12 9 12H39Q42 12 42 14V30Q42 33 39 33H9Q6 33 6 30Z') +
      paint('#a32120', 'M6 14Q6 12 9 12H39Q42 12 42 14V17L6 21Z') +
      line(white, 'M10 17L30 15', 2.6) +
      path(white, 'M15 24H39Q37 31 27 31Q17 31 15 24Z', brown) +
      line('#ffe992', 'M18 23q3 -5 6 0t6 0t6 0', 2.4)))
  }
  packs('russkie sibirskie vareniki', path('#e7bd75', 'M16 27Q21 11 32 22Q29 30 16 27Z', brown), [red, '#548bbc', green])
  packet('kisel', '#a33459', oval(red, 21, 21, 5, 5, brown) + oval(red, 27, 27, 5, 5, brown))
  add('potato', turn(26, oval('#ce9248', 24, 24, 15, 20, ink) + line('#87552e', 'M22 9h1M32 18h1M19 26h1M27 37h1', 3) +
    line('#ffd68a', 'M18 11Q13 13 13 20', 3)))
  add('pepper', path('#ea5430', 'M13 11Q20 9 24 14Q36 5 40 16Q43 23 36 39Q31 45 25 40Q14 45 10 34Q3 15 13 11Z') +
    path(green, 'M19 15L23 12L27 3L32 5L28 13L32 16Z') + line('#ffbc78', 'M15 18Q12 21 16 32', 4))
  add('beet', path(green, 'M23 18Q6 7 14 4L24 10Q26 0 35 5L26 19Z') +
    path('#ad365d', 'M32 45Q30 38 20 36C-5 30 11 7 26 13Q44 17 35 33Z') + line('#f08089', 'M14 25Q11 20 20 17', 3))
  add('cabbage', oval('#a8c852', 24, 24, 19, 18, ink) + path('#69a95e', 'M36 40Q5 49 5 15Q24 11 36 40Z', green) +
    path('#90bf56', 'M16 40Q41 48 44 12Q25 18 16 40Z', green) + line('#def599', 'M15 23L22 32M35 23L25 36', 3))
  add('goroshek', path(green, 'M8 10H40V37Q24 47 8 37Z') + oval(white, 24, 10, 16, 5, ink) +
    oval('#dfe67b', 24, 27, 13, 9) + line('#74983a', 'M17 26h1M25 24h1M29 30h1M21 31h1', 5))
}
