import * as T from 'three'
import { edgeDetail } from './spatialBatches.js'

// Shared between cut faces, loose blocks and the natural ground. Project
// in metres so the grain continues around a corner without a UV seam.
export function minerals(s, assets) {
  for (const [name, tex] of Object.entries({
    fracture: assets.rock_pitted_mossy,
    crust: assets.lichen_rock,
    fragments: assets.rocky_gravel,
    bumpStone: assets.rock_pitted_mossy_n,
  }))
    s.uniforms[name] = { value: tex }
  const common = 'varying vec3 rockP, rockN;\n'
  s.vertexShader = common + s.vertexShader
  s.fragmentShader =
    common +
    `
    uniform sampler2D fracture,crust,fragments,bumpStone;
    vec3 planeMix(sampler2D tex,vec3 p,vec3 w){
      return texture2D(tex,p.yz).rgb*w.x+texture2D(tex,p.xz).rgb*w.y+texture2D(tex,p.xy).rgb*w.z;
    }
    vec3 granite(vec3 p, vec3 n,float fresh,float winter,float dist){
      vec3 w=n*n;
      w=w*w;
      w/=max(.001,w.x+w.y+w.z);
      vec3 q=p+vec3(.12*p.y,.24*p.z-.29*p.x,.06*p.x);
      float body=planeMix(fracture,q*.119,w).g;
      vec3 stain=planeMix(crust,q*.31,w);
      float crystal=planeMix(fragments,p*1.81,w).g;
      float grain=planeMix(fragments,q*.43,w).g;
      float close=1.-smoothstep(4.,37.,dist);
      float coarse=.41*body+.59*stain.g;
      float pink=smoothstep(.28,.51,coarse+.13*(grain-.3));
      vec3 matrix=mix(vec3(.19,.188,.185),vec3(.34,.243,.201),pink);
      matrix=mix(matrix,vec3(.315,.302,.302),fresh*.72);
      float cleft=smoothstep(.285,.548,body);
      float vein=smoothstep(.66,.81,body+.28*(grain-.27));
      matrix=mix(matrix,vec3(.526,.503,.485),vein*.32);
      matrix*=.52+.37*cleft+.87*(body-.43);
      // Seams follow the same slightly tilted joint planes across adjoining
      // blocks. Increase the contrast only at visible grain sizes.
      float micro=planeMix(fracture,q*.67,w).g;
      vec2 bump=planeMix(bumpStone,q*.356,w).xy-.5;
      float joint=abs(fract(q.y*.58+body*.24+.07*micro)-.5);
      float split=1.-smoothstep(.001,.015,joint);
      float scale=1.-smoothstep(9.,64.,dist);
      matrix*=clamp(1.+scale*(1.17*bump.x-.87*bump.y+.84*(micro-.57)-.59*split),.32,1.51);
      matrix*=mix(vec3(1.),vec3(.898,.964,1.05),fresh);
      float rim=smoothstep(.58,.79,micro+grain*.32);
      matrix+=vec3(.055,.051,.047)*rim*scale;
      // Dark mica and small, light quartz and feldspar inclusions.
      float salt=smoothstep(.38,.575,crystal);
      float pepper=1.-smoothstep(.105,.231,crystal);
      matrix*=clamp(.69+1.18*grain,.42,1.6)*(1.+close*(salt*.79-pepper*.78));
      float growth=(1.-fresh)*smoothstep(.29,.46,stain.g+max(n.y,0.)*.072);
      matrix=mix(matrix,vec3(.86,.9,.6)*stain.g*stain.g,growth*.92);
      matrix*=.63+1.29*stain.g;
      float snow=smoothstep(.27,.825,n.y+.68*(grain-.29)+.68*(stain.g-.28))*winter;
      return mix(matrix,vec3(.73,.78,.853)*(.73+.87*grain),snow);
    }
  ` +
    s.fragmentShader
}

