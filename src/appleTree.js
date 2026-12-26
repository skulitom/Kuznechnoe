import * as T from 'three'
import { hash } from './fallenSticks.js'
import { ripe } from './foragePlan.js'
import { addCrown } from './treePlacement.js'

const { PI, cos, sin, hypot } = Math
const V = (x, y, z) => new T.Vector3(x, y, z)

// An old apple tree: a short trunk, a wide crown and two loaded boughs that hang over the verge, where
// the lowest apples can be picked from the ground. `site` is the frame at its foot with the road on
// the positive side, and `out` is how far the boughs reach that way. Every apple is a thing of its own.
export function appleTree({ local }, h, out, { wood, plants, apples }) {
  const foot = local(0, 0, 0), bark = 0x6b6156, r = .024 * h
  let n = 40
  const dice = () => hash(foot.x, foot.z, n++), between = (a, b) => a + (b - a) * dice()
  // A bough in five pieces that thins towards its end, bent up in the middle by `lift`.
  function bough(from, to, lift, thick, thin, pieces = 5) {
    const knee = from.clone().lerp(to, .5).add(V(0, lift, 0))
    const at = t => from.clone().lerp(knee, t).lerp(knee.clone().lerp(to, t), t)
    for (let i = 0; i < pieces; i++) wood(at(i / pieces), at((i + 1) / pieces), thick + (thin - thick) * i / pieces, thick + (thin - thick) * (i + 1) / pieces, bark)
    return at
  }
  function hang(at) {
    const size = between(1.12, 1.34)
    apples.push({ kind: 'apple', food: 'aport', x: at.x, y: at.y - .068 * size, z: at.z, seed: dice(), yaw: 2 * PI * dice(), size, crop: 1 })
  }
  const leaves = (at, size, hold) => addCrown(plants, at.x, at.y - hold * size, at.z, size, 5 + Math.floor(2 * dice()), between(.3, .6), between(.3, .75), 0, hold)
  // Twigs to both sides of a bough, each with leaves and an apple or two.
  function bear(at, twigs, long, size, hold, from = .5) {
    for (let i = 0; i < twigs; i++) {
      const t = from + (1 - from) * (i + dice()) / twigs, start = at(t), way = at(Math.min(1, t + .05)).sub(at(t - .05)).setY(0).normalize()
      const turn = (i % 2 ? 1 : -1) * between(.5, 1.25), reach = long * between(.7, 1.2)
      const tip = start.clone().add(V((way.x * cos(turn) - way.z * sin(turn)) * reach, .06 * reach, (way.x * sin(turn) + way.z * cos(turn)) * reach))
      const twig = bough(start, tip, .1 * reach, .0085, .0035, 2)
      hang(twig(between(.86, 1)))
      if (dice() < .55) hang(twig(between(.3, .62)))
      if (i % 2) leaves(tip, size * between(.8, 1.1), hold)
    }
  }

  const lean = between(-.09, .09) * h, fork = local(lean * .6, .27 * h, -.02 * h), top = local(lean, .66 * h, .02 * h)
  wood(local(0, -.2, 0), local(0, .12, 0), r * 1.7, r * 1.2, bark)
  bough(local(0, .1, 0), fork, 0, r * 1.2, r, 3)
  const leader = bough(fork, top, 0, r * .85, r * .36)
  leaves(top, .4 * h, .3)
  const crown = 7, turn = 2 * PI * dice()
  for (let i = 0; i < crown; i++) {
    const a = turn + 2.4 * i + between(-.2, .2), reach = h * between(.27, .39), from = leader(.05 + .75 * i / crown)
    const at = bough(from, local(lean + cos(a) * reach, h * between(.58, .84), sin(a) * reach), .06 * h, r * (.55 - .03 * i), .011)
    leaves(at(1), h * between(.32, .42), .34)
    bear(at, 3, .11 * h, .24 * h, .34)
  }
  // The weight of the fruit has bent these down to where a hand can reach.
  for (const side of [-1, 1]) {
    const at = bough(fork, local(side * between(.55, .95), between(2.32, 2.46), out + between(-.25, .1)), .34, r * .6, .01, 7)
    leaves(at(1), between(.8, 1), .12)
    bear(at, 5, .36, .85, .12, .55)
  }
}

