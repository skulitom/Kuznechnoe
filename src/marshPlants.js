import * as T from 'three'
import { story } from './gameMode.js'
import { bankClumps } from './marshAlders.js'
import { landingAlders } from './landingAlders.js'
import { marshBed, marshDeck, marshDepth, marshLevel, meadowMargin, winterReedHeight } from './railMarsh.js'
import { crossing } from './wireCrossing.js'

// The pool has a fringe of sedges, stands of upright stems in shallow
// water, and a few taller reeds with russet heads. Leave irregular
// windows of open water between them and below the deck. Only the numbers
// are worked out here, which the worker for the ground can do.
export function marshGrowth(H, roads, streams, gardenPond) {
  let seed = 162
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position = [],
    colour = [],
    index = [],
    bend = []
  const shrubs = [], grass = [], stones = []
  const ink = new T.Color()
  function vertex(x, y, z, light, flex, drop = 0) {
    position.push(x, y, z)
    colour.push(ink.r * light, ink.g * light, ink.b * light)
    bend.push(flex, drop + 0.071)
  }
  function blade(x, y, z, h, r, spread, angle) {
    const i = bend.length / 2
    const drop = h * (1 - winterReedHeight(x, z))
    const c = Math.cos(angle),
      s = Math.sin(angle),
      tip = h * spread
    vertex(x - r * s, y, z + r * c, 0.18, 0)
    vertex(x + r * s, y, z - r * c, 0.23, 0)
    const X = x + 0.33 * tip * c,
      Z = z + 0.33 * tip * s,
      Y = y + h * 0.72
    vertex(X - r * s * 0.61, Y, Z + r * c * 0.61, 0.88, 0.32 * h, 0.72 * drop)
    vertex(X + r * s * 0.61, Y, Z - r * c * 0.61, 0.71, 0.32 * h, 0.72 * drop)
    vertex(x + tip * c, y + h * (1 - 0.36 * spread), z + tip * s, 1.36, h, drop * (1 - 0.36 * spread))
    index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3, i + 2, i + 3, i + 4)
  }
  // Only cattails need the shoulder and collar of a seed head. Most
  // stalks in the winter strip are thin and taper all the way up.
  const stalk = [[0, .009], [1.04, .002]]
  const cattail = [stalk[0], [.86, .006], [.861, .011], [1, .011], stalk[1]]
  function reed(x, y, z, h) {
    const angle = random() * 6.28,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const drop = h * (1 - winterReedHeight(x, z))
    const head = random() < (z < -107 ? 0.042 : 0.18)
    for (let j = 0; j < 2; j++) {
      const i = bend.length / 2
      for (const [t, r] of head ? cattail : stalk) {
        if (head && t > 0.86) ink.setHex(0x713f22)
        else ink.setHex(0x6e8038)
        for (const sign of [-1, 1])
          vertex(
            x + t * 0.071 * c + (j ? sign * r : 0),
            y + t * h,
            z + t * 0.071 * s + (j ? 0 : sign * r),
            0.27 + t * 0.79,
            t * h,
            t * drop,
          )
        const a = bend.length / 2 - 4
        if (a >= i) index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
      }
    }
  }
  const colours = [0x436d2d, 0x61843a, 0x447444, 0x637f2c, 0x547c36, 0x3a6237]
  for (let j = 0; j < 5140; j++) {
    const x = 267.35 + 12.84 * random(),
      z = -119.54 + 28.6 * random()
    const d = marshDepth(x, z),
      { along, side } = marshDeck(x, z)
    if (d < -1.34 || Math.abs(side) < 0.78 || ((along < 0.24 || along > 9.98) && Math.abs(side) < 1.39))
      continue
    const pattern =
      0.39 * Math.cos(1.38 * z + 0.69 * x) +
      0.27 * Math.sin(x * 2.45 - z * 0.98) +
      0.25 * Math.sin(4.11 * z + 1.65 * x)
    if (side < 0 && d > 1.04 + pattern + random() * 0.49 && Math.abs(side) > 3.91 + pattern * 1.51) continue
    if (d > 1.27 && Math.abs(side) < 0.88 + pattern * 0.24) continue
    if (d < -0.68 && roads.blocked(x, z, null, 0.28)) continue
    const y = d > 0 ? marshLevel - 0.049 : marshBed(x, z, H(x, z)).y - 0.074
    const tall = random() < 0.039,
      wet = d > 0.4
    const height = (tall ? 1.01 : wet ? 0.55 : 0.356) + 0.28 * random() + 0.14 * pattern + (side > 3 && wet ? 0.28 : 0)
    const tone = colours[Math.floor(random() * colours.length)]
    for (let k = 0; k < (wet ? 20 : 8); k++) {
      ink.setHex(tone).multiplyScalar(0.62 + random() * 0.62)
      if (wet) ink.multiplyScalar(0.79)
      const t = k * 2.4 + random(),
        offset = 0.14 * random()
      blade(
        x + offset * Math.sin(t),
        y,
        z + offset * Math.cos(t),
        height * (0.6 + random() * 0.57),
        wet ? 0.009 : 0.014,
        Math.min(Math.abs(side) - 0.51, wet ? 0.052 + random() * 0.153 : 0.13 + random() * 0.68),
        t,
      )
    }
    if (tall) reed(x, y, z, height * (Math.abs(side) < 3.25 ? 0.88 : 1.19))
    if (d < -0.46 && random() < 0.14 && (side < 0 || d < -0.77) && Math.abs(side) > 1.72 && !roads.blocked(x, z, null, 0.92))
      shrubs.push(
        x,
        y - 0.11,
        z,
        // Keep the first handrail visible above the willow on the lake side.
        (0.74 + random() * 1.24) * (along < 1.7 && side > 0 && side < 3.3 ? 0.42 : 1),
        random() < 0.7 ? 5 : 7,
        random(),
        random(),
        random(),
      )
  }
  // Low willow and grass frame the near approach without filling the path.
  for (const [x, z, h] of [
    [278.68, -103.57, 1.26],
    [279.37, -103.88, 1.01],
    [279.67, -104.26, 0.81],
    [278.31, -106.98, 0.91],
    [279.26, -107.46, 0.85],
    [268.24, -101.04, 1.45],
    [268.01, -104.71, 1.33],
  ]) {
    const y = marshBed(x, z, H(x, z))?.y ?? H(x, z)
    shrubs.push(x, y - 0.13, z, h, 5, random(), random(), random())
  }
  for (let j = 0; j < 680; j++) {
    const x = 278 + random() * 2.63,
      z = -108.72 + random() * 6.1
    const { along, side } = marshDeck(x, z)
    const edge = side - Math.max(0, -along - 0.44) * 0.68
    if (Math.abs(edge) > 1.08 && Math.abs(edge) < 2.05 && along < 0.24) {
      const y = marshBed(x, z, H(x, z))?.y ?? H(x, z)
      grass.push(x, y - 0.06, z, 0.12 + random() * 0.42)
    }
  }
  // A dense mat of thin, dark green stems wraps around both stringers.
  // The centre under the boards remains open water.
  for (let i = 0; i < 1540; ++i) {
    const u = 0.28 + random() * 9.25
    const w = (i % 2 ? -1 : 1) * (0.79 + 2.92 * random())
    const x = 278.8 - (10 * u + 2.1 * w) / Math.hypot(10, 2.1)
    const z = -105.2 + (2.1 * u - 10 * w) / Math.hypot(10, 2.1)
    const bank = marshBed(x, z, H(x, z))
    if (!bank || marshDepth(x, z) < -0.5) continue
    const wave = Math.sin(1.2 * x + 1.1 * z) * 0.068 + 0.06 * Math.sin(3.6 * x - 0.7 * z)
    const y = Math.max(bank.y, marshLevel) - 0.037
    const h = 0.73 + wave + random() * 0.23
    ink.setHex([0x365929, 0x41662b, 0x35552d, 0x425f34][i % 4])
    for (let j = 0; j < 5; j++) {
      const angle = 2.4 * j + u
      blade(
        x + 0.057 * Math.cos(angle),
        y,
        z + 0.057 * Math.sin(angle),
        h * (0.74 + 0.31 * random()),
        0.007,
        0.08 + 0.084 * random(),
        angle,
      )
    }
  }
  // Dense rushes grow through the water north of the deck. A low,
  // irregular outer fringe gives way to open water toward the lake.
  for (let i = 0; i < 10200; i++) {
    const t = random() ** 1.52
    const z = -107.64 - t * 56
    const x = 273 - t * 19 + (random() - 0.5) * (11 + 27 * t)
    const d = marshDepth(x, z)
    if (d < -1.3 || meadowMargin(x, z) < 0.33 || roads.blocked(x, z, null, 0.38)) continue
    const wave = Math.sin(x * 0.63 + z * 0.31) + 0.58 * Math.cos(z * 1.52 - x * 0.42)
    if (t > 0.71 + 0.21 * random() + wave * 0.075 + (x < 257 ? 0.10 : 0)) continue
    const y = d > 0 ? marshLevel - 0.056 : marshBed(x, z, H(x, z)).y - 0.061
    const tall = 0.5 + 0.5 * Math.sin(0.15 * x - 0.36 * z + wave * 0.56)
    const height = 1.28 + 0.17 * wave + random() * 0.38 + 0.34 * tall - 0.25 * t
      - Math.max(0, 1 - t * 8) * 0.61
    if (random() < 0.13) reed(x, y, z, height)
    ink.setHex([0x3a592d, 0x43662d, 0x355622, 0x4d6730, 0x335438][i % 5])
    ink.multiplyScalar(0.77 + random() * 0.35 + 0.28 * Math.max(0, 1 - t * 8))
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + random() * 0.61
      blade(
        x + 0.16 * Math.sin(a),
        y,
        z + 0.16 * Math.cos(a),
        height * (0.58 + random() * 0.47),
        0.016 + 0.023 * t,
        0.12 + random() * 0.29,
        a,
      )
    }
  }
  // Lower blades reach into the lake in uneven tongues along the
  // western shore. Leave small glints and patches of water between them.
  for (let i = 0; i < 3700; i++) {
    const x = 245 + random() * 24
    const z = -132 - random() * 36
    const d = marshDepth(x, z)
    if (d < 0.38 || z < -156 + 6 * Math.sin(x * 0.37) + (x - 253) * 0.88) continue
    const y = marshLevel - 0.051
    const height = 1.08 + 0.45 * Math.cos(x * 0.42 + z * 0.35) + random() * 0.57
    ink.setHex(i % 3 ? 0x47692f : 0x5f783b)
    for (let k = 0; k < 4; k++) blade(x, y, z, height * (0.68 + random() * 0.32), 0.041, random() * 0.45, k * 2.4 + i)
  }
  // Willow stools close up the lower gaps between the alder crowns.
  // They are set back from the lip so the tracks and sleepers stay clear.
  for (const [bx, bz] of bankClumps) {
    if (bz > -108) continue
    for (let i = 0; i < 13; i++) {
      const x = bx + (random() - 0.5) * 3.5
      const z = bz + (random() - 0.5) * 5.7
      if (marshDepth(x, z) > 0.03 || meadowMargin(x, z) < 0.2) continue
      const y = marshBed(x, z, H(x, z))?.y ?? H(x, z)
      shrubs.push(x, y - 0.11, z, 1.5 + random() * 2.11, i % 2 ? 5 : 7, random(), random(), random())
    }
  }
  // Low brush on the western strip between the reed bed and the siding.
  for (let i = 0; i < 178; i++) {
    const z = -131 - random() * 43
    const x = 249 + 0.46 * (z + 131) + random() * 9
    if (marshDepth(x, z) > -2 || roads.blocked(x, z, null, 1.35)) continue
    shrubs.push(x, H(x, z) - 0.05, z, 1.33 + random() * 2.36, i % 2 ? 5 : 7, random(), random(), random())
  }
  // Finer stems and soft tussocks bridge the change in height from
  // wet silt to the gravel where a broad blade would look oversized.
  for (let i = 0; i < 510; i++) {
    const u = 0.12 + random() * 1.86
    const w = (0.73 + random() * 1.69) * (i % 3 ? 1 : -1)
    const x = 278.8 - (10 * u + 2.1 * w) / Math.hypot(10, 2.1)
    const z = -105.2 + (2.1 * u - 10 * w) / Math.hypot(10, 2.1)
    const y = Math.max(marshLevel, marshBed(x, z, H(x, z))?.y ?? H(x, z)) - 0.058
    ink.setHex(i % 3 ? 0x345626 : 0x44622b)
    for (let j = 0; j < 6; j++)
      blade(x, y, z, 0.26 + random() * 0.37, 0.008, 0.51 + random() * 0.34, j * 2.4 + u)
  }
  // As the graphics card takes them.
  function finish() {
    const part = {
      position: new Float32Array(position), colour: new Float32Array(colour), bend: new Float32Array(bend),
      index: new (bend.length / 2 > 65535 ? Uint32Array : Uint16Array)(index),
    }
    position.length = colour.length = bend.length = index.length = 0
    return part
  }
  const stand = finish()

  // Follow the mapped waterline all the way around the lake. Most reed
  // beds peter out before the open water. A few reach several metres in.
  const ring = streams.railLake?.[1] ?? []
  for (const [i, [x, z]] of ring.entries()) {
    const [u, v] = ring[(i + 1) % ring.length]
    const len = Math.hypot(u - x, v - z)
    if (!len || Math.min(z, v) > -147) continue
    const dx = (u - x) / len, dz = (v - z) / len
    for (let s = random() * 0.13; s < len; s += 0.07 + random() * 0.097) {
      const a = x + dx * s, b = z + dz * s
      if (b > -147) continue
      const growth = 0.52 + 0.29 * Math.cos(a * 0.25 + b * 0.19) + 0.22 * Math.sin(a * 0.48 - b * 0.27)
      if (growth < random() * 0.43) continue
      const reach = 0.04 + random() ** 1.7 * (0.59 + growth ** 2 * 2.8)
      const px = a + dz * reach, pz = b - dx * reach
      const height = 0.19 + 1.02 * growth + 0.23 * random()
      ink.setHex(i % 2 ? 0x536e34 : 0x637739)
      ink.multiplyScalar(0.6 + random() * 0.63)
      for (let k = 0; k < 5; k++) {
        blade(px, marshLevel - 0.052, pz, height * (0.64 + random() * 0.54), 0.021, random() * 0.48, s + 2.4 * k)
      }
      if (random() < 0.077) reed(px, marshLevel - 0.05, pz, height * 1.12)
      if (random() < 0.078) {
        const w = 0.49 + random() * 2.19, bx = a - dz * w, bz = b + dx * w
        const by = streams.treeGround(bx, bz)
        if (by < marshLevel || roads.blocked(bx, bz, null, 1)) continue
        const low = Math.max(0, 1 - Math.hypot(bx - 260, bz + 378) / 22)
        const h = 0.41 + (1.85 - 1.61 * low) * growth
        shrubs.push(bx, by, bz, h, i % 2 ? 7 : 5, random(), random(), random())
      }
    }
  }
  // Separate draw range for the distant garden pond. Match the local
  // water level and leave a break at the end of the path.
  const fringe = finish()
  let pond
  if (gardenPond) {
    const [level, bank] = gardenPond
    for (const [i, [x, z]] of bank.entries()) {
      const [a, b] = bank[(i + 1) % bank.length]
      const len = Math.hypot(x - a, z - b)
      for (let d = 0; d < len; d += 0.12) {
        const u = x + (a - x) * d / len, v = z + (b - z) * d / len
        const cover = Math.cos(0.4*u + 0.16*v) + Math.sin(0.24*v)
        const landing = Math.hypot(u - 1984, v - 170)
        if (landing < 8.5 && landing > 0.86 && random() < 0.51) {
          const px = u - (b - z) * random() * 1.28 / len
          const pz = v + (a - x) * random() * 1.28 / len
          const r = 0.055 + random() ** 3 * 0.26
          stones.push(random() * 6.28, r, r * 0.58, r * 0.81, px, streams.treeGround(px, pz) - r * 0.08, pz)
        }
        if (landing < 5.5) {
          // Low sedge roots on both lips of the approach, clear of the path.
          if (landing < 0.94 || random() < 0.22) continue
          const reach = random() * 1.48 - 1.15
          const px = u + (b - z) * reach / len, pz = v - (a - x) * reach / len
          const y = Math.max(level, streams.treeGround(px, pz)) - 0.043
          const size = (0.18 + 0.14 * Math.sin(u * 3) + 0.25 * random()) * Math.min(1, landing / 3.2)
          ink.setHex(random() < 0.38 ? 0x9ea040 : 0x537432)
          for (let j = 0; j < 12; j++) blade(px, y, pz, size * (0.55 + random()), 0.017, random(), 2.4 * j + d)
          continue
        }
        if (cover < -0.46) continue
        const reach = random() * (1.48 + cover)
        const px = u + (b - z) * reach / len, pz = v - (a - x) * reach / len
        const height = 0.63 + 0.31 * cover + random() * 0.38
        ink.setHex(i % 2 ? 0x607537 : 0x596d39)
        for (let j = 0; j < 6; j++) blade(px, level - 0.072, pz, height * (0.62 + 0.46 * random()), 0.018, random() * 0.45, j * 2.4 + d)
        if (random() < 0.13) reed(px, level - 0.055, pz, height * 1.14)
      }
    }
    pond = finish()
  }
  return { stand, fringe, pond, shrubs: new Float64Array(shrubs), grass: new Float64Array(grass), stones: new Float64Array(stones) }
}

