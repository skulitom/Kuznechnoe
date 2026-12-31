import { CircleGeometry, PlaneGeometry } from 'three'
import { canvasTrim } from './fittingMaterials.js'

function press(shape, project) {
  const p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = project(-p.getX(i), p.getY(i))
    p.setXYZ(i, x, y, z)
  }
  shape.computeVertexNormals()
  return shape
}

// Follow the chest rings of the full figure and the lighter rotating preview.
// Fold the pocket sides back into the fabric and leave the flap proud of them.
export function canvasPockets(add, section) {
  const front = (x, y, lift) => {
    const [w, d] = section(y)
    return [x, y, -d * (1 - Math.abs(x / w) ** 2.5) ** .4 - lift]
  }
  for (const centre of [-.087, .087]) {
    add(press(new PlaneGeometry(2, 1, 4, 3), (u, v) => {
      const foot = v < -.4
      const x = centre + u * (foot ? .048 : .054)
      const lift = foot || Math.abs(u) === 1 ? .001 : v > .4 ? .004 : .009
      return front(x, 1.214 + .116 * v + (foot ? .006 * u * u : 0), lift)
    }), canvasTrim.pocket)
    add(press(new PlaneGeometry(2, 1, 4, 2), (u, v) =>
      front(centre + .055 * u, 1.266 + .041 * v + .008 * Math.abs(u) * (.5 - v), v > .4 ? 0 : .015 - .005 * u * u)
    ), canvasTrim.flap)
    add(press(new CircleGeometry(.009, 8), (x, y) =>
      front(centre + x, 1.262 + y, .017)
    ), canvasTrim.leather)
  }
}

// The leather wraps around the outside of the sleeve just below the joint.
// Bind it to the forearm so it can't bridge the bend when the wearer reaches.
export function elbowPatch(side, radius) {
  return press(new PlaneGeometry(2, 1, 5, 3), (u, v) => {
    const y = (.112 - .012 * u * u) * v - .05
    const a = side * .83 + u * (Math.abs(v) > .4 ? .72 : .88)
    const r = radius(y)
    return [r * Math.sin(a), y, -r * Math.cos(a)]
  })
}
