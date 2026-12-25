import * as T from 'three'
import { hanging } from './discModel.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { around, feel } from './gripFit.js'
import { rocketModel } from './rocketModel.js'
import { bundleModel } from './stickModel.js'
import { embers, sparklerModel } from './sparklerView.js'
import { canModel, nozzle } from './sprayTin.js'
import { jacketColor } from './partyPlayers.js'
import { cans, rattleBeat } from './sprayPlan.js'
import { crackerIds, crackerKinds, strikeTime, throwTime } from './crackerPlan.js'
import { findOrder } from './foragePlan.js'
import { crackerModel, prop } from './crackerModel.js'
import { popperString } from './popperModel.js'
import { berryGeometry, berrySize, blueberryGeometry, blueSize, burModel, clockModel, lingonberryGeometry, lingonSize, looseMaterial, plantainLeaf, raspberryGeometry, raspSize } from './forageModel.js'
import { layTime, letGo, pressAt } from './remedy.js'
import { strewAt, strewTime } from './feedPlan.js'
import { eatTime, throwTime as tossTime } from './forage.js'
import { flingTime } from './tossPlan.js'
import { blowTime, breathAt, breathFor, fluffLeft } from './dandelion.js'
import { foodModel } from './foodModel.js'
import { food, mealPose, mealTime, plated, remainder, remains } from './foodPlan.js'
import { lasts, lineOut, rodPose } from './fishPlan.js'
import { iceRodPose, nodOf } from './icePlan.js'
import { deckId } from './tapeList.js'
import { tapeHands } from './tapeHands.js'
import { barAt } from './tapeModel.js'

export const wool = new T.MeshLambertMaterial({ userData: { held: true }, color: 0x334b64 })
const trim = new T.MeshLambertMaterial({ userData: { held: true }, color: 0xffbf54 })
const grips = {}

// Local -Z points away from the walker. Shape the glove around the actual
// stick, can or ball, then use the same mesh at the camera and on other walkers.
// `touch` knows the outline of what the fingers close on.
function glove(shape, touch) {
  const parts = [], fingers = []
  let palm
  function oval(x, y, z, w, h, d) {
    parts.push(new T.SphereGeometry(1, 16, 10).scale(w, h, d).translate(x, y, z))
  }
  function finger(radius, ...points) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    fingers.push({ radius, curve })
    parts.push(new T.TubeGeometry(curve, 14, radius, 10))
    oval(...points.at(-1), radius, radius, radius)
  }
  // A finger with nothing beside it curls up under the ones that hold.
  const curled = (x, y, r) => finger(r, [x, y, -.004], [x - .014, y - .001, -.024], [x - .034, y - .002, -.021], [x - .036, y - .003, -.002], [x - .022, y - .003, .006])
  if (shape === 'wrap' || shape === 'handle') {
    // Round a bottle, an apple or a carton, along its outline at each finger.
    const handle = shape === 'handle', top = handle ? .02 : .024, step = handle ? .0245 : .0238
    const wide = palm = Math.max(.008, touch.reach(top - 3 * step, top, .045))
    if (handle) {
      oval(wide + .021, top - .036, .002, .025, .053, .041)
      oval(wide + .02, top - .046, .034, .032, .043, .038)
    } else {
      oval(wide + .017, -.012, .012, .026, .058, .045)
      oval(wide + .0115, -.03, .034, .028, .046, .034)
    }
    // From the palm to where the outline begins.
    const round = (r, y, length, near, closes) => {
      const points = touch.band(y, r).flat()
      if (!points.length) return
      const line = around(points, r - .001, length, near, closes).map(([x, z]) => [x, y, z]), gap = wide + r - line[0][0]
      return gap > .012 ? [[wide + .6 * r, y, line[0][2] * .5], ...line] : line
    }
    for (let i = 0; i < 4; i++) {
      const r = .0132 - .0007 * (i === 3), y = top - step * i, line = round(r, y, .148 - .008 * Math.abs(i - 1), false, .7)
      if (line) finger(r, ...line)
      else curled(wide + .008, y, r)
    }
    const thumb = [top - .018, top - .03, top - .008].map(y => round(.0165, y, .086, true, .36)).find(Boolean)
    if (thumb) finger(.0165, [wide + .016, thumb[0][1] - .014, .022], ...thumb.slice(3))
  } else if (shape === 'edge') {
    // By the edge: the fingers lie flat behind it and the thumb in front.
    const spread = .0225, near = touch.side(-.012, .0155, -.016, .034, 1) ?? touch.side(-.002, .0155, -.016, .034, 1) ?? touch.side(-.028, .0155, -.016, .034, 1)
    // On a slope, such as the side of a bowl, it takes more room.
    const slope = (f, x) => Math.min(1.8, Math.hypot(1, (f(x + .003) - f(x - .003)) / .006))
    const front = x => near ? near(x) + .0157 * slope(near, x) : .014, far = []
    let last
    for (let i = 0; i < 4; i++) {
      const y = .014 - spread * i, reach = [.026, .034, .029, .014][i], found = touch.side(y, .0125, -reach, .034, -1)
      // At the end of something round it lies beside its neighbour.
      const behind = found?.right < .012 ? last : found
      last = found && behind
      if (!behind) {
        curled(.044, y, .0125)
        continue
      }
      // It ends just past the far edge of something narrow.
      const back = x => behind(x) - .0127 * slope(behind, x), end = Math.max(-reach, behind.left - .002), at = f => .03 + (end - .03) * f
      far.push(back(.03))
      finger(.0125, [.052, y, back(.034) * .45], [.045, y, back(.034) * .9], ...[.15, .45, .75, 1].map(f => [at(f), y + .001, back(at(f))]))
    }
    const behind = far.length ? Math.min(...far) : -.014, ahead = front(.03)
    oval(.05, -.034, (behind + ahead) / 2 + .004, .021, .046, Math.max(.034, (ahead - behind) / 2))
    oval(.053, -.004, behind * .5, .015, .026, Math.max(.018, -behind * .6))
    const tip = near ? Math.max(-.014, near.left) : 0, at = f => .028 + (tip - .028) * f
    finger(.0155, [.05, -.05, ahead * .55], [.044, -.034, ahead * .94], [at(0), -.021, front(at(0))], [at(.5), -.013, front(at(.5))], [at(1), -.007, front(at(1))])
  } else if (shape === 'can') {
    // Three fingers and the thumb close around the tin. The index finger
    // rests on the nozzle.
    const wrap = (degrees, y, r = .046) => {
      const a = degrees * Math.PI / 180
      return [r * Math.cos(a), y, -r * Math.sin(a)]
    }
    oval(.056, -.012, .012, .027, .058, .045)
    oval(.05, -.03, .034, .03, .046, .034)
    for (let i = 0; i < 3; i++) {
      const y = .004 - .027 * i
      finger(.0135, wrap(-12, y, .056), wrap(35, y, .049), wrap(85, y - .001), wrap(135, y - .003), wrap(182 - 6 * i, y - .005))
    }
    finger(.0165, wrap(-34, .0, .06), wrap(-68, .008, .053), wrap(-104, .01, .05), wrap(-138, .008, .049))
    finger(.0128, [.058, .026, .004], [.05, .068, -.006], [.03, .1, -.004], [.006, .108, .001])
  } else if (shape === 'pinch') {
    // Finger and thumb hold something no thicker than a pencil.
    oval(.056, -.055, .006, .026, .046, .034)
    finger(.0125, [.054, -.024, -.012], [.037, .008, -.028], [.013, .005, -.023], [.001, -.012, -.0165])
    finger(.0145, [.047, -.052, .03], [.031, -.03, .037], [.013, -.017, .027], [.001, -.014, .0175])
    for (let i = 0; i < 3; i++) {
      const y = -.042 - .021 * i, x = .004 * i
      finger(.0132 - .0008 * i, [.058, y, -.01], [.038 + x, y + .003, -.03 + .004 * i], [.016 + x, y - .002, -.021 + .003 * i], [.021 + x, y - .005, 0])
    }
  } else if (shape === 'box') {
    // Four fingers behind a pocket box, the thumb across its lower corner.
    oval(.048, -.032, -.002, .021, .046, .034)
    for (let i = 0; i < 4; i++) {
      const y = .014 - .0225 * i
      finger(.0125, [.05, y, -.008], [.036, y, -.033], [.004, y + .001, -.0345], [-.022 - .003 * (i % 2), y, -.033])
    }
    finger(.0155, [.046, -.05, .022], [.04, -.03, .036], [.024, -.016, .038], [.008, -.008, .0365])
  } else if (shape === true) {
    oval(.035, 0, 0, .028, .055, .049)
    oval(.034, -.01, .035, .034, .043, .042)
    for (let i = 0; i < 4; i++) {
      const y = .039 - .026 * i
      const x = i === 3 ? -.021 : -.024
      finger(i === 3 ? .012 : .0135, [.036, y, -.008], [.012, y, -.025],
        [x, y, -.018], [x, y - .002, .012], [-.005, y - .003, .022])
    }
    // Thumb crosses the curled index and middle fingers on the near side.
    finger(.017, [.044, .003, .032], [.024, .029, .043], [-.005, .024, .044], [-.026, .01, .032])
  } else if (shape === 'barrel') {
    // Round the outside of a barrel along Z: the palm beside it, the fingers
    // over the top with the index finger nearest the eye, the thumb below.
    const round = (degrees, z, r = barrelRadius + .0125) => {
      const a = degrees * Math.PI / 180
      return [r * Math.cos(a), r * Math.sin(a), z]
    }
    oval(.066, -.026, -.006, .02, .046, .047)
    oval(.056, -.056, .008, .024, .034, .04)
    oval(.064, -.078, .004, .03, .03, .034)
    for (let i = 0; i < 4; i++) {
      const z = .027 - .0245 * i, long = [118, 124, 116, 98][i]
      finger([.0135, .0137, .013, .0118][i], round(-8, z, barrelRadius + .021), round(32, z, barrelRadius + .0165), round(.62 * long, z), round(long, z))
    }
    finger(.0158, [.062, -.06, .026], round(-52, .038, barrelRadius + .018), round(-74, .043, barrelRadius + .016), round(-98, .04, barrelRadius + .0145))
  } else if (shape === 'ball') {
    // The same open hand wrapped round something the size of a snowball.
    const under = (x, degrees, r = .092) => {
      const a = degrees * Math.PI / 180, rho = Math.sqrt(r * r - x * x)
      return [x, -rho * Math.cos(a), -rho * Math.sin(a)]
    }
    oval(...under(0, -14, .095), .05, .021, .05)
    oval(...under(.03, -30, .097), .026, .024, .036)
    oval(...under(-.028, -32, .096), .024, .022, .036)
    oval(0, -.078, .074, .036, .029, .032)
    for (let i = 0; i < 4; i++) {
      const x = .037 - .0247 * i, long = [88, 97, 90, 72][i]
      oval(...under(x, 2, .094), .0145, .015, .024)
      finger([.0137, .0137, .013, .0118][i], under(x, 8), under(x, .4 * long), under(x, .72 * long), under(x * .9, long))
    }
    finger(.0165, [.034, -.08, .046], [.064, -.064, .032], [.084, -.036, .012], [.09, -.008, -.004])
  } else {
    // An open right hand, palm up: fingers ahead, thumb on the outside.
    oval(0, -.079, .028, .05, .02, .05)
    oval(.031, -.07, .044, .025, .023, .037)
    oval(-.031, -.072, .042, .022, .021, .038)
    oval(0, -.073, .072, .036, .027, .03)
    for (let i = 0; i < 4; i++) {
      const x = .0375 - .025 * i, long = [.94, 1.04, .96, .76][i], z = -.004 + (i === 3 ? .008 : 0)
      oval(x * .97, -.077, z + .012, .0145, .015, .024)
      finger([.0137, .0137, .013, .0118][i], [x, -.074, z], [x * 1.05, -.072, z - .032 * long], [x * 1.02, -.056, z - .062 * long], [x * .93, -.031, z - .081 * long])
    }
    finger(.0162, [.036, -.069, .052], [.06, -.061, .032], [.071, -.045, .008], [.068, -.027, -.014])
  }
  const whole = mergeGeometries(parts)
  // The last one is the thumb. `test_hold.mjs` checks that they touch what they hold.
  // `palm` is how far to the right the side of the thing is.
  Object.assign(whole.userData, { fingers, palm })
  return whole
}

