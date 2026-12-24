import * as T from 'three'

// Local contact shade follows the rendered ground, even on a steep cut.
// Stamp once per 16 m square, in world coordinates. The 32 m fade fits
// inside the 80 m patch even when the eye reaches the edge of the square.
export function treeShade() {
  const n = 512, span = 80, density = n / span
  const pixels = new Uint8Array(n * n)
  const map = new T.DataTexture(pixels, n, n, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  const centre = new T.Vector2(Infinity, Infinity)
  const cells = new Map(), sprigs = new Map()
  const nearby = []
  const cell = x => Math.floor(x / 16)
  let positions, undergrowth
  function index(base, species, stampGround) {
    undergrowth = stampGround
    positions = base.array
    for (let i = 0; i < base.count; i++) {
      // Bushes and foliage on modelled branches cast no root shade of their own.
      const loose = species.getX(i) >= 8
      if (!loose && base.getW(i) < 1.8) continue
      const into = loose ? sprigs : cells
      const key = 1000 * cell(base.getX(i)) + cell(base.getZ(i))
      if (!into.has(key)) into.set(key, [])
      into.get(key).push(i)
    }
  }
  function stamp(x, z, radius, strength = 1) {
    const r = density * radius
    const u = (x - centre.x) * density + (n - 1) * 0.5
    const v = (z - centre.y) * density + (n - 1) * 0.5
    for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(n - 1, v + r); j++) {
      for (let k = Math.max(0, Math.ceil(u - r)); k <= Math.min(n - 1, u + r); k++) {
        const q = ((j - v) ** 2 + (k - u) ** 2) / (r * r)
        if (q >= 1) continue
        const dst = j * n + k, p = 1 - q, dark = 255 * strength * p * p * p
        if (dark > pixels[dst]) pixels[dst] = dark
      }
    }
  }
  // Reuse the same cells for the longer tree sightline. The ground texture
  // still covers just five cells on each axis, regardless of tree distance.
  function collect(list, radius, from = cells) {
    // The eye can be anywhere inside the central cell.
    const extent = Math.ceil(radius / 16)
    const a = cell(centre.x), b = cell(centre.y)
    list.length = 0
    for (let i = a - extent; i <= a + extent; i++)
      for (let j = b - extent; j <= b + extent; j++) {
        const group = from.get(i * 1000 + j)
        if (group) for (const id of group) list.push(id)
      }
  }
  function update({ x, z }, stampPlants) {
    const a = cell(x), b = cell(z)
    if (!stampPlants && centre.x === a * 16 + 8 && centre.y === b * 16 + 8) return
    centre.set(a * 16 + 8, b * 16 + 8)
    pixels.fill(0)
    collect(nearby, 32)
    for (const i of nearby) {
      const p = i * 4
      stamp(positions[p], positions[p + 2], Math.min(1.62, 0.16 + positions[p + 3] * 0.078))
    }
    stampPlants?.(stamp)
    undergrowth?.(stamp)
    map.needsUpdate = true
  }
  return { index, update, map, centre, nearby, collect, stamp, sprigs }
}

export const forestFloor = `
  uniform sampler2D rootShade;
  uniform vec2 shadeCentre;
  // Interpolate the materials, never the numeric land-cover classes.
  vec3 coverWeights(vec2 p) {
    float id=texture2D(cover,p).r*255.;
    return vec3(float(abs(id-1.)<.46),float(abs(id-11.)<.49),
                float((id>3.5 && id<6.5) || id>11.5));
  }
  vec3 groundWeights(vec2 uv) {
    vec2 dim=vec2(textureSize(cover,0));
    vec2 pos=uv*dim-.5;
    vec2 centre=(floor(pos)+.5)/dim;
    vec2 w=fract(pos);
    vec2 d=1./dim;
    return mix(
      mix(coverWeights(centre),coverWeights(centre+vec2(d.x,0.)),w.x),
      mix(coverWeights(centre+vec2(0.,d.y)),coverWeights(centre+d),w.x),
      w.y);
  }
`

