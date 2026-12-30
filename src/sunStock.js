import { offered } from './wares.js'
import { presents } from './presents.js'
import { clerk, counter, crackerStand, freezer, popperStand, rocketStand } from './sunPlan.js'
import { popperBands, popperRadius, popperTall, tissue, tissueEdge } from './popperPlan.js'

const oak = 0xaf693c,
  wood = 0x72452e,
  cream = 0xffebc8,
  white = 0xfffcf5,
  ink = 0x282730
const red = 0xd04332,
  gold = 0xffbd2c,
  jade = 0x228477,
  blue = 0x317cc3,
  steel = 0xb6b9b8
const lorries = ['truck-red', 'truck-blue', 'truck-yellow', 'truck-green', 'truck-purple']
const toyColors = lorries.map(id => presents[id].color)
const toySizes = { bear: [.374, .48, .306], rings: [.224, .353, .224], truck: [.378, .224, .208] }
function toy(parts, shop, id, x, y, d) {
  const { kind, color } = presents[id]
  const draw = kind === 'bear' ? teddy : kind === 'rings' ? rings : truck
  offered({ ...parts, shop }, id, [x, y, d], toySizes[kind], () => draw(parts, x, y, d, color),
    { open: true, arm: d < 4 ? 2.3 : shop.arm })
}
// What the ground floor sells, a list of products from the shared range for
// every shelf, lowest first.
const dumplings = ['sibirskie vareniki', 'russkie', 'vareniki sibirskie', 'russkie', 'sibirskie vareniki']
const treats = ['sushki korovka', 'ptichka pryanik', 'mishka belochka', 'zefir ptichka', 'alenka vdohnov limon']
const groceries = [
  'muka grechka ris makfa manka',
  'tushonka kabachok goroshek shproty kilka lecho',
  'sgush varenka alenka kakao gematogen semechki',
  'slon indian krasnodar yarlyk beseda pele',
]
const drinks = ['istochnik buratino nikola borjomi kremsoda', 'sol muka spichki gerkules hozmylo soda']
const iceCream = [['lasunka', 'sovcup', 'lakomka', 'stakan'], ['vafli', 'kopeek', 'fruktovoe', 'leningrad']]

export function shopkeeper({ produce: oval, box, cylinder }, sign, {
  position = clerk, skin = 0xffc599, hair = 0x613c2d, apron = 0x973443, shirt = 0xf2e9cf,
} = {}) {
  const [x, d] = position
  function curve(u, y, depth, a, b, c, color, lean, turn) {
    oval(x + u, y, d + depth, a, b, c, color, lean, turn)
  }
  for (const side of [-1, 1]) {
    box(x + side * 0.108, 0.381, d, 0.145, 0.697, 0.169, 0x394157)
    curve(side * 0.11, 0.06, -0.045, 0.082, 0.063, 0.148, ink)
  }
  curve(0, 0.871, 0, 0.218, 0.241, 0.166, apron)
  curve(0, 1.167, 0, 0.218, 0.328, 0.152, shirt)
  curve(0, 1.09, -0.056, 0.186, 0.289, 0.111, apron)
  box(x, 1.218, d - 0.148, 0.266, 0.223, 0.036, apron)
  cylinder(x, 1.431, d, 0.072, 0.169, skin)
  for (const side of [-1, 1]) {
    curve(side * 0.116, 1.359, -0.108, 0.024, 0.116, 0.02, apron, -0.35, -side * 0.108)
    curve(side * 0.206, 1.29, 0.005, 0.09, 0.13, 0.114, shirt)
    curve(side * 0.236, 1.199, -0.016, 0.071, 0.182, 0.085, shirt, 0.25, side * 0.19)
    curve(side * 0.256, 1.067, -0.156, 0.054, 0.172, 0.061, skin, 1.39, 0)
    curve(side * 0.238, 1.043, -0.366, 0.046, 0.14, 0.052, skin, 1.48, side * 0.14)
    curve(side * 0.218, 1.044, -0.502, 0.054, 0.033, 0.091, skin)
    curve(side * 0.174, 1.05, -0.49, 0.022, 0.02, 0.043, skin)
  }
  sign('badge', x + 0.054, 1.281, d - 0.17, 0.138, 0.043)
  curve(0, 1.594, 0, 0.14, 0.176, 0.138, skin)
  curve(0, 1.648, 0.041, 0.16, 0.16, 0.147, hair)
  curve(0, 1.735, 0.168, 0.103, 0.095, 0.105, hair)
  curve(-0.048, 1.72, -0.085, 0.114, 0.057, 0.064, hair, 0.19, 0.31)
  curve(0.088, 1.703, -0.072, 0.071, 0.06, 0.056, hair, 0.15, -0.53)
  for (const k of [-1, 1]) {
    curve(k * 0.132, 1.566, 0, 0.025, 0.039, 0.028, skin)
    curve(k * 0.142, 1.532, -0.014, 0.011, 0.014, 0.009, gold)
    curve(k * 0.134, 1.644, -0.039, 0.025, 0.078, 0.037, hair)
    curve(k * 0.057, 1.628, -0.117, 0.032, 0.006, 0.008, hair, 0, -k * 0.078)
    curve(k * 0.055, 1.597, -0.121, 0.023, 0.012, 0.01, white)
    curve(k * 0.054, 1.597, -0.13, 0.011, 0.012, 0.006, 0x47281b)
    curve(k * 0.054 - 0.003, 1.6, -0.136, 0.003, 0.003, 0.002, white)
    curve(k * 0.014, 1.51, -0.116, 0.019, 0.006, 0.007, 0xc46353, 0, k * 0.21)
  }
  curve(0, 1.564, -0.129, 0.017, 0.025, 0.022, 0xefac7e)
}

