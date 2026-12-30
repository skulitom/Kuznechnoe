// The same paint and parts for the detailed hand models and the lighter
// displays. +Z is the front of the toy. Leave positioning it to each caller.
const { sin, cos, PI } = Math
const dark = 0x32241f, cream = 0xffedcb, gold = 0xf7bb33, scarlet = 0xc93126
const sides = [-1, 1]

export function bow(gem, x, y, z, tint, k = 1) {
  for (const s of sides) gem(x + s * .012 * k, y, z, .012 * k, .008 * k, .004 * k, tint, s * .24)
  gem(x, y, z + .003 * k, .005 * k, .006 * k, .004 * k, tint)
}

function bear({ color, accent }, { gem, speckle, thread }) {
  const fur = speckle(color, 0xb5825c, .32)
  gem(0, .001, 0, .055, .067, .046, fur, 0, .65)
  gem(0, -.003, .019, .039, .048, .032, accent, 0, .56)
  gem(0, .095, .002, .065, .058, .052, fur, 0, .68)
  gem(0, .08, .048, .03, .021, .018, accent, 0, .5)
  gem(0, .087, .066, .009, .006, .004, dark)
  thread([[-.009, .076, .065], [0, .073, .065], [.009, .076, .065]], .0009, dark)
  bow(gem, 0, .046, .041, scarlet, 1.27)
  for (const s of sides) {
    gem(s * .05, .137, 0, .023, .024, .016, fur)
    gem(s * .05, .137, .011, .014, .015, .007, accent)
    gem(s * .024, .104, .05, .005, .0055, .004, dark)
    gem(s * .024 - .001, .106, .054, .0012, .0012, .0006, cream)
    gem(s * .059, .012, .007, .018, .041, .02, fur, s * .46, .46)
    gem(s * .072, -.015, .018, .013, .014, .012, accent)
    gem(s * .04, -.051, .036, .027, .025, .043, fur, .18 * s, .43)
    gem(s * .04, -.051, .075, .018, .017, .005, accent)
    for (let i = -1; i <= 1; i++)
      gem(s * .04 + i * .006, -.043, .08, .0014, .0028, .0007, color)
  }
}

function truck({ color }, { panel, wheel }) {
  panel(0, .022, 0, .253, .017, .079, 0x353843)
  panel(-.091, .044, 0, .068, .034, .083, color)
  panel(-.09, .078, 0, .061, .038, .077, 0x96c3cb)
  panel(-.09, .098, 0, .072, .011, .086, color)
  panel(-.127, .036, 0, .039, .028, .079, color)
  panel(-.148, .035, 0, .003, .013, .043, 0x62656a)
  panel(-.145, .02, 0, .015, .012, .09, 0xbac7ca)
  panel(.038, .036, 0, .171, .013, .09, gold)
  for (const s of sides) {
    for (const x of [-.118, -.063]) panel(x, .075, s * .038, .007, .04, .007, color)
    panel(-.147, .037, s * .031, .005, .012, .011, cream)
    panel(.038, .06, s * .045, .17, .046, .007, gold)
    for (let i = 0; i < 5; i++) panel(-.033 + i * .035, .059, s * .049, .004, .039, .003, 0xe09b27)
    panel(.038 + s * .083, .06, 0, .007, .046, .089, gold)
    for (const x of [-.1, .025, .091]) {
      wheel(x, .012, s * .045, .023, .016, 0x25252a)
      wheel(x, .012, s * .054, .012, .003, cream)
      wheel(x, .012, s * .056, .005, .003, 0x586272)
    }
  }
}

function rings(_, { solid, gem }) {
  solid([[-.079, 0], [-.079, .06], [-.072, .064], [-.062, .062], [-.062, 0]], 0x9b562d)
  for (const [i, c] of [scarlet, 0xf28025, gold, 0x459863, 0x3274c4, 0x794c9f].entries()) {
    const y = -.047 + i * .029, r = .061 - i * .0065
    solid([[-.014, .008], [-.014, r - .01], [-.011, r - .003], [-.006, r],
      [.005, r], [.012, r - .004], [.014, r - .01], [.014, .008]], c, y)
  }
  gem(0, .13, 0, .021, .022, .021, scarlet, 0, .55)
}

