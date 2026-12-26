import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pieces } from './pickerModel.js'
import { ankleHeight, calf, handDown, thigh, upperArm } from './bodyShape.js'

// Figure coordinates run from the soles up, looking along -Z. All the
// colour lives in the vertices, including the scarf print and the paper.
const { PI, sin, cos } = Math
const dark = 0x302626, cream = 0xffedca, gold = 0xe2ab48, white = 0xfff9de, claret = 0x9f3541
const sides = [-1, 1]
const neighbours = {
  vera: { size: .908, width: .245, skin: 0xecaf8a, hair: 0xbdb3a4, coat: 0x416a67, trim: 0x294a49, pants: 0x40384a, shoe: 0x563e3b, wool: 0xd49036 },
  tamara: { size: .968, width: .206, skin: 0xeaa17a, hair: 0x673023, coat: 0xc45a35, trim: 0x833320, pants: 0x344b65, shoe: 0x934435, wool: 0x368083 },
  pavel: { size: 1.011, width: .25, skin: 0xdb9c78, hair: 0xbdb5a8, coat: 0x885438, trim: 0x553324, pants: 0x434841, shoe: 0x3a2d28, wool: 0x803342 },
}

// Print little sprigs on the rounded silk. The stems hug the sides of the
// hood and the blossoms get smaller towards the crown.
function kerchief({ oval, wire, rod }) {
  const cloth = 0x9c3044, seam = 0xf4b557
  oval(cloth, 0, .144, .055, .164, .188, .149, 0, 24)
  for (const side of sides) {
    wire(cloth, .031, [0, .296, -.039], [side * .118, .25, -.052], [side * .145, .164, -.04],
      [side * .131, .067, -.066], [side * .067, -.018, -.101], [0, -.019, -.113])
    wire(seam, .007, [0, .294, -.071], [side * .108, .245, -.085],
      [side * .135, .166, -.071], [side * .114, .066, -.091], [side * .044, -.01, -.132])
    for (const [x, y, z] of [[.141, .222, -.078], [.143, .143, -.073], [.118, .052, -.093]]) {
      oval(cream, side * x, y, z, .012, .012, .007, 0, 6)
      oval(gold, side * x, y, z - .006, .006, .006, .003, 0, 6)
    }
    oval(cloth, side * .103, .023, .052, .067, .123, .113, side * -.31)
    oval(cloth, side * .033, -.06, -.124, .024, .073, .02, side * .54)
    oval(seam, side * .045, -.079, -.14, .021, .006, .007, side * .54)
  }
  oval(cloth, 0, -.024, -.131, .042, .032, .032)
  const point = (u, v) => [.165 * cos(v) * sin(u), .144 + .19 * sin(v), .055 + .15 * cos(v) * cos(u)]
  for (let i = -4; i <= 4; i++) for (let j = -1; j <= 2; j++) {
    const u = i * .409 + (j % 2) * .16, v = .445 * j, bud = point(u, v)
    rod(0x6d9a71, bud, point(u + .09, v - .142), .004, .002, 4)
    if ((i + j) % 2) oval(seam, ...bud, .008, .008, .008, 0, 6)
    else {
      for (let k = 0; k < 5; k++) {
        const a = k * 2 * PI / 5
        oval(cream, ...point(u + .07 * cos(a), v + .061 * sin(a)), .007, .007, .007, 0, 5)
      }
      oval(gold, ...bud, .008, .008, .008, 0, 6)
    }
  }
}

