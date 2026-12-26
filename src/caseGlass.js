import * as T from 'three'

// Draw a small plan of the lamps as each room is built. The cases reflect
// those lights in local metres, without rendering the shop a second time.
export function caseGlass(windowGlass, print) {
  const glass = windowGlass.clone()
  const span = 16, size = 256, step = span / size
  const pixels = new Uint8Array(size * size)
  const lights = new T.DataTexture(pixels, size, size, T.RedFormat)
  lights.minFilter = T.LinearMipmapLinearFilter
  lights.magFilter = T.LinearFilter
  lights.generateMipmaps = true
  lights.needsUpdate = true
  let level
  function lamp(x, y, d, w, h, tint, globe = false) {
    level = y
    const a = w / 2, b = h / 2
    if (!globe) print.glow([[x - a, y, d - b], [x + a, y, d - b], [x + a, y, d + b], [x - a, y, d + b]], tint)
    for (let j = Math.max(0, Math.floor((d - b - 0.1) / step)); j < size && j * step < d + b + 0.1; j++)
      for (let i = Math.max(0, Math.floor((x - a - 0.1) / step)); i < size && i * step < x + a + 0.1; i++) {
        const u = Math.abs((i + 0.5) * step - x), v = Math.abs((j + 0.5) * step - d)
        const edge = globe ? Math.sqrt(u * u + v * v) - a : Math.max(u - a, v - b)
        const intensity = 255 * T.MathUtils.clamp(0.55 - 7 * edge, 0, 1)
        const k = j * size + i
        pixels[k] = Math.max(pixels[k], intensity)
      }
  }
  glass.onBeforeCompile = shader => {
    shader.uniforms.caseLights = { value: lights }
    shader.uniforms.lampHeight = { value: level }
    const varyings = 'varying vec3 panePoint, paneRay;\n'
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      panePoint = position;
      paneRay = position - transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
    `)
    shader.fragmentShader = 'uniform sampler2D caseLights; uniform float lampHeight;\n' + varyings +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 paneNormal = normalize(cross(dFdx(panePoint), dFdy(panePoint)));
        vec3 incoming = normalize(paneRay);
        vec3 bounce = reflect(incoming, paneNormal);
        vec2 hit = panePoint.xz + bounce.xz * (lampHeight - panePoint.y) / max(bounce.y, .05);
        float glint = texture2D(caseLights, hit * vec2(1., -1.) / ${span}.).r * smoothstep(.05, .24, bounce.y);
        float grazing = 1. - abs(dot(incoming, paneNormal));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., 1., .94), glint);
        diffuseColor.a *= .58 + 1.32 * grazing * grazing + 1.7 * glint;
      `)
  }
  // The opal globes already have a curved, lit body.
  const globe = (x, y, d, r) => lamp(x, y, d, r * 2, r * 2, undefined, true)
  return { glass, lamp, globe }
}
