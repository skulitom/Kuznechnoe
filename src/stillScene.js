import { Object3D } from 'three'

const { updateMatrixWorld: walk } = Object3D.prototype

// Three visits every object in the scene before each frame to refresh its position, and
// works out two matrices for each. Most of the town never moves. Pass over fixed objects,
// unless one is flagged, and movable ones whose matrix still says where they are.
// Hidden groups, such as the inside of a shop, take turns: one a frame. When one is
// shown, everything in it is refreshed at once.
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
function refresh(object, force) {
  if (object.matrixAutoUpdate && (object.lastParent !== object.parent || !stands(object))) {
    object.lastParent = object.parent
    object.updateMatrix()
  }
  if (object.matrixWorldNeedsUpdate || force) {
    if (object.matrixWorldAutoUpdate) object.matrixWorld.multiplyMatrices(object.parent.matrixWorld, object.matrix)
    object.matrixWorldNeedsUpdate = false
    force = true
  }
  const { children } = object
  for (let i = 0; i < children.length; i++) {
    const child = children[i]
    if (child.updateMatrixWorld === walk) refresh(child, force)
    else child.updateMatrixWorld(force)
  }
}
export function skipStill(scene) {
  const asleep = new WeakSet()
  let turn = 0
  scene.updateMatrixWorld = function (force) {
    if (force || this.matrixAutoUpdate || this.matrixWorldNeedsUpdate) return walk.call(this, force)
    const { children } = this
    let hidden = 0
    for (let i = 0; i < children.length; i++) {
      const child = children[i], group = child.children.length > 0
      if (child.visible || !group) {
        const woken = group && asleep.delete(child)
        if (child.updateMatrixWorld === walk) refresh(child, woken)
        else child.updateMatrixWorld(woken)
      } else if (hidden++ === turn || !asleep.has(child) || child.matrixWorldNeedsUpdate) {
        asleep.add(child)
        child.updateMatrixWorld()
      }
    }
    turn = turn + 1 < hidden ? turn + 1 : 0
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
