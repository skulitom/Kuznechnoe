import * as T from 'three'
import { gloss, merge, part, solid } from './foodParts.js'
import { fishModel } from './fishModel.js'
import { fish as kinds, floatPose, lasts, lineOut } from './fishPlan.js'
import { flapping, holeAt, iceLasts, layOn } from './icePlan.js'

// The line, the float and the fish on its way out of the water, for the walker
// and for friends. The hands that hold the rod are drawn with the body. In
// winter the line goes through the ice, and the fish is laid beside the hole.
const { abs, hypot, min, max, sin, cos, exp, atan2, PI } = Math
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
const along = 18, dangling = .42

let cork, bait, dim
// What lies on the snow darkens it a little underneath.
const shadow = () => {
  if (dim) return dim
  const g = new T.RingGeometry(0, 1, 24, 4).rotateX(-PI / 2), { position: p } = g.attributes, colors = []
  for (let i = 0; i < p.count; i++) colors.push(1, 1, 1, .34 * (1 - hypot(p.getX(i), p.getZ(i))) ** .8)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  return dim = { geometry: g, material: new T.MeshBasicMaterial({ color: 0x1c2a38, vertexColors: true, transparent: true, depthWrite: false }) }
}
// What goes down a hole on the end of the line: a drop of lead with a red bead.
const jig = () => bait ??= merge([
  solid([[-.009, 0], [-.0075, .0042], [-.002, .0055], [.004, .0032], [.008, .0006]], 0x59616a, 12),
  part(new T.SphereGeometry(.0026, 8, 6).translate(.0035, -.0095, 0), 0xd23a28),
])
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
  // Pale line cannot be seen against snow.
  const dark = new T.Color(0x4c5a60), paintIce = new T.LineBasicMaterial({ color: dark, transparent: true, opacity: .72, depthWrite: false })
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
    return { line, bob, jig: null, shade: null, lies: null, position, fish: {}, at: new T.Vector3(), stage: 'ready', since: 0 }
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

  function lifted(a, id) {
    if (!a.fish[id]) {
      const { group: whole, lips, hold } = fishModel(id)
      Object.assign(whole.userData, { nose: lips.y, thick: hold[1], long: kinds[id].long })
      group.add(a.fish[id] = apart(whole))
    }
    return a.fish[id]
  }

  const flat = new T.Matrix4(), across = new T.Vector3(), ahead = new T.Vector3(), upward = new T.Vector3(0, 1, 0), rested = new T.Quaternion(), stood = new T.Vector3()
  // Down through the hole, and a fish up through it and over onto the snow.
  // `from` is where the angler is.
  function showIce(a, { line, rod }, from, time, dt) {
    const { stage, id } = line, hole = holeAt(line.x, line.z) ?? line, out = lineOut(stage), on = hole.level + .014
    if (stage !== a.stage) {
      if (stage !== 'caught') a.lies = null
      a.stage = stage
      a.since = time
    }
    const age = line.age ?? time - a.since, { model, long } = rod, stands = find(model)
    tip.copy(rod.tip).applyMatrix4(stands)
    if (stage === 'waiting' && line.next && age > 1.2) lifted(a, line.next)
    if (stage === 'bite' || stage === 'playing') lifted(a, id)
    a.at.set(hole.x, on, hole.z)
    const hangs = .15
    let bait = 0, fishy = false
    if (!out) {
      if (reduced) spot.copy(tip)
      else spot.copy(a.hung ?? tip).lerp(tip, 1 - exp(-7 * dt))
      ;(a.hung ??= new T.Vector3()).copy(spot)
      end.set(tip.x + max(-.1, min(.1, spot.x - tip.x)), tip.y - hangs, tip.z + max(-.1, min(.1, spot.z - tip.z)))
      bait = 1
    } else a.hung = null
    if (stage === 'flying' || stage === 'back') {
      // It is let down beside the rod and into the hole. Under the ice it is gone.
      const k = reduced ? 1 : max(0, min(1, age / (stage === 'back' ? iceLasts.back : .75))), down = stage === 'back' ? 1 - k * k : smooth(k, 0, 1)
      hook.set(tip.x, tip.y - hangs, tip.z)
      end.lerpVectors(hook, a.at, down)
      bait = down < .97 ? 1 : 0
    } else if (stage === 'waiting' || stage === 'nibble' || stage === 'bite') end.copy(a.at)
    else if (stage === 'playing') {
      // It circles below, and the line goes round the hole with it.
      const wide = reduced ? 0 : .045
      end.set(hole.x + wide * sin(time * 2.3), on, hole.z + wide * cos(time * 1.9))
    }
    if (stage === 'lifting' || stage === 'caught') {
      const fish = lifted(a, id), { nose, thick, long: length } = fish.userData, lies = a.lies ??= layOn(hole, from)
      const k = stage === 'caught' || reduced ? 1 : max(0, min(1, age / iceLasts.lifting))
      ahead.set(sin(lies.turn), 0, cos(lies.turn))
      rested.setFromRotationMatrix(flat.makeBasis(across.crossVectors(ahead, upward), ahead, upward))
      // Straight up until the tail is clear of the ice, then over to the side.
      const up = smooth(k, 0, .5), over = smooth(k, .42, .95), whole = 2 * nose + .12
      fish.position.set(hole.x + (lies.x - hole.x) * over, on - whole + (whole * 2 + .02) * up, hole.z + (lies.z - hole.z) * over)
      const beat = stage === 'caught' && !reduced ? flapping(age) : 0, ground = hole.level + thick * .94
      if (over > 0) fish.position.y += (ground - fish.position.y) * smooth(k, .62, 1)
      fish.position.y += .035 * beat * abs(sin(age * 21))
      turn.setFromEuler(euler.set(.16 * sin(age * 13) * (1 - over), lies.turn - PI / 2 + .3 * sin(age * 6) * (1 - over), .14 * sin(age * 15) * (1 - over)))
      fish.quaternion.copy(turn).slerp(rested, smooth(k, .45, .95))
      if (beat) fish.quaternion.multiply(turn.setFromEuler(euler.set(.22 * beat * sin(age * 21), .4 * beat * sin(age * 17), .1 * beat * sin(age * 19))))
      fishy = true
      a.shade ??= group.add(apart(new T.Mesh(shadow().geometry, shadow().material))).children.at(-1)
      a.shade.visible = over > .7
      // Its middle is behind the place where a hand would take it.
      a.shade.position.set(lies.x, hole.level + .009, lies.z).addScaledVector(ahead, nose - length / 2)
      a.shade.rotation.y = lies.turn
      a.shade.scale.set(length * .13 + .02, 1, length * .5).multiplyScalar(1.3 - .3 * smooth(k, .7, 1))
      if (stage === 'lifting') {
        // Tight to its mouth, and off the hook as it touches the snow.
        hook.set(0, nose, 0).applyQuaternion(fish.quaternion).add(fish.position)
        end.copy(hook).lerp(spot.set(tip.x, tip.y - hangs, tip.z), smooth(k, .9, 1))
        bait = k > .9 ? 1 : 0
      }
    }
    for (const key in a.fish) a.fish[key].visible = fishy && key === id
    if (a.shade && !fishy) a.shade.visible = false
    const loose = long > .5
    a.bob.visible = false
    a.line.visible = loose
    a.line.material = paintIce
    if (loose && bait && !a.jig) group.add(a.jig = apart(new T.Mesh(jig(), gloss())))
    if (a.jig) a.jig.visible = loose && !!bait
    if (!loose) return
    a.jig?.position.copy(end)
    const { position } = a, slack = stage === 'waiting' || !out ? .004 : 0
    let n = 0
    for (const ring of rod.guides) {
      guide.copy(ring).applyMatrix4(stands)
      position.setXYZ(n++, guide.x, guide.y, guide.z)
    }
    for (let i = 1; i <= along; i++) {
      const k = i / along, bow = 4 * slack * k * (1 - k)
      position.setXYZ(n++, tip.x + (end.x - tip.x) * k + bow, tip.y + (end.y - tip.y) * k, tip.z + (end.z - tip.z) * k)
    }
    a.line.geometry.setDrawRange(0, n)
    position.needsUpdate = true
  }

  function show(a, { line, rod, palm }, me, time, dt) {
    if (line.ice) return showIce(a, { line, rod }, me ? camera.position : stood.setFromMatrixPosition(find(rod.model)), time, dt)
    if (a.jig) a.jig.visible = false
    if (a.shade) a.shade.visible = false
    a.line.material = paint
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
  // `rods` finds the rod and the left hand of a friend by their number, and
  // `ice` is whether the lakes are frozen.
  function draw(own, others, time, light, waterAt, ice = false) {
    const dt = max(0, min(.1, time - last)), seen = new Set()
    last = time
    paint.color.copy(base).multiply(light)
    paintIce.color.copy(dark).multiply(light)
    if (own) {
      seen.add('me')
      if (!anglers.has('me')) anglers.set('me', angler())
      show(anglers.get('me'), own, true, time, dt)
    }
    for (const { slot, line, x, z, id, rod, palm } of others) {
      if (!line) continue
      seen.add(slot)
      if (!anglers.has(slot)) anglers.set(slot, angler())
      show(anglers.get(slot), { line: { stage: line, x, z, id, level: waterAt(x, z)?.level ?? 0, ice }, rod, palm }, false, time, dt)
    }
    for (const [key, a] of anglers) if (!seen.has(key)) {
      a.line.visible = a.bob.visible = false
      for (const more of [a.jig, a.shade]) if (more) more.visible = false
      for (const id in a.fish) a.fish[id].visible = false
      a.stage = 'ready'
    }
  }
  // Ready before the first cast, so that nothing has to be prepared then.
  anglers.set('me', angler())
  return { group, draw }
}
