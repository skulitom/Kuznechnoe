import { Box3, Frustum, Matrix4, Object3D, Vector3 } from 'three'
import { ballInView, batchBox, boxInSight, boxOf, take } from './spatialBatches.js'
import { isOnCard } from './quietShapes.js'

const { updateMatrixWorld: walk } = Object3D.prototype

// Three visits every object in the scene before each frame to refresh its position, and
// works out two matrices for each. Most of the town never moves. Pass over fixed objects,
// and movable ones whose matrix still says where they are.
// Hidden groups, such as the inside of a shop, take turns: one a frame. When one is
// shown, everything in it is refreshed at once. The same goes for a hidden part of a group
// in view.
//
// Even the question whether a thing has moved adds up, with hundreds of single meshes that
// never do. One that has not moved for a while is asked in every eighth frame, and a fixed one
// whether it is flagged. If it moves after all, it is asked in every frame from then on. A group
// rests once everything shown in it does. It may get something new at any time, such as the room
// of a shop. That is no move, so it rests again soon.
// What a fixed thing takes up is looked at again now and then. A layer of copies may be given
// new places, so that one is looked at more often.
const patience = 40, turns = 8, rarely = 64
// Hidden parts of a group take turns too. A group at rest comes by less often.
let turnNow = 0, lap = 0, laps = 32
const napping = new WeakSet()
function stands(object) {
  const { position: p, quaternion: q, scale: s } = object, e = object.matrix.elements
  if (e[12] !== p.x || e[13] !== p.y || e[14] !== p.z || object.pivot) return false
  // The same sums as Matrix4.compose, so that a thing at rest matches to the last bit.
  const { _x: x, _y: y, _z: z, _w: w } = q, x2 = x + x, y2 = y + y, z2 = z + z
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2
  return e[0] === (1 - (yy + zz)) * s.x && e[1] === (xy + wz) * s.x && e[2] === (xz - wy) * s.x &&
    e[4] === (xy - wz) * s.y && e[5] === (1 - (xx + zz)) * s.y && e[6] === (yz + wx) * s.y &&
    e[8] === (xz + wy) * s.z && e[9] === (yz - wx) * s.z && e[10] === (1 - (xx + yy)) * s.z
}
// Returns whether the object or anything shown in it has moved.
function refresh(object, force) {
  let moved = false
  if (object.matrixAutoUpdate && (object.lastParent !== object.parent || !stands(object))) {
    object.lastParent = object.parent
    object.updateMatrix()
  }
  if (object.matrixWorldNeedsUpdate || force) {
    moved = object.matrixWorldNeedsUpdate
    if (object.matrixWorldAutoUpdate) object.matrixWorld.multiplyMatrices(object.parent.matrixWorld, object.matrix)
    object.matrixWorldNeedsUpdate = false
    force = true
  }
  const { children } = object
  for (let i = 0; i < children.length; i++) {
    const child = children[i]
    let whole = force
    if (child.children.length > 0) {
      if (child.visible) whole = napping.delete(child) || force
      else if (napping.has(child)) {
        if (child.id % laps !== lap % laps) continue
        // It may have missed a move of the group.
        whole = true
      } else napping.add(child)
    }
    if (child.updateMatrixWorld === walk) moved = refresh(child, whole) && child.visible || moved
    else {
      child.updateMatrixWorld(whole)
      moved = true
    }
  }
  return moved
}

// The size of the largest side after turning and stretching.
const stretch = e => Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]))
const unmoved = e => e[0] === 1 && e[5] === 1 && e[10] === 1 && e[12] === 0 && e[13] === 0 && e[14] === 0

// The corners of a plain shape, if they are at hand and the ball around it was made from them.
// Others are moved about by their shader or come in many copies. A phone keeps its shapes on
// the graphics card, and it would take far too long to fetch one from there.
// Many houses come to rest together. Until their turn to get a tighter
// box, the sphere already used by Three safely encloses them. Always let
// one large shape through, even if it takes the whole frame's allowance.
const loosely = .01, cornersPerFrame = 32000
let scanned = 0
function cornersOf(mesh) {
  const { geometry } = mesh, { position } = geometry.attributes, { boundingSphere: ball } = geometry
  if (mesh.isInstancedMesh || mesh.isSkinnedMesh || mesh.boundingSphere !== undefined || geometry.isInstancedBufferGeometry || !ball || !position) return null
  if (!geometry.boundingBox) {
    if (position.isInterleavedBufferAttribute || !Object.getOwnPropertyDescriptor(position, 'array')?.value) return null
    if (scanned && scanned + position.count > cornersPerFrame) return null
    scanned += position.count
    geometry.computeBoundingBox()
  }
  const { min, max } = geometry.boundingBox, { center: c } = ball
  return Math.abs(min.x + max.x - 2 * c.x) < loosely && Math.abs(min.y + max.y - 2 * c.y) < loosely && Math.abs(min.z + max.z - 2 * c.z) < loosely &&
    ball.radius <= min.distanceTo(max) / 2 + loosely ? geometry.boundingBox : null
}

