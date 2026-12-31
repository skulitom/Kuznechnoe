import * as T from 'three'
import { binocularModel } from './carryHand.js'
import { hatModel } from './bodyShape.js'
import { isHat } from './hats.js'
import { isLooseWear } from './apparel.js'
import { apparelModel } from './apparelModel.js'
import { crumpled } from './gearModel.js'
import { plain } from './foodParts.js'
import { isPaper } from './paperPlan.js'
import { balloons, presents } from './presents.js'
import { canModel } from './sprayTin.js'
import { crackerModel } from './crackerModel.js'
import { rodId } from './fishPlan.js'
import { foodModel } from './foodModel.js'
import { food, glasses, isDevice, isFood } from './foodPlan.js'
import { berryGeometry, berrySize, blueberryGeometry, blueSize, burModel, clockModel, lingonberryGeometry, lingonSize, looseMaterial, plantainLeaf, raspberryGeometry, raspSize } from './forageModel.js'
import { fluffLeft } from './dandelion.js'
import { rocketModel } from './rocketModel.js'
import { sparklerModel } from './sparklerView.js'
import { stickModel } from './stickModel.js'
import { snowballModel } from './snowView.js'
import { driftFar, driftNear } from './snowDrifts.js'
import { isCan } from './sprayPlan.js'
import { isCracker } from './crackerPlan.js'
import { isPart } from './partPlan.js'
import { deckId, isTape } from './tapeList.js'
import { rippleTime, thick } from './toss.js'
import { along, ball, standing } from './tossPlan.js'
import { dollRound } from './toyModel.js'
import { dollAt, topAt } from './toyPlan.js'

const uprightGifts = new Set(['bear', 'truck', 'rings', 'nest', 'pail', 'block', 'box', 'book'])
const berry = { berries: [berryGeometry, berrySize], blueberries: [blueberryGeometry, blueSize], raspberries: [raspberryGeometry, raspSize], lingonberries: [lingonberryGeometry, lingonSize] }
export function model({ k, n = 1, r, t, dial }, cold) {
  if (isFood(k)) {
    const { group, show, rod, cord } = foodModel(k)
    // A sled, for instance, is drawn whole here but held by a separate cord.
    group.userData.sameGrip = !cord
    rod?.winter(cold)
    group.userData.setSlots?.(dial)
    // A bottle has its cap put back on before it is thrown.
    // Skewers keep their colour but lie flat instead of turning over the fire.
    show(r, r < food(k).portions && food(k).way !== 'drink', t, false)
    return group
  }
  if (isCan(k)) return canModel(k)
  if (isCracker(k)) return crackerModel(k)
  if (k === 'lens') return binocularModel()
  if (isHat(k)) return hatModel(k)
  if (isLooseWear(k)) return apparelModel(k, k === 'helmet' ? r : undefined, true)
  if (k === ball || isPaper(k)) return new T.Mesh(crumpled(), plain())
  if (k === 'snowball') return snowballModel()
  if (k === 'burs') return burModel(!!r)
  if (k === 'sticks') return stickModel()
  if (k === 'leaves') return new T.Mesh(plantainLeaf(), looseMaterial())
  if (k === 'clocks') {
    const clock = clockModel()
    clock.userData.show(fluffLeft(r))
    return clock
  }
  if (k === 'sparklers') {
    const { stick, update } = sparklerModel()
    stick.userData.burn = update
    // Measured cold. The sparks reach much farther than the wire.
    update(0)
    return stick
  }
  if (!berry[k]) return rocketModel()
  const [shape, size] = berry[k], bunch = new T.Group()
  for (let i = 0; i < n; i++) {
    const one = new T.Mesh(shape(), looseMaterial())
    one.scale.setScalar(size)
    const angle = 2 * Math.PI * i / n, reach = n > 1 ? .7 * size : 0
    one.position.set(reach * Math.cos(angle), 0, reach * Math.sin(angle))
    one.rotation.set((1.1 + i) * (i % 2 ? -1 : 1), i * 2.4, .7 * i)
    bunch.add(one)
  }
  return bunch
}

