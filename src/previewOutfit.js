import * as T from 'three'
import { boneNames } from './bodyShape.js'
import { torchHand } from './busyModel.js'
import { dialId } from './dialPlan.js'
import { wool } from './handWool.js'
import { receiverSnapshot, strappedReceiver } from './packModel.js'
import { heldItem } from './pocket.js'
import { ropeId } from './ropePlan.js'
import { model } from './thingView.js'
import { trailWalker } from './trailWalker.js'

// Draw the same person friends see, standing up even when checking the bag in bed.
// Leave movement, eating, and the phone itself out of this pose.
export function outfit(s, bag, slot) {
  const gear = bag.wornTools(), held = s.food || heldItem(s)
  const pose = {
    x: 0, y: 0, z: 0, yaw: 0, pitch: -.055, depth: 0, crouch: 0,
    pack: bag.pack, helmet: s.helmet, torch: !!(gear.light && s.flashlight), dial: bag.dial,
    lens: s.lens, rocket: s.rocket, sparkler: s.sparkler, sparkTime: s.sparkTime, snowball: s.snowball,
    cracker: s.cracker, can: s.can, finds: s.finds, dry: s.burDry, fluff: s.fluff,
    food: s.food, left: s.foodLeft, toast: Math.round((s.toasts?.[s.food] ?? 0) * 20),
  }
  return { pose, gear, held, slot, coat: bag.layer('coat'), gloves: bag.layer('hands'), gaiters: bag.layer('legs'),
    pair: bag.shoes, padded: s.padded, kerchief: !!bag.kerchief, burs: s.worn, receiver: receiverSnapshot(s, bag) }
}

