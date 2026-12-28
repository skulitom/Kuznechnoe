import * as T from 'three'

// Half-metre patches remember separate visits. A small sheet follows the
// walker, matching the four-metre terrain grid and its triangle diagonals.
const span = 40, size = span * 4, limit = 2048
const key = (i, j) => i * 16384 + j
export function wornPaths(scene) {
  const cells = new Map(), pixels = new Uint8Array(size * size)
  const map = new T.DataTexture(pixels, size, size, T.RedFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const origin = new T.Vector3()
  const uniforms = { wearMap: { value: map }, wearBase: { value: origin } }
  let H, grass, sheet, changed = false
  function bind(height, grassy) {
    H = height
    grass = grassy
    const geometry = new T.PlaneGeometry(span, span, span / 4, span / 4).rotateX(-Math.PI / 2)
    // Multiply the shade of the ground so the grain and long shadows stay.
    sheet = new T.Mesh(geometry, new T.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor,
      vertexShader: `
        varying vec3 ground;
        void main() {
          ground = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec3 ground;
        uniform vec3 wearBase;
        uniform sampler2D wearMap;
        void main() {
          float worn = texture2D(wearMap, (ground.xz - wearBase.xy) / ${span}.).r;
          if (worn < .01) discard;
          worn *= 1. - smoothstep(12., 16., distance(cameraPosition.xz, ground.xz));
          worn *= .88 + .12*sin(ground.x*64.)*cos(ground.z*79.);
          gl_FragColor = vec4(vec3(.5) + vec3(.112,-.075,-.123)*worn, .5);
        }`,
    }))
    sheet.name = 'worn paths'
    sheet.visible = sheet.frustumCulled = false
    scene.add(sheet)
  }

  function pass(x, z, walker) {
    if (!grass) return
    const i = Math.round(2 * x), j = Math.round(2 * z), id = key(i, j)
    const recent = walker.recent ??= []
    if (recent.includes(id)) return
    recent.push(id)
    if (recent.length > 6) recent.shift()
    if (!grass(x, z)) return
    const visits = cells.get(id)?.visits ?? 0
    cells.delete(id)
    cells.set(id, { i, j, visits: Math.min(5, visits + 1) })
    if (visits > 0 && visits < 5) changed = true
    if (cells.size > limit) {
      const first = cells.keys().next().value
      if (cells.get(first).visits > 1) changed = true
      cells.delete(first)
    }
  }

  function step(s, enabled) {
    if (!sheet) return false
    if (!enabled || !cells.size) {
      const shown = sheet.visible
      sheet.visible = false
      origin.z = 0
      changed ||= shown
      return shown
    }
    const x = 8 * Math.round(s.x / 8) - span / 2, z = 8 * Math.round(s.z / 8) - span / 2
    const moved = origin.x !== x || origin.y !== z
    if (!changed && !moved) return false
    changed = false
    origin.set(x, z, 0)
    pixels.fill(0)
    const was = sheet.visible
    for (const { i, j, visits } of cells.values()) {
      if (visits < 2) continue
      const u = 2 * i - x * 4, v = 2 * j - z * 4
      if (u < 3 || v < 3 || u >= size - 3 || v >= size - 3) continue
      origin.z = 1
      for (let a = -3; a < 3; a++) for (let b = -3; b < 3; b++) {
        const at = (v + b) * size + u + a
        const cover = Math.max(0, 1 - ((a + .5) ** 2 + (b + .5) ** 2) / 7)
        pixels[at] = Math.max(pixels[at], Math.min(255, (visits - 1) * 86 * cover))
      }
    }
    sheet.visible = !!origin.z
    if (sheet.visible) {
      const p = sheet.geometry.attributes.position
      if (!was || moved) for (let i = 0; i < p.count; i++) {
        const a = x + i % 11 * 4, b = z + Math.floor(i / 11) * 4
        p.setXYZ(i, a, H(a, b) + .017, b)
      }
      p.needsUpdate = !was || moved
      map.needsUpdate = true
    }
    return was || sheet.visible
  }

  function restore(rows) {
    cells.clear()
    changed = true
    if (Array.isArray(rows)) for (const row of rows.slice(-limit)) {
      if (!Array.isArray(row) || row.length !== 3 || !row.every(Number.isInteger)) continue
      const [i, j, visits] = row
      if (Math.abs(i) <= 5600 && Math.abs(j) <= 5600 && visits > 0 && visits <= 5)
        cells.set(key(i, j), { i, j, visits })
    }
  }
  const keep = () => Array.from(cells.values(), ({ i, j, visits }) => [i, j, visits])
  return { uniforms, bind, pass, step, keep, restore, get sheet() { return sheet } }
}

export const pathGLSL = `
  uniform vec3 wearBase;
  uniform sampler2D wearMap;
  float wornPath(vec2 foot){
    if(wearBase.z==0.)return 0.;
    return texture2D(wearMap,(foot-wearBase.xy)/${span}.).r;
  }`
