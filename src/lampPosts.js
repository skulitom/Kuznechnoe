import * as T from 'three'
import { onForecourt } from './stationPlan.js'
import { inLakeBend } from './lakeRoad.js'
import { streetName } from './novostroyekRoadPlan.js'
import { stationStreet, worksStreet, worksWidth } from './stationRoadsPlan.js'
import { cellKey, edgeDetail } from './spatialBatches.js'
import { onFireStation } from './fireStationPlan.js'
import { onLane } from './lane.js'
import { gagarina, lamps as gagarinaLamps, streetPoint } from './gagarinaPlan.js'
import { pionerskaya, trodden } from './pionerskayaPlan.js'
import { molodyozhnaya } from './molodyozhnayaPlan.js'
import { isLane } from './zelyonayaPlan.js'
import { unlit, zaozyornayaName } from './zaozyornayaPlan.js'
import { ladozhskaya } from './ladozhskayaPlan.js'
import { bendLamp } from './railBendPlan.js'

// The pole, outreach and reflector all use the same site-local frame. The
// lighting pass receives the world position under the glass, including on
// sloping roads and on inclined timber poles.
export function hangLamp(lights, rod, mount, head, size = 1) {
  const angle = Math.atan2(head.z - mount.z, head.x - mount.x)
  const axis = new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
  const neck = head.clone().addScaledVector(axis, -0.309 * size)
  neck.y += 0.035 * size
  const steel = 0x515453
  const bend = mount.clone().lerp(neck, 0.32)
  bend.y = neck.y - 0.07
  const arm = new T.QuadraticBezierCurve3(mount, bend, neck)
  const steps = arm.getPoints(5)
  for (let i = 1; i < steps.length; i++) rod(steps[i - 1], steps[i], 0.037 * size, steel)
  rod(arm.getPoint(0.84), neck, 0.056 * size, 0x42474a)
  rod(mount, arm.getPoint(0.24), 0.052 * size, 0x636663)
  const bulb = head.clone()
  bulb.y -= 0.135 * size
  lights.push({ bulb, angle, size })
}

// A long casting with a narrow socket, rolled metal lip, rubber gasket and
// a convex prismatic glass bowl. Local +X points out over the carriageway.
const sides = 20
export function housing() {
  const positions = [], colors = [], lens = [], triangles = []
  const n = sides
  function ring(y, radius, colour, glow = 0) {
    const base = lens.length
    for (let i = 0; i < n; i++) {
      const theta = 2 * Math.PI * i / n
      const x = Math.cos(theta), z = Math.sin(theta)
      positions.push(0.044 + 0.46 * radius * x, y, 0.205 * radius * z * (1 + 0.18 * x))
      colors.push(...new T.Color(colour))
      lens.push(glow)
      if (base) {
        const a = base + i, b = base + (i + 1) % n
        triangles.push(a - n, b, a, a - n, b - n, b)
      }
    }
  }
  ring(0.147, 0, 0xa7aaa5)
  ring(0.146, 0.41, 0x979c99)
  ring(0.109, 0.8, 0x7f8785)
  ring(0.056, 0.974, 0x60696d)
  ring(0.022, 1, 0x485055)
  ring(0.016, 1.016, 0xaeb2aa)
  ring(-0.003, 1.016, 0x7e8583)
  ring(-0.012, 0.926, 0x26292c)
  ring(-0.014, 0.884, 0x343b3c)
  ring(-0.023, 0.86, 0xbfc7c0, 0.72)
  ring(-0.068, 0.796, 0xe0e0d5, 0.95)
  ring(-0.106, 0.57, 0xecece2, 1)
  ring(-0.119, 0, 0xf1efe0, 1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('lens', new T.Float32BufferAttribute(lens, 1))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

// Reuse some of the rings and sides for the silhouette further away. The
// apex rings close both ends.
export function plainHousing(rings, step) {
  const triangles = []
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < sides; i += step) {
      const p = rings[j - 1] * sides, q = rings[j] * sides, k = (i + step) % sides
      if (rings[j - 1]) triangles.push(p + i, p + k, q + i)
      if (rings[j] < 12) triangles.push(p + k, q + k, q + i)
    }
  return new T.Uint16BufferAttribute(triangles, 1)
}

export function lampHeads(scene, lights) {
  const streets = new Map(), floods = []
  for (const light of lights) {
    if (light.flood) {
      floods.push(light)
      continue
    }
    const key = cellKey(light.bulb.x, light.bulb.z, 400)
    if (!streets.has(key)) streets.set(key, [])
    streets.get(key).push(light)
  }
  const shared = housing(), casting = new T.MeshLambertMaterial({ vertexColors: true })
  casting.userData.streetLens = true
  const medium = plainHousing([0, 2, 4, 7, 9, 11, 12], 2), distant = plainHousing([0, 4, 9, 12], 5)
  for (const group of [...streets.values(), floods]) {
    if (!group.length) continue
    const flood = group === floods
    const geometry = flood ? new T.BoxGeometry(0.036, 0.34, 0.568) : shared
    if (flood) geometry.setAttribute('lens', new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(1), 1))
    const material = flood ? new T.MeshLambertMaterial() : casting
    material.userData.streetLens = true
    const mesh = new T.InstancedMesh(geometry, material, group.length)
    group.forEach(({ bulb, angle, size }, i) => {
      const matrix = new T.Matrix4().makeRotationY(-angle).scale(new T.Vector3(size, size, size))
      matrix.setPosition(bulb)
      if (flood) {
        matrix.elements[12] -= 0.04 * Math.cos(angle)
        matrix.elements[14] -= 0.04 * Math.sin(angle)
      } else matrix.elements[13] += 0.135 * size
      mesh.setMatrixAt(i, matrix)
    })
    mesh.matrixAutoUpdate = false
    mesh.castShadow = true
    mesh.computeBoundingSphere()
    if (!flood) edgeDetail(mesh, medium, 26, distant, 130)
    scene.add(mesh)
  }
}

