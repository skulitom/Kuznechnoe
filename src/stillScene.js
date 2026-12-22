import { Object3D } from 'three'

const { updateMatrixWorld: walk } = Object3D.prototype

// Three visits every object in the scene before each frame to refresh its position.
// Most of the town never moves. Pass over plain fixed objects, unless one is flagged,
// and plain movable ones that have not moved since the last frame.
// Hidden groups, such as the inside of a shop, take turns: one a frame. When one is
// shown, everything in it is refreshed at once.
export function skipStill(scene) {
  const asleep = new WeakSet()
  const seen = []
  let turn = 0
  let poses = new Float64Array(0)
  function moved(object, i) {
    const { position: p, quaternion: q, scale: s } = object
    if (10 * i >= poses.length) {
      const longer = new Float64Array(20 * i + 640)
      longer.set(poses)
      poses = longer
    }
    const o = 10 * i
    if (seen[i] === object &&
      poses[o] === p.x && poses[o + 1] === p.y && poses[o + 2] === p.z &&
      poses[o + 3] === q.x && poses[o + 4] === q.y && poses[o + 5] === q.z && poses[o + 6] === q.w &&
      poses[o + 7] === s.x && poses[o + 8] === s.y && poses[o + 9] === s.z) return false
    seen[i] = object
    p.toArray(poses, o)
    q.toArray(poses, o + 3)
    s.toArray(poses, o + 7)
    return true
  }
  scene.updateMatrixWorld = function (force) {
    if (force || this.matrixAutoUpdate || this.matrixWorldNeedsUpdate) {
      seen.length = 0
      return walk.call(this, force)
    }
    const { children } = this
    let hidden = 0
    for (let i = 0; i < children.length; i++) {
      const child = children[i]
      if (child.children.length) {
        if (!child.visible) {
          if (hidden++ !== turn && asleep.has(child) && !child.matrixWorldNeedsUpdate) continue
          asleep.add(child)
          child.updateMatrixWorld()
        } else child.updateMatrixWorld(asleep.delete(child))
      } else if (child.updateMatrixWorld !== walk || child.matrixWorldNeedsUpdate ||
        child.matrixAutoUpdate && moved(child, i)) child.updateMatrixWorld()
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