// One apple with its stalk and a leaf, about as big as in the hand and round its own middle.
function appleGeometry(small) {
  const sides = small ? 7 : 10, curve = [[0, -.032], [.01, -.038], [.023, -.034], [.034, -.016], [.039, .006], [.035, .025], [.021, .036], [.008, .031], [0, .022]]
  const body = new T.LatheGeometry(curve.map(([x, y]) => new T.Vector2(x, y)), sides).toNonIndexed(), stalk = new T.CylinderGeometry(.0016, .0016, .05, 3, 1, true).translate(0, .044, 0).toNonIndexed()
  const leaf = new T.BufferGeometry().setFromPoints([[0, .046, 0], [.022, .062, .011], [.046, .054, 0], [0, .046, 0], [.046, .054, 0], [.022, .054, -.013]].map(p => V(...p)))
  leaf.computeVertexNormals()
  const parts = [body, stalk, leaf].map(g => ['position', 'normal'].map(name => g.attributes[name].array)), geometry = new T.BufferGeometry()
  for (const [i, name] of ['position', 'normal'].entries()) geometry.setAttribute(name, new T.BufferAttribute(Float32Array.from(parts.flatMap(part => [...part[i]])), 3))
  const { position } = geometry.attributes, colours = new Float32Array(3 * position.count), c = new T.Color(), pale = new T.Color(0xb7b23c), red = new T.Color(0xc4241a), brown = new T.Color(0x4b3522), green = new T.Color(0x55752f)
  const flesh = body.attributes.position.count, wood = flesh + stalk.attributes.position.count
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    // The cheek that hung in the shade and the hollow round the stalk stay a yellowish green.
    if (i >= flesh) c.copy(i < wood ? brown : green)
    else c.copy(red).lerp(pale, Math.min(1, .8 * Math.max(0, x / .039 - .3) + (y > .02 && hypot(x, z) < .012 ? .8 : 0)))
    c.toArray(colours, 3 * i)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
  return geometry
}

// All the apples hang there from afar, so each group of trees is one mesh. It changes when somebody
// picks one and with the season.
export function appleView(scene, camera, apples, season, small) {
  const far = small ? 110 : 190, geometry = appleGeometry(small), material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const groups = [], turn = new T.Quaternion(), tilt = new T.Euler(), size = new T.Vector3(), at = new T.Vector3()
  for (const p of apples) {
    let group = groups.find(({ list: [q] }) => hypot(p.x - q.x, p.z - q.z) < 90)
    if (!group) groups.push(group = { list: [] })
    group.list.push(p)
    p.matrix = new T.Matrix4().compose(at.set(p.x, p.y, p.z), turn.setFromEuler(tilt.set(.24 * (p.seed - .5), p.yaw, .5 * (p.seed * 7 % 1 - .5))), size.setScalar(p.size))
  }
  for (const group of groups) {
    const mesh = group.mesh = new T.InstancedMesh(geometry, material, group.list.length)
    group.list.forEach((p, i) => mesh.setMatrixAt(i, p.matrix))
    mesh.computeBoundingSphere()
    mesh.receiveShadow = true
    mesh.name = 'apples'
    scene.add(mesh)
  }
  let when, revision
  return {
    near: (x, z, r) => apples.filter(p => hypot(p.x - x, p.z - z) < r),
    draw(play) {
      const now = season.value.z ? 3 : season.value.y ? 2 : season.value.x ? 0 : 1, changed = now !== when || revision !== play?.revision
      when = now
      revision = play?.revision
      for (const { mesh, list } of groups) {
        if (changed) {
          mesh.count = 0
          for (const p of list) if (ripe(p, now) && !play?.taken(p)) mesh.setMatrixAt(mesh.count++, p.matrix)
          mesh.instanceMatrix.needsUpdate = true
        }
        mesh.visible = mesh.count > 0 && mesh.boundingSphere.center.distanceTo(camera.position) < far
      }
    },
  }
}
