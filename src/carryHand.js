import * as T from 'three'
import { carrySway, liftAge, paperGlance, pickupPose, pickupTime, pickupWeight } from './carryMotion.js'
import { handoffEdge, handoffPose, handoffTime } from './handoffMotion.js'
import { palHeight, palPush } from './palMotion.js'
import { meetingPoint } from './palView.js'
import { banknotes } from './roubleNote.js'
import { isHat } from './hats.js'
import { hatModel } from './bodyShape.js'
import { isApparel, wearCut } from './apparel.js'
import { apparelKey, apparelModel } from './apparelModel.js'
import { contactTime, pickupView } from './pickupView.js'
import { snowArm } from './snowArm.js'
import { hanging } from './discModel.js'
import { barrelRadius, betweenBarrels, binocularModel } from './binocularModel.js'
import { feel } from './gripFit.js'
import { dressSleeve, wool } from './handWool.js'
import { cameraHands } from './wave.js'
import { between, flex, glove } from './handModel.js'
import { rocketModel } from './rocketModel.js'
import { bundleModel } from './stickModel.js'
import { embers, sparklerModel } from './sparklerView.js'
import { canModel, capTurn, collarY, nozzle, selectorRing } from './sprayTin.js'
import { cans, isCan, rattleBeat, valveTime } from './sprayPlan.js'
import { crackerIds, crackerKinds, isCracker, strikeTime, throwTime } from './crackerPlan.js'
import { findOrder, isFind, mouthful } from './foragePlan.js'
import { crackerModel, prop } from './crackerModel.js'
import { popperString } from './popperModel.js'
import { berryGeometry, berrySize, blueberryGeometry, blueSize, burModel, clockModel, lingonberryGeometry, lingonSize, looseMaterial, plantainLeaf, raspberryGeometry, raspSize } from './forageModel.js'
import { layTime, letGo, pressAt } from './remedy.js'
import { stokeTime } from './campfire.js'
import { leafContact, leafSize } from './soreView.js'
import { strewAt, strewTime } from './feedPlan.js'
import { berryBite, eatTime, throwTime as tossTime } from './forage.js'
import { burrUp, leavesAt, smooth, swingTime, throwPose, throwWay, thumbOut } from './throwPose.js'
import { blowTime, breathAt, breathFor, fluffLeft, puffBelow, puffReach } from './dandelion.js'
import { steamer } from './kitchenSpace.js'
import { flow } from './liquid.js'
import { foodModel, morsel } from './foodModel.js'
import { gloss } from './foodParts.js'
import { lumpDrop, lumpTime } from './teaPlan.js'
import { paperCut, paperModel, printSheet } from './paperHand.js'
import { food, isFood, mealPose, mealTime, openTime, pinchAt, plated, remainder, remains, sealBreak, sealed, swallow } from './foodPlan.js'
import { lasts, lineOut, rodId, rodPose } from './fishPlan.js'
import { iceRodPose, nodOf } from './icePlan.js'
import { deckId } from './tapeList.js'
import { toyRelease } from './toyPlan.js'
import { tapeHands } from './tapeHands.js'
import { barAt } from './tapeModel.js'

export { wool }

// These are the same however a thing looks. The others close on the thing
// itself, so each kind of thing has its own glove.
const shared = new Set(['cup', 'serve', 'fold', 'ball', 'barrel', 'box', 'lighter', 'tin', 'bar', 'flick', 'trigger'])
const gloves = {}
const gloveFor = (key, way, item, frame, sizes = []) => gloves[key] ??= glove(way, item && feel(item, frame), ...sizes)
// Where the forearm joins the hand that wears a glove, and the way it goes on.
function joinArm({ userData }, mitten) {
  mitten.updateMatrix()
  const { wrist, elbow, frame } = mitten.geometry.userData
  userData.frame = mitten.quaternion.clone().multiply(frame)
  userData.wrist = wrist.clone().applyMatrix4(mitten.matrix)
  userData.elbow = elbow.clone().applyQuaternion(mitten.quaternion)
}
// A hand round an item, in the frame of the item: local -Z points away from the
// walker. The same hand is used at the camera and on other walkers. `way` is one
// of the grips in `handGrip.js`, with its sizes after it. `key` is the name of a
// glove that fits one thing, and `turned` is how it sits about it.
export function carryHand(way, item, key, turned) {
  const [kind, ...sizes] = [way].flat(), hand = new T.Group(), mitten = new T.Mesh(undefined, wool), fits = !shared.has(kind)
  if (turned) {
    mitten.rotation.set(...turned)
    mitten.updateMatrix()
  }
  mitten.geometry = gloveFor([way, fits && key].flat().join(), kind, fits && item, mitten.matrix, sizes)
  hand.add(mitten, item ??= new T.Group())
  hand.userData.item = item
  joinArm(hand, mitten)
  return hand
}
// Let go: the fingers open from whatever they held. 0 is closed, 1 is open.
const loose = { fingers: [[.14, .3, .2, -.06], [.2, .34, .22, -.02], [.26, .38, .24, .03], [.32, .42, .26, .1]], thumb: [.12, .05, .8, .12, .08] }
const opened = pose => [between(pose, loose, .5), loose]
export const letOpen = (hand, f) => flex(hand.children[0], 'open', opened, 2 * f)
export const rocketHand = () => carryHand('fist', rocketModel(), 'rocket')
export function apparelHand(id, slot) {
  const hand = carryHand('fold', apparelModel(id, slot))
  hand.userData.level = true
  return hand
}
const canGrip = -.098, canRadius = .0325
// The middle and end joints of the index finger bend together while the
// thumb and the other fingers keep their grip on the can.
const pressValve = ({ fingers: [[a, b, c, side], ...rest], thumb }) =>
  [{ fingers: [[a, b + .06, c + .052, side], ...rest], thumb }]
const liftValve = ({ fingers: [[a, b, c, side], ...rest], thumb }) =>
  [{ fingers: [[a, Math.max(0, b - .26), c - .32, side], ...rest], thumb }]
export function sprayHand(id) {
  // Turn the label towards the eye. The nozzle still points ahead.
  const can = canModel(id, false, .42)
  can.position.y = canGrip
  const [x, y, z] = nozzle
  // The pad rests on the thumb hollow, above and behind the spray opening.
  const hand = carryHand(['tin', canRadius, [x, y + canGrip + .0055, z + .003]], can)
  const [mitten] = hand.children, rest = mitten.geometry
  let pressure = 0
  hand.userData.nozzleY = y + canGrip
  hand.userData.press = (spraying, reach, reduced, tap = 0, lifted = 0) => {
    // The valve opens early in the reach and springs back as the arm lowers.
    const held = Number(!!spraying)
    const next = reduced ? held : Math.max(tap, smooth(reach + .12 * held, .02, .82)) - lifted
    if (next === pressure && (next || mitten.geometry === rest)) return
    pressure = next
    if (pressure < 0) flex(mitten, 'adjust', liftValve, -pressure)
    else flex(mitten, 'valve', pressValve, pressure)
    hand.userData.nozzleY = y + canGrip + can.userData.press(Math.max(0, pressure))
  }
  return hand
}

// The little ones are pinched like a match, the big one fills the fist.
const crackerGrip = { petards: .004, owls: .047 }
export function crackerHand(kind) {
  const model = crackerModel(kind), sparks = embers()
  model.position.y = crackerGrip[kind]
  if (kind === 'petards') model.scale.setScalar(1.22)
  sparks.group.scale.setScalar(kind === 'owls' ? .5 : .42)
  model.add(sparks.group)
  const hand = carryHand(kind === 'owls' ? 'wrap' : 'pinch', model, kind)
  const ignition = new T.Vector3()
  // `left` is the time to the bang in seconds, or 0 before it is lit.
  hand.userData.show = (left, reduced, there = true) => {
    const { fuse } = crackerKinds[kind]
    model.visible = there
    sparks.group.visible = there && left > 0
    sparks.group.position.copy(model.userData.burn(left > 0 ? 1 - left / fuse : 0))
    if (left > 0) sparks.update(fuse - left, reduced)
    return ignition.copy(sparks.group.position).multiply(model.scale).add(model.position)
  }
  return hand
}

// Roll the thumb off the wheel onto the gas lever, clear of the jet.
const strikeWheel = ({ fingers }) => [{ fingers, thumb: [.12, -.19, .81, .41, .38] }]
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
  sprite.center.set(.5, 4 / 64)
  sprite.position.y = .0535
  return sprite
}

export { binocularModel }
export function binocularHands(both = true) {
  const rig = new T.Group(), glass = binocularModel()
  rig.add(glass)
  rig.userData.wrists = (both ? [1, -1] : [1]).map(side => {
    const hand = carryHand(['barrel', barrelRadius])
    hand.position.x = side * betweenBarrels / 2
    hand.scale.x = side
    rig.add(hand)
    const { wrist, elbow, frame } = hand.userData
    hand.userData = {}
    rig.userData.frame ??= frame
    rig.userData.elbow ??= elbow
    return wrist.multiply(hand.scale).add(hand.position)
  })
  rig.userData.wrist = rig.userData.wrists[0]
  rig.userData.item = glass
  return rig
}