function doll({ kind, color, accent }, { solid, hoop, gem, thread }) {
  const nest = kind === 'nest', skin = 0xffd5a4, y = nest ? .067 : .085, face = nest ? .031 : .036
  if (nest) {
    solid([[-.08, 0], [-.08, .032], [-.064, .045], [-.04, .054], [-.012, .058], [.012, .053],
      [.034, .039], [.05, .041], [.074, .039], [.092, .029], [.102, .015], [.105, 0]], color)
    hoop(0, -.01, 0, .0576, .0013, 0x812421)
    hoop(0, -.067, 0, .043, .0018, gold)
    gem(0, .061, .03, .03, .034, .014, gold)
    gem(0, -.026, .039, .035, .036, .02, cream, 0, .6)
    for (const [x, h, r] of [[0, -.015, .01], [-.014, -.036, .006], [.014, -.036, .006]]) {
      const z = x ? .058 : .059
      for (let i = 0; i < 5; i++)
        gem(x + r * sin(i * 1.257), h + r * cos(i * 1.257), z, r * .56, r * .65, .0018, 0xe53a4d)
      gem(x, h, z + .001, r * .52, r * .52, .002, gold)
    }
  } else {
    solid([[-.059, 0], [-.059, .055], [-.056, .057], [-.01, .033], [.023, .028],
      [.04, .033], [.047, 0]], color)
    hoop(0, -.05, 0, .055, .0025, cream)
    gem(0, y + .009, -.009, .042, .045, .037, accent)
    bow(gem, 0, .035, .032, cream, .77)
    for (const s of sides) {
      gem(s * .017, -.074, 0, .011, .026, .011, skin)
      gem(s * .017, -.097, .004, .014, .01, .02, dark)
      gem(s * .039, .006, .005, .009, .035, .011, skin, s * .29)
      gem(s * .034, .027, .004, .015, .016, .015, color)
      gem(s * .044, y + .002, 0, .014, .032, .016, accent, s * .18)
      bow(gem, s * .043, y + .021, .009, color, .64)
    }
  }
  const z = nest ? .047 : .039
  gem(0, y - .006, face - (nest ? 0 : .031), nest ? .024 : .036, nest ? .027 : .04, nest ? .017 : .035, skin, 0, .6)
  for (const s of sides) {
    gem(.01 * s, y - .003, z - .001, .0025, .0032, .002, dark)
    gem(.014 * s, y - .01, z - .002, .0045, .003, .0015, 0xe98375)
    gem(.01 * s, y + .014, z - .006, .014, .006, .0045, accent ?? dark, -.48 * s)
  }
  thread([[-.005, y - .015, z], [0, y - .017, z], [.005, y - .015, z]], .001, scarlet)
}

function pail({ color }, { solid, hoop, thread, gem, panel }) {
  solid([[-.068, 0], [-.068, .043], [-.061, .046], [.056, .061], [.058, .065],
    [.066, .065], [.066, .058], [-.059, .043], [-.059, 0]], color)
  const handle = Array.from({ length: 11 }, (_, i) => [.065 * cos(i * PI / 10), .04 + .039 * sin(i * PI / 10), -.054 * sin(i * PI / 10)])
  thread(handle, .0034, cream)
  hoop(0, .045, 0, .06, .002, cream)
  for (const s of sides) gem(s * .062, .04, 0, .005, .008, .008, gold)
  solid([[-.025, 0], [-.025, .005], [.137, .005], [.137, 0]], gold, 0, -.21, 12)
  hoop(.032, .146, 0, .017, .0035, gold, true)
  panel(-.007, -.018, 0, .048, .062, .006, gold, -.21, { soft: .002, fine: .008 })
}

export const giftShapes = { bear, truck, rings, doll, nest: doll, pail }
