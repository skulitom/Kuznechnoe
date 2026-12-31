import * as T from 'three'
import { loft, lookOf, sockShape } from './bodyShape.js'
import { canvasPockets, elbowPatch } from './canvasTrim.js'
import { cuffHeight, fittedBoot } from './bootFittings.js'
import { boot, canvasTrim, gaiter, leather } from './fittingMaterials.js'
import { baseColors, baseLayers, garments, jacketIds, summerTee, trainers } from './garments.js'
import { trimColor, woolColor } from './handWool.js'
import { hatColor } from './hats.js'
import { canvasColor, jacketColor } from './partyPlayers.js'
import { helmets } from './powerHousePlan.js'
import { drawGear, watchRadius } from './previewGear.js'

// Four stationary meshes share one untextured material. Bake each section's
// colours and transforms once, then turn the whole figure about its feet.
function section(draw, kit) {
  const points = [], normals = [], indices = [], colours = [], clips = []
  const point = new T.Vector3(), paint = new T.Color()
  function add(shape, color, x = 0, y = 0, z = 0, rz = 0, rx = 0, ry = 0, scale = 1) {
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)
    if (scale !== 1) matrix.scale(point.setScalar(scale))
    const varied = typeof color === 'function'
    if (color != null && !varied) paint.setHex(color)
    const { index, attributes } = shape
    // Preserve smooth normals across the rounded fabric and hard edges on
    // tools. A shared vertex is transformed and stored only once.
    const base = points.length / 3
    if (index) for (let i = 0; i < index.count; i++) indices.push(base + index.getX(i))
    else for (let i = 0; i < attributes.position.count; i++) indices.push(base + i)
    for (let i = 0; i < attributes.position.count; i++) {
      point.fromBufferAttribute(attributes.position, i).applyMatrix4(matrix)
      points.push(point.x, point.y, point.z)
      point.fromBufferAttribute(attributes.normal, i).transformDirection(matrix)
      normals.push(point.x, point.y, point.z)
      if (varied) paint.setHex(color(i))
      else if (color == null) paint.fromBufferAttribute(attributes.color, i)
      colours.push(paint.r, paint.g, paint.b)
    }
  }
  draw({
    add,
    box(color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
      add(new T.BoxGeometry(w, h, d), color, x, y, z, rz, rx, ry)
    },
    ring(color, x, y, z, top, bottom, height, depth = 1, sides = 8, rz = 0, rx = 0) {
      const shape = new T.CylinderGeometry(top, bottom, height, sides, 1, false, Math.PI / sides)
      add(shape.scale(1, 1, depth), color, x, y, z, rz, rx, 0)
    },
    oval(color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
      const small = Math.max(w, h, d) < .05
      const shape = new T.SphereGeometry(1, small ? 6 : 8, small ? 4 : 5)
      add(shape.scale(w, h, d), color, x, y, z, rz, rx, ry)
    },
    profile(color, x, y, z, rows, columns = 12, power = 2.5, rz = 0, rx = 0, ry = 0) {
      add(loft(rows, columns, power), color, x, y, z, rz, rx, ry)
    },
    mark(id) { clips.push(id) },
  }, kit)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(indices)
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.userData.clips = clips
  return geometry
}

const sides = [-1, 1], navy = 0x243853, cream = 0xffedc8
const shade = (dye, level) => new T.Color(dye).multiplyScalar(level).getHex()