// Berries lying in the palm. A full hand shows a small heap.
const heap = {
  blueberries: [[0, -.039, .002], [.026, -.038, -.005], [-.024, -.038, .007], [.012, -.038, .026], [-.015, -.037, -.021], [.013, -.037, -.027], [-.012, -.038, .03],
    [.005, -.019, .005], [.026, -.018, .013], [-.017, -.019, .018], [-.015, -.018, -.009], [.017, -.019, -.013], [.005, -.001, .006]],
  raspberries: [[0, -.034, .012], [.032, -.034, -.012], [-.03, -.034, -.01], [.004, -.035, -.032], [.03, -.032, .026], [-.026, -.033, .03],
    [.014, -.009, -.008], [-.015, -.01, .01], [.016, -.009, .021]],
  berries: [[0, -.034, .012], [.03, -.035, -.012], [-.028, -.035, -.008], [.006, -.036, -.038], [.03, -.033, .03], [-.022, -.034, .036],
    [.012, -.01, -.008], [-.014, -.011, .016], [.02, -.01, .018]],
}
// A burr is flicked: it lies on the end of the thumb, which is tucked behind the
// first finger. The other fingers keep the next ones. Places on the flat hand.
const onThumb = [-.07, .1, -.037], inFist = [[-.004, .076, -.043], [.026, .07, -.044]]
const sprung = pose => [
  { ...pose, fingers: [[.72, 1.4, .78, .1], ...pose.fingers.slice(1)], thumb: [0, .22, 1.5, .33, .28] },
  { ...pose, fingers: [[.74, 1.5, .85, .1], ...pose.fingers.slice(1)], thumb: [-.02, -.14, 1.2, -.1, -.2] },
]
function burrHand() {
  const some = new T.Group(), hand = carryHand('flick', some), [mitten] = hand.children, kinds = [false, true].map(dry => burModel(dry).geometry)
  const { place: laid } = mitten.geometry.userData, [x, y, z] = [laid.x, laid.y, laid.z].map(v => new T.Vector3(...v)), place = new T.Matrix4().makeBasis(x, y, z).setPosition(...laid.move)
  const clear = new T.Vector3().addScaledVector(y, -.022).addScaledVector(z, -.012)
  const [top, ...spare] = [onThumb, ...inFist].map(p => new T.Vector3(...p).applyMatrix4(place)), models = [top, ...spare].map((p, i) => {
    const model = burModel(false)
    model.position.copy(p)
    model.rotation.set(.35 + 1.7 * i, 2.4 * i, .5 + .7 * i)
    some.add(model)
    return model
  })
  // `age` is the time since the last flick. Its burr is no longer counted.
  hand.userData.show = (count, dry, age = Infinity) => {
    const up = burrUp(age)
    flex(mitten, 'flick', sprung, 2 * thumbOut(age))
    models.forEach((model, i) => {
      model.geometry = kinds[dry ? 1 : 0]
      model.visible = i ? count > i - (up ? 0 : 1) : count > 0 && up > 0
    })
    // Out past the end of the first finger.
    models[0].position.lerpVectors(spare[0], top, up).addScaledVector(clear, Math.sin(Math.PI * up))
  }
  return hand
}
export function findsHand(kind) {
  if (kind === 'sticks') {
    // The fist opens as the armful grows. Twigs give way.
    const bundle = bundleModel(), hand = carryHand('wrap', bundle, 'sticks'), [mitten] = hand.children
    hand.userData.show = count => {
      const size = count < 2 ? 1 : count < 6 ? 5 : 9, key = size + ' sticks'
      // Making bare sticks builds up to nine branch meshes. They are only
      // needed the first time a grip of this size is fitted.
      const grip = gloves[key] ?? gloveFor(key, 'wrap', bundle.userData.bare(size))
      if (mitten.geometry !== grip) {
        mitten.geometry = grip
        joinArm(hand, mitten)
      }
      bundle.userData.show(count)
    }
    return hand
  }
  if (kind === 'clocks') {
    const clock = clockModel(), hand = carryHand('pinch', clock, kind)
    hand.userData.show = clock.userData.show
    return hand
  }
  if (kind === 'leaves') {
    // By the stalks, so that the ribbed blades stand up out of the fingers.
    const posy = new T.Group(), blades = [[0, 0, 0], [.012, -.3, -.003], [-.012, .34, -.006]].map(([x, lean, z], i) => {
      const blade = new T.Mesh(plantainLeaf(), looseMaterial())
      blade.position.set(x * .2, .012, z + .0008)
      blade.rotation.set(0, .3 * i, lean)
      blade.scale.setScalar(1 - .07 * i)
      posy.add(blade)
      return blade
    })
    const hand = carryHand('pinch', posy, kind)
    // The front leaf goes onto the palm. Fan the spare stalks back into
    // their usual places as the fingers come away from the leaf.
    const rests = blades.map(b => ({ at: b.position.clone(), turn: b.quaternion.clone(), size: b.scale.x }))
    let last = 0
    hand.userData.show = (count, placed = 0) => {
      blades.forEach((b, i) => {
        b.visible = i < count
        if (placed === last) return
        const from = rests[i], to = rests[Math.min(i + 1, rests.length - 1)]
        b.position.lerpVectors(from.at, to.at, placed)
        b.quaternion.slerpQuaternions(from.turn, to.turn, placed)
        b.scale.setScalar(from.size + (to.size - from.size) * placed)
        if (i === rests.length - 1) b.position.z -= .003 * placed
      })
      last = placed
    }
    return hand
  }
  if (kind === 'burs') return burrHand()
  const pile = new T.Group()
  const models = (heap[kind] ?? heap.blueberries).map(([x, y, z], i) => {
    const [shape, size] = { berries: [berryGeometry, berrySize], blueberries: [blueberryGeometry, blueSize], raspberries: [raspberryGeometry, raspSize], lingonberries: [lingonberryGeometry, lingonSize] }[kind]
    const model = new T.Mesh(shape(), looseMaterial())
    model.scale.setScalar(size)
    model.position.set(x, y, z)
    model.rotation.set(1.1 + i * 1.7, i * 2.4, .7 * i)
    pile.add(model)
    return model
  })
  const hand = carryHand('cup', pile)
  hand.userData.show = count => models.forEach((model, i) => { model.visible = i < count })
  return hand
}

// Only the index finger curls when the water pistol's pump goes back.
function squeezed({ fingers: [[a, b, c, side], ...rest], thumb }) {
  return [{ fingers: [[a + .26, b + .06, c, side], ...rest], thumb }]
}

// Food in the hand that suits its shape. `userData.lips` is what goes to the
// mouth, and `userData.show` opens the pack and takes the bites.
let ready
export function foodHand(id) {
  const { group: model, hold: [kind, ...sizes], rim, lips, closure, show, piece, pick, crumb, rod, cord, animate } = foodModel(id), { way, portions } = food(id)
  const plate = kind === 'plate', about = { id, kind: kind === 'pinch' ? 'grip' : kind, lips, closure, way, piece, pick, crumb, portions, rod, show, animate }
  // Fit a full pack, but only the rim of a dish. All recipes on the same
  // crockery share a glove, whatever is served on it.
  if (!rim) show(portions, false)
  let hand
  // The end of a rope, with whatever it pulls left behind, a handle, or a whole rope coiled up.
  if (['cord', 'handle', 'coil', 'bar'].includes(kind)) hand = carryHand('fist', cord(), id)
  // A stick in the fist with something at its end.
  else if (kind === 'skewer' || kind === 'rod') hand = carryHand('fist', model, id)
  // On the open hand, or in it.
  else if (kind === 'ball' || kind === 'cup') hand = carryHand([kind, ...sizes], model)
  else if (kind === 'pinch') {
    // The keel of a paper plane, between finger and thumb.
    hand = carryHand('pinch', model, id, [0, -Math.PI / 2, 0])
    hand.children[0].position.set(0, ...sizes)
    joinArm(hand, hand.children[0])
  }
  // A lollipop or a whistle, by its stick or its ring.
  else if (kind === 'stem') hand = carryHand('pinch', model, id)
  else if (way === 'squirt') {
    hand = carryHand('trigger', model)
    about.animate = age => flex(hand.children[0], 'squeeze', squeezed, animate(age))
  }
  else if (id === 'flask-tea') hand = carryHand(['wrap', true], model, id)
  else if (['grip', 'wrap'].includes(kind)) hand = carryHand('wrap', model, id)
  else if (kind === 'fish') {
    // A fish lies across the hand, so the forearm comes straight from behind it.
    hand = carryHand('wrap', model, id)
    hand.userData.elbow.set(.15, -.15, .98)
  }
  else {
    const under = kind === 'under'
    hand = carryHand(under ? kind : plate ? ['edge', true] : 'edge', model, rim ?? id, (plate || under) && [-Math.PI / 2, 0, 0])
    if (rim) show(portions, false)
    about.level = plate && plated(id)
  }
  if (!['skewer', 'grip', 'pinch', 'rod', 'fish', 'cord', 'handle', 'coil', 'bar'].includes(kind)) about.show = (left = portions, eating = false, froth) => {
    // The cup goes back on the flask between drinks.
    show(left, eating || (id !== 'thermos' && left < portions), froth)
    model.visible = left > 0 || way !== 'bite'
  }
  // Food on a stick stands in the hand like a bottle, a whistle lies across it.
  Object.assign(hand.userData, about, kind === 'stem' && { kind: sizes[0] })
  return hand
}

// The strip that comes off a wrapper or a packet. Tins, bottles and jars have none.
export const tears = id => ['wrapper', 'pack'].includes(food(remainder(id))?.kind)

// Use the same fitted gloves for gifts taken straight out of the bag.
function giftGrip({ k, amount, r }, serving) {
  // Offer the little thermos cup on the palm, leaving its rim and sides
  // free for the receiver's ordinary drinking grip.
  if (serving) {
    const { group, show } = foodModel(k)
    const hand = carryHand('serve', group)
    hand.userData.show = show
    return hand
  }
  if (k === 'roubles') {
    const notes = banknotes()
    notes.userData.show(amount)
    return carryHand('edge', notes, k)
  }
  if (isHat(k)) {
    const hat = hatModel(k)
    hat.position.y = -.035
    return carryHand('cup', hat)
  }
  if (isApparel(k)) return apparelHand(k, k === 'helmet' ? r : undefined)
  if (k === 'lens') return binocularHands(false)
  if (k === 'rockets') return rocketHand()
  if (k === 'sparklers') {
    const spark = sparklerModel(), hand = carryHand('fist', spark.stick, 'sparkler')
    hand.userData.show = spark.update
    return hand
  }
  if (k === 'snowball') return carryHand('ball', new T.Mesh(new T.SphereGeometry(.079, 16, 12), new T.MeshLambertMaterial({ color: 0xeef6ff })))
  if (isCan(k)) return sprayHand(k)
  if (isCracker(k)) return crackerHand(k)
  if (isFind(k)) return findsHand(k)
  if (isFood(k)) return foodHand(k)
}

export function teaSteam(hand, strong) {
  const data = hand.userData
  if (!strong && !data.steam) return
  data.steam ??= steamer(data.item, false, 1)
  data.steam(strong ? [{ from: [0, .04, 0], strong, wide: .34 }] : [], flow.time)
}

export function handoffHands(parent, meals, prepare = hand => hand) {
  const kept = new Map(), inPalm = new T.Vector3()
  let last
  const glove = hand => hand.userData.wrists ? hand.children[1] : hand
  return (gift, pose, reduced) => {
    // Remove the previous frame's flight before reusing a grip, even when
    // interrupted by another gesture or an inventory change.
    if (last) last.userData.item.position.copy(inPalm)
    const serving = gift?.k === 'flask-tea' && gift.giving
    const key = serving ? 'pour' : gift?.k === 'helmet' ? 'helmet' + gift.r : gift?.k
    if (last && (!pose || kept.get(key) !== last)) {
      last.visible = false
      if (last.userData.steam) teaSteam(last, 0)
      last.userData.item.visible = true
      letOpen(glove(last), 0)
      last = null
    }
    if (!pose) return
    const { k, amount, r, n = 1, t, dial } = gift
    let hand = kept.get(key)
    if (!hand) {
      const meal = !serving && isFood(k)
      hand = meal && meals[k] || giftGrip(gift, serving)
      if (!hand) return
      if (!hand.parent) parent.add(prepare(hand))
      if (meal) meals[k] = hand
      kept.set(key, hand)
    }
    const { item, show } = hand.userData
    if (k === 'roubles') item.userData.show(amount)
    else if (k === 'sparklers') show(r ?? 0, reduced)
    else if (isCracker(k)) show(0, reduced)
    else if (k === 'clocks') show(fluffLeft(r ?? 2))
    else if (k === 'burs') show(n, !!r)
    else if (isFind(k)) show(n)
    else if (isFood(k)) {
      item.userData.setSlots?.(dial)
      show(r ?? food(k).portions, false, t ?? 0)
    }
    hand.visible = true
    item.visible = pose.holding
    if (k === 'flask-tea') teaSteam(hand, !reduced && pose.holding ? .53 * pose.lift : 0)
    inPalm.copy(item.position)
    letOpen(glove(hand), reduced ? Number(!pose.holding) : pose.open)
    return last = hand
  }
}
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
  const whole = new T.Group(), hand = carryHand('pinch'), { wrist, elbow } = hand.userData, torn = tornStrip()
  hand.scale.x = side
  torn.visible = false
  whole.add(hand, torn)
  hand.userData = {}
  whole.userData = { torn, joint: wrist.multiply(hand.scale), elbow: elbow.multiply(hand.scale) }
  return whole
}

// The right hand round the side of a box that is held up in front.
function sideGrip(item, x, y, key) {
  const whole = new T.Group(), mitten = new T.Mesh(undefined, wool)
  mitten.position.set(x, y, 0)
  mitten.updateMatrix()
  mitten.geometry = gloveFor(key, 'edge', item, mitten.matrix)
  whole.add(mitten)
  joinArm(whole, mitten)
  return whole
}

// The left hand holds a fish by the middle, level and with its nose to the left.
// `wrist` is where the arm joins it.
export function fishHand(id) {
  const hand = foodHand(id), { wrist, elbow, item } = hand.userData, whole = new T.Group(), turned = ({ x, y, z }) => new T.Vector3(-y, -x, z)
  hand.scale.x = -1
  hand.rotation.z = Math.PI / 2
  whole.add(hand)
  whole.userData = { item, wrist: turned(wrist), elbow: turned(elbow) }
  return whole
}

// Camera motion forces an update down the entire hierarchy, even for
// stowed items. These branches are purely visual and always inherit a
// fresh camera transform on the frame they come back into view.
class HandGroup extends T.Group {
  constructor(hands) {
    super()
    // A grip is fitted once, when first taken from a pocket. All the
    // cached poses share this view's hand material from then on.
    this.addEventListener('childadded', ({ child }) => hands.fit(child))
  }
  updateMatrixWorld(force) {
    if (this.visible) super.updateMatrixWorld(force)
  }
}

