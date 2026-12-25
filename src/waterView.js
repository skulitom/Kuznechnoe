import * as T from 'three'
import { bathCurtain, curtain, curtainRings, toiletLid, wet } from './flatBath.js'
import { steamer } from './kitchenSpace.js'
import { rush, taps, tubFloor } from './waterPlan.js'

const { sin, cos, min, floor, sqrt, PI } = Math
const ease = T.MathUtils.smoothstep
const up = new T.Vector3(0, 1, 0), from = new T.Vector3(), to = new T.Vector3(), way = new T.Vector3(), place = new T.Matrix4(), turn = new T.Quaternion(), size = new T.Vector3()
// Numbers that look thrown, the same every time.
const chance = (i, k) => (sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 * 0.5 + 0.5

// Where the drops of the shower are. They leave the head a little apart, slightly down, and fall.
const drops = 260, speed = 2.9, fall = 9.8, reach = 1.7
const jets = Array.from({ length: drops }, (_, i) => {
  const r = sqrt(chance(i, 1)), a = 2 * PI * chance(i, 2), fan = 0.2 * r
  const tilt = 0.56 + fan * cos(a), aside = fan * sin(a), v = speed * (0.94 + 0.12 * chance(i, 3))
  // On the face of the head, which leans the same way.
  return { x: 0.03 * r * cos(a) * 0.52, y: 0.03 * r * cos(a) * 0.85, z: 0.034 * r * sin(a), vx: v * cos(tilt), vy: -v * sin(tilt), vz: v * aside, seed: chance(i, 4) }
})

// Steam round whoever stands there, and over the top of the curtain.
const clouds = [[0.34, 0.75], [0.42, 1.25], [0.6, 0.95], [0.85, 1.5], [1.2, 0.8], [1.45, 1.35], [0.7, 1.75]]

// The curtain in one place, drawn twice: gathered by the wall and pulled along its whole rail.
function cloths(root, draw) {
  const [gathered, spread] = [curtain.from, wet.end + 0.1].map(start => {
    const group = new T.Group(), kit = draw(group)
    bathCurtain(kit, start)
    kit.finish()
    const meshes = []
    group.traverse(o => { if (o.isMesh) meshes.push(o) })
    return { group, meshes }
  })
  root.add(gathered.group)
  const ends = gathered.meshes.map((mesh, i) => [mesh.geometry.attributes.position.array.slice(), spread.meshes[i].geometry.attributes.position.array])
  for (const { geometry } of spread.meshes) geometry.dispose()
  for (const mesh of gathered.meshes) mesh.frustumCulled = false
  const rings = new T.Group(), kit = draw(rings)
  curtainRings(kit)
  kit.finish()
  root.add(rings)
  let shown = 0
  return k => {
    if (k === shown) return
    shown = k
    const t = ease(k, 0, 1)
    gathered.meshes.forEach(({ geometry: { attributes: { position } } }, i) => {
      const [a, b] = ends[i]
      for (let j = 0; j < a.length; j++) position.array[j] = a[j] + (b[j] - a[j]) * t
      position.needsUpdate = true
    })
    // The rings slide apart from the end by the wall.
    rings.scale.x = (curtain.to - curtain.from + (curtain.from - wet.end - 0.1) * t) / (curtain.to - curtain.from)
    rings.position.x = curtain.to * (1 - rings.scale.x)
  }
}

// Water where it runs in the flat, the steam of the shower, the curtain and the lid. `state` is
// drawn as it is: everything that takes time is in waterPlay.js. `glass` belongs to the mirror.
export function waterThings(root, draw, light, glass) {
  const showCloth = cloths(root, draw)
  const hinge = [0.489, 0.413], lid = new T.Group(), inner = new T.Group(), kit = draw(inner)
  toiletLid(kit)
  kit.finish()
  inner.position.set(-hinge[0], -hinge[1], 0)
  lid.position.set(hinge[0], hinge[1], 0)
  lid.add(inner)
  root.add(lid)

  let threads, beads, pools, puffs, steamed = false
  function make() {
    const some = (geometry, count, color, opacity) => {
      const material = new T.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false })
      light(material)
      const mesh = new T.InstancedMesh(geometry, material, count)
      mesh.frustumCulled = false
      mesh.count = 0
      root.add(mesh)
      return mesh
    }
    pools = some(new T.CircleGeometry(1, 22).rotateX(-PI / 2), 6, 0xe9f6f8, 0.34)
    threads = some(new T.CylinderGeometry(1, 1, 1, 7, 1, true), drops + 90, 0xf2fbff, 0.62)
    beads = some(new T.SphereGeometry(1, 8, 6), 90, 0xffffff, 0.86)
    puffs = steamer(root, false, clouds.length + 2)
  }
  const add = (mesh, x, y, z, w, h, l, q = turn.identity()) => {
    if (mesh.count >= mesh.instanceMatrix.count) return
    mesh.setMatrixAt(mesh.count++, place.compose(from.set(x, y, z), q, size.set(w, h, l)))
  }
  // A thread of water between two points.
  const thread = (x, y, z, X, Y, Z, r) => {
    way.set(X - x, Y - y, Z - z)
    const long = way.length()
    if (long < 1e-4) return
    add(threads, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, long, r, turn.setFromUnitVectors(up, to.copy(way).divideScalar(long)))
  }
  // Drops that jump up where a stream lands.
  function splash(x, y, z, count, high, wide, time, k = 0) {
    for (let i = 0; i < count; i++) {
      const pace = 2.6 + 1.6 * chance(i, k + 5), whole = time * pace + chance(i, k + 6), t = whole % 1, n = floor(whole), a = 2 * PI * chance(i + 7 * (n % 31), k + 7)
      const out = wide * (0.25 + 0.75 * chance(i + n % 17, k + 8)) * t, r = 0.0022 * (1.25 - t)
      add(beads, x + out * cos(a), y + 4 * high * t * (1 - t) * (0.4 + 0.6 * chance(i, k + 9)), z + out * sin(a), r, r * 1.3, r)
    }
  }
  function tap(name, since, rub, lather, time) {
    const { tip: [x, y, d], base, hands } = taps[name], z = -d, open = ease(since, 0, 0.35), r = 0.0052 * (0.35 + 0.65 * open)
    const low = rub ? hands + 0.03 : base + (y - base) * (1 - ease(since, 0, 0.16))
    // The jet narrows as it falls, and trembles.
    let top = y, parts = 4
    for (let i = 1; i <= parts; i++) {
      const v = y + (low - y) * i / parts, shake = 0.0009 * sin(time * 31 + i * 2.1)
      thread(x + shake * (i - 1) / parts, top, z, x + shake, v - 0.001, z, r * (1.12 - 0.09 * i + 0.05 * sin(time * 23 + i * 1.7)))
      top = v
    }
    if (rub) for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.5 * sin(time * 1.3 + i), u = x + 0.035 * cos(a), v = z + 0.03 * sin(a)
      thread(u, hands - 0.02, v, u, base, v, 0.0017 + 0.0006 * sin(time * 17 + i * 2))
      splash(u, base, v, 2, 0.02, 0.03, time, 20 + i)
    } else splash(x, base, z, 9, 0.028, 0.045, time)
    const wave = 1 + 0.05 * sin(time * 9)
    add(pools, x + 0.02, base + 0.002, z, 0.046 * open * wave, 1, 0.052 * open * wave)
    if (rub && lather > 0) foam(rub, lather, time)
  }
  // Soap on the hands. They are in the town, and the flat turns with its house.
  const local = new T.Vector3()
  function foam({ x, y, z }, lather, time) {
    root.updateWorldMatrix(true, false)
    const p = root.worldToLocal(local.set(x, y, z))
    for (let i = 0; i < 46; i++) {
      const a = 2 * PI * chance(i, 30), out = 0.062 * sqrt(chance(i, 33)), r = lather * (0.0045 + 0.009 * chance(i, 32) ** 2) * (0.92 + 0.08 * sin(time * 5 + i))
      add(beads, p.x + out * cos(a), p.y + 0.034 + 0.03 * chance(i, 31) + 0.006 * sin(time * 3.7 + i), p.z + out * sin(a), r, r, r)
    }
  }
  function rain(since, time) {
    const { tip: [x, y, d] } = taps.shower
    for (const [i, { x: a, y: b, z: c, vx, vy, vz, seed }] of jets.entries()) {
      const down = (vy + sqrt(vy * vy + 2 * fall * (y + b - tubFloor))) / fall, whole = time * reach / down + seed, t = whole % 1 * down
      if (t > since) continue
      const on = q => [x + a + vx * q, y + b + vy * q - fall * q * q / 2, -d + c + vz * q], later = min(down, t + 0.02)
      const [p, q, s] = on(t), [P, Q, U] = on(later)
      // Whoever stands there stops most of what is above the knees.
      thread(p, q, s, P, Q, U, 0.001 + 0.0007 * seed)
      if (i % 5 === 0 && since > down) splash(x + vx * down, tubFloor + 0.004, -d + c + vz * down, 1, 0.05, 0.07, time, 40 + i)
    }
    if (since > 0.5) {
      const wave = 1 + 0.02 * sin(time * 7), open = min(1, (since - 0.5) / 2)
      add(pools, 1.1 - 0.12 * open, tubFloor + 0.003, 1.98, 0.5 * open * wave, 1, 0.14 * open * wave)
    }
  }
  // A flush runs round the bowl, rises and drains away with a swirl.
  function swirl(age, time) {
    const strong = ease(age, 0, 0.25) * (1 - ease(age, rush - 1, rush)), high = 0.262 + 0.05 * ease(age, 0.2, 1.2) * (1 - ease(age, 1.8, rush))
    const on = (u, h) => { const k = (h - 0.24) / 0.145; return [0.7 + (0.053 + 0.086 * k) * cos(u), h, 1.105 - (0.043 + 0.061 * k) * sin(u)] }
    for (let i = 0; i < 14 && strong > 0; i++) {
      // Long slanting runs, each from under the rim down to the water.
      const a = i * 0.449 + 4.2 * time + 0.2 * chance(i, 51), top = 0.388 - 0.03 * chance(i, 50), r = (0.0035 + 0.0045 * chance(i, 52)) * strong
      for (let k = 0; k < 5; k++) {
        const h = q => top + (high + 0.002 - top) * (q / 5) ** 1.5
        thread(...on(a + 0.3 * k, h(k)), ...on(a + 0.3 * k + 0.31, h(k + 1)), r * (1.1 - 0.12 * k))
      }
    }
    const r = (high - 0.24) / 0.145
    add(pools, 0.7, high, 1.105, 0.055 + 0.085 * r, 1, 0.045 + 0.06 * r)
    if (strong > 0.1) splash(0.7, high, 1.105, 8, 0.02, 0.06, time, 60)
  }

  return (state, time) => {
    const { water } = state
    showCloth(water.cloth)
    glass.cloth.value = curtain.from - (curtain.from - wet.end - 0.1) * ease(water.cloth, 0, 1)
    glass.mist.value = water.mist
    lid.rotation.z = 1.5 * ease(water.lid, 0, 1)
    const flushing = water.flush < rush, busy = water.basin !== null || water.sink !== null || water.shower !== null || flushing
    if (busy && !threads) make()
    if (!threads) return
    for (const mesh of [threads, beads, pools]) mesh.count = 0
    for (const name of ['basin', 'sink']) if (water[name] !== null) tap(name, water[name], state.rub?.tap === name && state.rub.at, state.lather, time)
    if (water.shower !== null) rain(water.shower, time)
    if (flushing) swirl(water.flush, time)
    for (const mesh of [threads, beads, pools]) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
    const steam = [], warm = water.shower === null ? 0 : ease(water.mist, 0.04, 0.5) * (water.chill ? 0.25 : 1)
    if (warm > 0) for (const [i, [x, y]] of clouds.entries()) steam.push({ from: [x, y, 1.98 + 0.34 * (chance(i, 71) - 0.5)], strong: 0.95 * warm, wide: 3.4 })
    if (water.basin !== null && water.basin > 6) steam.push({ from: [0.4, 0.86, 2.68], strong: 0.3 * ease(water.basin, 6, 14), wide: 0.8 })
    if (steam.length || steamed) puffs(steam, time)
    steamed = steam.length > 0
  }
}