export function pastry({ box, produce: oval }, x, y, z, type) {
  if (type === 0) {
    oval(x, y, z, 0.079, 0.034, 0.074, 0xd48936)
    oval(x, y + 0.023, z, 0.055, 0.016, 0.048, 0xffe6a0)
    oval(x, y + 0.036, z, 0.019, 0.01, 0.02, 0xa93626)
  } else if (type === 1) {
    for (let i = -1; i <= 1; i++)
      oval(x + i * 0.043, y, z, 0.04, 0.046 - Math.abs(i) * 0.01, 0.069, i ? 0xdf932f : 0xf9b440)
    for (let j = -2; j <= 2; j++) oval(x, y + 0.045, z + j * 0.014, 0.014, 0.003, 0.004, 0x5e3724)
  } else if (type === 2) {
    oval(x, y, z, 0.082, 0.046, 0.058, 0xc76d24)
    for (let i = -1; i <= 1; i++)
      box(x + i * 0.029, y + 0.043 - Math.abs(i) * 0.005, z, 0.007, 0.006, 0.055, 0xf9c677, -0.31)
  } else {
    for (let i = 0; i < 3; i++) box(x, y + i * 0.016, z, 0.143, 0.016, 0.113, i === 1 ? 0x804726 : 0xe5a149)
    box(x, y + 0.044, z, 0.126, 0.011, 0.096, 0xffefc5)
    oval(x, y + 0.058, z, 0.023, 0.015, 0.024, 0x98282d)
  }
}
function teddy({ produce: o }, x, y, d, fur) {
  o(x, y + 0.17, d, 0.125, 0.147, 0.1, fur)
  o(x, y + 0.168, d - 0.073, 0.083, 0.093, 0.036, cream)
  o(x, y + 0.34, d, 0.139, 0.124, 0.121, fur)
  for (const k of [-1, 1]) {
    o(x + k * 0.096, y + 0.431, d, 0.051, 0.049, 0.042, fur)
    o(x + k * 0.096, y + 0.431, d - 0.034, 0.03, 0.03, 0.01, cream)
    o(x + k * 0.049, y + 0.351, d - 0.112, 0.013, 0.015, 0.009, ink)
    o(x + k * 0.105, y + 0.051, d - 0.069, 0.061, 0.061, 0.093, fur)
    o(x + k * 0.139, y + 0.18, d - 0.008, 0.047, 0.092, 0.047, fur, 0.35, k * 0.58)
    o(x + k * 0.026, y + 0.247, d - 0.098, 0.029, 0.021, 0.021, red)
  }
  o(x, y + 0.303, d - 0.097, 0.065, 0.046, 0.051, cream)
  o(x, y + 0.317, d - 0.147, 0.021, 0.013, 0.013, ink)
}
function truck({ box, produce: o }, x, y, d, color) {
  box(x, y + 0.077, d, 0.378, 0.063, 0.147, color)
  box(x - 0.118, y + 0.155, d, 0.122, 0.131, 0.14, color)
  box(x - 0.118, y + 0.163, d, 0.095, 0.062, 0.145, 0x87c8e7)
  box(x + 0.072, y + 0.147, d, 0.222, 0.087, 0.154, gold)
  for (const side of [-1, 1])
    for (const k of [-1, 1]) {
      o(x + k * 0.126, y + 0.044, d + side * 0.075, 0.052, 0.048, 0.025, ink)
      o(x + k * 0.126, y + 0.044, d + side * 0.096, 0.025, 0.024, 0.008, white)
    }
}
function rings({ cylinder, produce: oval }, x, y, d) {
  for (let i = 0; i < 5; i++) {
    const r = 0.112 - i * 0.014
    cylinder(x, y + 0.027 + 0.052 * i, d, r, 0.051, toyColors[i])
  }
  oval(x, y + 0.301, d, 0.052, 0.052, 0.052, red)
}

