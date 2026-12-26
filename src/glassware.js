import * as T from 'three'
import { gloss, merge, part, solid } from './foodParts.js'
import { drinkIn } from './liquid.js'

const { PI, sin, cos } = Math
const at = (a, y, r) => [r * sin(a), y, r * cos(a)]
function bow(points, radius, sides) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  return new T.TubeGeometry(path, 24, radius, sides)
}

// Pressed glass. The flat panels soften into a round drinking lip and a
// heavy foot. Only the outside is fluted, the liquid can still roll freely.
function vessel(r, h, mug) {
  const sides = mug ? 12 : 16, count = sides * 4
  const profile = [[.003, 0], [.003, .72], [.001, .78], [.001, .84], [.004, .89], [.009, .89],
    [.012, .89], [.016, .89], [h - .025, .984], [h - .021, .985], [h - .018, .985],
    [h - .016, .99], [h - .002, 1], [h, .994], [h + .0005, .957], [h, .922],
    [h - .003, .916], [.015, .79], [.012, .75], [.012, 0]]
  const wall = new T.LatheGeometry(profile.map(([y, k]) => new T.Vector2(k * r, y)), count)
  const p = wall.attributes.position
  for (let i = 0; i <= count; i++) {
    const a = i * 2 * PI / count
    for (let j = 6; j <= 9; j++) {
      const k = profile.length * i + j, facet = i % 4 === 0 ? 0 : i % 2 ? .78 : 1
      const cut = (mug ? .050 : .034) * facet * (j === 6 || j === 9 ? .32 : 1)
      const outer = r * (profile[j][1] - cut)
      p.setXYZ(k, ...at(a, p.getY(k), outer))
    }
  }
  wall.computeVertexNormals()
  if (!mug) return wall
  const handle = bow([[.029, .037], [.026, .049], [.03, .066], [.045, .071],
    [.085, .073], [.099, .066], [.103, .05], [.1, .039]].map(([y, radius]) => at(-1.39, y, radius)), .007, 10)
  // The handle widens into a thumb rest at each join.
  const q = handle.attributes.position
  for (let i = 0; i < q.count; i++) {
    const reach = Math.hypot(q.getX(i), q.getZ(i))
    const k = 1 - T.MathUtils.smoothstep(reach, .04, .054)
    q.setY(i, q.getY(i) + k * (q.getY(i) - (q.getY(i) < .06 ? .029 : .101)) * .65)
  }
  handle.computeVertexNormals()
  return merge([wall, handle])
}

// The railway tea glass sits in a stamped metal holder with a rolled
// foot, brass beading and dark recesses along the edge of the cut-outs.
function holder(r) {
  const silver = 0xbcbab1, brass = 0xc19b5c, dark = 0x5e5b55, ear = -1.19
  const parts = [
    solid([[-.0008, 0], [-.0008, r], [.001, r + .003], [.003, r + .003], [.006, r]], silver),
    solid([[.005, r], [.011, r + .0004], [.013, r + .0004], [.014, r - .001]], dark),
    solid([[.05, r], [.051, r + .002], [.06, r + .002], [.062, r + .001], [.062, r - .001]], silver),
    part(bow([[.056, .034], [.06, .051], [.075, .06], [.069, .067], [.028, .06], [.014, .049], [.011, .033]]
      .map(([y, radius]) => at(ear, y, radius)), .0036, 8), silver),
  ]
  for (const [y, radius] of [[.003, .037], [.012, .035], [.052, .036], [.059, .036]]) {
    parts.push(part(new T.TorusGeometry(radius, .0011, 5, 36).rotateX(PI / 2).translate(0, y, 0), brass))
  }
  for (let i = 0; i < 14; i++) {
    const a = 2 * PI * i / 14
    for (const side of [-1, 1]) {
      const mid = a + side * PI / 14
      parts.push(part(new T.TubeGeometry(new T.CatmullRomCurve3([at(a, .012, .034), at(mid, .033, .035),
        at(a, .052, .035)].map(p => new T.Vector3(...p))), 8, .0016, 5), silver))
    }
    parts.push(part(new T.SphereGeometry(.0027, 6, 4).translate(...at(a + PI / 14, .033, .036)), brass))
  }
  return merge(parts)
}

let mugShape, tumbler, metal
export function glassware(id, [tint, color, opacity, film]) {
  const mug = id === 'kruzhka', r = mug ? .041 : .034, h = mug ? .125 : .115
  const group = new T.Group(), grip = h * .45
  const drink = drinkIn(mug ? 'mug' : 'tumbler', {
    outline: [[.01, r * .83], [h, r - .0008]], full: h - (mug ? .006 : .014),
    color, opacity, film, foam: mug ? .012 : 0, fizzy: mug || id === 'gazirovka',
  })
  const wall = mug ? mugShape ??= vessel(r, h, true) : tumbler ??= vessel(r, h, false)
  group.add(drink.group, drink.glass(tint, .21, wall))
  if (id === 'home-tea') group.add(new T.Mesh(metal ??= holder(r), gloss()))
  group.position.y = -grip
  return { group, show: drink.set, h, grip }
}