// The model as it lies on the ground, with its middle at the origin. Packs are
// on their backs, bottles on their sides, and glasses land on their feet.
export function thingModel(item, cold = false) {
  const body = model(item, cold), lying = new T.Group(), box = new T.Box3(), size = new T.Vector3()
  const bounds = new T.Box3()
  lying.add(body)
  const measure = () => {
    lying.updateMatrixWorld(true)
    box.makeEmpty()
    // Hidden parts, such as the caps of opened bottles, do not count.
    const walk = o => {
      if (!o.visible) return
      if (o.isMesh && !o.isInstancedMesh) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
        box.union(bounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
      }
      o.children.forEach(walk)
    }
    walk(lying)
    box.getSize(size)
  }
  measure()
  if (item.k === 'pistolet') {
    lying.rotation.z = Math.PI / 2
    measure()
  } else if (!glasses.has(item.k) && !standing[item.k] && !uprightGifts.has(presents[item.k]?.kind) &&
    size.y > Math.min(size.x, size.z) * 1.12) {
    lying.rotation.x = -Math.PI / 2
    measure()
  }
  box.getCenter(lying.position).negate()
  const whole = new T.Group()
  whole.add(lying)
  const sameGrip = body.userData.sameGrip || ['lens', 'snowball', 'clocks', 'rockets', 'sparklers'].includes(item.k)
  whole.userData = { loose: true, sameGrip, half: size.y / 2, long: size.z / 2, aside: size.x / 2, cold, burn: item.k === 'sparklers' ? body.userData.burn : null }
  return whole
}

// One depth-tested point per drop, sharing a single draw even if a whole
// pack has been emptied into the grass. The lake switches off the light
// uniform while drawing its reflection, so the glints stay on shore.
function dropGlints(flashlight) {
  const geometry = new T.BufferGeometry()
  // walkParty holds at most 400 confirmed drops.
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 400), 3).setUsage(T.DynamicDrawUsage))
  const glints = new T.Points(geometry, new T.ShaderMaterial({
    uniforms: { flashlight }, transparent: true, depthWrite: false,
    vertexShader: `uniform vec4 flashlight;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        gl_Position = flashlight.w >= 3. ? projectionMatrix * p : vec4(2.,2.,2.,1.);
        gl_PointSize = clamp(.2 / (flashlight.z * max(1., -p.z)), 16., 36.);
      }`,
    fragmentShader: `void main() {
        float r = 2. * length(gl_PointCoord - .5);
        float ring = 1. - smoothstep(.045, .16, abs(r - .5));
        float centre = 1. - smoothstep(.05, .23, r);
        float shade = .6 * (1. - smoothstep(.5, .92, r));
        vec3 tint = mix(vec3(.008,.07,.06), vec3(.32,1.,.79), ring);
        gl_FragColor = vec4(mix(tint, vec3(1.,.84,.37), centre), max(shade, max(ring, centre)));
        #include <colorspace_fragment>
      }`,
  }))
  glints.name = 'dropGlints'
  glints.userData.loose = true
  glints.frustumCulled = false
  return glints
}