function head({ profile, oval, box }, { slot, pose: { hat, helmet } }) {
  const { skin, hair } = lookOf(slot)
  profile(skin, 0, 1.428, 0, [[0, .071, .077], [.109, .074, .082]])
  profile(skin, 0, 1.46, -.009, [
    [.021, .053, .083, .054], [.042, .092, .112, .078], [.085, .126, .13, .119],
    [.137, .142, .136], [.21, .14, .134], [.26, .105, .109], [.285, .047, .055],
  ], 16, 2.3)
  // The back of the hair curves into the nape. A short fringe shows below the hat.
  profile(hair, 0, 1.5, .046, [
    [.022, .088, .024, .066], [.064, .134, .057, .095], [.143, .148, .091, .103],
    [.166, .146, .19, .105], [.216, .132, .172, .092], [.254, .088, .132, .054], [.268, .031, .071, .028],
  ], 16, 2.2)
  for (const side of sides) {
    oval(skin, side * .137, 1.579, -.004, .026, .038, .021)
    oval(hair, side * .127, 1.631, -.063, .017, .043, .034, side * .19)
    // Follow the cheek rather than placing the eyes on a flat plane.
    oval(0x2e2222, side * .05, 1.603, -.139, .013, .018, .007, 0, 0, -side * .37)
    box(0xfff4d7, side * .05 + .003, 1.609, -.146, .005, .006, .003)
    oval(hair, side * .05, 1.636, -.138, .026, .006, .006, -side * .08, 0, -side * .38)
    box(0x7d4135, side * .015, 1.526, -.13, .033, .008, .008, side * .17, 0, -side * .16)
  }
  oval(shade(skin, .91), 0, 1.566, -.143, .019, .022, .021, 0, -.22)
  if (helmet) {
    const enamel = helmets[helmet - 1].color
    profile(enamel, 0, 1.677, 0, [
      [0, .176, .178], [.048, .172, .17], [.107, .135, .134], [.139, .074, .079],
    ], 16)
    profile(enamel, 0, 1.675, -.004, [[-.011, .193, .229, .179], [.008, .196, .228, .181], [.019, .172, .177]], 16)
    oval(enamel, 0, 1.763, 0, .026, .065, .149)
  } else if (hat) {
    const dye = hatColor(hat), trim = shade(dye, .62)
    if (hat === 'pompom') {
      profile(dye, 0, 1.68, 0, [
        [0, .163, .167], [.045, .161, .163], [.092, .137, .141], [.126, .081, .084], [.134, .032, .036],
      ], 16, 2.1)
      profile(cream, 0, 1.667, 0, [
        [0, .161, .163], [.008, .175, .175], [.047, .176, .176], [.057, .16, .165],
      ], 16, 2.1, 0, -.025)
      profile(trim, 0, 1.732, 0, [[0, .164, .166], [.012, .159, .161]], 16, 2.1)
      oval(cream, 0, 1.837, .006, .056, .053, .058)
    } else if (hat === 'ushanka') {
      profile(dye, 0, 1.675, 0, [[0, .162, .163], [.106, .155, .152], [.135, .113, .116]], 12, 3)
      profile(0x946745, 0, 1.659, 0, [[0, .159, .164], [.013, .177, .18], [.086, .174, .178], [.098, .154, .152]], 14, 3)
      for (const side of sides) oval(0x80593c, side * .155, 1.645, 0, .03, .111, .096, side * .07)
      box(0xefbd72, 0, 1.706, -.182, .045, .045, .008, Math.PI / 4)
    } else if (hat === 'cap') {
      profile(trim, 0, 1.659, 0, [[0, .153, .156], [.045, .159, .163]], 16)
      profile(dye, 0, 1.69, 0, [[0, .166, .191, .161], [.046, .172, .187, .165], [.089, .122, .134], [.11, .04, .05]], 16)
      oval(trim, 0, 1.672, -.157, .133, .014, .109, 0, -.13)
      oval(trim, 0, 1.8, 0, .017, .011, .017)
    } else {
      profile(dye, 0, 1.665, 0, [[0, .173, .169], [.107, .148, .147], [.129, .128, .13]], 16)
      profile(cream, 0, 1.689, 0, [[0, .174, .17], [.03, .167, .163]], 16)
      profile(dye, 0, 1.67, 0, [[-.031, .228, .227], [-.018, .231, .231], [.021, .163, .16]], 18, 2.1)
    }
  }
}

// Two coincident rows at a change of dye keep stripes sharp as they
// follow the curve of a sleeve or shirt.
const sleeveDepth = 1.09
function fabricRows(first, columns) {
  const rows = [], colours = []
  let cloth = first
  function row(y, width, next = cloth, depth = width * sleeveDepth) {
    const course = [y, width, depth]
    rows.push(course)
    colours.push(cloth)
    if (next !== cloth) {
      rows.push(course)
      colours.push(next)
      cloth = next
    }
  }
  const colour = i => i === rows.length * columns ? first : colours[Math.floor(i / columns)] ?? cloth
  return { rows, row, colour }
}