// Where the forearm meets the hands that a whole arm has to reach with.
const barrelRadius = .0445
const wrists = { cup: new T.Vector3(0, -.072, .09), ball: new T.Vector3(0, -.077, .092), barrel: new T.Vector3(.064, -.094, .004) }

// These close on the thing itself, so each kind of thing has its own glove.
const fitted = new Set(['wrap', 'edge', 'handle'])
// A hand holds a rocket or a stick (true), a can, or cups something. `key` is
// the name of a glove that fits one thing, and `turned` is how it sits about it.
export function carryHand(shape, item, key = shape, turned) {
  const hand = new T.Group(), fits = fitted.has(shape), mitten = new T.Mesh(undefined, wool)
  if (turned) {
    mitten.rotation.set(...turned)
    mitten.updateMatrix()
  }
  mitten.geometry = grips[key] ??= glove(shape, fits && feel(item, mitten.matrix))
  hand.add(mitten, item ??= rocketModel())
  hand.userData.item = item
  if (wrists[shape]) hand.userData.wrist = wrists[shape]
  return hand
}
const canGrip = -.098
export function sprayHand(id) {
  // Turn the label towards the eye. The nozzle still points ahead.
  const can = canModel(id, false, .42)
  can.position.y = canGrip
  return carryHand('can', can)
}

// The little ones are pinched like a match, the big one fills the fist.
const crackerGrip = { petards: .004, owls: .047 }
export function crackerHand(kind) {
  const model = crackerModel(kind), sparks = embers()
  model.position.y = crackerGrip[kind]
  if (kind === 'petards') model.scale.setScalar(1.22)
  sparks.group.scale.setScalar(kind === 'owls' ? .5 : .42)
  model.add(sparks.group)
  const hand = kind === 'owls' ? carryHand('handle', model, 'of owls') : carryHand('pinch', model)
  // `left` is the time to the bang in seconds, or 0 before it is lit.
  hand.userData.show = (left, reduced, there = true) => {
    const { fuse } = crackerKinds[kind]
    model.visible = there
    sparks.group.visible = there && left > 0
    sparks.group.position.copy(model.userData.burn(left > 0 ? 1 - left / fuse : 0))
    if (left > 0) sparks.update(fuse - left, reduced)
  }
  return hand
}

function flame() {
  const c = document.createElement('canvas')
  c.width = 32
  c.height = 64
  const g = c.getContext('2d')
  for (const [r, colour] of [[14, '#ff7a1a55'], [10, '#ffb52eaa'], [6, '#fff3c4']]) {
    g.fillStyle = colour
    g.beginPath()
    g.moveTo(16, 60 - 4 * r)
    g.quadraticCurveTo(16 + r * 1.3, 50, 16, 60)
    g.quadraticCurveTo(16 - r * 1.3, 50, 16, 60 - 4 * r)
    g.fill()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, blending: T.AdditiveBlending }))
  sprite.scale.set(.022, .044, 1)
  sprite.position.y = .077
  return sprite
}

