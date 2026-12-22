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
  scene.traverse(object => {
    if (!object.visible) set(object, 'visible', true)
    if (object.frustumCulled) set(object, 'frustumCulled', false)
    // Send the full shape, not the shorter list of faces for a distant view.
    if (object.onBeforeShadow !== plain.onBeforeShadow) {
      object.onBeforeShadow()
      set(object, 'onBeforeRender', plain.onBeforeRender)
    }
  })
  renderer.setScissor(0, 0, 1, 1)
  renderer.setScissorTest(true)
  try {
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
  } finally {
    renderer.setScissorTest(false)
    for (const undo of restore.reverse()) undo()
    renderer.shadowMap.needsUpdate = true
  }
}