function portrait(p, id, { skin, hair }) {
  const { oval, wire, ring, rod } = p
  const young = id === 'tamara', whiskers = id === 'pavel'
  const shadow = young ? 0x48231e : 0x726159
  oval(skin, 0, .14, -.005, .139, .156, .136, 0, 24)
  oval(skin, 0, .085, -.033, .116, .102, .111, 0, 18)
  // The eyes, highlights and smile are separate joints.
  for (const s of sides) {
    oval(skin, s * .133, .126, 0, .026, .042, .024)
    oval(0xc17b68, s * .144, .13, -.017, .01, .022, .006)
    oval(young ? 0xdd8668 : 0xe38d78, s * .079, .103, -.112, .026, .014, .008, s * .12)
    if (young) {
      for (const [x, y] of [[.077, .105], [.084, .099], [.089, .109]]) oval(0xac5b46, s * x, y, -.121, .0026, .0026, .002, 0, 6)
      ring(gold, s * .145, .081, -.016, .018, .0036)
    } else {
      wire(0xb87561, .002, [s * .075, .138, -.119], [s * .091, .14, -.107], [s * .097, .138, -.102])
    }
    wire(shadow, whiskers ? .009 : .0053, [s * .023, .18, -.135], [s * .048, .187, -.129], [s * .079, .178, -.116])
    oval(hair, s * .114, .203, -.037, .036, .079, .069, s * .34)
    if (id === 'vera') {
      ring(0x674537, s * .054, .137, -.149, .041, .0034)
      rod(0x674537, [s * .094, .142, -.149], [s * .146, .162, -.01], .0037)
      oval(gold, s * .092, .145, -.15, .006, .005, .005)
      oval(hair, s * .094, .243, -.083, .046, .029, .037, -s * .67)
    }
    if (whiskers) {
      oval(hair, s * .027, .084, -.146, .038, .018, .016, -s * .29)
      oval(0x9a9083, s * .05, .078, -.139, .022, .011, .008, -s * .52)
    }
  }
  oval(skin, 0, .126, -.136, .019, .035, .019)
  oval(whiskers ? 0xd48a6b : 0xe29875, 0, .111, -.148, young ? .02 : .029, .021, whiskers ? .036 : .025)
  if (id === 'vera') {
    wire(0x654339, .0033, [-.014, .145, -.15], [0, .149, -.153], [.014, .145, -.15])
    oval(hair, -.021, .262, -.046, .115, .043, .066, -.205)
    kerchief(p)
  } else {
    oval(hair, 0, .166, .043, .15, .153, .125, 0, 18)
    if (young) {
      oval(hair, .039, .248, -.053, .113, .057, .079, -.46)
      oval(0x88402b, .034, .256, -.092, .081, .025, .035, -.49)
      oval(hair, -.077, .242, -.069, .076, .044, .053, .61)
      oval(hair, 0, .112, .104, .127, .117, .065)
      ring(0x358d94, 0, .197, .155, .055, .015)
      oval(hair, 0, .13, .208, .073, .127, .075, .05, 14)
      oval(hair, .029, .029, .235, .053, .074, .051, .36)
    } else {
      // Short peak, dark band, a button and six gores of slate-blue wool.
      const wool = 0x35485b
      oval(0x202a35, 0, .215, .001, .154, .041, .164, 0, 18)
      oval(0x202a35, 0, .209, -.121, .148, .023, .089, 0, 16)
      oval(wool, 0, .24, -.019, .177, .092, .174, .047, 22)
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3
        wire(0x536577, .003, [0, .33, -.019], [.117 * cos(a), .31, -.019 + .116 * sin(a)],
          [.169 * cos(a), .269, -.019 + .166 * sin(a)])
      }
      oval(0x263649, 0, .336, -.019, .021, .012, .021)
    }
  }
}

function jacket({ turn, oval, wire, slab, rod }, id, { width: w, coat, trim, skin }) {
  const young = id === 'tamara', leather = id === 'pavel'
  rod(skin, [0, .48, 0], [0, .675, 0], .078)
  const hem = young ? -.055 : -.104, depth = .153 / w
  turn(coat, 0, 0, 0, [[0, hem], [w, hem], [w * 1.03, hem + .025], [w, .055],
    [w * (young ? .82 : .95), .21], [w, .36], [w * .98, .473], [w * .81, .525], [.082, .568], [0, .56]], depth, 22)
  turn(trim, 0, 0, 0, [[w * 1.01, hem + .006], [w * 1.04, hem + .025], [w * 1.03, hem + .042]], depth, 22)
  wire(trim, .009, [0, hem + .023, -.156], [0, .085, -.151], [0, .21, young ? -.125 : -.146],
    [0, .35, -.155], [0, .45, -.151], [0, .55, -.086])
  for (const s of sides) {
    const a = w * s * .67
    wire(trim, .011, [a * .75, .137, -.13], [a, .086, -.113], [a * 1.22, .017, -.092])
    oval(leather ? 0xe1c19a : trim, s * .082, .495, -.105, .048, .097, .045, -s * .47)
    if (leather) {
      slab(0x633e2e, s * .134, .356, -.131, .113, .034, .013)
      oval(gold, s * .134, .353, -.14, .006, .006, .006)
    }
  }
  if (young) {
    // Ribbed cuffs, sailor stripes at the neckline and a small enamel pin.
    for (let i = 0; i < 5; i++) oval(i % 2 ? 0x344663 : cream, 0, .434 + i * .027, -.149 + .007 * i, .03 + i * .008, .015, .013)
    oval(gold, .113, .387, -.138, .022, .022, .01)
    oval(0x337476, .113, .387, -.143, .016, .016, .009)
    slab(cream, 0, .33, -.168, .013, .038, .009)
  } else {
    for (const y of [-.061, .037, .135, .233, .331, .429])
      oval(leather ? 0xae8b5b : 0xf2cc87, .017, y, -.154, .011, .011, .008)
  }
}