const brass = 0xe3b269, leather = 0x874a2c
function piece(parent, geometry, color, x, y, z) {
  const part = new T.Mesh(geometry, new T.MeshLambertMaterial({ color }))
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

function strap(parent, y, w, h, color) {
  return piece(parent, new T.CylinderGeometry(w, w, h, 12), color, 0, y, 0)
}

function clothes(walker, { pair, padded, gaiters, gloves, kerchief }) {
  // Only the private copy is recoloured. Skinning keeps the toes and fingers
  // attached even when a held tool has its own articulated glove.
  const { color, skinIndex } = walker.view.body.geometry.attributes
  const glove = new T.Color(0xdb8840)
  const shoe = ({ rubber: 0x51654d, felt: 0xc7a078 })[pair]
  const paint = new T.Color(shoe), was = new T.Color()
  for (let i = 0; (gloves || shoe) && i < color.count; i++) {
    if (gloves && boneNames[skinIndex.getX(i)].startsWith('hand')) color.setXYZ(i, glove.r, glove.g, glove.b)
    if (shoe && was.fromBufferAttribute(color, i).getHex() === 0x6a4a35) color.setXYZ(i, paint.r, paint.g, paint.b)
  }
  for (const { shin, foot } of walker.limbs) {
    if (gaiters) {
      strap(shin, -.144, .089, .215, 0x738665)
      for (const y of [-.059, -.23]) strap(shin, y, .092, .021, brass)
    }
    if (pair === 'rubber') {
      strap(shin, -.304, .087, .191, shoe)
      strap(shin, -.218, .091, .025, 0xffca64)
    } else if (pair === 'felt') {
      strap(shin, -.302, .085, .054, 0xffedcd)
      if (padded) piece(foot, new T.BoxGeometry(.14, .018, .254), 0xa4e9de, 0, -.094, -.048)
    } else if (pair === 'studs') {
      for (const z of [-.12, .02]) {
        piece(foot, new T.BoxGeometry(.15, .025, .046), 0xde7339, 0, -.093, z)
        for (const x of [-.043, .043]) piece(foot, new T.ConeGeometry(.016, .026, 6), 0xb9cccd, x, -.11, z).rotation.z = Math.PI
      }
    }
  }
  if (kerchief) piece(walker.chest, new T.BoxGeometry(.098, .069, .012), 0xf5dbb0, -.11, .28, -.135).rotation.z = .24
}

// Use the real item geometry. Centre on its extents, since the origin of a
// handheld object is often the knuckle rather than the middle of its case.
function accessories(walker, { pose, held, gear, receiver }) {
  const clip = (id, parent, at, size, angle = [0, 0, 0]) => {
    if (!id || id === held) return
    const body = id === 'light' ? torchHand().userData.item : model({ k: id, r: 1, dial: pose.dial })
    const box = new T.Box3().setFromObject(body), node = new T.Group()
    body.position.sub(box.getCenter(new T.Vector3()))
    node.name = id
    node.add(body)
    node.scale.setScalar(size / Math.max(...box.getSize(new T.Vector3()).toArray()))
    node.rotation.set(...angle)
    node.position.set(...at)
    parent.add(node)
  }
  const { chest, limbs: [{ fore }] } = walker
  if (pose.pack && receiver) chest.add(strappedReceiver(receiver))
  if (gear.neck && gear.neck !== held) {
    for (const side of [-1, 1]) piece(chest, new T.BoxGeometry(.013, .193, .015), 0x463832, .076 * side, .451, -.143).rotation.z = -.37 * side
    const lens = gear.neck === 'lens'
    clip(gear.neck, chest, [0, .337, -.184], lens ? .172 : .11, [lens ? -1.4 : 0, 0, -.07])
  }
  if (!pose.torch) clip(gear.light, chest, [-.136, .409, -.132], .148, [-.15, 0, 0])
  if (gear.watch && gear.watch !== held) {
    strap(fore, -.224, .066, .045, 0x2b3038)
    if (gear.watch === dialId) clip(dialId, fore, [-.035, -.225, -.062], .12, [0, Math.PI + .46, 0])
    else {
      piece(fore, new T.BoxGeometry(.086, .064, .023), 0xbfc3bc, 0, -.224, -.065)
      piece(fore, new T.BoxGeometry(.071, .045, .006), 0x231f20, 0, -.224, -.078)
      for (const x of [-.016, .016]) piece(fore, new T.BoxGeometry(.022, .014, .002), 0xffd991, x, -.224, -.082)
    }
  }
  clip(gear.map, chest, [.11, .158, -.159], .169, [0, Math.PI - .32, -.08])
  if (!gear.belt && !gear.hip) return
  strap(chest, -.051, .225, .05, leather).scale.z = .763
  piece(chest, new T.BoxGeometry(.078, .061, .017), brass, 0, -.05, -.17)
  for (const [id, side] of [[gear.hip, -1], [gear.belt, 1]]) {
    clip(id, chest, [.179 * side, -.108, -.146], .236, [id === ropeId ? Math.PI / 2 : 0, -.4 * side, .23 * side])
  }
}

// The town caches geometry, textures and materials. Isolate the preview's
// GPU resources so closing the phone never disposes the world's copies.
function isolate(root, gloves) {
  const copies = new Map()
  function copy(src) {
    if (!src || copies.has(src)) return copies.get(src)
    const next = src.clone()
    if (src.isMaterial) {
      if (src.map) next.map = copy(src.map)
      if (gloves && src === wool) next.color.setHex(0xdb8840)
    }
    copies.set(src, next)
    return next
  }
  root.traverseVisible(o => {
    if (!o.isMesh) return
    o.geometry = copy(o.geometry)
    o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material)
  })
}

export function dressedWalker(kit) {
  const walker = trailWalker(true, false, kit.coat ? 0xb5975a : undefined)
  walker.update(kit.pose, .05, kit.slot, null, true)
  if (kit.burs?.length) walker.wear(kit.burs)
  accessories(walker, kit)
  const { root } = walker
  isolate(root, kit.gloves)
  clothes(walker, kit)
  root.updateMatrixWorld(true)
  return {
    root,
    dispose() {
      root.removeFromParent()
      const assets = new Set([walker.view.skeleton])
      root.traverseVisible(o => {
        if (!o.isMesh) return
        assets.add(o.geometry)
        for (const m of [o.material].flat()) {
          assets.add(m)
          if (m.map) assets.add(m.map)
        }
      })
      for (const asset of assets) asset.dispose()
    },
  }
}