// Two open trays to the left of the rockets: boxes of little woodpeckers
// with their heads showing, and fat owls standing on their ends.
function firecrackers({ box, cylinder }, sign) {
  const { x, d } = crackerStand
  // They stand on the glass case, a little higher than the wooden counter.
  const top = .087
  for (const side of [-1, 1]) {
    const u = x + side * .224, small = side < 0
    box(u, 1.096 + top, d, .428, .16, .30, small ? 0xb8751c : 0x1c1924)
    box(u, 1.176 + top, d, .434, .014, .31, small ? 0x167f7a : 0xec1f78)
    sign(small ? 'petards' : 'owls', u, 1.095 + top, d - .152, .422, .14)
  }
  const left = x - .224
  for (let i = 0; i < 3; i++) {
    const u = left + (i - 1) * .137, y = 1.284 + top
    box(u, y, d + .07, .124, .2, .07, 0xf5b92c)
    sign('petardBox', u, y, d + .034, .124, .2)
    box(u, y - .032, d + .034, .128, .006, .072, 0x167f7a)
  }
  // An opened box lies in front, two rows deep.
  box(left, 1.205 + top, d - .07, .25, .045, .1, 0x8a5a1c)
  for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) {
    const u = left + (i - 5.5) * .0195, row = d - .092 + k * .044
    cylinder(u, 1.236 + top, row, .0074, .05, 0x9c4038)
    cylinder(u, 1.264 + top, row, .0082, .013, 0xf2c433)
  }
  const right = x + .224
  for (const k of [-1, 1]) {
    box(right + k * .104, 1.262 + top, d + .082, .196, .15, .044, 0x17151d)
    sign('owlBox', right + k * .104, 1.262 + top, d + .059, .194, .148)
  }
  for (let i = 0; i < 4; i++) {
    const u = right + (i - 1.5) * .096, row = d - .06 + .018 * (i % 2)
    cylinder(u, 1.238 + top, row, .0225, .12, 0x1d1a24)
    cylinder(u, 1.196 + top, row, .0232, .008, gold)
    cylinder(u, 1.3 + top, row, .0235, .016, 0xec1f78)
    cylinder(u + .003, 1.325 + top, row, .0045, .042, 0x3f9a3a, 0, -.16)
  }
}

// Party poppers stand in a red tray at the end of the row, with the twist of paper on top.
function partyPoppers({ box, cylinder }, sign) {
  const { x, d } = popperStand, top = .087
  box(x, 1.096 + top, d, .428, .16, .30, 0xa51f2b)
  box(x, 1.176 + top, d, .434, .014, .31, gold)
  sign('poppers', x, 1.095 + top, d - .152, .422, .14)
  for (let i = 0; i < 11; i++) {
    const back = i > 5, u = x + (i - (back ? 8 : 2.5)) * .068, row = d + (back ? .055 : -.065) + .01 * (i % 2), foot = 1.18 + top + (back ? .035 : 0)
    for (const [from, to, color] of popperBands) cylinder(u, foot + (from + to) / 2, row, popperRadius, to - from, color)
    cylinder(u, foot + popperTall + .006, row, .0085, .014, tissue)
    // The paper fans out above it.
    for (let j = 0; j < 8; j++) {
      const a = 2 * Math.PI * j / 8
      box(u + .0115 * Math.sin(a), foot + popperTall + .02, row + .0115 * Math.cos(a), .0125, .018, .003, j % 2 ? tissueEdge : tissue, a)
    }
  }
}

// A paper sleeve and a folded cone. The back row and the spare packs on
// the shelf use the same sheet as the price cards, all in one batch.
function rocket({ cylinder }, sign, x, y, d, turn, scale = 1) {
  const ring = (radius, height) => Array.from({ length: 17 }, (_, i) => {
    const a = (i - 8) * Math.PI / 8 + turn
    return [x + scale * radius * Math.sin(a), y + scale * height, d - scale * radius * Math.cos(a)]
  })
  sign.wrap('cap', [ring(.0003, .284), ring(.037, .218)])
  sign.wrap('sleeve', [ring(.032, .218), ring(.032, 0)])
  cylinder(x, y + .218 * scale, d, .037 * scale, .002, 0xd3b38c)
  cylinder(x, y, d, .032 * scale, .003, 0xb28c63)
}

// Slender wires fan out from the holes in the cardboard stand.
function sparkler({ cylinder }, x, d, rise, lean) {
  const band = (low, high, radius, colour) => {
    const mid = (low + high) / 2
    cylinder(x - mid * Math.sin(lean), 1.184 + mid * Math.cos(lean), d, radius, high - low, colour, 0, lean)
  }
  cylinder(x, 1.184, d, .011, .002, 0x362b22)
  band(-.004, rise - .004, .008, 0x963529)
  band(rise - .016, rise - .014, .0083, 0xe7d1a1)
  band(rise - .005, rise, .009, 0xe1cc9f)
  band(rise - .001, rise + .041, .0016, 0xb4b3ab)
  band(rise + .04, rise + .26, .0048, 0x80776b)
}

