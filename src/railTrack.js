import * as T from 'three'
import { throughRoute, easeBends } from './railRoute.js'
import { cellKey, cullByBox, edgeDetail, outsideView, viewSlope } from './spatialBatches.js'
import { platformWays, railLocal } from './stationPlan.js'
import { trackPosition, spur } from './levelCrossing.js'

const clamp = t => Math.max(0, Math.min(1, t))
const mix = (a, b, t) => a + (b - a) * t
export const halfBed = 2.23
const pitch = .625

// Match the polished crown, recessed web and foot of the steel at the marsh.
const profile = [
  [-.076,.048], [-.076,.075], [-.013,.086], [-.013,.169], [-.038,.178], [-.038,.21],
  [.038,.21], [.038,.178], [.013,.169], [.013,.086], [.076,.075], [.076,.048],
]
export function steelRail(batch, section) {
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i]
    batch.face([section(0, ...a), section(0, ...b), section(1, ...b), section(1, ...a)],
      i === 6 ? 0xd0cec2 : i < 4 || i > 8 ? 0x44352c : 0x674833)
  }
}

// A level bench across the sleeper ends avoids cutting through the
// high side of the bank on a cross slope.
export function benchHeight({ x, z, nx, nz }, H) {
  return Math.max(H(x,z) + .128, H(x + 1.42*nx, z + 1.42*nz) + .053, H(x - 1.42*nx, z - 1.42*nz) + .053)
}

// The crossing panels, creek boards and rolling stock have fixed heights.
// Lower the seat gradually so the steel runs into their flangeways.
export function seat(p, H) {
  const { x, z } = p
  const h = H(x, z)
  let y = benchHeight(p, H)
  if (Math.abs(x - 578) < 50 && Math.abs(z - 833) < 35) {
    const [u, w] = trackPosition(x, z)
    if (Math.abs(u) < 16 || Math.abs(u - spur[0]) < 13)
      y = mix(h + .067, y, clamp((Math.abs(w) - 5) / 4))
  }
  if (Math.abs(x - 319) < 12 && Math.abs(z - 29) < 12)
    y = mix(h + .099, y, clamp((Math.abs(z - 29) - 4) / 5))
  if (x > 708 && x < 1100 && z > 992 && z < 1440) {
    const [u, w] = railLocal(x, z)
    if (Math.abs(w) < 65) y = mix(h + .079, y, clamp((Math.abs(u - 172) - 211) / 15))
  }
  return y
}