// Room for everything that is shown in a group. Returns false if there is something in it that
// has no known extent, or that lights or follows the walker. Hidden parts are noted in `veiled`.
const bounds = new Box3(), part = new Box3(), middle = new Vector3()
// The same room, but as close around each thing as is known.
const snug = new Box3(), corners = new Box3(), hull = new Box3()
function measure(object, veiled) {
  if (!object.visible) {
    veiled.push(object)
    return true
  }
  if (object.updateMatrixWorld !== walk) return false
  const e = object.matrixWorld.elements
  if (object.isMesh) {
    const box = batchBox(object)
    if (!object.frustumCulled) return false
    if (box) {
      if (!unmoved(e)) return false
      bounds.union(box)
      snug.union(box)
    } else {
      const sphere = object.boundingSphere === undefined ? object.geometry.boundingSphere : object.boundingSphere
      if (!sphere || Object.hasOwn(object, 'intersectsFrustum')) return false
      const size = sphere.radius * stretch(e)
      middle.copy(sphere.center).applyMatrix4(object.matrixWorld)
      bounds.union(part.set(middle, middle).expandByScalar(size))
      const own = cornersOf(object)
      snug.union(own ? corners.copy(own).applyMatrix4(object.matrixWorld) : part)
    }
  } else if (!object.isGroup && object.type !== 'Object3D') return false
  for (const child of object.children) if (!measure(child, veiled)) return false
  return true
}

