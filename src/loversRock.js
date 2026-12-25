import * as T from 'three'
import { stepwise } from './frameBudget.js'
import { outcrop, rockRoots } from './outcrop.js'
import { outcrops } from './outcropShape.js'
import { woodland } from './undergrowth.js'
import { pineSprays } from './bogForest.js'
import { deadTree, hearth, jointNear, ledgePlants, lilies, loversSites, poles, ringRadius, rockPines, summit } from './loversRockPlan.js'
import { seamPlants } from './knollPlants.js'

const { sin, cos, PI } = Math
const V = (...p) => new T.Vector3(...p)

// Wind and thin soil keep these pines short, with flat tops and low boughs.
export function rockPine([x, z, h, r], floor, tree, wood, spray, rand) {
  if (h > 5) {
    const trunk = []
    tree(x, z, h, r, true, (a, b, c, size) => spray(a, b, c, 1.3 * size), trunk)
    for (let i = 0; i < 9; i++) {
      const t = (trunk.length - 1) * (0.26 + 0.045 * i), k = Math.floor(t), start = trunk[k].clone().lerp(trunk[k + 1], t - k)
      const a = 2.4 * i + x, reach = h * (0.12 + 0.1 * rand()), tip = start.clone().add(V(cos(a) * reach, 0.5 * rand() - 0.3, sin(a) * reach))
      wood(start, tip, r * 0.2, 0.01, 0x5a4a3b)
      spray(tip.x, tip.y, tip.z, 0.8 + 0.5 * rand())
    }
    return
  }
  const base = V(x, floor(x, z) - 0.06, z), top = base.clone().add(V((rand() - 0.5) * 0.24 * h, h, (rand() - 0.5) * 0.24 * h))
  wood(base, top, r, 0.006, 0x6d5644)
  const whorls = Math.round(5 + 2.2 * h)
  for (let i = 0; i < whorls; i++) {
    const t = 0.14 + 0.8 * (i + 0.4 * rand()) / whorls, start = base.clone().lerp(top, t)
    for (let j = 0; j < 5; j++) {
      const a = 1.257 * j + 2.4 * i + rand() * 0.6, reach = h * (0.36 - 0.27 * t) * (0.7 + 0.5 * rand())
      const tip = start.clone().add(V(cos(a) * reach, reach * (0.18 + 0.4 * rand()), sin(a) * reach))
      wood(start, tip, r * 0.3, 0.004, 0x64503f)
      spray(tip.x, tip.y, tip.z, Math.max(0.17, reach * 0.62))
      if (reach > 0.3) spray((tip.x + start.x) / 2, (tip.y + start.y) / 2 + 0.03, (tip.z + start.z) / 2, reach * 0.5)
    }
  }
  spray(top.x, top.y, top.z, 0.24 * h ** 0.6)
}