function woollens({ oval, slab, ring }, id, { wool }) {
  oval(wool, 0, .562, -.027, .187, .078, .153)
  ring(cream, 0, .592, -.027, .168, .006, PI / 2, .855)
  oval(wool, .074, .428, -.164, .052, .158, .027, .14)
  for (const y of [.306, .33]) slab(cream, .09, y, -.186, .078, .009, .007, .14)
  if (id === 'tamara') {
    // This hat moves with the head, so it is made as another joint below.
    oval(0x194850, -.067, .538, -.157, .073, .023, .025, .34)
  }
}

function boot({ oval, rod, wire, ring }, id, { shoe }) {
  const young = id === 'tamara', sole = young ? cream : dark
  oval(sole, 0, -ankleHeight + .021, -.044, .078, .021, .151)
  oval(shoe, 0, -.05, -.05, .074, .059, .139)
  rod(shoe, [0, -.055, 0], [0, .076, 0], .078, .089, 14)
  ring(young ? cream : dark, 0, .07, 0, .088, .007, PI / 2)
  for (let i = 0; i < 3; i++) {
    const z = -.114 + i * .016
    wire(young ? cream : 0x6d5b4d, .004, [-.035, -.006 + i * .007, z], [0, .002 + i * .009, z], [.035, -.006 + i * .007, z])
  }
}

function sleeve({ turn, ring }, lower, { coat, trim }) {
  const length = lower ? handDown - .043 : upperArm
  turn(coat, 0, 0, 0, [[0, -length - .05], [.058, -length - .023], [.071, -length + .011],
    [.078, -.1], [lower ? .073 : .084, 0], [.061, .055], [.033, .074], [0, .078]], 1, 12)
  if (lower) {
    turn(trim, 0, 0, 0, [[.061, -length - .022], [.072, -length], [.074, -length + .04]], 1, 12)
    ring(coat, 0, -length + .016, 0, .073, .004, PI / 2)
  }
}

function hands({ oval, rod }, skin, open) {
  if (!open) {
    oval(skin, 0, -.008, 0, .052, .055, .061)
    oval(skin, .037, .007, -.035, .026, .033, .031)
    for (let i = -1; i <= 1; i++) oval(skin, .026, -.035, i * .027, .029, .021, .017)
    return
  }
  oval(skin, 0, 0, 0, .048, .059, .03)
  oval(skin, -.044, .01, -.002, .017, .045, .018, .69)
  for (let i = 0; i < 4; i++) {
    const x = .022 * (i - 1.5), y = [.098, .107, .1, .081][i]
    rod(skin, [x, .032, 0], [1.32 * x, y, -.006], .012, .01)
    oval(skin, 1.32 * x, y, -.006, .01, .011, .01, 0, 6)
  }
}

function basket({ turn, rod, wire, ring }) {
  const willow = 0xb87936, straw = 0xf2c479
  turn(0x946133, 0, 0, 0, [[0, -.368], [.107, -.368], [.131, -.17], [.12, -.17], [.1, -.351], [0, -.351]], 1.6, 20)
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12
    rod(straw, [.105 * cos(a), -.363, .168 * sin(a)], [.134 * cos(a), -.163, .213 * sin(a)], .006, .008, 5)
  }
  for (let i = 0; i <= 10; i++) ring(i % 3 ? willow : straw, 0, -.36 + i * .0193, 0, .108 + .0024 * i,
    i === 10 || !i ? .011 : .006, PI / 2, 1.6)
  for (const x of [-.009, .009]) {
    wire(x < 0 ? willow : straw, .011, [x, -.194, -.209], [x, -.081, -.148], [x, -.007, -.064],
      [x, 0, 0], [x, -.007, .064], [x, -.081, .148], [x, -.194, .209])
  }
}