function till({ box, cylinder }, sign) {
  const x = 5.584, enamel = 0xe7ddc5, shadow = 0x564f48
  // Separate sliding drawer with a keyhole, a stepped case and a raised display.
  box(x, 1.091, 5.356, .54, .151, .463, 0xaaa79e)
  box(x, 1.088, 5.123, .505, .115, .012, shadow)
  box(x, 1.088, 5.115, .492, .102, .013, 0xd8d3c7)
  box(x, 1.101, 5.106, .177, .018, .019, shadow)
  cylinder(x + .197, 1.085, 5.106, .018, .012, steel, Math.PI / 2)
  box(x + .197, 1.085, 5.099, .004, .018, .004, ink)
  box(x, 1.171, 5.385, .489, .013, .382, shadow)
  box(x, 1.21, 5.385, .512, .072, .4, enamel)
  box(x, 1.291, 5.264, .45, .18, .103, enamel)
  box(x, 1.308, 5.211, .428, .126, .031, ink)
  sign('checkout', x, 1.308, 5.194, .396, .103)
  for (let i = -5; i <= 5; i++) box(x + i * .032, 1.382, 5.266, .015, .003, .052, shadow)
  // Keys and the paper roll face the seller. The end of the tape curls out over the slot.
  box(x - .142, 1.29, 5.436, .164, .089, .232, 0xc3baaa)
  box(x - .142, 1.337, 5.415, .133, .008, .023, ink)
  box(x - .142, 1.388, 5.426, .111, .109, .004, white, 0, -.22)
  box(x - .142, 1.452, 5.454, .111, .042, .004, white, 0, -.91)
  for (let i = 0; i < 7; i++) box(x - .142, 1.35 + i * .012, 5.415 + i * .00268, i % 3 ? .084 : .052, .003, .003, shadow)
  box(x + .089, 1.249, 5.449, .281, .01, .209, shadow)
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 4; k++)
      box(x - .025 + i * .045, 1.262, 5.377 + k * .047, .039, .025, .04, i === 0 ? red : i === 1 ? ink : white)
  // A shallow tray for change on the customer side.
  const green = 0x315a52
  box(x, 1.021, 5, .315, .011, .151, green)
  for (const side of [-1, 1]) {
    box(x + side * .151, 1.029, 5, .013, .024, .15, jade)
    box(x, 1.029, 5 + side * .069, .298, .024, .013, jade)
  }
  for (const [u, d, r] of [[.038, .014, .014], [.071, .002, .012], [-.055, -.01, .013]]) {
    cylinder(x + u, 1.029, 5 + d, r, .005, steel)
    cylinder(x + u, 1.032, 5 + d, r * .72, .002, u < 0 ? 0xd0b573 : white)
  }
}

function weighingScale({ box }, sign, d) {
  const x = 3.931
  box(x, 1.11, d, .407, .018, .318, ink)
  box(x, 1.18, d, .461, .127, .366, 0xe1e2d9)
  box(x, 1.182, d - .184, .436, .102, .013, ink)
  sign('weight', x - .053, 1.182, d - .192, .308, .087)
  for (let i = 0; i < 2; i++) box(x + .135 + .046 * i, 1.181, d - .194, .036, .049, .014, i ? red : jade)
  box(x, 1.251, d, .381, .017, .29, 0x65655f)
  box(x, 1.265, d, .472, .012, .361, steel)
  for (const k of [-1, 1]) {
    box(x + k * .231, 1.277, d, .01, .023, .36, 0xe3e1d6)
    box(x, 1.277, d + k * .176, .465, .023, .01, 0xe3e1d6)
  }
}