// `H` is the bare ground and `cliffTop` the ground with the faces of the wall on it.
export function loversRock(scene, H, cliffTop, season, overcast, assets, plants, shapes = []) {
  const sites = loversSites(H), level = outcrops(sites, sites.map((site, i) => outcrop(scene, site, cliffTop, season, assets, shapes[i])))
  const floor = (x, z) => level(x, z, cliffTop(x, z))
  let seed = 730461
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { tree, wood, finish } = woodland(scene, H, assets, plants, rand, floor)

  const needles = [], spray = (x, y, z, size) => needles.push([x, y, z, size])
  for (const pine of rockPines) rockPine(pine, floor, tree, wood, spray, rand)
  pineSprays(scene, needles, season, overcast, rand)

  // The dead tree at the edge, silver-grey and twisted, with short broken limbs.
  let at = V(deadTree.x, floor(deadTree.x, deadTree.z) - 0.1, deadTree.z)
  const dead = [at]
  const joints = 14, girth = (t) => deadTree.r * (1 - 0.86 * t)
  for (let i = 1; i <= joints; i++) {
    const next = at.clone().add(V(0.1 * sin(i * 0.95), deadTree.h / joints, 0.09 * cos(i * 1.2)))
    wood(at, next, girth((i - 1) / joints), girth(i / joints), 0xa79a86)
    dead.push((at = next))
  }
  for (let i = 0; i < 14; i++) {
    const k = 4 + ((i * 7) % 10), start = dead[k], a = 2.4 * i, reach = (0.3 + 0.75 * rand()) * (1.25 - k / 20)
    const elbow = start.clone().add(V(cos(a) * reach * 0.55, 0.12 + 0.14 * rand(), sin(a) * reach * 0.55))
    const bend = elbow.clone().add(V(cos(a + 0.6) * reach * 0.3, 0.16 * rand() - 0.02, sin(a + 0.6) * reach * 0.3))
    wood(start, elbow, 0.022, 0.014, 0x9c8f7c)
    wood(elbow, bend, 0.014, 0.008, 0x9c8f7c)
    wood(bend, bend.clone().add(V(cos(a - 0.3) * reach * 0.35, 0.2 * rand() - 0.06, sin(a - 0.3) * reach * 0.35)), 0.008, 0.003, 0x9c8f7c)
  }

  // The pole and its brace, grey and split by the weather.
  const [post, brace] = poles, foot = (p) => V(p.x, H(p.x, p.z) - 0.3, p.z)
  const head = foot(post).add(V(0, post.h + 0.3, 0))
  wood(foot(post), head, post.r * 1.12, post.r * 0.82, 0x857a69)
  const meet = foot(post).lerp(head, 0.76), lean = foot(brace)
  wood(lean, lean.clone().lerp(meet, 1.05), brace.r * 1.1, brace.r * 0.85, 0x7b705f)
  // Wire binding where they meet, and an old hook near the top.
  for (let i = -2; i <= 2; i++) wood(meet.clone().add(V(-0.17, i * 0.05 - 0.3, 0.1)), meet.clone().add(V(0.14, i * 0.05 - 0.27, -0.1)), 0.008, 0.008, 0x4a4037)
  wood(head.clone().add(V(0, -0.35, 0)), head.clone().add(V(0.3, -0.3, 0.12)), 0.014, 0.012, 0x40403e)

  // Charred ends of old firewood.
  for (let i = 0; i < 9; i++) {
    const a = 2.4 * i, r = 0.1 + 0.3 * rand(), x = hearth[0] + r * cos(a), z = hearth[1] + r * sin(a), y = floor(x, z) + 0.035
    const turn = a + 1 + rand(), long = 0.1 + 0.17 * rand()
    wood(V(x, y, z), V(x + long * cos(turn), y + 0.02, z + long * sin(turn)), 0.026, 0.018, 0x1b1816)
  }
  finish()
  rockRoots(scene, rockPines.filter((p) => p[2] > 3).map(([x, z, , r]) => [x, z, Math.max(0.09, r)]), floor, assets)
  // Yellow grass in the hollows of the rock and round its edge.
  for (let i = 0; i < 1500; i++) {
    const x = 698 + 72 * rand(), z = 424 + 76 * rand(), h = 0.16 + 0.24 * rand(), y = floor(x, z)
    const over = y - cliffTop(x, z)
    // On the rock grass finds soil only where the joints lie deep.
    if (over > 0.02 && (floor(x + 0.35, z) + floor(x - 0.35, z) + floor(x, z + 0.35) + floor(x, z - 0.35)) / 4 - y < 0.028) continue
    if (over > 0.9) continue
    plants.meadow.push(x, y - 0.02, z, h)
  }
  // The small things do not show from the far side of the woods. They are made once the
  // town has appeared, or when someone comes near.
  const small = new T.Group(), inside = new T.Group()
  small.name = "lovers' rock"
  small.position.set(summit[0], H(...summit), summit[1])
  inside.position.copy(small.position).negate()
  small.add(inside)
  small.visible = false
  scene.add(small)
  let show
  const furnish = stepwise(function* () {
    hearthMark(inside, floor, assets, season)
    rings(inside, H, assets, season)
    yield
    show = lilyPatches(inside, H, season)
    return small
  }, small, 260)
  const update = (eye) => {
    small.visible = Math.hypot(eye.x - summit[0], eye.z - summit[1]) < 260
    if (small.visible) {
      furnish()
      show(eye)
    }
  }
  // The wild plants of one corner of 16 m.
  const seams = seamPlants(sites.map(({ box }) => box), floor, cliffTop, sites[0].keep, jointNear, 16)
  const grown = (i, j) => [...seams(i, j), ...ledgePlants.filter(([, x, z]) => Math.floor(x / 16) === i && Math.floor(z / 16) === j).map(([kind, x, z, size]) => [kind, x, floor(x, z) - .02, z, size])]
  return { level, sites, faces: level.faces, update, furnish, grown }
}