// Sample a few ties at a time. Share a normal
// across way boundaries, including the exact end frames of the bridge beds.
export function trackRuns(rails, beds, H) {
  const ends = new Map(), runs = []
  const junctions = new Set()
  for (const [line, platform, , ref] of rails) {
    if (platform || platformWays.has(ref) || line.length < 2) continue
    junctions.add(line[0].join(','))
    junctions.add(line.at(-1).join(','))
  }
  function add(line, ref, concrete, start, end) {
    if (line.length < 2) return
    // A siding can meet the middle of a way. At the quarry the mapping
    // even doubles back along the other branch of a pair of points.
    let from = 0
    for (let i = 1; i < line.length - 1; i++) {
      if (!junctions.has(line[i].join(','))) continue
      span(line.slice(from, i + 1), ref, concrete, from === 0 && start)
      from = i
    }
    span(line.slice(from), ref, concrete, from === 0 && start, end)
  }
  function span(line, ref, concrete, start, end) {
    const points = []
    let count = 0, surveyed = 0
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [X, Z] = line[i]
      const length = Math.hypot(X - x, Z - z)
      if (!length) continue
      surveyed += length
      const ties = Math.max(1, Math.round(length / pitch))
      const spans = Math.ceil(ties / 4)
      for (let j = 0; j < spans; j++) {
        const k = Math.round(j * ties / spans)
        points.push({ x: mix(x, X, k / ties), z: mix(z, Z, k / ties), s: count + k })
      }
      count += ties
    }
    if (!count) return
    points.push({ x: line.at(-1)[0], z: line.at(-1)[1], s: count })
    easeBends(ref, points)
    for (let i = 0; i < points.length; i++) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      const p = points[i]
      p.nx = (b.z - a.z) / length
      p.nz = (a.x - b.x) / length
    }
    for (const [p, joint] of [[points[0], start], [points.at(-1), end]]) {
      if (joint) {
        Object.assign(p, { nx: joint.nx, nz: joint.nz, y: joint.y })
      } else {
        const key = p.x + ',' + p.z
        if (!ends.has(key)) ends.set(key, [])
        ends.get(key).push(p)
      }
    }
    runs.push({ points, concrete, ref, surveyed })
  }
  for (const [line, platform, main, ref] of rails) {
    if (platform || platformWays.has(ref)) continue
    const bed = beds.find(b => b.ref === ref)
    const concrete = main || ref === 129707329
    if (bed) {
      add(bed.outer[0], ref, concrete, null, bed.segments[0].a)
      add(bed.outer[1], ref, concrete, bed.segments.at(-1).b)
    } else add(line, ref, concrete)
  }
  for (const list of ends.values()) {
    if (list.length < 2) continue
    // Cut all three roads of a turnout on the same plane. Ways can
    // run in either direction, so align the normals before averaging.
    const a = list[0]
    let x = 0, z = 0
    for (const p of list) {
      const sign = Math.sign(a.nx * p.nx + a.nz * p.nz)
      x += sign * p.nx
      z += sign * p.nz
    }
    const length = Math.hypot(x, z)
    for (const p of list) {
      const sign = x * p.nx + z * p.nz < 0 ? -1 : 1
      p.nx = sign * x / length
      p.nz = sign * z / length
    }
  }
  for (const { points } of runs) {
    const heights = points.map(p => p.y ?? seat(p, H))
    // Ease short humps where the coarse terrain meets a cutting. Carry
    // some of the rise into both approaches without lifting deck panels.
    for (const dir of [1, -1]) {
      for (let i = dir > 0 ? 1 : points.length - 2; i > 0 && i < points.length - 1; i += dir) {
        const p = points[i], q = points[i - dir]
        const rise = heights[i - dir] - .044 * Math.hypot(p.x - q.x, p.z - q.z) - heights[i]
        if (rise > 0 && heights[i] >= H(p.x, p.z) + .12) heights[i] += Math.min(rise, .11)
      }
    }
    for (let i = 0; i < points.length; i++) {
      const p = points[i], y = heights[i]
      if (i === 0 || i === points.length - 1) p.y = y
      else {
        const mean = (heights[i-1] + 2*y + heights[i+1]) * .25
        p.y = Math.max(y - .012, Math.min(y + .045, mean))
      }
    }
  }
  // A rise eased in from one branch must also reach the others.
  for (const list of ends.values()) if (list.length > 1) {
    const y = Math.max(...list.map(p => p.y))
    for (const p of list) p.y = y
  }
  return runs
}

