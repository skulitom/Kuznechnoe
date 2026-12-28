import * as T from 'three'
import { drawBinLids } from './binLids.js'
import { doorYards } from './doorYards.js'
import { merge, part, solid } from './foodParts.js'
import { collection, collectionWalks, containers, junkBox, litter, newBins, oldSet } from './litterPlan.js'
import { junkBoxParts, oldSetParts } from './partModel.js'
import { outlineDistance } from './outline.js'
import { roadIndex } from './roads.js'
import { streetPack, wrapping } from './streetPacks.js'
import { boundFurniture, cellKey } from './spatialBatches.js'

const { PI, sin } = Math
const block = (x, y, z, w, h, d, color, turn = 0, tip = 0) =>
  part(new T.BoxGeometry(w, h, d).rotateZ(tip).rotateY(turn).translate(x, y, z), color)
const sheet = (corners, color) => {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.computeVertexNormals()
  return part(g, color)
}
const shaded = (color, by) => new T.Color(color).multiplyScalar(by).getHex()

// A full rubbish bag: creased all round, and drawn together into a knot at the top.
function sack(r, color, seed = 0) {
  const g = new T.IcosahedronGeometry(r, 2), p = g.attributes.position, v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const [x, y, z] = v.toArray().map(n => n / r), pull = Math.max(0, y - .55) / .45
    v.multiplyScalar(1 + .1 * sin(5.3 * x + 3.1 * z + seed) * sin(4.7 * y - 2.9 * x + 2 * seed) - .13 * Math.max(0, sin(9 * Math.atan2(z, x) + seed)) * (.3 + pull))
    v.x *= 1.08 - .35 * pull
    v.z *= .95 - .3 * pull
    v.y = Math.max(-.55 * r, v.y * .78)
    p.setXYZ(i, ...v)
  }
  g.computeVertexNormals()
  const knot = [-1, 1].map(s => new T.ConeGeometry(.16 * r, .34 * r, 5).rotateZ(PI + s * .55).translate(s * .11 * r, .86 * r, 0))
  return [g, ...knot].map(q => part(q, (x, y, z) => shaded(color, .84 + .16 * sin(31 * x + 23 * z + 9 * y))))
}

// An open vessel with straight sides: painted outside, another colour within.
// `at(y, inset)` gives the four corners at a height.
function vessel(at, low, high, floor, thin, [first, second], rim, inside) {
  const a = at(low, 0), b = at(high, 0), c = at(high, thin), d = at(floor, thin), parts = []
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    parts.push(sheet([a[i], a[j], b[j], b[i]], i % 2 ? first : second), sheet([b[i], b[j], c[j], c[i]], rim), sheet([c[i], c[j], d[j], d[i]], inside))
  }
  return [...parts, sheet(d, 0x2a1d17), sheet([...a].reverse(), 0x32382f)]
}

// A box of sheet steel, open at the top, with the post it hangs on at the front.
const paints = { green: 0x3e9f5e, red: 0x9c3a2e, blue: 0x35689f }
export function boxParts(kind, { width: w, depth: d, height: top }) {
  const paint = paints[kind], foot = .09, post = d / 2 + .022
  // Slightly narrower at the bottom.
  const at = (y, inset) => {
    const a = w / 2 - inset - (top - y) * .05, b = d / 2 - inset - (top - y) * .05
    return [[-a, y, -b], [-a, y, b], [a, y, b], [a, y, -b]]
  }
  return merge([
    ...vessel(at, foot, top, foot + .16, .007, [paint, shaded(paint, .9)], shaded(paint, .75), (x, y) => y > top - .1 ? 0x8c5842 : 0x2c1b16),
    block(0, .13, post, .062, .6, .03, shaded(paint, 1.08)), block(0, .41, post - .012, .08, .035, .024, shaded(paint, .72)),
    ...[-1, 1].map(s => block(s * (w / 2 - .03), .045, 0, .028, .1, d + .02, 0x4a3a2f)),
    // What the neighbours have thrown away.
    block(.04, foot + .2, -.03, .12, .05, .09, 0xe8e6dc, .5, .35), block(-.075, foot + .19, .045, .08, .045, .1, 0xa9b7c4, -.4, .2),
    block(-.05, foot + .185, -.08, .1, .03, .06, 0xc9ae78, 1.1, -.25),
  ])
}

