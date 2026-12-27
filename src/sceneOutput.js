import * as T from 'three'
import { story } from './gameMode.js'
import { lightLevel } from './daylight.js'

// Three normally compiles a second program for each material when rendering
// the same landscape into the linear lake reflection. Keep both passes linear
// and apply the usual sRGB transfer only on the way to the display.
// `variant` gives the part of the key that can change while the material is in use.
export function sceneOutput(renderer, prepareLate, variant = () => '') {
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  const screen = { value: true }, sight = { value: 0 }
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
      shader.uniforms.nightSight = sight
      // Lift only the dim parts of the final picture. The lake keeps
      // the original light so reflected details get the lift just once.
      shader.fragmentShader = 'uniform bool toScreen; uniform float nightSight;\n' + shader.fragmentShader.replace(
        '#include <colorspace_fragment>', `
        if (toScreen) {
          if (nightSight > 0.) {
            vec3 rgb = gl_FragColor.rgb;
            float shade = max(0., 1. - 2. * max(rgb.r, max(rgb.g, rgb.b)));
            gl_FragColor.rgb += rgb * vec3(1.3, 2.1, 1.4) * (shade * shade * nightSight);
          }
          gl_FragColor = sRGBTransferOETF(gl_FragColor);
        }`,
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
    // One uniform shared by the initial scene and late arrivals.
    updateSight(state) {
      sight.value = state.nightVision > 0 && state.mode === 'walk' && !state.target && story()
        ? Math.min(1, state.nightVision / 2) * lightLevel(state, { morning: 0, daytime: 0, evening: 0, night: 1, whiteNight: .5 }) : 0
    },
    // Everything in the scene, and whatever joins it later, is also shown to `each`.
    attach(scene, each) {
      also = each
      scene.traverse(visit)
      scene.onBeforeRender = (renderer) => { screen.value = !renderer.getRenderTarget() }
      scene.onAfterRender = () => { screen.value = true }
    },
  }
}