const pastries = ['vatrushka', 'bulochka', 'pirozhok', 'sloyka']
export function fitCounter(parts, sign, glass, upper, shop) {
  const { box, label, cylinder, panel } = parts
  const front = counter.front,
    back = counter.back,
    center = (front + back) / 2
  const trim = upper ? jade : 0x9a3b30
  const cabinet = (l, r, h) => {
    const x = (l + r) / 2,
      w = r - l
    box(x, 0.073, center, w - 0.045, 0.146, 0.818, 0x4c392f)
    box(x, (0.12 + h) / 2, center, w, h - 0.12, back - front, oak)
    box(x, h - 0.034, center, w, 0.066, 0.968, wood)
    if (h > 1) sign.top(l, r, h + .002, front - .014, back + .014)
    sign('veneer', x, h - .032, front - .017, w, .057)
    box(x, h - .064, front - .016, w, .009, .01, 0xe1b477)
    const panels = Math.ceil(w / 0.92)
    for (let i = 0; i < panels; i++) {
      const u = l + ((i + 0.5) * w) / panels
      box(u, h / 2 + 0.043, front - 0.015, w / panels - 0.062, h - 0.239, 0.034, trim)
      box(u, h / 2 + 0.043, front - 0.035, w / panels - 0.102, h - 0.282, 0.013, upper ? 0x43968a : 0xba5441)
      box(u, h - .099, front - .042, w / panels - .105, .008, .005, upper ? 0x74b2a2 : 0xde8160)
      // Cupboard fronts and recessed pulls on the staff side.
      box(u, h / 2 + .036, back + .005, w / panels - .027, h - .239, .022, wood)
      box(u, h / 2 + .036, back + .017, w / panels - .055, h - .261, .009, 0xb07046)
      box(u, h - .151, back + .024, .169, .043, .01, wood)
      box(u, h - .142, back + .032, .161, .013, .025, steel)
    }
    box(x, 0.158, front - 0.026, w, 0.02, 0.037, gold)
  }
  cabinet(4.31, counter.left, 1.016)
  cabinet(counter.right, 7.76, 1.016)
  cabinet(0.17, 4.305, 0.417)
  if (shop) {
    shop.wall(2.24, 0.21, center, 4.12, 0.42, back - front)
    shop.wall((4.31 + counter.left) / 2, 0.51, center, counter.left - 4.31, 1.01, back - front)
    shop.wall((counter.right + 7.76) / 2, 0.51, center, 7.76 - counter.right, 1.01, back - front)
  }
  for (let j = 0; j < 3; j++) {
    const y = 0.448 + j * 0.318
    if (j === 2) {
      // A narrow serving ledge leaves the upper trays visible from standing height.
      box(2.24, y, back - 0.229, 4.12, 0.034, 0.439, wood)
      sign.top(.18, 4.3, y + .019, back - .448, back - .01)
      box(2.24, y + .006, back - .449, 4.12, .008, .009, 0xdcaf72)
      panel(glass, [
        [0.19, y, front],
        [4.29, y, front],
        [4.29, y, center],
        [0.19, y, center],
      ])
      for (let i = 0; i <= 4; i++) box(0.19 + i * 1.024, y, front + 0.251, 0.026, 0.023, 0.501, steel)
    } else box(2.24, y, center, 4.12, 0.034, 0.867, cream)
    box(2.24, y - 0.018, front, 4.134, 0.053, 0.039, steel)
    box(2.24, y - .032, front - .019, 4.13, .011, .007, 0x585e5b)
    box(2.24, y + .003, front - .02, 4.13, .009, .006, white)
    if (j) box(2.24, y - .041, front + .024, 4.073, .017, .034, 0xfff2c5)
    if (j === 2) break
    for (let k = 0; k < 4; k++) {
      const x = 0.71 + k * 1.015
      box(x, y + .033, center, .962, .037, .726, upper ? 0xddd6c0 : 0x895532)
      if (!upper) {
        box(x, y + .052, center, .931, .003, .694, 0xe7c696)
        for (const side of [-1, 1]) {
          box(x + side * .474, y + .055, center, .015, .039, .724, oak)
          box(x, y + .055, center + side * .356, .936, .039, .014, oak)
        }
        box(x, y + .013, front - .028, .436, .109, .007, 0x6a4837)
      }
      for (let i = 0; i < (upper ? 2 : 5); i++)
        for (let l = 0; l < (upper ? 2 : 3); l++) {
          if (upper) toy(parts, shop, lorries[(k + i + j) % 5], x + (i - .5) * .46, y + .059, 5.15 + l * .35)
          else {
            const kind = (j + k) % 4, u = x + (i - 2) * 0.18, d = 5.115 + l * 0.229, before = parts.mark()
            pastry(parts, u, y + 0.088, d, kind)
            const pieces = parts.since(before)
            // The seller passes them over the counter.
            shop.offer(pastries[kind], u, y + 0.05, d, [0.165, 0.095, 0.15], { open: true, arm: 2.6, take: gone => parts.hide(pieces, gone) })
          }
        }
      if (!upper) sign(['cake', 'bun', 'pie', 'puff'][(j + k) % 4], x, y + 0.013, front - 0.033, 0.419, 0.094)
    }
  }
  for (let j = 0; j <= 4; j++) {
    const x = 0.19 + j * 1.024
    for (const d of [front, back - 0.04]) box(x, 0.754, d, 0.029, 0.664, 0.03, steel)
    box(x, .754, front - .016, .007, .66, .004, white)
    if (j < 4) {
      label(glass, x + 0.512, 0.765, front, 1, 0.612, 0, -1)
      // A pair of pale streaks in each glass panel.
      for (const [offset, w] of [[.055, .072], [.156, .018]]) {
        const u = x + offset
        panel(glass, [[u, .461, front], [u + w, .461, front], [u + w + .29, 1.038, front], [u + .29, 1.038, front]])
      }
    }
  }
  label(glass, 4.287, 0.767, center, 0.896, 0.641, 1, 0)
  if (upper) {
    for (let k = 0; k < 3; k++)
      toy(parts, shop, ['teddy', 'teddy-cream', 'teddy-dark'][k], 1.05 + k * .58, 1.103, center + .178)
    toy(parts, shop, 'pyramid', 3.47, 1.103, center + 0.168)
    // The divider at x matches the pickup target in sunAction.
    const { x, d, pack } = rocketStand
    // A direct hit on the toys wins over the wide till prompt. The trays
    // themselves still stop the ray before it reaches the toys behind them.
    shop.wall(3.64, 1.24, d, 1.40, .3, .30)
    shop.wall(x, 1.30, d, .896, .57, .31)
    for (const side of [-1, 1]) {
      const u = x + side * .224
      box(u, 1.096, d, .428, .16, .30, side < 0 ? 0x271d45 : 0x10464e)
      box(u, 1.176, d, .434, .014, .31, 0xab8050)
      box(u, 1.182, d, .421, .004, .295, 0xccac7e)
      sign(side < 0 ? 'rockets' : 'sparklers', u, 1.095, d - .152, .422, .14)
    }
    for (let i = 0; i < pack; i++) {
      const back = i >= 3, row = d + (back ? .066 : -.066)
      const u = x - .224 + (i % 3 - 1) * .133 + (back ? .024 : -.024), h = back ? 1.392 : 1.34
      rocket(parts, sign, u, h, row, .36 * Math.sin(i * 2))
      cylinder(u - .02, 1.184, row, .011, .002, 0x362b22)
      box(u - .02, (h + 1.18) / 2, row, .012, h - 1.18, .012, 0xcfa572)
      cylinder(u, h - .052, row, .014, .104, 0xad794d)
      for (const y of [h - .028, h - .085]) {
        cylinder(u, y, row, .015, .013, 0x413630)
        box(u - .014, y, row, .026, .012, .018, 0x413630)
      }
      cylinder(u + .014, h - .124, row - .006, .0021, .054, 0x286148, -.25, .55)
      sparkler(parts, x + .224 + (i - 2.5) * .055, d + (i % 2 ? .044 : -.044), .09 + .016 * (i % 3), (2.5 - i) * .034)
    }
    firecrackers(parts, sign)
    partyPoppers(parts, sign)
  } else {
    shopkeeper(parts, sign)
    const ledge = center + 0.184
    weighingScale(parts, sign, ledge)
    for (let i = 0; i < 2; i++) {
      cylinder(1.02 + i * 0.29, 1.255, ledge, 0.114, 0.306, i ? 0xebac60 : 0xab5251)
      cylinder(1.02 + i * 0.29, 1.413, ledge, 0.118, 0.032, gold)
      sign(i ? 'ginger' : 'candy', 1.02 + i * 0.29, 1.263, ledge - 0.116, 0.183, 0.104)
    }
  }
  till(parts, sign)
}