// A shared wrap for the four faces of the taper. Keep this grain independent
// of the seed for the village trees and gardens.
function concrete(c, w, h) {
  let seed = 571
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  c.fillStyle = '#a7a69e'
  c.fillRect(0, 0, w, h)
  const foot = h * 0.754
  c.fillStyle = '#e2ded3'
  c.fillRect(0, foot, w, h - foot)
  c.save()
  c.beginPath()
  c.rect(0, foot, w, h - foot)
  c.clip()
  c.strokeStyle = '#373738'
  c.lineWidth = 33
  // Two full stripe intervals around the post keep the UV seam continuous.
  const stride = 98
  for (let y = foot + 69; y < h + 2 * stride + 33; y += stride) {
    c.beginPath()
    c.moveTo(-10, y + 10 * 2 * stride / w)
    c.lineTo(w + 10, y - (w + 10) * 2 * stride / w)
    c.stroke()
  }
  c.restore()
  for (let x = 0; x < w; x += w / 4) {
    c.fillStyle = 'rgba(44,38,34,.22)'
    c.fillRect(x, 0, 3, h)
    c.fillStyle = 'rgba(255,249,224,.25)'
    c.fillRect(x + w / 4 - 4, 0, 4, h)
  }
  for (let i = 0; i < 2400; i++) {
    c.fillStyle = 'rgba(58,48,39,.035)'
    c.fillRect(random() * w, random() * h, random() * 12, random() * 197)
  }
  for (let i = 0; i < 34000; i++) {
    c.fillStyle = i % 3 ? 'rgba(44,39,37,.18)' : 'rgba(255,250,232,.22)'
    c.fillRect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 4)
  }
}