// Cast concrete with upright ribs, wider at the top. The rubbish on the bottom leaves room for more.
export function urnParts(kind, { width: w, depth: d, height: top }) {
  const paint = kind === 'white' ? 0xe4e2da : 0xb3aea2
  const at = (y, inset) => {
    const a = w / 2 - inset - (top - y) * .07, b = d / 2 - inset - (top - y) * .07
    return [[-a, y, -b], [-a, y, b], [a, y, b], [a, y, -b]]
  }
  const ribs = [0, 1, 2, 3].flatMap(i => [-.12, -.04, .04, .12].map(u =>
    part(new T.BoxGeometry(.035, top - .14, .02).rotateX(.07).translate(u, top / 2, w / 2 - .018).rotateY(i * PI / 2), shaded(paint, i % 2 ? .95 : 1.02))))
  return merge([
    ...vessel(at, .02, top, top - .3, .05, [paint, shaded(paint, .94)], shaded(paint, 1.05), 0x57524a), ...ribs,
    block(.05, top - .27, -.04, .14, .06, .11, 0xdedcd2, .4, .3), block(-.06, top - .27, .05, .1, .05, .11, 0x8fa6bd, -.5, -.2), block(-.03, top - .27, -.08, .12, .05, .07, 0xb98a4e, 1, .2),
    ...kind === 'urn' ? [part(new T.CylinderGeometry(.03, .032, .2, 9).rotateZ(.5).translate(.07, top - .16, .08), 0x7fa287)] : [],
  ])
}

// A steel container on four wheels, rusty along the bottom, with bags up to about two thirds.
export function containerParts({ width: w, depth: d, height: top }) {
  const foot = .17, green = 0x47705c
  const at = (y, inset) => {
    const a = w / 2 - inset - (top - y) * .13, b = d / 2 - inset - (top - y) * .14
    return [[-a, y, -b], [-a, y, b], [a, y, b], [a, y, -b]]
  }
  const worn = shade => (x, y) => y < foot + .02 ? 0x6b4632 : shaded(green, shade)
  const bags = [[-.34, .1, .25, 0x2c2f33], [.05, -.16, .27, 0xd9d8d2], [.36, .12, .24, 0x36383c], [-.12, .2, .19, 0x5b86a8], [.3, -.2, .17, 0xc9b482]]
  return merge([
    ...vessel(at, foot, top, top - .62, .02, [worn(1), worn(.9)], 0x33493f, 0x3a322b),
    ...[[0, d / 2, w + .05, .05], [0, -d / 2, w + .05, .05]].map(([x, z, l, t]) => block(x, top - .02, z, l, .055, t, 0x36534a)),
    ...[-1, 1].map(s => block(s * w / 2, top - .02, 0, .05, .055, d, 0x36534a)),
    // Upright creases, and the pins that the lorry lifts it by.
    ...[-1, 1].flatMap(s => [-.36, 0, .36].map(x => part(new T.BoxGeometry(.06, .82, .025).rotateX(s * .14).translate(x, .69, s * (d / 2 - .062)), 0x3e6351))),
    ...[-1, 1].map(s => part(new T.CylinderGeometry(.035, .035, .16, 8).rotateZ(PI / 2).translate(s * (w / 2 + .05), .93, 0), 0x55524c)),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => part(new T.CylinderGeometry(.085, .085, .05, 10).rotateZ(PI / 2).translate(s * .4, .085, t * .27), 0x26272a))),
    ...bags.flatMap(([x, z, r, color], i) => sack(r, color, i).map(g => g.rotateY(i).translate(.94 * x, top - .5 + .03 * (i % 2), .94 * z))),
  ])
}

