import * as T from 'three'
import { putAway } from './putAway.js'
import { hitInstances } from './shelfShapes.js'

export function meshGrid(n, m, point) {
  const p = [],
    uv = [],
    lit = [],
    indices = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [x, y, z, s, t, g] = point(i / n, j / m, j)
      p.push(x, y, z)
      uv.push(s, 1 - t)
      lit.push(g, g, g)
      const a = j * (n + 1) + i
      if (i < n && j < m) indices.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2)
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(lit, 3))
  return geo
}

// Package shapes one unit high, wide and deep, standing on y=0 with the front
// towards +z. The shops scale them to the real sizes.
// Clip only the two corners facing the shopper. Keep the nutrition panel
// off the bevel and on the wide, flat part of the side. A box behind the
// front row needs just four corners.
export function wrappedBox({ back = false, panel = true, flap = false } = {}) {
  const p = [], uv = [], colors = [], triangles = []
  function face(light, points) {
    const start = p.length / 3
    for (const [x, y, z, u, v] of points) {
      p.push(x, y, z)
      uv.push(u, v)
      const gain = light * (.69 + y * .31)
      colors.push(gain, gain, gain)
    }
    for (let i = 2; i < points.length; i++) triangles.push(start, start + i - 1, start + i)
  }
  const corners = back
    ? [[-.5, -.5], [-.5, .5], [.5, .5], [.5, -.5]]
    : [[-.5, -.5], [-.5, .464], [-.48, .5], [.48, .5], [.5, .464], [.5, -.5]]
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length]
    const side = a[0] === b[0], rear = a[1] === -.5 && b[1] === -.5
    const at = ([x, z], y, end) => {
      const edge = x > 0 ? .985 : .015
      const u = side ? (panel ? 2 + end : edge) : .5 + (rear ? -x : x)
      return [x, y, z, u, y]
    }
    const light = side ? .56 : a[1] === b[1] ? .99 : a[0] < 0 ? 1.14 : .75
    face(light, [at(a, 0, 0), at(b, 0, 1), at(b, 1, 1), at(a, 1, 0)])
  }
  face(.78, corners.map(([x, z]) => [x, 1, z, x + .5, .985]))
  face(.32, corners.map(([x, z]) => [x, 0, z, x + .5, .015]).reverse())
  if (flap) {
    // The tucked top flap and the fine ridge along its overlapping edge.
    const across = (z, y, w) => [[-w, y, z, .5 - w, .985], [w, y, z, .5 + w, .985]]
    const [a, b] = across(-.425, 1.0006, .43)
    const [c, d] = across(.027, 1.0014, .46)
    const [e, f] = across(.045, 1, .46)
    face(.89, [a, c, d, b])
    face(.49, [c, e, f, d])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  return g
}

// Both the loose packet and its shelf copy follow the same puffed film,
// pinched seals, wrinkles and printed face. Only the shop bakes in light.
export function sealedPacket(columns, rows, size) {
  const { PI, sin, cos, max, min, abs } = Math
  const [w, h, d] = size ?? [1, 1, 1]
  return meshGrid(columns, rows.length - 1, (u, v, j) => {
    const t = rows[j], a = (u - .5) * 2 * PI, x = sin(a), z = cos(a)
    const k = min(t, 1 - t), puff = sin(PI * t) ** .46
    const fan = sin(21 * x + 9 * t) * cos(4 * x - 11 * t)
    const seam = min(1, max(0, (k - .037) * 19))
    const crease = fan * (.055 + .14 * max(0, 1 - k * 5)) + .043 * sin(x * 13 + t * 8)
    const cut = size && k === 0 ? .0025 * cos(24 * a) : 0
    const crimp = (.01 + .009 * sin(38 * x) + (t === .029 || t === .965 ? .009 : 0))
    const side = x * (.494 - .067 * puff * seam + .01 * sin(12 * t))
    const y = 1 - t + cut + .014 * fan * puff * seam
    const depth = (t - .5) * .33 + z * (crimp + seam * puff * (.476 + crease))
    const light = size ? 1 : (.54 + .43 * abs(z) + .22 * fan) * (k < .05 ? .72 : 1 - t * .19)
    return [w * side, h * y, d * depth, .5 + x * .5, t, light]
  })
}

