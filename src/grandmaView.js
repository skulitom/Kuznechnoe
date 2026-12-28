import * as T from 'three'
import { grandmaModel } from './grandmaModel.js'
import { story } from './gameMode.js'

export function grandmaView(scene, reduced, prepare) {
  let model, shadow
  function build() {
    if (model) return model.root
    model = grandmaModel()
    const materials = new Set()
    model.root.traverse(object => {
      if (object.material) materials.add(object.material)
    })
    for (const material of materials) prepare(material)
    shadow = new T.Mesh(new T.CircleGeometry(.29, 20), new T.MeshBasicMaterial({
      color: 0x2e1b12, opacity: .22, transparent: true, depthWrite: false,
    }))
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = .013
    shadow.scale.y = .66
    model.root.add(shadow)
    model.root.visible = false
    scene.add(model.root)
    return model.root
  }
  function show(s, camera) {
    const p = s.grandma
    const inBed = p?.act === 'sleep' && p.progress > .3
    const visible = story() && s.mode === 'walk' && p?.visible &&
      (inBed || Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > .3)
    if (!model && !visible) return
    if (!model) build()
    model.root.visible = !!visible
    if (!visible) return
    shadow.visible = !inBed
    model.root.position.set(p.x, p.y, p.z)
    model.root.rotation.y = p.yaw
    model.pose({ ...p, reduced, tap: p.act === 'spoon' ? s.routine?.tap : 0 })
  }
  return Object.assign(show, { prepare: build })
}
