// One die for both the wire reel and the drawing used without a 3D preview.
// The red is rubbed thin on the tops of the porcelain terminals.
const pine = '#264948', brass = '#ebcf8a', paper = '#f8e6ba', red = '#a02a21', blue = '#386676'
const marks = [
  [brass, 'M12 0H500L512 12V228L500 240H12L0 228V12Z'],
  [paper, 'M22 16H490V224H22Z'],
  [pine, 'M16 6H496L506 16V224L496 234H16L6 224V16Z M255 21V220', 7],
  // Reeds, banks and water. The two endpoints are fixed, the crossing is absent.
  [pine, 'M24 169H89L101 198H23ZM233 169H175L166 198H236Z'],
  [pine, 'M45 166L40 80M46 154L29 121M50 159L57 103M213 166L217 101M214 154L206 119M216 151L231 130', 6],
  [pine, 'M40 86L38 65M57 103L58 87M217 110L220 85', 11],
  [blue, 'M101 181Q108 173 116 181T132 181T148 181T164 181M96 201Q104 193 112 201T128 201T144 201T160 201', 7],
  // The sawtooth rim at Rovnoye, behind the recorder with its clock on the left.
  [pine, 'M271 56H305V79H337V87H377V93H416V82H447V69H487M274 70H291V93H324V112H348', 7],
  [pine, 'M290 207H480M339 201V162M431 201V162', 10],
  [pine, 'M311 178V110H459V178Z'],
  [paper, 'M322 144a21 21 0 1 0 42 0a21 21 0 1 0 -42 0'],
  [red, 'M343 129V144L334 148', 6],
  [paper, 'M412 126H450M412 138H445M412 150H436', 5],
  [red, 'M370 143l8 -15h15l8 15 -8 15h-15Z'],
  [brass, 'M378 143a8 8 0 1 0 16 0a8 8 0 1 0 -16 0'],
  [pine, 'M321 100H350V111H321ZM371 100H400V111H371ZM421 100H450V111H421Z'],
]
for (const [x, y] of [[85, 166], [183, 166]]) {
  marks.push([pine, `M${x} ${y}v-26`, 12])
  for (const h of [24, 40, 56]) {
    marks.push([red, `M${x - 20} ${y - h}h40l-6 -13h-28Z`])
    marks.push([paper, `M${x - 11} ${y - h - 8}h5`, 4])
  }
  marks.push([pine, `M${x - 9} ${y - 76}h18`, 6])
}
for (const x of [28, 484]) for (const y of [28, 212]) {
  marks.push([pine, `M${x - 9} ${y}a9 9 0 1 0 18 0a9 9 0 1 0 -18 0`])
  marks.push([brass, `M${x - 5} ${y + 3}l10 -6`, 3])
}

export function paintReel(c) {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  for (const [colour, d, stroke] of marks) {
    if (stroke) {
      c.strokeStyle = colour
      c.lineWidth = stroke
      c.stroke(new Path2D(d))
    } else {
      c.fillStyle = colour
      c.fill(new Path2D(d))
    }
  }
  c.restore()
}

export function reelDrawing() {
  const face = marks.map(([colour, d, stroke]) => `<path d="${d}" ${stroke
    ? `fill="none" stroke="${colour}" stroke-width="${stroke}"` : `fill="${colour}"`}/>`).join('')
  return `<g stroke="#252f30" stroke-width="4">
    <rect x="160" y="155" width="40" height="197" fill="#394342" rx="9"/>
    <path d="M156 268H204M156 319H204M156 337H204" stroke="#b96242" stroke-width="10"/>
    <path fill="#e9dabb" d="M164 119V41L180 11L196 41V119Z"/>
    <path stroke-width="11" d="M154 57H206M154 75H206M154 93H206"/>
    <rect x="102" y="103" width="156" height="143" rx="13" fill="#a24535"/>
    <path d="M99 115H261M99 233H261" stroke="#dfbf88" stroke-width="5"/>
    <path fill="#7d361d" d="M109 126H251V221H109Z"/>
    <path d="M179 128V223" stroke="#db7f46" stroke-width="134" stroke-linecap="butt" stroke-dasharray="5 6"/>
  </g><g transform="translate(116 144) scale(.25)">${face}</g>`
}