export function packet(columns = 12, rows = 10) {
  // Reserve a ring for each pressed seam even on the cheaper front rows.
  const profile = Array.from({ length: rows + 1 }, (_, i) => i / rows)
  if (rows >= 6) {
    profile[1] = .037
    profile[rows - 1] = .965
  }
  return sealedPacket(columns, profile)
}

// Fewer sides can be asked for, with most of them kept round the front.
export function turned(profile, sides = 16) {
  return meshGrid(sides, profile.length - 1, (u, t, j) => {
    const s = u * 2 - 1
    const a = Math.PI * (sides < 16 ? 0.6 * s + 0.4 * s ** 3 : s)
    const [y, r, v = 1 - y] = profile[j]
    const light = Math.max(0, Math.cos(a + 0.36))
    const shine = Math.pow(light, 35) * 0.38 + Math.pow(Math.max(0, Math.cos(a - 0.95)), 39) * 0.3
    return [Math.sin(a) * r, y, Math.cos(a) * r, 0.5 + 0.49 * Math.sin(a), v,
      (0.55 + light * 0.32 + shine) * (0.7 + y * 0.3)]
  })
}

// One continuous dark glass silhouette underneath the paper body label.
export const bottleGlass = [[1, 0], [1, 0.195], [0.91, 0.181], [0.785, 0.241], [0.71, 0.308],
  [0.659, 0.446], [0.604, 0.5], [0.045, 0.5], [0.012, 0.461], [0, 0.35], [0, 0]]

