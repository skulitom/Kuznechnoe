// Runs inside the page for solid_houses.py, which hands over the parts of the game it needs.
// It draws the town without anything that light shines through and reads how far away each
// pixel is, so it sees gates, shop windows and passages the way a walker does.
const { scene, renderer, heights, houses, horizon, bare, state, three } = window.solidity
const size = 640, near = .25, far = 3000, solidOnly = 7
const target = new three.WebGLRenderTarget(size, size), plain = new three.WebGLRenderTarget(size, size, { type: three.FloatType })
target.depthTexture = new three.DepthTexture(size, size, three.UnsignedIntType)
const copy = new three.Mesh(new three.PlaneGeometry(2, 2), new three.ShaderMaterial({
  uniforms: { depth: { value: target.depthTexture } }, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: 'uniform sampler2D depth; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(depth, at).r, 0., 0., 1.); }',
}))
copy.frustumCulled = false
copy.layers.enable(solidOnly)
const alone = new three.Scene(), eye = new three.PerspectiveCamera(90, 1, near, far), depths = new Float32Array(4 * size * size)
alone.add(copy)
eye.layers.set(solidOnly)

function leaveOutGlass() {
  scene.traverse(object => {
    const solid = !object.isMesh || [object.material].flat().every(m => !m.transparent && !(m.alphaTest > 0) && m.opacity === 1 && m.colorWrite && m.depthWrite && !m.alphaHash)
    if (solid) object.layers.enable(solidOnly)
    else object.layers.disable(solidOnly)
  })
}
// How far each line of sight gets, along the middle of the picture. Returns false from under the
// ground, where there is nothing to see however steeply one looks down.
function look(x, y, z, yaw) {
  eye.position.set(x, y, z)
  eye.rotation.set(0, yaw, 0)
  eye.updateMatrixWorld(true)
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.render(scene, eye)
  renderer.setRenderTarget(plain)
  renderer.render(alone, eye)
  renderer.readRenderTargetPixels(plain, 0, 0, size, size, depths)
  renderer.setRenderTarget(null)
  for (let j = 3; j < size * .37; j += 9) for (let i = 3; i < size; i += 9) if (reach(i, j) > 900) return false
  return true
}
const reach = (i, j) => near * far / (far - depths[4 * (j * size + i)] * (far - near))
const side = i => 2 * (i + .5) / size - 1

const dim = Math.sqrt(heights.length), edge = 2 * (dim - 1)
function ground(x, z) {
  const u = (x + edge) / 4, v = (z + edge) / 4, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * dim + i
  return .01 * ((heights[q] * (1 - a) + heights[q + 1] * a) * (1 - b) + (heights[q + dim] * (1 - a) + heights[q + dim + 1] * a) * b)
}
const about = houses.map(({ id, ring, top }) => {
  const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length, z = ring.reduce((sum, p) => sum + p[1], 0) / ring.length
  return { id, ring, foot: top, lowest: Math.min(...ring.map(p => ground(...p))) - .3, x, z, radius: Math.max(...ring.map(p => Math.hypot(p[0] - x, p[1] - z))), low: Infinity, seen: 0 }
})
// The first and the last wall on a line of sight.
function walls(ring, x, z, c, s) {
  let first = Infinity, last = -1
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0] - x, az = ring[j][1] - z, bx = ring[i][0] - x, bz = ring[i][1] - z, da = az * c - ax * s, db = bz * c - bx * s
    if (da >= 0 === db >= 0) continue
    const t = da / (da - db), d = (ax + (bx - ax) * t) * c + (az + (bz - az) * t) * s
    first = Math.min(first, d)
    last = Math.max(last, d)
  }
  return first > 0 && last > first ? [first, last] : null
}
const indoors = (x, z) => about.some(({ ring, x: mx, z: mz, radius }) => {
  if (Math.hypot(mx - x, mz - z) > radius + 2) return false
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    if (Math.hypot(ax + dx * t - x, az + dz * t - z) < .9) return true
    if (az > z !== bz > z && x < dx * (z - az) / dz + ax) inside = !inside
  }
  return inside
})