// Bake both barrels, the hinge and the ribbed focusing wheel into a single
// mesh shared by all walkers. The origin is on the hinge, between the eyes.
let optics
const lensSize = .64, betweenBarrels = .157 * lensSize
export function binocularModel() {
  if (!optics) {
    const parts = []
    const rubber = 0x202835, body = 0x455d59, steel = 0x93a9a7, brass = 0xd4a250
    function part(geo, color, x, y, z) {
      geo.translate(x, y, z)
      const colors = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
      const c = new T.Color(color)
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b)
      parts.push(geo.setAttribute('color', colors))
    }
    function barrel(x, z, length, r, color, end = r) {
      part(new T.CylinderGeometry(end, r, length, 32).rotateX(Math.PI / 2), color, x, 0, z)
    }
    for (const x of [0, -.157]) {
      const eye = x === 0 ? -.025 : x + .025
      barrel(x, -.083, .074, .071, body, .058)
      barrel(x, -.114, .022, .074, rubber)
      barrel(x, -.126, .003, .06, 0x226077)
      barrel(x, -.095, .004, .068, brass)
      barrel(x, -.035, .027, .058, rubber, .064)
      barrel(x, .01, .068, .067, body, .062)
      barrel(x, .042, .016, .065, rubber)
      barrel(x, .052, .01, .061, body, .055)
      barrel(eye, .069, .03, .036, rubber)
      barrel(eye, .075, .005, .037, brass)
      barrel(eye, .088, .017, .04, rubber)
      barrel(eye, .097, .003, .032, steel)
      barrel(eye, .099, .003, .029, 0x101a27)
      barrel(eye, .101, .002, .024, 0x27678b)
      barrel(eye, .103, .003, .020, 0x123256)
      part(new T.SphereGeometry(1, 12, 6).scale(.009, .004, .002).rotateZ(.55),
        0x9de0ee, eye - .009, .012, .105)
    }
    part(new T.BoxGeometry(.14, .027, .096), body, -.0785, 0, -.021)
    barrel(-.0785, -.008, .135, .019, rubber)
    barrel(-.0785, .032, .046, .031, 0x131e28)
    barrel(-.0785, .061, .006, .015, steel)
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12
      part(new T.BoxGeometry(.004, .004, .04).rotateZ(angle), 0x44515a,
        -.0785 + .031 * Math.cos(angle), .031 * Math.sin(angle), .032)
    }
    optics = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ userData: { held: true }, vertexColors: true }))
  }
  const glass = optics.clone()
  glass.scale.setScalar(lensSize)
  glass.position.x = betweenBarrels / 2
  return glass
}
export function binocularHands(both = true) {
  const rig = new T.Group(), glass = binocularModel()
  grips.barrel ??= glove('barrel')
  rig.add(glass)
  rig.userData.wrists = (both ? [1, -1] : [1]).map(side => {
    const hand = new T.Mesh(grips.barrel, wool)
    hand.position.x = side * betweenBarrels / 2
    hand.scale.x = side
    rig.add(hand)
    return wrists.barrel.clone().setX(side * (betweenBarrels / 2 + wrists.barrel.x))
  })
  rig.userData.wrist = rig.userData.wrists[0]
  rig.userData.item = glass
  return rig
}

// Berries or burs lying in the palm. A full hand shows a small heap.
const heap = {
  blueberries: [[0, -.039, .002], [.026, -.038, -.005], [-.024, -.038, .007], [.012, -.038, .026], [-.015, -.037, -.021], [.013, -.037, -.027], [-.012, -.038, .03],
    [.005, -.019, .005], [.026, -.018, .013], [-.017, -.019, .018], [-.015, -.018, -.009], [.017, -.019, -.013], [.005, -.001, .006]],
  raspberries: [[0, -.034, .012], [.032, -.034, -.012], [-.03, -.034, -.01], [.004, -.035, -.032], [.03, -.032, .026], [-.026, -.033, .03],
    [.014, -.009, -.008], [-.015, -.01, .01], [.016, -.009, .021]],
  berries: [[0, -.034, .012], [.03, -.035, -.012], [-.028, -.035, -.008], [.006, -.036, -.038], [.03, -.033, .03], [-.022, -.034, .036],
    [.012, -.01, -.008], [-.014, -.011, .016], [.02, -.01, .018]],
  burs: [[.018, -.026, .016], [-.026, -.026, .012], [.002, -.026, -.03], [-.002, .012, .002], [.042, -.012, -.022]],
}
export function findsHand(kind) {
  if (kind === 'sticks') {
    // The fist opens as the armful grows. Twigs give way.
    const bundle = bundleModel(), hand = carryHand(true, bundle), [mitten] = hand.children
    hand.userData.show = count => {
      const size = count < 2 ? 1 : count < 6 ? 5 : 9, key = size + ' sticks'
      mitten.geometry = grips[key] ??= glove('handle', feel(bundle.userData.bare(size)))
      bundle.userData.show(count)
    }
    return hand
  }
  if (kind === 'clocks') {
    const clock = clockModel(), hand = carryHand('pinch', clock)
    hand.userData.show = clock.userData.show
    return hand
  }
  if (kind === 'leaves') {
    // By the stalks, so that the ribbed blades stand up out of the fingers.
    const posy = new T.Group(), blades = [[0, 0, 0], [.012, -.3, -.003], [-.012, .34, -.006]].map(([x, lean, z], i) => {
      const blade = new T.Mesh(plantainLeaf(), looseMaterial())
      blade.position.set(x * .2, -.024, z - .0008)
      blade.rotation.set(0, .3 * i, lean)
      blade.scale.setScalar(1 - .07 * i)
      posy.add(blade)
      return blade
    })
    const hand = carryHand('pinch', posy)
    hand.userData.show = count => blades.forEach((blade, i) => { blade.visible = i < count })
    return hand
  }
  const pile = new T.Group()
  const models = (heap[kind] ?? heap.blueberries).map(([x, y, z], i) => {
    const [shape, size] = { berries: [berryGeometry, berrySize], blueberries: [blueberryGeometry, blueSize], raspberries: [raspberryGeometry, raspSize], lingonberries: [lingonberryGeometry, lingonSize] }[kind] ?? []
    const model = shape ? new T.Mesh(shape(), looseMaterial()) : burModel(false)
    if (shape) model.scale.setScalar(size)
    model.position.set(x, y, z)
    model.rotation.set(1.1 + i * 1.7, i * 2.4, .7 * i)
    pile.add(model)
    return model
  })
  const dried = burModel(true).geometry, fresh = models[0].geometry
  const hand = carryHand('cup', pile)
  hand.userData.show = (count, dry) => models.forEach((model, i) => {
    model.visible = i < count
    if (kind === 'burs') model.geometry = dry ? dried : fresh
  })
  return hand
}

// Food in the hand that suits its shape. `userData.lips` is what goes to the
// mouth, and `userData.show` opens the pack and takes the bites.
let ready
export function foodHand(id) {
  const { group: model, hold: [kind, deep, along], lips, show, piece, crumb, rod, cord } = foodModel(id), { way, portions } = food(id)
  const plate = kind === 'plate', about = { id, kind: kind === 'pinch' ? 'grip' : kind, lips, way, piece, crumb, portions, item: model, rod, show }
  // The fingers close on the full pack.
  show(portions, false)
  let hand
  if (['cord', 'handle', 'coil', 'bar'].includes(kind)) {
    // The end of a rope, with whatever it pulls left behind, a handle, or a whole rope coiled up.
    hand = carryHand(true, about.item = cord())
    about.wrist = new T.Vector3(.039, -.023, .05)
  } else if (kind === 'ball' || kind === 'skewer' || kind === 'rod') {
    // A ball on the hand, or a stick in the fist with something at its end.
    hand = carryHand(kind === 'ball' ? kind : true, model)
    about.wrist = hand.userData.wrist ?? new T.Vector3(.039, -.023, .05)
  } else if (kind === 'pinch') {
    // The keel of a paper plane, between finger and thumb.
    hand = carryHand('pinch', model, 'keel', [0, -Math.PI / 2, 0])
    hand.children[0].position.set(0, deep, along)
    about.wrist = new T.Vector3(-.026, deep - .088, along + .072)
  } else if (kind === 'grip') {
    hand = carryHand('handle', model, 'of ' + id)
    about.wrist = new T.Vector3(.039, -.04, .055)
  } else if (kind === 'wrap' || kind === 'fish') {
    // Round the thickest part. A fish lies with its belly in the palm.
    hand = carryHand('wrap', model, 'of ' + id)
    about.wrist = new T.Vector3(hand.children[0].geometry.userData.palm + .028, -.052, deep + .02)
  } else {
    hand = carryHand('edge', model, 'of ' + id, plate && [-Math.PI / 2, 0, 0])
    about.level = plate && plated(id)
    about.wrist = plate ? new T.Vector3(.06, .028, .075) : new T.Vector3(.06, -.075, .024)
  }
  if (!['skewer', 'grip', 'pinch', 'rod', 'fish', 'cord', 'handle', 'coil', 'bar'].includes(kind)) about.show = (left = portions, eating = false) => {
    show(left, eating || left < portions)
    model.visible = left > 0 || way !== 'bite'
  }
  hand.userData = about
  return hand
}

