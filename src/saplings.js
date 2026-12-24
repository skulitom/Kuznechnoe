import * as T from 'three'
import { boundInstances, cellKey, edgeDetail } from './spatialBatches.js'

// Young trees are narrow enough to see through. Each model has a tapered
// trunk, distinct branch tips and folded leaves or a whorl of needles.
// Add the triangles once per species, then instance the model per stand.
function seedling(kind, rand) {
  const evergreen = kind === 0,
    rowan = kind === 2
  const points = [],
    colour = [],
    faces = [],
    distant = [],
    outline = [],
    leaf = [],
    uv = []
  const V = (...v) => new T.Vector3(...v)
  function add(p, c, foliage = false, u = 0, v = 0) {
    uv.push(u, v)
    points.push(...p.toArray())
    colour.push(...c.toArray())
    leaf.push(Number(foliage))
  }
  const bark = new T.Color(evergreen ? 0x5b3927 : 0x55473a)
  function stem(a, b, r, w) {
    const j = points.length / 3
    const axis = b.clone().sub(a).normalize()
    if (!evergreen) {
      r *= 0.65
      w *= 0.65
    }
    const side = axis
      .clone()
      .cross(V(0.7, 0, 0.7))
      .normalize()
    for (let i = 0; i < 3; i++) {
      const n = side.clone().applyAxisAngle(axis, i * 2.0944)
      add(a.clone().addScaledVector(n, r), bark)
      add(b.clone().addScaledVector(n, w), bark)
      const u = j + 2 * i,
        v = j + 2 * ((i + 1) % 3)
      faces.push(u, v, u + 1, v, v + 1, u + 1)
      if (r > 0.002) distant.push(u, v, u + 1, v, v + 1, u + 1)
      if (i === 0 && r > .003) outline.push(u, v, u + 1, v, v + 1, u + 1)
    }
  }
  function blade(root, tip, width, c) {
    const delta = tip.clone().sub(root)
    const cross = delta
      .clone()
      .cross(V(0.1, 1, 0.06))
      .normalize()
      .multiplyScalar(width)
    const j = points.length / 3,
      mid = root.clone().lerp(tip, 0.43)
    add(root, c.clone().multiplyScalar(0.6), true)
    add(mid.clone().add(cross), c, true, 1, 0.43)
    add(tip, c.clone().multiplyScalar(1.17), true, 0, 1)
    add(
      mid
        .clone()
        .sub(cross)
        .add(V(0, -width * 0.57, 0)),
      c,
      true,
      -1,
      0.43,
    )
    faces.push(j, j + 1, j + 2, j + 2, j + 3, j)
  }
  function spray(tip, a, t) {
    const c = new T.Color(evergreen ? 0x466434 : rowan ? 0x638333 : 0x597c31)
    c.multiplyScalar((0.62 + 0.68 * rand()) * (0.52 + 0.61 * t))
    const first = points.length / 3
    for (let i = 0; i < (evergreen ? 10 : 6); i++) {
      const angle = a + i * 2.4 + rand()
      const r = (0.036 + rand() * 0.064) * (rowan ? 1.38 : 1)
      const end = tip
        .clone()
        .add(
          V(
            Math.cos(angle) * r,
            evergreen ? 0.016 + rand() * 0.092 : rand() * 0.062 - 0.027,
            Math.sin(angle) * r,
          ),
        )
      blade(tip, end, evergreen ? 0.017 : rowan ? 0.016 : 0.019, c)
    }
    // At distance, connect the actual leaf tips into a single spray.
    // These vertices keep the same colour, seasonal masks and silhouette.
    for (let i = 0; i < 5; i++) distant.push(first, first + 2 + i * 4, first + 6 + i * 4)
    // Keep a little fan per spray all the way to the horizon. Reusing
    // only leaf vertices preserves seasonal colour and bare winter limbs.
    outline.push(first, first + 2, first + 6, first, first + 10, first + 14)
  }
  let trunk = V(0, -0.037, 0)
  const count = evergreen ? 6 : 8
  for (let j = 1; j <= count; j++) {
    const t = j / count
    const next = V(trunk.x + (rand() - 0.5) * 0.047, t, trunk.z + (rand() - 0.5) * 0.047)
    stem(trunk, next, 0.011 * (1.18 - t + 1 / count), 0.011 * (1.18 - t))
    trunk = next
    if (!evergreen && j === 1) continue
    for (let k = 0; k < (evergreen ? 4 : 2); k++) {
      const a = 2.392 * j + 1.58 * k + rand() * 0.54
      const r = (0.11 + rand() * 0.16) * (1.11 - 0.77 * t)
      const tip = trunk
        .clone()
        .add(V(Math.cos(a) * r, evergreen ? 0.03 : 0.096 + rand() * 0.113, Math.sin(a) * r))
      stem(trunk, tip, 0.0047, 0.0017)
      spray(tip, a, t)
      const mid = trunk.clone().lerp(tip, 0.58)
      spray(mid, a + 0.8, t)
      if (evergreen && j < 6) {
        const b = a + (k % 2 ? 1 : -1) * 0.83
        const end = mid.clone().add(V(Math.cos(b) * r * 0.55, 0.054, Math.sin(b) * r * 0.55))
        stem(mid, end, 0.0024, 0.0011)
        spray(end, b, t)
      }
      if (!evergreen) {
        const end = mid.clone().add(V(0.075 * Math.cos(a + 1.4), 0.063, 0.075 * Math.sin(a + 1.4)))
        stem(mid, end, 0.0028, 0.001)
        spray(end, a + 1.4, t)
        // Keep fine forks in silhouette after leaf fall. Draw these as
        // tapered wood so they cast the same shadow as the parent stem.
        for (const origin of [tip, end]) {
          const side = origin === tip ? 1 : -1
          const dir = a + side * (0.58 + 0.46 * Math.sin(19 * t + k))
          const fork = origin.clone().add(V(0.043 * Math.cos(dir), 0.074, 0.043 * Math.sin(dir)))
          stem(origin, fork, 0.0019, 0.00087)
          for (const turn of [-1, 1]) {
            const b = dir + turn * 1.05
            const twig = fork.clone().add(V(0.039 * Math.cos(b), 0.035 + 0.021 * turn, 0.039 * Math.sin(b)))
            stem(fork, twig, 0.00092, 0.00028)
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key, array, size] of [
    ['position', points, 3],
    ['color', colour, 3],
    ['blade', leaf, 1],
    ['uv', uv, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(array, size))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return { geometry: geo, far: new T.Uint16BufferAttribute(distant, 1), outline: new T.Uint16BufferAttribute(outline, 1) }
}

// A single dense stand can contain half a million triangles. Split only
// those stands, after planting, so each tree keeps its exact pose and tint.
function* patches(stand) {
  if (stand.count < 120) {
    yield stand
    return
  }
  stand.computeBoundingSphere()
  const cells = new Map(), matrix = new T.Matrix4(), tint = new T.Color()
  for (let i = 0; i < stand.count; i++) {
    stand.getMatrixAt(i, matrix)
    const key = cellKey(matrix.elements[12], matrix.elements[14], 36)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(i)
  }
  for (const list of cells.values()) {
    const mesh = new T.InstancedMesh(stand.geometry, stand.material, list.length)
    for (const [i, original] of list.entries()) {
      stand.getMatrixAt(original, matrix)
      stand.getColorAt(original, tint)
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, tint)
    }
    yield mesh
  }
}

export function saplings(scene, groups, H, season, rand, small, overcast) {
  groundShade(scene, H, groups, overcast)
  for (const [kind, trees] of groups.entries()) {
    const { geometry, far, outline } = seedling(kind, rand)
    const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
    mat.userData.unpainted = true
    // Hide deciduous leaves in both the colour and shadow passes.
    function seasonal(s, depth) {
      s.uniforms.season = season
      s.vertexShader =
        'attribute float blade; uniform vec3 season;varying vec3 vSprig;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
         #include <project_vertex>
         vSprig=vec3(uv,blade);
         if(blade>.5){
           ${kind === 0 ? '' : 'if(season.z>.5)gl_Position=vec4(2.,2.,2.,1.);'}
           ${
             depth
               ? ''
               : kind === 0
                 ? 'vColor.rgb=mix(vColor.rgb,vec3(.59,.64,.67),season.z*(.035+.49*smoothstep(.81,.97,uv.y)));'
                 : 'vColor.rgb*=mix(vec3(1.),vec3(2.94,.52,.31),season.y)*mix(vec3(1.),vec3(1.,1.28,.81),season.x);'
           }
         }
       `,
        )
      s.fragmentShader =
        'varying vec3 vSprig;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
         #include <map_fragment>
         if(vSprig.z>.5){
            float vane=abs(vSprig.x),t=vSprig.y;
            float barbs=fract(13.*t-2.45*vane);
            float near=1.-smoothstep(.014,.17,fwidth(t));
            ${
              kind === 0
                ? 'if(vane>.089 && abs(barbs-.5)>.49-near*(.22+.15*vane))discard;'
                : 'if(vane>1.-.17*abs(barbs-.5))discard;'
            }
            ${depth ? '' : 'diffuseColor.rgb*=.57+.51*barbs+.26*t+.41*(1.-smoothstep(.0,.058,vane));'}
         }`,
        )
    }
    mat.onBeforeCompile = (s) => seasonal(s, false)
    // The two broadleaved kinds share their programs.
    mat.customProgramCacheKey = () => 'young' + !kind
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
    depth.onBeforeCompile = (s) => seasonal(s, true)
    depth.customProgramCacheKey = () => 'youngDepth' + !kind
    const cells = new Map()
    for (const t of trees) {
      const id = Math.floor(t[0] / 72) * 100 + Math.floor(t[1] / 72)
      if (!cells.has(id)) cells.set(id, [])
      cells.get(id).push(t)
    }
    for (const list of cells.values()) {
      const mesh = new T.InstancedMesh(geometry, mat, list.length)
      const root = new T.Object3D()
      for (const [i, [x, z, h]] of list.entries()) {
        root.position.set(x, H(x, z) - 0.007, z)
        root.rotation.set(rand() * 0.18 - 0.09, rand() * 6.28, rand() * 0.22 - 0.11, 'YXZ')
        root.scale.set(h * (0.87 + rand() * 0.68), h, h * (0.86 + 0.66 * rand()))
        root.updateMatrix()
        mesh.setMatrixAt(i, root.matrix)
        mesh.setColorAt(i, new T.Color().setScalar(0.64 + rand() * 0.77))
      }
      for (const patch of patches(mesh)) {
        patch.castShadow = !small
        patch.receiveShadow = true
        patch.customDepthMaterial = depth
        boundInstances(patch)
        // Cull individually, but keep the stand's original detail range.
        edgeDetail(patch, far, 118, outline, 245, mesh.boundingSphere)
        scene.add(patch)
      }
    }
  }
}

// A very small sapling is below the shadow map's texel scale. Sample
// the local slope along a fan to keep a soft contact shadow at its roots.
function groundShade(scene, H, groups, overcast) {
  const pos = [],
    uv = [],
    indices = []
  for (const group of groups)
    for (const [x, z, height] of group) {
      if (x < 1550 || (z > 150 && x < 1800)) continue
      const h = Math.min(height, 1.45)
      const base = pos.length / 3
      for (let j = 0; j <= 3; j++)
        for (let i = 0; i <= 6; i++) {
          const u = i / 6,
            v = j / 3 - 0.5
          const a = x + (u - 0.13 + v * 0.27) * h,
            b = z + (0.59 * v - 0.47 * (u - 0.13)) * h
          pos.push(a, H(a, b) + 0.009, b)
          uv.push(u, v)
          if (j && i) {
            const k = base + j * 7 + i
            indices.push(k - 8, k - 1, k - 7, k - 7, k - 1, k)
          }
        }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  const mat = new T.ShaderMaterial({
    uniforms: { overcast },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 tex;
     void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 tex;uniform float overcast;
     void main(){
       float t=tex.x,stem=abs(tex.y);
       float tuft=length(vec2((t-.57)*1.12,stem));
       float shadow=(1.-smoothstep(.12,.47,tuft))*.39;
       shadow*=.76+.24*sin(32.*t+tex.y*24.);
       shadow+=.29*(1.-smoothstep(.013,.099,stem))*(1.-smoothstep(.11,.42,t));
       gl_FragColor=vec4(.04,.02,.06,shadow*(1.-.78*overcast)*smoothstep(0.,.1,t));
     }`,
  })
  scene.add(new T.Mesh(g, mat))
}
