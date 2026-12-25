import * as T from 'three'
import { lampHeads } from './lampPosts.js'

// Bake the overlapping footprints once. Red is irradiance, green stores the
// height of the strongest source to keep the spill below the lamp heads.
// The map is metre-spaced and cropped to the built lights, with dark edges.
export function lampField(lights) {
  const bounds = new T.Box3().setFromPoints(lights.map((l) => l.bulb))
  if (bounds.isEmpty()) bounds.expandByPoint(new T.Vector3())
  bounds.expandByScalar(30)
  const left = Math.floor(bounds.min.x), top = Math.floor(bounds.min.z)
  const width = Math.ceil(bounds.max.x) - left, height = Math.ceil(bounds.max.z) - top
  const data = new Uint8Array(2 * width * height)
  for (const { bulb, angle, size, flood } of lights) {
    const x = bulb.x - left, z = bulb.z - top
    const ax = Math.cos(angle), az = Math.sin(angle)
    const reach = flood ? 9 : 0.85
    const along = flood ? 16 : 8.9 * size
    const across = flood ? 13 : 14.8 * size
    const range = Math.ceil(Math.max(across, reach + along))
    for (let j = Math.floor(z) - range; j <= z + range; j++) {
      for (let i = Math.floor(x) - range; i <= x + range; i++) {
        const dx = i + 0.5 - x, dz = j + 0.5 - z
        const a = (dx * ax + dz * az - reach) / along
        const b = (dz * ax - dx * az) / across
        const r2 = a * a + b * b
        if (r2 >= 1) continue
        const strength = Math.round((flood ? 99 : 185 * size) * (1 - r2) ** 2 / (1 + 1.5 * r2))
        const k = 2 * (j * width + i)
        if (strength > data[k]) data[k + 1] = T.MathUtils.clamp(Math.round((bulb.y + 16) * 2), 0, 255)
        data[k] = Math.min(255, data[k] + strength)
      }
    }
  }
  const map = new T.DataTexture(data, width, height, T.RGFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return { map, box: new T.Vector4(left, top, 1 / width, 1 / height) }
}

// The terrain already uses the available texture units on small GPUs.
// Interpolate the same footprint on the terrain grid with one byte per vertex.
// The banks of a tile are drawn from the points of the tile, so they share its light too.
export function terrainLight(geometry, field) {
  const p = geometry.attributes.position, lit = field.lit ??= new Map()
  if (!lit.has(p)) {
    const { data, width, height } = field.map.image
    const intensity = new Uint8Array(p.count)
    const { array, count } = p, { x: west, y: north } = field.box
    for (let i = 0; i < count; i++) {
      const x = Math.floor(array[3 * i] - west), z = Math.floor(array[3 * i + 2] - north)
      if (x >= 0 && z >= 0 && x < width && z < height) intensity[i] = data[2 * (z * width + x)]
    }
    lit.set(p, new T.BufferAttribute(intensity, 1, true))
  }
  geometry.setAttribute('streetLight', lit.get(p))
}

export function streetLighting(scene, lights, climate) {
  const field = lampField(lights)
  climate.streetMap.sheet = field.map
  climate.streetBox.value = field.box
  lampHeads(scene, lights)

  // The glass is part of the opaque model. Only the halo is additive.
  const geometry = new T.BufferGeometry().setFromPoints(lights.map((l) => l.bulb))
  geometry.setAttribute('power', new T.Float32BufferAttribute(lights.map((l) => l.size), 1))
  const material = new T.ShaderMaterial({
    uniforms: { air: climate.air, screenHeight: { value: 720 } },
    depthWrite: false, transparent: true, blending: T.AdditiveBlending,
    vertexShader: `
      uniform vec4 air;
      uniform float screenHeight;
      attribute float power;
      varying float brightness;
      void main(){
        vec4 v=viewMatrix*vec4(position,1.);
        float d=max(-v.z,1.);
        float haze=min(1.,air.x*85.);
        brightness=smoothstep(.1,1.,air.y)*exp(-air.x*d)*(1.-smoothstep(205.,460.,d));
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(screenHeight*projectionMatrix[1][1]*power*(2.5+haze)/d,10.,240.);
      }
    `,
    fragmentShader: `
      varying float brightness;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float core=exp(-33.*length(p*vec2(.78,1.6)));
        float halo=max(0.,exp(-9.*length(p))-.012);
        gl_FragColor=vec4(mix(vec3(1.,.46,.12),vec3(1.,.92,.78),core),brightness*(core+.49*halo));
        #include <colorspace_fragment>
      }
    `,
  })
  const glows = new T.Points(geometry, material)
  const viewport = new T.Vector2()
  glows.onBeforeRender = (renderer) => {
    material.uniforms.screenHeight.value = renderer.getDrawingBufferSize(viewport).y
  }
  scene.add(glows)
  return { glows, field }
}

