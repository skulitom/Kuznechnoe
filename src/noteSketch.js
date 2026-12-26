// A ballpoint, red pencil and a wash of colour on squared paper.
const ink = '#23395a', red = '#c34631', cream = '#f7eed4', mint = '#8abaac', shade = '#61788b'
export function sketch(g, id, caption) {
  g.save()
  g.lineCap = g.lineJoin = 'round'
  function stroke(d, fill, color = ink, width = 3) {
    const path = new Path2D(d)
    if (fill) {
      g.fillStyle = fill
      g.fill(path)
    }
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke(path)
    g.save()
    g.translate(-1.3, .9)
    g.globalAlpha = .29
    g.lineWidth = .95
    g.stroke(path)
    g.restore()
  }
  const line = (d, color, width) => stroke(d, null, color, width)
  const circle = (x, y, r, fill, width) => stroke(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`, fill, ink, width)
  const rays = (x, y) => line(`M${x} ${y}l6 -14m6 21l16 -12m-11 23l14 -3`, red, 4)
  if (id === 'air') {
    line('M34 161l124 1m-73 6l174 -5', shade, 2)
    line('M133 76V52Q134 44 141 44L224 43Q231 43 231 49L232 73', ink, 7)
    stroke('M81 69L254 66L263 75L265 150L255 157L84 156Z', shade)
    stroke('M78 70L254 68L255 157L80 159Z', cream)
    circle(126, 114, 35, mint)
    circle(126, 114, 27)
    for (let k = -4; k <= 4; k++) {
      const x = Math.sqrt(625 - (k * 5.5) ** 2)
      line(`M${126 - x} ${114 + k * 5.5}l${x * 2} -1`, ink, 2)
    }
    stroke('M171 83L239 82L240 132L172 133Z', shade)
    stroke('M178 94L232 93V117L179 118Z', cream)
    for (const x of [190, 220]) circle(x, 106, 6.5)
    for (let x = 174; x <= 235; x += 12) line(`M${x} 141v6`, x === 174 ? red : ink, 6)
    stroke('M21 35L119 27L119 35L22 44Z', ink)
    for (const [x, y, n] of [[34, 30, 8], [87, 26, 5]]) {
      for (let k = 0; k < n; k++) line(`M${x + k * 4} ${y}l3 18`, red, 3)
    }
    line('M72 51Q79 62 99 64L89 55M99 64L86 66', red, 3)
    rays(259, 64)
  } else if (id === 'call') {
    line('M36 158L65 34L77 35L101 159M52 69L92 96L44 124L101 158M89 70L48 96L96 124L36 158')
    line('M38 68L102 68M24 94L115 93M23 159L113 158', ink, 5)
    line('M102 69Q134 84 165 61M114 93Q147 106 184 70', shade, 2)
    stroke('M181 66L249 64L280 138L279 151L147 154L147 140Z', shade)
    stroke('M184 67L246 66L273 140L150 141Z', mint)
    circle(212, 108, 29, cream)
    circle(212, 108, 12, mint)
    for (let k = 0; k < 10; k++) {
      const a = k * .53 + 1.15
      circle(212 + 21 * Math.cos(a), 108 + 21 * Math.sin(a), 3, ink, 1.5)
    }
    line('M224 118l10 6M159 73C111 85 129 157 145 158Q163 162 168 152')
    for (let k = 0; k < 7; k++) circle(132 + (k - 3) ** 2 * .5, 97 + k * 7, 5, null, 1.6)
    stroke('M149 72C146 26 273 30 275 68L273 79L244 78L240 61Q210 53 182 64L179 80L151 82Z', ink)
    line('M165 57Q181 45 209 46M154 72l18 -1M251 70l17 -1', cream, 2)
    rays(272, 48)
    line('M168 22l7 10M151 28l11 10M138 41l14 6', red, 4)
  } else if (id === 'shift') {
    stroke('M27 144L26 91Q26 51 64 51L138 56Q149 56 149 69L151 145Z', mint)
    circle(66, 90, 31, cream)
    for (let k = -4; k <= 4; k++) {
      const x = Math.sin(k * .44), y = Math.cos(k * .44)
      line(`M${66 + 26 * x} ${90 - 26 * y}l${-5 * x} ${5 * y}`, ink, 1.8)
    }
    line('M68 94L54 72', red, 4)
    circle(66, 90, 3, ink)
    circle(122, 75, 7, red)
    circle(122, 105, 13, cream)
    line('M124 104l4 -7M44 145v5M131 145v5')
    for (let i = 0; i < 3; i++) line(`M${41 + 27 * i} 133h16`, i ? ink : red, 6)
    stroke('M243 27C228 59 249 74 271 68C239 99 199 48 243 27Z', '#f2c464')
    line('M200 54l9 -1m-4 5l-1 -11M269 42l13 -2m-6 -6v14', ink, 2)
    for (const x of [179, 255]) {
      stroke(`M${x} 94l40 -1v59l-40 1Z`, shade)
      for (let k = 0; k < 5; k++) line(`M${x + 6 + k * 7} 99l1 48`, ink, 1.5)
    }
    line('M166 156L298 155M223 171L232 153M252 171L242 153')
    line('M209 85l-30 -1 10 -6m-10 6l9 6M261 85l32 -3 -10 -6m10 6l-9 7', red)
  } else if (id === 'ice') {
    stroke('M19 147Q35 114 162 116T301 146Q285 172 145 172T19 147Z', '#c3dfeb', shade, 1.7)
    line('M36 139l35 -1m155 15l52 -2m-109 12l30 -1', cream)
    stroke('M63 72L152 70L151 146L65 148Z', '#658971')
    stroke('M152 70L172 59L171 134L151 146Z', '#47604f')
    stroke('M61 76L61 62L86 50L174 49L174 63L153 75Z', ink)
    line('M64 64L152 62L168 54', shade, 2.4)
    stroke('M91 98L125 97L124 119L91 120Z', mint)
    line('M118 106v5', cream, 4)
    line('M63 88C33 102 44 165 74 163C187 166 195 157 171 89', ink, 5)
    stroke('M193 143C202 127 263 132 262 145C260 156 195 159 193 143Z', ink)
    line('M198 144q25 -9 58 -2', shade, 2)
    line('M256 126L246 65M250 87l-15 -13m15 18l15 -20M252 109l-24 -20m26 23l22 -28', '#416552', 5)
    g.save()
    g.translate(208, 59)
    for (let k = 0; k < 6; k++) {
      g.rotate(Math.PI / 3)
      line('M0 0L0 29M-8 23L0 16L8 23', ink, 2.6)
    }
    g.restore()
    line('M252 47L297 44L284 35M297 44L286 53', red, 4)
  }
  g.translate(160, 202)
  g.rotate(-.021)
  g.fillStyle = ink
  g.textAlign = 'center'
  g.fillText(caption, 0, 7, 287)
  g.restore()
}
