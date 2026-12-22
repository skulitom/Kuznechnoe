import { Object3D } from 'three'

const { updateMatrixWorld: walk } = Object3D.prototype

// Three visits every object in the scene before each frame to refresh its position.
// Most of the town never moves. Pass over plain fixed objects, unless one is flagged.
export function skipStill(scene) {
  scene.updateMatrixWorld = function (force) {
    if (force || this.matrixAutoUpdate || this.matrixWorldNeedsUpdate) return walk.call(this, force)
    const { children } = this
    for (let i = 0; i < children.length; i++) {
      const child = children[i]
      if (child.matrixAutoUpdate || child.matrixWorldNeedsUpdate || child.children.length || child.updateMatrixWorld !== walk)
        child.updateMatrixWorld()
    }
  }
}
