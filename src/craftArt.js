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

function pouch(tin) {
  // A folded packet wraps around the cut edge and makes the carrying loop.
  const strap = 'M20 44L21 25C21 3 70 0 71 22L72 42'
  const rivet = (x, y) => oval(x, y, 3.3, 3.3, steel, ink) + oval(x - 1, y - 1, 1.3, 1.3, white)
  return line(ink, strap, 12) + line('#bf5b37', strap, 7) +
    line('#ffb55d', 'M18 30V23Q20 8 44 8', 3) +
    paint('#377773', 'M12 33L32 24 81 31 61 43Z', ink) +
    paint('#224852', 'M28 36L34 28 72 33 60 40Z') +
    paint('#96c8b0', 'M60 41L81 31 79 77 59 89Z', ink) +
    paint('#447775', 'M63 50L80 41 78 72 61 82Z') +
    paint('#ffedc1', 'M12 33L61 41 59 89 14 80Z', ink) +
    paint('#27978c', 'M15 56L60 74 58 87 16 79Z') +
    paint('#65c6ae', 'M15 72L37 74 58 67 58 84 16 77Z') +
    paint('#d94937', 'M15 51L59 58 59 67 15 59Z') +
    oval(37, 61, 13, 14, '#e85239', white) +
    paint(white, 'M37 51C36 56 30 59 30 64A7 7 0 0 0 44 64C44 60 39 56 37 51Z') +
    paint('#d9803e', 'M10 32L61 40 82 30 83 39 61 50 11 42Z', ink) +
    paint(gold, 'M12 34L60 42V48L13 40Z') +
    line(white, 'M17 37L31 39M17 45V52') +
    line('#7b4835', 'M50 46L54 41M55 47L59 42M65 42L72 39') +
    (tin ? paint(steel, 'M14 68L24 71 27 84 14 81Z', ink) + rivet(20, 76) + rivet(50, 44) +
      paint(steel, 'M63 52H91V77Q91 84 77 84T63 77Z', ink) +
      paint('#648092', 'M80 56H89V78Q87 81 80 82Z') +
      line('#516776', 'M64 62Q77 67 90 62M64 74Q77 79 90 74') +
      line(white, 'M68 60V72M67 77L73 79', 3) +
      oval(77, 52, 15, 6, '#637886', ink) +
      oval(77, 52, 12, 4, '#314753', '#e0e5d6') +
      paint('#d26339', 'M63 65Q77 69 91 65V73Q78 77 63 73Z', ink) + rivet(73, 71)
      : paint('#b65936', 'M65 40L76 34V52L71 57 65 53Z', ink) + rivet(70, 48))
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

function booklet(cover, spine) {
  return paint(spine, 'M20 14H77Q81 14 81 19V84Q81 89 76 89H21Q14 89 14 81V20Z', ink) +
    paint('#ffe9ba', 'M19 18L78 15V84L21 85Q17 85 17 81Z', ink) +
    line('#c69668', 'M35 82L73 81') +
    paint(cover, 'M20 10H73Q78 10 78 15V75Q78 79 73 79H20Q14 79 14 83V17Q14 10 20 10Z', ink) +
    paint(spine, 'M25 12V78H19L16 79V17Q16 12 20 12Z') +
    line(ink, 'M26 12V77') + line('#fff1b6', 'M19 26V18Q19 15 22 15')
}

function ledger(slip) {
  const rings = [23, 39, 55, 71].map(y =>
    oval(22, y, 3, 3, ink) + line(ink, `M22 ${y}H11`, 7) + line(steel, `M22 ${y}H11`, 3)).join('')
  const rouble = 'M45 57V29H54C69 29 69 45 54 45H39M39 51H57'
  return booklet('#84c0cb', '#406581') +
    line('#538ba4', 'M36 12V77M46 12V77M56 12V77M66 12V77M28 20H76M28 30H76M28 40H76M28 50H76M28 60H76M28 70H76', 2.5) +
    line('#c1e8da', 'M29 15H72M30 17V72') + rings +
    oval(51, 43, 21, 21, '#fff2c7', ink) + line('#b44230', rouble, 5) +
    (slip ? '<g transform="translate(-3 0) rotate(25 78 56)">' +
      paint('#ffefcc', 'M65 31H92V78L88 75 84 78 80 75 76 78 72 75 68 78 65 75Z', ink) +
      paint('#368475', 'M75 37H81V43L85 48V56H71V48L75 43Z') +
      line(white, 'M74 50H82') + line('#845343', 'M70 61H87M70 66H80M85 66H87') +
      line('#dd7f36', 'M78 28V34', 4) + '</g>' +
      oval(64, 76, 15, 15, '#ba642d', ink) + oval(64, 73, 14, 14, gold, ink) +
      line('#fff2a8', 'M54 73Q55 64 64 63', 3) + line('#96472b', 'M61 70L65 67V79M61 79H69', 3) : '')
}

function guide(photo) {
  return booklet('#dda854', '#a14c38') +
    paint('#b43e32', 'M29 80H39V93L34 89 29 93Z', ink) +
    paint('#fbe2a7', 'M30 15H73V73H30Z') +
    oval(61, 29, 9, 9, '#f18143') +
    paint('#729fa0', 'M31 49L45 36 59 44 72 33V71H31Z') +
    paint('#327067', 'M31 49Q49 42 72 53V71H31Z') +
    paint(white, 'M42 71Q41 64 58 61Q70 58 56 54Q49 50 62 47Q55 51 63 54Q76 59 62 64Q53 67 55 71Z') +
    line('#764436', 'M43 36V59', 4) +
    paint('#1c4742', 'M43 20L33 35H38L31 44H36L28 53H56L49 44H54L47 35H52Z') +
    line('#72b691', 'M42 28L39 33M40 39L36 43M40 47L35 51', 2.5) +
    (photo ? '<g transform="translate(12 17) scale(.82) rotate(24 69 69)">' +
      paint('#fff3d2', 'M47 50H91V88H47Z', ink) +
      paint('#6698b8', 'M51 54H87V80H51Z') + oval(78, 61, 5, 5, '#ffd476') +
      paint('#295864', 'M51 72L56 64 61 71 73 74 82 67 87 71V80H51Z') +
      paint('#d68957', 'M60 68H77V78H60Z') +
      paint('#902f28', 'M56 69L67 60H72L81 69Z') +
      line('#fff5b3', 'M64 72V75M72 72V75', 3) +
      paint('#f4c058', 'M58 47L79 45 80 53 60 55Z') + '</g>' : '')
}

function flask(cup) {
  // The old screw lid and glass shoulders still show above the folded carton.
  return paint('#87c8c2', 'M23 18H65V28Q72 32 72 41V81Q72 92 44 92T16 81V41Q16 32 23 28Z', ink) +
    paint('#367885', 'M58 24H64V30L70 39V80Q70 87 57 88Z') +
    line(white, 'M21 39Q21 34 28 31M23 83L32 86', 3) +
    paint('#c97939', 'M21 13H67V24Q44 31 21 24Z', ink) +
    line('#ffcd6d', 'M26 18V23M33 20V24M40 21V25M47 21V25M54 20V24M61 19V22', 3) +
    oval(44, 13, 23, 6, gold, ink) + line(white, 'M28 12Q36 9 47 10') +
    paint('#ffedc0', 'M14 38Q44 47 74 38V77Q44 87 14 77Z', ink) +
    paint('#367f9e', 'M16 47L72 60V76Q44 85 16 76Z') +
    paint('#65c2c3', 'M16 67L34 56 54 73 72 66V76Q45 84 16 76Z') +
    line('#945c36', 'M64 42L64 76') +
    oval(40, 59, 15, 17, '#d44e37', white) +
    paint('#ffe9aa', 'M40 46C38 53 31 56 31 62A9 9 0 0 0 49 62Q49 57 40 46Z') +
    paint('#36a5c3', 'M33 61Q37 58 41 61T47 61A7 7 0 0 1 33 61Z') +
    (cup ? line(white, 'M69 55C62 48 76 45 69 38M79 52Q75 48 80 44', 3) +
      paint('#d64c38', 'M55 63H91L86 87Q72 96 60 87Z', ink) +
      paint('#fb8b41', 'M58 67L75 70 72 89 62 86Z') +
      line(white, 'M59 74Q74 80 88 74M61 80Q74 85 87 80', 3) +
      oval(73, 63, 18, 7, white, ink) + oval(73, 64, 14, 4.5, '#9b4527') +
      line('#ffc65c', 'M63 63L70 62') : '')
}

function viewer(foil) {
  const grip = 'M68 59L84 79Q89 87 81 91Q74 95 70 87L57 67Z'
  return '<g transform="translate(1 0) rotate(-12 45 47)">' +
    paint('#54b581', 'M8 24H81L78 67H5Z', ink) +
    paint('#beefab', 'M13 30H74V61H11Z', '#286556') +
    oval(36, 45, 13, 16, '#3d9972') +
    line('#6eb788', 'M27 37L44 55M25 45L37 57M31 34L47 51') +
    oval(19, 45, 5, 7, '#338864') + line('#237059', 'M16 34H21M15 57H20') + '</g>' +
    (foil ? paint(steel, 'M23 42L27 21 39 9 59 5 80 12 92 28 91 47 79 61 64 50Z', ink) +
      paint('#eff8e9', 'M29 22L40 11 48 36ZM60 7L79 13 62 31ZM74 40L90 29 89 46Z') +
      paint('#6e899b', 'M40 11L59 7 57 29ZM79 13L90 29 66 38ZM89 46L79 59 69 47Z') +
      line('#fff9ba', 'M20 14H30M25 9V19M85 54H95M90 49V59', 3) : '') +
    paint('#984436', grip, ink) + line('#ff9a54', 'M68 68L80 84', 5) +
    oval(56, 46, 25, 25, '#94643e', ink) +
    oval(56, 42, 25, 25, gold, ink) + oval(56, 42, 20, 20, '#35799e', ink) +
    paint('#67c4d8', 'M39 42Q39 30 51 25L71 51Q63 63 49 58Z') +
    line('#133e54', 'M52 53V31H58C70 31 70 44 58 44H48M48 49H62', 4) +
    line(white, 'M40 38Q41 31 48 28M69 51L71 47', 3) +
    oval(70, 65, 6, 6, steel, ink) + line('#537080', 'M68 67L72 63')
}

function roll(twin) {
  const bundle = (cloth, light, seam) =>
    paint(cloth, 'M23 46H77Q89 47 89 64T77 82H23Z', ink) +
    paint(light, 'M25 48H76Q85 48 86 61L35 65Z') +
    paint(seam, 'M38 74L87 70Q85 80 76 80H28Z') +
    oval(23, 64, 16, 18, seam, ink) +
    line(light, 'M34 59C30 46 11 50 12 65S32 81 32 66S16 57 18 66Q19 71 24 68', 4) +
    paint('#b85736', 'M52 46H65Q73 63 65 82H52Q60 63 52 46Z', ink) +
    line('#ffbf64', 'M56 50L59 57') +
    paint('#db8141', 'M55 58H69V68L62 73 55 68Z', ink) +
    oval(62, 64, 4, 4, gold, ink) + oval(61, 63, 1.6, 1.6, white)
  return (twin ? '<g transform="translate(6 -29) scale(.87)">' +
    bundle('#e98439', '#ffda82', '#97402a') + '</g>' : '') +
    paint('#dd4f48', 'M30 51L34 24 42 14 46 26 42 52Z', ink) +
    paint('#ffc988', 'M35 26L40 20 43 21 45 28Z') +
    line(white, 'M35 33L43 35M34 38L43 40') +
    paint(steel, 'M59 30H83L81 54H61Z', ink) +
    oval(71, 30, 12, 5, '#4b6975', ink) + line(white, 'M63 29L71 27M64 37V43') +
    line('#607887', 'M64 39Q72 41 81 38') +
    paint('#317475', 'M21 36L49 42 86 37 84 58H22Z', ink) +
    line('#9cdcb9', 'M26 41L45 45M68 44L81 42') +
    bundle('#348781', '#87d4b6', '#215157')
}

function wraps(grip) {
  const finger = (x, y) => `<g transform="translate(${x} ${y})">` +
    paint('#5eb4b1', 'M-7 24V0H7V24Z', ink) +
    oval(0, 0, 7, 3.5, '#224958', '#b3e5cc') + line(white, 'M-4 7V13') + '</g>'
  return finger(33, 19) + finger(47, 12) + finger(61, 15) + finger(75, 22) +
    paint('#40847f', 'M26 33Q51 26 82 35V55L77 75V86H32L30 71 13 55Q6 44 14 40Q19 36 26 45Z', ink) +
    paint('#96d5b8', 'M25 45L33 53 30 63 15 50 21 43Z') +
    oval(17, 43, 8, 4, '#244555', '#b3e5cc') +
    paint('#ffdb94', 'M31 37L54 34 77 39 71 69 39 72 30 61 37 54Z', ink) +
    paint('#cf7f43', 'M54 36L75 40 70 66 57 69Z') +
    line('#99512f', 'M38 41L46 40M41 64L48 64M62 63L67 62') +
    (grip ? paint('#364962', 'M28 44L80 36 81 51 33 59Z', ink) +
      line(steel, 'M38 47L41 53M48 45L51 51M58 44L61 50M68 42L71 48', 3) +
      paint('#52e3d2', 'M29 79Q52 84 79 78V90Q55 96 29 90Z', ink) +
      line('#257575', 'M63 87L74 85') + line(white, 'M35 85L45 86', 3) : '') +
    `<g transform="translate(0 ${grip ? 0 : 5})">` +
    paint('#ee623b', 'M28 66Q50 71 80 65V78Q63 85 28 80Z', ink) +
    line('#ffba57', 'M33 71L55 73', 4) +
    paint(gold, 'M57 67L70 66V80L57 81Z', ink) + line(white, 'M61 71H66V75') + '</g>'
}

function pads(shield) {
  const shell = paint('#3d696f', 'M6 31H58V41H6ZM7 52H57V62H7Z', ink) +
    paint('#fff1c6', 'M12 27L14 11 19 14 24 10 29 13 35 10 40 14 47 11 51 29Z', ink) +
    line('#79a4bb', 'M17 18H45M16 22H46') + line('#ee7563', 'M23 14V26') +
    paint('#be493b', 'M10 32Q10 23 20 23H43Q54 23 54 32L49 60Q46 71 32 71T15 60Z', ink) +
    paint('#f78b3f', 'M13 32Q13 26 21 26H42L40 56Q37 68 22 64L17 57Z') +
    line('#ffe09b', 'M17 42L16 34Q16 29 23 29', 3) +
    line('#8c4033', 'M24 51Q31 56 40 51M25 57Q31 61 37 57', 3) +
    (shield ? paint('#398ba0', 'M15 39Q32 26 49 39L45 59Q33 75 19 59Z', ink) +
      paint('#7cdcd4', 'M17 40Q25 34 36 36L31 63 22 58Z') +
      line('#236772', 'M21 46Q31 40 43 46M23 54Q31 49 41 54') +
      line(white, 'M21 41L28 38M24 49L29 47M26 57L31 55', 2.5) : '') +
    oval(45, 31, 3, 3, steel, ink)
  return `<g transform="rotate(-10 32 40)">${shell}</g><g transform="translate(36 17) rotate(10 32 40)">${shell}</g>`
}

function sling(strap) {
  const loop = 'M27 31C9 44 11 93 45 87'
  return (strap ? line(ink, loop, 15) + line('#e96b43', loop, 10) +
    line('#ffbb62', 'M22 38Q16 51 23 70', 3) +
    paint(gold, 'M23 66L34 77 23 86 14 73Z', ink) + line('#863825', 'M22 73L26 78', 3) : '') +
    paint('#bf703d', 'M43 49H57L56 72 60 69 62 74 56 79V96Q50 103 43 96Z', ink) +
    line('#ffe3a2', 'M47 67V91', 3) + line('#86442e', 'M52 77L51 88') +
    paint('#fdf1c7', 'M17 21L82 18 69 54 52 65 31 56Z', ink) +
    paint('#5797b0', 'M18 24L32 55 49 62 36 33Z') +
    paint('#318390', 'M80 21L68 53 54 61 65 30Z') +
    paint('#d14b40', 'M27 40L51 47 74 37 72 45 51 53 30 47Z') +
    oval(51, 48, 8, 9, '#ef6541', white) +
    paint(white, 'M51 42Q43 53 51 53T51 42Z') +
    paint('#689ca1', 'M17 21L36 9 49 13 64 8 82 18 52 35Z', ink) +
    paint('#224859', 'M24 20L36 14 51 22 66 13 76 18 52 31Z') +
    line(white, 'M22 24L51 35 78 21', 3) +
    paint(gold, 'M35 55Q49 63 65 56L63 65Q51 70 38 65Z', ink) +
    line(white, 'M42 61L49 63') +
    (strap ? oval(31, 32, 4, 4, steel, ink) +
      paint('#e96b43', 'M41 83H58V92H41Z', ink) + line('#ffce81', 'M44 86H52') : '')
}

function organizer(extra) {
  // Ten keys on a concertina of paper. The second tray hinges out below it.
  const slots = extra && Array.from({ length: 10 }, (_, i) =>
    paint(i % 2 ? '#9ce6cb' : '#61bcac', `M${15 + 7 * i} 79v-9l3-2 3 2v9Z`)).join('')
  return paint('#536a80', 'M8 20Q8 10 17 10H82Q92 10 92 20V58Q92 67 84 67H16Q8 67 8 58Z', ink) +
    paint(steel, 'M8 18Q8 10 17 10H83Q92 10 92 18V52Q92 61 84 61H16Q8 61 8 52Z', ink) +
    paint('#ed7445', 'M62 17V7Q62 4 66 4H80V17Z', ink) +
    paint('#ffedc3', 'M14 17L28 14 43 17 57 14 72 17 86 14V53L72 56 57 53 43 56 28 53 14 56Z', ink) +
    paint('#f2c483', 'M29 16L42 18V54L29 52ZM58 16L71 18V54L58 52Z') +
    line('#c9895a', 'M15 36L28 34 43 36 57 34 72 36 85 34') +
    line('#793e35', 'M18 24L22 21V30M19 30H25M32 23C32 19 41 20 39 24L32 30H39M47 21H54L49 25Q59 29 47 30M66 21L62 27H70M68 24V30M82 21H76V25Q86 24 81 30H76', 2.6) +
    line('#365367', 'M24 40Q17 41 18 47C18 52 27 50 24 45Q23 43 18 45M32 40H39L34 49M50 45C40 41 57 37 53 43L47 46C43 52 61 50 50 45M62 49Q69 49 68 42C67 38 60 40 62 44Q65 47 68 44M79 40C74 40 74 49 79 49S84 40 79 40Z', 2.6) +
    paint(gold, 'M39 57H61V65H39Z', ink) + line(white, 'M43 60H49') +
    (extra ? paint('#267a7c', 'M11 64H89L91 84Q91 88 86 88H14Q9 88 9 84Z', ink) +
      slots + paint('#509ab1', 'M10 78H90V85H10Z', ink) +
      paint('#84e1ce', 'M65 82H82V92H65Z', ink) + line('#216477', 'M70 87H77') +
      line(steel, 'M17 62H30M70 62H83', 5) : '')
}

function finder(antenna) {
  const cord = 'M29 34C3 16 1 56 15 62'
  return line(ink, cord, 8) + line('#ef9052', cord, 4) +
    paint(steel, 'M16 38L31 23H67L84 37V85L75 91H16Z', ink) +
    paint('#ffe6ad', 'M32 24L38 37H72L63 24Z') +
    paint('#70ada7', 'M16 38H75V91H16Z', ink) +
    paint('#e97443', 'M18 57L73 72V90H18Z') +
    paint('#377277', 'M76 40L82 37V84L76 88Z') +
    paint('#f9e3ab', 'M30 25V19H67V26Z', ink) +
    line('#e3f4e2', 'M20 50V42H30M80 46V64', 3) +
    paint(steel, 'M13 72L25 74 21 83 14 82ZM65 47L80 42V51L70 55Z', ink) +
    line(white, 'M16 76L20 78M72 49L77 46') +
    oval(46, 62, 25, 25, gold, ink) + oval(46, 62, 21, 21, '#204557', ink) +
    line('#91d3cd', 'M46 43V47M46 77V81M27 62H31M61 62H65') +
    paint('#76ffc7', 'M59 49L50 76 44 65 32 61Z', ink) +
    paint(white, 'M58 50L44 65 34 61Z') +
    line('#ffedb2', 'M25 53Q28 44 37 42', 2.5) +
    (antenna ? line(ink, 'M58 32L67 19', 10) + line(gold, 'M58 32L67 19', 5) +
      '<g transform="translate(-1 6) rotate(54 69 19)">' +
      paint(steel, 'M53 10H85V29Q69 38 53 29Z', ink) +
      paint('#628092', 'M73 17L83 13V28L73 31Z') +
      line('#426074', 'M54 21Q69 29 84 21M54 26Q69 34 84 26') +
      line(white, 'M58 17V28', 3) +
      oval(69, 10, 17, 7, '#506c7b', ink) + oval(69, 10, 13, 4, ink, steel) +
      line(gold, 'M69 12V5', 3) + oval(69, 4, 4, 4, '#ff7057', ink) + '</g>' +
      line('#84f6cd', 'M86 12Q92 16 91 23', 3)
      : line(white, 'M37 22H48') + line('#457580', 'M59 31L65 35M30 30L25 35'))
}

function laser(focus) {
  const ray = focus ? 'M50 19V0' : 'M50 34V0'
  return paint('#df3941', 'M37 40H63V94Q63 100 50 100T37 94Z', ink) +
    paint('#98263c', 'M55 42H61V94L55 96Z') +
    line('#ff9b79', 'M41 48V82', 3) +
    paint(steel, 'M36 88Q50 94 64 88V97Q50 105 36 97Z', ink) +
    line('#607586', 'M54 95L60 94') + line(white, 'M40 93L46 95') +
    oval(50, 60, 6, 8, '#842a36', ink) + oval(49, 58, 5, 6, gold) +
    line(white, 'M47 57L49 55') +
    line('#80213b', 'M46 75L55 76M46 80L55 81') +
    paint('#546379', 'M36 34H64V44Q50 51 36 44Z', ink) +
    line(steel, 'M40 41L46 43') +
    (focus ?
      paint(steel, 'M38 53Q26 51 26 60V80L30 85 33 82V63Q33 60 38 60Z', ink) +
      line(white, 'M29 65V74') +
      paint('#388e92', 'M33 19H67V29L63 40Q50 47 37 40L33 29Z', ink) +
      paint('#86d7c5', 'M36 25L46 27 47 41 39 39Z') +
      paint(gold, 'M32 25Q50 34 68 25V32Q50 40 32 32Z', ink) +
      line(white, 'M36 29L43 31') + line('#955436', 'M55 32V35M61 31V34') +
      oval(50, 19, 17, 8, steel, ink) + oval(50, 19, 12, 6, '#235266', ink) +
      line('#9bfff0', 'M42 18L46 16M56 22L59 20')
      : oval(50, 34, 14, 6, steel, ink) + oval(50, 34, 8, 4, ink)) +
    oval(50, focus ? 19 : 34, 4.5, 3, '#ff4051') +
    `<g opacity=".25">${line('#ff3658', ray, 7)}${oval(50, 0, 12, 12, '#ff3050')}</g>` +
    line('#ff3444', ray, 3) + oval(50, 0, 7, 7, '#ff243f') + oval(50, 0, 3.5, 3.5, white)
}

function bite(gauge) {
  return line('#73c8cf', 'M27 53Q-2 59 26 65', 4) +
    line('#acebe0', 'M15 52L9 47M20 46L17 40', 3) +
    (gauge ? '' : line('#73c8cf', 'M67 53Q96 59 68 65', 4) +
      line('#acebe0', 'M75 48L78 43M82 52L87 47', 3)) +
    paint('#c37440', 'M42 12H52V79L48 88 42 83Z', ink) +
    line('#ffcb78', 'M46 17V72', 3) +
    paint('#ff533c', 'M41 10Q41 3 47 3T53 10V18H41Z', ink) +
    line('#ffc475', 'M45 9V13') +
    paint('#d13337', 'M23 43Q23 21 47 21T71 43L67 51H27Z', ink) +
    paint('#ff6346', 'M25 42Q26 22 50 23L57 45Z') +
    line(white, 'M32 36Q35 29 42 28', 3) +
    paint(white, 'M23 42Q47 50 71 42L62 66Q47 74 32 66Z', ink) +
    paint('#a9d2d3', 'M56 47L69 44 60 65 50 68Z') +
    line('#eb4437', 'M32 59Q47 65 62 59', 4) +
    paint(gold, 'M36 68Q47 71 58 68V75Q47 79 36 75Z', ink) +
    paint(steel, 'M30 74L48 78 65 73 67 81 55 84 64 87 60 94 46 89 30 94 27 86 38 82 28 81Z', ink) +
    oval(47, 83, 6, 6, '#607785', ink) + line(white, 'M45 84L49 81') +
    (gauge ? '<g transform="translate(5 0) rotate(-10 70 68)">' +
      paint(steel, 'M46 67C45 39 87 36 91 61L95 77 51 87Z', ink) +
      paint('#20404d', 'M51 65C51 45 83 42 87 62L90 74 55 82Z') +
      line('#67e5a8', 'M57 64L62 66', 5) + line('#ffce53', 'M66 55L67 60', 5) +
      line('#ff6049', 'M79 56L76 61', 5) +
      line(white, 'M71 73L83 65', 3) + oval(70, 73, 4, 4, gold, ink) + '</g>' : '')
}

function beacon(lamp) {
  return paint('#bc6c39', 'M21 11Q25 6 31 11L32 70 37 66 40 71 32 78V91L27 97 21 92Z', ink) +
    line('#ffcf7c', 'M25 14V86', 3) + line('#83402d', 'M29 78L29 85') +
    paint('#c53342', 'M29 18Q45 7 63 15T91 13L87 21 91 24 87 30 91 34 86 39 89 44 85 49 89 53Q78 61 62 54T29 57Z', ink) +
    paint('#f05a40', 'M31 19Q45 10 62 17L59 51Q43 46 31 54Z') +
    paint(gold, 'M32 20Q46 11 63 18T86 19L85 24Q75 29 61 23T32 26ZM32 46Q48 37 62 44T84 45L83 51Q74 55 60 49T32 51Z') +
    paint('#feeb9b', 'M50 18L54 28 65 30 56 37 57 46 48 40 38 44 42 34 35 26 46 27Z') +
    line(white, 'M69 32L78 34M68 37L74 39') +
    line(ink, 'M20 20L31 22M20 54L31 52', 9) + line(steel, 'M20 20L31 22M20 54L31 52', 4) +
    (lamp ? line(ink, 'M47 68L60 47 73 68', 6) + line(gold, 'M47 68L60 47 73 68', 2.5) +
      line('#ffe66f', 'M42 65L37 61M40 75H35M80 65L85 60M83 75H89M82 85L87 89', 3) +
      paint('#62beba', 'M47 65H73V70Q78 72 78 78V89Q78 96 60 96T42 89V78Q42 72 47 70Z', ink) +
      oval(60, 82, 14, 12, gold) + oval(60, 82, 11, 10, '#ffe570') +
      paint(white, 'M60 70L63 79 71 81 63 84 60 92 57 84 49 81 57 79Z') +
      line(white, 'M47 76V83M50 89L55 91', 3) +
      paint('#a46536', 'M46 61H74V69Q60 72 46 69Z', ink) +
      line('#ffce72', 'M50 65H62M67 65H69', 3) : '')
}

function paw() {
  const pink = '#ffa2ad'
  return paint(pink, 'M44 53Q50 44 56 53C62 61 53 58 50 58S38 61 44 53Z') +
    oval(41, 48, 2.4, 3.2, pink) + oval(46.5, 43, 2.5, 3.5, pink) +
    oval(53.5, 43, 2.5, 3.5, pink) + oval(59, 48, 2.4, 3.2, pink)
}

function diary(map) {
  return booklet('#996598', '#563962') +
    paint('#ffba53', 'M33 80H44V93L39 89 33 93Z', ink) +
    line('#ecafbf', 'M31 24V16H40M63 16H72V24M72 65V73H63', 3) +
    line(ink, 'M40 53L27 68', 14) + line('#e98044', 'M40 53L27 68', 8) +
    line('#ffcf77', 'M35 56L27 65', 3) +
    oval(51, 40, 23, 23, gold, ink) + oval(51, 40, 19, 19, '#24445c', ink) +
    paint('#386783', 'M36 32L54 57Q63 55 67 47L49 23Q41 24 36 32Z') +
    '<g transform="translate(51 42) scale(1.38) translate(-50 -50)">' + paw() + '</g>' +
    line(white, 'M33 31Q38 22 49 21M66 52L69 46', 3) +
    (map ? '<g transform="translate(-2 3) rotate(21 68 72)">' +
      paint('#fff1ba', 'M45 59L60 55 77 59 90 54V86L77 91 60 87 45 91Z', ink) +
      paint('#e8b569', 'M60 57L76 61V89L60 85Z') +
      paint('#78b680', 'M47 61L59 57V67L47 77ZM78 80L88 72V84L78 88Z') +
      line('#4faac3', 'M48 84Q56 73 68 80T87 66', 4) +
      line('#99523c', 'M52 80L55 76M60 73L64 72', 3) +
      paint('#f7553c', 'M75 76Q64 66 64 60A11 11 0 1 1 86 60Q86 66 75 76Z', ink) +
      oval(75, 60, 4, 4, white) + '</g>' : '')
}

function cleats(full) {
  const spikes = paint(steel, 'M10 70H38V81H34L31 92 26 81H21L16 92 13 81H10Z', ink) +
    line(white, 'M14 77H28M31 77H34', 3)
  return paint('#3d6380', 'M13 23H47L55 41Q63 52 84 54Q95 55 94 71L77 76 12 71Q7 62 14 50Z', ink) +
    paint('#649db1', 'M15 27H42L50 46 44 58 17 52Z') +
    paint('#274458', 'M15 45L30 51 45 68H13L12 61Z') +
    paint('#28455e', 'M65 66Q70 52 81 54Q92 55 92 66Z') +
    line('#b1e3dc', 'M19 33V41M79 58Q85 57 88 61', 3) +
    paint('#e89549', 'M10 17Q10 8 18 8H42Q49 8 50 14L51 26H10Z', ink) +
    line('#ffe1a3', 'M15 19V15Q15 13 21 13H35', 3) +
    line(ink, 'M38 35L51 31M43 44L55 39M49 52L60 46', 8) +
    line(white, 'M38 35L51 31M43 44L55 39M49 52L60 46', 3) +
    paint('#465464', 'M9 63Q55 70 94 64L95 73Q76 79 49 75L44 71H37V76H10Z', ink) +
    line('#b8d9d5', 'M14 68H26M43 68Q65 73 87 69', 3) +
    spikes +
    paint('#e15134', 'M9 49L23 54 31 42 41 47 32 74H10Z', ink) +
    line('#ffa251', 'M13 61L13 69H28L34 52', 4) +
    oval(23, 61, 5, 5, gold, ink) + line(white, 'M21 61H24') +
    (full ? '<g transform="translate(45 0)">' + spikes + '</g>' +
      paint('#ec643b', 'M43 74L62 45 72 50 67 63 93 59 96 70 80 77H45Z', ink) +
      line('#ffd65e', 'M52 69L59 59M72 71L90 66', 4) +
      paint(gold, 'M55 55L61 46 73 52 68 62Z', ink) +
      line(white, 'M61 54L63 51 68 54', 2.5) : '')
}

function creel(divided) {
  const handle = 'M12 56Q13 9 49 9Q85 9 88 56'
  const catchOfDay = (back, belly) => paint(back, 'M21 49L18 31 10 12 25 18 35 6 31 31 43 50Z', ink) +
    paint(belly, 'M20 28L26 24 32 15 28 31 38 45 27 46Z') +
    line(white, 'M17 18L22 22M25 32L28 38', 2.5)
  return line(ink, handle, 12) + line('#b06b39', handle, 7) +
    line('#ffdf8b', 'M25 19Q37 6 57 8', 3) +
    oval(50, 46, 43, 14, '#87432b', ink) +
    oval(50, 46, 38, 10, '#432f2f') +
    (divided ? line('#f4e3b6', 'M38 35L33 58M62 35L68 58', 5) +
      '<g transform="translate(32 -2) scale(.82 1)">' + catchOfDay('#e66148', '#ffc671') + '</g>' +
      '<g transform="translate(102 8) scale(-.87 .9)">' + catchOfDay('#7192d4', '#e0edf6') + '</g>' : '') +
    '<g transform="translate(1 0) rotate(-9 30 40)">' + catchOfDay('#40a5a1', '#aeebbf') + '</g>' +
    paint('#ab552b', 'M8 45Q48 66 92 45L86 78Q84 92 50 92T14 78Z', ink) +
    paint('#e89a42', 'M11 51Q38 63 73 54L67 87Q36 94 19 82Z') +
    line('#9d532c', 'M19 56L25 82M33 58L37 88M49 61V90M66 59L62 88M81 55L74 84', 4) +
    line('#ffd676', 'M15 61L27 65M37 67L49 68M60 67L70 65M79 63L87 60M24 73L36 76M46 77L58 77M68 75L81 71M22 81L29 84M37 86L48 87M58 86L68 84', 5) +
    paint(gold, 'M6 42Q49 61 94 42V51Q53 71 6 51Z', ink) +
    line(white, 'M11 48L30 54M76 54L86 51', 3) +
    (divided ? paint('#216c6a', 'M33 54L47 57 45 89 31 86ZM55 57L69 54 71 86 57 89Z', ink) +
      paint('#fff1bc', 'M27 64Q51 69 73 64L72 80Q52 86 28 80Z', ink) +
      paint('#288c85', 'M36 68L43 72Q52 64 64 73Q54 82 43 75L36 79Z') + oval(57, 73, 1.6, 1.6, ink) :
      paint('#bb5234', 'M43 54H57V74L50 80 43 74Z', ink) + oval(50, 68, 4, 4, gold, ink))
}

function cookbook(marked) {
  return paint('#2a777f', 'M8 42L25 30H93V77L76 91H8Z', ink) +
    paint('#f29355', 'M21 46V21Q21 17 25 17H30V12H49L54 17H87V46Z', ink) +
    paint('#97d9d2', 'M17 49V26H56L61 19H80V49Z', ink) +
    paint(white, 'M14 52V34L19 29H74V52Z', ink) +
    line('#c28658', 'M33 35H60M33 41H51') +
    paint('#e74e3c', 'M19 35L24 38Q33 33 29 43H20Z') +
    paint('#428872', 'M20 31L25 35 29 32 27 38 22 37Z') +
    paint('#51bfb5', 'M8 44H76V91H16Q8 91 8 85Z', ink) +
    paint('#24858b', 'M10 76Q38 88 74 59V89H17Q10 89 10 83Z') +
    paint(steel, 'M6 42H76L92 31V40L76 52H6Z', ink) +
    line(white, 'M11 46H32M79 45L88 38M12 57V68', 3) +
    line('#85cebc', 'M81 57L87 52M81 64L87 59M81 71L87 66') +
    oval(42, 69, 24, 19, '#f6cf83', ink) + oval(42, 69, 20, 16, white) +
    line('#c76c41', 'M36 63Q32 59 36 57M43 63Q39 59 43 57M50 63Q46 59 50 57', 2.5) +
    paint('#e7563c', 'M27 68H57Q55 80 42 80Q29 80 27 68Z', ink) +
    line('#ffc35d', 'M34 72Q35 75 41 75', 3) +
    (marked ? paint('#e14149', 'M59 17Q67 10 78 17V82L69 74 59 84Z', ink) +
      paint('#ff6b49', 'M61 21H67V69L61 76Z') +
      paint('#ffdd67', 'M69 17L73 25 83 26 76 33 78 43 69 38 60 43 62 33 55 26 65 25Z', ink) +
      line(white, 'M66 29L69 27M64 49V61', 3) : '')
}

function fins(long) {
  const fin = (long ? paint('#2883aa', 'M5 58H35L40 86 24 84 20 78 16 84 0 86Z', ink) +
    line('#77eadf', 'M5 81L8 67M35 81L32 67', 3) +
    paint(gold, 'M2 69L20 66 38 69 39 75 20 71 1 75Z', ink) : '') +
    paint('#2478ae', 'M8 17Q8 1 20 1T32 17L39 68Q20 63 1 68Z', ink) +
    paint('#44cbda', 'M10 29L20 24 30 29 35 63Q20 60 5 63Z') +
    line('#2779a2', 'M14 39L12 58M26 39L28 58', 3) +
    line('#bdffea', 'M10 40L7 58M20 40V55', 2.5) +
    oval(20, 19, 10, 15, '#133b56', ink) +
    line('#6dbcd8', 'M13 17Q13 9 18 8', 3) +
    paint('#db4834', 'M6 22Q20 16 34 22L35 33 28 32 23 36 9 32 5 34Z', ink) +
    paint(gold, 'M8 24L19 21 15 31 8 30ZM21 32L26 22 32 24 31 30Z') +
    line(white, 'M10 25L14 24M27 13L29 16')
  return '<g transform="translate(14 4) rotate(9 20 10)">' + fin + '</g>' +
    '<g transform="translate(46 9) rotate(-9 20 10)">' + fin + '</g>'
}

function guard(cradle) {
  const spit = 'M5 34L90 21 95 22'
  return paint('#607884', 'M22 48H78L76 84C76 95 24 95 24 84Z', ink) +
    paint(steel, 'M25 53L62 54V89Q27 89 26 83Z') +
    line(ink, 'M24 79Q50 89 76 79M24 74Q50 84 76 74') +
    line(white, 'M29 55V72M29 84L38 86', 3) +
    oval(50, 48, 29, 10, '#40535b', ink) +
    line(white, 'M25 49Q33 56 52 55') +
    paint('#e66136', 'M22 56Q50 67 78 56V71Q50 82 22 71Z', ink) +
    line(gold, 'M28 64L35 66M64 66L72 64', 3) +
    paint('#ffcf5d', 'M50 72Q39 71 43 60L47 63Q52 60 50 53Q64 68 50 72Z', ink) +
    paint('#a2b7bf', 'M31 44L26 20 32 17 38 28 43 16 48 19 44 48Z', ink) +
    line(white, 'M32 26L36 42') +
    (cradle ? paint('#36aaa7', 'M49 37L56 24 87 20 84 43Q65 56 49 37Z', ink) +
      line('#90f6df', 'M56 37Q64 45 76 41', 3) : '') +
    line(ink, spit, 8) + line('#e1a456', spit, 4) +
    paint('#c84331', 'M50 20Q62 12 78 14C91 15 90 32 77 31Q68 29 57 36C46 40 40 25 50 20Z', ink) +
    line('#ff9961', 'M50 26Q58 18 78 18', 4) +
    line('#812e29', 'M56 20L62 26M66 17L72 23M76 16L81 21', 2.5) +
    line(white, 'M10 31L23 29M51 26L54 24', 2.5) +
    (cradle ? paint(steel, 'M42 34L51 31 58 40Q67 44 83 30L92 28 85 42Q66 57 49 45Z', ink) +
      line(white, 'M49 36Q56 54 81 41', 3) : '')
}

function scope(lined) {
  return paint('#476475', 'M35 59H65V88Q50 98 35 88Z', ink) +
    line(steel, 'M41 70V86M47 70V87', 3) +
    paint('#273f4e', 'M31 83Q50 91 69 83V92Q50 99 31 92Z', ink) +
    paint('#728b97', 'M19 30H81V62Q80 76 50 76T19 62Z', ink) +
    paint(steel, 'M21 40H57V74Q21 74 21 61Z') +
    line(ink, 'M20 55Q24 64 50 64T80 55M20 61Q24 70 50 70T80 61') +
    line(white, 'M28 53V61M32 66L42 68', 3) +
    paint('#e76637', 'M17 40Q50 61 83 40V51Q50 73 17 51Z', ink) +
    line(gold, 'M23 48Q35 55 50 55', 3) +
    paint('#70b8b7', 'M17 26H83V37Q81 52 50 52T17 37Z', ink) +
    line(white, 'M23 36V42M30 38V46', 3) +
    oval(50, 27, 34, 21, lined ? gold : '#aeebd6', ink) +
    oval(50, 27, 27, 16, '#15527c', ink) +
    paint('#29a8b9', 'M26 28Q30 12 55 13L36 38Q28 35 26 28Z') +
    paint('#69dfca', 'M44 41L67 18Q84 38 44 41Z') +
    line(white, 'M33 25Q35 19 47 18M62 34L65 32', 4) +
    (lined ? line(white, 'M68 10L71 17 79 19 71 21 68 29 66 21 58 19 66 17Z', 3) +
      paint(gold, 'M68 14L73 19 68 24 63 19Z') +
      line(gold, 'M77 5L81 10M84 15H89M88 24L83 28', 3) +
      line(white, 'M25 36L36 43M41 44L47 45', 3) : '')
}

function signal(twin) {
  const cord = 'M15 51C3 67 23 91 56 91C77 91 79 80 60 79Q24 79 17 52'
  const rim = twin ? gold : steel, glint = twin ? '#ffe08c' : '#e3f6fa', shade = twin ? '#b3652d' : '#657f91'
  return line(ink, cord, 9) + line('#e6533d', cord, 5) +
    line('#ffad75', 'M26 81Q39 90 56 89M66 88Q74 85 68 82M37 74L46 76') +
    oval(17, 48, 8, 7, rim, ink) + oval(17, 48, 4, 3.4, ink) +
    line('#fc6551', 'M17 49L13 58', 4) +
    paint(rim, 'M8 61L21 57 24 65 11 69Z', ink) + line(white, 'M12 63L16 62') +
    (twin ? paint('#d8853b', 'M21 47Q13 11 44 13H87L94 21V33L55 46Z', ink) +
      line(glint, 'M24 26Q31 15 44 16H83', 3) +
      paint(ink, 'M52 14H64L68 22H56Z') + line(ink, 'M21 33Q30 22 44 22H92', 3) : '') +
    paint(shade, 'M21 44Q25 23 44 23H87L95 31V46L66 50Q63 72 43 74Z', ink) +
    paint(rim, 'M30 32L41 24H86L93 31Z') +
    paint(ink, 'M52 24H64L69 32H57Z') + line(ink, 'M57 32H94M87 33V45') +
    line(glint, 'M69 26H83M67 36H83', 3) + line(white, 'M91 34V40') +
    oval(43, 52, 23, 23, rim, ink) + oval(43, 52, 18, 18, shade) +
    line(white, 'M24 48Q27 34 42 32M59 62L56 66', 3) +
    paint(glint, 'M30 56L31 40 39 46Q43 44 47 46L55 40 56 56Q55 65 43 65T30 56Z', ink) +
    line(ink, 'M37 52V54M49 52V54', 3) + paint(ink, 'M40 56H46L43 60Z') +
    line(ink, 'M32 57L26 56M33 60L29 62M54 57L60 56M53 60L57 62') +
    line(gold, 'M16 32Q14 24 18 19M10 31Q8 21 14 15', 3) +
    (twin ? line(white, 'M45 6H55M50 1V11M5 47V39M1 43H9', 2.5) : '')
}

function tracker(bottle) {
  return line(gold, 'M39 8Q50 2 61 8M45 11Q50 8 55 11', 3) +
    paint('#317874', 'M36 59H64L60 94Q50 101 40 94Z', ink) +
    paint('#82c9ad', 'M38 65L53 69 51 96 42 94Z') +
    line(white, 'M41 69L42 80M43 85L58 88', 3) +
    (bottle ? paint('#6db5c5', 'M33 75H67V84Q66 89 59 93V103Q50 109 41 103V93Q34 89 33 84Z', ink) +
      paint('#afe9d9', 'M35 80H53L51 104 43 102V92Q36 88 35 84Z') +
      line('#31677c', 'M34 82Q50 89 66 82M41 94Q50 99 59 94M41 99Q50 103 59 99') +
      line(white, 'M39 81Q39 87 46 90M46 98V102', 3) +
      paint(gold, 'M32 72Q50 79 68 72V79Q50 86 32 79Z', ink)
      : paint(gold, 'M38 88Q50 94 62 88V96Q50 102 38 96Z', ink)) +
    paint('#c44938', 'M18 26H82L66 63Q50 73 34 63Z', ink) +
    paint('#fa8051', 'M21 28L57 32 51 66 35 62Z') +
    line('#ffd995', 'M28 39L35 56', 3) +
    paint(gold, 'M33 60Q50 68 67 60L65 68Q50 76 35 68Z', ink) +
    oval(50, 25, 32, 12, white, ink) + oval(50, 25, 27, 8, '#c47c44', ink) +
    paint('#7c4638', 'M27 25Q48 11 73 25Q51 20 27 25Z') +
    oval(50, 28, 11, 4, ink) + line('#ffe298', 'M32 29L38 31') +
    oval(50, 50, 15, 15, '#234856', white) +
    '<g transform="rotate(-36 50 50)">' + paw() + '</g>'
}

export function craftArt(id, grade) {
  const draw = { light: torch, pouch, pole, ledger, guide, tracker, laser, organizer, finder,
    wraps, pads, sling, flask, viewer, roll, bite, beacon, diary, cleats, creel, cookbook, fins, guard, scope, signal }
  if (!Object.hasOwn(draw, id) || ![1, 2].includes(grade)) return ''
  const pose = id === 'pouch' ? `translate(${grade === 1 ? 4 : 0} 4) rotate(-11 50 50)` :
    id === 'fins' ? (grade === 1 ? 'translate(0 8)' : 'translate(1.5 0) scale(.97)') :
    id === 'guard' ? 'translate(5 1) scale(.94) rotate(-6 50 50)' :
    id === 'scope' ? `translate(${grade === 1 ? -3 : -6} -1) rotate(28 50 50)` :
    id === 'signal' ? (grade === 1 ? 'translate(4 0) rotate(-27 50 50)' : 'translate(6 5) scale(.96) rotate(-27 50 50)') :
    id === 'bite' ? 'translate(3 0) rotate(24 50 50)' :
    id === 'beacon' ? 'translate(-4 0) scale(.97) rotate(8 50 50)' :
    id === 'cleats' ? 'rotate(-9 50 50)' :
    id === 'creel' ? 'rotate(6 50 50)' :
    id === 'cookbook' ? 'rotate(-7 50 50)' :
    id === 'flask' ? `translate(${grade === 1 ? 5 : -2} 0) rotate(-8 50 50)` :
    id === 'viewer' ? 'translate(0 1)' :
    id === 'roll' ? 'rotate(-12 50 50)' :
    id === 'wraps' ? 'rotate(-11 50 50)' :
    id === 'pads' ? 'translate(0 1)' :
    id === 'sling' ? 'rotate(27 50 50)' :
    id === 'organizer' ? `translate(0 ${grade === 1 ? 13 : 2}) rotate(-7 50 50)` :
    id === 'finder' ? `translate(0 ${grade === 1 ? -5 : 0}) rotate(-8 50 50)` :
    id === 'ledger' || id === 'guide' || id === 'diary' ? `translate(${grade === 1 ? 4 : 0} 0) rotate(-10 50 50)` : 'rotate(42 50 50)'
  return `<svg xmlns="http://www.w3.org/2000/svg" class="craftArt" width="48" height="48" viewBox="0 0 100 100" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <g transform="${pose}">${draw[id](grade === 2)}</g>
  </svg>`
}
