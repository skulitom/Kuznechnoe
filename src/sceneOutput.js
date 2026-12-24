import * as T from 'three'

// Three normally compiles a second program for each material when rendering
// the same landscape into the linear lake reflection. Keep both passes linear
// and apply the usual sRGB transfer only on the way to the display.
// `variant` gives the part of the key that can change while the material is in use.
export function sceneOutput(renderer, prepareLate, variant = () => '') {
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  const screen = { value: true }
  const prepared = new WeakSet()
  function prepare(material) {
    if (!material || prepared.has(material)) return
    prepared.add(material)
    // Rooms furnished on approach and food out of the bag missed the first pass
    // for the flashlight and the light of the hour.
    if (material.userData.cabin || material.userData.late) prepareLate?.(material)
    // Three draws the back and the front of anything see-through apart, and works out its
    // program twice a frame to do so. A thin sheet, such as a fence, a sign or a painted
    // line, has nothing behind its front to sort. A glass or a bottle in the hand does.
    if (material.transparent && !material.userData.late && material.side === T.DoubleSide && (!material.depthWrite || material.alphaTest)) material.forceSinglePass = true
    const before = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-scene-output' + variant(material)
    material.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer)
      shader.uniforms.toScreen = screen
      shader.fragmentShader = 'uniform bool toScreen;\n' + shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        'if (toScreen) gl_FragColor = sRGBTransferOETF(gl_FragColor);',
      )
    }
  }
  function added(event) {
    event.child.traverse(visit)
  }
  let also
  function visit(object) {
    also?.(object)
    if (Array.isArray(object.material)) object.material.forEach(prepare)
    else prepare(object.material)
    // Visitors, hands and nearby interior details can be attached after load.
    if (object.isScene || object.isGroup || object.isCamera || object.children.length) {
      object.addEventListener('childadded', added)
    }
  }
  return {
    prepare,
    // Everything in the scene, and whatever joins it later, is also shown to `each`.
    attach(scene, each) {
      also = each
      scene.traverse(visit)
      scene.onBeforeRender = (renderer) => { screen.value = !renderer.getRenderTarget() }
      scene.onAfterRender = () => { screen.value = true }
    },
  }
}