// Roadside lights at 39 m centres, excluding the separately modelled stretches.
export function* roadLampSites(roads) {
  for (const [line, w, , name] of roads) {
    // The hill drive, Pionerskaya, Molodyozhnaya, Zelyonaya, Zaozyornaya and Ladozhskaya have their own lamps.
    if (w < 5 || onLane(line) || isLane(line, name) || name === pionerskaya || name === stationStreet || name === molodyozhnaya || name === zaozyornayaName || name === ladozhskaya) continue
    const photographed = name === gagarina ? gagarinaLamps : []
    for (const [x, z, across] of photographed) yield [x, z, streetPoint(line, z)[2] + (across ? Math.PI : 0)]
    // One old post lights the bend by the station, beside the bus platform.
    const bend = name === 'улица Новостроек' && line.some(([x, z]) => x === 799.9 && z === 756.6)
    if (bend) yield [...bendLamp, true]
    let carry = 13
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ang = Math.atan2(b[1] - a[1], b[0] - a[0])
      while (carry < len) {
        const t = carry / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t
        if (
          x > 0 &&
          x < 1610 &&
          z > -500 &&
          z < 1230 &&
          !(x > 196 && x < 285 && z > 167 && z < 410) &&
          !(x > 1294 && x < 1353 && z > -21 && z < 41) &&
          !(x > 1482 && x < 1610 && z < -52 && z > -100) &&
          !(x > 1270 && x < 1338 && z > -116 && z < -89) &&
          !onForecourt(x, z) &&
          !inLakeBend(x, z) &&
          !(photographed.length && z < 29) &&
          Math.hypot(x - 594, z - 823) > 47
        ) {
          const off = w / 2 + 1.2
          // Leave the stockpiles clear.
          let step = 0
          if (x > 514 && x < 520 && z > 550 && z < 559) step = 6
          // The two lamps sit just before the turn-ins to the rail yard.
          if (name === 'Приозерское шоссе' && x > 508 && x < 544 && z > 763 && z < 802) step = 10.5
          const foot = [x - Math.sin(ang) * off + Math.cos(ang) * step, z + Math.cos(ang) * off + Math.sin(ang) * step, ang, ...name === worksStreet || w === worksWidth ? [true] : []]
          // Old poles light the way into the town and round the shore, see novostroyekRoadPlan.js.
          if (name === streetName && x > 866) { carry += 39; continue }
          // Timber poles stand along the southern highway.
          if (name === 'Приозерское шоссе' && x > 20 && x < 400 && z > -34 && z < 676) { carry += 39; continue }
          // The highway past the level crossing has no lamps, nor has the track by the railway.
          if (x < 600 && unlit(x, z)) { carry += 39; continue }
          // Pionerskaya lights the mouth of Ladozhskaya.
          if (trodden(foot[0], foot[1])) { carry += 39; continue }
          if (bend && x > 762 && x < 872 && z > 700) { carry += 39; continue }
          // Keep the two stop platforms and the path to the station clear.
          if (w === 7.5 && x > 695 && x < 825 && z > 737 && z < 776) {
            yield [x + Math.sin(ang) * 6.68, z - Math.cos(ang) * 6.68, ang + Math.PI]
          } else {
            // The fire engines need a clear apron, so light it from across the road.
            yield onFireStation(...foot.slice(0, 2), 1.6)
              ? [x + Math.sin(ang) * off, z - Math.cos(ang) * off, ang + Math.PI] : foot
          }
        }
        carry += 39
      }
      carry -= len
    }
  }
}

export function roadsidePosts(scene, roads, H, frame, rod, surface) {
  // Set the foot at the actual verge elevation rather than the road crown.
  const posts = []
  for (const [x, z, ang, old] of roadLampSites(roads)) {
    const { box, local, lamp } = frame(x, H(x, z), z, ang)
    if (old) {
      // Brown with age, without the painted foot, and a steel collar for the arm.
      const tones = [0x54463c, 0x5d4f44, 0x584a3f, 0x4f4339]
      for (let i = 0; i < 4; i++) rod(local(0.012 * i, i ? 1.78 * i : -0.3, 0), local(0.012 * (i + 1), 1.78 * (i + 1), 0), 0.158 - 0.016 * i, tones[i])
      for (const y of [6.42, 6.86]) box(0.05, y, 0, 0.27, 0.07, 0.27, 0x37322d)
      rod(local(0.05, 6.3, -0.15), local(0.05, 7.5, -0.15), 0.045, 0x3c3733)
      lamp([0.05, 7.42, -0.15], [0.05, 8.25, -1.7])
      continue
    }
    posts.push({ foot: local(0, 0, 0), angle: ang })
    box(0, 7.48, 0, 0.203, 0.065, 0.203, 0x696d6b)
    for (const y of [6.67, 7.04]) box(0, y, 0, 0.22, 0.062, 0.22, 0x50514d)
    box(0, 6.85, -0.116, 0.125, 0.51, 0.064, 0x606264)
    rod(local(0, 6.691, -0.135), local(0, 7.84, -1.05), 0.023, 0x5c5a51)
    lamp([0, 7.03, -0.1], [0, 8, -2.26])
    // Small service hatch on the side away from traffic.
    box(0, 1.88, 0.147, 0.172, 0.422, 0.073, 0x555c5b)
    box(0, 1.9, 0.187, 0.139, 0.343, 0.021, 0x888a81)
    box(0.04, 1.92, 0.202, 0.023, 0.063, 0.022, 0x363732)
  }

  const geometry = new T.CylinderGeometry(0.126, 0.193, 7.95, 4, 1, false, Math.PI / 4)
  geometry.translate(0, 3.505, 0)
  const material = new T.MeshLambertMaterial({ flatShading: true, map: surface(512, 2048, concrete) })
  material.userData.streetObjects = true
  const mesh = new T.InstancedMesh(geometry, material, posts.length)
  posts.forEach(({ foot, angle }, i) => {
    mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(-angle).setPosition(foot))
    const tone = 0.82 + 0.12 * Math.sin(foot.x + 2 * foot.z)
    mesh.setColorAt(i, new T.Color(tone, tone, tone))
  })
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
