import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, MathUtils, Points, ShaderMaterial, Vector3, Vector4 } from 'three'

// The upper searchlight throws a long pool across the rails, the lower
// pair are marker lights. All three lenses stay attached to the cab.
const bulb = new Vector3(8.42, 4.044, 0)
export function locomotiveLight(engine, climate) {
  const glass = new BufferGeometry()
  glass.setAttribute('position', new Float32BufferAttribute([
    ...bulb, 8.37, 1.84, -.86, 8.37, 1.84, .86,
  ], 3))
  const glow = new ShaderMaterial({
    transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { lit: { value: 0 }, height: { value: 720 }, air: climate.air },
    vertexShader: `
      uniform float lit, height;
      uniform vec4 air;
      varying float strength;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        float range = max(length(eye.xyz), 1.);
        float facing = dot(modelViewMatrix[0].xyz, -eye.xyz) / range;
        float haze = min(air.x * 110., 1.);
        float size = position.y > 3. ? 1. : .42;
        strength = lit * size * smoothstep(.025, .76, facing) * exp(-air.x * range);
        gl_PointSize = clamp(height * projectionMatrix[1][1] * size * (1.8 + haze) / range, 7., 240.);
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: `
      varying float strength;
      void main() {
        float r = length(gl_PointCoord - .5);
        float shine = exp(-850. * r * r) + .44 * max(0., exp(-8. * r) - .019);
        gl_FragColor = vec4(1., .82, .52, strength * shine);
        #include <colorspace_fragment>
      }
    `,
  })
  const halo = new Points(glass, glow), port = new Vector4()
  halo.onBeforeRender = renderer => { glow.uniforms.height.value = renderer.getCurrentViewport(port).w }
  engine.add(halo)

  const source = new Vector3(), axis = new Vector3()
  return (camera, opacity) => {
    const lit = MathUtils.smoothstep(climate.dusk.value, .08, .9) * opacity
    halo.visible = lit > 0
    glow.uniforms.lit.value = lit
    if (!lit) return
    // The cab follows its bogies, so the light lifts with the grade.
    source.copy(bulb).applyQuaternion(engine.quaternion).add(engine.position).applyMatrix4(camera.matrixWorldInverse)
    const beam = climate.fires.value.elements
    const intensity = lit * (1 - MathUtils.smoothstep(source.length(), 135, 210))
    if (!intensity) return
    source.toArray(beam, 8)
    beam[11] = intensity
    axis.set(1, -.085, 0).applyQuaternion(engine.quaternion).transformDirection(camera.matrixWorldInverse).toArray(beam, 12)
  }
}