function sleeve(add, side, top, dye, trim, accent, skin, coat) {
  const short = top === summerTee.id, columns = 12
  const { row, rows, colour } = fabricRows(short ? skin : trim, columns)
  if (short) {
    row(.837, .03)
    row(.867, .036)
    row(.95, .049)
    row(1.056, .065)
    row(1.113, .059)
    row(1.21, .071, summerTee.stripe)
    row(1.21, .092)
    row(1.229, .093, dye)
    row(1.34, .102)
  } else {
    row(.855, .065)
    row(.864, .074)
    row(.91, .077, dye)
  }
  if (top === 'stripeKnit' || top === 'puffer') {
    for (let i = 0; i < 6; i++) {
      const y = .928 + .086 * i, w = .08 + i * .004
      if (top === 'stripeKnit') row(y, w, i % 2 ? dye : 0x55616f)
      else {
        row(y, w - .005, trim)
        row(y + .008, w, dye)
        if (i < 5) row(y + .041, w + .008)
      }
    }
  } else if (!short) {
    row(.935, .08)
    row(1.051, .086)
    row(1.099, .089)
    row(1.125, .083)
    if (!top && !coat) {
      row(1.222, .092, trim)
      row(1.245, .094, accent)
      row(1.265, .096, trim)
      row(1.287, .099, dye)
    }
    row(1.34, .102)
  }
  row(1.39, .092)
  row(1.418, .06)
  row(1.428, .025)
  function bend(shape, colour) {
    const p = shape.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), forearm = Math.max(0, 1.112 - y)
      p.setX(i, p.getX(i) + side * (.291 - .192 * (y - 1.112) - .122 * forearm))
      p.setZ(i, p.getZ(i) - .26 * forearm)
    }
    shape.computeVertexNormals()
    add(shape, colour)
  }
  bend(loft(rows, columns, 2.2), colour)
  if (coat) {
    const patch = elbowPatch(side, y => .095 + y * .053)
    bend(patch.scale(1, 1, sleeveDepth).translate(0, 1.112, 0), canvasTrim.leather)
  }
}