function marketBag({ slab, oval, wire }) {
  const canvas = 0xedd1a3, seam = 0xa57251
  slab(canvas, 0, -.283, 0, .147, .272, .317)
  for (const side of sides) {
    const x = side * .074
    wire(seam, .012, [x, -.148, -.107], [x * .48, -.047, -.08], [0, 0, 0], [x * .48, -.047, .08], [x, -.148, .107])
    for (const z of [-.108, .108]) slab(seam, x, -.283, z, .011, .272, .019)
    slab(0xb88862, x, -.167, 0, .01, .012, .317)
    // A stylised poppy and its two leaves on each side.
    wire(0x496458, .005, [x, -.381, .025], [x * 1.04, -.316, 0], [x * 1.05, -.25, 0])
    for (const sign of sides) {
      oval(0x65815d, x * 1.07, -.312, .035 * sign, .005, .017, .038)
      oval(0xb53121, x * 1.06, -.248, .032 * sign, .005, .031, .031)
    }
    oval(0xe6532b, x * 1.1, -.221, .002, .006, .034, .032)
    oval(dark, x * 1.16, -.25, 0, .005, .014, .014)
  }
}

function shopping({ turn, oval, rod, wire }, vera) {
  // A baton, a milk bottle with a blue cap and the tops of the greens.
  const h = vera ? -.182 : -.146
  const bread = [0, h + .017, -.073]
  oval(0xd99642, 0, 0, 0, .063, .145, .06, 0, 14).rotateX(-.34).translate(...bread)
  for (let i = 0; i < 3; i++) {
    const y = .05 + i * .028, z = -.057 + i * .007
    wire(0xffcf7c, .007, [-.047, y - .01, z + .026], [0, y, z], [.044, y + .007, z + .026]).rotateX(-.34).translate(...bread)
  }
  turn(0xe9e4cd, 0, h, .049, [[0, -.157], [.047, -.157], [.047, .048], [.044, .068],
    [.025, .096], [.025, .12], [0, .12]], 1, 12)
  rod(0x35759e, [0, h + .118, .049], [0, h + .135, .049], .029)
  rod(0x6298b4, [0, h + .016, .049], [0, h + .028, .049], .048)
  for (let i = -2; i <= 2; i++) rod(i % 2 ? 0x779944 : 0x43653e, [0, h - .074, .105],
    [i * .029, h + .19 + .032 * cos(i * 7), .164 + .023 * sin(2 * i)], .01, .007, 6)
  if (vera) for (const side of sides) {
    oval(side === 1 ? 0xa2af40 : 0xa82a26, side * .076, h, -.009, .049, .049, .049)
    rod(0x725432, [side * .076, h + .04, -.009], [side * .072, h + .056, -.01], .004)
  }
}

function newspaper({ slab, rod }) {
  const stock = 0xdad4bb, ink = 0x514f48
  slab(stock, .083, .136, 0, .276, .34, .016)
  slab(0xf5eed6, .078, .14, .009, .273, .333, .003)
  rod(0xb0ab97, [-.055, -.034, 0], [-.055, .306, 0], .009)
  for (const face of [-1, 1]) {
    const at = (x, y, w, h, color, depth = .012) => slab(color, .081 + face * x, y, face * depth, w, h, .002)
    // The name in large type on the front of the folded local paper.
    if (face < 0) {
      const letters = ['111100100100100', '010101111101101', '111001011001111',
        '111100110100111', '111010010010010', '010101111101101']
      for (const [i, text] of letters.entries()) for (let j = 0; j < text.length; j++)
        if (text[j] === '1') at(-.108 + .039 * i + .01 * (j % 3), .282 - .008 * Math.floor(j / 3), .0101, .0081, claret)
    } else at(0, .265, .24, .017, ink)
    at(0, .236, .245, .003, ink)
    at(0, .212, .192, .012, ink)
    at(-.044, .149, .149, .091, 0x8f9186)
    at(-.072, .151, .052, .057, 0xbebfb0, .0145)
    at(-.016, .142, .049, .039, ink, .0145)
    at(-.042, .111, .145, .013, ink, .017)
    for (let col = -1; col <= 1; col++) for (let row = 0; row < (col === 1 ? 18 : 9); row++) {
      const width = row % 6 === 4 ? .048 : .071
      at(.083 * col + (width - .071) / 2, .019 + .0096 * row, width, .003, ink)
    }
  }
}