// Four wire baskets across and two deep in an open-topped freezer. The
// packets lie face up with their feet towards the customer.
export function iceBaskets({ box }, classics, { x, d, w, deep: side = 0.45, floor = 0.822, turn = Math.PI }) {
  const pitch = (w - 0.13) / 4
  for (let i = 0; i < 4; i++) {
    const u = x + (i - 1.5) * pitch
    if (i) box(u - pitch / 2, floor + 0.05, d, 0.014, 0.1, 2 * side, white)
    for (const [k, keys] of iceCream.entries()) {
      const key = keys[i], tub = key === 'fruktovoe'
      const { size: [a, b, c] } = classics.slots.get(key).pack
      const deep = tub ? c : b
      const across = Math.floor((pitch - 0.03) / (a + 0.006)), rows = Math.floor(side / (deep + 0.004))
      for (let m = 0; m < across * rows; m++) {
        if ((m * 7 + i * 5 + k * 3) % 19 === 4) continue
        const z = d + (k ? -0.5 : 0.5) * side + (Math.floor(m / across) - (rows - 1) / 2) * side / rows
        const layer = tub ? 0 : Math.max(0, Math.floor(0.1 / c) - 1)
        for (let n = 0; n <= layer; n++)
          classics.place(key, u + (m % across - (across - 1) / 2) * (pitch - 0.03) / across, floor + n * c, z,
            turn + ((m * 5 + n * 3) % 7 - 3) * 0.02, { flat: !tub })
      }
    }
  }
  box(x, floor + 0.05, d, w - 0.1, 0.1, 0.014, white)
}

