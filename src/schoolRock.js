import * as T from 'three'
import { school, schoolPines, schoolSnags } from './stadiumPlan.js'
import { minerals } from './granite.js'
import { woodland } from './undergrowth.js'
import { pineSprays } from './bogForest.js'

// In school coordinates, v decreases uphill. Long shallow caps break
// into steeper, jointed faces towards the school. The gaps between the
// two upper shelves leave a natural passage into the young pine stand.
// [centre u, v, half-length, half-depth, rise, skew]
const shelves = [
  [-5, -98, 6.5, 3.1, 1.09, -.12], [1, -99.7, 6.4, 4.9, 1.38, .22],
  [8.8, -99.2, 6.4, 3.6, .96, -.17], [15, -101, 4.7, 3.4, 1.17, -.24],
  [9.5, -104.2, 5.9, 2.65, 1.58, -.22], [3.1, -104.3, 3.9, 2.35, 1.14, -.15],
  [9.8, -110, 3.3, 2.6, 1.27, .35], [5.4, -109.1, 2.7, 1.65, .73, -.18],
  [20, -102.2, 3.6, 2.9, .85, .23], [-10, -104.8, 3.9, 2.7, .73, .19],
  [-4.1, -114, 6.6, 3.7, .86, -.21], [1, -113, 3.3, 2.1, .64, .22],
  [12.8, -114.6, 5.5, 2.8, 1.15, -.08], [20, -115.9, 4.7, 2.7, 1.08, .22],
  [4.4, -112.9, 1.2, .83, .51, .13], [7.6, -113.2, .96, .77, .32, .27],
  [-1.7, -110.5, 1.86, 1.32, .64, -.38], [11.5, -112, 2.1, 1.15, .54, .16],
  [14, -120, 6, 2.6, .84, -.29], [-6, -124, 5.8, 2.5, .67, .17],
  [-9.6, -135, 6.7, 4.3, 1.26, .24], [-2, -135.1, 4.4, 2.5, .84, -.15],
  [18, -138, 5.5, 2.9, .92, -.17], [22, -139, 3.4, 3.2, 1.3, .3],
  [-5.4, -148, 5.8, 2.7, .8, -.12], [1, -149, 4.1, 2.6, .68, .22],
  [-7, -131.5, 2.43, 1.44, .54, .19], [-.92, -132.6, 1.82, .91, .39, -.2],
  [2.6, -131.4, 1.85, 1.34, .31, -.17], [11, -130, 2.4, 1.72, .46, .36],
  [16, -136.3, 2.2, .91, .51, -.11], [9, -141, 1.35, 1.36, .64, -.5],
  [2, -126, .98, .81, .48, -.35], [4, -140, 2.65, 1.9, .44, .24],
]

// Sample each patch only around its footprint. Both the walking height
// and the rendered triangles use the same diagonal and the same vertices.
export function schoolRockSurface(H) {
  const step = .25, left = -19, top = -155, cols = 193, rows = 257
  const relief = new Float32Array(cols * rows).fill(-.48)
  for (const [x, z, a, b, height, skew] of shelves) {
    const span = b + a * Math.abs(skew) + 1
    const minRow = Math.max(0, Math.floor((z - span - top) / step))
    const minCol = Math.max(0, Math.floor((x - a - 1 - left) / step))
    for (let j = minRow; j < rows && j <= (z + span - top) / step; j++) {
      for (let i = minCol; i < cols && i <= (x + a + 1 - left) / step; i++) {
        const u = left + i * step, v = top + j * step
        const dx = u - x, dz = v - z - skew * dx
        const seam = Math.sin(u * 1.22 + v * .65) + .46 * Math.cos(v * 2.1 - u * 1.93)
        const r = Math.hypot(dx / a, dz / b) + .045 * seam
        const cut = Math.abs(Math.sin(.58 * u + .21 * v + .12 * seam))
        const cap = height * (1 - .29 * r * r) + .065 * seam + .055 * dz - .156 * Math.exp(-cut * 7)
        const edge = (1 - r) * b - .38 * Math.exp(-cut * 5)
        const y = Math.min(cap, .06 + edge * (1.95 + 1.21 * Math.tanh(dz))) - .09 * Math.exp(-Math.abs(edge - .36) * 6)
        const k = j * cols + i
        relief[k] = Math.max(relief[k], y)
      }
    }
  }
  const positions = [], indices = []
  const lookup = new Int32Array(relief.length).fill(-1)
  function vertex(k) {
    if (lookup[k] >= 0) return lookup[k]
    const [x, z] = school.point(left + (k % cols) * step, top + Math.floor(k / cols) * step)
    lookup[k] = positions.length / 3
    positions.push(x, H(x, z) + relief[k], z)
    return lookup[k]
  }
  const visible = k => Math.max(relief[k], relief[k + 1], relief[k + cols], relief[k + cols + 1]) > -.4
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const k = j * cols + i
    if (!visible(k)) continue
    const a = vertex(k), b = vertex(k + 1), c = vertex(k + cols), d = vertex(k + cols + 1)
    indices.push(a, c, b, b, c, d)
  }
  const geo = new T.BufferGeometry()
  const points = new T.Float32BufferAttribute(positions, 3)
  geo.setAttribute('position', points)
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox
  const y = k => points.getY(lookup[k])
  function level(x, z, base) {
    if (x < min.x || x > max.x || z < min.z || z > max.z) return base
    const [u, v] = school.axes(x, z)
    const a = (u - left) / step, b = (v - top) / step
    if (a < 0 || a >= cols - 1 || b < 0 || b >= rows - 1) return base
    const i = Math.floor(a), j = Math.floor(b), k = j * cols + i
    if (!visible(k)) return base
    const s = a - i, t = b - j
    const h = s + t <= 1
      ? y(k) * (1 - s - t) + y(k + 1) * s + y(k + cols) * t
      : y(k + cols + 1) * (s + t - 1) + y(k + 1) * (1 - t) + y(k + cols) * (1 - s)
    return Math.max(base, h)
  }
  return { geo, level }
}

