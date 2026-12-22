import * as T from 'three'
import { school, schoolPines, schoolSnags } from './stadiumPlan.js'
import { outcrop } from './outcrop.js'
import { schoolSite } from './schoolLedges.js'
import { woodland } from './undergrowth.js'
import { pineSprays } from './bogForest.js'

export function schoolRock(scene, H, season, assets, plants, overcast) {
  const level = outcrop(scene, schoolSite, H, season, assets)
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