function chest(parts, sign, glass, upper, classics, shop) {
  const { box, panel } = parts
  const [left, right, front, back] = freezer
  const x = (left + right) / 2,
    d = (front + back) / 2,
    w = right - left
  // Keep the plinth just inside the case. A rolling item could otherwise
  // stop under the front lip, out of reach from the aisle.
  box(x, 0.06, d, w - 0.012, 0.119, back - front - 0.014, ink)
  box(x, 0.465, d, w, 0.711, 0.96, upper ? oak : white)
  box(x, 0.476, back, w - 0.035, 0.647, 0.045, upper ? jade : blue)
  sign(upper ? 'game' : 'cold', x, 0.477, back + 0.029, w - 0.04, 0.623, 0, 1)
  for (const k of [-1, 1]) {
    const end = x + (k * (w - 0.053)) / 2
    box(end, 0.871, d, 0.077, 0.179, 0.974, upper ? wood : 0x337ca6)
    if (!upper) {
      sign('cold', end + k * 0.033, 0.57, d, 0.839, 0.275, k, 0)
      for (let n = 0; n < 7; n++) box(end + k * 0.035, 0.211 + 0.022 * n, d, 0.026, 0.009, 0.614, steel)
    }
  }
  if (upper) {
    for (let i = 0; i < 6; i++) {
      if (i % 2 === 0) toy(parts, shop, 'pyramid', left + 0.265 + i * 0.397, 0.827, d + 0.16)
      else toy(parts, shop, lorries[i % 5], left + .2 + i * .397, .826, d + .16)
      box(left + 0.29 + i * 0.393, 1.006, d - 0.174, 0.37, 0.361, 0.17, toyColors[i % 5])
      sign(i % 2 ? 'gameBox' : 'blocksBox', left + .29 + i * .393, 1.007, d - .082, .36, .31, 0, 1)
    }
    return
  }
  for (const z of [front, back]) {
    box(x, .875, z, w, .151, .055, blue)
    box(x, .948, z, w, .013, .045, 0xb7d9e2)
    box(x, .956, z, w, .006, .014, 0x4b636e)
  }
  // Thermostat and pilot lights just below the sliding glass.
  box(right - .203, .878, back + .029, .254, .089, .016, 0x223842)
  for (let i = 0; i < 2; i++) box(right - .285 + i * .041, .878, back + .038, .023, .023, .006, i ? gold : 0x70d475)
  parts.cylinder(right - .138, .878, back + .045, .032, .023, white, Math.PI / 2)
  box(right - .142, .895, back + .057, .006, .02, .003, ink, 0, 0, .24)
  iceBaskets(parts, classics, { x, d, w })
  for (const end of [left + 0.074, x, right - 0.074]) box(end, 0.95, d, 0.041, 0.035, 0.937, white)
  panel(glass, [
    [left, 0.948, front],
    [right, 0.948, front],
    [right, 0.948, back],
    [left, 0.948, back],
  ])
  for (const k of [-1, 1]) {
    for (const side of [-1, 1]) box(x + k * .082, .971, d + side * .091, .036, .046, .028, steel)
    box(x + k * .082, .994, d, .04, .021, .21, white)
  }
}

// Rye loaves turned out of rectangular tins, scored white batons leaning
// against the back of their bins. Keep the cuts on the curve of the crust.
function loaf({ box, produce }, x, shelf, rye, seed) {
  const a = .45 + .11 * Math.sin(seed * 7), c = Math.cos(a), s = Math.sin(a)
  const d = 8.081 + .016 * Math.cos(seed * 5)
  if (rye) {
    const h = .145 + .012 * Math.sin(seed), y = shelf + .024 + h * c + .079 * s
    const crust = [0x965128, 0x78401d, 0x89451c][seed % 3]
    box(x, y, d, .206, h * 2, .158, 0xba7b42, 0, -a)
    produce(x, y + .063 * s, d - .063 * c, .108, h + .009, .055, crust, -a)
    box(x, y + h * c, d + h * s, .201, .004, .147, 0xab6535, 0, -a)
  } else {
    const h = .206 + .012 * Math.cos(seed), y = shelf + .022 + Math.hypot(h * c, .092 * s)
    produce(x, y, d, .098, h, .092, [0xe89539, 0xd78131, 0xf5ac47][seed % 3], -a)
    for (const f of [-.53, -.18, .17, .52]) {
      const t = f * h, r = Math.sqrt(1 - f * f)
      produce(x, y + t * c + .089 * r * s, d + t * s - .089 * r * c, .071 * r, .012, .014, 0xffda8f, -a, .35)
    }
  }
}

