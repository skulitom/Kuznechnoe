import * as T from 'three'
import { gloss, merge, part, solid } from './foodParts.js'
import { fishModel } from './fishModel.js'
import { floatPose, lasts, lineOut } from './fishPlan.js'

// The line, the float and the fish on its way out of the water, for the walker
// and for friends. The hands that hold the rod are drawn with the body.
const { hypot, min, max, sin, cos, exp, atan2, PI } = Math
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
const along = 18, dangling = .42

let cork
// A cork float with a red top on a goose quill. Its middle is where the water
// comes up to.
const float = () => cork ??= merge([
  solid([[-.03, 0], [-.029, .006], [-.016, .0165], [0, .0205], [.0005, .0205]], 0xf2eee0, 18),
  solid([[.0005, .0207], [.014, .018], [.026, .009], [.029, .003]], 0xd23a28, 18),
  part(new T.CylinderGeometry(.0042, .005, .05, 8).translate(0, .05, 0), 0xf7f3e4),
  part(new T.CylinderGeometry(.0052, .0052, .05, 8).translate(0, .1, 0), 0xe23a24),
  part(new T.CylinderGeometry(.002, .0024, .05, 8).translate(0, -.05, 0), 0xe6dcc0),
])

export function fishView(scene, camera, reduced) {
  const group = new T.Group(), anglers = new Map(), base = new T.Color(0xe6eef0)
  group.name = 'fishing'
  scene.add(group)
  const paint = new T.LineBasicMaterial({ color: base, transparent: true, opacity: .62, depthWrite: false })
  // The lake keeps its reflection between small movements, and a float that
  // moves by itself would leave a second one behind. So it is not reflected.
  const apart = o => (o.traverse(one => one.layers.set(1)), o)
  function angler() {
    const geometry = new T.BufferGeometry(), position = new T.BufferAttribute(new Float32Array(3 * (along + 8)), 3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', position)
    const line = apart(new T.Line(geometry, paint)), bob = apart(new T.Mesh(float(), gloss()))
    line.frustumCulled = false
    line.renderOrder = 93
    group.add(line, bob)
    return { line, bob, position, fish: {}, at: new T.Vector3(), stage: 'ready', since: 0 }
  }
  const tip = new T.Vector3(), guide = new T.Vector3(), end = new T.Vector3(), hook = new T.Vector3(), hand = new T.Vector3(), size = new T.Vector3(), spot = new T.Vector3()
  const turn = new T.Quaternion(), hangs = new T.Quaternion(), euler = new T.Euler()

  // Small and far off, it still has to be found with the eyes.
  const large = p => 1.15 * max(1, min(3.2, hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z) / 4.4))

  // Where something is now, asked before the picture is drawn. That marks it as
  // drawn already, so everything it hangs on is flagged again.
  function find(node) {
    node.updateWorldMatrix(true, false)
    for (let o = node; o.parent; o = o.parent) o.matrixWorldNeedsUpdate = true
    return node.matrixWorld
  }

  const lifted = (a, id) => a.fish[id] ??= group.add(apart(fishModel(id).group)).children.at(-1)

  function show(a, { line, rod, palm }, me, time, dt) {
    const { stage, id } = line, out = lineOut(stage)
    if (stage !== a.stage) {
      // A float that is thrown in again starts from the rod.
      if (stage === 'flying' || !lineOut(a.stage)) a.at.set(line.x, line.level, line.z)
      a.stage = stage
      a.since = time
    }
    const age = line.age ?? time - a.since, far = hypot(line.x - a.at.x, line.z - a.at.z), quick = me || far > 6 ? 1 : 1 - exp(-9 * dt)
    a.at.x += (line.x - a.at.x) * quick
    a.at.z += (line.z - a.at.z) * quick
    a.at.y = line.level
    const { model, long } = rod
    const stands = find(model)
    tip.copy(rod.tip).applyMatrix4(stands)
    const { bob } = a, dx = tip.x - a.at.x, dz = tip.z - a.at.z, away = hypot(dx, dz) || 1
    // Made while the float lies still, or as soon as a friend's fish bites.
    if (stage === 'waiting' && line.next && age > 1.2) lifted(a, line.next)
    if (stage === 'bite') lifted(a, id)
    let sag = 0, lean = 0, toward = atan2(dx, dz), fishy = false
    if (!out) {
      // It hangs from the tip, and swings a little after the rod has moved.
      if (reduced) spot.copy(tip)
      else spot.copy(a.hung ?? tip).lerp(tip, 1 - exp(-7 * dt))
      ;(a.hung ??= new T.Vector3()).copy(spot)
      end.set(tip.x + max(-.3, min(.3, spot.x - tip.x)), tip.y - dangling, tip.z + max(-.3, min(.3, spot.z - tip.z)))
    } else a.hung = null
    if (stage === 'flying') {
      const k = reduced ? 1 : smooth(age, .1, lasts.flying) * .25 + .75 * max(0, min(1, (age - .1) / (lasts.flying - .1)))
      end.lerpVectors(tip, a.at, k)
      end.y += 4 * (.5 + .07 * away) * k * (1 - k)
      sag = -.05 * away * k
      lean = 1.2 * (1 - k)
    } else if (stage === 'waiting' || stage === 'nibble' || stage === 'bite') {
      const pose = floatPose(stage, age, id), calm = reduced && stage === 'waiting'
      end.set(a.at.x, a.at.y + (calm ? 0 : .006 * sin(time * 1.9)) - pose.sink * large(a.at), a.at.z)
      lean = calm ? 0 : pose.lean
      sag = stage === 'bite' ? .008 * away : .022 * away
    } else if (stage === 'playing') {
      // The fish is below, and the float comes along in front of it.
      hook.set(a.at.x, a.at.y - .25, a.at.z)
      end.set(a.at.x + dx / away * .55, a.at.y - .012 + (reduced ? 0 : .012 * sin(time * 9)), a.at.z + dz / away * .55)
      lean = .9 + .12 * sin(time * 7)
    } else if (stage === 'lifting') {
      const k = reduced ? 1 : smooth(age, .05, lasts.lifting), fish = lifted(a, id)
      find(palm).decompose(hand, turn, size)
      hook.set(a.at.x, a.at.y - .1, a.at.z).lerp(hand, k)
      hook.y += .75 * 4 * k * (1 - k) * .5
      // Nose up on the line at first, then as it will lie in the hand.
      hangs.setFromEuler(euler.set(.25 * sin(age * 11) * (1 - k), toward + PI / 2 + .5 * sin(age * 7) * (1 - k), .2 * sin(age * 13) * (1 - k)))
      fish.position.copy(hook)
      fish.quaternion.copy(hangs).slerp(turn, smooth(k, .62, 1))
      // The hand is drawn small and near, so the fish shrinks to match it.
      fish.scale.setScalar(1 + (size.y - 1) * k)
      fishy = true
      end.lerpVectors(hook, tip, .3)
    } else if (stage === 'back') {
      const k = reduced ? 1 : max(0, min(1, age / lasts.back))
      end.lerpVectors(a.at, tip, k * k)
      end.y += k < .5 ? 0 : -dangling * smooth(k, .5, 1)
      lean = 1.1 * (1 - k)
    }
    for (const key in a.fish) a.fish[key].visible = fishy && key === id
    const loose = long > .5
    a.line.visible = bob.visible = loose
    if (!loose) return
    const wide = out && stage !== 'lifting' ? large(end) : .8
    bob.position.copy(end)
    bob.scale.setScalar(wide)
    bob.quaternion.setFromEuler(euler.set(lean * cos(toward), 0, -lean * sin(toward)))
    // From the reel through the rings to the tip, and then to the float.
    const { position } = a
    let n = 0
    for (const ring of rod.guides) {
      guide.copy(ring).applyMatrix4(stands)
      position.setXYZ(n++, guide.x, guide.y, guide.z)
    }
    spot.set(0, .125 * wide, 0).applyQuaternion(bob.quaternion).add(end)
    for (let i = 1; i <= along; i++) {
      const k = i / along, y = tip.y + (spot.y - tip.y) * k - 4 * sag * k * (1 - k)
      position.setXYZ(n++, tip.x + (spot.x - tip.x) * k, out ? max(y, min(line.level + .006, spot.y)) : y, tip.z + (spot.z - tip.z) * k)
    }
    if (stage === 'playing' || stage === 'lifting') position.setXYZ(n++, hook.x, hook.y + (fishy ? .1 : 0), hook.z)
    a.line.geometry.setDrawRange(0, n)
    position.needsUpdate = true
  }

  let last = 0
  // `rods` finds the rod and the left hand of a friend by their number.
  function draw(own, others, time, light, waterAt) {
    const dt = max(0, min(.1, time - last)), seen = new Set()
    last = time
    paint.color.copy(base).multiply(light)
    if (own) {
      seen.add('me')
      if (!anglers.has('me')) anglers.set('me', angler())
      show(anglers.get('me'), own, true, time, dt)
    }
    for (const { slot, line, x, z, id, rod, palm } of others) {
      if (!line) continue
      seen.add(slot)
      if (!anglers.has(slot)) anglers.set(slot, angler())
      show(anglers.get(slot), { line: { stage: line, x, z, id, level: waterAt(x, z)?.level ?? 0 }, rod, palm }, false, time, dt)
    }
    for (const [key, a] of anglers) if (!seen.has(key)) {
      a.line.visible = a.bob.visible = false
      for (const id in a.fish) a.fish[id].visible = false
      a.stage = 'ready'
    }
  }
  // Ready before the first cast, so that nothing has to be prepared then.
  anglers.set('me', angler())
  return { group, draw }
}
