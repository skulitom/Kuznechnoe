import * as T from 'three'
import { boundInstances, cullByBox, edgeDetail, plantCells } from './spatialBatches.js'
import { gridIndex } from './cellMeshes.js'
import { frond } from './plantAtlas.js'
import { hillGarden } from './lookout.js'
import { switchClearing } from './rockShip.js'
import { trackMargin, ruinsPoint, trail, forestTracks, pines } from './forestPlan.js'

// `around` is how often the finer cracks repeat across one sheet of bark. They
// meet behind a stem when it is a whole number.
export function barkFinish(assets, around = 3.51) {
    const material = new T.MeshLambertMaterial({ map: assets.rocky_gravel, vertexColors: true })
    material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec3 grain=texture2D(map,vMapUv).rgb;
     float cracks=texture2D(map,vMapUv*vec2(${around.toFixed(2)},1.48)).g;
     diffuseColor.rgb*=vec3(1.18,1.39,1.58)*clamp(-.29+2.91*grain.g+2.39*cracks,.16,1.94);
  `,
      )
    }
  return material
}

// Emit the two rings of every tapered branch into the same buffers. This
// avoids allocating, transforming and merging a geometry per twig. Keep
// the duplicated seam through the bark so the UVs wrap as on a cylinder.
const circles = new Map()
function circle(sides) {
  if (!circles.has(sides)) circles.set(sides, Array.from({ length: sides + 1 }, (_, s) => {
    const u = s / sides, angle = 2 * Math.PI * u
    return [u, Math.sin(angle), Math.cos(angle)]
  }))
  return circles.get(sides)
}
function branchBuffers(branches, count) {
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3)
  const colours = new Float32Array(count * 3), uv = new Float32Array(count * 2)
  const Index = count > 65535 ? Uint32Array : Uint16Array
  const indices = new Index(3 * (count - 2 * branches.length))
  const up = new T.Vector3(0, 1, 0), axis = new T.Vector3(), radial = new T.Vector3()
  const rotation = new T.Quaternion(), normal = new T.Vector3(), colour = new T.Color()
  // Put trunk faces first, then limbs, then twigs. Each shorter
  // index list ends on a whole branch, with both rings and the seam.
  const tier = (r, t) => Math.max(r, t) >= .11 ? 0 : Math.max(r, t) >= .045 ? 1 : 2
  const counts = [0, 0, 0]
  for (const { r, t, sides } of branches) counts[tier(r, t)] += 6 * sides
  const trunks = counts[0], limbs = trunks + counts[1], next = [0, trunks, limbs]
  let i = 0, last
  for (const { a, b, r, t, k, sides } of branches) {
    const group = tier(r, t)
    let j = next[group]
    axis.subVectors(b, a)
    const length = axis.length()
    rotation.setFromUnitVectors(up, axis.normalize())
    // Twigs of one tree come one after another and share a colour.
    if (k !== last) colour.set(last = k)
    const { r: red, g: green, b: blue } = colour, ring = circle(sides)
    for (let s = 0; s <= sides; s++) {
      const [u, sine, cosine] = ring[s]
      radial.set(sine, 0, cosine).applyQuaternion(rotation)
      normal.copy(radial).addScaledVector(axis, (r - t) / length).normalize()
      for (let end = 0; end <= 1; end++, i++) {
        const p = end ? a : b, radius = end ? r : t
        positions[i * 3] = p.x + radius * radial.x
        positions[i * 3 + 1] = p.y + radius * radial.y
        positions[i * 3 + 2] = p.z + radius * radial.z
        normals[i * 3] = normal.x
        normals[i * 3 + 1] = normal.y
        normals[i * 3 + 2] = normal.z
        colours[i * 3] = red
        colours[i * 3 + 1] = green
        colours[i * 3 + 2] = blue
        uv[i * 2] = u * Math.max(.35, 5 * r)
        uv[i * 2 + 1] = end ? 0 : length * .42
      }
      if (s) {
        indices[j++] = i - 4
        indices[j++] = i - 3
        indices[j++] = i - 2
        indices[j++] = i - 3
        indices[j++] = i - 1
        indices[j++] = i - 2
      }
    }
    next[group] = j
  }
  return { positions, normals, colours, uv, indices, trunks, limbs }
}

// Gathers tapered branches. What comes out is nothing but numbers, so a worker can do it too.
export function timber() {
  const bark = []
  let count = 0
  function wood(a, b, r, t, k) {
    if (a.equals(b)) return
    const sides = r > .12 ? 12 : Math.max(r, t) < .032 ? 4 : 6
    bark.push({ a: a.clone(), b: b.clone(), r, t, k, sides })
    count += 2 * (sides + 1)
  }
  return { wood, buffers: () => branchBuffers(bark, count) }
}
export function timberMesh({ positions, normals, colours, uv, indices, trunks, limbs }, assets) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.BufferAttribute(normals, 3))
  geo.setAttribute('color', new T.BufferAttribute(colours, 3))
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geo.setIndex(new T.BufferAttribute(indices, 1))
  const mesh = new T.Mesh(geo, barkFinish(assets))
  // Leave town-wide batches to cullCells. For a compact grove use
  // the nearest edge, including when viewed through binoculars.
  geo.computeBoundingSphere()
  if (geo.boundingSphere.radius <= 110 && indices.length > 3000 && limbs < indices.length) {
    geo.computeBoundingBox()
    cullByBox(mesh, geo.boundingBox)
    mesh.matrixAutoUpdate = false
    geo.userData.full = geo.index
    const prefix = length => new T.BufferAttribute(indices.subarray(0, length), 1)
    edgeDetail(mesh, prefix(limbs), 160, prefix(trunks), 380, geo.boundingBox)
  }
  mesh.receiveShadow = mesh.castShadow = true
  return mesh
}

// Low branches at eye level matter here, particularly at the sides of
// the trail. Build the nearest trunks, knots, stubs and exposed roots in 3D.
// The modelled pines, as [x, z, foot, radius], for whoever wants to tie something to one.
export const pineStems = []

export function woodland(scene, H, assets, plants, rand, ground = H) {
  const { wood: limb, buffers } = timber()
  const { sin, cos } = Math
  const up = new T.Vector3(0, 1, 0)
  function tree(x, z, h, r, pine = false, needles = false, trunk) {
    const base = ground(x, z)
    if (pine) {
      pineStems.push([x, z, base, r])
      plants.posts?.push(x, base + h, z, r)
    }
    let center = new T.Vector3(x, base - 0.183, z)
    trunk?.push(center)
    const shade = 0x696255
    const leaves = []
    // Broadleaf trees come whole from the forest, trunk and roots included.
    const wood = pine ? limb : () => {}
    for (let j = 0; j < 5; j++) {
      const a = j * 1.26 + rand() * 0.52,
        d = r * (2.51 + rand() * 1.8)
      const X = x + d * cos(a),
        Z = z + d * sin(a)
      wood(
        center.clone().addScaledVector(up, 0.18 + r * 1.86),
        new T.Vector3(X, ground(X, Z) - r * 0.3, Z),
        r * 0.66,
        0.012,
        shade,
      )
    }
    const count = pine ? 15 : 8
    for (let i = 0; i < count; i++) {
      const next = center
        .clone()
        .add(new T.Vector3(rand() * 0.167 - 0.084, h / count, rand() * 0.167 - 0.084))
      const k = i / count
      const colour = pine && i > 5 ? 0x9d6952 : shade
      // A small overlap keeps daylight out of tapered, tilted stem joints.
      const axis = next.clone().sub(center).normalize()
      wood(
        center.clone().addScaledVector(axis, -0.026),
        next.clone().addScaledVector(axis, 0.026),
        r * (1 - 0.94 * k),
        r * (1 - (0.94 * (i + 1)) / count),
        needles && pine ? new T.Color(0x4f4237).lerp(new T.Color(0xa06444), Math.min(1, i * 0.194)) : colour,
      )
      center = next
      trunk?.push(center)
      if (pine && i >= 2 && i <= 6) {
        const a = i * 2.13 + 1.21,
          d = i === 4 ? 1.74 : 1.2
        const p = center.clone().add(new T.Vector3(d * cos(a), 0.12, d * sin(a)))
        const q = p.clone().lerp(center, 0.52)
        wood(center, p, 0.047, 0.012, shade)
        wood(q, p.clone().add(new T.Vector3(0.38, 0.4, -0.23)), 0.029, 0.006, shade)
        wood(q, p.clone().add(new T.Vector3(-0.42, -0.06, 0.47)), 0.018, 0.004, shade)
      }
      if (i < (pine ? 3 : 1)) continue
      for (let j = 0; j < 2; j++) {
        const a = j * 2.76 + i * 2.38 + rand() * 0.56
        const factor = pine ? (k < 0.46 ? 0.18 : 0.99) : 0.95
        const d = (0.14 + rand() * 0.13) * h * factor * (1 - 0.77 * k)
        const tip = center
          .clone()
          .add(new T.Vector3(cos(a) * d, h * (pine ? 0.027 : 0.144) * (0.47 + rand()), sin(a) * d))
        const mid = center.clone().lerp(tip, 0.48)
        mid.y += pine ? -0.145 : 0.04
        wood(center, mid, r * 0.26, 0.026, shade)
        wood(mid, tip, 0.026, 0.009, shade)
        if (!pine || k > 0.43) {
          const size = h * (0.13 + rand() * 0.14) * (1.28 - k * 0.66)
          leaves.push([tip.x, tip.y - size * 0.48, tip.z, size * (pine ? 1.08 : 1.52)])
        }
      }
    }
    if (pine && typeof needles === 'function') {
      for (const [u, y, v, size] of leaves) needles(u, y + size * 0.5, v, size)
    } else if (pine) {
      // Evergreen clusters remain in winter. Keep the bark visible below.
      for (const [u, y, v, size] of leaves)
        plants.shrubs.push(u, y, v, size, 8 + (Math.floor(size * 11) % 4), rand() * 0.26, 0.12 + rand() * 0.31, rand())
    } else {
      // An empty crown keeps the random sequence of everything planted later.
      plants.trees.push([x, z, h, Math.floor(rand() * 4), 0, []])
      plants.trees.push([x, z, h * 1.09, 2])
    }
  }
  function finish() {
    const mesh = timberMesh(buffers(), assets)
    scene.add(mesh)
    return mesh
  }
  return { tree, wood: limb, finish }
}

export function undergrowth(scene, H, season, assets, plants, roads, rand, ridge, ground) {
  const { cos } = Math
  const { tree, finish } = woodland(scene, H, assets, plants, rand, ground)
  const bushes = (x, z, h, k = 4 + Math.floor(rand() * 4)) => {
    const hue = rand(),
      tone = rand(),
      variation = rand()
    h = Math.min(h, (trackMargin(x, z) + 0.23) * 0.93)
    if (switchClearing(x, z)) h = Math.min(h, 0.24 + hue * 0.19)
    if (h > 0.24) plants.shrubs.push(x, ground(x, z) - 0.067 - h * 0.091, z, h, k, hue, tone, variation)
  }
  for (const [u, v, h, r] of pines) {
    tree(...ridge(u, v), h, r, true)
  }
  for (const [u, v, h] of [
    [5.94, -4.84, 4],
    [0.51, -7.1, 4.1],
    [8.6, -7.41, 4.74],
    [10, -7.1, 8.23],
    [-0.42, 7.1, 6.48],
    [-5.55, 6.44, 5.28],
    [-13.66, -2.41, 6.52],
  ])
    tree(...ridge(u, v), h, 0.068)
  for (const [u, v, h] of [
    [-4.34, -5.42, 2.44],
    [13.3, 1.48, 8.31],
    [9.27, -4.25, 4.16],
    [6.72, 8.76, 9.8],
    [6.63, 10.24, 6.2],
    [13.86, 5.03, 6.6],
    [-14.04, -2.01, 7.45],
    [-14.29, 1.56, 7.71],
    [-2.5, -14.69, 5.6],
    [1.92, -14.96, 4.23],
    [-4.9, -14.37, 6.13],
    [3.64, 14.86, 5.64],
    [-6.14, 14.95, 4.61],
  ]) {
    tree(...ruinsPoint(u, v), h, h * 0.0125)
  }
  for (const [u, v, h] of [
    [-4.65, -4.48, 1.32],
    [6.23, -4.62, 0.94],
    [6.86, -4.19, 0.68],
    [13.27, -1.3, 2.44],
    [13.51, 3.12, 2.64],
    [7.06, 10.65, 2.6],
    [-14.02, -2.78, 3],
    [-14.8, 3.86, 2.16],
    [-16.17, 4.1, 2.2],
    [1.87, 15.3, 2.61],
    [-6.77, 12.1, 2],
  ])
    bushes(...ruinsPoint(u, v), h)
  for (let i = 0; i < 610; i++) {
    const sign = rand() < 0.5 ? 1 : -1
    const [x, z] =
      i % 2
        ? ruinsPoint(rand() * 44 - 22, sign * (15.1 + rand() * 7.94))
        : ruinsPoint(sign * (20.65 + rand() * 6.3) - 0.7, rand() * 38 - 19)
    if (trackMargin(x, z) < 1.4 || roads.blocked(x, z, null, 0.7)) continue
    if (i % 4) bushes(x, z, 0.69 + rand() * 3.19)
    else {
      const h = 3.45 + rand() * 7.41
      // The bank in the foundation panorama has a lower, broken tree line.
      plants.trees.push([x, z, h * (i % 12 ? .62 : .87), i % 12 ? 2 : 3])
    }
  }
  for (let i = 0; i < 640; i++) {
    const u = rand() * 39 - 19,
      v = (rand() < 0.5 ? 1 : -1) * (3.76 + rand() * 8)
    const [x, z] = ridge(u, v)
    if (trackMargin(x, z) < 1.96) continue
    const near = Math.abs(v) < 6.22 && u > -9 && u < 12
    if (near || rand() < 0.67) bushes(x, z, near ? 0.48 + rand() * 0.89 : 1.24 + rand() * 3.17)
    else {
      const height = Math.min(trackMargin(x, z) * 2.27, 4.25 + rand() * 7.22)
      const openEast = u > 5 && Math.abs(v) < 8.4
      if (!switchClearing(x, z)) plants.trees.push([x, z, height * (openEast ? .51 : .84), i % 7 ? 2 : 0])
    }
  }
  for (let i = 0; i < 5680; i++) {
    const u = rand() * 35 - 17,
      v = rand() * 14 - 7
    const mids = Math.abs(v - 0.67 * Math.sin(u * 0.63) - 0.28) < 0.59 + 0.38 * cos(u * 0.863)
    if (Math.abs(v) < 2.94 && (!mids || u < -6.8)) continue
    const [x, z] = ridge(u, v)
    if (trackMargin(x, z) < 0.01) continue
    const top = ground(x, z)
    const h = (Math.abs(v) < 2.94 ? 0.24 : 0.63) * rand() + 0.117
    plants.meadow.push(x, top + 0.005, z, h)
  }
  // Keep the roots on the uneven shelf and leave the approach and west cap clear.
  for (let i = 0; i < 510; i++) {
    const u = 1.5 + (i * 7.397 % 13.4)
    const v = 1.85 * Math.sin(19.7 * i) + .8 * Math.sin(5.8 * u)
    const [x, z] = ridge(u, v)
    if (ground(x, z) > H(x, z) + .16 && Math.cos(1.6 * u + v) > -.32)
      plants.meadow.push(x, ground(x, z), z, .12 + .09 * Math.sin(7.3 * i))
  }
  const sprouts = []
  for (const [path, w] of forestTracks) {
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [endX, endZ] = path[j]
      const length = Math.hypot(endX - a, endZ - b),
        dx = (endX - a) / length,
        dz = (endZ - b) / length
      for (let i = 0; i < length; i += 0.18) {
        const side = Math.round(i / 0.18) % 2 === 0 ? 1 : -1,
          offset = side * (w * 0.5 + rand() * 1.13)
        const x = a + dx * i - dz * offset,
          z = b + dz * i + dx * offset
        if (z < 116 || trackMargin(x, z) < -0.03) continue
        plants.meadow.push(x, ground(x, z), z, 0.16 + rand() * 0.45)
        if (rand() < 0.32) sprouts.push([x, z])
        const l = side * (1.32 + rand() * 4.7),
          X = x - l * dz,
          Z = z + l * dx
        if (trackMargin(X, Z) < 1.44 || roads.blocked(X, Z, null, 0.7) || ground(X, Z) - H(X, Z) > 0.1)
          continue
        if (i % 1 < 0.41) bushes(X, Z, 0.67 + rand() * 2.47)
        else if (i % 1 > 0.931 && path === trail && z < 148 && trackMargin(X, Z) > 2.61)
          tree(X, Z, 7 + rand() * 5, 0.127 + rand() * 0.074, i % 2 < 1)
      }
    }
  }
  for (let i = 0; i < 296; i++) {
    const [x, z] = ridge(rand() * 24 - 10, (rand() < 0.5 ? 1 : -1) * (3.48 + rand() * 3.45))
    if (trackMargin(x, z) > 0.18) sprouts.push([x, z])
  }
  for (const [u, v] of [
    [2.37, -6.9],
    [0.99, -7.08],
    [-4.55, -5.49],
    [4.28, 6.04],
    [-10.71, -3.59],
    [-4.58, -1.65],
    [4.31, -2.25],
    [9.7, -1.01],
  ])
    sprouts.push(ruinsPoint(u, v))
  // Widen the narrow strip of verge into irregular stands below the
  // understorey. Keep the original seed for the ferns and the hill garden.
  let seed = 7684
  const sample = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const [line, width] of forestTracks) {
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1], [u, v] = line[j]
      const length = Math.hypot(u - x, v - z)
      for (let i = 0; i < length * 32; i++) {
        const t = sample(), r = (width * .5 + .52 + sample() * 3.6) * (i % 2 ? 1 : -1)
        const X = x + (u - x) * t - (v - z) * r / length
        const Z = z + (v - z) * t + (u - x) * r / length
        const vigour = Math.sin(X * .68 + Z * .91) + cos(Z * 1.69 - X * .4)
        if (Z < 116 || vigour < -.95 || trackMargin(X, Z) < .48 ||
            roads.blocked(X, Z, null, .54) || switchClearing(X, Z)) continue
        const y = ground(X, Z)
        if (y - H(X, Z) < .12) plants.meadow.push(X, y, Z, .13 + sample() * (.44 + .17 * vigour))
      }
    }
  }
  ferns(scene, sprouts, season, rand, ground)
  const needles = hillGarden(H, ground, plants, roads, tree)
  finish()
  return needles
}

export function ferns(scene, sprouts, season, rand, ground) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 256
  const ctx = sheet.getContext('2d')
  ctx.lineCap = 'round'
  frond(ctx)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  const blade = new T.PlaneGeometry(.32, 1, 1, 7)
  const { position } = blade.attributes
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) + .5
    position.setXYZ(i, position.getX(i), t * (1.28 - t), t ** 1.62 * .74)
  }
  blade.computeVertexNormals()
  const material = new T.MeshLambertMaterial({ map, alphaTest: .31, side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    // In late May the fronds are still unrolling.
    s.vertexShader = 'uniform vec3 season;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed *= 1. - .42 * season.x;')
    s.fragmentShader = 'uniform vec3 season;\n' + s.fragmentShader.replace(
      '#include <map_fragment>', `
        #include <map_fragment>
        if (season.z > .5) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.2,.95,.32)*diffuseColor.g, season.y*.75);
        diffuseColor.rgb *= .44+.68*vMapUv.y;
      `)
  }
  season.ferns?.push(material)
  const leaves = new T.InstancedMesh(blade, material, sprouts.length * 6)
  const transform = new T.Object3D()
  for (const [i, [x, z]] of sprouts.entries()) {
    const h = .42 + rand() * .62
    transform.position.set(x, ground(x, z) - 0.045, z)
    for (let j = 0; j < 6; j++) {
      transform.rotation.set(rand() * .62 - .48, 1.0472 * j + rand() * .71, 0, 'YXZ')
      transform.scale.setScalar((0.66 + rand() * 0.52) * h)
      transform.updateMatrix()
      leaves.setMatrixAt(i * 6 + j, transform.matrix)
    }
  }
  // Keep the bent silhouette using two sections when a software view
  // cannot resolve the seven bends of a distant frond.
  const full = blade.index, far = gridIndex(blade, 4)
  let range
  const detail = (renderer, _, camera) => {
    const small = renderer.software && range.distanceToPoint(camera.position) > 60 * camera.projectionMatrix.elements[5]
    blade.setIndex(small ? far : full)
  }
  const shadow = () => blade.setIndex(full)
  // A walk can pass just one end of a kilometre of ferns. Keep the six
  // fronds at each root together, sharing their shape and painted sheet.
  for (const patch of plantCells(leaves, 768, 144)) {
    boundInstances(patch)
    range ??= leaves.boundingSphere
    patch.receiveShadow = true
    patch.onBeforeRender = detail
    patch.onBeforeShadow = shadow
    scene.add(patch)
  }
}