// Everything lying about or in the air. Rockets put down for a friend stand
// on their sticks, as they always have.
export function thingView(scene, reduced, snowDepth, flashlight) {
  const objects = new Map(), spare = new Map(), at = { x: 0, y: 0, z: 0, rest: 0 }, ahead = {}, nose = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ')
  const lie = new T.Quaternion(), tumble = new T.Quaternion(), axis = new T.Vector3(), up = new T.Vector3(0, 1, 0), side = new T.Vector3(1, 0, 0), front = new T.Vector3(0, 0, 1)
  // Models are kept for the next one of the same kind.
  const kind = ({ k, n, r, t, dial }, cold) => k === 'sparklers' ? k : [k, n, r, t, dial, k === rodId && cold ? 'winter' : ''].join()
  const marks = []
  let glints
  function ripple() {
    const ring = new T.Mesh(marks[0]?.geometry ?? new T.RingGeometry(.977, 1, 64),
      new T.MeshBasicMaterial({ color: 0xc1f9ec, transparent: true, side: T.DoubleSide, depthWrite: false, forceSinglePass: true }))
    ring.userData.loose = true
    scene.add(ring)
    return ring
  }
  // Snapshot the last visible pose before the mesh goes back on the pile.
  // The inner group puts the held model on its side and centres it. A loose
  // handful or a separate handle only has the centre of the drop to aim for.
  function pickupOrigin(item) {
    const mesh = objects.get(item)
    if (!mesh?.visible) return
    const grip = item.k && mesh.userData.sameGrip ? mesh.children[0] : mesh
    const { x, y, z } = grip.getWorldPosition(new T.Vector3())
    if (item.k && !mesh.userData.sameGrip) return { x, y, z }
    const q = grip.getWorldQuaternion(new T.Quaternion())
    return { x, y, z, rotation: { x: q.x, y: q.y, z: q.z, w: q.w } }
  }
  // The local snow sheet sinks back into the ground at its rim. A shelf
  // or raised paving can already be higher than the drift.
  function aboveSnow({ x, z }, y, eye) {
    const d = Math.hypot(x - eye.x, z - eye.z)
    if (d >= driftFar) return y
    const edge = T.MathUtils.smoothstep(d, driftNear, driftFar)
    return Math.max(y, T.MathUtils.lerp(snowDepth.surface(x, z), y - .04, edge))
  }
  function draw(items, eye, time, cold = false) {
    for (const mark of marks) mark.visible = false
    if (glints) glints.visible = false
    let used = 0, found = 0
    const searching = eye && flashlight?.value.w === 3
    function glint(id, item, position, half) {
      if (id <= 0 || item.g || item.b !== undefined || position.distanceToSquared(eye) > 64) return
      // An unlabelled rocket was put down by hand. Fallen twigs have no
      // thrower. Story devices, parts and cassettes keep their own clues.
      const k = item.k
      if (k && (item.by === undefined || isDevice(k) || isPart(k) || k === deckId || isTape(k))) return
      if (!glints) scene.add(glints = dropGlints(flashlight))
      glints.geometry.attributes.position.setXYZ(found++, position.x, position.y + half + .17, position.z)
    }
    const here = new Set(items?.values())
    for (const [item, mesh] of objects) {
      // A rod is a short one in winter, wherever it lies.
      const other = item.k === rodId && mesh.userData.cold !== cold
      if (here.has(item) && !other) continue
      scene.remove(mesh)
      objects.delete(item)
      // A rod picked up before the freeze goes back with the long rods.
      const key = kind(item, mesh.userData.cold)
      const pile = spare.get(key) ?? []
      spare.set(key, pile)
      pile.push(mesh)
    }
    if (!items?.size) return
    for (const [id, item] of items) {
      let mesh = objects.get(item)
      if (!mesh) {
        mesh = spare.get(kind(item, cold))?.pop()
        if (mesh) mesh.rotation.set(0, 0, 0)
        else if (item.k) mesh = thingModel(item, cold)
        else {
          mesh = rocketModel()
          mesh.userData.loose = true
        }
        objects.set(item, mesh)
        scene.add(mesh)
      }
      const { x, y, z } = item, age = item.age ?? 0
      if (item.ripple && age >= item.ripple.at && age < item.ripple.at + rippleTime) {
        const p = item.ripple, f = (age - p.at) / rippleTime
        const mark = marks[used++] ??= ripple()
        mark.visible = true
        mark.position.set(p.x, p.y, p.z)
        mark.rotation.y = Math.atan2(p.nx, p.nz)
        mark.material.opacity = .66 * (1 - f) ** 2
        mark.scale.setScalar(reduced ? .4 : .12 + .94 * Math.sqrt(f))
      }
      // Not on its way into this player's hands, nor lying far off. From a high roof it may fly there.
      mesh.visible = !item.held && !(age - item.asked < .7) && !(item.g && age >= item.crash) && (!eye || age < item.touch || Math.hypot(x - eye.x, z - eye.z) < 120)
      if (!mesh.visible) continue
      const snow = cold && eye && snowDepth && !item.w && item.b === undefined
      if (!item.k) {
        mesh.position.set(x, (snow ? aboveSnow(item, y, eye) : y) + .185, z)
        mesh.rotation.z = .12 * Math.sin(id * 3.7)
        if (searching) glint(id, item, mesh.position, .185)
        continue
      }
      const { half: flat, long, aside, burn } = mesh.userData, { legs = [], touch } = item
      // In a bin a bottle stands almost upright among the rest, and something wide lies nearer the middle.
      const sunk = item.b === undefined ? 0 : T.MathUtils.smoothstep(age, item.time - .14, item.time)
      const end = Math.max(long, aside), across = aside > Math.max(.12, long)
      const inward = sunk * Math.max(0, Math.min(.07, (across ? long : aside) + flat - .06))
      // A balloon lies on its side on the ground. Stand it on its knot
      // inside the bin so its long axis cannot poke through the wall.
      const tilt = sunk * (balloons[item.k] ? Math.PI / 2 :
        end > 1.5 * flat ? Math.acos(Math.min(.8, .045 / end)) : .3 * Math.sin(item.s))
      const half = flat * Math.cos(tilt) + end * Math.abs(Math.sin(tilt))
      along(item, age, at)
      // In the air the middle is where the path runs. From the ground up it is half
      // the height of the thing itself.
      const down = T.MathUtils.smoothstep(age, touch - .16, touch), lift = item.w ? 0 : (item.lift ?? 0) * T.MathUtils.smoothstep(age, touch - .12, touch)
      const base = snow ? aboveSnow(at, at.y + lift, eye) : at.y + lift
      mesh.position.set(at.x, base + thick + (item.w ? .65 * half - thick : half - thick) * down, at.z)
      if (inward) {
        mesh.position.x += inward * Math.cos(item.a)
        mesh.position.z -= inward * Math.sin(item.a)
      }
      lie.setFromAxisAngle(up, item.a)
      if (tilt) lie.multiply(tumble.setFromAxisAngle(across ? front : side, tilt))
      if (item.k === 'myach') {
        // A ball rolls the way it goes, and stops where it was left.
        for (let i = legs.length - 1, a = 0, b = 0; i >= at.leg && !reduced; i--) {
          const [c, , d] = i > at.leg ? legs[i] : [at.x - x, 0, at.z - z], far = Math.hypot(a - c, b - d)
          if (far > 1e-6) lie.premultiply(tumble.setFromAxisAngle(axis.set((b - d) / far, 0, (c - a) / far), -far / half))
          a = c
          b = d
        }
      } else if (balloons[item.k]) {
        // The heavier knot hangs below the skin. Ease onto one side as
        // it settles, with a small sway shared by both ends of a pass.
        if (!reduced && at.rest > 0) {
          const high = (1 - sunk) * Math.min(1, 3 * at.rest)
          const dip = high * (1.19 + .22 * Math.sin(3.1 * age + item.s))
          lie.multiply(tumble.setFromAxisAngle(side, dip))
          lie.multiply(tumble.setFromAxisAngle(front, high * .23 * Math.cos(age * 4.5 + item.s)))
        }
      } else if (legs[0]?.length === 10 && age < legs[0][6]) {
        const flown = legs[0][6], settle = T.MathUtils.smoothstep(age, flown - .16, flown)
        if (item.k === 'tarelka') lie.premultiply(tumble.setFromAxisAngle(up, reduced ? 0 : -13 * (flown - age)))
        else {
          // Nose first, rocking a little on the air.
          along(item, age + .03, ahead)
          const dx = ahead.x - at.x, dz = ahead.z - at.z, calm = reduced ? 0 : 1
          euler.set(Math.atan2(ahead.y - at.y, Math.hypot(dx, dz)) * .85 + calm * .09 * Math.sin(4.1 * age + item.s), Math.atan2(-dx, -dz), calm * .2 * Math.sin(2.9 * age + item.s % 6))
          lie.slerp(nose.setFromEuler(euler), 1 - settle)
        }
      } else if (standing[item.k] && !item.w) {
        // Head over heels in the air, and up on its own the moment it lands.
        const since = age - touch
        if (touch && since < 0) {
          if (!reduced) lie.premultiply(tumble.setFromAxisAngle(axis.set(Math.cos(item.s), 0, Math.sin(item.s)), 7 * since))
        } else {
          const { lean, way, turn } = (item.k === 'yula' ? topAt : dollAt)(legs.length && !reduced ? since : 60, item.s), a = Math.cos(way), b = Math.sin(way)
          lie.multiply(tumble.setFromAxisAngle(up, turn)).premultiply(tumble.setFromAxisAngle(axis.set(b, 0, -a), lean))
          // The doll rolls on its round base, and the top leans over its point.
          const foot = item.k === 'yula' ? 0 : dollRound, aside = foot * lean + (half - foot) * Math.sin(lean)
          mesh.position.x += a * aside
          mesh.position.z += b * aside
          mesh.position.y += (half - foot) * (Math.cos(lean) - 1)
        }
      } else if (at.rest > 0 && !reduced) {
        const turn = item.s % 628 / 100, spin = 5 + item.s % 5
        axis.set(Math.cos(turn), .35, Math.sin(turn)).normalize()
        lie.premultiply(tumble.setFromAxisAngle(axis, spin * at.rest))
      }
      if (item.w && at.leg === Infinity && !reduced) {
        mesh.position.y += .012 * Math.sin(1.7 * time + item.s)
        lie.premultiply(tumble.setFromAxisAngle(axis.set(1, 0, .6).normalize(), .07 * Math.sin(1.3 * time + item.s)))
      }
      mesh.quaternion.copy(lie)
      burn?.(Math.max(0, item.r - age), reduced)
      if (searching && at.leg === Infinity) glint(id, item, mesh.position, half)
    }
    if (found) {
      glints.geometry.setDrawRange(0, found)
      glints.geometry.attributes.position.needsUpdate = true
      glints.visible = true
    }
  }
  return Object.assign(draw, { pickupOrigin })
}