// Chipped edges around an uneven cap. Make a few shared meshes with
// different joint angles, avoiding one recognisable silhouette.
function block(seed) {
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const corners = [
    [-1, -0.67],
    [-0.57, -1],
    [0.61, -1],
    [1, -0.51],
    [1, 0.71],
    [0.64, 1],
    [-0.56, 1],
    [-1, 0.42],
  ]
  const vertices = [],
    triangles = []
  for (const [u, v] of corners) {
    const x = u * (0.77 + 0.24 * rand()),
      z = v * (0.73 + 0.28 * rand()),
      f = 0.54 + rand() * 0.41
    vertices.push(
      x * 0.86,
      -1.85,
      z * 0.86,
      x,
      0.019 + rand() * 0.61,
      z,
      x * f,
      0.72 + rand() * 0.32 + 0.21 * x,
      z * f,
    )
  }
  vertices.push(-0.16, 1.01, 0.12)
  for (let i = 0; i < 24; i += 3) {
    const j = (i + 3) % 24
    for (let k = 0; k < 2; k++) triangles.push(i + k, i + k + 1, j + k, j + k, i + k + 1, j + k + 1)
    triangles.push(i + 2, 24, j + 2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  const face = g.toNonIndexed()
  const smoothed = face.attributes.normal.array.slice()
  face.computeVertexNormals()
  const normals = face.attributes.normal.array
  for (let i = 0; i < normals.length; i++) normals[i] = 0.76 * normals[i] + 0.24 * smoothed[i]
  face.normalizeNormals()
  return face
}

export function graniteField(scene, data, H, season, assets, roads, stones) {
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    minerals(s, assets)
    s.uniforms.season = season
    const common = 'varying vec3 finishRock;\n'
    s.vertexShader =
      common +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      rockP=(instanceMatrix*vec4(position,1.)).xyz;
      rockN=inverseTransformDirection(transformedNormal,viewMatrix);
      finishRock=vec3(instanceColor.r,instanceColor.g,position.y);
    `,
      )
    s.fragmentShader =
      common +
      'uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      diffuseColor.rgb=granite(rockP,normalize(rockN),finishRock.r,season.z,vViewPosition.z)
        *finishRock.g*(.58+.42*smoothstep(-.12,.67,finishRock.z));
    `,
      )
  }
  const shapes = [block(1489), block(534), block(34498)]
  const groups = new Map(),
    bins = new Map(),
    rubble = new Map()
  const key = (x, z) => Math.floor(x / 12) * 1024 + Math.floor(z / 12)
  let seed = 151
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function add(matrix, cut = 0) {
    const e = matrix.elements,
      x = e[12],
      z = e[14],
      r = Math.hypot(e[0], e[2]),
      shape = Math.floor(rand() * 3)
    if (r < 0.59) {
      const cell = Math.floor(x / 300) + 32 * Math.floor(z / 300)
      if (!rubble.has(cell)) rubble.set(cell, [])
      rubble.get(cell).push({ matrix, cut, tone: 0.45 + 0.92 * rand(), shape: 1 })
      return
    }
    const group = shape + 4 * (Math.floor(x / 950) + 20 * Math.floor(z / 950))
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push({ matrix, cut, tone: 0.75 + 0.43 * rand(), shape })
    if (e[5] < 0.16) return
    const rock = { matrix, shape, inverse: matrix.clone().invert() }
    const reach = r + Math.hypot(e[8], e[10])
    for (let i = Math.floor((x - reach) / 12); i <= Math.floor((x + reach) / 12); i++)
      for (let j = Math.floor((z - reach) / 12); j <= Math.floor((z + reach) / 12); j++) {
        const k = i * 1024 + j
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(rock)
      }
  }
  for (const [matrix] of stones) add(matrix)
  for (const [x, z, a, size, type] of data.outcrops) {
    // Continuous bedrock on the two mapped shelves at Maloye Volkovskoye.
    if (x > 1440 && x < 1540 && z > -630 && z < -484 && type === 0) continue
    const cut = type === 1
    seed = (Math.floor(x * 87) ^ Math.imul(Math.floor(z * 97), 5381)) >>> 0
    const count = type === 2 ? 1 : cut ? 6 : 4
    for (let i = 0; i < count; i++) {
      const angle = a + (rand() - 0.5) * (i ? 0.91 : 0.34)
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const length = size * (i ? 0.056 + 0.29 * rand() : cut ? 0.37 + 0.36 * rand() : 0.77 + 0.234 * rand())
      const width = length * (0.44 + 0.44 * rand())
      const h = width * ((cut ? 0.52 : 0.416) + rand() * 0.54)
      const u = i ? (rand() - 0.5) * size * 2.1 : 0,
        v = i ? (rand() - 0.5) * size * 1.45 : 0
      const X = x + c * u - s * v + (type !== 2 ? rand() - 0.5 : 0),
        Z = z + c * v + s * u + (type !== 2 ? rand() - 0.5 : 0)
      if (roads.blocked(X, Z, null, length + 0.42)) continue
      const dx = (H(X + length, Z) - H(X - length, Z)) / (2 * length)
      const dz = (H(X, Z + length) - H(X, Z - length)) / (2 * length)
      const tilt = 0.68
      add(
        new T.Matrix4().set(
          c * length,
          0,
          -s * width,
          X,
          tilt * length * (c * dx + s * dz),
          h,
          tilt * width * (-s * dx + c * dz),
          H(X, Z) - 0.28 * h,
          s * length,
          0,
          c * width,
          Z,
          0,
          0,
          0,
          1,
        ),
        cut ? 1 : 0,
      )
    }
    // Fans of loose fragments around the larger pieces near the cuts.
    if (cut || (type === 0 && rand() < 0.34)) {
      const n = cut ? 10 : 4
      for (let i = 0; i < n; i++) {
        const X = x + size * (rand() - 0.5) * 1.82,
          Z = z + size * (rand() - 0.5) * 1.8
        const r = 0.11 + 0.46 * rand() ** 2
        if (roads.blocked(X, Z, null, r + 0.14)) continue
        const piece = new T.Matrix4().makeRotationY(6.28 * rand())
        piece.scale(new T.Vector3(r, r * (0.55 + 0.56 * rand()), r * (0.52 + 0.41 * rand())))
        piece.setPosition(X, H(X, Z) - 0.087 * r, Z)
        add(piece, cut ? 1 : 0)
      }
    }
  }
  // A broken block on the approach, stepped faces on the scarp, and
  // shallow slabs along the crowns. Use the same triangles for walking.
  seed = 9842
  for (const [x, z, yaw, length, width, rise] of [
    [1805.2, 258.1, -0.34, 1.62, 1.12, 1.72],
    [1805.8, 259.4, 0.67, 0.86, 0.56, 0.7],
    [1806.7, 258.8, 0.2, 0.61, 0.49, 0.48],
    [1780, 439, -0.76, 6.3, 2.73, 2.55],
    [1781, 448, -0.81, 5.45, 2.85, 2.67],
    [1803, 454, -0.41, 5.68, 2.35, 3.14],
    [1809, 455, -0.17, 7.65, 4.15, 3.3],
    [1819, 459, -0.35, 6.16, 2.73, 2.83],
    [1829, 460, 0.05, 5.9, 3.54, 1.89],
    [1557, 423.6, -0.47, 2.6, 2.15, 0.81],
    [1561.1, 408.9, -0.59, 2.93, 2.32, 0.96],
    [1631.2, 591.2, 0.17, 1.75, 0.91, 0.54],
    [1629, 592.9, -0.25, 1.76, 1.31, 0.94],
    [1632.6, 595.5, 0.46, 1.74, 1.72, 1.35],
    [1630.5, 598, 0.13, 2.84, 1.78, 1.52],
    [1635.8, 597, -0.41, 1.42, 1.3, 0.93],
  ]) {
    if (roads.blocked(x, z, null, length + 0.4)) continue
    const slab = new T.Matrix4().makeRotationY(yaw)
    slab.scale(new T.Vector3(length, rise, width))
    slab.setPosition(x, H(x, z) - 0.18 * rise, z)
    add(slab)
  }
  // Each of the eight edges above has two lower triangles, two upper
  // triangles and a cap. Join the foot directly to the cap at long range.
  // Only change the draw index. Walking still samples the original faces.
  const outline = []
  for (let i = 0; i < 8 * 15; i += 15)
    outline.push(i, i + 7, i + 2, i + 2, i + 10, i + 11, i + 12, i + 13, i + 14)
  const distant = new T.Uint16BufferAttribute(outline, 1)
  // At long range four alternating corners retain a solid cap and skirt.
  // The full mesh is still used for the ground sampler and shadow passes.
  const far = []
  for (let i = 0; i < 120; i += 30) {
    const j = (i + 30) % 120
    far.push(i, i + 12, j, j, i + 12, j + 12, i + 12, i + 13, j + 12)
  }
  const silhouette = new T.Uint16BufferAttribute(far, 1)
  const loose = []
  for (const list of [...groups.values(), ...rubble.values()]) {
    const mesh = new T.InstancedMesh(shapes[list[0].shape], mat, list.length)
    mesh.matrixAutoUpdate = false
    list.forEach(({ matrix, cut, tone }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(cut, tone, 1))
    })
    const small = list[0].matrix.elements
    mesh.computeBoundingSphere()
    if (Math.hypot(small[0], small[2]) < 0.59) {
      loose.push(mesh)
      mesh.onBeforeRender = (_, scene, camera) => {
        // Loose chips share the same geometry as the larger blocks.
        mesh.geometry.setIndex(null)
        mesh.count = mesh.boundingSphere.distanceToPoint(camera.position) < 193 ? mesh.instanceMatrix.count : 0
      }
    } else {
      mesh.castShadow = true
      // A bevel is narrower than a pixel at this range, even in binoculars.
      edgeDetail(mesh, distant, 330, silhouette, 990)
    }
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  // The instances have a vertical Y axis, even on a slope. Intersect
  // their actual triangles in local XZ instead of an enclosing sphere.
  const local = new T.Vector3()
  const floor = (x, z, ground) => {
    const nearby = bins.get(key(x, z))
    if (!nearby) return ground
    for (const { matrix, shape, inverse } of nearby) {
      local.set(x, 0, z).applyMatrix4(inverse)
      if (Math.abs(local.x) > 1.02 || Math.abs(local.z) > 1.02) continue
      const v = shapes[shape].attributes.position.array
      for (let j = 0; j < v.length; j += 9) {
        const u = local.x - v[j],
          w = local.z - v[j + 2]
        const ax = v[j + 3] - v[j],
          az = v[j + 5] - v[j + 2],
          bx = v[j + 6] - v[j],
          bz = v[j + 8] - v[j + 2]
        const det = ax * bz - az * bx
        if (Math.abs(det) < 1e-8) continue
        const a = (u * bz - w * bx) / det,
          b = (w * ax - u * az) / det
        if (a < 0 || b < 0 || a + b > 1) continue
        const top = v[j + 1] * (1 - a - b) + a * v[j + 4] + b * v[j + 7]
        ground = Math.max(ground, (top - local.y) * matrix.elements[5])
      }
    }
    return ground
  }
  floor.near = (x, z) => bins.has(key(x, z))
  // Reject distant debris before Three builds and sorts the render list.
  // Horizontal distance is shared by the eye and the lake reflection.
  floor.showRubble = ({ x, z }) => {
    for (const mesh of loose) {
      const { center, radius } = mesh.boundingSphere
      mesh.visible = (center.x - x) ** 2 + (center.z - z) ** 2 < (radius + 193) ** 2
    }
  }
  return floor
}