// The worker grows the same bank for both games. Cut back only the tall
// willow on the two winch approaches before these stems are planted.
function clearBanks(shrubs) {
  const { west, east, z, half } = crossing
  let n = 0
  for (let i = 0; i < shrubs.length; i += 8) {
    const x = shrubs[i]
    if (x > west - 2 && x < east + 2 && Math.abs(shrubs[i + 2] - z) < half + 1.2) continue
    if (n < i) shrubs.copyWithin(n, i, i + 8)
    n += 8
  }
  return shrubs.subarray(0, n)
}

export function marshPlants(scene, season, H, growth) {
  const { stand, fringe: sparse, pond: far } = growth
  if (story()) growth.shrubs = clearBanks(growth.shrubs)
  function shape({ position, colour, bend, index }) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(position, 3))
    geometry.setAttribute('color', new T.BufferAttribute(colour, 3))
    geometry.setAttribute('bend', new T.BufferAttribute(bend, 2))
    geometry.setIndex(new T.BufferAttribute(index, 1))
    return geometry
  }
  const geometry = shape(stand)
  // The dense stand at the footbridge is small in metres but contains
  // hundreds of thousands of faces. Skip the parts behind the camera.
  geometry.userData.cellSpan = 15
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const clock = { value: 0 }
  const alders = landingAlders(scene, season, clock, H)
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = clock
    shader.uniforms.weather = season
    shader.vertexShader =
      'uniform float breeze; uniform vec3 weather; attribute vec2 bend;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float gust=sin(position.x*1.51+position.z*.63+1.76*breeze);
      transformed.xz+=vec2(.031,.016)*gust*bend.x*(1.-.84*weather.z);
      // Wind flexes the tips more than the middle. Snow compresses
      // each vertex by its actual height above the root.
      transformed.y-=weather.z*bend.y;
      // Compressed stalks splay out over the snow. Neighbouring stems
      // lean together, with the tips bent farther than the lower stem.
      if(weather.z>0. && position.z> -163. && position.z< -107. && position.x>235. && position.x<279.){
        vec2 lean=sin(position.xz*vec2(7.,9.)+position.zx*vec2(3.,-5.));
        transformed.xz+=weather.z*.21*min(bend.x,1.4)*bend.y*lean;
      }
      float light=dot(vColor.rgb,vec3(.27,.65,.08));
      vec3 straw=vec3(1.52,1.01,.437)*light;
      vColor.rgb=mix(vColor.rgb,straw,min(1.,weather.y*.806+weather.z));
      vColor.rgb+=weather.z*smoothstep(.61,1.28,bend.x)*vec3(.065,.071,.08);
      `,
      )
  }
  const mesh = new T.Mesh(geometry, mat)
  const fringe = new T.Mesh(shape(sparse), mat)
  scene.add(mesh, fringe)
  const pond = far && new T.Mesh(shape(far), mat)
  if (pond) scene.add(pond)
  return (time, x, z) => {
    clock.value = time
    const distance = Math.hypot(x - 274, z + 104)
    mesh.visible = distance < 196
    fringe.visible = Math.hypot(x - 248, z + 257) < 351
    if (pond) pond.visible = Math.hypot(x - 1990, z - 185) < 195
    // Keep the landing's alder clumps in view with the surrounding reed bed.
    alders.visible = mesh.visible
  }
}
