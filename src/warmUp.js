import { Object3D } from 'three'

const plain = Object3D.prototype

// Programs are compiled side by side in the background. Asking for a result
// too early holds up the page, so wait until every one of them is finished.
export async function programsReady(renderer) {
  let left = renderer.info.programs
  while ((left = left.filter(program => !program.isReady())).length)
    await new Promise(resolve => setTimeout(resolve, 10))
  for (const program of renderer.info.programs) {
    program.getUniforms()
    program.getAttributes()
  }
}

// A surface is sent to the graphics card when it first comes into view, and
// the walk stops while that happens. Draw everything once behind the loading
// screen instead, including rooms and seasonal things that are still hidden.
// One pixel is enough.
export function drawEverything(renderer, scene, camera) {
  const restore = []
  function set(object, key, value) {
    const own = Object.hasOwn(object, key), before = object[key]
    object[key] = value
    restore.push(() => { if (own) object[key] = before; else delete object[key] })
  }
  function prepare(object) {
    if (!object.visible) set(object, 'visible', true)
    if (object.frustumCulled) set(object, 'frustumCulled', false)
    // Select the close-up buffers once. Don't let the sun reset the counts
    // again between preparation and the first colour pass.
    if (object.onBeforeShadow !== plain.onBeforeShadow) {
      object.onBeforeShadow()
      set(object, 'onBeforeShadow', plain.onBeforeShadow)
      set(object, 'onBeforeRender', plain.onBeforeRender)
    }
    // Scissoring limits fragments, but still transforms every vertex.
    // Three uploads the entire buffer even for one triangle of one copy.
    // Leave grouped geometry alone so every material gets a turn.
    const g = object.geometry
    if (!g) return
    if (object.isInstancedMesh && object.count > 1) set(object, 'count', 1)
    if (g.isInstancedBufferGeometry && g.instanceCount > 1) set(g, 'instanceCount', 1)
    if (object.isMesh && !g.groups.length && g.drawRange.count > 3) set(g.drawRange, 'count', 3)
  }
  try {
    scene.traverse(prepare)
    renderer.setScissor(0, 0, 1, 1)
    renderer.setScissorTest(true)
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
  } finally {
    renderer.setScissorTest(false)
    for (const undo of restore.reverse()) undo()
    renderer.shadowMap.needsUpdate = true
  }
}
