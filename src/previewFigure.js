import * as T from 'three'
import { lookOf } from './bodyShape.js'
import { garments } from './garments.js'
import { hatColor } from './hats.js'
import { canvasColor, jacketColor } from './partyPlayers.js'
import { helmets } from './powerHousePlan.js'
import { drawGear } from './previewGear.js'

// Four stationary meshes share one untextured material. Bake each section's
// colours and transforms once, then turn the whole figure about its feet.
function section(draw, kit) {
  const points = [], colours = [], clips = []
  const point = new T.Vector3(), paint = new T.Color()
  function add(shape, color, x, y, z, rz, rx, ry) {
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)
    paint.setHex(color)
    const { index, attributes } = shape
    for (let i = 0; i < index.count; i++) {
      point.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(matrix)
      points.push(point.x, point.y, point.z)
      colours.push(paint.r, paint.g, paint.b)
    }
  }
  draw({
    box(color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
      add(new T.BoxGeometry(w, h, d), color, x, y, z, rz, rx, ry)
    },
    ring(color, x, y, z, top, bottom, height, depth = 1, sides = 8, rz = 0, rx = 0) {
      const shape = new T.CylinderGeometry(top, bottom, height, sides, 1, false, Math.PI / sides)
      add(shape.scale(1, 1, depth), color, x, y, z, rz, rx, 0)
    },
    mark(id) { clips.push(id) },
  }, kit)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  geometry.userData.clips = clips
  return geometry
}

const sides = [-1, 1], navy = 0x243853, cream = 0xffedc8
function head({ ring, box }, { slot, pose: { hat, helmet } }) {
  const { skin, hair } = lookOf(slot)
  ring(skin, 0, 1.47, 0, .083, .078, .105)
  ring(skin, 0, 1.532, -.012, .144, .091, .117, 1, 10)
  ring(skin, 0, 1.631, -.012, .145, .144, .087, 1, 10)
  ring(hair, 0, 1.694, .002, .13, .155, .094, 1, 10)
  box(hair, 0, 1.595, .089, .211, .143, .093)
  for (const sign of sides) {
    box(skin, sign * .137, 1.584, 0, .037, .059, .044)
    box(0x352632, sign * .052, 1.606, -.151, .019, .025, .011)
    box(hair, sign * .052, 1.635, -.15, .042, .009, .009, .09 * sign)
    box(0x974e3b, sign * .015, 1.522, -.124, .034, .009, .011, .18 * sign)
  }
  box(skin, 0, 1.57, -.153, .032, .033, .031)
  if (helmet) {
    const enamel = helmets[helmet - 1].color
    ring(enamel, 0, 1.736, 0, .108, .173, .134, 1, 10)
    ring(enamel, 0, 1.676, -.021, .193, .198, .03, 1, 10)
    box(enamel, 0, 1.773, 0, .044, .083, .23)
  } else if (hat) {
    const dye = hatColor(hat)
    ring(dye, 0, 1.744, 0, .113, .175, .128, 1, 10)
    if (hat === 'pompom') {
      ring(cream, 0, 1.693, 0, .176, .179, .052, 1, 10)
      ring(cream, 0, 1.836, 0, .048, .06, .075)
    } else if (hat === 'ushanka') {
      box(0xa37654, 0, 1.71, -.14, .235, .086, .05)
      for (const sign of sides) box(dye, sign * .15, 1.64, 0, .049, .174, .16)
    } else if (hat === 'cap') box(dye, 0, 1.683, -.149, .245, .023, .164, 0, -.1)
    else ring(dye, 0, 1.683, 0, .205, .233, .052, 1, 10)
  }
}

