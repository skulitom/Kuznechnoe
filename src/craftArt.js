// No SVG ids: a preview and the worn item can share the same drawing.
const ink = '#192e37', white = '#fffbe2', gold = '#f6b24e', steel = '#b3c8cd'
const paint = (fill, d, edge = 'none') => `<path fill="${fill}" stroke="${edge}" d="${d}"/>`
const line = (stroke, d, width = 2) => `<path fill="none" stroke="${stroke}" stroke-width="${width}" d="${d}"/>`
const oval = (x, y, rx, ry, fill, edge = 'none') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${edge}"/>`

function torch(diffuser) {
  return paint('#526575', 'M37 38H63V98Q63 105 50 105T37 98Z', ink) +
    paint('#303e4c', 'M55 43H61V97L55 99Z') +
    line('#93afbb', 'M41 52V88', 3) +
    line(ink, 'M37 94Q50 99 63 94M46 70V89M51 71V90M56 70V89') +
    line(steel, 'M39 98L47 100') +
    paint(gold, 'M36 58Q50 62 64 58V65Q50 69 36 65Z', ink) +
    line(white, 'M39 61L44 62') +
    paint('#ee6b41', 'M46 42H57V53Q52 57 46 53Z', ink) +
    line('#ffcc81', 'M49 47H54M49 51H54') +
    paint('#b9703d', 'M29 22H71V32L63 44Q50 49 37 44L29 32Z', ink) +
    paint(gold, 'M31 27L54 32 53 45 38 43 31 32Z') +
    line(white, 'M36 32L41 41', 3) +
    paint(steel, 'M28 20H72V28Q70 36 50 36T28 28Z', ink) +
    paint('#66798a', 'M53 34L59 28H69L66 32Z') +
    oval(50, 20, 22, 11, '#e8eeeb', ink) +
    oval(50, 20, 17, 7.5, '#94acbc', ink) +
    paint(white, 'M34 19L50 22 42 14 51 14 53 21 64 17 56 26 42 26Z') +
    oval(50, 22, 6, 4.5, gold, '#b37234') + oval(49, 21, 3, 2.5, white) +
    (diffuser ?
      `<g opacity=".83">${paint('#89ded5', 'M31 21V8Q31 0 40 1Q46 -4 51 -1Q58 -5 62 0Q69 0 69 8V21Q66 29 50 29T31 21Z', ink)}</g>` +
      paint('#fff6ae', 'M37 22Q40 6 51 6Q62 7 64 22Q51 30 37 22Z') +
      line(white, 'M36 15V7Q36 3 39 3M46 2V8M59 3L60 7', 3) +
      line('#478890', 'M33 13Q50 21 67 13M64 16V21') +
      line(white, 'M34 16Q39 19 45 19') +
      line('#ffdf82', 'M25 18H19M29 11L26 8M75 18H81M71 11L75 8', 3)
      : line(white, 'M26 13H34M30 9V17M65 27H71M68 24V30', 2.5))
}

const wood = end => paint('#ce8446', 'M44 16H56L55 52 58 55 55 60 ' + end + 'V81L41 78 42 74 45 75Z', '#442f29') +
  line('#ffe3a2', 'M47 30L48 64', 2.5) +
  line('#894830', 'M52 36L51 56 54 59M52 72L51 80 53 86') +
  line('#ffcc7b', 'M43 76L46 78M54 55L56 54')

function picker(comb) {
  // The narrow end fits over the branch. A V in the cut rim catches a stem.
  const fruit = comb ? [38, 49, 60].map((x, i) =>
    oval(x, i === 1 ? 6 : 13, 8, 8, '#808cec', ink) +
    oval(x - 2, i === 1 ? 4 : 11, 2, 2, '#ced9ff')).join('') :
    paint('#ef5743', 'M50 11C26 -2 31 40 50 33C68 40 75 -4 50 11Z', '#6d352d') +
    line('#ffbd7d', 'M39 18Q39 13 43 13', 3) +
    line('#915734', 'M50 12L47 4', 3) +
    paint('#a5d671', 'M49 8Q47 -2 60 -2Q60 8 49 8Z', '#30553e')
  const teeth = comb && [32, 41, 50, 59, 68].map(x =>
    line(ink, `M${x} 26V10`, 6) + line(white, `M${x} 25V10`, 3)).join('')
  return wood('56 105Q50 110 45 106') + line('#ffe3a2', 'M48 85V101', 2.5) +
    oval(50, 18, 21, 8, '#316476', ink) + fruit +
    '<g opacity=".83">' + paint('#61bfae', 'M29 15L41 21 45 16 50 28 56 16 60 21 71 15V34Q71 39 57 47V54H43V47Q29 39 29 34Z', ink) + '</g>' +
    paint('#327975', 'M61 23L69 19V34L55 46Z') +
    line('#d2fff2', (comb ? '' : 'M29 15L41 21 45 16 50 28 56 16 60 21 71 15') + 'M34 24V33L41 39', 2.5) +
    line('#346a6b', 'M30 32Q50 40 70 32') +
    line('#acffde', 'M38 37L49 40') +
    paint('#e4563b', 'M41 46Q50 49 59 46V56Q50 60 41 56Z', ink) +
    line('#ffca77', 'M44 50L49 51M44 54L47 55') +
    (comb ? teeth + paint(steel, 'M31 22Q50 26 69 22V30Q50 34 31 30Z', ink) +
      line(white, 'M34 25L48 27') + oval(37, 27, 2, 2, ink) + oval(63, 27, 2, 2, ink) : '')
}

function pole(basket) {
  const strap = 'M40 9C16 21 16 63 26 54Q39 42 40 9Z'
  return line(ink, strap, 7) + line('#e98a45', strap, 4) + line('#ffce7f', 'M34 15Q24 27 23 40') +
    wood('56 88H45') + paint('#447572', 'M39 9Q36 -3 46 -4L58 -2Q65 0 61 12L59 18 61 28Q61 34 50 34T39 28L41 18Z', ink) +
    paint('#80c4ad', 'M42 6Q42 -2 54 1L51 30 43 28 45 17Z') +
    line('#275455', 'M42 12L59 7M43 19L58 15M42 26L58 22') +
    line(white, 'M43 7Q43 1 49 1') +
    paint(gold, 'M40 29Q50 32 60 29V36Q50 39 40 36Z', ink) +
    paint(steel, 'M42 86H58L55 105 50 112 45 105Z', ink) +
    paint('#697e89', 'M52 89H56L53 104 50 108Z') +
    line(white, 'M46 92L48 102') +
    line(ink, 'M44 91Q50 93 56 91') +
    (basket ? oval(50, 88, 23, 8, '#954132', ink) +
      paint('#ea6945', 'M27 88L38 74Q50 68 62 74L73 88Q50 100 27 88Z', ink) +
      paint('#ffb34e', 'M30 87L40 75 48 74 42 91Z') +
      line(white, 'M34 85L66 85M29 88Q50 98 71 88', 3) +
      oval(50, 74, 12, 4, steel, ink) +
      paint('#976138', 'M45 69H55V74Q50 77 45 74Z') : '')
}

export function craftArt(id, grade) {
  const draw = { light: torch, picker, pole }
  if (!Object.hasOwn(draw, id) || ![1, 2].includes(grade)) return ''
  return `<svg xmlns="http://www.w3.org/2000/svg" class="craftArt" width="48" height="48" viewBox="0 0 100 100" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <g transform="rotate(42 50 50)">${draw[id](grade === 2)}</g>
  </svg>`
}