export function carryView(camera, ball) {
  const tip = new T.Vector3(), sway = carrySway(), pickup = pickupView(camera)
  const sleeve = new T.MeshLambertMaterial({ userData: { held: true } }), forearms = []
  const hands = cameraHands(), group = new HandGroup(hands)
  group.visible = false
  camera.add(group)
  const upperLength = .752, upperStart = .314
  function forearm(parent) {
    const arm = new T.Group()
    // Extend the same taper past the edge on wide, cross-body throws.
    for (const [y, length, top, bottom] of [
      [-.18, .27, .057, .084], [-upperStart - upperLength / 2, upperLength, .084, .114],
    ]) {
      const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, length, 24), sleeve)
      mesh.position.y = y
      forearms.push(mesh)
      arm.add(mesh)
    }
    hands.cuff(arm)
    parent.add(arm)
    return arm
  }
  const arm = forearm(group), upper = arm.children[1]
  function extendSleeve(length) {
    upper.scale.y = length / upperLength
    upper.position.y = -upperStart - length / 2
  }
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
  const other = new HandGroup(hands), helpers = {}, bangers = {}
  other.visible = false
  camera.add(other)
  const leftArm = forearm(other)
  let inLeft
  // A left hand is a right one in a mirror.
  function leftHand(way, item) {
    const whole = new T.Group(), hand = carryHand(way)
    hand.scale.x = -1
    whole.add(hand, item)
    for (const key of ['wrist', 'elbow']) whole.userData[key] = hand.userData[key].multiply(hand.scale)
    other.add(whole)
    return whole
  }
  function helper(kind) {
    if (kind && !helpers[kind]) {
      const lighter = kind === 'owls', item = prop(lighter ? 'lighter' : 'box')
      helpers[kind] = leftHand(lighter ? ['lighter', .03] : ['box', .032, .047, .021, .021], item)
      item.position.y = lighter ? .03 : .021
      if (lighter) item.add(helpers[kind].userData.flame = flame())
    }
    for (const id in helpers) helpers[id].visible = id === kind
    for (const id in snacks) snacks[id].visible = false
    return inLeft = helpers[kind]
  }
  let fist, palm, wand, spark, binoculars, sheet, folded, lastHelmet = 1
  const tins = new Map(), gathered = {}, meals = {}, snacks = {}, papers = {}, clothes = {}
  const make = {
    rocket() { if (!fist) group.add(fist = rocketHand()) },
    sparkler() {
      if (wand) return
      spark = sparklerModel()
      group.add(wand = carryHand('fist', spark.stick, 'sparkler'))
    },
    lens() { if (!binoculars) group.add(binoculars = binocularHands(false)) },
    can(id) {
      if (tins.has(id)) return
      const hand = sprayHand(id)
      hand.userData.item.add(hand.userData.collar = selectorRing())
      tins.set(id, hand)
      group.add(hand)
    },
    cracker(id) { if (!bangers[id]) group.add(bangers[id] = crackerHand(id)) },
    finds(id) {
      if (gathered[id]) return
      group.add(gathered[id] = findsHand(id))
      // The forearm comes from the right, so the open hand points up and left.
      if (!['clocks', 'leaves', 'sticks', 'burs'].includes(id)) gathered[id].rotation.y = .5
    },
    meal(id) { if (!meals[id]) group.add(meals[id] = foodHand(id)) },
    apparel(id, slot) {
      // A helmet that has just been thrown is no longer in the pocket, but
      // it stays in the hand until the arm comes forward.
      if (id === 'helmet') slot = lastHelmet = slot ?? lastHelmet
      const key = apparelKey(id, slot)
      if (!clothes[key]) group.add(clothes[key] = apparelHand(id, slot))
      folded = clothes[key]
    },
    paper(id, s) {
      const cut = paperCut(id)
      if (!papers[cut]) group.add(papers[cut] = carryHand(['edge', cut === 'strip', .0014], paperModel(id, s), 'paper-' + cut))
      sheet = papers[cut]
      const { item } = sheet.userData
      if (item.userData.paper !== id || item.userData.mark !== s.claimMark ||
          id === 'fax' && item.userData.pinnedDate !== s.pinnedDate) printSheet(item, id, s)
    },
    palm() {
      if (palm) return
      palm = carryHand('ball', ball)
      group.add(palm)
    },
  }
  // However far a hand has turned, its forearm comes from below on its own side,
  // as far as the wrist allows.
  const ways = Object.fromEntries(Object.entries({ right: [.46, -.62, .64], side: [.81, -.43, .4], left: [-.48, -.66, .58], reel: [-.8, -.5, .34], low: [-.3, -.84, .46] }).map(([id, way]) => [id, new T.Vector3(...way).normalize()]))
  const handTurn = new T.Quaternion(), mealTurn = new T.Quaternion(), toElbow = new T.Vector3(), elbow = new T.Vector3(), down = new T.Vector3(0, -1, 0), wristBend = .6
  function bendArm(arm, hand, way, most = wristBend, reaching = 0) {
    elbow.copy(hand.userData.elbow).applyQuaternion(hand.quaternion)
    toElbow.copy(ways[way])
    if (reaching) {
      // The hand may be sideways or upside down at contact. Aim back at
      // the shoulder even then, and extend only the far end of the sleeve.
      const wrist = tip.copy(arm.position).multiplyScalar(group.scale.x).applyQuaternion(group.quaternion).add(group.position)
      spot.set(.24, -.31, .09).sub(wrist)
      extendSleeve(Math.max(upperLength, spot.length() / group.scale.x - upperStart))
      toElbow.lerp(spot.normalize(), reaching).normalize()
      most += (Math.PI - most) * reaching
    }
    toElbow.applyQuaternion(handTurn.copy(arm.parent.quaternion).invert())
    const bent = elbow.angleTo(toElbow)
    handTurn.setFromUnitVectors(toElbow, elbow)
    if (bent > most) toElbow.applyQuaternion(mealTurn.identity().slerp(handTurn, 1 - most / bent))
    arm.quaternion.setFromUnitVectors(down, toElbow)
  }
  const euler = new T.Euler(), spot = new T.Vector3(), mouth = new T.Vector3()
  function offset(pose, amount, h, wide) {
    group.position.x += h * wide * pose.x * amount
    group.position.y += h * pose.y * amount
    group.position.z += pose.z * amount
    group.quaternion.premultiply(handTurn.setFromEuler(euler.set(pose.pitch * amount, pose.yaw * amount, pose.roll * amount)))
  }
  const snackTurn = new T.Quaternion().setFromEuler(new T.Euler(.4, .5, .3))
  const present = new T.Quaternion().setFromEuler(new T.Euler(1, -.15, .58))
  // A piece out of the packet, between the finger and thumb of the left hand.
  // The same hand opens a new pack.
  function snackHand(id, make = () => new T.Group(), grip = 'pinch') {
    if (!snacks[id]) {
      const bit = make()
      bit.quaternion.copy(snackTurn)
      bit.position.y = .006
      snacks[id] = leftHand(grip, bit)
      snacks[id].userData.bit = bit
    }
    helper(null)
    inLeft = snacks[id]
    for (const key in snacks) snacks[key].visible = key === id
    return snacks[id].userData.bit
  }
  // Follow the actual top of the pile, including a last pinch of one or
  // two blueberries. The stock changes later, when they reach the mouth.
  const centre = new T.Vector3(), picked = new T.Quaternion()
  function taste(id, count, age, h, wide) {
    const hand = gathered[id], pile = hand.userData.item.children
    const end = Math.min(count, pile.length), n = Math.min(mouthful[id], end)
    const take = .18, reach = smooth(age, 0, take), carry = smooth(age, take, berryBite)
    const down = smooth(age, berryBite + .05, eatTime - .05)
    const pinch = snackHand('pinch ' + id, () => {
      const bit = new T.Group()
      for (let i = 0; i < mouthful[id]; i++) bit.add(pile[i].clone())
      return bit
    })
    const size = group.scale.x
    other.visible = true
    other.scale.setScalar(size)
    pinch.visible = age >= take && age < berryBite
    centre.set(0, 0, 0)
    for (let i = end - n; i < end; i++) centre.add(pile[i].position)
    centre.divideScalar(n || 1)
    picked.multiplyQuaternions(group.quaternion, hand.quaternion)
    spot.copy(centre).multiplyScalar(size).applyQuaternion(picked).add(group.position)
    const arc = 4 * carry * (1 - carry)
    other.position.set(-h * wide * .62, -h * 1.58, -.4).lerp(spot, reach)
    other.position.y += h * .34 * 4 * reach * (1 - reach)
    other.position.lerp(mouth.set(-h * .035, -h * .51, -.2), carry)
    other.position.x -= h * wide * .14 * arc
    other.position.y += h * .32 * arc
    other.position.lerp(mouth.set(-h * wide * .76, -h * 1.63, -.44), down)
    other.rotation.set(-.31 + .56 * carry - .54 * down, .31 - .37 * carry + .27 * down, -.94 + .4 * carry - .18 * down)
    const loose = 1 - smooth(age, .1, take) + .46 * smooth(age, berryBite, berryBite + .12)
    letOpen(inLeft.children[0], .35 * loose)
    if (!pinch.visible) return
    // Start with the same positions and turns in the new hand's frame.
    // As the fingers close the little cluster gathers towards the thumb.
    hand.userData.show(end - n)
    pinch.position.set(0, 0, 0)
    pinch.quaternion.copy(other.quaternion).invert().multiply(picked).slerp(mealTurn.identity(), carry)
    pinch.children.forEach((berry, i) => {
      berry.visible = i < n
      if (!berry.visible) return
      const from = pile[end - n + i]
      berry.position.subVectors(from.position, centre).multiplyScalar(1 - .36 * carry)
      berry.quaternion.copy(from.quaternion)
    })
  }
  // The cassette player hangs from the fist. For another cassette it comes up in front.
  let rummage
  const hung = { at: new T.Vector3(), turn: new T.Quaternion() }, sideways = new T.Quaternion().setFromEuler(new T.Euler(0, 0, -Math.PI / 2)), upright = sideways.clone().invert()
  function choosing(s, h, narrow, size) {
    rummage ??= tapeHands(camera, new HandGroup(hands), { forearm, pinch: leftPinch,
      edge(item) {
        const whole = sideGrip(item, .122, .078, 'side of ' + deckId), sleeve = forearm(whole)
        sleeve.position.copy(whole.userData.wrist)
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
  const pole = { tilt: .42, long: 0, turn: 0, wound: 0, cast: 0, reach: 0 }, aim = new T.Euler(0, 0, 0, 'YXZ'), knob = new T.Vector3()
  function angling(s, hand, h, narrow, size, reduced, now = performance.now() / 1000) {
    const { rod } = hand.userData, { line } = s, { stage, age = 0, force = 0 } = line
    const ice = !!line.ice, to = ice ? iceRodPose(line) : rodPose(line), out = lineOut(stage)
    const reeling = stage === 'playing' || stage === 'back', fishing = !ice && (stage === 'lifting' || stage === 'caught')
    const dt = pole.at == null ? .1 : Math.max(0, Math.min(.1, now - pole.at))
    // Leave a little time to come off the peg before opening up to take the fish.
    // If a fish gets away the same hand keeps winding straight into the return.
    if (reduced || stage === 'caught') pole.reach = Number(reeling)
    else if (reeling) {
      // The last frame of a quiet wait can be well before the strike.
      pole.reach = Math.min(1, pole.reach ? pole.reach + dt / .29 : age / .29)
    } else {
      const away = pole.reach - dt / .25
      pole.reach = Math.max(0, stage === 'lifting' ? Math.min(away, 1 - age / .25) : away)
    }
    const windingHand = reeling || pole.reach > 0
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
    // Draw the butt back as the rod loads, then punch forward and roll
    // the wrist about the shaft as the line pays out.
    const thrust = stage === 'swing' ? -force : stage === 'flying' ? (.55 + .45 * force) * (1 - smooth(age, .14, .48)) : 0
    pole.cast = ice || reduced ? 0 : pole.cast + (thrust - pole.cast) * (1 - Math.exp(-16 * dt))
    // The short one points across, so that its end is over the hole.
    group.position.set(h * camera.aspect * (.56 - .05 * narrow - (ice ? .1 : 0) - .05 * pole.cast),
      h * (-.62 + .2 * narrow - .08 * pole.cast), -.43 - .055 * pole.cast)
    group.quaternion.setFromEuler(aim.set(Math.max(-.15, Math.min(1.5, rise)) - Math.PI / 2, (ice ? .1 + .34 * pole.long : .1) + pole.turn, 0))
    group.rotateY(.18 * pole.cast)
    // The thin end gives towards the float.
    spot.set(line.x, line.level, line.z).applyMatrix4(camera.matrixWorldInverse).sub(group.position).applyQuaternion(handTurn.copy(group.quaternion).invert())
    const nod = ice ? nodOf(stage, age, line.id) : 0
    rod.pose(pole.long, out ? line.bend + .16 * Math.max(0, nod - .3) : stage === 'swing' ? -.12 * force : 0, out ? spot.x : 0, out ? spot.z : -1, nod)
    const speed = stage === 'back' ? 9 : stage === 'playing' && line.winding ? 7 : 0
    if (!reduced) pole.wound += dt * speed * smooth(pole.reach, .8, 1)
    rod.wind(pole.wound)
    // Shape the fish while the float lies still. Keep its landing point
    // attached to the hand even while the fingers are leaving the reel.
    if (!ice && stage === 'waiting' && line.next && age > 1.2) snacks['fish ' + line.next] ??= fishHand(line.next)
    const key = 'fish ' + line.id
    if (fishing) {
      snacks[key] ??= fishHand(line.id)
      if (snacks[key].parent !== other) other.add(snacks[key])
      snacks[key].userData.item.visible = stage === 'caught'
    }
    other.visible = fishing || windingHand
    if (!other.visible) return
    other.scale.setScalar(size)
    const wide = Math.min(1, camera.aspect)
    other.position.set(-h * .6 * wide, -h * 1.65, -.39)
    if (windingHand) {
      snackHand('reel')
      const a = pole.wound, [left, up, front, round] = rod.knob
      knob.set(left, up - round * Math.sin(a), front + round * Math.cos(a)).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
      // Come up on the near side of the reel. At full reach the pinch
      // follows the peg exactly and the wrist flexes with each turn.
      const reach = smooth(pole.reach, 0, 1), arc = 4 * reach * (1 - reach), crank = reduced ? 0 : reach * round
      other.position.lerp(knob, reach)
      other.position.x -= h * wide * .18 * arc
      other.position.y += h * .24 * arc
      other.position.z += .034 * arc
      other.rotation.set(-.2 * reach + 3 * crank * Math.cos(a), .24 + .11 * reach, -.4 - .55 * reach + 2.6 * crank * Math.sin(a))
      letOpen(inLeft.children[0], .38 * (1 - smooth(pole.reach, .67, 1)))
      // From the side, or the sleeve would hide the reel.
      leftWay = ice ? 'low' : 'reel'
    } else {
      helper(null)
      inLeft = snacks[key]
      inLeft.visible = true
      const up = reduced || stage === 'caught' ? 1 : smooth(age, .32, lasts.lifting - .1)
      // Cup the open glove under the fish and close it as the line goes slack.
      const close = reduced || stage === 'caught' ? 1 : smooth(age, lasts.lifting - .17, lasts.lifting)
      letOpen(inLeft.children[0], .64 * (1 - close))
      // It beats its tail now and then, less and less.
      const lively = reduced || stage !== 'caught' ? 0 : Math.exp(-age * .35) * Math.max(0, Math.sin(age * 2.1)) ** 3
      other.position.lerp(spot.set(-h * camera.aspect * (.27 - .06 * narrow), h * (-.34 + .012 * lively * Math.sin(age * 31)), -.5), up)
      other.rotation.set(.16 * up, .24 + .06 * up + .1 * lively * Math.sin(age * 27), -.4 + .47 * up + .05 * lively * Math.sin(age * 23))
    }
  }
  let leftWay = 'left'
  // The rod and the hand under the fish, for the line between them.
  let tackle
  // The fire is paid for on the click. Keep the outermost branch in the
  // bundle until the hand tips it out, then let it fall clear of the wrist.
  let dropped
  const tipWood = new T.Quaternion().setFromEuler(new T.Euler(-1.12, -.12, .76))
  function stoke(count, age, h, narrow, thrown) {
    const hand = gathered.sticks, bundle = hand.userData.item
    const wide = Math.min(1, camera.aspect), size = h * Math.min(2.05, camera.aspect * 2.8)
    const release = .23, t = age - release, busy = age < stokeTime
    const reach = smooth(age, 0, release) * (1 - smooth(age, release + .025, stokeTime))
    const arc = 4 * reach * (1 - reach)
    const at = spot.set(.15 * h * wide, h * (-.62 + .14 * narrow), -.63)
    group.position.set(h * camera.aspect * (.6 - .06 * narrow), h * (-.62 + .17 * narrow), -.43).lerp(at, reach)
    group.position.y += h * (t < 0 ? .16 : .07) * arc
    group.scale.setScalar(size)
    group.rotation.set(-.34, 0, .36)
    group.quaternion.slerp(tipWood, reach - .12 * arc)
    if (thrown >= 0) return 0
    hand.userData.show(count + Number(t < 0))
    if (busy && t >= 0) {
      const stick = bundle.children[Math.min(count, bundle.children.length - 1)]
      if (!dropped) camera.add(dropped = stick.clone())
      dropped.visible = true
      dropped.geometry = stick.geometry
      dropped.scale.setScalar(size)
      dropped.position.copy(stick.position).multiplyScalar(size).applyQuaternion(tipWood).add(at)
      dropped.position.x -= .38 * t * wide
      dropped.position.y -= t * (.88 + 4.905 * t)
      dropped.position.z -= .55 * t
      dropped.quaternion.copy(tipWood).multiply(stick.quaternion)
      dropped.rotateX(-1.6 * t)
      dropped.rotateZ(1.35 * t)
      if (!count) group.position.y -= h * 1.15 * smooth(t, .05, stokeTime - release)
    }
    return (count ? .19 : .7) * smooth(t, -.055, .055) * (1 - smooth(age, .32, stokeTime))
  }
  // A few crumbs fall as a bite comes off.
  let bits
  function prepareCrumbs() {
    if (bits) return
    bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ userData: { held: true } }), 14)
    bits.frustumCulled = false
    bits.visible = false
    camera.add(bits)
  }
  function crumbs(age, h, from, colour) {
    const t = age - .42, there = t > 0 && t < .6
    if (!bits && !there) return
    prepareCrumbs()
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
  // How far back the arm was when it let go, and how long a cracker had left.
  let back = 0, burning = 0
  const ahead = new T.Quaternion(0, Math.SQRT1_2, -Math.SQRT1_2, 0)
  // Flavours share shaders, but each pack has its own printed texture.
  // Include the cut edge and inside of the wrapper, then restore the
  // fresh packs and keep the real meshes for the first bite.
  function* prepareBites(compact = false) {
    prepareCrumbs()
    snackHand('', tornStrip)
    helper(null)
    // One glass bottle covers both sides of the liquid and the glass
    // itself. The plastic bottles also have a transparent printed label.
    for (const id of ['pepsi', 'baikal']) {
      make.meal(id)
      yield
    }
    // The first two cover every ice cream shader without keeping the other
    // packets' geometry and label textures in phone memory.
    const packs = ['fruktovoe', 'leningrad']
    if (!compact) packs.push('lasunka', 'vafli', 'sovcup', 'stakan', 'lakomka', 'kopeek')
    for (const id of packs) {
      make.meal(id)
      const { show, portions } = meals[id].userData
      show(portions - 1, true)
      show(portions, false)
      yield
    }
  }
  // Have everything ready to be taken out, in steps.
  function* furnish() {
    const steps = (kind, ids) => ids.map(id => () => make[kind](id))
    for (const step of [
      ...['rocket', 'sparkler', 'lens', 'palm'].map(kind => make[kind]), ...steps('can', cans.map(({ id }) => id)), ...steps('cracker', crackerIds),
      ...crackerIds.map(id => () => helper(id)), ...steps('finds', findOrder),
      // Drinks, tins and sweets use other materials than the first bites.
      ...steps('meal', ['mishka', 'buratino', 'smetana', 'kruzhka', 'dushes']),
    ]) {
      step()
      yield
    }
  }
  const pass = handoffHands(group, meals)
  let pointing, lowering, tucked, snack
  function draw(s, play, visible, slot, reduced, sleeveFromPoint) {
    // The selected item changes before the old hand has lowered. Only
    // attach a line to a rod that was actually posed this frame.
    tackle = undefined
    snack = false
    hands.dress(slot, s)
    if (upper.scale.y !== 1) extendSleeve(upperLength)
    const rocket = !!s.rocket, sparkler = !!s.sparkler, can = !!s.can, cracker = s.cracker, finds = s.finds, meal = s.food, paper = s.paper
    camera.userData.nozzle = null
    leftWay = 'left'
    const apparel = s.apparel
    const follow = !reduced && !cracker && !finds && !meal && !paper && !apparel && play?.release < swingTime
    other.visible = false
    rummage?.hide()
    if (bits) bits.visible = false
    if (dropped) dropped.visible = false
    const gift = s.handoff, exchange = visible && handoffPose(gift, reduced)
    const returning = exchange && !reduced && gift.age > handoffTime - .09
    if (exchange && !returning) {
      pointing = lowering = null
      pickup.reset()
      sway(s, play, false)
      // Slip whatever was in hand below the frame before lifting a gift.
      if (!reduced && gift.age < .06) {
        tucked ??= group.position.y
        group.position.y = tucked - .65 * smooth(gift.age, 0, .06)
        return
      }
      tucked = undefined
      for (const child of group.children) child.visible = child === arm
      const hand = pass(gift, exchange, reduced)
      group.visible = !!hand
      if (!hand) return
      sleeves(s.worn)
      dressSleeve(sleeve, slot, s, forearms)
      const h = .43 / camera.projectionMatrix.elements[5], { lift, reach, open } = exchange
      const paper = gift.k === 'roubles', tall = gift.k === 'rockets' || hand.userData.way === 'rocket'
      group.scale.setScalar(h * Math.min(paper ? 3.2 : tall ? 2.05 : 2.6, camera.aspect * (paper ? 4.1 : 3.2)))
      group.position.set(h * camera.aspect * (.58 - (paper ? .34 : .46) * reach),
        h * (-.52 - 1.4 * (1 - lift) + .28 * reach - .06 * open), -.42 - .18 * reach)
      group.rotation.set((paper ? .29 : -.08) - .19 * reach - .35 * (1 - lift),
        (paper ? -.42 : .24) * (1 - .8 * reach), .13 * open + (paper ? -.16 : .05) * (1 - reach))
      // Aim towards the other palm. Keep the gesture in view even when
      // another player starts it from the side or the camera looks away.
      if (!reduced && gift.distance != null) {
        const yaw = gift.yaw == null ? 0 : gift.yaw - (s.yaw ?? 0), { depth, arc } = exchange
        meetingPoint(spot, camera, s, gift, 1.31)
        group.rotation.y += .32 * reach * Math.sin(yaw)
        tip.set(handoffEdge(gift, hand) * group.scale.x, 0, 0).applyQuaternion(group.quaternion)
        group.position.lerp(spot.add(tip), reach)
        if (exchange.holding && arc) {
          hand.userData.item.position.add(tip.set(0, arc, -exchange.across * Math.max(0, depth - .74))
            .applyQuaternion(handTurn.copy(group.quaternion).invert()).divideScalar(group.scale.x))
        }
      }
      arm.position.copy(hand.userData.wrist).applyQuaternion(hand.quaternion)
      bendArm(arm, hand, 'right', wristBend + .3 * reach)
      return
    }
    tucked = undefined
    pass()
    // Manual pocket changes share one dip. Take the current grip below
    // the frame before drawing its replacement. A use always takes priority.
    const swap = play?.pickup === 'swap', stow = play?.pickup === 'stow'
    if (!visible || reduced || !(swap || stow) || play.lift >= pickupTime || play.lift < lowering?.age) lowering = null
    if (visible && !reduced && (swap || stow) && play.lift < contactTime) {
      lowering ??= { y: group.position.y }
      lowering.age = play.lift
      if (!group.visible || follow || s.pull || s.fling < Infinity || s.spraying || s.reaching || s.cast || s.crackerLit ||
        s.raised || s.tapesUp || s.mealAge < Infinity || s.eating < eatTime || s.blowing < blowTime ||
        s.stoking < stokeTime || s.strewing < strewTime || s.laying < layTime) lowering.cancelled = true
      if (!lowering.cancelled) {
        const low = group.position.z * 2.4 / camera.projectionMatrix.elements[5]
        group.position.y = T.MathUtils.lerp(lowering.y, Math.min(low, lowering.y), smooth(play.lift, 0, contactTime))
        pointing = null
        sway(s, play, false)
        return
      }
    }
    if (lowering) lowering.age = play.lift
    pickup.reset()
    const bare = !(rocket || sparkler || can || cracker || finds || meal || paper || apparel || s.lens)
    group.visible = visible && (!bare || !!s.snowball || follow)
    if (pole.at != null && (!group.visible || meal !== rodId)) {
      pole.at = undefined
      pole.cast = pole.reach = 0
    }
    if (!group.visible) {
      pointing = null
      sway(s, play, false)
      return
    }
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
    if (sheet) sheet.visible = false
    if (paper) {
      make.paper(paper, s)
      sheet.visible = true
    }
    if (folded) folded.visible = false
    if (apparel) {
      make.apparel(apparel, wearCut(apparel, slot, s))
      folded.visible = true
    }
    sleeves(s.worn)
    if (bare) make.palm()
    if (fist) fist.visible = rocket
    if (wand) wand.visible = sparkler
    if (binoculars) binoculars.visible = !!s.lens
    for (const [id, tin] of tins) tin.visible = s.can === id
    if (palm) palm.visible = bare
    dressSleeve(sleeve, slot, s, forearms)
    // An empty packet, a spent firecracker or a bare stem can still
    // take the hand down independently of the next pickup.
    let lift = 1, loosen = 0
    // Draw the arm back while the button is held, then swing it through. What it
    // held is not counted any more, but it stays in the hand for a moment.
    // A queued throw can wind up once the match has cleared the box.
    const lighting = cracker && s.crackerLit > 0 ? crackerKinds[cracker].fuse - s.crackerLit : Infinity
    const way = throwWay(finds || meal), pull = reduced ? 0 : (s.pull || 0) * smooth(lighting, .23, strikeTime)
    const thrown = reduced ? -1 : s.fling < Infinity ? s.fling : follow ? play.release : cracker && s.crackerThrow < swingTime ? s.crackerThrow : finds === 'burs' && s.burThrow < tossTime ? s.burThrow : -1
    if (thrown < 0) back = pull
    const arms = throwPose(way, back, thrown, s.flung), gone = reduced ? s.fling < Infinity : !arms.holds
    // Keep the grip just above the Jump button on portrait displays.
    const h = .43 / camera.projectionMatrix.elements[5]
    const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, .52, .94)
    if (s.lens) {
      group.scale.setScalar(h * Math.min(3.25, camera.aspect * 3.55))
      group.position.set(h * camera.aspect * (.55 - .13 * narrow), h * (-.45 + .13 * narrow), -.43)
      group.rotation.set(-.76, -.1, .15)
    } else if (sparkler) {
      const extend = reduced ? Number(!!s.reaching) : s.sparkReach || 0
      const scale = Math.min(2.18, camera.aspect * 2.83)
      group.scale.setScalar(h * scale)
      group.rotation.set(-.18 - .23 * extend, 0, .28 + .44 * extend)
      // Keep the burning end under the reticle as the coating burns down.
      const tip = spark.update(s.sparkTime, reduced) * scale
      group.position.set(h * (.62 * camera.aspect * (1 - extend) + Math.sin(.72) * tip * extend),
        h * ((-.66 + .18 * narrow) * (1 - extend) - Math.cos(.72) * Math.cos(.41) * tip * extend),
        -.43 - .079 * extend)
    } else if (can) {
      // Raise the tin towards the line of sight while the paint is flowing.
      const extend = reduced ? Number(!!s.spraying) : s.canReach ?? Number(!!s.spraying)
      const hand = tins.get(s.can).userData
      const adjust = reduced || thrown >= 0 ? 0 : smooth(s.capReach || 0, 0, 1) * (1 - smooth(pull, 0, .25))
      const tap = reduced || !(s.valveAge < valveTime) ? 0 :
        smooth(s.valveAge, 0, .034) * (1 - smooth(s.valveAge, .055, valveTime))
      const dial = reduced ? s.nozzle : s.capDial ?? s.nozzle
      const turn = capTurn * ((dial ?? 1) - 1)
      hand.press(s.spraying, extend, reduced, tap, s.spraying || s.sprayPuff ? 0 : adjust)
      hand.collar.position.y = collarY + hand.nozzleY - nozzle[1] - canGrip
      hand.collar.rotation.y = turn - .42
      group.scale.setScalar(h * Math.min(2.45, camera.aspect * 3.1))
      group.position.set(h * camera.aspect * (.6 - .05 * narrow - .17 * extend), h * (-.6 + .17 * narrow + .1 * extend), -.43 - .1 * extend)
      // A few quick shakes to loosen the paint, in time with the rattle.
      const age = reduced ? 1 : s.canAge ?? 1
      const shake = T.MathUtils.smoothstep(age, .06, .16) * (1 - T.MathUtils.smoothstep(age, .72, .92)) * (1 - extend) * (1 - adjust)
      // The wrist turns just before each reversal of the can.
      const phase = Math.PI * (age - .12) / rattleBeat, beat = Math.cos(phase), lead = Math.sin(phase)
      group.position.x += h * shake * (.017 * lead - .01 * beat)
      group.position.y += h * .055 * shake * beat
      group.position.z += .01 * shake * lead
      group.rotation.set(.1 - .16 * extend + shake * (.11 * beat - .04 * lead),
        .16 + .12 * extend, .13 - .05 * extend + shake * (.06 * beat - .03 * lead))
      if (adjust) {
        // Offer the collar to the other hand. The wrists share the turn
        // while the spray opening stays fixed to the button.
        const up = adjust * (1 - extend), size = group.scale.x
        const wide = Math.min(1, camera.aspect)
        group.position.lerp(spot.set(h * wide * .31, -h * .29, -.32), up)
        group.rotation.x -= .08 * up
        group.rotation.y -= (.45 + .6 * turn) * up
        group.rotation.z += .15 * up
        snackHand('nozzle', undefined, ['pinch', .013])
        other.visible = true
        other.scale.setScalar(size)
        // The pads sit forward of the pinch pose's origin. Rotate
        // their offset around the stem with the collar.
        mealTurn.copy(group.quaternion).multiply(handTurn.setFromEuler(euler.set(0, turn + .39, 0)))
        spot.set(-.021, .005, -.001).applyQuaternion(mealTurn)
        spot.add(tip.set(0, canGrip + hand.collar.position.y, 0).applyQuaternion(group.quaternion))
        spot.multiplyScalar(size).add(group.position)
        const arc = 4 * adjust * (1 - adjust)
        other.position.set(-h * .68 * wide, -h * 1.62, -.4).lerp(spot, adjust)
        other.position.y += h * .35 * arc
        other.position.z += .045 * arc
        other.rotation.set(-.24, .26, -.77)
        other.quaternion.slerp(mealTurn.multiply(handTurn.setFromEuler(euler.set(-.15, 0, -1.39))), adjust)
        letOpen(inLeft.children[0], .38 * (1 - adjust))
      }
    } else if (cracker) {
      const owl = cracker === 'owls', left = s.crackerLit || 0
      const lit = left > 0, since = lit ? reduced ? 1 : lighting : -1
      const away = reduced ? 1 : s.crackerThrow ?? 1
      if (lit) burning = left
      const size = h * Math.min(owl ? 2.35 : 2.8, camera.aspect * 3.1), wide = Math.min(1, camera.aspect)
      const hand = bangers[cracker].userData, whole = helper(cracker)
      const ignition = hand.show(since > .19 ? left : away < swingTime ? burning : 0, reduced)
      // Both hands aim at the same working pose. Sweep the match head up
      // the side of the box, or hold the tip of the fuse above the jet.
      const meet = smooth(since, 0, .145) * (1 - smooth(since, .23, strikeTime))
      const swipe = owl ? 0 : smooth(since, .145, .23)
      const ready = lit ? smooth(since, .23, strikeTime) : +(away < swingTime)
      const turn = mealTurn.setFromEuler(euler.set(-.12, owl ? -.18 : -.31, owl ? .64 : 1.16 + .1 * swipe))
      spot.set(h * wide * (owl ? .16 : .1), -h * .54 + (owl ? 0 : size * .054 * (swipe - .5)), -.43)
      group.scale.setScalar(size)
      group.position.set(h * (camera.aspect * (.53 - .03 * narrow) - .04 * ready), h * (-.56 + .15 * narrow + .05 * ready), -.43).lerp(spot, meet)
      group.rotation.set(-.12, 0, .2)
      group.quaternion.slerp(turn, meet)
      if (away >= swingTime && away < throwTime) lift = smooth(away, swingTime, throwTime)

      // Solve from the actual burning point back to the left grip, even
      // when the hands are scaled down on a portrait screen.
      const up = smooth(since, .012, .145) * (1 - smooth(since, .23, strikeTime))
      const low = lit ? smooth(since, .23, strikeTime) : away < throwTime ? 1 - smooth(away, .2, throwTime) : 0
      const wait = !owl && !narrow
      other.visible = up > 0 || (wait && low < 1)
      other.scale.setScalar(size)
      other.rotation.set(-.1, (owl ? -.14 : -.38) * up, .12 - (owl ? .62 : .05) * up)
      spot.add(ignition.applyQuaternion(turn).multiplyScalar(size))
      if (owl) {
        mouth.set(0, .03 + whole.userData.flame.position.y, 0)
        spot.y -= size * .024
        const press = smooth(since, .047, .11) * (1 - smooth(since, .26, .33))
        if (whole.userData.press !== press) {
          flex(whole.children[0].children[0], 'wheel', strikeWheel, press)
          whole.userData.press = press
        }
        const fire = smooth(since, .092, .145) * (1 - smooth(since, .23, .31))
        whole.userData.flame.visible = fire > 0
        whole.userData.flame.scale.set(.02 * fire, (.042 + .004 * Math.sin(since * 70)) * fire, 1)
      } else mouth.set(.033, .021 + .058 * (swipe - .5), .006)
      spot.sub(mouth.applyQuaternion(other.quaternion).multiplyScalar(size))
      other.position.set(-h * .62 * wide, -h * (wait ? 1.02 + .56 * low : 1.62), -.43).lerp(spot, up)
    } else if (apparel) {
      // Turn the top fold towards the eye. The fingers stay underneath.
      group.scale.setScalar(h * Math.min(apparel === 'rubber' || apparel === 'brim' ? 2.05 : 2.48, camera.aspect * 1.87))
      group.position.set(h * camera.aspect * .68, h * (-.56 + .18 * narrow), -.46)
      group.rotation.set(isHat(apparel) ? .12 : .4, -.47 + .25 * narrow, -.06)
    } else if (paper) {
      group.scale.setScalar(h * Math.min(2.99, camera.aspect * 3.64))
      group.position.set(h * camera.aspect * (.63 - .025 * narrow), h * (-.57 + .15 * narrow), -.43)
      group.rotation.set(.13, -.24, -.09)
    } else if (meal) {
      const { kind, way, lips, closure, show, piece, pick, crumb, portions } = meals[meal].userData, age = s.mealAge ?? Infinity
      const eating = age < mealTime[way], now = reduced || !eating ? Infinity : age, jaw = eating ? .008 * Math.sin(15 * age) : 0
      snack = way === 'bite' && !reduced
      const { raise, tug, chew, dip, carry, away, piece: held, reach, twist, open, froth } = mealPose(way, now, s.mealRound)
      const long = way === 'rocket', size = h * Math.min(long ? 2.15 : 2.45, camera.aspect * (long ? 2.6 : 3.1)), flat = kind === 'plate', side = kind !== 'wrap', wide = Math.min(1, camera.aspect), level = plated(meal) && flat, even = Math.max(.12, Math.min(.85, .14 + .8 * (s.pitch || 0)))
      meals[meal].userData.animate?.(now)
      if (way === 'dial') meals[meal].userData.item.userData.setSlots(s.dial)
      if (way === 'drink') show(remains(s.foodLeft, age), eating && open, froth)
      else show(s.foodLeft, eating && open, s.toasts?.[meal])
      // The last wisps fade as the rim comes up to the eye.
      if (meal === 'flask-tea') teaSteam(meals[meal], reduced ? 0 : .53 * Math.min(1, s.foodLeft) * (1 - raise))
      // The empty bottle or packet goes down before the next one comes up.
      if (!s.foodLeft && !s.foodStays && eating && !reduced) lift *= 1 - T.MathUtils.smoothstep(age, mealTime[way] - .34, mealTime[way])
      group.scale.setScalar(size)
      group.position.set(h * camera.aspect * ((side ? .64 : .6) - .05 * narrow), h * ((flat ? -.52 : side ? -.46 : -.6) + .17 * narrow), -.43)
      group.quaternion.setFromEuler(euler.set(level ? even : flat ? .62 : .1, side ? -.12 : -.3, level ? .2 : side ? .05 : .1))
      if (way === 'strand') {
        meals[meal].userData.item.userData.setActive(s.cast, camera.position, reduced, s.quarryPulse)
        // Brace as the line runs out. A small give at the wrist cushions
        // the launch and the returning catch. The guide follows this pose.
        const brace = reduced ? 0 : smooth(s.cast?.[3] ?? 0, 0, .68)
        const yieldAtWrist = 4 * brace * (1 - brace)
        group.position.x -= h * camera.aspect * .092 * brace
        group.position.y += h * (.085 * brace + .047 * yieldAtWrist)
        group.position.z += .018 * yieldAtWrist - .052 * brace
        group.rotation.x += .09 * yieldAtWrist - .43 * brace
        group.rotation.z += .055 * brace
      } else if (meal === 'home-tea' && s.tea?.spoon < lumpTime && !eating && !reduced) {
        // Keep the cube between finger and thumb until it is over the rim.
        // Drop in the glass's frame so the sugar follows a turn of the wrist.
        const t = s.tea.spoon, release = lumpDrop - .115
        const take = smooth(t, 0, .18), carry = smooth(t, .21, release), back = smooth(t, lumpDrop, lumpTime)
        const centre = smooth(t, .08, release) * (1 - back), drop = Math.max(0, (t - release) / (lumpDrop - release))
        const cube = snackHand('tea sugar', () => morsel('rafinad'))
        group.position.x -= h * .31 * wide * centre
        group.position.y += h * .10 * centre
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(.27, .05, .04)), centre)
        other.visible = true
        other.scale.setScalar(size)
        other.rotation.set(-.35, -.8, -1.2 + .32 * (1 - carry))
        letOpen(inLeft.children[0], .53 * (1 - smooth(t, .14, .22) + smooth(t, release - .02, release + .04)))
        spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
        spot.y += .063 * size
        mouth.set(-h * wide * .55, -h * 1.55, -.48)
        other.position.set(0, 0, -.64).lerp(spot, carry)
        other.position.y += h * .28 * 4 * carry * (1 - carry)
        other.position.lerp(mouth, 1 - take * (1 - back))
        cube.visible = t >= .19 && t < lumpDrop + .014
        cube.position.set(0, .006, 0)
        if (t >= release) {
          spot.y -= .075 * size * drop * drop
          cube.position.copy(spot).sub(other.position).multiplyScalar(1 / size).applyQuaternion(handTurn.copy(other.quaternion).invert())
        }
      } else if (s.strewing < strewTime && !reduced) {
        // A handful out of the packet, and away in a low swing.
        const age = s.strewing, scoop = smooth(age, 0, .17), tilt = scoop * (1 - smooth(age, .3, .62))
        const swing = smooth(age, .19, strewAt + .07), back = smooth(age, .52, strewTime)
        const flick = smooth(age, .31, strewAt + .04) * (1 - back)
        group.position.x -= h * .14 * tilt
        group.position.y += h * .05 * tilt
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(.3, .1, .24)), tilt)
        const handful = snackHand(meal, piece)
        handful.position.set(0, .006, 0)
        handful.quaternion.copy(snackTurn)
        handful.visible = age >= .16 && age < strewAt
        other.visible = true
        other.scale.setScalar(size)
        spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
        other.position.set(-h * .75 * wide, -h * 1.7, -.4).lerp(spot, scoop)
        other.position.y += h * .22 * Math.sin(Math.PI * scoop)
        other.position.lerp(mouth.set(-h * .22 * wide, -h * .5, -.62), swing).lerp(mouth.set(-h * .8 * wide, -h * 1.7, -.42), back)
        other.position.y += h * .1 * Math.sin(Math.PI * swing)
        other.rotation.set(-.2 - .28 * swing - .31 * flick, .25 + .3 * flick, -.95 + .55 * flick)
      } else if (kind === 'rod') {
        angling(s, meals[meal], h, narrow, size, reduced, play.time)
        const { rod, item } = meals[meal].userData
        tackle = { rod: { ...rod, model: item, long: pole.long }, palm: snacks['fish ' + s.line.id]?.userData.item }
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
      } else if (way === 'squirt' || way === 'soap') {
        const pump = way === 'squirt', { from, until } = toyRelease[way]
        const raised = smooth(now, 0, swallow[way]) * (1 - smooth(now, until, mealTime[way]))
        const arc = 4 * raised * (1 - raised)
        if (pump) {
          group.position.set(h * camera.aspect * (.52 - .05 * narrow), h * (-.47 + .15 * narrow), -.47)
          group.rotation.set(.05, .15, .02)
          // Squeeze the handle and let the wrist roll slightly as the pump
          // returns. Keep the barrel pointing along the initial stream.
          const spring = smooth(now, .14, .23) * (1 - smooth(now, .23, .35))
          euler.set(.073, .018, -.055 - .105 * tug + .045 * spring)
        } else {
          // A soft turn of the wrist between breaths, round the ring itself.
          const breath = smooth(now, .26, .51) * (1 - smooth(now, .51, 1))
          euler.set(.075 + .036 * breath, .04 - .07 * breath, .14 - .22 * breath)
        }
        // Pivot at the nozzle or the centre of the film. Once in position
        // the release stays fixed, even as the hand turns or the FOV changes.
        group.quaternion.slerp(mealTurn.setFromEuler(euler), raised)
        spot.copy(lips).multiplyScalar(-size).applyQuaternion(group.quaternion)
        spot.add(mouth.set(from[0], -from[1], -from[2]))
        group.position.lerp(spot, raised)
        group.position.y += h * (pump ? .035 : .12) * arc
        group.position.z -= (pump ? .009 : .034) * arc
      } else if (kind === 'grip') {
        // The paper plane points where you look.
        group.position.set(h * (camera.aspect * (.52 - .05 * narrow) - .05), h * (-.5 + .15 * narrow), -.47)
        group.rotation.set(.3, .42, -.1)
      } else if (way === 'pop') {
        // Its mouth goes up ahead, away from the face. The other hand takes the
        // string from below, pulls it out and keeps it.
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(-.69 - .1 * tug, .52, .36)), raise)
        group.position.lerp(mouth.set(h * .31 * wide, -h * .36, -.5), raise)
        group.position.y += h * .05 * tug
        group.position.z += .035 * tug
        if (reach > 0) {
          const string = snackHand('string', popperString), dt = age - swallow.pop
          string.visible = open || !s.foodLeft
          other.visible = true
          other.scale.setScalar(size)
          letOpen(inLeft.children[0], .22 * (1 - smooth(age, .22, .35)))
          // Follow the actual tab to the instant the cord tears free.
          // The pulling hand then carries on down while the tube kicks up.
          spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
          const yank = smooth(dt, 0, .13), rebound = smooth(dt, .13, .32)
          spot.x -= h * wide * (.21 * yank - .035 * rebound)
          spot.y -= h * (.19 * yank - .09 * rebound + .08 * tug)
          spot.z += .026 * yank - .035 * tug
          other.position.set(-h * .75 * wide, -h * 1.7, -.4).lerp(spot, reach)
          other.rotation.set(-.3, .25, -.85 + .25 * twist - .22 * yank + .12 * rebound)
          if (string.visible) {
            // Keep the tab pinched. The free end swings over and settles.
            const attached = meals[meal].userData.item.getObjectByName('string')
            const swing = smooth(dt, 0, .29)
            string.position.set(0, 0, 0)
            string.scale.y = 1 + .16 * (1 - yank)
            string.quaternion.copy(group.quaternion).multiply(attached.quaternion)
            string.quaternion.slerp(mealTurn.setFromEuler(euler.set(0, 0, 2.76 + .35 * Math.sin(23 * dt) * (1 - rebound))), swing)
            string.quaternion.premultiply(mealTurn.copy(other.quaternion).invert())
          }
        }
      } else if (way === 'fold' && reach > 0) {
        // Bring the book between the hands, brace against the tear, and
        // turn the fold toward the eye. The page leads the pinching hand.
        const pull = 4 * twist * (1 - twist), crease = smooth(age, .54, .78)
        const press = 4 * crease * (1 - crease), reachArc = 4 * reach * (1 - reach)
        group.position.lerp(spot.set(h * wide * (.45 + .1 * narrow + .055 * pull), h * (-.32 - .06 * pull + .045 * press), -.425), reach)
        group.position.y -= h * smooth(age, .84, mealTime.fold)
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(.22 + .08 * pull, .075 - .14 * press, .08 + .08 * pull - .07 * crease)), reach)
        snackHand('', tornStrip).visible = false
        other.visible = true
        other.scale.setScalar(size)
        spot.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
        other.position.set(-h * .75 * wide, -h * 1.55, -.4).lerp(spot, twist > 0 ? 1 : reach)
        if (!twist) {
          other.position.y += h * .32 * reachArc
          other.position.z += .055 * reachArc
        }
        other.rotation.set(-.32 + .28 * twist - .21 * press, .22 - .37 * pull + .23 * crease, -.91 + .3 * twist + .21 * crease)
      } else if (reach > 0 || way === 'bag' && eating && !reduced) {
        // Brace a new pack in front. For a handful or spoonful, keep it
        // there through the handoff and between repeated dips.
        const bag = way === 'bag', opening = age < 0, bit = bag && snackHand(meal, piece)
        const tool = bit && bit.userData.tip, first = bag && !s.mealRound && sealed(meal, s.foodLeft)
        const ready = opening ? twist === 1 : first
        const up = ready ? 1 : opening ? reach : raise
        const brace = opening ? twist * reach : 0, arch = 4 * up * (1 - up)
        group.position.lerp(spot.set(h * wide * (level ? .46 : .36), h * (level ? -.45 : -.39), -.455), up)
        group.position.x += h * wide * .052 * brace
        group.position.y += h * (.075 * arch - .033 * brace + chew * jaw * smooth(age, .82, .99))
        group.quaternion.slerp(mealTurn.setFromEuler(euler.set(level ? even : tool ? .21 : .27, .06 - .16 * brace,
          level ? .16 : .16 + .11 * brace)), up)
        other.visible = true
        other.scale.setScalar(size)
        if (opening) {
          // The fingers turn about the cap, or pull the seam to the left
          // only once the paper comes free. A tin's target includes the handle.
          const paper = tears(meal), peel = smooth(age + openTime, sealBreak, .515), slant = 1.05
          if (closure) {
            // One mesh at a time. During the turn, replace the fixed lid
            // with the same geometry pivoting between finger and thumb.
            const cap = snackHand('bottle cap', () => new T.Mesh(closure.geometry, gloss()), ['pinch', .014])
            cap.visible = closure.lid ? twist > 0 : open
            if (cap.visible) {
              if (closure.lid) closure.lid.visible = false
              cap.geometry = closure.geometry
              cap.rotation.set(0, 0, slant)
              cap.position.copy(closure.centre).negate().applyQuaternion(cap.quaternion)
            }
          } else snackHand('', tornStrip).visible = open && paper
          spot.copy(closure ? closure.at : lips)
          if (tool) spot.add(tip.set(.008, -.052, 0))
          spot.multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
          other.position.set(-h * .75 * wide, -h * 1.7, -.4)
          if (bag && !tool) other.position.lerp(mouth.copy(spot).add(tip.set(-h * wide * .29, h * .15, .02)), peel)
          spot.x -= h * wide * (paper ? .24 : closure ? .14 : .035) * peel
          spot.y += h * (paper ? .085 : .15) * peel
          other.position.lerp(spot, reach)
          const arc = 4 * reach * (1 - reach)
          other.position.y += h * .25 * arc
          other.position.z -= .06 * arc
          other.rotation.set(-.22 + .25 * peel * reach, .25 - (paper ? 0 : brace * 1.19), -.82 + .28 * brace)
          if (closure) {
            // Stay square to the neck until the seal lets go, then turn
            // the top towards us on the way back. Foil peels off.
            const turn = (closure.foil ? .16 : 1.22) * twist
            mealTurn.copy(group.quaternion).multiply(handTurn.setFromEuler(euler.set(.57 * peel, turn - 1.04, -slant - .19 * peel)))
            other.quaternion.slerp(mealTurn, reach)
            letOpen(inLeft.children[0], .43 * (1 - smooth(age + openTime, .09, .25)))
          }
        } else {
          // Scoop with the end of the utensil, then lift it clear of the near
          // rim and level it out at the mouth. Keep the empty handle in hand.
          const scoop = smooth(age, .13, .31) * (1 - smooth(age, .31, .56))
          const arc = 4 * carry * (1 - carry), returning = s.mealRound && age < .3
          const inwards = 4 * dip * (1 - dip), down = 4 * away * (1 - away)
          bit.visible = held || !!tool
          bit.userData.loaded?.(held)
          spot.copy(lips)
          const source = pick?.(s.foodLeft - Number(age < swallow.bag), spot, tip)
          if (tool) {
            spot.x += .017 * scoop
            spot.y -= level ? .064 : .069
          } else if (!source) spot.y -= .014 * scoop
          spot.multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
          other.position.set(-h * .75 * wide, -h * 1.7, -.4)
          if (first && !tool) {
            other.position.copy(lips).multiplyScalar(size).applyQuaternion(group.quaternion).add(group.position)
            other.position.add(mouth.set(-h * wide * .29, h * .15, .02))
          }
          other.position.lerp(spot, dip).lerp(mouth.set(-h * .04, -h * (source ? .435 : .55), -.207), carry)
          other.position.x -= h * wide * ((returning ? .22 : .14) * arc + .08 * inwards)
          other.position.y += h * ((returning ? .18 : source ? .37 : .28) * arc + .26 * inwards)
          other.position.z -= .047 * inwards
          other.position.lerp(mouth.set(-h * .78 * wide, -h * 1.7, -.4), away)
          other.position.x -= h * wide * .12 * down
          other.position.z -= .055 * down
          other.rotation.set(-.22 - .13 * scoop + .48 * carry - .4 * away, .25 - .38 * carry + .15 * arc,
            -.82 + .27 * scoop + .32 * carry - .28 * away)
          if (source) {
            // The fingers close just before the stock changes. Transfer the
            // piece in the same pose so there is never a second copy in view.
            const loosen = (first ? smooth(age, 0, .11) : 1) * (1 - smooth(age, .13, pinchAt)) + smooth(age, .72, .8)
            letOpen(inLeft.children[0], .32 * loosen)
            if (held) {
              source.visible = false
              bit.quaternion.copy(other.quaternion).invert().multiply(group.quaternion).multiply(source.quaternion)
                .slerp(present, smooth(age, .31, .57))
              bit.position.copy(tip).applyQuaternion(handTurn.copy(source.quaternion).invert()).applyQuaternion(bit.quaternion)
            }
          } else if (tool) {
            // The cutlery mesh cancels the usual slant of a sweet. Work
            // backwards from its tip to place the pinching fingers.
            mealTurn.setFromEuler(euler.set(-.27 - 1.08 * carry + .16 * scoop, .06, .48 + .24 * carry))
            bit.quaternion.copy(other.quaternion).invert().multiply(mealTurn)
              .multiply(snackTurn)
            tip.set(0, -tool, 0).applyQuaternion(mealTurn).add(mouth.copy(bit.position).applyQuaternion(other.quaternion))
            other.position.addScaledVector(tip, -size * dip * (1 - away))
          }
        }
      } else if (kind === 'skewer' || raise > 0 || now === 0) {
        const stick = kind === 'skewer', drink = way === 'drink', bite = way === 'bite'
        // Start the first lift where the cap came off, without taking the
        // bottle all the way down to the pocket between opening and drinking.
        if ((drink || bite) && !s.mealRound && age < swallow[way] && sealed(meal, s.foodLeft)) {
          group.position.set(h * wide * .36, -h * .39, -.455)
          group.quaternion.setFromEuler(euler.set(.27, .06, .16))
        }
        if (stick) {
          // Carried upright, and held out over the fire.
          const out = reduced ? Number(!!s.roasting) : s.roastReach || 0
          group.position.set(h * camera.aspect * (.6 - .06 * narrow), h * ((long ? -.82 : -.72) + .18 * narrow), -.43)
          group.quaternion.setFromEuler(euler.set(-.3 - .62 * out, 0, .3 + .16 * out))
          if (out) group.position.lerp(mouth.set(h * .02, -h * .1, -.72).sub(spot.set(0, .34 * size, 0).applyQuaternion(group.quaternion)), out)
        }
        if (raise > 0) {
          // The elbow starts the lift, then the wrist turns. Follow both
          // gulps continuously, pivoting the bottle around the same point.
          const arch = 4 * raise * (1 - raise)
          if (drink) euler.set(1.5 + .42 * (1 - remains(s.foodLeft, age) / portions) + .07 * tug, 0, .06)
          else if (stick) euler.set(.62, 0, .82)
          else if (side) euler.set(flat ? .5 : .12, 1.02, -.12)
          else euler.set(1.32, 0, .1)
          group.quaternion.slerp(mealTurn.setFromEuler(euler), raise - (drink ? .14 : .08) * arch)
          mouth.set(0, h * (drink ? -.42 : stick ? -.3 : -.33), drink ? -.17 : stick ? -.21 : -.2)
          spot.copy(lips)
          if (bite) {
            // The food gets shorter instantly. Let the hand follow the old
            // end until the bite breaks off, then ease to the next one.
            const ends = meals[meal].userData.ends ??= []
            const before = Math.min(portions, s.foodLeft + Number(age >= swallow.bite))
            if (!ends[before]) {
              if (before !== s.foodLeft) show(before, true, s.toasts?.[meal])
              ends[before] = lips.clone()
              if (before !== s.foodLeft) show(s.foodLeft, true, s.toasts?.[meal])
            }
            spot.copy(ends[before]).lerp(lips, smooth(age, .51, .98))
          }
          group.position.lerp(spot.multiplyScalar(-size).applyQuaternion(group.quaternion).add(mouth), raise)
          group.position.x += h * wide * .065 * arch
          group.position.y += h * (drink ? .16 : .12) * arch
          group.position.z -= .035 * arch
          if (bite) {
            // Pull away sideways and down before looking at what is left.
            const pull = tug * smooth(age, swallow.bite, .5)
            group.position.x += h * wide * .085 * pull
            group.position.y += h * (-.11 * pull + 1.5 * chew * jaw * (1 - smooth(age, .9, 1.12)))
            group.quaternion.multiply(mealTurn.setFromEuler(euler.set(.13 * pull, .19 * pull, -.11 * pull)))
            if (crumb) crumbs(age, h, mouth, crumb)
          }
        }
      }
    } else if (finds === 'clocks') {
      const age = s.blowing ?? blowTime, now = reduced ? blowTime : age
      const spent = !s.fluff && now < blowTime
      // Change flowers below the bottom edge, while the stem is out of sight.
      const next = spent && s.clocks > 1 && now >= .94
      const lower = spent ? smooth(now, .7, .94) * (next ? 1 - smooth(now, .94, blowTime) : 1) : 0
      const raise = smooth(now, 0, breathAt) * (1 - smooth(now, breathAt + breathFor + .04, spent ? .94 : blowTime))
      const arc = 4 * raise * (1 - raise)
      const puff = smooth(now, breathAt, breathAt + .12) * (1 - smooth(now, breathAt + breathFor - .12, breathAt + breathFor + .1))
      const clock = gathered.clocks.userData.item
      gathered.clocks.userData.show(next ? 1 : fluffLeft(s.fluff ?? 0, age), s.clocks - Number(next))
      // First meet the simulated seeds at the head of the flower. Let
      // the stalk give under the breath and spring back about the pinch.
      const size = h * Math.min(2.9, camera.aspect * 3.2)
      group.scale.setScalar(size)
      group.rotation.set(-.1 - .14 * raise - .45 * lower, -.18 * arc, .13 - .14 * raise + .095 * arc)
      spot.copy(clock.userData.head.position).multiplyScalar(-size).applyQuaternion(group.quaternion)
      // Seeds start a little below the sight line in world vertical.
      const pitch = s.pitch || 0
      spot.add(mouth.set(0, -puffBelow * Math.cos(pitch), -puffReach - puffBelow * Math.sin(pitch)))
      group.position.set(h * camera.aspect * (.5 - .04 * narrow), h * (-.74 + .17 * narrow), -.43).lerp(spot, raise)
      group.position.y += h * (.14 * arc - 1.15 * lower)
      group.position.z -= .024 * arc
      clock.rotation.set(-.105 * puff, 0, puff ? .024 * puff * Math.sin(now * 43) : 0)
    } else if (finds === 'leaves') {
      const age = s.tended ? layTime : s.laying ?? layTime
      const over = reduced ? 0 : smooth(age, .3, pressAt) * (1 - smooth(age, letGo, letGo + .55))
      gathered.leaves.userData.show(s.leaves, age < pressAt ? 0 : over)
      if (!reduced && !s.leaves && age > letGo) lift *= 1 - smooth(age, letGo + .2, letGo + .6)
      group.scale.setScalar(leafSize(camera))
      group.position.set(h * camera.aspect * (.5 - .04 * narrow), h * (-.74 + .17 * narrow), -.43)
      group.rotation.set(-.1, 0, .13)
      if (over) {
        leafContact(camera, age, spot, mealTurn)
        spot.sub(tip.set(0, .012, .0008).multiplyScalar(group.scale.x).applyQuaternion(mealTurn))
        group.position.lerp(spot, over)
        const arc = 4 * over * (1 - over)
        group.position.y += h * (age < pressAt ? .24 : .13) * arc
        group.position.z += .065 * arc
        group.quaternion.slerp(mealTurn, over + .09 * arc)
      }
    } else if (finds === 'sticks') {
      loosen = stoke(s.sticks, reduced ? stokeTime : s.stoking ?? stokeTime, h, narrow, thrown)
    } else if (finds === 'burs') {
      // On its side, ready to flick. The last one leaves the hand empty.
      gathered.burs.userData.show(s.burs, s.burDry, thrown < 0 ? undefined : thrown)
      if (!s.burs && thrown >= 0) lift *= 1 - smooth(thrown, .2, tossTime)
      group.scale.setScalar(h * Math.min(2.95, camera.aspect * 3.4))
      group.position.set(h * camera.aspect * (.5 - .06 * narrow), h * (-.52 + .16 * narrow), -.43)
      group.rotation.set(0, 0, 0)
    } else if (finds) {
      const age = reduced || s.tasting && s.tasting !== finds ? Infinity : s.eating ?? Infinity
      const present = smooth(age, 0, .18) * (1 - smooth(age, .35, eatTime))
      if (thrown < 0) gathered[finds].userData.show(s[finds])
      const x = camera.aspect * (.56 - .06 * narrow), y = -.53 + .16 * narrow
      group.scale.setScalar(h * Math.min(2.65, camera.aspect * 3.4))
      group.position.set(h * x * (1 - .64 * present), h * (y + .075 * present), -.43 - .018 * present)
      group.rotation.set(.3 + .1 * present, -.24 * present, .06 + .085 * present)
      if (age < eatTime && thrown < 0) {
        taste(finds, s[finds], age, h, Math.min(1, camera.aspect))
        if (!s[finds]) lift *= 1 - smooth(age, .44, eatTime)
      }
    } else {
      const rest = rocket ? .79 + .22 * narrow : .91 + .16 * narrow
      group.scale.setScalar(h * Math.min(rocket ? 2.15 : 2.65, camera.aspect * (rocket ? 2.95 : 3.4)))
      group.position.set(h * camera.aspect * (.56 - .06 * narrow), h * (rest - 1.44), -.43)
      group.rotation.set(0, 0, rocket ? .22 - .08 * narrow : .06)
    }
    // Bring the rim to the other drink. A small cup and a tall bottle
    // need different wrist paths even when the players stand level.
    if (meal && s.raised > .001 && s.offer !== 'five' && meals[meal].userData.way === 'drink') {
      const tap = reduced ? 0 : palPush(s.strikeAge, s.strike)
      const up = reduced ? Number(s.offer === 'clink') : T.MathUtils.lerp(smooth(s.raised, 0, 1), 1, Math.max(0, tap))
      const arc = 4 * up * (1 - up), pitch = T.MathUtils.clamp(s.pitch ?? 0, .16, .48)
      if (meal === 'flask-tea') group.scale.multiplyScalar(1 + .28 * up)
      group.quaternion.slerp(mealTurn.setFromEuler(euler.set(pitch - .08 * tap, -.1 + .16 * tap, .09 + .12 * tap)), up)
      spot.set(h * camera.aspect * .29, -h * .14, -.5)
      if (s.palAim) meetingPoint(tip, camera, s, s.palAim, palHeight(s.palAim, false))
      else tip.set(0, -h * .17, -.65)
      spot.lerp(tip, tap).sub(mouth.copy(meals[meal].userData.lips).applyQuaternion(group.quaternion).multiplyScalar(group.scale.x))
      group.position.lerp(spot, up)
      group.position.y += h * .09 * arc
      group.position.z += .03 * arc
    }
    // The item leaves the hand as the arm comes forward, and the fingers open.
    const shown = s.lens ? binoculars : rocket ? fist : sparkler ? wand : can ? tins.get(s.can) : cracker ? bangers[cracker] : finds ? gathered[finds] : meal ? meals[meal] : paper ? sheet : apparel ? folded : palm
    if (shown?.userData.item) shown.userData.item.visible = way === 'flick' || !gone && (shown !== palm || !!s.snowball || follow) && !(meal && !s.foodLeft && meals[meal].userData.way === 'bite')
    // At point-blank range the simulated ball can burst before the
    // fingers open. Only show the latest throw while it still exists.
    if (shown === palm && follow && play.balls && !s.snowball) {
      ball.visible = play.balls.some(b => !b.remote && b.age < b.held && Math.abs(b.age - thrown) < .00001)
    }
    // A use can start on the same frame as a pickup. Let the action
    // take over by the time the hands meet or the item has to aim.
    const age = swap && lowering && !lowering.cancelled ?
      (play.lift - contactTime) * pickupTime / (pickupTime - contactTime) : play.lift ?? 1
    const data = shown.userData
    const steady = data.level || data.way === 'drink' || data.kind === 'cup' || mouthful[finds]
    const suspended = data.kind === 'handle' || data.kind === 'bar' || data.kind === 'coil'
    const drift = sway(s, play, !reduced && !follow && data.kind !== 'rod', steady, suspended)
    if (paper) {
      const caught = reduced ? 1 : smooth(age, contactTime, .25)
      const glance = reduced || play.pickup !== 'reach' ? 0 : caught * (1 - smooth(age, .42, paperGlance))
      // Bring the print towards the eyes as the wrist turns, then lower
      // it clear of the sightline. The trailing corner lags behind.
      group.position.x -= h * camera.aspect * .08 * glance
      group.position.y += h * .095 * glance
      group.rotation.z += .06 * glance
      data.item.userData.bend?.(reduced ? 1 : caught * (1 + .56 * (1 - smooth(age, .25, .41)) - 3 * (drift?.y || 0)))
    }
    // Steady the load on the way to the lips. Repeated bites and gulps
    // start partway through the action and must not restart the sway.
    let free = 1
    const duration = mealTime[data.way]
    if (s.mealAge < duration) {
      const since = s.mealAge + (sealed(meal, s.foodLeft) ? openTime : 0)
      free = (s.mealRound ? 0 : 1 - smooth(since, 0, .08)) + smooth(s.mealAge, duration - .12, duration)
    } else if (s.eating < eatTime && (!s.tasting || s.tasting === finds)) {
      free = 1 - smooth(s.eating, 0, .12) + smooth(s.eating, eatTime - .16, eatTime)
    } else if (s.crackerLit) {
      free = 1 - smooth(lighting, 0, .12)
    } else if (finds === 'sticks' && s.stoking < stokeTime) {
      free = 1 - smooth(s.stoking, 0, .12) + smooth(s.stoking, stokeTime - .1, stokeTime)
    } else if (finds === 'clocks' && s.blowing < blowTime) {
      free = 1 - smooth(s.blowing, 0, .14) + smooth(s.blowing, blowTime - .16, blowTime)
    } else if (s.strewing < strewTime || s.laying < layTime ||
      s.tapesUp || s.cast || s.binoculars || s.raised || s.spraying || s.reaching) free = 0
    // A quick throw can begin mid-reach. Keep the last wind-up at the
    // handoff, then match the flight's release pose exactly, even on a tap.
    if (reduced) free = 0
    else if (thrown >= 0) {
      const release = leavesAt(way, s.flung)
      free *= release ? 1 - smooth(thrown, 0, release) : 0
    }
    free *= (1 - smooth(back, 0, .27)) * (1 - Math.max(s.canReach || 0, s.sparkReach || 0, s.roastReach || 0))
    const lifting = free && age < pickupTime
    const phase = lifting && play.pickup === 'reach' && !paper ? liftAge(age, pickupWeight(s.lens ? 'lens' : meal, s.foodLeft)) : age
    const entry = lifting && pickupPose(phase, play.pickup, steady)
    const origin = entry && play.pickupOrigin
    if (!entry || age >= contactTime + .025 || !data.frame || play.pickup === 'more') pointing = null
    else if (sleeveFromPoint?.visible) pointing = sleeveFromPoint
    const opening = (pointing || origin) && play.pickup !== 'more' ?
      free * (pointing ? 1 : .72) * (1 - smooth(age, .068, paper ? contactTime : contactTime + .025)) : entry ? free * entry.open : 0
    const swayWeight = drift && free * (play.pickup === 'more' ? 1 : smooth(age, .12, pickupTime))
    // A valve, trigger or flick owns the fingers as soon as it is used.
    const controlled = can || data.way === 'squirt' || way === 'flick'
    if (!controlled || (opening && free === 1) || (arms.open && way !== 'flick')) {
      const right = s.lens ? shown.children[1] : shown
      // Uncurl the pointing hand into the same open pose used by a normal reach.
      if (pointing && age < .068) flex(right.children[0], 'unpoint', () => [loose, pointing.children[0].geometry.userData.pose], 2 - smooth(age, 0, .068))
      else letOpen(right, Math.max(arms.open, opening, loosen))
    }
    if (gone && reduced && way !== 'flick') lift = 0
    const shake = pull > .97 ? .004 * Math.sin(47 * performance.now() / 1000) : 0
    if (shown === palm) snowArm(group, arm, camera, back, thrown, leavesAt('arm', s.flung))
    else {
      group.position.x += h * (arms.x + shake)
      group.position.y += h * arms.y
      group.position.z += arms.z
      if (arms.over && shown.userData.kind === 'ball') group.quaternion.premultiply(handTurn.identity().slerp(ahead, arms.over))
      group.quaternion.premultiply(handTurn.setFromEuler(euler.set(arms.pitch, arms.yaw, arms.roll)))
    }
    // Apply the same movement about the grip to both hands. In particular
    // a fast opening must keep the other fingertips on the cap.
    const rest = free && meal && s.restGrip?.id === meal && !follow && !returning && !s.handoff &&
      age >= pickupTime && s.restGrip
    const together = other.visible && (entry || swayWeight || rest || play.refusal < 1)
    if (together) {
      spot.subVectors(other.position, group.position)
      mealTurn.copy(group.quaternion).invert()
    }
    // It cannot be used here: a short shake, or just a dip with less motion.
    const no = play?.refusal ?? 1
    if (no < 1) {
      group.position.y -= h * .07 * Math.sin(Math.PI * no)
      if (!reduced) {
        group.position.x += h * .05 * Math.sin(no * Math.PI * 5) * (1 - no)
        group.rotation.z += .1 * Math.sin(no * Math.PI * 5) * (1 - no)
      }
    }
    if (entry) {
      offset(entry, free, h, camera.aspect)
      if (origin || pointing) pickup.reach(group, shown, origin, phase, play.pickup, free, pointing)
    }
    if (rest) offset(rest, free, group.scale.x, 1)
    if (swayWeight) offset(drift, swayWeight, h, Math.min(1, camera.aspect))
    if (together) {
      mealTurn.premultiply(group.quaternion)
      other.position.copy(spot).applyQuaternion(mealTurn).add(group.position)
      other.quaternion.premultiply(mealTurn)
    }
    group.position.x -= h * camera.aspect * .12 * (1 - lift)
    group.position.y -= h * .59 * (1 - lift)
    group.rotation.x -= .36 * (1 - lift)
    arm.position.copy(shown.userData.wrist).applyQuaternion(shown.quaternion)
    // The wrist whips over as the arm swings through.
    if (shown !== palm) bendArm(arm, shown, meals[meal]?.userData.kind === 'bar' ? 'side' : 'right', wristBend + .55 * smooth(thrown, 0, .08), pickup.turn)
    if (pointing) pickup.sleeve(group, arm, pointing, age, free)
    if (other.visible) {
      leftArm.position.copy(inLeft.userData.wrist)
      bendArm(leftArm, inLeft, leftWay, can ? 1.03 : wristBend)
    }
    if (meal === deckId && s.tapesUp > 0) choosing(s, h, narrow, h * Math.min(2.45, camera.aspect * 3.1))
    if (returning) group.position.y -= h * 1.4 * (1 - smooth(gift.age, handoffTime - .09, handoffTime))
    if (can) {
      group.updateMatrix()
      camera.userData.nozzle = tip.set(nozzle[0], shown.userData.nozzleY, nozzle[2]).applyMatrix4(group.matrix)
    }
  }
  // Sample the exact instant of release, even between two rendered frames.
  const releasePose = (grip, at) => snowArm(grip, null, camera, back, at, at)
  // Peeling the wrapper can bring up a second hand. Falling crumbs
  // and other things attached to the camera still need the full view.
  const biteHands = () => snack && group.visible ? 1 + Number(other.visible) : 0
  return Object.assign(draw, { furnish, occupied: () => group.visible, biteHands, tackle: () => tackle, prepareBall: make.palm, prepareBites, releasePose })
}