// Nothing with a name on it. Each lies on the ground around its own origin.
const tints = {
  paper: [0xe9e6db, 0xdcd9cc, 0xf0eee6], wrapper: [0xb8402f, 0x3f6fae, 0xd9a832, 0x4f9a5a], bottle: [0x9cc3c9, 0x7fa287, 0xa9785a],
  can: [0xb9bec1, 0xb0483a, 0x4a7a58], carton: [0xc4a273, 0xe0ddd0, 0x7f9fb8], bag: [0xe6e6e1, 0x34373b, 0x7fa5c4], butt: [0xe8dfc9, 0xcf9a58],
}
const lying = (g, r) => g.rotateZ(PI / 2).translate(0, r, 0)
export function scrap(kind, shade, index = Math.floor(shade * 97) % tints[kind].length) {
  const color = tints[kind][index], bend = .6 + .8 * shade
  if (kind === 'paper') return part(new T.IcosahedronGeometry(.036 + .02 * shade, 0).scale(1, .7, .85).translate(0, .025, 0), (x, y, z) => shaded(color, x * z > 0 ? 1 : .88))
  if (kind === 'wrapper') return merge([
    sheet([[-.07, .012, .035], [0, .004 + .022 * bend, .04], [0, .006 + .02 * bend, -.035], [-.075, .008, -.03]], color),
    sheet([[0, .004 + .022 * bend, .04], [.07, .008, .03], [.064, .016, -.036], [0, .006 + .02 * bend, -.035]], shaded(color, .85)),
  ])
  if (kind === 'bottle') return merge([
    part(lying(new T.CylinderGeometry(.031, .031, .15, 9), .031), color), part(lying(new T.CylinderGeometry(.012, .031, .05, 9), .031).translate(-.1, 0, 0), color),
    part(lying(new T.CylinderGeometry(.014, .014, .025, 8), .031).translate(-.132, 0, 0), shaded(color, .6)),
  ])
  if (kind === 'can') return merge([
    part(lying(new T.CylinderGeometry(.031, .026, .06, 9), .028).translate(.028, 0, 0), color), part(lying(new T.CylinderGeometry(.026, .031, .055, 9), .028).translate(-.028, 0, .004), shaded(color, .9)),
  ])
  if (kind === 'carton') return block(0, .03, 0, .15, .055, .085, color, 0, .05)
  if (kind === 'bag') {
    const r = .16 + .07 * shade
    return merge(sack(r, color, 7 * shade)).translate(0, .5 * r, 0)
  }
  return part(lying(new T.CylinderGeometry(.0045, .0045, .03, 5), .0045), color)
}

// Retain the scatter's outline and colour. The open end, folded seam or
// torn foil catches the light from standing height, even at the darker lids.
export function lyingPack(id) {
  const pack = wrapping.get(id)
  if (!pack) return
  const { kind, index } = pack, body = scrap(kind, .5, index)
  const foil = 0xd5d9d6, cream = 0xf5eacd
  if (kind === 'can') {
    const end = (x, z, r, color) => part(lying(new T.CylinderGeometry(r, r, .004, 12), .028).translate(x, 0, z), color)
    return merge([body, end(-.056, .004, .027, foil), end(.058, 0, .027, foil),
      end(.059, 0, .022, 0x4d4944), end(-.057, .004, .021, 0x939a9d),
      part(lying(new T.CylinderGeometry(.0315, .0315, .012, 12), .028).translate(-.001, 0, .002), cream)])
  }
  if (kind === 'carton') return merge([body,
    block(-.033, .056, 0, .057, .003, .065, cream, 0, .05),
    block(-.032, .058, 0, .035, .002, .016, tints.carton[index], 0, .05),
    block(.074, .034, 0, .008, .014, .087, cream, 0, -.4),
    block(.038, .06, 0, .01, .003, .086, cream, 0, .05)])
  return merge([body,
    sheet([[-.079, .014, .035], [-.061, .016, .036], [-.065, .013, -.03], [-.082, .009, -.03]], foil),
    sheet([[-.034, .022, .018], [-.003, .028, .02], [-.003, .028, -.021], [-.034, .022, -.015]], cream)])
}