export function schoolRock(scene, H, season, assets, plants, overcast) {
  const { geo, level } = schoolRockSurface(H)
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = s => {
    minerals(s, assets)
    s.uniforms.season = season
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      rockP=position;
      rockN=normal;
    `)
    s.fragmentShader = 'uniform vec3 season;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 n=normalize(rockN);
      vec3 stone=granite(rockP,n,0.,0.,vViewPosition.z);
      vec3 w=n*n;
      float flakes=planeMix(fragments,rockP*1.57,w).g;
      float flecks=planeMix(crust,rockP*.65,w).g;
      float drift=smoothstep(.42,.59,n.y+1.75*(flakes-.29)+.96*(flecks-.24));
      vec3 snow=vec3(.71,.79,.91)*(.86+.32*flecks+.13*flakes);
      stone*=mix(.23,.96,smoothstep(.24,.81,n.y));
      diffuseColor.rgb=mix(stone,snow,season.z*drift);
    `)
  }
  const ledge = new T.Mesh(geo, mat)
  ledge.castShadow = ledge.receiveShadow = true
  scene.add(ledge)
  plantSlope(scene, H, season, assets, plants, overcast, (x, z) => level(x, z, H(x, z)))
  return level
}

function plantSlope(scene, H, season, assets, plants, overcast, ground) {
  let seed = 918726
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { tree, wood, finish } = woodland(scene, H, assets, plants, rand, ground)
  const point = (u, v, h) => {
    const [x, z] = school.point(u, v)
    return new T.Vector3(x, ground(x, z) + h, z)
  }
  const sprout = (u, v, h, birch = false) => {
    const kind = Math.floor(4 * rand())
    plants.trees.push([...school.point(u, v), h, birch ? kind : -1 - kind])
  }
  const needles = []
  const spray = (x, y, z, size) => needles.push([x, y, z, 1.14 * size])
  for (const [u, v, h, radius] of schoolPines) tree(...school.point(u, v), h, radius, true, spray)
  for (const [u, v, h, r] of schoolSnags) {
    const bottom = point(u, v, -.16), top = point(u, v, h)
    top.x += rand() * .65 - .32
    wood(bottom, top, r, .025, 0x695c4d)
    for (let i = 0; i < 19; i++) {
      const fork = bottom.clone().lerp(top, .22 + .039 * i)
      const angle = i * 2.4, len = .38 + rand() * 1.1
      const end = fork.clone().add(new T.Vector3(Math.cos(angle) * len, rand() * .72 - .19, Math.sin(angle) * len))
      wood(fork, end, .031, .007, 0x54473a)
      const side = end.clone().add(new T.Vector3(.23 * Math.sin(angle), .34, -.36 * Math.cos(angle)))
      wood(fork.clone().lerp(end, .64), side, .018, .004, 0x473b35)
    }
  }
  // Low cut trunks in the open area. Keep the dark bark visible below a
  // thin snow cap in winter, and the lighter end grain in the warm seasons.
  const cut = []
  for (let i = 0; i < 36; i++) {
    const u = -14 + 36 * rand(), v = -154 + 31 * rand()
    const h = .1 + .22 * rand(), r = .078 + .117 * rand()
    const [x, z] = school.point(u, v)
    if (ground(x, z) > H(x, z) + .1) continue
    const end = point(u, v, h)
    wood(point(u, v, -.24), end, r * 1.21, r, 0x534332)
    cut.push([end, r])
  }
  const caps = new T.InstancedMesh(new T.CylinderGeometry(.92, 1, 1, 9), new T.MeshLambertMaterial(), cut.length)
  caps.material.onBeforeCompile = s => {
    s.uniforms.season = season
    s.fragmentShader = 'uniform vec3 season;\n' + s.fragmentShader.replace('#include <color_fragment>',
      'diffuseColor.rgb=mix(vec3(.38,.23,.12),vec3(.78,.84,.91),season.z);')
  }
  cut.forEach(([p, r], i) => caps.setMatrixAt(i, new T.Matrix4().makeScale(r, .046, r).setPosition(p)))
  caps.receiveShadow = true
  scene.add(caps)
  // Partly buried fallen pine at the top of the first notch.
  const butt = point(1.5, -111.8, .15), tip = point(4.1, -112, .06)
  wood(butt, tip, .091, .042, 0x534234)
  for (let j = 1; j < 6; j++) {
    const start = butt.clone().lerp(tip, j / 6)
    wood(start, start.clone().add(new T.Vector3(.18, rand() * .41, .17)), .027, .006, 0x46382f)
  }
  // Open whorls on the knee-high pines. The same sprays frost over
  // as the crowns of the mature trees in winter.
  for (let i = 0; i < 76; i++) {
    const u = -11 + rand() * 32, v = -148 + rand() * 54
    const [x, z] = school.point(u, v)
    if (ground(x, z) > H(x, z) + .11 || (Math.abs(u - 6) < 1.3 && v > -128)) continue
    const h = .42 + rand() ** 1.6 * 1.12
    const base = point(u, v, -.055), top = point(u, v, h)
    wood(base, top, .022, .005, 0x674833)
    for (let k = 0; k < 9; k++) {
      const t = .24 + .083 * k, a = 2.41 * k + u
      const start = base.clone().lerp(top, t)
      const r = h * (.303 - .21 * t)
      const end = start.clone().add(new T.Vector3(Math.cos(a) * r, .099 * h, Math.sin(a) * r))
      wood(start, end, .01, .004, 0x604636)
      spray(end.x, end.y, end.z, r * 1.64)
    }
    spray(top.x, top.y, top.z, h * .28)
  }
  finish()
  pineSprays(scene, needles, season, overcast, rand)

  // Two slender birches between the brow and the west wing.
  plants.trees.push([...school.point(3.2, -84), 13.5, 0], [...school.point(1.1, -85.8), 12.3, 1])
  for (const t of [[-10, -89, 11], [-13, -90, 9], [0, -91, 4.6], [18, -90, 8.6],
    [12.2, -98, 1.4], [9, -94, 1.6], [1, -96, 1.1], [5, -97, .72],
    [3, -108, .88], [9.8, -112.6, .79], [11, -114, .64], [5, -116, .85],
    [8.7, -103, .78], [4.1, -104, .65], [-1, -117, 8.2], [12, -118, 9.6],
    [-4, -115, 12.2], [16, -119, 12], [-8, -120, 10.2], [19, -121, 10.6],
    [2, -121.3, 8.3], [9.8, -120, 6.75], [23, -144, 14.2]]) sprout(...t)
  // The tall trees behind the lip give way to low, patchy regrowth.
  for (let i = 0; i < 245; i++) {
    const u = -22 + rand() * 53, v = -168 + rand() * 74
    const rim = u < -15 || u > 25
    if (!rim && v > -115 && Math.abs(u - 6) < 12) continue
    const [x, z] = school.point(u, v)
    if (ground(x, z) > H(x, z) + .27) continue
    const h = rim ? 2.7 + rand() * 8 : .31 + rand() ** 2 * 1.54
    sprout(u, v, h, rim ? i % 3 !== 1 : i % 5 === 0)
  }
  for (let i = 0; i < 128; i++) {
    const u = -16 + rand() * 36, v = -168 + rand() * 16
    sprout(u, v, .8 + rand() * 2.8, true)
  }
  for (let i = 0; i < 710; i++) {
    const u = rand() * 44 - 16, v = -155 + 68 * rand()
    const [x, z] = school.point(u, v)
    if (ground(x, z) - H(x, z) > .072) continue
    plants.meadow.push(x, H(x, z) - .023, z, .21 + rand() * .53)
  }
}
