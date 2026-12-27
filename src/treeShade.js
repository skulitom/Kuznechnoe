import * as T from 'three'

// Local contact shade follows the rendered ground, even on a steep cut.
// Stamp once per 16 m square, in world coordinates. The 32 m fade fits
// inside the 80 m patch even when the eye reaches the edge of the square.
export function treeShade() {
  const n = 512, span = 80, density = n / span
  // `still` is the same without berries and mushrooms, which come and go while the walker stays in one square.
  const pixels = new Uint8Array(n * n), still = new Uint8Array(n * n)
  const map = new T.DataTexture(pixels, n, n, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  const centre = new T.Vector2(Infinity, Infinity)
  const cells = new Map(), sprigs = new Map()
  const nearby = []
  const cell = x => Math.floor(x / 16)
  let positions, undergrowth, level, settling = false, stale = false, square = 0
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
    const most = 255 * strength, left = Math.max(0, Math.ceil(u - r)), right = Math.min(n - 1, u + r)
    for (let j = Math.max(0, Math.ceil(v - r)), last = Math.min(n - 1, v + r); j <= last; j++) {
      for (let k = left; k <= right; k++) {
        const p = 1 - ((j - v) * (j - v) + (k - u) * (k - u)) / (r * r)
        if (p <= 0) continue
        // A product takes a third of the time of a power.
        const dst = j * n + k, value = most * (p * p * p)
        if (value > pixels[dst]) pixels[dst] = value
        if (settling && value > still[dst]) still[dst] = value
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
  // Another square, or a step of 16 m up or down a slope, where the shoots of other trees count.
  const moved = ({ x, y = 0, z }) => centre.x !== cell(x) * 16 + 8 || centre.y !== cell(z) * 16 + 8 || level !== Math.round(y / 16)
  // What is stamped here stays until the walker has moved on.
  function settle(work) {
    settling = true
    work()
    settling = false
  }
  // `stampPlants` asks for all of it anew, `stampFinds` only for what comes and goes.
  function update(eye, stampPlants, stampFinds) {
    if (stampPlants || moved(eye)) {
      centre.set(cell(eye.x) * 16 + 8, cell(eye.z) * 16 + 8)
      level = Math.round((eye.y ?? 0) / 16)
      square++
      stale = false
      pixels.fill(0)
      still.fill(0)
      collect(nearby, 32)
      settle(() => {
        for (const i of nearby) {
          const p = i * 4
          stamp(positions[p], positions[p + 2], Math.min(1.62, 0.16 + positions[p + 3] * 0.078))
        }
        stampPlants?.(stamp)
        undergrowth?.(stamp)
      })
    } else if (stampFinds) pixels.set(still)
    else return
    stampFinds?.(stamp)
    map.needsUpdate = true
  }
  // Something small was found. No fern grows beside it, so the next stamping has to start from nothing.
  function found(x, z) {
    if (Math.abs(x - centre.x) < 50 && Math.abs(z - centre.y) < 50) stale = true
  }
  return {
    index, update, moved, settle, found, map, centre, nearby, collect, stamp, cells, sprigs,
    // Goes up whenever all of it was made anew.
    get square() { return square },
    get stale() { return stale },
  }
}

export const forestFloor = `
  uniform sampler2D rootShade;
  uniform vec2 shadeCentre;
  // Interpolate the materials, never the numeric land-cover classes.
  // Wood, beach, stone or cinders, and what is mown: gardens, parks and pitches.
  vec4 coverWeights(float id) {
    return vec4(float(abs(id-1.)<.46),float(abs(id-11.)<.49),
                float((id>3.5 && id<6.5) || id>11.5),float(abs(id-7.)<.46 || (id>8.5 && id<10.5)));
  }
  vec4 coverAt(vec2 p) {
    // Always sample the original grid, including on the edge of a shortcut.
    float id=textureLod(cover,p,0.).r*255.;
    return coverWeights(id>127.5?id-128.:id);
  }
  vec4 groundWeights(vec2 uv, vec2 m, vec2 grain) {
    // markCover in the Pages build reserves the high bit for interiors.
    // The original PNG has no flags and follows the full path everywhere.
    float id=texture2D(cover,uv).r*255.;
    if(id>127.5)return coverWeights(id-128.);
    vec2 stray=sin(m.yx*.43+2.1*sin(m*.17))+.55*sin(m.yx*1.37+1.7*sin(m*.61));
    uv+=(clamp(grain-.75,-.6,.6)*.36+stray*.85)/5600.;
    vec2 dim=vec2(textureSize(cover,0));
    vec2 pos=uv*dim-.5;
    vec2 centre=(floor(pos)+.5)/dim;
    vec2 w=fract(pos);
    vec2 d=1./dim;
    return mix(
      mix(coverAt(centre),coverAt(centre+vec2(d.x,0.)),w.x),
      mix(coverAt(centre+vec2(0.,d.y)),coverAt(centre+d),w.x),
      w.y);
  }
`

