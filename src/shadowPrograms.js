import * as T from 'three'
import { programKind } from './warmUp.js'

// The colour pass doesn't compile the depth programs. A different sun
// angle can bring entire stands of young trees into the shadow map for
// the first time. Queue one example of each before the first render.
const facing = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide }
export function compileShadows(renderer, scene, sun, seen) {
  const plain = new T.MeshDepthMaterial(), samples = []
  scene.traverse(mesh => {
    if (!mesh.castShadow || !mesh.geometry) return
    for (const material of [mesh.material].flat()) {
      const depth = mesh.customDepthMaterial ?? plain, side = material.shadowSide ?? facing[material.side]
      const { map, alphaMap } = material, alphaTest = material.alphaToCoverage ? .5 : material.alphaTest
      // A face and its rigid body share the same attributes. The depth
      // shader for the face also needs the moving vertices.
      const key = [mesh.customDepthMaterial?.uuid, side, alphaTest > 0, !!map, map?.channel, alphaMap?.channel,
        programKind(mesh), Object.keys(mesh.geometry.attributes).sort()].join()
      if (seen.has(key)) continue
      seen.add(key)
      // Three gives the depth material these settings of the surface when it draws the shadow.
      const sample = Object.assign(depth.clone(), { side, map, alphaMap, alphaTest })
      sample.onBeforeCompile = depth.onBeforeCompile
      sample.customProgramCacheKey = depth.customProgramCacheKey
      samples.push(Object.create(mesh, { material: { value: sample } }))
    }
  })
  if (!samples.length) return
  // Three draws shadows before setting up lights. Seed the real scene's light
  // counts so the very first shadow pass and later sun angles use the same
  // programs. Depth is drawn without fog, even when the town has fog.
  const fog = scene.fog
  scene.fog = null
  try {
    renderer.compile({ traverse: see => samples.forEach(see), traverseVisible() {} }, sun.shadow.camera, scene)
  } finally {
    scene.fog = fog
  }
}
