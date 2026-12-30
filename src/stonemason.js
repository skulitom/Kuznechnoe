import * as T from 'three'
import { coarseSteps, distantDetail, preparedDetail } from './cellMeshes.js'
import { indexedNormals } from './meshNormals.js'
import {
  centre,
  level,
  flags,
  benches,
  stairways,
  whiteBlueWhite,
  platformRadius,
} from './novostroyekPlan.js'

const { PI, sin, cos } = Math
const detail = 0.05

// The full carving takes tens of frames to simplify during a walk.
// Prepare the same short list in turns while the town is loading.
export function* stoneFigure(bytes) {
  const n = new DataView(bytes).getUint32(0, true)
  const geo = new T.BufferGeometry()
  const pts = new Int16Array(bytes, 4, 3 * n)
  const tris = new Uint16Array(bytes, 4 + 6 * n, (bytes.byteLength - 4 - 7 * n) / 2)
  const shade = new Uint8Array(bytes, bytes.byteLength - n, n)
  const at = new Float32Array(3 * n), grey = new Uint8Array(3 * n)
  for (let i = 0; i < 3 * n; i++) at[i] = pts[i] * 0.0001
  for (let i = 0, k = 0; i < n; i++) grey[k++] = grey[k++] = grey[k++] = shade[i]
  geo.setAttribute('position', new T.BufferAttribute(at, 3))
  geo.setIndex(new T.BufferAttribute(tris, 1))
  geo.setAttribute('color', new T.BufferAttribute(grey, 3, true))
  indexedNormals(geo)
  const sparse = new T.Uint16BufferAttribute(yield* coarseSteps(geo, detail), 1)
  return { geometry: geo, sparse }
}

