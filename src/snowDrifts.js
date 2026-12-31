import * as T from 'three'
import { powder } from './powder.js'
import { snowHollows } from './snowHollows.js'
export { driftNear, driftFar } from './snowDepth.js'

// Reuse one indexed patch. Its triangles have the same diagonal as the
// height survey. Only the outside skirt depends on the camera position.
export function snowDrifts(scene, depth, grits, shade) {
  const span = 96
  const geometry = new T.PlaneGeometry(span, span, span, span)
  const { position, normal } = geometry.attributes
  const thickness = new T.BufferAttribute(new Float32Array(position.count), 1)
  geometry.setAttribute('thickness', thickness)
  geometry.setAttribute('compression', new T.BufferAttribute(new Float32Array(position.count), 1))
  // The normal pass reads the index each time. Keep its CPU copy on mobile.
  for (const attribute of [position, normal, geometry.index, thickness]) attribute.setUsage(T.DynamicDrawUsage)
  const mesh = new T.Mesh(geometry, powder(grits, shade))
  mesh.renderOrder = -4 // write the banks before the path edges and prints
  mesh.visible = mesh.frustumCulled = false
  mesh.userData.warmForWeather = true
  mesh.receiveShadow = true
  scene.add(mesh)
  let west, north, last, hollows
  const start = x => 8 * Math.round(x / 8) - span / 2
  return (state, eye, play, visitors = []) => {
    depth.weather(state)
    mesh.visible = state.season === 3 && state.mode === 'walk'
    if (!mesh.visible) return hollows?.hide()
    const x = start(eye.x), z = start(eye.z), fresh = Math.round((state.freshSnow || 0) * 255)
    const moved = x !== west || z !== north || last !== fresh
    if (moved) {
      hollows?.restore()
      lay(x, z, fresh)
    }
    if (play || visitors.length) hollows ??= snowHollows(scene, mesh, depth, span)
    hollows?.draw(state, eye, play, visitors, west, north, moved)
  }
  function lay(x, z, fresh) {
    west = x
    north = z
    last = fresh
    for (let j = 0, k = 0; j <= span; j++) for (let i = 0; i <= span; i++, k++) {
      const p = depth.vertex(x + i, z + j)
      const snow = p.bed + p.loose * fresh / 255
      thickness.setX(k, snow)
      position.setXYZ(k, p.x, p.y + snow, p.z)
    }
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    // The pressed squares share this bound and can rise or sink a little.
    geometry.boundingSphere.radius += .5
    position.needsUpdate = thickness.needsUpdate = true
  }
}