// Ash and charcoal rubbed into the ground, thinning out to the sides.
function hearthMark(scene, floor, assets, season) {
  const position = [], uv = [], index = [], n = 14, [x, z] = hearth
  for (let j = 0; j <= 3; j++) for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, r = (j / 3) * (0.95 + 0.16 * sin(3 * a) + 0.1 * sin(5 * a + 1)), u = x + r * cos(a), v = z + r * sin(a)
    position.push(u, floor(u, v) + 0.028, v)
    uv.push(j / 3, a)
    if (j < 3) {
      const p = j * n + i, q = j * n + ((i + 1) % n)
      index.push(p, q, p + n, q, q + n, p + n)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ userData: { late: true }, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
  mat.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.grit = { value: assets.rocky_gravel }
    s.vertexShader = 'varying vec3 at;varying float edge;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nat=position;edge=uv.x;')
    s.fragmentShader = 'uniform vec3 season;uniform sampler2D grit;varying vec3 at;varying float edge;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      // Crumbs of ash and charcoal.
      float speck=texture2D(grit,at.xz*.83).g;
      diffuseColor.rgb=mix(vec3(.024,.021,.02),vec3(.15,.138,.127),smoothstep(.1,.62,speck));
      diffuseColor.a=(1.-smoothstep(.45,1.,edge+.3*(speck-.5)))*.88*(1.-.93*season.z);`)
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.receiveShadow = true
  scene.add(mesh)
}

// Short lengths of concrete well ring with broken stone heaped inside.
function rings(scene, H, assets, season) {
  let seed = 218311
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const profile = [[ringRadius, -0.25], [ringRadius, 0.5], [ringRadius - 0.09, 0.52], [ringRadius - 0.1, 0.3]].map(([r, y]) => new T.Vector2(r, y))
  const shell = new T.LatheGeometry(profile, 26)
  const mat = new T.MeshLambertMaterial({ userData: { late: true } })
  mat.customProgramCacheKey = () => 'ring'
  mat.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.grit = { value: assets.rocky_gravel }
    s.vertexShader = 'varying vec3 at,facing;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 place=modelMatrix*instanceMatrix;
      at=(place*vec4(position,1.)).xyz;facing=mat3(place)*normal;`)
    s.fragmentShader = 'uniform vec3 season;uniform sampler2D grit;varying vec3 at,facing;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float grain=texture2D(grit,vec2(at.x+at.z,at.y)*.6).g;
      diffuseColor.rgb*=.62+1.1*grain;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.78,.86),season.z*smoothstep(.45,.8,normalize(facing).y+.5*(grain-.3)));`)
  }
  const rubble = new T.InstancedMesh(new T.DodecahedronGeometry(0.13, 0), mat, poles.length * 26)
  const wells = new T.InstancedMesh(shell, mat, poles.length)
  const at = new T.Object3D(), tone = new T.Color()
  let k = 0
  poles.forEach(({ x, z }, n) => {
    const y = H(x, z)
    at.position.set(x, y, z)
    at.rotation.set(0.03, x, -0.04)
    at.scale.setScalar(1)
    at.updateMatrix()
    wells.setMatrixAt(n, at.matrix)
    wells.setColorAt(n, tone.set(0xa5a196))
    for (let i = 0; i < 26; i++) {
      const a = 2.4 * i, r = 0.075 * Math.sqrt(i + 1.6)
      at.position.set(x + r * cos(a), y + 0.45 - 0.3 * r + 0.07 * rand(), z + r * sin(a))
      at.rotation.set(6 * rand(), 6 * rand(), 6 * rand())
      at.scale.set(0.7 + 0.6 * rand(), 0.6 + 0.4 * rand(), 0.7 + 0.5 * rand())
      at.updateMatrix()
      rubble.setMatrixAt(k, at.matrix)
      rubble.setColorAt(k++, tone.setHSL(0.05, 0.05 + 0.08 * rand(), 0.42 + 0.2 * rand()))
    }
  })
  for (const mesh of [wells, rubble]) {
    mesh.castShadow = mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
}

// Two broad leaves and an arching stem with a row of bells in late spring.
function lilyPatches(scene, H, season) {
  const position = [], tint = [], index = []
  const leaf = (turn, high, wide, bend) => {
    const base = position.length / 3, c = cos(turn), s = sin(turn), rows = 4
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, w = wide * sin(PI * Math.min(0.97, 0.12 + 0.86 * t)) ** 0.8, out = 0.015 + bend * t * t, y = high * (t - 0.22 * t * t)
      for (const side of [-1, 1]) {
        position.push(c * out - s * w * side, y + 0.012, s * out + c * w * side)
        tint.push(0.75 + 0.35 * t, 0, side)
      }
      if (i) index.push(base + 2 * i - 2, base + 2 * i - 1, base + 2 * i, base + 2 * i, base + 2 * i - 1, base + 2 * i + 1)
    }
  }
  leaf(0.3, 0.2, 0.036, 0.085)
  leaf(2.9, 0.185, 0.04, 0.1)
  const quad = (a, b, w, kind) => {
    const n = position.length / 3
    for (const [p, side] of [[a, -1], [a, 1], [b, -1], [b, 1]]) {
      position.push(p[0], p[1], p[2] + side * w)
      tint.push(1, kind, 0)
    }
    index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  }
  quad([0, 0, 0], [0.03, 0.17, 0], 0.0022, 1)
  for (let i = 0; i < 6; i++) {
    const t = i / 5, x = 0.024 + 0.045 * t, y = 0.12 + 0.065 * t - 0.012 * t * t
    quad([x, y, 0], [x + 0.004, y - 0.013, 0], 0.0062, 2)
    const n = position.length / 3
    position.push(x - 0.006, y, 0, x + 0.009, y, 0, x - 0.006, y - 0.013, 0, x + 0.009, y - 0.013, 0)
    for (let k = 0; k < 4; k++) tint.push(1, 2, 0)
    index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('tint', new T.Float32BufferAttribute(tint, 3))
  // Thin leaves take the light from above on both sides.
  geo.setAttribute('normal', new T.Float32BufferAttribute(tint.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  geo.setIndex(index)
  const mat = new T.MeshLambertMaterial({ userData: { late: true }, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.vertexShader = 'uniform vec3 season;attribute vec3 tint;varying vec3 look;varying float hue;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      look=tint;hue=fract(dot(instanceMatrix[3].xz,vec2(1.37,2.11)));
      // The bells open in May. The leaves yellow in autumn and are gone in winter.
      if(tint.y>.5)transformed*=step(.5,season.x);
      transformed*=1.-step(.5,season.z);`)
    s.fragmentShader = 'uniform vec3 season;varying vec3 look;varying float hue;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 green=mix(vec3(.075,.15,.04),vec3(.11,.205,.05),hue)*look.x;
      green=mix(green,mix(vec3(.4,.3,.055),vec3(.24,.17,.06),hue)*look.x,season.y*.85);
      green*=1.-.22*(1.-abs(look.z));
      diffuseColor.rgb=look.y>1.5?vec3(.8,.82,.75):green;`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
  }
  const found = lilies(), mesh = new T.InstancedMesh(geo, mat, found.length), at = new T.Object3D()
  found.forEach(([x, z, size, turn], i) => {
    at.position.set(x, H(x, z) - 0.01, z)
    at.rotation.set(0, turn, 0)
    at.scale.setScalar(1.15 * size)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
  })
  mesh.computeBoundingSphere()
  scene.add(mesh)
  const { center, radius } = mesh.boundingSphere
  return (eye) => (mesh.visible = season.value.z < 0.5 && Math.hypot(eye.x - center.x, eye.z - center.z) < radius + 40)
}