// Then Three asks every object, hidden or not, whether it is in view, one after the other all
// over the memory. Note down in passing which ones are shown and where the resting ones lie.
// With what this returns, a drawing is given only those that can be in view.
//
// Of those that are left Three would ask once more whether they are in view, and whether any of
// their numbers have changed. For a thing at rest that the graphics card has already, both are
// known. It goes straight into the list of what is drawn.
export function skipStill(scene) {
  const asleep = new WeakSet()
  // Side by side with the children: who stood there, for how many frames without a move,
  // and for one that never moves by itself, after how many frames it is looked at again.
  // Going through these is quick. It is each look at a child itself that takes time.
  const known = [], rest = [], fixed = [], flagged = new WeakSet()
  // Where to look up what it takes up: its box if above zero, its sphere below if under zero,
  // nothing at zero. A sphere that has changed is not relied on again. One with a box has its
  // middle there.
  const place = [], balls = [], loose = []
  // The hidden parts of a resting group. As soon as one is shown, the group is asked again.
  // Nothing is noted for a thing that had no children when it came to rest.
  const veiled = []
  // How many children it had when it was last seen.
  const sizes = []
  const shown = []
  // The corners of what may lie behind a hill or a house, six numbers each, and what was last found out.
  const spans = [], behind = []
  let turn = 0, amount = 0, listed = null, all = null

  function keep(i, x, y, z, radius) {
    const at = 4 * i
    if (place[i] < 0 && (balls[at] !== x || balls[at + 1] !== y || balls[at + 2] !== z || balls[at + 3] !== radius)) {
      loose[i] = true
      return 0
    }
    balls[at] = x; balls[at + 1] = y; balls[at + 2] = z; balls[at + 3] = radius
    return -1
  }
  // Leave some room for what sways in the wind.
  const sway = .3
  function span(i, { min, max }) {
    const at = 6 * i, high = max.y + sway
    if (spans[at] === min.x && spans[at + 1] === min.y && spans[at + 2] === min.z && spans[at + 3] === max.x && spans[at + 4] === high && spans[at + 5] === max.z) return
    spans[at] = min.x; spans[at + 1] = min.y; spans[at + 2] = min.z
    spans[at + 3] = max.x; spans[at + 4] = high; spans[at + 5] = max.z
    // It has moved, perhaps out of hiding.
    behind[i] = 0
  }
  // Behind a hill or a house, as far as the land knows. Each thing is asked once for each place of the walker.
  function covered(land, revision, child, i) {
    if (place[i] > 0) hull.copy(boxOf(place[i]))
    else hull.min.fromArray(spans, 6 * i), hull.max.fromArray(spans, 6 * i + 3)
    const hidden = land.hidden(hull, child)
    behind[i] = hidden ? -revision : revision
    return hidden
  }
  function find(child, i) {
    if (!child.isMesh || !child.frustumCulled) return 0
    const e = child.matrixWorld.elements
    const sphere = child.boundingSphere === undefined ? child.geometry.boundingSphere : child.boundingSphere
    if (!sphere) return 0
    const { x, y, z } = sphere.center
    if (child.boxAt) {
      if (place[i] !== child.boxAt) behind[i] = 0
      balls[4 * i] = x; balls[4 * i + 1] = y; balls[4 * i + 2] = z
      return unmoved(e) ? child.boxAt : 0
    }
    if (loose[i] || Object.hasOwn(child, 'intersectsFrustum')) return 0
    const own = cornersOf(child)
    span(i, own ? corners.copy(own).applyMatrix4(child.matrixWorld)
      : corners.set(middle.copy(sphere.center).applyMatrix4(child.matrixWorld), middle).expandByScalar(sphere.radius * stretch(e)))
    // Three adds these up in another order. Leave room for the last digit.
    return keep(i, e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14],
      sphere.radius * stretch(e) + .01)
  }
  function findGroup(group, i) {
    bounds.makeEmpty()
    snug.makeEmpty()
    if (!measure(group, veiled[i] = [])) {
      rest[i] = 0
      return 0
    }
    if (loose[i] || bounds.isEmpty()) return 0
    span(i, snug)
    bounds.getCenter(middle)
    return keep(i, middle.x, middle.y, middle.z, middle.distanceTo(bounds.max) + .01)
  }
  function unveiled(i) {
    // It has been given its first children since. They have yet to be put in place and measured.
    if (!veiled[i]) return true
    for (const part of veiled[i]) if (part.visible) return true
    return false
  }

  scene.updateMatrixWorld = function (force) {
    putBack()
    listed = null
    if (force || this.matrixAutoUpdate || this.matrixWorldNeedsUpdate) return walk.call(this, force)
    const { children } = this
    let hidden = 0
    amount = 0
    scanned = 0
    turnNow++
    for (let i = 0; i < children.length; i++) {
      const child = children[i], due = i + turnNow
      if (known[i] !== child) {
        known[i] = child
        rest[i] = place[i] = behind[i] = 0
        fixed[i] = sizes[i] = 0
        loose[i] = false
        veiled[i] = null
        for (let k = 4 * i; k < 4 * i + 4; k++) balls[k] = 0
      } else if (due % fixed[i] && (due % turns || !child.matrixWorldNeedsUpdate)) {
        // Whether it is hidden is asked later, if it is in view at all.
        shown[amount++] = i
        continue
      }
      const group = child.children.length > 0, plain = child.updateMatrixWorld === walk, { visible } = child
      if (visible) shown[amount++] = i
      fixed[i] = 0
      if (!group && plain && !child.matrixAutoUpdate) {
        if (child.matrixWorldNeedsUpdate) {
          // Everything is flagged when it is made.
          if (rest[i]) flagged.add(child)
          refresh(child, false)
          place[i] = 0
        }
        rest[i] = 1
        place[i] = find(child, i)
        fixed[i] = flagged.has(child) ? 1 : place[i] > 0 || (place[i] < 0 && !child.isInstancedMesh) ? rarely : turns
      } else if (visible || !group) {
        if (sizes[i] !== child.children.length) {
          sizes[i] = child.children.length
          // Whatever is new in it has yet to be put in place and measured.
          if (rest[i] > 0) rest[i] = place[i] = 0
        }
        // Lights, and whatever is drawn wherever the eye is, always answer. So does a hidden
        // thing: it has to be in place when it appears.
        if (rest[i] > patience && visible && !child.matrixWorldNeedsUpdate) {
          if (group ? unveiled(i) : !child.isMesh || !child.frustumCulled) rest[i] = place[i] = 0
          else if (due % turns) continue
        }
        const woken = group && asleep.delete(child)
        if (!plain) {
          child.updateMatrixWorld(woken)
          continue
        }
        const resting = rest[i] > patience
        lap = resting ? Math.floor(turnNow / turns) : turnNow
        laps = resting ? 32 / turns : 32
        const moved = refresh(child, woken)
        // Start measuring resting groups on the same staggered turns as later checks.
        if (moved && rest[i] > 0) rest[i] = -Infinity
        else if (!visible) rest[i] = Math.min(rest[i], 1)
        else if (rest[i] !== patience || !(due % turns)) rest[i]++
        if (!group) veiled[i] = null
        place[i] = rest[i] <= patience ? 0 : group ? findGroup(child, i) : find(child, i)
      } else {
        rest[i] = Math.min(rest[i], 0)
        place[i] = 0
        lap = turnNow
        laps = 32
        if (hidden++ === turn || !asleep.has(child) || child.matrixWorldNeedsUpdate) {
          asleep.add(child)
          child.updateMatrixWorld()
        }
      }
    }
    turn = turn + 1 < hidden ? turn + 1 : 0
    listed = children
  }

  function putBack() {
    if (all) scene.children = all
    all = null
  }
  // `land` knows what lies behind a hill or a house.
  return ({ renderLists }, land) => {
    const { onBeforeRender: before, onAfterRender: after } = scene, { get } = renderLists
    const frustum = new Frustum(), view = new Matrix4(), near = [], straight = [], taught = new WeakSet()
    let eye
    // Three fills its list from the children of the scene. Then it is the turn of those at rest.
    function add(list) {
      const { elements: e } = view
      for (const i of straight) {
        const child = listed[i], { geometry, material } = child, at = 4 * i
        // As far away as Three would find the middle of it.
        if (material.visible) list.push(child, geometry, material, 0, e[2] * balls[at] + e[6] * balls[at + 1] + e[10] * balls[at + 2] + e[14], null, eye)
      }
      straight.length = 0
    }
    // The walking view alone can be sealed in by the room. Filter its
    // finished list, including nested meshes, without hiding shadow casters.
    function omit(items, scenery) {
      let n = 0
      for (const item of items) if (!scenery.has(item.object)) items[n++] = item
      items.length = n
    }
    renderLists.get = (...rest) => {
      const list = get(...rest), { finish } = list
      if (!taught.has(list)) list.finish = () => {
        add(list)
        // Three finishes the eye's list before traversing the scene for
        // the sun. Restore the full town here, including offscreen casters.
        if (rest[0] === scene) putBack()
        const scenery = rest[0] === scene && land?.hiddenScenery?.(eye)
        if (scenery) {
          omit(list.opaque, scenery)
          omit(list.transmissive, scenery)
          omit(list.transparent, scenery)
        }
        finish()
      }
      taught.add(list)
      return list
    }
    const ready = child => !child.isSkinnedMesh && !child.children.length && !Array.isArray(child.material) && isOnCard(child)
    scene.onBeforeRender = function (renderer, ...rest) {
      before.call(this, renderer, ...rest)
      const camera = eye = rest[1], { children } = this
      straight.length = 0
      if (children !== listed || !this.matrixWorldAutoUpdate) return
      // A context restore replaces the lists and their finish hook.
      const known = renderer.renderLists === renderLists, { shadowMap } = renderer
      if ((!known || !get) && shadowMap.enabled && (shadowMap.autoUpdate || shadowMap.needsUpdate)) return
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      take(frustum.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth))
      const revision = land?.revision ?? 0
      let count = 0
      for (let n = 0; n < amount; n++) {
        const i = shown[n], at = place[i], checkLand = revision && at !== 0
        // Turning cannot uncover a resting shape behind a hill. Skip even
        // its frustum test until the eye or the shape changes places.
        if (checkLand && behind[i] === -revision) continue
        if (!(at > 0 ? boxInSight(at) : at === 0 || ballInView(balls, 4 * i)) || !children[i].visible) continue
        const child = children[i]
        if (checkLand && behind[i] !== revision && covered(land, revision, child, i)) continue
        if (at === 0 || !known || !ready(child)) near[count++] = child
        else if (child.layers.test(camera.layers)) straight.push(i)
      }
      near.length = count
      all = children
      this.children = near
    }
    // By the time a mirror draws the scene again, the drawing around it has long gone through its list.
    scene.onAfterRender = function (...rest) {
      putBack()
      after.call(this, ...rest)
    }
  }
}

// The camera carries everything that can be held in a hand, nearly all of it hidden.
// It moves every frame, so whatever comes into view is refreshed with it.
export function skipHidden(camera) {
  const update = camera.updateMatrixWorld, shown = []
  let turn = 0
  camera.updateMatrixWorld = function (force) {
    if (force) return update.call(this, force)
    const all = this.children
    let hidden = 0
    shown.length = 0
    for (let i = 0; i < all.length; i++) if (all[i].visible || hidden++ === turn) shown.push(all[i])
    turn = turn + 1 < hidden ? turn + 1 : 0
    this.children = shown
    update.call(this, force)
    this.children = all
  }
}

// Smoke, paper scraps and powder snow wait with no copies in them, and are never culled
// because they turn up anywhere. Leave them out until there is something to draw.
export function skipEmpty(object) {
  if (!object.isInstancedMesh || object.frustumCulled) return
  object.frustumCulled = true
  object.intersectsFrustum = () => object.count > 0
}