function jacket({ add, ring, box, oval, profile }, { slot, pose, gloves, bareHands, coat }) {
  // A friend's jacket is the original cut in another colour.
  const top = !coat && !jacketIds.includes(pose.top) && pose.top, dye = coat ? canvasColor : jacketColor(slot, pose)
  const trim = shade(dye, .56), dark = shade(dye, .27)
  const puff = top === 'puffer', stripe = top === 'stripeKnit', hoodie = top === 'hoodieOrange'
  const tee = top === summerTee.id, { skin } = lookOf(slot)
  const knit = tee || top === baseLayers.top || stripe || top === 'teal', original = !top && !coat
  const accent = hoodie ? 0xff8628 : original ? 0xd3e9db : 0xe6bd79
  // Ease the jacket in at the waist and round it over the shoulders.
  if (puff || stripe) {
    for (let i = 0; i < 6; i++) {
      const y = .842 + i * .086, w = .229 - .003 * i, d = .16 - .002 * i
      if (puff) profile(dye, 0, y, 0, [
        [0, w - .003, d], [.017, w + .009, d + .011], [.065, w + .009, d + .011], [.087, w - .003, d],
      ], 14)
      else ring(i % 2 ? 0x55616f : dye, 0, y + .043, 0, w - .003, w, .086, d / w, 16)
    }
    profile(dye, 0, 1.35, 0, [[0, .221, .153], [.047, .19, .138], [.086, .115, .094]], 16)
  } else if (tee) {
    const { row, rows, colour } = fabricRows(dye, 16)
    row(.83, .219, dye, .156)
    row(.86, .225, dye, .16)
    row(1.035, .205, dye, .15)
    row(1.269, .214, summerTee.trim, .15)
    row(1.287, .216, dye, .15)
    row(1.303, .218, summerTee.stripe, .15)
    row(1.333, .221, dye, .15)
    row(1.391, .201, dye, .138)
    row(1.434, .118, dye, .098)
    profile(colour, 0, 0, 0, rows, 16)
  } else {
    profile(dye, 0, 0, 0, [
      [.829, .225, .16], [.87, .234, .165], [1.035, .214, .155], [1.219, .217, .153],
      [1.331, .226, .15], [1.391, .204, .138], [1.434, .118, .098],
    ], 16)
  }
  if (!tee && top !== baseLayers.top) profile(trim, 0, .809, 0, [[0, .212, .15], [.009, .235, .165], [.042, .235, .167], [.051, .224, .16]], 16)
  if (hoodie) oval(dye, 0, 1.353, .107, .19, .129, .116)
  if (tee) profile(summerTee.stripe, 0, 1.42, 0,
    [[0, .148, .117], [.013, .132, .111], [.023, .092, .09]], 16)
  else profile(trim, 0, 1.398, 0, [
    [0, .127, .107], [.019, .148, .129], [knit ? .052 : .079, .138, .124], [knit ? .059 : .088, .119, .104],
  ], 16)
  if (!knit) {
    const lift = puff ? .011 : 0
    box(dark, 0, 1.086, -.159 - lift, .022, .524, .018, 0, .033)
    box(hoodie ? accent : 0x95a3a4, 0, 1.088, -.169 - lift, .007, .52, .004, 0, .033)
    box(dark, 0, 1.386, -.14 - lift, .022, .087, .021, 0, .29)
    box(coat ? canvasTrim.pull : 0xf1c06d, 0, 1.344, -.163 - lift, .02, .046, .016, -.08)
  }
  if (coat) canvasPockets(add, y => [.217 + .07 * Math.max(0, y - 1.219), .153 - .02 * (y - 1.219)])
  for (const sign of sides) {
    const x = sign * .304
    sleeve(add, sign, top, dye, trim, accent, skin, coat)
    if (bareHands) {
      profile(skin, x, .799, -.082, [
        [-.035, .024, .043], [-.009, .036, .054], [.017, .038, .052], [.052, .031, .038], [.076, .034, .04],
      ], 8, 2.2, 0, .21)
      // Keep the grip close to the same spot on a held sheet or torch.
      oval(skin, sign * .275, .812, -.143, .021, .042, .023, -sign * .24, .53)
      const finger = new T.SphereGeometry(1, 5, 4).scale(.019, .033, .015)
      for (const [i, y] of [.76, .756, .76, .768].entries()) {
        add(finger, skin, sign * .294, y, -.127 + i * .024, -sign * .35, .12)
      }
    } else {
      const glove = gloves ? leather : woolColor
      profile(glove, x, .799, -.082, [
        [-.068, .023, .039], [-.053, .045, .065], [-.023, .054, .074], [.039, .059, .067], [.073, .05, .054],
      ], 10, 2.4, 0, .21)
      oval(glove, sign * .272, .813, -.142, .029, .048, .032, -sign * .2, .45)
      if (gloves) {
        const cuff = fabricRows(woolColor, 10)
        cuff.row(-.034, .067)
        cuff.row(-.021, .078, trimColor)
        cuff.row(-.014, .079, woolColor)
        cuff.row(0, .081, trimColor)
        cuff.row(.007, .082, woolColor)
        cuff.row(.031, .083)
        profile(cuff.colour, sign * .307, .879, -.06, cuff.rows, 10, 2.2, 0, .25)
      }
    }
    if (!knit && !coat) {
      const z = puff ? -.157 : -.147
      box(dark, sign * .126, .974, z, .024, .135, .017, sign * .438, .06, -sign * .38)
      box(accent, sign * .107, 1.019, z - .016, .018, .029, .012, sign * .21)
    }
    if (hoodie) {
      box(cream, sign * .053, 1.334, -.154, .009, .165, .011, sign * .09, .1)
      box(accent, sign * .061, 1.248, -.164, .014, .031, .014)
    }
    if (top === 'teal') {
      box(cream, sign * .048, 1.295, -.154, .02, .14, .014, sign * .79)
      box(dark, sign * .034, 1.257, -.157, .016, .095, .013, sign * .79)
    }
  }
}

