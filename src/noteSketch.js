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
  if (id === 'air') {
    // A Bakelite meter with a spinning disc and five little number wheels.
    line('M47 171l225 -1', shade, 1.5)
    stroke('M48 100Q39 23 106 21Q174 18 169 101L162 140L57 141Z', ink)
    circle(107, 82, 55, shade, 2)
    circle(107, 82, 48, cream)
    line('M66 79Q72 43 108 41', '#fffdf4', 4)
    stroke('M69 61L145 59L145 82L69 83Z', ink)
    for (const x of [77, 92]) line(`M${x} 66q-5 0 -4 7q1 7 5 5q4 -1 3 -8q0 -5 -4 -4`, cream, 2)
    line('M108 66l-6 8h9m-3 -5v9M122 71c-7 -7 6 -9 3 -2c-2 4 -9 5 -5 9c4 3 10 -3 2 -7M134 68l4 -3v12', cream, 2.2)
    line('M77 93q22 3 60 -1', shade, 5)
    line('M88 94h8', red, 5)
    line('M111 102l-8 9h8l-8 11', red, 3.5)
    stroke('M52 133L164 132L166 158L53 159Z', shade)
    for (const x of [68, 93, 121, 149]) {
      circle(x, 145, 6, cream, 2)
      line(`M${x - 3} 148l6 -6`, ink, 1.5)
    }
    circle(217, 83, 2.4, ink)
    for (const r of [7, 14, 21]) line(`M${217 + r * .7} ${83 - r}q${r} ${r} 0 ${r * 2}`, ink, 2.4)
    line('M188 132l10 -1 3 -5 4 9 5 -6 5 2 3 -16 4 32 5 -24 5 11 4 -6 6 3 6 -6 5 12 5 -9 4 3h22', shade, 2.3)
  } else if (id === 'call') {
    // Carbon copy of a job slip. A light bulb, a voltage dip and a signature.
    stroke('M34 38L285 34L289 166L36 171Z', mint, shade, 2)
    stroke('M28 32L279 27L283 160L30 165Z', cream)
    line('M120 31l3 131M121 76l159 -3M122 119l160 -3', shade, 1.7)
    stroke('M65 110C63 94 45 93 46 72C47 37 101 35 103 71C105 91 85 96 86 110Z', '#f8d88c')
    line('M70 109L64 77L71 84L77 77L83 84L89 76L80 109', shade, 2.5)
    stroke('M65 110L86 109L85 129L78 134L72 134L66 128Z', shade)
    line('M65 116l21 -2m-20 9l19 -2', cream, 2)
    line('M135 52l44 -1 7 14 21 -1 6 -14 52 -1', red, 3)
    for (const x of [136, 182, 228]) line(`M${x} 88l18 -1v18h-18Z`, shade, 2)
    line('M231 95l6 6 19 -22', ink, 4)
    line('M140 146l120 -3', shade, 1.5)
    line('M162 145q28 -38 18 -10t14 -4q-5 34 16 1q-9 17 23 2l-37 18', ink, 2.4)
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
    // A second landmark still visible when the fishing hole has thawed.
    line('M18 103q-1-36-7-53m8 43q7-45 12-48m-9 49q12-30 27-34M19 86l-8-15m11 0 13-17', '#587355', 2.7)
    stroke('M33 104l6-67 8 1-6 67Z', '#93613f', ink, 1.8)
    stroke('M37 56l2-19 8 1-2 19Z', '#ed591d', ink, 1.8)
    line('M10 101l44 5', shade, 2)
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