// One reusable length of track per sleeper. X is the fraction between
// successive joints, Y and Z are metres above and across the bed.
function trackSection(Batch) {
  const section = new Batch()
  function block(width, lo, hi, w, depth, tint) {
    const a = .5 - .5 * width / pitch, b = 1 - a, l = w - depth / 2, r = w + depth / 2
    const top = [[a,hi,l], [a,hi,r], [b,hi,r], [b,hi,l]]
    section.face(top, tint)
    for (let i = 0; i < 4; i++) {
      const p = top[i], q = top[(i + 1) % 4]
      section.face([q, p, [p[0],lo,p[2]], [q[0],lo,q[2]]], tint)
    }
  }
  block(.247, -.045, .033, 0, 2.68, 0x898279)
  // Every sleeper keeps both continuous rails. Share two shorter lists
  // of faces for cells too far away to resolve the clips or base plates.
  const rails = [-.76, .76]
  for (const w of rails) steelRail(section, (t, u, h) => [t, h, w - u])
  const distant = section.index.length
  for (const w of rails) block(.196, .032, .053, w, .312, 0x47372f)
  const medium = section.index.length
  for (const w of rails) {
    for (const offset of [-.114, .114]) {
      block(.072, .053, .089, w + offset, .044, 0x604b3c)
      block(.052, .089, .106, w + offset * .78, .088, 0x856550)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex([...section.index.used])
  geo.setAttribute('position', new T.Float32BufferAttribute(section.vertices.used, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(section.colours.used, 3))
  geo.computeVertexNormals()
  const prefix = n => new T.BufferAttribute(geo.index.array.subarray(0, n), 1)
  return { geo, plates: prefix(medium), steel: prefix(distant) }
}

function trackMaterial(assets) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.userData.pavement = true
  material.onBeforeCompile = shader => {
    shader.uniforms.grit = { value: assets.rocky_gravel }
    shader.vertexShader = `
      attribute vec3 jointA, jointB;
      attribute vec4 across;
      attribute float tie;
      varying vec2 railUV;
    ` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        vec2 right = -mix(across.xy, across.zw, position.x);
        vec2 tangent = vec2(right.y, -right.x);
        objectNormal.xz = tangent * normal.x + right * normal.z;
      `)
      .replace('#include <begin_vertex>', `
        vec3 transformed = mix(jointA, jointB, position.x);
        transformed.xz += right * position.z;
        // Lower the section into the bed while its distant silhouette
        // takes over, before any cell containing it is culled.
        float fade = smoothstep(78., 102., distance(cameraPosition, transformed));
        transformed.y += position.y - .24 * fade;
        railUV = transformed.xz;
        if (position.y < .034) {
          if (tie < 0.) vColor.rgb *= vec3(.27,.211,.171);
          vColor.rgb *= abs(tie);
        }
      `)
    shader.fragmentShader = 'uniform sampler2D grit; varying vec2 railUV;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        diffuseColor.rgb *= .82 + .68 * texture2D(grit, railUV * 1.38).g;
      `)
  }
  return material
}

function detailCells(scene, Batch, assets, cells) {
  const { geo: template, plates, steel } = trackSection(Batch), material = trackMaterial(assets)
  const tiles = [], near = new T.Group()
  scene.add(near)
  for (const values of cells.values()) {
    const geo = new T.InstancedBufferGeometry()
    geo.setIndex(template.index)
    for (const [name, attr] of Object.entries(template.attributes)) geo.setAttribute(name, attr)
    const data = new T.InstancedInterleavedBuffer(new Float32Array(values), 11).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('jointA', new T.InterleavedBufferAttribute(data, 3, 0))
    geo.setAttribute('jointB', new T.InterleavedBufferAttribute(data, 3, 3))
    geo.setAttribute('across', new T.InterleavedBufferAttribute(data, 4, 6))
    geo.setAttribute('tie', new T.InterleavedBufferAttribute(data, 1, 10))
    geo.instanceCount = data.count
    const bounds = new T.Box3().setFromBufferAttribute(geo.attributes.jointA)
      .union(new T.Box3().setFromBufferAttribute(geo.attributes.jointB)).expandByScalar(2)
    geo.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(geo, material)
    cullByBox(mesh, bounds)
    edgeDetail(mesh, plates, 26, steel, 66, bounds)
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    near.add(mesh)
    tiles.push({ mesh, bounds, data })
  }
  // Beyond the visible fittings the same sleepers and steel are shaded
  // directly on the stone. At the station even one cell can contain a
  // thousand sleepers. Skip the hidden ones without splitting draw calls.
  // Whole cells out of range leave the scene, so that hundreds of them cost nothing
  // each frame. The first stays for its shader to be ready before anyone gets there.
  const forward = new T.Vector3(), lastDirection = new T.Vector3(), lastEye = new T.Vector3()
  // Most of the railway is far away. Which cells may come into range is looked up every few steps.
  const stride = 8, looked = new T.Vector3(Infinity, 0, 0)
  let lastSlope, about = []
  return (eye, camera) => {
    const slope = camera ? viewSlope(camera, forward) : 0
    if (slope === lastSlope && forward.equals(lastDirection) && eye.equals(lastEye)) return
    lastSlope = slope
    lastDirection.copy(forward)
    lastEye.copy(eye)
    const padding = Math.hypot(1, slope)
    if (!(eye.distanceTo(looked) < stride)) {
      looked.copy(eye)
      about = tiles.filter(({ mesh, bounds }) => mesh.parent === near || bounds.distanceToPoint(eye) < 105 + stride)
    }
    for (const tile of about) {
      const { mesh, bounds, data } = tile
      const { center, radius } = mesh.geometry.boundingSphere
      const far = bounds.distanceToPoint(eye) >= 105
      if (tile !== tiles[0] && far === (mesh.parent === near)) far ? near.remove(mesh) : near.add(mesh)
      if (far ||
          outsideView(center.x - eye.x, center.z - eye.z, forward, slope, radius * padding)) {
        mesh.visible = false
        continue
      }
      const source = tile.original ??= data.array.slice()
      let n = 0, changed = false
      for (let i = 0; i < source.length; i += data.stride) {
        const dx = source[i] - eye.x, dz = source[i + 2] - eye.z
        // The joint pitch is 0.625 m and each tie projects 1.34 m
        // either side. Include both ends through the entire 102 m fade.
        if (dx * dx + dz * dz > 105 ** 2 || outsideView(dx, dz, forward, slope, 3 * padding)) continue
        for (let j = 0; j < data.stride; j++, n++) {
          if (data.array[n] !== source[i + j]) {
            data.array[n] = source[i + j]
            changed = true
          }
        }
      }
      if (changed) data.needsUpdate = true
      mesh.geometry.instanceCount = n / data.stride
      mesh.visible = n > 0
    }
  }
}

const widths = [-halfBed, -1.42, 1.42, halfBed]
// The stones along the edge lie on the ground here and halfway to the next sections, and the
// middle comes up with ground that is higher than the sleepers.
export function bedSection(points, i, H) {
  const p = points[i], edge = (p, w) => H(p.x + p.nx * w, p.z + p.nz * w)
  return widths.map(w => {
    const x = p.x + p.nx * w, z = p.z + p.nz * w, h = edge(p, w)
    let rise = 0
    for (const q of [points[i - 1], points[i + 1]]) if (q)
      rise = Math.max(rise, H((x + q.x + q.nx * w) / 2, (z + q.z + q.nz * w) / 2) - (h + edge(q, w)) / 2)
    return [x, Math.abs(w) < halfBed ? Math.max(p.y, h + rise + .01) : h + rise + .033, z]
  })
}

export function trackNetwork({ scene, Batch, assets, rails, beds, H, stone }) {
  const cells = new Map(), ground = new Map()
  const runs = trackRuns(rails, beds, H)
  for (const { points, concrete } of runs) {
    let prev
    for (const [i, p] of points.entries()) {
      const section = bedSection(points, i, H)
      if (prev) {
        const { p: a, section: last } = prev
        for (let j = 1; j < 4; j++) {
          const u = widths[j-1] / 2.8
          const v = widths[j] / 2.8
          const quad = [last[j-1], section[j-1], section[j], last[j]], uv = [u,a.s, u,p.s, v,p.s, v,a.s]
          // Fold the piece upwards, or the ground shows in the crease.
          if (quad[0][1] + quad[2][1] < quad[1][1] + quad[3][1]) quad.push(quad.shift()), uv.push(...uv.splice(0, 2))
          stone.face(quad, j === 2 ? 0xccc5ba : 0xd8d1c6, uv)
        }
        const x = (a.x + p.x) * .5, z = (a.z + p.z) * .5
        // At the station a single cell spans several parallel tracks.
        // Keep the invisible fittings past the 102 m fade off the GPU.
        const key = cellKey(x, z, 32)
        if (!cells.has(key)) cells.set(key, [])
        const tile = cells.get(key)
        const ties = p.s - a.s
        for (let j = 0; j < ties; j++) {
          const t = j / ties, u = (j + 1) / ties
          const tone = .94 + .13 * Math.sin(x * 56 + z * 25 + 7.62 * j)
          tile.push(mix(a.x,p.x,t), mix(a.y,p.y,t), mix(a.z,p.z,t),
            mix(a.x,p.x,u), mix(a.y,p.y,u), mix(a.z,p.z,u),
            mix(a.nx,p.nx,t), mix(a.nz,p.nz,t), mix(a.nx,p.nx,u), mix(a.nz,p.nz,u),
            concrete ? tone : -tone)
        }
        const cell = cellKey(x, z, 16)
        if (!ground.has(cell)) ground.set(cell, [])
        ground.get(cell).push(a, p)
      }
      prev = { p, section }
    }
  }
  // Query nearby track spans for foot contact, without moving the
  // underlying terrain, fitted road panels or station platforms.
  function floor(x, z, base) {
    let level = base
    for (let i = Math.floor((x-4)/16); i <= (x+4)/16; i++) {
      for (let j = Math.floor((z-4)/16); j <= (z+4)/16; j++) {
        const list = ground.get(i * 1000 + j)
        if (!list) continue
        for (let k = 0; k < list.length; k += 2) {
          const a = list[k], b = list[k + 1], dx = b.x - a.x, dz = b.z - a.z
          const t = ((x-a.x)*dx + (z-a.z)*dz) / (dx*dx + dz*dz)
          // Extending a span past its ends produces a false rail across
          // the middle of the track at every sampling point.
          if (t < -.05 || t > 1.05) continue
          const d = Math.hypot(x - mix(a.x,b.x,t), z - mix(a.z,b.z,t))
          if (d >= halfBed) continue
          const rail = .1 * clamp(1 - Math.abs(d - .76) / .27)
          const top = mix(a.y,b.y,t) + .048 + rail
          level = Math.max(level, mix(top, base, clamp((d - 1.35) / (halfBed - 1.35))))
        }
      }
    }
    return level
  }
  return { floor, route: throughRoute(runs, beds), update: detailCells(scene, Batch, assets, cells) }
}
