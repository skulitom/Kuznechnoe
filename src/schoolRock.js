import * as T from 'three'
import { school, schoolPines, schoolSnags } from './stadiumPlan.js'
import { outcrop } from './outcrop.js'
import { schoolSite } from './schoolLedges.js'
import { woodland } from './undergrowth.js'
import { pineSprays } from './bogForest.js'

export function schoolRock(scene, H, season, assets, plants, overcast, shape) {
  const level = outcrop(scene, schoolSite, H, season, assets, shape)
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
  const spray = (x, y, z, size) => needles.push([x, y, z, 1.28 * size])
  const trunks = schoolPines.map(([u, v, h, radius]) => {
    const trunk = []
    tree(...school.point(u, v), h, radius, true, spray, trunk)
    return trunk
  })
  // Lower skirts of the pines on the sheltered side of the first
  // ledge. The trees in the cutover retain only their high crowns.
  for (const [index, [u, v, h, radius]] of schoolPines.entries()) {
    if (v < -126) continue
    const trunk = trunks[index]
    for (let i = 0; i < 12; i++) {
      const t = (trunk.length - 1) * (.18 + .026 * i), j = Math.floor(t)
      const start = trunk[j].clone().lerp(trunk[j + 1], t - j)
      const angle = i * 2.41 + u, reach = h * (.09 + .105 * rand())
      const delta = new T.Vector3(Math.cos(angle) * reach, rand() * .72 - .52, Math.sin(angle) * reach)
      const elbow = start.clone().addScaledVector(delta, .48)
      elbow.y -= .18
      const end = start.clone().add(delta)
      wood(start, elbow, radius * .19, .022, 0x4c4239)
      wood(elbow, end, .022, .009, 0x473f36)
      if (rand() > .12) {
        spray(end.x, end.y, end.z, .94 + .56 * rand())
        spray(elbow.x, elbow.y, elbow.z, 1.25)
      }
    }
  }
  for (const [u, v, h, r] of schoolSnags) {
    const bottom = point(u, v, -.16), top = point(u, v, h)
    top.x += rand() * 1.1 - .55
    top.z += rand() * .84 - .42
    wood(bottom, top, r, .025, 0x534a3e)
    plants.posts.push(bottom.x, top.y, bottom.z, r)
    for (let i = 0; i < 19; i++) {
      const fork = bottom.clone().lerp(top, .2 + .04 * i + rand() * .035)
      const angle = i * 2.4 + u, len = .1 + rand() ** 1.4 * 1.59
      const end = fork.clone().add(new T.Vector3(Math.cos(angle) * len, rand() * .82 - .33, Math.sin(angle) * len))
      wood(fork, end, .029, .006, 0x54473a)
      if (len < .66) continue
      for (const sign of [-1, 1]) {
        const side = end.clone().add(new T.Vector3(sign * .37 * Math.sin(angle), rand() * .78, -sign * .36 * Math.cos(angle)))
        wood(fork.clone().lerp(end, .43 + rand() * .5), side, .015, .003, 0x473b35)
      }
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
  function youngPine(u, v, h) {
    const [x, z] = school.point(u, v)
    if (ground(x, z) > H(x, z) + .16) return
    const base = point(u, v, -.055), top = point(u, v, h)
    top.x += .18 * h * (rand() - .5)
    top.z += .18 * h * (rand() - .5)
    wood(base, top, .022, .005, 0x674833)
    for (let k = 0; k < 9; k++) {
      const t = .18 + .078 * k + rand() * .06, a = 2.41 * k + u
      const start = base.clone().lerp(top, t)
      const r = h * (.32 - .21 * t) * (.76 + rand() * .44)
      const end = start.clone().add(new T.Vector3(Math.cos(a) * r, (.08 + .17 * rand()) * h, Math.sin(a) * r))
      wood(start, end, .01, .004, 0x604636)
      spray(end.x, end.y, end.z, r * 1.89)
    }
    spray(top.x, top.y, top.z, h * .28)
  }
  for (const [u, v, h] of [[4.1, -107, .83], [7.9, -108.2, .67], [2.9, -117, 1.18],
    [6.2, -122, .75], [9.1, -123.6, .61], [12.5, -125, .93], [5.4, -132.3, .95],
    [9.3, -131.2, .47], [9.8, -131.7, .65], [10.1, -132, .37]]) youngPine(u, v, h)
  for (let i = 0; i < 40; i++) {
    const a = rand() * 35 - 12, b = rand() * 53 - 150
    const count = 1 + Math.floor(5 * rand())
    for (let j = 0; j < count; j++) {
      const u = a + rand() * 4 - 2, v = b + rand() * 3 - 1.5
      if (Math.abs(u - 6) < 1.3 && v > -128) continue
      youngPine(u, v, .27 + rand() ** 1.7 * 1.04)
    }
  }
  // Bare switch-like shoots in the snow on the brow, then a belt of
  // coppice behind the stumps. Sink each stem into its own contact point.
  function thicket(u, v, height) {
    const root = point(u, v, -.08)
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + v, h = height * (.42 + .65 * rand())
      const end = root.clone().add(new T.Vector3(.38 * h * Math.cos(a), h, .38 * h * Math.sin(a)))
      wood(root, end, .012, .003, 0x4e3b2d)
      for (let k = 0; k < 3; k++) {
        const tip = end.clone().add(new T.Vector3(.27 * h * Math.sin(a + k * 2), h * (rand() - .75) * .6, .28 * h * Math.cos(a + k * 2)))
        wood(root.clone().lerp(end, .24 + .2 * k), tip, .006, .002, 0x493930)
      }
    }
  }
  for (const clump of [[7.6, -114.1, .89], [8.8, -113.3, .77], [6.6, -114, .68],
    [5.9, -112.8, .63], [10.2, -112, .68], [-.1, -106.8, .84], [12, -110, .91]]) thicket(...clump)
  for (let i = 0; i < 30; i++) thicket(-11 + rand() * 34, -143 - rand() * 14, 1 + rand() * 2.6)
  // Dark weathered trunks on the exposed brow.
  finish().material.color.setRGB(.49, .57, .62)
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
    if (!rim && v > -151) continue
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