// The strip that comes off a wrapper or a packet. Tins, bottles and jars have none.
export const tears = id => ['wrapper', 'pack'].includes(food(remainder(id))?.kind)
let strip, foil
function tornStrip() {
  if (!strip) {
    strip = new T.PlaneGeometry(.052, .017, 8, 2)
    const { position: p } = strip.attributes
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + .02, p.getY(i) - .014 + 6 * p.getX(i) ** 2, .009 * Math.sin(p.getX(i) * 90))
    strip.computeVertexNormals()
    foil = new T.MeshLambertMaterial({ userData: { held: true }, color: 0xdfe2e4, side: T.DoubleSide })
  }
  return new T.Mesh(strip, foil)
}
// The left hand, for small things: the finger and thumb meet at the origin. With
// side 1 it is the right one, for things that take two hands.
export function leftPinch(side = -1) {
  const whole = new T.Group(), hand = carryHand('pinch', new T.Group()), torn = tornStrip()
  hand.scale.x = side
  torn.visible = false
  whole.add(hand, torn)
  whole.userData = { torn, joint: new T.Vector3(side * .072, -.088, .026) }
  return whole
}

// The right hand round the side of a box that is held up in front.
function sideGrip(item, x, y, key) {
  const whole = new T.Group(), mitten = new T.Mesh(undefined, wool)
  mitten.position.set(x, y, 0)
  mitten.updateMatrix()
  mitten.geometry = grips[key] ??= glove('edge', feel(item, mitten.matrix))
  whole.add(mitten)
  return { whole, wrist: new T.Vector3(x + .06, y - .075, .024) }
}

// The left hand holds a fish by the middle, level and with its nose to the left.
// `wrist` is where the arm joins it.
export function fishHand(id) {
  const hand = foodHand(id), { wrist, item } = hand.userData, whole = new T.Group()
  hand.scale.x = -1
  hand.rotation.z = Math.PI / 2
  whole.add(hand)
  whole.userData = { item, wrist: new T.Vector3(-wrist.y, -wrist.x, wrist.z) }
  return whole
}

// Camera motion forces an update down the entire hierarchy, even for
// stowed items. These branches are purely visual and always inherit a
// fresh camera transform on the frame they come back into view.
class HandGroup extends T.Group {
  updateMatrixWorld(force) {
    if (this.visible) super.updateMatrixWorld(force)
  }
}