// The lowest height at which a line of sight gets past each house. Lines that end at the house,
// or in front of it, say nothing. The game hides nothing closer than two metres behind a house.
const behind = 1.5
function measure(x, y, z, yaw) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  for (const h of about) {
    if (Math.hypot(h.x - x, h.z - z) > 420 + h.radius) continue
    for (let i = 0; i < size; i++) {
      const tx = side(i), long = Math.hypot(1, tx), c = (tx * cos - sin) / long, s = (-cos - tx * sin) / long, dx = h.x - x, dz = h.z - z
      if (Math.abs(dx * s - dz * c) > h.radius || dx * c + dz * s < 0) continue
      const [first, last] = walls(h.ring, x, z, c, s) ?? []
      if (!(first >= 1)) continue
      h.seen++
      for (let j = 0; j < size; j++) {
        const height = y + side(j) / long * first
        // A crack between two rocks may let a line through below the ground.
        if (height < h.lowest || reach(i, j) * long < last + behind) continue
        if (height < h.low) h.low = height
        break
      }
    }
  }
}

let seed = 1
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const point = { min: {}, max: {} }
function hides(horizon, x, y, z) {
  point.min.x = point.max.x = x
  point.min.y = point.max.y = y
  point.min.z = point.max.z = z
  return horizon.hidden(point)
}
// Whatever is seen, and any place on the way there, must not count as hidden. The answers are
// worked out for a place up to two metres away, as during a walk.
const wrong = []
let points = 0
function check(x, y, z, yaw) {
  const turn = 6.28 * rnd(), step = 1.99 * Math.sqrt(rnd()), from = { x: x + step * Math.cos(turn), y: y - .5 * rnd(), z: z + step * Math.sin(turn) }
  if (indoors(from.x, from.z)) return
  for (const each of [horizon, bare]) {
    each.update({ x: 1e5, y: 0, z: 0 })
    each.update(from)
  }
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  let count = 0, nearest = null
  for (let k = 0; k < 90000; k++) {
    const i = Math.floor(rnd() * size), j = Math.floor(rnd() * size), tx = side(i)
    const t = Math.min(900, reach(i, j) * .999 - .1) * (k % 2 ? 1 : k % 4 ? rnd() : .85 + .15 * rnd())
    const at = [x + t * (tx * cos - sin), y + t * side(j), z + t * (-cos - tx * sin)]
    points++
    if (!hides(horizon, ...at) || hides(bare, ...at)) continue
    count++
    if (!nearest || t < nearest.t) nearest = { t, at }
  }
  if (!count) return
  const { at } = nearest, d = Math.hypot(at[0] - x, at[2] - z), c = (at[0] - x) / d, s = (at[2] - z) / d
  wrong.push({ count, from: [x, y, z], at, houses: about.filter(h => walls(h.ring, x, z, c, s)?.[0] < d).map(h => h.id) })
}

const doors = Object.keys(state).filter(key => /Open$/.test(key) && typeof state[key] === 'boolean')
window.survey = async ({ checking, part, parts, open, time }) => {
  const end = performance.now() + time
  seed = 7919 * part + 104729 * open + 1 + (window.solidity.seed ?? 0)
  for (const key of doors) {
    const at = key === 'doorOpen' ? 'doorSlide' : key.replace(/Open$/, 'Swing')
    state[key] = !!open
    if (at in state) state[at] = +open
  }
  const mine = about.filter((h, i) => i % parts === part && (!checking || h.radius > 4))
  let eyes = 0
  // One place at each house in turn, so that all have been looked at when the time is up.
  for (let n = 0; performance.now() < end; n++) {
    const h = mine[n % mine.length], round = Math.floor(n / mine.length)
    for (let tries = 0; tries < 12; tries++) {
      const turn = 6.28 * rnd(), d = h.radius + [12 + 45 * rnd(), 3 + 12 * rnd(), 60 + 200 * rnd(), 12 * rnd() - .3 * h.radius][round % 4]
      const x = h.x + d * Math.cos(turn), z = h.z + d * Math.sin(turn)
      if (!(ground(x, z) > -50) || indoors(x, z)) continue
      state.x = x
      state.z = z
      advanceTime(16)
      if (eyes++ % 40 === 0) leaveOutGlass()
      const y = ground(x, z) + [1.7, 1.2, 1.7, 5, 1.7, 2.2, 9, 1.7][n % 8]
      if (look(x, y, z, checking ? 6.28 * rnd() : Math.atan2(x - h.x, z - h.z))) (checking ? check : measure)(x, y, z, eye.rotation.y)
      break
    }
    if (n % 10 === 0) await new Promise(done => setTimeout(done))
  }
  return { eyes, points, wrong: wrong.sort((a, b) => b.count - a.count), houses: about.map(({ id, low, foot, seen }) => ({ id, seen, solid: low - foot })).filter(h => Number.isFinite(h.solid)) }
}
