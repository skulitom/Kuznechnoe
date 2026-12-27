import * as T from 'three'
import { merge, part } from './foodParts.js'
import { story } from './gameMode.js'

// A tiny shower running backwards. Opaque depth-tested puffs keep the effect
// behind walls, and the drops end well below the lowest duty room ceiling.
function weather(scene) {
  const root = new T.Group()
  root.name = 'component shower'
  const puff = (x, y, z, size) => part(new T.SphereGeometry(size, 12, 8).scale(1, .88, .95).translate(x, y, z),
    (_, h) => h < -.015 ? 0x8aa4b1 : h < .018 ? 0xc4d3d1 : 0xfff6dc)
  const cloud = new T.Mesh(merge([
    puff(0, .027, 0, .112), puff(-.11, -.008, -.008, .078), puff(.096, -.005, .012, .092),
    puff(-.042, -.011, .069, .067), puff(.044, -.008, -.065, .075),
  ]), new T.MeshBasicMaterial({ vertexColors: true }))
  const drops = new T.InstancedMesh(new T.SphereGeometry(.008, 6, 5).scale(1, 2.4, 1),
    new T.MeshBasicMaterial({ color: 0x96e8ef }), 13)
  drops.frustumCulled = false
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
  drops.raycast = cloud.raycast = () => {}
  root.add(cloud, drops)
  scene.add(root)
  return { root, cloud, drops }
}

export function localCloud(scene, reduced) {
  let model
  const pose = new T.Matrix4()
  return (s, time) => {
    const p = s.partForecast
    const visible = !!p && story() && s.neural && s.mode === 'walk' && Math.hypot(p.x - s.x, p.z - s.z) < 38
    if (model) model.root.visible = visible
    if (!visible) return
    model ??= weather(scene)
    const { root, cloud, drops } = model
    root.position.set(p.x, p.y, p.z)
    const t = reduced ? 0 : time
    cloud.position.set(.018 * Math.sin(t * 1.3), .53 + .016 * Math.cos(t * 2), 0)
    for (let i = 0; i < drops.count; i++) {
      const u = (i / drops.count + t * (1.05 + i % 3 * .12)) % 1
      const r = .018 + u * .071, a = 2.4 * i
      pose.makeScale(1, .65 + .55 * u, 1).setPosition(r * Math.cos(a), .069 + .39 * u, r * Math.sin(a))
      drops.setMatrixAt(i, pose)
    }
    drops.instanceMatrix.needsUpdate = true
  }
}
