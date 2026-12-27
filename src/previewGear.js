// At inventory scale a coloured silhouette and a single bright accent
// identify each attachment. These faces share the walker's vertex colours.
const ink = 0x29343b, steel = 0xa6bfbd, brass = 0xf1b755, pine = 0x416160
const paint = { sprayRed: 0xb8372b, sprayBlue: 0x2f6fae, sprayGreen: 0x1f7a5c }

function tool(p, id, x, y, z, pose) {
  if (id === 'lens') {
    p.box(ink, x, y, z, .1, .046, .044)
    for (const side of [-1, 1]) {
      const at = x + side * .048
      p.box(0x33434a, at, y, z, .072, .13, .077)
      p.box(0x4b9da9, at, y - .047, z - .04, .057, .022, .009)
    }
  } else if (id === 'whistle') {
    p.box(0xd7492d, x, y, z, .049, .107, .045)
    p.box(brass, x, y - .026, z, .07, .035, .05)
  } else if (id === 'light') {
    p.box(ink, x, y, z, .053, .132, .055)
    p.box(pose.torch ? 0xffef9c : brass, x, y + .055, z, .077, .046, .075)
  } else if (id === 'karta' || id === 'pogoda' || id === 'watch') {
    const width = id === 'karta' ? .139 : .092
    p.box(steel, x, y, z, width, width * .79, .04)
    p.box(id === 'watch' ? ink : 0x2c8188, x, y, z - .021, width * .78, width * .55, .01)
    p.box(brass, x, y, z - .028, width * .51, .01, .006, id === 'watch' ? 0 : .45)
  } else if (id === 'kryuk') {
    p.box(steel, x, y, z, .025, .188, .027)
    p.box(steel, x - .027, y + .086, z, .087, .026, .027, -.29)
    p.box(0x3c83a2, x, y - .021, z, .095, .093, .064)
  } else if (id === 'verevka' || id === 'nitka') {
    const rope = id === 'verevka'
    p.box(rope ? 0xe67d3b : 0xb14a27, x, y, z, .107, rope ? .176 : .11, .071)
    p.box(rope ? ink : brass, x, y, z, .117, .032, .08)
    if (rope) p.box(0xffb758, x + .046, y - .066, z, .022, .145, .025, .36)
    else p.ring(brass, x, y + .087, z, .005, .038, .075, 1, 5)
  } else if (id === 'thermos' || pose.way === 'drink' || pose.can) {
    p.ring(paint[id] ?? (id === 'thermos' ? pine : 0x9b512b), x, y, z, .044, .045, .168, 1, 6)
    p.box(steel, x, y + .1, z, .061, .043, .061)
    p.box(0xffe0a1, x, y, z - .04, .056, .064, .009)
  } else if (id === 'rockets' || pose.way === 'rocket') {
    p.box(0xb07a41, x, y, z, .015, .45, .015)
    p.box(0x30385c, x, y + .171, z, .073, .153, .074)
    p.ring(0xcf4531, x, y + .288, z, .002, .057, .099, 1, 6)
  } else if (id === 'sticks' || id === 'sparklers' || id === 'clocks' || pose.way === 'fish') {
    const length = pose.way === 'fish' ? 1.22 : .43
    p.box(0x926139, x, y + length * .32, z, .019, length, .019, -.18)
    if (id === 'clocks' || id === 'sparklers') p.box(0xffedbc, x + .038, y + .35, z, .049, .058, .045, .6)
  } else if (id === 'snowball' || id === 'myach' || pose.finds) {
    const colour = id === 'blueberries' ? 0x48437e : id === 'leaves' || id === 'burs' ? 0x659139 : 0xca4038
    p.ring(id === 'snowball' ? 0xe0eef9 : colour, x, y, z, .063, .058, .1, 1, 6)
  } else if (pose.way === 'sled') {
    p.box(0xd85833, x, y - .104, z, .178, .315, .04)
    for (const side of [-1, 1]) p.box(steel, x + .082 * side, y - .104, z + .028, .018, .355, .035)
  } else {
    // Folded paper, food packs and cassette cases are seen edge-on in the mitten.
    p.box(id === 'magnitofon' ? ink : 0xd99b55, x, y, z, id === 'magnitofon' ? .243 : .115, .15, .065)
    p.box(0xffe0ab, x, y + .01, z - .033, .093, .059, .005)
  }
}

export function drawGear(part, { pose, gear, held, receiver }) {
  function clipped(id, x, y, z) {
    if (!id || id === held) return
    part.mark(id)
    tool(part, id, x, y, z, pose)
  }
  if (pose.pack) {
    part.box(pine, 0, 1.154, .211, .371, .471, .207)
    part.box(0x304949, 0, 1.07, .326, .267, .187, .066)
    part.box(0xe18142, 0, 1.297, .319, .081, .081, .013, .785)
    for (const side of [-1, 1]) part.box(pine, .143 * side, 1.226, -.125, .048, .412, .046, -.073 * side)
    if (receiver) {
      part.mark('receiver')
      part.box(ink, 0, 1.094, .386, .337, .174, .095)
      part.box(steel, .105, 1.395, .394, .013, .467, .013)
      part.box(receiver.down ? brass : steel, 0, 1.098, .437, .137, .075, .013)
    }
  }
  if (gear.ear) {
    part.mark(gear.ear)
    part.box(brass, -.153, 1.57, -.017, .036, .045, .032)
  }
  if (gear.neck && gear.neck !== held) {
    for (const side of [-1, 1]) part.box(ink, .065 * side, 1.325, -.158, .014, .21, .014, -.42 * side)
    clipped(gear.neck, 0, 1.184, -.193)
  }
  if (gear.watch && gear.watch !== held) {
    part.box(ink, -.303, .932, -.04, .157, .053, .157)
    clipped(gear.watch, -.303, .932, -.129)
  }
  if (gear.belt || gear.hip) {
    part.box(0x86492d, 0, .865, -.137, .39, .047, .047)
    part.box(brass, 0, .865, -.163, .076, .056, .014)
    clipped(gear.hip, -.157, .801, -.162)
    clipped(gear.belt, .157, .801, -.162)
  }
  clipped(gear.map, .113, 1.005, -.158)
  if (pose.torch) tool(part, 'light', -.31, .80, -.16, pose)
  else clipped(gear.light, -.141, 1.202, -.174)
  if (held) tool(part, held, .31, .80, -.16, pose)
}
