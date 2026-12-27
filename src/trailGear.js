import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bodyPieces, loft, restAt } from './bodyShape.js'
import { drawRadio, drawTool } from './previewGear.js'
import { deckId } from './tapeList.js'

export const workGloves = 0xdb8840
const boots = { studs: 0xb6734b, rubber: 0x51654d, felt: 0xc7a078, padded: 0xc7a078 }

// Bind each piece once, in the same joint frames as the bare walker. A
// bent knee or a lifted heel then needs no work from the equipment code.
function clothing(id) {
  const { add, done } = bodyPieces()
  for (const side of ['L', 'R']) {
    const shin = 'shin' + side, foot = 'foot' + side, hand = 'hand' + side, fore = 'fore' + side
    const at = (joint, geometry, colour, bind = joint) => add(geometry.translate(...restAt[joint]), colour, bind)
    if (id === 'gloves') {
      at(fore, loft([[-.309, .043, .045], [-.282, .061, .061], [-.24, .065, .065]], 12, 2), workGloves)
      at(fore, loft([[-.26, .066, .066], [-.252, .067, .067]], 12, 2), 0x723d2a)
      at(hand, new T.SphereGeometry(1, 12, 8).scale(.04, .071, .055).translate(0, -.029, -.003), workGloves)
      at(hand, new T.SphereGeometry(1, 8, 6).scale(.021, .041, .023).rotateX(-.55)
        .translate(side === 'L' ? .012 : -.012, -.013, -.047), workGloves)
    } else if (id === 'gaiters') {
      at(shin, loft([[-.31, .091, .091], [-.21, .092, .092], [-.055, .096, .096]]), 0x738665)
      for (const y of [-.273, -.084]) at(shin, loft([[y, .098, .098], [y + .018, .098, .098]]), 0xd4ae6d)
    } else {
      const bends = (x, y, z) => {
        const toe = T.MathUtils.smoothstep(-z, .085, .125)
        return [[foot, 1 - toe], ['toe' + side, toe]]
      }
      const colour = boots[id], high = id === 'rubber' ? -.185 : -.28
      at(shin, loft([[-.413, .077, .079], [-.325, .082, .084], [high, .089, .089]], 12, 2), colour)
      // Keep the same centre and flex point as the round toe underneath.
      at(foot, loft([[-.093, .074, .146], [-.057, .078, .154],
        [-.019, .076, .151], [.011, .064, .132], [.033, .046, .089]], 16, 2.8).translate(0, 0, -.05), colour, bends)
      at(foot, loft([[-.11, .075, .151], [-.101, .081, .156], [-.079, .081, .156]], 16).translate(0, 0, -.05),
        id === 'padded' ? 0x99e6d5 : id === 'studs' ? 0xd87142 : 0x352d31, bends)
    }
  }
  return done()
}

// Use the same small tool shapes as the inventory, now relative to the
// wearer's moving chest, belt, ear or left wrist.
function attachment(place, id) {
  const { add, done } = bodyPieces()
  const joint = place === 'watch' ? 'foreL' : place === 'ear' ? 'head' :
    place === 'hip' || place === 'belt' ? 'hips' : 'chest'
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
  else drawTool(part, id, place === 'hip' ? -.145 : .145, -.108, -.154)
  return done()
}

// Cache only the finite set of individual pieces. Each walker has at
// most one additional draw call, even with every clip occupied.
const pieces = new Map()
const places = ['ear', 'neck', 'watch', 'belt', 'hip', 'map', 'light']
export function trailGear(view) {
  let mesh, shown = [], next = []
  function include(place, id) {
    const key = place ? place + ':' + id : id
    if (!pieces.has(key)) pieces.set(key, place ? attachment(place, id) : clothing(id))
    next.push(pieces.get(key))
  }
  return (p, holding, torch, map) => {
    next.length = 0
    if (p.gloves) include(null, 'gloves')
    if (p.gaiters) include(null, 'gaiters')
    if (p.shoes && Object.hasOwn(boots, p.shoes)) include(null, p.padded && p.shoes === 'felt' ? 'padded' : p.shoes)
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