// Assign each piece one joint in its own coordinates. The hands, shopping,
// eyes and boots can all move independently in a single draw.
export function* shopperModel(id) {
  const palette = neighbours[id], { pants, skin, size, wool } = palette
  const names = [], chunks = []
  function* joint(name, draw) {
    const p = pieces()
    draw(p)
    const g = p.finish(), n = g.attributes.position.count
    const joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4)
    for (let i = 0; i < n * 4; i += 4) {
      joints[i] = names.length
      weights[i] = 1
      if (name === 'coat') {
        // The skirt of the coat flares over the thighs and stays with the
        // hips when its wearer bends forward. Buttons and seams follow it.
        const p = g.attributes.position, v = i / 4
        const hem = T.MathUtils.smoothstep(.127 - p.getY(v), 0, .213)
        p.setZ(v, p.getZ(v) * (1 + .32 * hem))
        p.setX(v, p.getX(v) * (1 + .057 * hem))
        joints[i + 1] = names.indexOf('hips')
        weights[i + 1] = .88 * hem
        weights[i] -= weights[i + 1]
      }
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    names.push(name)
    chunks.push(g)
    yield
  }
  yield* joint('hips', ({ oval }) => oval(pants, 0, -.033, 0, palette.width * .89, .121, .121))
  yield* joint('coat', p => jacket(p, id, palette))
  yield* joint('scarf', p => woollens(p, id, palette))
  if (id === 'tamara') yield* joint('hat', ({ oval, ring }) => {
    oval(wool, 0, .238, .013, .164, .122, .162, 0, 18)
    ring(0x245963, 0, .237, .01, .154, .028, PI / 2)
    ring(cream, 0, .249, .01, .179, .004, PI / 2)
    oval(cream, 0, .363, .023, .054, .053, .05)
  })
  yield* joint('head', p => portrait(p, id, palette))
  yield* joint('eyes', ({ oval }) => {
    for (const s of sides) {
      oval(dark, s * .049, 0, -.135, .0128, .0185, .01)
      oval(white, s * .049 - .0028, .006, -.144, .0044, .0047, .003)
    }
  })
  yield* joint('mouth', ({ oval, wire }) => {
    wire(0x732f29, .0043, [-.032, .006, -.138], [-.014, 0, -.144], [0, -.001, -.145], [.014, 0, -.144], [.032, .006, -.138])
    oval(0x612d2a, 0, -.001, -.144, .022, .006, .004)
  })
  for (const side of ['L', 'R']) {
    yield* joint('arm' + side, p => sleeve(p, false, palette))
    yield* joint('fore' + side, p => sleeve(p, true, palette))
    yield* joint('hand' + side, p => hands(p, skin, side === 'R'))
    yield* joint('leg' + side, ({ turn }) =>
      turn(pants, 0, 0, 0, [[0, -thigh - .077], [.061, -thigh - .053], [.087, -thigh], [.097, -.15], [.089, -.062], [.075, .023], [0, .067]], 1.06, 12))
    yield* joint('shin' + side, ({ turn }) =>
      turn(pants, 0, 0, 0, [[0, -calf], [.061, -calf + .007], [.069, -calf + .081], [.09, -.115], [.085, .019], [.059, .054], [0, .079]], 1, 12))
    yield* joint('boot' + side, p => boot(p, id, palette))
  }
  yield* joint('parcel', id === 'vera' ? basket : id === 'tamara' ? marketBag : newspaper)
  if (id !== 'pavel') yield* joint('goods', p => shopping(p, id === 'vera'))
  return { geometry: mergeGeometries(chunks), names, size, width: palette.width }
}
