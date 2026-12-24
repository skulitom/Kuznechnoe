import { beam } from './atmosphere.js'
import { roomLevel } from './powerCut.js'

// The shops and the station hall are lit the same at every hour, so their programs know nothing
// of lamps. Only a power cut darkens them, and then a flashlight has to shine in there too. That
// takes other programs, which are prepared when the first storm gathers and cost nothing before.
export const lamplit = group => {
  group.userData.lamplit = true
  return group
}
function inside(object) {
  let o = object
  while (o && o.userData.lamplit === undefined) o = o.parent
  return !!o?.userData.lamplit
}

export function roomLamps(flashlight) {
  const wired = new WeakSet(), level = { value: 1 }
  let gathered = false
  function wire(material) {
    if (wired.has(material) || material.userData.late || material.userData.held || material.isShaderMaterial) return
    wired.add(material)
    const before = material.onBeforeCompile, key = material.customProgramCacheKey
    if (material.userData.cabin) material.userData.bare = 'bareColor'
    material.customProgramCacheKey = function () { return key.call(this) + '-lamps' }
    material.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer)
      const shone = shader.fragmentShader.includes('vec3 beamLight(')
      Object.assign(shader.uniforms, { roomLamps: level, flashlight })
      shader.fragmentShader = 'uniform float roomLamps; vec3 bareColor;\n' + (shone ? '' : beam(false, false)) +
        shader.fragmentShader.replace('#include <opaque_fragment>', `
          bareColor = min(outgoingLight, vec3(1.));
          outgoingLight *= roomLamps * mix(vec3(.88, 1., 1.25), vec3(1.), roomLamps);
          #include <opaque_fragment>
          ${shone ? '' : 'gl_FragColor.rgb += beamLight(bareColor) * max(1. - gl_FragColor.rgb, 0.);'}`)
    }
  }
  const visit = object => { for (const material of [object.material].flat()) if (material) wire(material) }
  return {
    // Rooms fitted out after the storm began.
    added(object) { if (gathered && object.material && inside(object)) visit(object) },
    wired: material => wired.has(material),
    // True once, when the programs have to be changed.
    gather(scene, state) {
      level.value = roomLevel(state)
      if (gathered || state.weather !== 'thunderstorm') return false
      gathered = true
      scene.traverse(room => { if (room.userData.lamplit) room.traverse(object => { if (inside(object)) visit(object) }) })
      return true
    },
  }
}
