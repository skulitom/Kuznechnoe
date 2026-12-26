import * as T from 'three'
import { meshGrid } from './marketProducts.js'
import { putAway } from './putAway.js'

// Package shapes one unit high, wide and deep, standing on y=0 with the front
// towards +z. The shops scale them to the real sizes.
export function wrappedBox() {
  const g = new T.BoxGeometry().translate(0, 0.5, 0)
  const { position, normal, uv } = g.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const light = (0.55 + Math.abs(normal.getZ(i)) * 0.44 + normal.getY(i) * 0.23) * (0.69 + y * 0.31)
    colors.push(light, light, light)
    if (normal.getY(i)) uv.setY(i, 0.99)
    if (normal.getX(i)) uv.setX(i, 2 + uv.getX(i))
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}

export function packet(columns = 12, rows = 10) {
  return meshGrid(columns, rows, (u, t) => {
    const a = (u - 0.5) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a)
    const bulge = Math.pow(Math.sin(t * Math.PI), 0.46)
    const crease = Math.sin(x * 13 + t * 4) * Math.cos(t * 12 - x * 5)
    const seal = t < 0.06 || t > 0.94
    return [
      x * (0.495 - 0.069 * bulge + 0.013 * Math.sin(12 * t)),
      1 - t + bulge * crease * 0.018,
      z * (bulge * (0.48 + crease * 0.058) + 0.009) + (t - 0.5) * 0.33,
      0.5 + x * 0.5, t,
      (0.54 + 0.43 * Math.abs(z) + 0.24 * crease) * (seal ? 0.72 : 1 - t * 0.19),
    ]
  })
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
  // Several thousand packs can share a shape. Write the attributes with
  // the matrices, and only attach the mesh once all its packs are ready.
  function* steps(shapes, bare, fromLeft = false) {
    const material = finishMaterial(map, side), full = [0, 1]
    const obj = new T.Object3D(), tint = new T.Color()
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
        const { item: v, part, slot } = list[i]
        // The hand keeps this same slot for picking up and returning the item.
        slot[1] = i
        gloss[i] = part.gloss * v.gain
        if (printed) rect.set(part.uv, i * 4)
        span.set(part.span ?? full, i * 2)
        obj.position.set(v.x, v.y + (part.bottom ?? 0), -v.d)
        obj.rotation.set(v.tilt ?? 0, v.angle, 0)
        obj.scale.set(...part.scale)
        obj.updateMatrix()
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
  return { add, steps, finish, hide: putAway(meshes) }
}