function trousers({ add, ring, box, profile }, { pose: { bottom }, gaiters, pair, padded }) {
  const fabric = bottom === baseLayers.bottom ? baseColors.bottom : garments[bottom]?.color ?? navy
  for (const sign of sides) {
    const x = sign * .111, turn = -sign * .09
    profile(fabric, x, 0, 0, bottom === baseLayers.bottom ? [
      [.187, .061, .07], [.327, .07, .08], [.49, .082, .093], [.733, .102, .114], [.845, .111, .123],
    ] : [
      [.187, .072, .08], [.255, .086, .087], [.288, .082, .088], [.387, .092, .091, .104],
      [.471, .09, .105, .089], [.524, .098, .108, .096], [.733, .11, .12], [.845, .111, .123],
    ], 12, 2.3)
    if (bottom === 'jeans' && !gaiters && pair !== 'rubber') {
      ring(0x87a1bd, x, cuffHeight(pair) + .036, 0, .092, .093, .043, 1.05, 12)
    }
    if (bottom === 'trousers') for (let i = gaiters ? 2 : 0; i < 5; i++) {
      const at = x + (i % 2 ? -.03 : .03)
      box(i % 2 ? 0xd7d4d0 : 0x8d87a2, at, .33 + i * .092, -.092 - i * .006, .036, .036, .014, .785)
    }
    if (gaiters) {
      profile(gaiter.cloth, x, 0, 0, [[.226, .096, .101], [.319, .102, .112], [.44, .105, .115], [.47, .098, .107]])
      box(gaiter.seam, x, .36, -.113, .015, .2, .008, 0, -.05)
      for (const y of [.28, .445]) {
        profile(gaiter.strap, x, y, 0, [[-.01, .109, .12], [.01, .109, .12]])
        box(gaiter.buckle, x, y, -.122, .041, .029, .01)
        box(gaiter.tongue, x, y, -.128, .025, .016, .004)
      }
    }

    if (pair === 'socks') {
      add(sockShape(), baseColors.socks, x, .003, 0, 0, 0, turn)
      continue
    }
    if (pair === trainers.id) {
      profile(baseColors.socks, x, 0, 0, [[.098, .057, .06], [.205, .06, .065]])
      profile(trainers.sole, x, 0, 0, [
        [.003, .078, .182, .087], [.013, .088, .196, .097], [.036, .086, .197, .097],
      ], 12, 3, 0, 0, turn)
      profile(trainers.color, x, 0, 0, [
        [.036, .085, .193, .092], [.06, .083, .186, .091], [.074, .079, .159, .087],
        [.119, .076, .09, .084], [.135, .073, .076, .081],
      ], 12, 2.8, 0, 0, turn)
      for (let i = 0; i < 3; i++) box(trainers.sole, x + sign * .012, .081 + i * .015,
        -.15 + i * .023, .09, .008, .013, 0, -.58, turn)
      continue
    }
    if (Object.hasOwn(boot, pair)) {
      fittedBoot(pair, (shape, dye, high) => {
        add(shape.scale(1.07, 1, high ? 1.04 : .96), dye, x, .002, 0, 0, 0, turn)
      }, { padded: padded && pair === 'felt', covered: gaiters })
      continue
    }
    // A longer front than heel rounds off the toe. Turn the boots slightly
    // outwards, keeping their welts and laces on the same axis.
    profile(0x352d31, x, 0, 0, [
      [.003, .083, .182, .087], [.015, .094, .196, .097], [.047, .094, .197, .097], [.053, .089, .193, .091],
    ], 12, 3, 0, 0, turn)
    profile(0x6a4a35, x, 0, 0, [
      [.042, .087, .186, .091], [.067, .093, .192, .093], [.099, .089, .181, .089],
      [.121, .085, .145, .088], [.153, .083, .104, .087], [.181, .085, .091], [.219, .093, .094],
    ], 12, 2.8, 0, 0, turn)
    profile(0x483022, x, .219, 0, [
      [-.025, .094, .098], [-.016, .101, .103], [.012, .099, .103], [.018, .091, .095],
    ], 12)
    box(0xd4aa78, x + sign * .011, .143, -.122, .097, .012, .014, sign * .09, .84, turn)
    box(0xd4aa78, x + sign * .009, .173, -.097, .094, .011, .013, -sign * .09, .37, turn)
  }
}

export function dressedWalker(initial) {
  const root = new T.Group(), material = new T.MeshLambertMaterial({ vertexColors: true })
  function part(name, draw) {
    let mesh, signature
    return (kit, fields) => {
      const key = JSON.stringify(fields)
      if (key === signature) return
      const geometry = section(draw, kit)
      if (!mesh) {
        mesh = new T.Mesh(geometry, material)
        mesh.name = name
        root.add(mesh)
      } else {
        mesh.geometry.dispose()
        mesh.geometry = geometry
      }
      signature = key
    }
  }
  const face = part('head', head), body = part('body', jacket)
  const legs = part('legs', trousers), gear = part('gear', drawGear)
  function update(kit) {
    const { pose, slot } = kit
    face(kit, [slot, pose.helmet, pose.hat])
    body(kit, [slot, kit.coat, pose.top, kit.gloves, kit.bareHands])
    legs(kit, [pose.bottom, kit.pair, kit.padded, kit.gaiters])
    gear(kit, [slot, kit.gear, watchRadius(kit), pose.pack, pose.torch, kit.receiver, kit.held, kit.packedHelmet, pose.way, pose.can, pose.finds])
  }
  update(initial)
  return {
    root, update,
    dispose() {
      root.removeFromParent()
      for (const mesh of root.children) mesh.geometry.dispose()
      material.dispose()
    },
  }
}
