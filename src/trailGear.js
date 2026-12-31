import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bodyPieces, loft, restAt } from './bodyShape.js'
import { fittedBoot } from './bootFittings.js'
import { boot, gaiter, leather } from './fittingMaterials.js'
import { trimColor, woolColor } from './handWool.js'
import { drawRadio, drawTool } from './previewGear.js'
import { deckId } from './tapeList.js'

export const workGloves = leather

// Bind each piece once, in the same joint frames as the bare walker. A
// bent knee or a lifted heel then needs no work from the equipment code.
function clothing(id, covered) {
  const { add, done } = bodyPieces()
  for (const side of ['L', 'R']) {
    const shin = 'shin' + side, foot = 'foot' + side, hand = 'hand' + side, fore = 'fore' + side
    const at = (joint, geometry, colour, bind = joint) => add(geometry.translate(...restAt[joint]), colour, bind)
    if (id === 'gloves') {
      at(fore, loft([[-.309, .043, .045], [-.282, .061, .061], [-.24, .065, .065]], 12, 2), woolColor)
      for (const y of [-.28, -.258]) at(fore, new T.CylinderGeometry(.066, .066, .006, 12, 1, true).translate(0, y, 0), trimColor)
      at(hand, new T.SphereGeometry(1, 12, 8).scale(.04, .071, .055).translate(0, -.029, -.003), workGloves)
      at(hand, new T.SphereGeometry(1, 8, 6).scale(.021, .041, .023).rotateX(-.55)
        .translate(side === 'L' ? .012 : -.012, -.013, -.047), workGloves)
    } else if (id === 'gaiters') {
      at(shin, loft([[-.31, .091, .091], [-.21, .092, .092], [-.055, .096, .096]]), gaiter.cloth)
      at(shin, new T.BoxGeometry(.016, .21, .009).translate(0, -.174, -.094), gaiter.seam)
      for (const y of [-.273, -.084]) {
        at(shin, loft([[y, .1, .1], [y + .018, .1, .1]]), gaiter.strap)
        at(shin, new T.BoxGeometry(.041, .029, .01).translate(0, y + .009, -.101), gaiter.buckle)
        at(shin, new T.BoxGeometry(.025, .015, .004).translate(0, y + .009, -.107), gaiter.tongue)
      }
    } else {
      const bends = (x, y, z) => {
        const ankle = T.MathUtils.smoothstep(y, .086, .177) * (1 - T.MathUtils.smoothstep(-z, .104, .165))
        const toe = T.MathUtils.smoothstep(-z, .085, .125)
        return [[foot, (1 - toe) * (1 - ankle)], ['toe' + side, toe * (1 - ankle)], [shin, ankle]]
      }
      const padded = id === 'padded'
      fittedBoot(padded ? 'felt' : id, (shape, dye, high) => {
        add(shape.translate(restAt[foot][0], 0, 0), dye, high ? shin : bends)
      }, { padded, covered })
    }
  }
  return done()
}

// Use the same small tool shapes as the inventory, now relative to the
// wearer's moving chest, ear or left wrist.
function attachment(place, id) {
  const { add, done } = bodyPieces()
  const joint = place === 'watch' ? 'foreL' : place === 'ear' ? 'head' : 'chest'
  const [a, b, c] = restAt[joint]
  function bind(shape, colour, x, y, z, rz = 0, rx = 0, ry = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x + a, y + b, z + c)
    add(shape.applyMatrix4(m), colour, joint)
  }
  const part = {
    ring(colour, x, y, z, top, bottom, height, depth = 1, sides = 8, ...angles) {
      bind(new T.CylinderGeometry(top, bottom, height, sides).scale(1, 1, depth), colour, x, y, z, ...angles)
    },
    box(colour, x, y, z, w, h, d, ...angles) {
      bind(new T.BoxGeometry(w, h, d), colour, x, y, z, ...angles)
    },
  }
  if (place === 'ear') {
    part.ring(0xf1b755, -.139, .107, -.023, .024, .024, .018, 1, 8, 0, -Math.PI / 2)
  } else if (place === 'neck') {
    for (const side of [-1, 1]) part.box(0x29343b, side * .065, .429, -.141, .014, .242, .016, -.39 * side, .26)
    drawTool(part, id, 0, .303, -.193)
  } else if (place === 'watch') {
    part.ring(0x512e25, 0, -.211, 0, .067, .067, .053, 1, 10)
    drawTool(part, id, 0, -.211, -.067)
  } else if (place === 'strap') {
    drawRadio(part, 0, .211, .376, 1, {})
  } else if (place === 'light') drawTool(part, id, -.139, .336, -.145)
  else if (place === 'map') drawTool(part, id, .114, .157, -.147)
  return done()
}

// Cache only the finite set of individual pieces. Each walker has at
// most one additional draw call, even with every clip occupied.
const pieces = new Map()
const places = ['ear', 'neck', 'watch', 'map', 'light']
export function trailGear(view) {
  let mesh, shown = [], next = []
  function include(place, id, covered = false) {
    const key = place ? place + ':' + id : covered ? id + ':covered' : id
    if (!pieces.has(key)) pieces.set(key, place ? attachment(place, id) : clothing(id, covered))
    next.push(pieces.get(key))
  }
  return (p, holding, torch, map) => {
    next.length = 0
    if (p.gloves) include(null, 'gloves')
    if (p.gaiters) include(null, 'gaiters')
    if (p.shoes && Object.hasOwn(boot, p.shoes)) include(null, p.padded && p.shoes === 'felt' ? 'padded' : p.shoes, p.gaiters)
    if (p.pack && p.receiver && p.food !== deckId) include('strap', deckId)
    if (p.gear) for (const place of places) {
      const id = p.gear[place]
      if (!id || id === holding || place === 'light' && torch || place === 'map' && map) continue
      include(place, id)
    }
    if (mesh) mesh.visible = next.length > 0
    if (!next.length || next.length === shown.length && next.every((g, i) => g === shown[i])) return
    const geometry = mergeGeometries(next)
    if (!mesh) {
      mesh = new T.SkinnedMesh(geometry, view.material)
      mesh.name = 'worn gear'
      mesh.bindMode = 'detached'
      mesh.bind(view.skeleton, new T.Matrix4())
      mesh.boundingSphere = view.body.boundingSphere
      mesh.castShadow = mesh.receiveShadow = true
      view.body.add(mesh)
    } else {
      mesh.geometry.dispose()
      mesh.geometry = geometry
    }
    ;[shown, next] = [next, shown]
  }
}