export function carryView(camera, ball) {
  const tip = new T.Vector3()
  const sleeve = new T.MeshLambertMaterial({ userData: { held: true } })
  const group = new HandGroup()
  camera.add(group)
  function forearm(parent) {
    const arm = new T.Group()
    for (const [y, length, top, bottom, material] of [
      [-.18, .27, .057, .084, sleeve], [-.49, .352, .084, .098, sleeve], [-.019, .067, .044, .057, wool],
      [-.015, .006, .052, .053, trim], [-.028, .004, .054, .055, trim],
    ]) {
      const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, length, 24), material)
      mesh.position.y = y
      arm.add(mesh)
    }
    parent.add(arm)
    return arm
  }
  const arm = forearm(group)
  arm.rotation.set(-.82, 0, .48)
  // Burs that friends have thrown show on the sleeve.
  const caught = []
  function sleeves(worn = []) {
    const places = [[.35, -.13], [-.35, -.235], [.95, -.27], [-.05, -.34]]
    while (caught.length < Math.min(worn.length, places.length)) {
      const [a, y] = places[caught.length], model = burModel(false), r = .062 - .09 * (y + .1)
      model.position.set(Math.sin(a) * r, y, Math.cos(a) * r)
      model.rotation.set(1.3, 0, -a)
      model.userData.kinds = [model.geometry, burModel(true).geometry]
      arm.add(model)
      caught.push(model)
    }
    caught.forEach((model, i) => {
      const bur = worn[worn.length - 1 - i]
      model.visible = !!bur
      if (bur) model.geometry = model.userData.kinds[bur.dry ? 1 : 0]
    })
  }

  // The other hand brings the box to strike on, or a lighter for the fuse.
  const other = new HandGroup(), helpers = {}, bangers = {}
  other.visible = false
  camera.add(other)
  function helper(kind) {
    if (!other.children.length) {
      forearm(other)
    }
    other.children[0].rotation.set(-.86, 0, -.42)
    if (kind && !helpers[kind]) {
      const hand = carryHand(kind === 'owls' || 'box', new T.Group()), item = prop(kind === 'owls' ? 'lighter' : 'box')
      hand.scale.x = -1
      item.position.y = kind === 'owls' ? .03 : .021
      const whole = new T.Group()
      whole.add(hand, item)
      if (kind === 'owls') item.add(whole.userData.flame = flame())
      other.add(whole)
      helpers[kind] = whole
    }
    for (const id in helpers) helpers[id].visible = id === kind
    for (const id in snacks) snacks[id].visible = false
    other.children[0].position.set(-.058, -.075, .03)
    return helpers[kind]
  }
  let fist, palm, wand, spark, binoculars
  const joint = new T.Vector3()
  const tins = new Map(), gathered = {}, meals = {}, snacks = {}
  const make = {
    rocket() { if (!fist) group.add(fist = carryHand(true)) },
    sparkler() {
      if (wand) return
      spark = sparklerModel()
      group.add(wand = carryHand(true, spark.stick))
    },
    lens() { if (!binoculars) group.add(binoculars = binocularHands(false)) },
    can(id) {
      if (tins.has(id)) return
      tins.set(id, sprayHand(id))
      group.add(tins.get(id))
    },
    cracker(id) { if (!bangers[id]) group.add(bangers[id] = crackerHand(id)) },
    finds(id) {
      if (gathered[id]) return
      group.add(gathered[id] = findsHand(id))
      // The forearm comes from the right, so the open hand points up and left.
      if (gathered[id].userData.wrist) gathered[id].rotation.y = .5
    },
    meal(id) { if (!meals[id]) group.add(meals[id] = foodHand(id)) },
    palm() {
      if (palm) return
      palm = carryHand('ball', ball)
      palm.rotation.y = .5
      group.add(palm)
    },
  }
  // The arm comes from the lower right however the hand is turned.
  const armTurn = new T.Quaternion().setFromEuler(new T.Euler(-.8, 0, .48)), leftTurn = new T.Quaternion().setFromEuler(new T.Euler(-.72, 0, -.5)), sideTurn = new T.Quaternion().setFromEuler(new T.Euler(-.6, 0, -.92)), lowTurn = new T.Quaternion().setFromEuler(new T.Euler(-.5, 0, -.3)), handTurn = new T.Quaternion(), mealTurn = new T.Quaternion()
  const euler = new T.Euler(), spot = new T.Vector3(), mouth = new T.Vector3()
  // A piece out of the packet, between the finger and thumb of the left hand.
  // The same hand opens a new pack.
  function snackHand(id, make = () => new T.Group()) {
    if (!snacks[id]) {
      const hand = carryHand('pinch', new T.Group()), bit = make(), whole = new T.Group()
      hand.scale.x = -1
      bit.rotation.set(.4, .5, .3)
      bit.position.y = .006
      whole.add(hand, whole.userData.bit = bit)
      snacks[id] = whole
    }
    helper(null)
    other.add(snacks[id])
    for (const key in snacks) snacks[key].visible = key === id
    return snacks[id].userData.bit
  }
  // The cassette player hangs from the fist. For another cassette it comes up in front.
  let rummage
  const hung = { at: new T.Vector3(), turn: new T.Quaternion() }, sideways = new T.Quaternion().setFromEuler(new T.Euler(0, 0, -Math.PI / 2)), upright = sideways.clone().invert()
  const barTurn = new T.Quaternion().setFromEuler(new T.Euler(-.75, 0, .95))
  function choosing(s, h, narrow, size) {
    rummage ??= tapeHands(camera, new HandGroup(), { forearm, pinch: leftPinch,
      edge(item) {
        const { whole, wrist } = sideGrip(item, .122, .078, 'side of ' + deckId), sleeve = forearm(whole)
        sleeve.position.copy(wrist)
        return { whole, sleeve }
      } })
    hung.at.set(-barAt[1], 0, -barAt[2]).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
    hung.turn.copy(group.quaternion).multiply(sideways)
    // The foremost cassette stays above the button that says what it is.
    const button = -1 + 2 * (166 + 122 * narrow) / Math.max(420, globalThis.innerHeight ?? 700)
    rummage.draw(s, s.tapesUp, { size, x: h * .03, y: h * button + .02 * size, drop: h * (1.1 + button) / size + .24 }, hung)
    group.visible = false
  }
  // The rod leans towards the float and stays where it is while the eyes move
  // up and down. The left hand winds the reel and takes the fish. The short
  // winter rod is held out over the hole, and the fish goes on the snow.
  const pole = { tilt: .42, long: 0, turn: 0, wound: 0, at: 0 }, aim = new T.Euler(0, 0, 0, 'YXZ'), knob = new T.Vector3()
  function angling(s, hand, h, narrow, size, reduced) {
    const { rod } = hand.userData, { line } = s, ice = !!line.ice, to = ice ? iceRodPose(line) : rodPose(line), out = lineOut(line.stage), now = performance.now() / 1000, dt = Math.max(0, Math.min(.1, now - pole.at))
    const quick = reduced ? 1 : 1 - Math.exp(-to.pace * dt)
    let turn = 0
    rod.winter(ice)
    if (out) {
      turn = Math.atan2(s.x - line.x, s.z - line.z) - s.yaw
      turn = Math.max(-.85, Math.min(.85, Math.atan2(Math.sin(turn), Math.cos(turn))))
    }
    pole.at = now
    pole.tilt += (to.tilt - pole.tilt) * quick
    pole.long += (to.long - pole.long) * (reduced ? 1 : 1 - Math.exp(-6 * dt))
    pole.turn += (turn - pole.turn) * (reduced ? 1 : 1 - Math.exp(-8 * dt))
    const rise = Math.PI / 2 - pole.tilt + .85 * pole.long * (s.pitch || 0)
    // The short one points across, so that its end is over the hole.
    group.position.set(h * camera.aspect * (.56 - .05 * narrow - (ice ? .1 : 0)), h * (-.62 + .2 * narrow), -.43)
    group.quaternion.setFromEuler(aim.set(Math.max(-.15, Math.min(1.5, rise)) - Math.PI / 2, (ice ? .1 + .34 * pole.long : .1) + pole.turn, 0))
    // The thin end gives towards the float.
    spot.set(line.x, line.level, line.z).applyMatrix4(camera.matrixWorldInverse).sub(group.position).applyQuaternion(handTurn.copy(group.quaternion).invert())
    const nod = ice ? nodOf(line.stage, line.age, line.id) : 0
    rod.pose(pole.long, out ? line.bend + .16 * Math.max(0, nod - .3) : line.stage === 'swing' ? -.12 * line.force : 0, out ? spot.x : 0, out ? spot.z : -1, nod)
    if (line.stage === 'playing' && !reduced) pole.wound += dt * (line.winding ? 7 : 0)
    else if (line.stage === 'back' && !reduced) pole.wound += 9 * dt
    rod.wind(pole.wound)
    // Shaping a fish takes a moment. Nobody notices it while the float lies still.
    if (!ice && line.stage === 'waiting' && line.next && line.age > 1.2) snacks['fish ' + line.next] ??= fishHand(line.next)
    const fishing = !ice && (line.stage === 'lifting' || line.stage === 'caught'), reeling = line.stage === 'playing' || line.stage === 'back'
    if (fishing) {
      const key = 'fish ' + line.id, age = line.age
      snacks[key] ??= fishHand(line.id)
      helper(null)
      if (snacks[key].parent !== other) other.add(snacks[key])
      snacks[key].visible = true
      const { item, wrist } = snacks[key].userData, up = reduced || line.stage === 'caught' ? 1 : T.MathUtils.smoothstep(age, .35, lasts.lifting - .1)
      item.visible = line.stage === 'caught'
      other.children[0].position.copy(wrist)
      // It beats its tail now and then, less and less.
      const lively = reduced || line.stage !== 'caught' ? 0 : Math.exp(-age * .35) * Math.max(0, Math.sin(age * 2.1)) ** 3
      other.position.set(-h * camera.aspect * (.27 - .06 * narrow), h * (-.34 - 1.1 * (1 - up) + .012 * lively * Math.sin(age * 31)), -.5)
      other.rotation.set(.16, .3 + .1 * lively * Math.sin(age * 27), .07 + .05 * lively * Math.sin(age * 23))
    } else if (reeling) {
      snackHand('reel')
      other.children[0].position.set(-.072, -.088, .026)
      const a = pole.wound, [left, up, front, round] = rod.knob
      knob.set(left, up - round * Math.sin(a), front + round * Math.cos(a)).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
      other.position.copy(knob)
      other.rotation.set(-.2, .35, -.95)
    }
    other.visible = fishing || reeling
    if (!other.visible) return
    other.scale.setScalar(size)
    // From the side, or the sleeve would hide the reel.
    other.children[0].quaternion.copy(handTurn.copy(other.quaternion).invert()).multiply(ice ? lowTurn : reeling ? sideTurn : leftTurn)
  }
  // The rod and the hand under the fish, for the line between them.
  const tackle = () => ({ rod: { ...meals.udochka.userData.rod, model: meals.udochka.userData.item, long: pole.long }, palm: snacks['fish ' + pole.fish]?.userData.item })
  // A few crumbs fall as a bite comes off.
  let bits
  function crumbs(age, h, from, colour) {
    const t = age - .42, there = t > 0 && t < .6
    if (!bits) {
      if (!there) return
      bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ userData: { held: true } }), 14)
      bits.frustumCulled = false
      camera.add(bits)
    }
    bits.visible = there
    if (!there) return
    bits.material.color.set(colour)
    for (let i = 0; i < bits.count; i++) {
      const a = Math.sin(i * 12.9 + 1) * 437.5 % 1, b = Math.cos(i * 7.3) * 311.1 % 1, c = Math.sin(i * 3.1 + 4) * 219.7 % 1
      const size = h * (.005 + .006 * Math.abs(c)) * (1 - t / .6)
      place.makeScale(size, size, size).setPosition(from.x + h * (.05 * b + .3 * a * t), from.y + h * (.04 * c + (.3 + .35 * b) * t - 4.6 * t * t), from.z + h * (.05 * a - .2 * c * t))
      bits.setMatrixAt(i, place)
    }
    bits.instanceMatrix.needsUpdate = true
  }
  const place = new T.Matrix4()
  // Have everything ready to be taken out, in steps.
  function* furnish() {
    const steps = (kind, ids) => ids.map(id => () => make[kind](id))
    for (const step of [
      ...['rocket', 'sparkler', 'lens', 'palm'].map(kind => make[kind]), ...steps('can', cans.map(({ id }) => id)), ...steps('cracker', crackerIds),
      ...crackerIds.map(id => () => helper(id)), ...steps('finds', findOrder),
      // Between them these five use every material that food is made of.
      ...steps('meal', ['mishka', 'buratino', 'smetana', 'kruzhka', 'dushes']),
    ]) {
      step()
      yield
    }
  }
  function draw(s, play, visible, slot, reduced) {
    const rocket = !!s.rocket, sparkler = !!s.sparkler, can = !!s.can, cracker = s.cracker, finds = s.finds, meal = s.food
    camera.userData.nozzle = null
    const follow = !reduced && !cracker && !finds && !meal && play?.release < .23
    other.visible = false
    rummage?.hide()
    if (bits) bits.visible = false
    group.visible = visible && (rocket || sparkler || can || !!cracker || !!finds || !!meal || !!s.lens || !!s.snowball || follow)
    if (!group.visible) return
    if (rocket) make.rocket()
    if (sparkler) make.sparkler()
    if (s.lens) make.lens()
    if (can) make.can(s.can)
    if (cracker) make.cracker(cracker)
    for (const id in bangers) bangers[id].visible = id === cracker
    if (finds) make.finds(finds)
    for (const id in gathered) gathered[id].visible = id === finds
    if (meal) make.meal(meal)
    for (const id in meals) meals[id].visible = id === meal
    sleeves(s.worn)
    if (!rocket && !sparkler && !can && !cracker && !finds && !meal && !s.lens) make.palm()
    if (fist) fist.visible = rocket
    if (wand) wand.visible = sparkler
    if (binoculars) binoculars.visible = !!s.lens
    for (const [id, tin] of tins) tin.visible = s.can === id
    if (palm) palm.visible = !rocket && !sparkler && !can && !cracker && !finds && !meal && !s.lens
    ball.visible = !!s.snowball
    sleeve.color.setHex(jacketColor(slot))
    if (rocket || sparkler || finds === 'sticks') arm.position.set(.039, -.023, .05)
    else if (can) arm.position.set(.068, -.052, .058)
    else if (cracker || finds === 'clocks' || finds === 'leaves') arm.position.set(...(cracker === 'owls' ? [.039, -.023, .05] : [.072, -.088, .026]))
    else {
      const hand = s.lens ? binoculars : finds ? gathered[finds] : meal ? meals[meal] : palm
      arm.position.copy(joint.copy(hand.userData.wrist).applyQuaternion(hand.quaternion))
    }

    // Bring the new item up from below the frame, briefly towards the
    // centre of view, then settle the wrist back into the carrying pose.
    const reach = follow && !s.snowball ? 1 - play.release / .23 : 0
    const age = reduced || s.reaching || follow ? 1 : play.lift
    let lift = T.MathUtils.smoothstep(age, 0, .24)
    const present = cracker || meal ? 0 : lift * (1 - T.MathUtils.smoothstep(age, .15, .36))
    // Keep the grip just above the Jump button on portrait displays.
    const h = .43 / camera.projectionMatrix.elements[5]
    const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, .52, .94)
    if (s.lens) {
      arm.rotation.set(-.12, 0, .46)
      group.scale.setScalar(h * Math.min(3.25, camera.aspect * 3.55))
      group.position.set(h * camera.aspect * (.55 - .13 * narrow), h * (-.45 + .13 * narrow), -.43)
      group.rotation.set(-.76, -.1, .15)
    } else if (sparkler) {
      const extend = reduced ? Number(!!s.reaching) : s.sparkReach || 0
      const scale = Math.min(2.18, camera.aspect * 2.83)
      group.scale.setScalar(h * scale)
      group.rotation.set(-.18 - .23 * extend, 0, .28 + .44 * extend)
      arm.rotation.set(-.82 - .24 * extend, 0, .48 - .49 * extend)
      // Keep the burning end under the reticle as the coating burns down.
      const tip = spark.update(s.sparkTime, reduced) * scale
      group.position.set(h * (.62 * camera.aspect * (1 - extend) + Math.sin(.72) * tip * extend),
        h * ((-.66 + .18 * narrow) * (1 - extend) - Math.cos(.72) * Math.cos(.41) * tip * extend),
        -.43 - .079 * extend)
    } else if (can) {
      // Raise the tin towards the line of sight while the paint is flowing.
      const extend = reduced ? Number(!!s.spraying) : s.canReach || 0
      group.scale.setScalar(h * Math.min(2.45, camera.aspect * 3.1))
      group.position.set(h * camera.aspect * (.6 - .05 * narrow - .17 * extend), h * (-.6 + .17 * narrow + .1 * extend), -.43 - .1 * extend)
      // A few quick shakes to loosen the paint, in time with the rattle.
      const age = reduced ? 1 : s.canAge ?? 1
      const shake = T.MathUtils.smoothstep(age, .06, .16) * (1 - T.MathUtils.smoothstep(age, .72, .92)) * (1 - extend)
      const beat = Math.cos(Math.PI * (age - .12) / rattleBeat)
      group.position.y += h * .055 * shake * beat
      group.rotation.set(.1 - .16 * extend + .12 * shake * beat, .16 + .12 * extend, .13 - .05 * extend + .07 * shake * beat)
      arm.rotation.set(-.78 - .1 * extend, 0, .5 - .08 * extend)
    } else if (cracker) {
      const ease = T.MathUtils.smoothstep
      const owl = cracker === 'owls', left = s.crackerLit || 0
      const lit = left > 0, since = lit ? reduced ? 1 : crackerKinds[cracker].fuse - left : -1
      const thrown = reduced ? 1 : s.crackerThrow ?? 1
      // Reach across, strike or light it, then hold it well away.
      const meet = lit ? ease(since, 0, .15) * (1 - ease(since, .25, .52)) : 0
      const swipe = ease(since, .15, .25)
      const swing = thrown < .3 ? Math.sin(Math.PI * thrown / .3) : 0
      const size = Math.min(owl ? 2.35 : 2.8, camera.aspect * 3.1), wide = Math.min(1, camera.aspect)
      group.scale.setScalar(h * size)
      bangers[cracker].userData.show(since > .19 ? left : 0, reduced, thrown > .32)
      const mix = (a, b, f) => a + (b - a) * f
      const x = mix(camera.aspect * (.53 - .03 * narrow) - (lit ? .04 : 0), owl ? .16 : .1, meet) - swing * .3
      const y = mix(-.56 + .15 * narrow + (lit ? .05 : 0), owl ? -.56 : -.6 + .2 * swipe, meet) + swing * .3
      group.position.set(h * x, h * y, -.43 - .16 * swing)
      group.rotation.set(-.12 - .34 * swing, 0, mix(.2, owl ? .38 : .92, meet) - .2 * swing)
      arm.rotation.set(-.8, 0, .46)
      if (thrown < throwTime) lift = thrown < .3 ? 1 - ease(thrown, .18, .3) : ease(thrown, .34, throwTime)
      // The other hand waits low, and comes up only to strike.
      const up = reduced ? 0 : meet, whole = helper(cracker)
      const away = lit ? ease(since, .25, .52) : thrown < throwTime ? 1 - ease(thrown, .2, throwTime) : 0
      other.visible = up > 0 || (!owl && !narrow && away < 1)
      other.scale.setScalar(h * size)
      other.position.set(h * mix(-.62 * wide, owl ? -.16 : -.085, up), h * (mix(-1.02 - .5 * away, owl ? -.6 : -.5, up) - .4 * (1 - lift) * (1 - away)), -.43)
      other.rotation.set(-.1, 0, mix(.12, owl ? -.42 : .06, up))
      if (whole.userData.flame) {
        whole.userData.flame.visible = since > .07 && since < .42
        whole.userData.flame.scale.y = .044 + .006 * Math.sin(since * 70)
      }
    } else if (meal) {
      const { kind, way, lips, show, piece, crumb, portions } = meals[meal].userData, age = s.mealAge ?? Infinity
      const eating = age < mealTime[way], now = reduced || !eating ? Infinity : age, jaw = eating ? .008 * Math.sin(15 * age) : 0
      const { raise, tug, chew, dip, carry, away, piece: held, reach, twist, open } = mealPose(way, now, s.mealRound)
      const long = way === 'rocket', size = h * Math.min(long ? 2.15 : 2.45, camera.aspect * (long ? 2.6 : 3.1)), flat = kind === 'plate', side = kind !== 'wrap', wide = Math.min(1, camera.aspect), level = plated(meal) && flat, even = Math.max(.12, Math.min(.85, .14 + .8 * (s.pitch || 0)))
      show(way === 'drink' ? remains(s.foodLeft, age) : s.foodLeft, eating && open, s.toasts?.[meal])
      // The empty bottle or packet goes down before the next one comes up.
      if (!s.foodLeft && !s.foodStays && eating && !reduced) lift *= 1 - T.MathUtils.smoothstep(age, mealTime[way] - .34, mealTime[way])
      group.scale.setScalar(size)
      group.position.set(h * camera.aspect * ((side ? .64 : .6) - .05 * narrow), h * ((flat ? -.52 : side ? -.46 : -.6) + .17 * narrow), -.43)
      group.quaternion.setFromEuler(euler.set(level ? even : flat ? .62 : .1, side ? -.12 : -.3, level ? .2 : side ? .05 : .1))
      if (s.strewing < strewTime && !reduced) {
        // A handful out of the packet, and away in a low swing.
        const ease = T.MathUtils.smoothstep, age = s.strewing, tip = ease(age, 0, .13) * (1 - ease(age, .3, .62)), swing = ease(age, .17, strewAt + .06), back = ease(age, .52, strewTime)
        group.position.x -= h * .14 * tip
        group.position.y += h * .05 * tip
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(.3, .1, .24)), tip)
        snackHand(meal, piece).visible = age < strewAt
        other.visible = true
        other.scale.setScalar(size)
        spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
        other.position.set(-h * .75 * wide, -h * 1.7, -.4).lerp(spot, ease(age, 0, .14))
        other.position.lerp(mouth.set(-h * .22 * wide, -h * .5, -.62), swing).lerp(mouth.set(-h * .8 * wide, -h * 1.7, -.42), back)
        other.position.y += h * .1 * Math.sin(Math.PI * swing)
        other.rotation.set(-.2 - .55 * swing, .25 + .3 * swing, -.95 + .55 * swing)
        other.children[0].quaternion.copy(handTurn.copy(other.quaternion).invert()).multiply(leftTurn)
      } else if (kind === 'skewer') {
        // Carried upright, and held out over the fire.
        const out = reduced ? Number(!!s.roasting) : s.roastReach || 0
        group.position.set(h * camera.aspect * (.6 - .06 * narrow), h * ((long ? -.82 : -.72) + .18 * narrow), -.43)
        group.quaternion.setFromEuler(euler.set(-.3 - .62 * out, 0, .3 + .16 * out))
        // The food ends up in the middle of the view, where the flames are.
        if (out) group.position.lerp(mouth.set(h * .02, -h * .1, -.72).sub(spot.set(0, .34 * size, 0).applyQuaternion(group.quaternion)), out)
        if (raise > 0) {
          // The end of it comes to the mouth, across the view.
          group.quaternion.slerp(mealTurn.setFromEuler(euler.set(.62, 0, .82)), raise)
          mouth.set(0, -h * .3, -.21)
          spot.copy(lips).multiplyScalar(-size).applyQuaternion(group.quaternion).add(mouth)
          group.position.lerp(spot, raise)
          group.position.x += h * .06 * tug
          group.position.y -= h * (.08 * tug - 1.5 * chew * jaw)
          if (crumb && !reduced) crumbs(age, h, mouth, crumb)
        }
      } else if (kind === 'rod') {
        pole.fish = s.line.id
        angling(s, meals[meal], h, narrow, size, reduced)
      } else if (kind === 'handle') {
        // Held out low and flat, like a racket.
        group.position.set(h * camera.aspect * (.6 - .06 * narrow), h * (-.62 + .16 * narrow), -.5)
        group.quaternion.copy(ready ??= hanging([-.86, .16, .5], [-.5, -.34, -.8]))
      } else if (kind === 'bar') {
        // Low on the right, with its front in view.
        group.position.set(h * camera.aspect * (.6 - .12 * narrow), h * (-.34 + .1 * narrow), -.52)
        group.quaternion.setFromEuler(euler.set(.22, -.34, .03)).multiply(upright)
      } else if (kind === 'coil') {
        // Held up a little, so that the turns can be seen.
        group.position.set(h * camera.aspect * (.52 - .1 * narrow), h * (-.2 + .06 * narrow), -.62)
        group.quaternion.setFromEuler(euler.set(.1, -.42, .1))
      } else if (kind === 'cord') {
        // Low beside the coat, where the rope goes back.
        group.position.set(h * camera.aspect * (.58 - .05 * narrow), h * (-.66 + .2 * narrow), -.43)
        group.quaternion.setFromEuler(euler.set(.35, -.2, .16))
      } else if (kind === 'fish') {
        // Level across the view, with its nose to the right.
        group.position.set(h * camera.aspect * (.4 - .16 * narrow), h * (-.42 + .14 * narrow), -.47)
        group.quaternion.setFromEuler(euler.set(.16, -.3, -Math.PI / 2 - .07))
      } else if (kind === 'grip') {
        // A water pistol or a paper plane points where you look.
        const plane = meal === 'samolyotik'
        group.position.set(h * (camera.aspect * (.52 - .05 * narrow - .07 * raise) - (plane ? .05 : 0)), h * ((plane ? -.5 : -.47) + .15 * narrow + .05 * raise), -.47 + .03 * tug)
        group.quaternion.setFromEuler(euler.set(plane ? .3 : .05 + .07 * tug, plane ? .42 : .15, plane ? -.1 : .02))
      } else if (way === 'soap') {
        // The ring comes up in front of the lips, where it can still be seen.
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(.12, .24, .1)), raise)
        spot.copy(lips).multiplyScalar(-size).applyQuaternion(group.quaternion).add(mouth.set(h * .05, -h * .2, -.4))
        group.position.lerp(spot, raise)
      } else if (way === 'pop') {
        // Its mouth goes up ahead, away from the face. The other hand takes the
        // string from below, pulls it out and keeps it.
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(-.82 - .1 * tug, -.1, .16)), raise)
        group.position.lerp(mouth.set(h * .24 * wide, -h * .4, -.5), raise)
        group.position.y += h * .05 * tug
        group.position.z += .035 * tug
        if (reach > 0) {
          snackHand('string', popperString).visible = open
          other.visible = true
          other.scale.setScalar(size)
          spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
          spot.add(mouth.set(-h * .07 * twist, -h * .26 * twist, .02 * twist))
          other.position.set(-h * .75 * wide, -h * 1.7, -.4).lerp(spot, reach)
          other.rotation.set(-.3, .25, -.85 + .25 * twist)
          other.children[0].quaternion.copy(handTurn.copy(other.quaternion).invert()).multiply(leftTurn)
        }
      } else if (reach > 0) {
        // Bring the pack over to the other hand, which turns the cap or tears
        // the paper.
        group.position.x -= h * wide * (.3 * reach - .035 * twist * reach)
        group.position.y += h * (.13 * reach - .02 * Math.sin(Math.PI * twist))
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(.3, side ? .1 : -.1, side ? .12 : .2 + .1 * twist)), reach)
        snackHand('', tornStrip).visible = open && tears(meal)
        other.visible = true
        other.scale.setScalar(size)
        spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
        if (way !== 'drink') spot.add(mouth.set(-h * .16 * twist, h * .05 * twist, 0))
        other.position.set(-h * .75 * wide, -h * 1.7, -.4).lerp(spot, reach)
        other.rotation.set(-.25 + (way === 'drink' ? 0 : .3 * twist), .25 - (way === 'drink' ? 1.25 * twist : 0), -.95 + .35 * twist)
        other.children[0].quaternion.copy(handTurn.copy(other.quaternion).invert()).multiply(leftTurn)
      } else if (way === 'bag') {
        // Tip the packet towards the other hand.
        group.position.x -= h * .16 * raise
        group.position.y += h * (.05 * raise + chew * jaw)
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(level ? even + .05 : .34, .1, level ? .2 : .26 + .1 * dip * (1 - carry))), raise)
        const bit = snackHand(meal, piece)
        bit.visible = held
        other.visible = eating && !reduced
        other.scale.setScalar(size)
        spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
        other.position.set(-h * .75 * wide, -h * 1.7, -.4).lerp(spot, dip)
        other.position.lerp(mouth.set(-h * .05, -h * .7, -.27), carry).lerp(mouth.set(-h * .7, -h * 1.7, -.36), away)
        other.position.y += h * .12 * Math.sin(Math.PI * carry)
        other.rotation.set(-.2 + .75 * carry, .25, -.95 + .3 * carry)
        other.children[0].quaternion.copy(handTurn.copy(other.quaternion).invert()).multiply(leftTurn)
      } else if (raise > 0) {
        // Turn what is left towards the face and bring its end to the lips. A
        // bottle goes up further as it empties.
        euler.set(...(way === 'drink' ? [1.5 + .42 * (1 - s.foodLeft / portions) + .07 * tug, 0, .06] : side ? [flat ? .5 : .12, 1.02, -.12] : [1.32, 0, .1]))
        group.quaternion.slerp(mealTurn.setFromEuler(euler), raise)
        mouth.set(0, h * (way === 'drink' ? -.42 : -.33), way === 'drink' ? -.17 : -.2)
        spot.copy(lips).multiplyScalar(-size).applyQuaternion(group.quaternion).add(mouth)
        group.position.lerp(spot, raise)
        if (way === 'bite') {
          // Pull it off sideways and down, look at what is left, and chew.
          group.position.x += h * .07 * tug
          group.position.y -= h * (.1 * tug - 1.5 * chew * jaw)
          group.quaternion.multiply(mealTurn.setFromEuler(euler.set(.2 * tug, .3 * tug, -.1 * tug)))
          if (crumb && !reduced) crumbs(age, h, mouth, crumb)
        }
      }
      arm.quaternion.copy(handTurn.copy(group.quaternion).invert()).multiply(kind === 'bar' ? barTurn : armTurn)
    } else if (finds === 'clocks') {
      const ease = T.MathUtils.smoothstep, age = s.blowing ?? blowTime, blowing = reduced ? blowTime : age
      // Up to the lips, a long breath that shakes it, and down again.
      const raise = ease(blowing, 0, breathAt) * (1 - ease(blowing, breathAt + breathFor + .1, blowTime - .08))
      const shake = blowing > breathAt && blowing < breathAt + breathFor + .08 ? Math.sin(blowing * 95) * .5 + Math.sin(blowing * 61) * .5 : 0
      const mix = (a, b) => a + (b - a) * raise, size = Math.min(2.9, camera.aspect * 3.2)
      gathered.clocks.userData.show(fluffLeft(s.fluff ?? 0, age), s.clocks)
      // The bare stalk drops out of sight and the next clock comes up.
      if (!s.fluff && blowing < blowTime) lift *= 1 - ease(blowing, blowTime - .3, blowTime)
      group.scale.setScalar(h * size)
      group.position.set(h * mix(camera.aspect * (.5 - .04 * narrow), .1), h * mix(-.74 + .17 * narrow, -.66), -.43 + .03 * raise)
      group.rotation.set(-.1 - .12 * raise + .012 * shake, 0, mix(.13, .05) + .01 * shake)
      arm.rotation.set(-.8, 0, .46)
    } else if (finds === 'leaves') {
      // Across to the other hand, a gentle press, and back.
      const ease = T.MathUtils.smoothstep, age = s.tended ? layTime : s.laying ?? layTime, laying = age < layTime
      const over = reduced || !laying ? 0 : ease(age, .3, pressAt) * (1 - ease(age, letGo, letGo + .5)), press = over * ease(age, pressAt - .1, pressAt + .12) * (1 - ease(age, letGo - .3, letGo))
      const mix = (a, b) => a + (b - a) * over
      // From the touch on the leaf lies on the other hand.
      gathered.leaves.userData.show(Math.min(3, s.leaves))
      if (!s.leaves && age > letGo) lift *= 1 - ease(age, letGo + .2, letGo + .6)
      group.scale.setScalar(h * Math.min(2.75, camera.aspect * 3.1))
      group.position.set(h * mix(camera.aspect * (.5 - .04 * narrow), camera.aspect * (-.03 + .06 * narrow)), h * (mix(-.74 + .17 * narrow, -.63 + .07 * narrow) - .03 * press), -.43 - .02 * press)
      group.rotation.set(mix(-.1, -.3), 0, mix(.13, 1.02))
      arm.rotation.set(mix(-.8, -.62), 0, mix(.46, -.2))
    } else if (finds === 'sticks') {
      // Lean over and lay one on the fire.
      const since = reduced ? 1 : s.stoking ?? 1, reach = since < .5 ? Math.sin(Math.PI * since / .5) : 0
      gathered.sticks.userData.show(s.sticks)
      arm.rotation.set(-.82, 0, .48)
      group.scale.setScalar(h * Math.min(2.05, camera.aspect * 2.8))
      group.position.set(h * (camera.aspect * (.6 - .06 * narrow) - .3 * reach), h * (-.62 + .17 * narrow - .05 * reach), -.43 - .2 * reach)
      group.rotation.set(-.34 - .75 * reach, 0, .36 + .2 * reach)
    } else if (finds) {
      const ease = T.MathUtils.smoothstep
      const eating = reduced ? 1 : (s.eating ?? eatTime) / eatTime, thrown = reduced ? 1 : s.burThrow ?? tossTime
      // Up to the mouth, a bite, and back down.
      const bite = ease(eating, 0, .36) * (1 - ease(eating, .56, 1))
      const swing = thrown < .3 ? Math.sin(Math.PI * thrown / .3) : 0
      const chew = eating > .5 && eating < 1 ? .012 * Math.sin(eating * 38) : 0
      gathered[finds].userData.show(s[finds], s.burDry)
      arm.rotation.set(-.82 - .2 * bite, 0, .48 - .3 * bite)
      const x = camera.aspect * (.56 - .06 * narrow), y = -.53 + .16 * narrow
      group.scale.setScalar(h * Math.min(2.65, camera.aspect * 3.4))
      group.position.set(h * (x * (1 - bite) + .02 * bite - .34 * swing), h * (y - .22 * bite + .34 * swing + chew), -.43 + .06 * bite - .17 * swing)
      group.rotation.set(.3 + .36 * bite - .4 * swing, 0, .06 + .2 * bite - .2 * swing)
    } else {
      arm.rotation.set(-.82, 0, .48)
      const rest = rocket ? .79 + .22 * narrow : .91 + .16 * narrow
      group.scale.setScalar(h * Math.min(rocket ? 2.15 : 2.65, camera.aspect * (rocket ? 2.95 : 3.4)))
      group.position.set(h * camera.aspect * (.56 - .06 * narrow - .33 * reach),
        h * (-1.44 + rest * (follow ? reach : 1) + .29 * reach), -.43 - .09 * reach)
      group.rotation.set(-.55 * reach, 0, rocket ? .22 - .08 * narrow : .06)
    }
    // Hold out a drink to clink it with a friend's.
    if (meal && s.raised > .001 && s.offer !== 'five') {
      group.position.x -= h * camera.aspect * .3 * s.raised
      group.position.y += h * .2 * s.raised
      group.position.z -= .05 * s.raised + .08 * (s.strike || 0)
    }
    // Draw the arm back while the button is held, then swing it through.
    const pull = reduced ? 0 : s.pull || 0, fling = s.fling < Infinity ? s.fling : -1
    // The item leaves the hand as the arm comes forward.
    const shown = s.lens ? binoculars : rocket ? fist : sparkler ? wand : can ? tins.get(s.can) : cracker ? bangers[cracker] : finds ? gathered[finds] : meal ? meals[meal] : palm
    if (shown?.userData.item) shown.userData.item.visible = fling < 0 && (shown !== palm || !!s.snowball) && !(meal && !s.foodLeft && meals[meal].userData.way === 'bite') && !(cracker && (s.crackerThrow ?? 1) <= .32)
    if (fling >= 0) lift *= reduced ? 0 : 1 - T.MathUtils.smoothstep(fling, .15, flingTime)
    const swing = fling >= 0 && !reduced ? Math.sin(Math.PI * Math.min(1, fling / .24)) : 0, shake = pull > .97 ? .004 * Math.sin(47 * performance.now() / 1000) : 0
    group.position.x += h * (camera.aspect * .07 * pull - .34 * swing + shake)
    group.position.y += h * (.2 * pull + .24 * swing)
    group.position.z += .07 * pull - .3 * swing
    group.rotation.x += .55 * pull - .32 * swing
    group.rotation.z -= .16 * pull + .3 * swing
    // It cannot be used here: a short shake, or just a dip with less motion.
    const no = play?.refusal ?? 1
    if (no < 1) {
      group.position.y -= h * .07 * Math.sin(Math.PI * no)
      if (!reduced) {
        group.position.x += h * .05 * Math.sin(no * Math.PI * 5) * (1 - no)
        group.rotation.z += .1 * Math.sin(no * Math.PI * 5) * (1 - no)
      }
    }
    group.position.x -= h * camera.aspect * (.12 * (1 - lift) + .065 * present)
    group.position.y += h * (.09 * present - .59 * (1 - lift))
    group.rotation.x -= .36 * (1 - lift)
    group.rotation.z += .08 * present
    if (meal === deckId && s.tapesUp > 0) choosing(s, h, narrow, h * Math.min(2.45, camera.aspect * 3.1))
    if (can) {
      group.updateMatrix()
      const [x, y, z] = nozzle
      camera.userData.nozzle = tip.set(x, y + canGrip, z).applyMatrix4(group.matrix)
    }
  }
  return Object.assign(draw, { furnish, tackle })
}