// The aisle lighting is fixed to the building. Approximate two long light
// strips on glossy packages in object space, even when viewed from the side.
function finishMaterial(map, side) {
  const material = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sidePanel = { value: side }
    const varying = `
      varying vec3 vEye, vNormalLocal;
      varying vec2 vFinish;
      varying float vPrinted;
    `
    shader.vertexShader = varying + 'uniform vec4 sidePanel; attribute vec4 printRect; attribute vec2 span; attribute float gloss;\n' + shader.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = uv.x > 1.5
            ? sidePanel.xy + vec2(uv.x - 2., uv.y) * sidePanel.zw
            : vec2(printRect.x, 1. - printRect.y - printRect.w) + uv * printRect.zw;
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vPrinted = step(.00001, printRect.z);
        mat3 basis = mat3(instanceMatrix);
        vec3 scaleLocal = vec3(length(basis[0]), length(basis[1]), length(basis[2]));
        mat3 axes = mat3(modelViewMatrix) * mat3(basis[0]/scaleLocal.x, basis[1]/scaleLocal.y, basis[2]/scaleLocal.z);
        vEye = -mvPosition.xyz * axes;
        vNormalLocal = normalize(normal / scaleLocal);
        vFinish = vec2(gloss, span.x + position.y * span.y);`)
    // Bare glass, metal and lids take only their tint.
    shader.fragmentShader = varying + shader.fragmentShader.replace('#include <map_fragment>', `
      vec4 plain = diffuseColor;
      #include <map_fragment>
      diffuseColor = mix(plain, diffuseColor, vPrinted);
    `).replace('#include <opaque_fragment>', `
      vec3 n = normalize(vNormalLocal);
      vec3 eye = normalize(vEye);
      vec3 ray = reflect(-eye, n);
      float edge = 1. - abs(dot(eye,n));
      float strip = 1. - smoothstep(.017,.075,abs(ray.x - .59));
      float rim = 1. - smoothstep(.012,.105,abs(ray.x + .8));
      float highlights = (.46*strip+.25*rim) * smoothstep(-.3,.74,ray.z)
        + .23*pow(edge,4.) + .24*pow(max(0.,ray.y),12.);
      float light = .65 + .35*smoothstep(0.,.16,vFinish.y);
      light *= 1.-.22*smoothstep(.8,1.,vFinish.y);
      outgoingLight = light * (outgoingLight + vFinish.x * highlights * vec3(.95,.97,1.));
      #include <opaque_fragment>
    `)
  }
  return material
}

// One instanced mesh for every shape. Each package has its own place in the
// print sheet, gloss and tint, and `span` places a label on its package so the
// shading runs over the whole height.
export function packages(parent, name, map, side = new T.Vector4()) {
  const batches = new Map(), meshes = new Map()
  // Each part answers with its place in the batch, to be found again later.
  // A multi-part package shares one position between its parts, and the
  // parts themselves between copies. Simple packages supply both at once.
  function add(shape, item, part = item) {
    if (!batches.has(shape)) batches.set(shape, [])
    const list = batches.get(shape), slot = [shape, list.length]
    list.push({ item, part, slot })
    return slot
  }
  // A lid may come from the shop while the carton is printed here.
  // Give both the same bounds as their final display geometry.
  function target(slots, lid) {
    const bounds = lid?.bounds ?? new T.Box3()
    for (const [shape, i] of slots) batches.get(shape)[i].bounds = bounds
    function pick(eye, look) {
      const pack = hitInstances(meshes, slots, eye, look)
      return lid ? Math.min(pack, lid.pick(eye, look)) : pack
    }
    return { bounds, pick }
  }
  // Several thousand packs can share a shape. Write the attributes with
  // the matrices, and only attach the mesh once all its packs are ready.
  function* steps(shapes, bare, fromLeft = false) {
    const material = finishMaterial(map, side), full = [0, 1]
    const obj = new T.Object3D(), tint = new T.Color(), area = new T.Box3()
    obj.rotation.order = 'YXZ'
    for (const [shape, list] of batches) {
      // A view from the left entrance usually needs just the first aisles.
      // Keep shelf neighbours together within each metre of frontage.
      if (fromLeft) list.sort((a, b) => Math.floor(a.item.x) - Math.floor(b.item.x))
      const geo = shapes[shape]
      if (!geo.hasAttribute('normal')) geo.computeVertexNormals()
      const printed = !bare?.has(shape)
      const gloss = new Float32Array(list.length), rect = new Float32Array(4 * list.length), span = new Float32Array(2 * list.length)
      geo.setAttribute('gloss', new T.InstancedBufferAttribute(gloss, 1))
      geo.setAttribute('printRect', new T.InstancedBufferAttribute(rect, 4))
      geo.setAttribute('span', new T.InstancedBufferAttribute(span, 2))
      const mesh = new T.InstancedMesh(geo, material, list.length)
      mesh.name = name + ' · ' + shape
      for (let i = 0; i < list.length; i++) {
        if (i && i % 256 === 0) yield
        const { item: v, part, slot, bounds } = list[i]
        // The hand keeps this same slot for picking up and returning the item.
        slot[1] = i
        gloss[i] = part.gloss * v.gain
        if (printed && part.uv) rect.set(part.uv, i * 4)
        span.set(part.span ?? full, i * 2)
        obj.position.set(v.x, v.y + (part.bottom ?? 0), -v.d)
        obj.rotation.set(v.tilt ?? 0, v.angle, 0)
        obj.scale.set(...part.scale)
        obj.updateMatrix()
        if (bounds) {
          if (!geo.boundingBox) geo.computeBoundingBox()
          bounds.union(area.copy(geo.boundingBox).applyMatrix4(obj.matrix))
        }
        mesh.setMatrixAt(i, obj.matrix)
        mesh.setColorAt(i, tint.set(part.tint ?? 0xffffff).multiplyScalar(v.gain))
      }
      parent.add(mesh)
      meshes.set(shape, mesh)
      yield
    }
  }
  function finish(...shapes) {
    for (const _ of steps(...shapes));
  }
  return { add, target, steps, finish, hide: putAway(meshes) }
}