function granite(assets, season) {
  // World scale flecks across the sculpted mesh and the sawn stone.
  // The three projections avoid pinching at the crown and fingertips.
  const mat = new T.MeshStandardMaterial({ color: 0x9c877e, roughness: 0.84, vertexColors: true })
  mat.onBeforeCompile = (s) => {
    s.uniforms.gritMap = { value: assets.rocky_gravel }
    s.uniforms.weatherMap = { value: assets.lichen_rock }
    s.uniforms.season = season
    s.vertexShader =
      'varying vec3 stoneAt,stoneN;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      stoneAt=(modelMatrix*vec4(position,1.)).xyz-vec3(1479.,16.,-91.);
      stoneN=normalize(mat3(modelMatrix)*normal);`,
      )
    s.fragmentShader =
      'uniform sampler2D gritMap,weatherMap;uniform vec3 season;varying vec3 stoneAt,stoneN;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 n=abs(normalize(stoneN));
      vec3 k=pow(n,vec3(5.));
      k/=dot(k,vec3(1.));
      vec3 q=stoneAt*.336;
      float dust=dot(k,vec3(texture2D(gritMap,q.yz).r,texture2D(gritMap,q.zx).r,texture2D(gritMap,q.xy).r));
      vec3 r=q.yzx*2.33;
      float grains=dot(k,vec3(texture2D(gritMap,r.xy).g,texture2D(gritMap,r.yz).g,texture2D(gritMap,r.zx).g));
      vec3 w=stoneAt*.209;
      float weather=dot(k,vec3(texture2D(weatherMap,w.yz).g,texture2D(weatherMap,w.zx).g,texture2D(weatherMap,w.xy).g));
      float salt=smoothstep(.304,.59,grains);
      float shade=clamp(.184+dust*1.19+grains*.753+.69*(weather-.23),.31,1.58);
      // Exposed grains catch light on the rough upper planes. Darken
      // the bore of the wheel and the contact at the foot of the carving.
      float up=smoothstep(-.16,.87,stoneN.y);
      vec2 disc=stoneAt.xz-vec2(.51,1.375);
      vec2 local=mat2(.99281,-.11971,.11971,.99281)*disc;
      float bore=length(vec2(local.x,stoneAt.y-.88));
      float dark=(1.-smoothstep(.125,.206,bore))*(1.-smoothstep(.156,.258,abs(local.y)));
      float foot=1.-smoothstep(.01,.147,abs(stoneAt.y-2.22));
      diffuseColor.rgb*=shade*(1.+.21*up-.68*dark-.22*foot);
      diffuseColor.rgb+=vec3(.096,.102,.103)*salt*(.69+up);
      diffuseColor.rgb*=1.-.32*(1.-smoothstep(.023,.35,stoneAt.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.82,.86),season.z*smoothstep(.47,.92,stoneN.y+.36*(dust-.31)));`,
      )
  }
  return mat
}
export function stonemason({ scene, frame, H, rod, assets, statue, season, plants, solid, Batch, apron, surface }) {
  const [cx, cz] = centre
  const stone = granite(assets, season)
  const carved = (geo, x, y, z, angle, material = stone) => {
    const mesh = new T.Mesh(geo, material)
    mesh.rotation.y = -angle
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    // As with the bust on the square, the index of drawn faces has to know that it stays.
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    if (geo === statue.geometry) preparedDetail(mesh, detail, statue.sparse)
    else if ((geo.index ?? geo.attributes.position).count > 9000) distantDetail(mesh, detail)
    scene.add(mesh)
    return mesh
  }
  const stonePart = (geo, x, y, z, a, color) => {
    const rgb = new Float32Array(geo.attributes.position.count * 3)
    const c = new T.Color(color)
    const raw = new T.Color(0xb29386)
    c.r /= raw.r
    c.g /= raw.g
    c.b /= raw.b
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    return carved(geo, x, y, z, a)
  }
  const base = (w, h, d, y, col) => stonePart(new T.BoxGeometry(w, h, d), cx, level + y, cz, 0.12, col)
  base(2.09, 0.14, 2.16, 0.066, 0x66544e)
  base(1.65, 0.145, 1.724, 0.206, 0x8b6457)
  base(1.36, 1.924, 1.406, 1.237, 0xb18d80)
  base(1.405, 0.044, 1.442, 2.221, 0xb99989)
  carved(statue.geometry, cx, level + 2.239, cz, 1.488)
  // A real opening through the grindstone and a chamfer on both faces.
  const disc = new T.Shape()
  disc.absarc(0, 0, 0.859, 0, 2 * PI, false)
  const hole = new T.Path()
  hole.absarc(0, 0, 0.145, 0, 2 * PI, true)
  disc.holes.push(hole)
  const wheel = new T.ExtrudeGeometry(disc, {
    depth: 0.408,
    curveSegments: 46,
    bevelThickness: 0.026,
    bevelSize: 0.028,
    bevelSegments: 3,
  })
  wheel.translate(0, 0, -0.204)
  stonePart(wheel, cx + 0.19, level + 0.902, cz + 1.165, 0.12, 0xae887a)
  const { box, local: p } = frame(cx, level, cz, 0.12)
  box(-0.699, 1.127, 0, 0.049, 0.521, 0.742, 0x463934)
  const plate = new Batch()
  const text = surface(768, 512, (c, w, h) => {
    c.fillStyle = '#47372d'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#be9d68'
    c.lineWidth = 5
    c.strokeRect(16, 16, w - 32, h - 32)
    c.fillStyle = '#e1c091'
    c.font = 'bold 77px Georgia'
    c.textAlign = 'center'
    c.fillText('КАМНЕТЁСУ', 384, 277, 655)
    c.fillRect(224, 188, 320, 4)
    c.fillRect(224, 329, 320, 4)
  })
  plate.face(
    [p(-0.727, 0.876, -0.36), p(-0.727, 1.377, -0.36), p(-0.727, 1.377, 0.36), p(-0.727, 0.876, 0.36)],
    0xffffff,
    [0, 0, 0, 1, 1, 1, 1, 0],
  )
  plate.finish(scene, text)
  for (const q of [-1, 1])
    for (const s of [-1, 1]) box(-0.732, 1.127 + q * 0.208, 0.312 * s, 0.018, 0.023, 0.023, 0xd6bb93)

  // Radial paving, cap stones and walls. Put open slots at both stairs.
  const radial = (angle, r, y) => [cx + r * cos(angle), y, cz + r * sin(angle)]
  for (let i = 0; i < 72; i++) {
    const a = (2 * PI * i) / 72,
      b = (2 * PI * (i + 1)) / 72
    const open = stairways.some((f) => cos((a + b) / 2 - f.a) > 0.936)
    const R = platformRadius
    const u = radial(a, R, level),
      v = radial(b, R, level)
    // Three bands of granite setts around the base. Stagger
    // the joints and leave a recessed grout line between courses.
    const slab = [u, v, [cx, level, cz]]
    solid.face(slab, 0x605a54, null, [0, 1, 2])
    for (let k = 0; k < 5; k++) {
      const r = 0.973 + k * 0.665
      const phase = ((k % 2) * PI) / 72
      const x0 = a + phase + 0.002,
        x1 = b + phase - 0.002
      const tile = [
        radial(x0, r, level + 0.014),
        radial(x0, r + 0.645, level + 0.014),
        radial(x1, r + 0.645, level + 0.014),
        radial(x1, r, level + 0.014),
      ]
      apron.face(
        tile,
        [0x9d9187, 0xaca196, 0xaba39b, 0xb9b1a9, 0xa59e94][(i * 3 + k * 7) % 5],
        tile.flatMap(([x, , z]) => [(x - cx) * 0.415, (z - cz) * 0.415]),
      )
    }
    solid.face([u, v, radial(b, R, level - 1.42), radial(a, R, level - 1.42)], 0x7c7368)
    for (let k = 0; k < 4; k++) {
      const y = level - 0.03 - 0.219 * k
      const x0 = a + ((k % 2) * PI) / 72,
        x1 = b + ((k % 2) * PI) / 72 - 0.003
      const wall = [
        radial(x0, R + 0.013, y),
        radial(x1, R + 0.013, y),
        radial(x1, R + 0.013, y - 0.205),
        radial(x0, R + 0.013, y - 0.205),
      ]
      apron.face(
        wall,
        [0x817970, 0x96877b, 0x8a786c, 0x85796e][(k + i) % 4],
        [0, 0, 0.32, 0, 0.32, 0.16, 0, 0.16],
      )
    }
    if (open) continue
    const top = level + 0.212,
      inner = R - 0.21
    solid.face(
      [radial(a, inner, top), radial(a, R, top), radial(b, R, top), radial(b, inner, top)],
      i % 2 ? 0xb1a598 : 0xb8afa5,
    )
    for (const r of [inner, R])
      solid.face([radial(a, r, level), radial(b, r, level), radial(b, r, top), radial(a, r, top)], 0x807365)
  }
  for (const f of stairways) {
    const { box, local: step } = frame(cx, level, cz, f.a)
    let low = 4.02
    for (const [j, end] of [f.top, ...f.treads.slice(0, -1), f.length].entries()) {
      const y = -j * f.rise,
        m = (end + low) / 2,
        w = end - low
      box(m, y - 0.081, 0, w, 0.162, f.width, 0xa99f92)
      box(m, y - 0.78, 0, w, 1.236, f.width - 0.09, 0x706863)
      box(end - 0.039, y - 0.021, 0, 0.086, 0.04, f.width + 0.024, 0xbeb7a6)
      const side = f.width / 2
      for (let j = 0; j < 4; j++) {
        const v = -side + j * side * 0.5
        const n = Math.ceil(w / 0.675)
        for (let k = 0; k < n; k++) {
          const a = low + (k * w) / n + 0.006,
            b = a + w / n - 0.012
          const pt = (x, v) => step(x, y + 0.009, v)
          const corners = [
            pt(a, v + 0.006),
            pt(a, v + side * 0.5 - 0.006),
            pt(b, v + side * 0.5 - 0.006),
            pt(b, v + 0.006),
          ]
          apron.face(
            corners,
            [0xb6aba1, 0xb1a798, 0xbdb4aa, 0xaaa096][(j + k) % 4],
            corners.flatMap((q) => [(q.x - cx) * 0.39, (q.z - cz) * 0.39]),
          )
        }
      }
      for (const sign of [-1, 1]) {
        const v = sign * (f.width / 2 + 0.189)
        const cap = y + 0.251
        box(m, cap - 0.041, v, w, 0.082, 0.44, 0xb6ada0)
        for (let k = 0; k < 7; k++) {
          const n = Math.max(1, Math.round(w / 0.58) + (k % 2))
          for (let g = 0; g < n; g++)
            box(
              low + ((g + 0.5) * w) / n,
              cap - 0.177 - 0.192 * k,
              v,
              w / n - 0.009,
              0.187,
              0.384,
              [0x83766a, 0x766e64, 0x908581, 0x695e56][(k + g + j) % 4],
            )
        }
      }
      low = end
    }
  }
  for (const bench of benches) {
    const { box } = frame(bench.x, level, bench.z, bench.a)
    for (const s of [-1, 1]) {
      box(s * 0.813, 0.227, 0, 0.097, 0.453, 0.479, 0x413737)
      box(s * 0.813, 0.668, 0.251, 0.078, 0.59, 0.081, 0x372d2e)
      box(s * 0.813, 0.651, 0.05, 0.084, 0.054, 0.51, 0x413737)
      box(s * 0.813, 0.542, -0.16, 0.048, 0.246, 0.054, 0x413737)
    }
    for (let j = 0; j < 5; j++) {
      box(0, 0.449, j * 0.109 - 0.253, 2.386, 0.052, 0.096, 0x75332b)
      box(0, 0.541 + j * 0.098, 0.234 + j * 0.012, 2.386, 0.084, 0.051, j % 2 ? 0x82372d : 0x743129)
    }
  }
  // The requested white–blue–white design, 3:2 with equal stripes.
  // Each cloth shares edges through the folds so no seams appear in orbit.
  const { box: stand, local: at } = frame(flags.x, level, flags.z, flags.a)
  stonePart(new T.BoxGeometry(flags.w, 1.77, flags.d), flags.x, level - 0.25, flags.z, flags.a, 0x574944)
  for (const s of [-1, 1])
    for (let j = 0; j < 6; j++) {
      const x0 = flags.w * (j / 6 - 0.5) + 0.005,
        x1 = x0 + flags.w / 6 - 0.01
      const v = s * (flags.d / 2 + 0.012)
      const face = [at(x0, -0.7, v), at(x0, 0.611, v), at(x1, 0.611, v), at(x1, -0.7, v)]
      apron.face(face, j % 2 ? 0x504d4a : 0x55504c, [0.1, 0, 0.1, 0.68, 0.65, 0.68, 0.65, 0])
    }
  stand(0, 0.672, 0, flags.w + 0.137, 0.093, flags.d + 0.104, 0x393536)
  const cloth = new Batch()
  for (const i of [-1, 0, 1]) {
    const u = i * 2.285
    rod(at(u, 0.66, 0), at(u, 9.194, 0), 0.049, 0xbcbab2)
    for (const [y, r] of [
      [0.77, 0.131],
      [0.91, 0.089],
      [9.21, 0.071],
      [9.29, 0.044],
      [9.36, 0.024],
    ])
      rod(at(u, y - 0.066, 0), at(u, y + 0.066, 0), r, 0xa38e69)
    rod(at(u - 0.036, 1, 0.074), at(u - 0.036, 9.069, 0.074), 0.008, 0xbcbbae)
    const [x, z] = flags.point(u, 0)
    const vertex = (l, t) => {
      const wave = sin(7.1 * l + 1.1 * t + i * 0.47),
        f = sin(13 * l - t * 1.6 + i)
      const len = l * (1.974 - 0.095 * t) + 0.052 * (f - sin(-t * 1.6 + i))
      return [
        x - 0.394 * len + l * (0.143 * wave + 0.063 * f),
        level + 9.115 - 1.41 * t - l * (0.212 + 0.146 * t + 0.052 * f),
        z + 0.903 * len - 0.05 * l * wave,
      ]
    }
    for (let j = 0; j < 39; j++)
      for (let k = 0; k < 18; k++) {
        const a = j / 39,
          b = (j + 1) / 39,
          c = k / 18,
          d = (k + 1) / 18
        cloth.face(
          [vertex(a, c), vertex(b, c), vertex(b, d), vertex(a, d)],
          whiteBlueWhite[Math.floor(k / 6)],
          [a, c, b, c, b, d, a, d],
        )
      }
  }
  const fabric = cloth.finish(scene, null, {}, true)
  fabric.material.userData.unpainted = true
  // Drive the cloth from the same simulation clock as the lake.
  // Pin its hoist to each mast, including at the stripe boundaries.
  const gust = { value: 0 }
  fabric.material.onBeforeCompile = (s) => {
    s.uniforms.gust = gust
    s.vertexShader =
      'uniform float gust;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase=gust*2.55-uv.x*7.54-uv.y*.62+position.z*.32;
      float wave=uv.x*(sin(phase)*.11+sin(phase*2.22)*.043);
      transformed+=vec3(wave,.043*cos(phase)*uv.x,wave*.33);`,
      )
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const wind = (time) => {
    gust.value = still.matches ? 0 : time
  }
  // Low outcrops, a pair of young pines and meadow flowers on the bank.
  const rockMat = new T.MeshLambertMaterial({ map: assets.lichen_rock, color: 0x9a9186 })
  for (const [x, z, w, h, d] of [
    [1481.98, -84.71, 2.34, 1.31, 1.52],
    [1486.45, -85.27, 1.73, 0.75, 1.18],
    [1474.45, -85.79, 1.31, 0.54, 1.02],
    [1472.55, -87.16, 1.11, 0.64, 0.98],
    [1484.88, -86.1, 1.19, 0.59, 0.86],
    [1474.14, -95.33, 1.74, 0.683, 1.03],
    [1478.11, -96.19, 1.57, 0.76, 0.82],
  ]) {
    const geo = new T.IcosahedronGeometry(1, 4),
      pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i),
        b = pos.getY(i),
        c = pos.getZ(i)
      const t = 1 + 0.088 * sin(a * 5 + c) * cos(c * 6 + b * 4) + 0.038 * sin(a * 13 + b * 9)
      pos.setXYZ(i, a * w * t, b * h * t, c * d * t)
    }
    geo.computeVertexNormals()
    carved(geo, x, H(x, z) - h * 0.13, z, x * 0.216, rockMat)
  }
  for (const [x, z, h, k] of [
    [1472.8, -83.43, 4.81, -3],
    [1470.24, -85.25, 2.47, -2],
    [1496.5, -92.88, 8.92, -1],
    [1502.36, -84.71, 9.13, -2],
  ])
    plants.trees.push([x, z, h, k])
  for (let i = 0; i < 780; i++) {
    const [x, z] = [cx + 13 * sin(i * 2.4) * sin(i * 0.039), cz + 8.7 * cos(i * 2.4) * sin(i * 0.039)]
    const d = Math.hypot(x - cx, z - cz)
    if (d < 5.08 || Math.abs(z - cz) < 1.91 || (x > cx && z < cz + 1.61) || d > 10.51) continue
    plants.meadow.push(x, H(x, z) - 0.035, z, 0.19 + 0.108 * sin(i))
    if (i % 3 === 1) plants.flowers.push(x, H(x, z), z, 0.316 + 0.096 * cos(i * 2.983))
    if (i % 27 === 3) plants.shrubs.push(x, H(x, z) - 0.076, z, 0.727, 6, 0.49, 0.81, 0.53)
  }
  // Clusters of low flowers along the sheltered side of the flag base.
  for (let i = 0; i < 136; i++) {
    const u = sin(i * 1.053) * 3.16,
      v = 0.79 + 0.53 * (0.5 + 0.5 * sin(2.498 * i))
    const [x, z] = flags.point(u, v)
    const q = frame(x, H(x, z) - 0.036, z, i)
    const h = 0.21 + 0.184 * (0.5 + 0.5 * cos(i * 2.151))
    rod(q.local(0, 0, 0), q.local(0.057, h, 0), 0.012, 0x465127)
    for (let j = 0; j < 3; j++)
      q.box(
        0.059,
        h,
        0.018,
        0.117,
        0.052,
        0.056,
        [0xe89c24, 0xd56621, 0xe5be3a, 0xcea525][i % 4],
        (PI * j) / 3,
      )
    plants.meadow.push(x, H(x, z) - 0.025, z, h * 0.96)
  }
  return wind
}
