// Bake orthographic impostors from Poly Haven's CC0 models in a browser.
// The .gltf export uses separate alpha maps for the leaf cards.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export async function bake(base) {
  const tile = 768
  const atlas = document.createElement('canvas')
  atlas.width = tile * 4
  atlas.height = tile * 2
  const ctx = atlas.getContext('2d')
  const gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  gl.setSize(tile * 2, tile * 2)
  gl.shadowMap.enabled = true
  const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 60)
  camera.position.set(0, 0, 8)
  const scene = new T.Scene()
  const sun = new T.DirectionalLight(0xffedc9, 3.05)
  sun.castShadow = true
  sun.position.set(-4, 6, 3)
  Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 1, far: 11 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.002
  sun.shadow.bias = -0.00005
  scene.add(sun, new T.HemisphereLight(0xf3faff, 0xc3b7aa, 1.67))
  let i = 0
  for (const key of ['tree_small_02', 'island_tree_01', 'shrub_01', 'shrub_02', 'shrub_03', 'shrub_04']) {
    const path = base + '/' + key + '/'
    const [{ scene: group }, alpha] = await Promise.all([
      new GLTFLoader().loadAsync(path + 'model.gltf'),
      new T.TextureLoader().loadAsync(path + 'alpha.jpg'),
    ])
    alpha.flipY = false
    alpha.wrapT = alpha.wrapS = T.RepeatWrapping
    const root = group.children[0]
    root.traverse((obj) => {
      if (!obj.isMesh) return
      const m = obj.material
      if (m.transparent || m.alphaTest > 0) {
        m.alphaMap = alpha
        m.transparent = false
        m.alphaTest = 0.41
        m.depthWrite = true
        m.side = T.DoubleSide
      } else m.color.multiplyScalar(1.42)
      obj.castShadow = obj.receiveShadow = true
    })
    let plant = root
    if (key.startsWith('shrub')) {
      plant = new T.Group()
      const count = key === 'shrub_01' ? 6 : key === 'shrub_04' ? 22 : key === 'shrub_02' ? 125 : 40
      let seed = 7924
      const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
      for (let j = 0; j < count; j++) {
        const stem = root.clone()
        const theta = j * 2.4,
          r = Math.sqrt(rand())
        stem.position
          .set(r * Math.sin(theta), 0, r * Math.cos(theta))
          .multiplyScalar(key === 'shrub_01' ? 0.68 : key === 'shrub_02' ? 0.38 : 0.16)
        stem.rotateOnWorldAxis(
          new T.Vector3(Math.cos(theta), 0, -Math.sin(theta)),
          r * (key === 'shrub_02' ? 1 : 0.43),
        )
        stem.rotateOnWorldAxis(new T.Vector3(0, 1, 0), theta)
        stem.scale.multiplyScalar(0.72 + rand() * 0.42)
        plant.add(stem)
      }
    }
    scene.add(plant)
    for (const angle of key.startsWith('shrub') ? [0.31] : [0, 1.73]) {
      plant.rotateY(angle)
      const box = new T.Box3().setFromObject(plant)
      const s = box.getSize(new T.Vector3())
      const width = s.x * 1.023,
        height = s.y * 1.02
      console.log(key, [s.x, s.y, s.z].join(','))
      plant.scale.multiplyScalar(1 / height)
      plant.position
        .copy(new T.Box3().setFromObject(plant).getCenter(new T.Vector3()).sub(plant.position))
        .multiplyScalar(-1)
      camera.left = (-0.5 * width) / height
      camera.right = -camera.left
      camera.updateProjectionMatrix()
      gl.render(scene, camera)
      ctx.drawImage(gl.domElement, (i % 4) * tile, i >= 4 ? tile : 0, tile, tile)
      i++
    }
    scene.remove(plant)
  }
  gl.dispose()
  return atlas.toDataURL('image/png')
}
