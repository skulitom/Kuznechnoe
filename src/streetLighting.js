import * as T from 'three'
import { lampHeads } from './lampPosts.js'

// A metre per texel. A one-texel border repeats the neighbours on all
// four sides and corners, so even a sample on a seam needs one linear read.
const side = 32, pitch = side + 2
export const streetFieldGLSL = `
  uniform sampler2D streetMap;
  uniform vec4 streetBox;
  vec2 streetAt(vec2 point) {
    vec2 p = clamp(point - streetBox.xy, vec2(.5), streetBox.zw - .5);
    vec2 cell = floor(p / ${side}.);
    vec2 slot = floor(texelFetch(streetMap, ivec2(cell), 0).rg * 255. + .5);
    if (slot.y == 0.) return vec2(0.);
    vec2 pixel = slot * ${pitch}. + 1. + (p - cell * ${side}.);
    return textureLod(streetMap, pixel / vec2(textureSize(streetMap, 0)), 0.).rg;
  }
`

// Bake the overlapping footprints once. Red is irradiance, green stores the
// height of the strongest source to keep the spill below the lamp heads.
// A plain field is useful for individual fixtures. The town packs only the
// squares touched by lamps, with their addresses in the first rows of the sheet.
export function lampField(lights, packed = false) {
  const bounds = new T.Box3().setFromPoints(lights.map((l) => l.bulb))
  if (bounds.isEmpty()) bounds.expandByPoint(new T.Vector3())
  bounds.expandByScalar(30)
  const left = Math.floor(bounds.min.x), top = Math.floor(bounds.min.z)
  const width = Math.ceil(bounds.max.x) - left, height = Math.ceil(bounds.max.z) - top
  const span = packed ? side : Math.max(width, height), border = packed ? 1 : 0
  const across = Math.ceil(width / span), down = Math.ceil(height / span), squares = new Map()
  for (const { bulb, angle, size, flood } of lights) {
    const x = bulb.x - left, z = bulb.z - top
    const ax = Math.cos(angle), az = Math.sin(angle)
    const reach = flood ? 9 : 0.85
    const long = flood ? 16 : 8.9 * size, wide = flood ? 13 : 14.8 * size
    const range = Math.ceil(Math.max(wide, reach + long))
    const west = Math.floor(x) - range, east = Math.floor(x + range)
    const north = Math.floor(z) - range, south = Math.floor(z + range)
    const level = T.MathUtils.clamp(Math.round((bulb.y + 16) * 2), 0, 255)
    const lamp = { x, z, ax, az, reach, long, wide, west, east, north, south, level, power: flood ? 99 : 185 * size }
    for (let b = Math.max(0, Math.floor((north - border) / span)); b < down && b * span <= south + border; b++) {
      for (let a = Math.max(0, Math.floor((west - border) / span)); a < across && a * span <= east + border; a++) {
        const key = b * across + a
        if (!squares.has(key)) squares.set(key, [])
        squares.get(key).push(lamp)
      }
    }
  }
  // Leave whole rows above the first tile for the RG8 address table.
  // An address with a zero row is empty, even for a completely unlit map.
  const columns = Math.max(Math.ceil(across / pitch), Math.ceil(Math.sqrt(squares.size)))
  const first = Math.ceil(down / pitch)
  const stride = packed ? columns * pitch : width, rows = packed ? (first + Math.ceil(squares.size / columns)) * pitch : height
  const data = new Uint8Array(2 * stride * rows)
  let slot = 0
  for (const [key, lamps] of squares) {
    const a = key % across, b = Math.floor(key / across), x0 = a * span - border, z0 = b * span - border
    let offset = 0
    if (packed) {
      const u = slot % columns, v = first + Math.floor(slot / columns)
      const address = 2 * (b * stride + a)
      data[address] = u
      data[address + 1] = v
      offset = v * pitch * stride + u * pitch
      slot++
    }
    for (const { x, z, ax, az, reach, long, wide, west, east, north, south, power, level } of lamps) {
      const endX = Math.min(east, x0 + span + 2 * border - 1, width - 1)
      const endZ = Math.min(south, z0 + span + 2 * border - 1, height - 1)
      for (let j = Math.max(0, north, z0); j <= endZ; j++) {
        for (let i = Math.max(0, west, x0); i <= endX; i++) {
          const dx = i + .5 - x, dz = j + .5 - z
          const along = (dx * ax + dz * az - reach) / long, across = (dz * ax - dx * az) / wide
          const r2 = along * along + across * across
          if (r2 >= 1) continue
          const strength = Math.round(power * (1 - r2) ** 2 / (1 + 1.5 * r2))
          const k = 2 * (offset + (j - z0) * stride + i - x0)
          if (strength > data[k]) data[k + 1] = level
          data[k] = Math.min(255, data[k] + strength)
        }
      }
    }
  }
  const map = new T.DataTexture(data, stride, rows, T.RGFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return { map, packed, box: new T.Vector4(left, top, width, height) }
}

// The terrain already uses the available texture units on small GPUs.
// Interpolate the same footprint on the terrain grid with one byte per vertex.
// The banks of a tile are drawn from the points of the tile, so they share its light too.
export function terrainLight(geometry, field) {
  const p = geometry.attributes.position, lit = field.lit ??= new Map()
  if (!lit.has(p)) {
    const { data, width: stride } = field.map.image
    const intensity = new Uint8Array(p.count)
    const { array, count } = p, { x: west, y: north, z: width, w: height } = field.box
    for (let i = 0; i < count; i++) {
      let x = Math.floor(array[3 * i] - west), z = Math.floor(array[3 * i + 2] - north)
      if (x < 0 || z < 0 || x >= width || z >= height) continue
      if (field.packed) {
        const address = 2 * (Math.floor(z / side) * stride + Math.floor(x / side))
        if (!data[address + 1]) continue
        x = data[address] * pitch + 1 + x % side
        z = data[address + 1] * pitch + 1 + z % side
      }
      intensity[i] = data[2 * (z * stride + x)]
    }
    lit.set(p, new T.BufferAttribute(intensity, 1, true))
  }
  geometry.setAttribute('streetLight', lit.get(p))
}

export function streetLighting(scene, lights, climate) {
  const field = lampField(lights, true)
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

