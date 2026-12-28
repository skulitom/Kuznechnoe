// Action, task and destination on the study computer. Leave the exact controls
// in the localized instructions below. The pictures share its low pixel grid.
const light = '#fff2c6', gold = '#ffbd46', red = '#e86440', cyan = '#83dedb', sea = '#4599bf', green = '#80dc76', ink = '#1d2f46'
const paint = (fill, d) => `<path fill="${fill}" d="${d}"/>`
const draw = (stroke, d, width = 1.5) => `<path fill="none" stroke="${stroke}" stroke-width="${width}" d="${d}"/>`
const at = (x, y, image) => `<g transform="translate(${x} ${y})">${image}</g>`
const ball = (fill, cx, cy, r) => `<circle fill="${fill}" cx="${cx}" cy="${cy}" r="${r}"/>`
const wheel = x => ball(light, x, 13, 4) + ball(ink, x, 13, 2.5)
const gate = paint(sea, 'M3 18V3H17V18H15V7H5V18Z') + paint(gold, 'M3 3H17V6H3Z') + draw(ink, 'M5 6l2-3m2 3 2-3m2 3 2-3')
const barrel = paint(red, 'M6 4H14V17H6Z') + draw(light, 'M5 5h10M5 10h10M5 16h10')
const arrow = draw(light, 'M1 0h7M5-3l3 3-3 3')
const ring = color => ball(color, 10, 10, 9) + ball(ink, 10, 10, 7)
const bike = wheel(5) + wheel(15) + draw(gold, 'M5 13l3-6h5l-3 6H5m5 0-3-8H5m10 8L12 3h3', 1)
const battery = paint(green, 'M8 4H13V17H8Z') + paint(light, 'M9 2H12V5H9ZM8 6H13V8H8Z')
const person = ball(cyan, 0, 0, 2) + draw(cyan, 'M-2 8V4H2V8M0 4v4')
const scenes = {
  half: [
    paint('#a36d47', 'M2 8H13V18H2Z') + draw(gold, 'M3 9l9 8M3 17l9-8M2 8h11v10H2Z', 1) + draw(light, 'M18 2l-7 8m-2-6 2 6 6-1'),
    at(-6, 0, battery) + battery + at(6, 0, battery) + at(12, 0, battery),
    gate + draw(cyan, 'M10 17V9m-3 3 3-3 3 3'),
  ],
  half2: [
    barrel + draw(cyan, 'M17 8v5M3 8v5') + draw(light, 'M10 2V0'),
    at(-4, 1, barrel) + draw(gold, 'M8 4Q15-1 18 9m-4-2 4 2 1-4'),
    gate + draw(cyan, 'M9 8v9M13 8v9'),
  ],
  gta2: [
    ring(green) + draw(light, 'M5 10V8Q10 4 15 8v2M8 11h4l1 3H7Z'),
    paint(red, 'M1 8h3l3-4h7l3 4h2v6H1Z') + paint(cyan, 'M6 8l2-3h5l2 3Z') + ball(light, 5, 14, 2) + ball(light, 15, 14, 2),
    ring(gold) + draw(light, 'M5 11l3 3 7-8'),
  ],
  andreas: [
    bike,
    draw(cyan, 'M1 16H8V11L17 16M10 9V2M6 6l4-4 4 4'),
    ball(gold, 10, 9, 6) + paint(ink, 'M1 10H19V16H1Z') + draw(sea, 'M1 11h18M3 14h14M6 17h8'),
  ],
  hammer: [
    at(5, 4, person) + at(15, 4, person) + at(10, 8, person),
    paint(light, 'M4 2V16L8 12L11 18L14 16L11 10H17Z') + draw(gold, 'M8 3l3-2m4 4 2-2'),
    draw(gold, 'M3 16h14m-7 0V3') + paint(green, 'M11 2H18L15 6L18 9H11Z'),
  ],
}

export function gameGuide(id) {
  const [action, task, goal] = scenes[id]
  return `<svg viewBox="0 0 122 23" aria-hidden="true" shape-rendering="crispEdges">
    ${at(8, 1, action)}${at(35, 12, arrow)}${at(51, 1, task)}${at(79, 12, arrow)}${at(94, 1, goal)}
  </svg>`
}