function jacket({ ring, box }, { slot, pose, gloves, coat }) {
  const top = !coat && pose.top, dye = coat ? canvasColor : jacketColor(slot, pose)
  const trim = new T.Color(dye).multiplyScalar(.59).getHex()
  const puff = top === 'puffer', stripe = top === 'stripeKnit', hoodie = top === 'hoodieOrange'
  const knit = stripe || top === 'teal'
  const detail = hoodie ? 0xff8628 : knit ? cream : trim
  if (puff || stripe) {
    for (let i = 0; i < 6; i++) {
      const y = .877 + i * .087
      const width = .229 - .003 * i
      ring(stripe && i % 2 ? 0x485568 : dye, 0, y, 0, width, width + .006, .088, .73, 10)
      if (puff) ring(trim, 0, y - .04, 0, width + .007, width + .007, .011, .74, 10)
    }
  } else ring(dye, 0, 1.094, 0, .22, .234, .522, .72, 10)
  ring(trim, 0, .828, 0, .235, .235, .042, .72, 10)
  ring(dye, 0, 1.389, 0, .133, .224, .092, .73, 10)
  ring(trim, 0, 1.447, 0, .133, .136, knit ? .034 : .073, .87)
  if (!knit) {
    box(detail, 0, 1.109, -.166, .015, .54, .012, 0, .023)
    box(0xe9bd74, 0, 1.337, -.168, .026, .043, .014)
  }
  for (const sign of sides) {
    const x = sign * .303
    ring(dye, sign * .251, 1.251, 0, .091, .083, .31, 1, 7, sign * .23)
    ring(dye, x, 1.009, -.026, .079, .071, .251, 1, 7, sign * .065, .21)
    ring(detail, x, .887, -.054, .076, .075, .047, 1, 7)
    ring(gloves ? 0xdb8840 : 0x334b64, x, .807, -.076, .064, .05, .13, 1.12, 7, 0, .2)
    if (!knit) box(trim, sign * .122, .977, -.14, .023, .14, .018, sign * -.42, 0, sign * -.48)
    if (hoodie) box(0xff8628, sign * .05, 1.324, -.162, .012, .168, .011)
    if (top === 'teal') box(cream, sign * .083, 1.272, -.151, .054, .054, .015, Math.PI / 4)
  }
}

function trousers({ ring, box }, { pose: { bottom }, gaiters, pair, padded }) {
  const fabric = garments[bottom]?.color ?? navy
  const boot = ({ rubber: 0x51654d, felt: 0xc7a078, studs: 0xb6734b })[pair] ?? 0x6a4a35
  for (const sign of sides) {
    const x = sign * .114
    ring(fabric, x, .529, 0, .107, .081, .655, 1.07)
    if (bottom === 'jeans') ring(0x87a1bd, x, .25, 0, .088, .088, .043)
    if (bottom === 'trousers') for (let i = 0; i < 5; i++)
      box(i % 2 ? 0xd7d4d0 : 0x8d87a2, x + (i % 2 ? -.03 : .03), .329 + i * .092, -.092 - i * .003, .038, .038, .012, .785)
    if (gaiters) {
      ring(0x738665, x, .379, 0, .103, .094, .211)
      for (const y of [.301, .458]) ring(0xd4ae6d, x, y, 0, .104, .104, .016)
    }
    ring(boot, x, .183, 0, .094, .092, pair === 'rubber' ? .24 : .131)
    ring(pair === 'felt' ? cream : pair === 'rubber' ? 0xffca64 : 0x452e25, x, pair === 'rubber' ? .304 : .242, 0, .1, .1, .032)
    box(boot, x, .103, -.048, .162, .129, .269, 0, 0, -sign * .07)
    box(padded ? 0x99e6d5 : pair === 'studs' ? 0xd87142 : 0x352d31, x, .027, -.048, .173, .048, .284, 0, 0, -sign * .07)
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
    body(kit, [slot, kit.coat, pose.top, kit.gloves])
    legs(kit, [pose.bottom, kit.pair, kit.padded, kit.gaiters])
    gear(kit, [kit.gear, pose.pack, pose.torch, kit.receiver, kit.held, pose.way, pose.can, pose.finds])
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