// Snow settles on whatever faces upwards, and is brushed off here and there. Small things go
// under it altogether.
export function weathered(season, buried = false) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: buried ? T.DoubleSide : T.FrontSide })
  material.userData.streetObjects = true
  material.customProgramCacheKey = () => 'door yards' + buried
  material.onBeforeCompile = s => {
    s.uniforms.season = season
    s.vertexShader = 'uniform vec3 season; varying float faceUp; varying vec2 lain;\n' + s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      faceUp = normal.y;
      lain = position.xz;
      #ifdef USE_INSTANCING
        lain += instanceMatrix[3].xz * 7.3;
      #endif
      ${buried ? 'transformed.y -= .13 * season.z;' : ''}`)
    s.fragmentShader = 'uniform vec3 season; varying float faceUp; varying vec2 lain;\n' + s.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
      vec2 q = lain * 9.;
      float worn = .5 + .25 * sin(q.x * 1.3 + 2. * sin(q.y * .9)) + .25 * sin(q.y * 2.7 - 1.7 * sin(q.x * .61));
      float grain = fract(sin(dot(floor(lain * 170.), vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .93), season.z * smoothstep(.6, .95, faceUp) * clamp(worn * 1.15 + .35 * grain - .22, 0., .93));`)
  }
  return material
}

export function drawLitter({ scene, data, H, material, season, lay }) {
  const bins = newBins(data)
  if (!bins.length) return
  drawBinLids(scene, data, H, bins, material)
  for (const { ring } of collection) lay(ring, 0xa7a196)
  // One mesh for each kind of bin in a block of the town.
  const cells = new Map(), up = new T.Vector3(0, 1, 0), turn = new T.Quaternion(), one = new T.Vector3(1, 1, 1), tone = new T.Color()
  for (const item of [...bins, ...containers]) {
    const key = item.kind + cellKey(item.x, item.z, 416)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(item)
  }
  const shapes = new Map()
  for (const list of cells.values()) {
    const [{ kind }] = list
    if (!shapes.has(kind)) shapes.set(kind, (kind === 'container' ? containerParts : kind === 'urn' || kind === 'white' ? urnParts : boxParts)(...kind === 'container' ? list : [kind, list[0]]))
    const mesh = new T.InstancedMesh(shapes.get(kind), material, list.length)
    mesh.name = 'bins'
    list.forEach(({ x, z, a, lift }, i) => {
      mesh.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(x, H(x, z) + lift, z), turn.setFromAxisAngle(up, -a), one))
      const age = .5 + .5 * sin(x * .37 + z)
      mesh.setColorAt(i, tone.setRGB(.88 + .14 * age, .9 + .1 * age, .88 + .16 * (1 - age)))
    })
    mesh.castShadow = mesh.receiveShadow = true
    boundFurniture(mesh, kind === 'container' ? 1.5 : .6)
    scene.add(mesh)
  }
  // The old television and the box of junk beside it.
  const ground = H(oldSet.x, oldSet.z) + oldSet.lift
  const set = new T.Mesh(merge([oldSetParts().rotateY(-oldSet.a), junkBoxParts().rotateY(-junkBox.a).translate(junkBox.x - oldSet.x, H(junkBox.x, junkBox.z) + junkBox.lift - ground, junkBox.z - oldSet.z)]), material)
  set.name = 'old television'
  set.position.set(oldSet.x, ground, oldSet.z)
  set.castShadow = set.receiveShadow = true
  scene.add(set)
  // Everything that lies about in one block of the town is one small mesh.
  const paving = doorYards(data).flatMap(y => [...y.slabs, ...y.paths].map(ring => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    return [ring, y.lift + .068, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  }))
  const roads = roadIndex([...data.roads, ...collectionWalks(data)]), groups = new Map()
  for (const { x, z, kind, turn: way, shade } of litter(data)) {
    // Pickups belong to the nearby instanced view and disappear individually.
    if (streetPack(kind, shade)) continue
    const group = cellKey(x, z, 416)
    const under = paving.find(([ring, , west, east, north, south]) => x >= west && x <= east && z >= north && z <= south && Math.abs(ring[0][0] - x) < 30 && Math.abs(ring[0][1] - z) < 30 && outlineDistance(ring, x, z) > 0)
    const y = H(x, z) + (under ? under[1] : roads.blocked(x, z, null, 0) ? .066 : .012)
    if (!groups.has(group)) groups.set(group, { x, y, z, parts: [] })
    const g = groups.get(group)
    g.parts.push(scrap(kind, shade).rotateY(way).translate(x - g.x, y - g.y, z - g.z))
  }
  const loose = weathered(season, true)
  for (const { x, y, z, parts } of groups.values()) {
    const mesh = new T.Mesh(merge(parts), loose)
    mesh.name = 'litter'
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    mesh.updateMatrix()
    scene.add(mesh)
  }
}