export function stockRoom(parts, sign, glass, upper, classics, shop) {
  const { box, cylinder, label } = parts
  chest(parts, sign, glass, upper, classics, shop)
  // The wall case faces right, into the customer aisle.
  for (const side of [1.17, 2.975, 4.735]) box(0.486, 1.06, side, 0.666, 2.129, 0.069, wood)
  box(0.192, 1.06, 2.96, 0.052, 2.12, 3.585, 0x5a4437)
  box(0.512, 2.145, 2.96, 0.697, 0.127, 3.635, oak)
  for (let m = 0; m < 2; m++) {
    box(0.642, 2.364, 2.06 + 1.79 * m, 0.116, 0.384, 1.799, wood)
    sign(
      upper ? (m ? 'dolls' : 'blocks') : m ? 'sweets' : 'freezer',
      0.709,
      2.369,
      2.06 + 1.79 * m,
      1.74,
      0.358,
      1,
      0,
    )
    if (!upper && !m) label(glass, 0.82, 1.08, 2.059, 1.699, 1.943, 1, 0)
    for (let j = 0; j <= 5; j++) {
      const y = 0.101 + j * 0.396
      box(0.51, y, 2.06 + m * 1.79, 0.598, 0.053, 1.756, upper ? white : cream)
      if (j === 5) continue
      if (!upper) {
        classics.row({
          keys: (m ? treats : dumplings)[j].split(' '), x: 0.218, y: y + 0.027, d: 2.06 + m * 1.79,
          nx: 1, nd: 0, length: 1.72, front: 0.572, room: 0.34, gain: 0.95,
        })
        continue
      }
      for (let i = 0; i < 6; i++) {
        const z = 1.356 + m * 1.79 + i * 0.282
        const index = (j + Math.floor(i / 3)) % 4
        box(0.567, y + 0.182, z, 0.37, 0.303, 0.264, toyColors[index])
        sign(['gameBox', 'blocksBox', 'dollsBox'][index % 3], .757, y + .182, z, .257, .254, 1, 0)
        if (i % 2) sign('toyPrice', 0.817, y, z, 0.167, 0.051, 1, 0)
      }
    }
  }
  if (!upper) {
    for (let i = 0; i < 3; i++) box(0.835, 1.068, 1.17 + i * 0.9, 0.069, 2.08, 0.039, steel)
    box(0.871, 1.06, 2, 0.055, 0.459, 0.041, ink)
  }

  // Back stock sits behind the serving counter on both floors.
  const labels = upper ? ['toys', 'blocks', 'fire'] : ['bread', 'sweets', 'bread']
  for (let section = 0; section < 3; section++) {
    const x = 1.488 + section * 2.49
    box(x, 1.085, 8.384, 2.488, 2.127, 0.118, upper ? 0x775540 : 0x673f29)
    for (const k of [-1, 1]) box(x + k * 1.222, 1.107, 8.126, 0.045, 2.192, 0.683, wood)
    box(x, 2.329, 8.006, 2.487, 0.481, 0.334, wood)
    sign(labels[section], x, 2.33, 7.834, 2.407, 0.446)
    const fire = upper && section === 2
    for (let j = 0; j <= 4; j++) {
      const y = 0.107 + 0.493 * j
      box(x, y, 8.13, 2.418, 0.048, 0.666, upper ? 0xe5d9bd : oak)
      box(x, y - 0.008, 7.79, 2.431, 0.051, 0.028, 0x614535)
      if (j === 4) continue
      if (fire) {
        for (let i = 0; i < 7; i++) {
          const a = x - 1.008 + i * 0.336
          const type = (j + Math.floor(i / 2)) % 4
          if (j === 2) {
            // Packaged rockets in upright tubes.
            cylinder(a, y + 0.144, 8.08, 0.118, 0.225, ink)
            for (let n = -1; n <= 1; n++) rocket(parts, sign, a + n * .069, y + .197, 8.08, n * .37 + i * .12, .89)
            sign('sky' + type, a, y + 0.15, 7.96, 0.162, 0.183)
          } else {
            box(a, y + 0.217, 8.061, 0.323, 0.371, 0.329, ink)
            sign('sky' + type, a, y + 0.217, 7.895, 0.317, 0.362)
          }
        }
      } else if (upper) {
        if (section === 0 && j === 2) {
          for (let i = -2; i <= 2; i++) toy(parts, shop, i % 2 ? 'teddy-cream' : 'teddy', x + i * .467, y + .024, 8.061)
        } else if (j === 1 || (j === 3 && section === 0)) {
          for (let i = -2; i <= 2; i++) {
            if (j === 1) toy(parts, shop, lorries[i + 2], x + i * .457, y + .025, 8.064)
            else toy(parts, shop, 'pyramid', x + i * 0.44, y + 0.024, 8.082)
          }
        } else
          for (let k = 0; k < 5; k++) {
            const u = x + (k - 2) * 0.47
            box(u, y + 0.233, 8.095, 0.445, 0.399, 0.357, toyColors[(j + k) % 5])
            sign(['dollsBox', 'blocksBox', 'gameBox'][j % 3], u, y + .233, 7.911, .435, .374)
          }
      } else if (section === 1 || j === 0) {
        classics.row({
          keys: (section === 1 ? groceries[j] : drinks[section / 2]).split(' '), x, y: y + 0.024, d: 8.44,
          nx: 0, nd: -1, length: 2.38, front: 0.645, room: 0.4, gain: 0.95,
        })
        continue
      } else {
        for (let k = 0; k < 8; k++) {
          const u = x - 1.006 + k * .288, before = parts.mark()
          loaf(parts, u, y, section === 2, j * 8 + k)
          const pieces = parts.since(before)
          shop.offer(section ? 'darnitsky' : 'nareznoy', u, y + 0.03, 8.08, [0.24, 0.37, 0.3], { take: gone => parts.hide(pieces, gone) })
        }
        // Slatted bins with brass corner straps.
        box(x, y + .289, 8.235, 2.38, .095, .122, wood, 0, -.45)
        for (const h of [.055, .115]) box(x, y + h, 7.87, 2.356, .046, .035, h < .1 ? oak : 0xcc8c53)
        for (let k = -2; k <= 2; k++) {
          const u = x + k * .576
          box(u, y + .103, 8.073, .024, .158, .401, wood)
          box(u, y + .088, 7.85, .036, .127, .017, 0xb79759)
        }
      }
      for (let k = -1; k <= 1; k++)
        sign(
          upper ? 'toyPrice' : section ? 'darnitsky' : 'nareznoy',
          x + k * 0.795,
          y - 0.005,
          7.766,
          0.175,
          0.067,
        )
    }
  }
}
