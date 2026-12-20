import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { trackMargin, courses, excavation, ruinsPoint, wallDistance, wallTop } from './forestPlan.js'

// All surfaces use tiled CC0 materials. Vertex channels store distance
// from a wall, plant cover and the uncovered gravel/sandy soil mixture.
function material(assets, season, slab) {
  const m = new T.MeshLambertMaterial({ map: assets.rocky_gravel, vertexColors: true })
  m.defines = { SLAB: slab ? 1 : 0 }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      season,
      wall: { value: assets.concrete_wall_004 },
      moss: { value: assets.concrete_moss },
      soil: { value: assets.forrest_ground_01 },
      gravel: { value: assets.gravel_road },
    })
    shader.fragmentShader =
      `
   uniform vec3 season;
   uniform sampler2D wall,moss,soil,gravel;
   float grey(vec3 c){return dot(c,vec3(.26,.62,.12));}
   #define stone(A) grey(texture2D(map,A).rgb)
  ` +
      shader.fragmentShader.replace('#include <color_fragment>', '').replace(
        '#include <map_fragment>',
        `
    vec2 p=vMapUv;
    float pit=stone(p*1.66);
    float grit=stone(p*.379);
    float stain=texture2D(moss,p*.234).g;
    float fine=stone(p*3.9);
    #if SLAB
      float top=vColor.r;
      float height=vColor.g;
      float course=vColor.b;
      float sand=grey(texture2D(wall,p*.314).rgb);
      float rain=stone(p*vec2(.184,.036));
      float drip=stone(p*vec2(.494,.061));
      float green=texture2D(moss,p*vec2(.62,.24)).g;
      float spots=clamp(.38+grit*.85+pit*.66+fine*.47,.4,1.42);
      float seam=1.-smoothstep(.002,.012,abs(height-.64+.019*grit));
      float dark=1.-smoothstep(.05,.54,.52*height+1.15*rain+.73*drip-2.14*green+.29);
      float dirt=smoothstep(.26,.55,rain*.44+drip*.35+stain*.58);
      float pink=smoothstep(.49,.62,green*.63+grit*.74+rain*.45-.18*height);
      vec3 cement=vec3(.594,.572,.541)*(1.32*sand+.41)*(.41+.72*course);
      vec3 aged=mix(cement,vec3(.405,.181,.167),pink*.85);
      aged=mix(aged,vec3(.053,.046,.049),.8*dark+.11*dirt);
      aged*=.64+.66*smoothstep(.07,.43,drip*.75+pit*.62);
      aged*=1.-.42*seam;
      aged*=mix(vec3(.34,.29,.18),vec3(1.),1.-smoothstep(.71,.99,height+grit*.44));
      vec3 cap=mix(vec3(.65,.638,.603),vec3(.177,.169,.142),smoothstep(.33,.5,stain*.72+grit*.44));
      cap*=.63+.98*grit+.49*pit;
      vec3 base=mix(aged,cap,top);
      diffuseColor.rgb=mix(base*spots,vec3(.87,.92,.98)*(.8+.6*pit),season.z*top);
    #else
      float nearWall=1.-smoothstep(.015,.55,vColor.r);
      float bloom=stone(p*.094);
      float mossy=vColor.g+2.84*(stain-.33)+1.67*(grit-.283)+1.16*(pit-.284)+.96*(bloom-.284);
      float growth=smoothstep(.39,.62,mossy);
      float rough=grey(texture2D(gravel,p*.67).rgb);
      vec3 dirt=texture2D(soil,p*.34).rgb;
      vec3 rock=vec3(.51,.472,.431)*clamp(.12+grit*.67+pit*1.45+fine*.82+rough*.23,.09,1.76);
      rock*=clamp(.33+2.32*stone(p*.613)+.7*(bloom-.28),.28,1.44);
      float scorch=length((p-vec2(-2.15,-6.17))*vec2(1.03,1.43));
      rock*=.21+.79*smoothstep(.36,1.44,scorch+(pit-.29)*2.85);
      rock*=1.-.81*(1.-smoothstep(.202,.31,pit*.63+fine*.37));
      float colony=smoothstep(.57,1.09,mossy+pit*.46+stain*.32-rough*.27);
      vec3 peat=.52*dirt*dirt*vec3(.55,.52,.47);
      vec3 leaves=mix(vec3(.069,.072,.013),vec3(.346,.31,.048),smoothstep(.371,.45,rough*.63+pit*.53));
      leaves=mix(leaves,vec3(.249,.109,.023),season.y*.46);
      vec3 roots=mix(peat,leaves,colony*.65)*(.18+2.49*grit);
      vec3 bank=vec3(.235,.135,.109)*(.084+rough*.78+pit*1.48+fine*.66+2.14*(bloom-.27));
      vec3 bare=mix(rock,roots,growth);
      vec3 earth=mix(bare,mix(bank,roots,smoothstep(.47,.83,mossy)),vColor.b);
      float snow=smoothstep(.195,.42,fine*.42+pit*.36+grit*.41+vColor.b*.154);
      diffuseColor.rgb=mix(earth,vec3(.89,.932,.991)*(.72+.64*pit),season.z*(.42+.58*snow));
      diffuseColor.rgb*=(1.-.65*nearWall)*(.96-.27*vColor.b)*(1.-.5*smoothstep(6.,12.,abs(p.x)+bloom*2.25));
    #endif
  `,
      )
  }
  return m
}

function scatter(u, v, d) {
  const local = (x, z, w, r) => Math.exp(-(((u - x) / w) ** 2 + ((v - z) / r) ** 2))
  const g =
    0.076 +
    0.57 * Math.max(0, 1 - d / 1.39) +
    0.085 * Math.cos(u * 1.27 + v * 0.91) +
    0.092 * Math.sin(v * 2.13 - u * 0.65)
  return Math.min(
    1,
    g +
      0.81 * local(2.23, -6, 1.28, 4.2) +
      0.52 * local(-2.8, -6.16, 1.16, 0.9) +
      0.83 * local(1.55, 8.75, 4, 2.6) +
      0.66 * local(6.85, 4.21, 2.7, 1.9) +
      0.79 * local(-7, -1.26, 2.4, 2.98) +
      0.35 * (Math.abs(u) > 7.7 ? 1 : 0),
  )
}

export function forestRuins(scene, H, season, assets, plants, rand) {
  const floor = (u, v) => excavation(u, v, H(...ruinsPoint(u, v)))
  const add = (geo, mat, shadow = true) => {
    const mesh = new T.Mesh(geo, mat)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  const ground = new T.PlaneGeometry(44, 36, 198, 162).rotateX(-Math.PI / 2)
  const { position, uv } = ground.attributes,
    channels = []
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getZ(i),
      [x, z] = ruinsPoint(u, v)
    position.setXYZ(i, x, floor(u, v), z)
    uv.setXY(i, u, v)
    const d = wallDistance(u, v)
    const edge = Math.max(Math.abs(v) - 10.59, Math.abs(u + 0.5) - 15.06)
    const bank = T.MathUtils.smoothstep(edge, -0.66, 0.95)
    const wear = v < -10 ? 1 - T.MathUtils.smoothstep(trackMargin(x, z), -0.28, 0.58) : 0
    const cover =
      scatter(u, v, d) * (1 - bank) +
      bank * (0.26 + 0.13 * Math.sin(u * 1.43 + v) + 0.47 * Number(Math.abs(u) > 10 || Math.abs(v) > 14.9))
    channels.push(Math.min(1, Math.max(0, d)), cover * (1 - wear), bank * (1 - 0.57 * wear))
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(channels, 3))
  ground.computeVertexNormals()
  add(ground, material(assets, season, false), false)

  const parts = []
  for (const [i, [u, v, a, b, w]] of courses.entries()) {
    const length = a - u + b - v,
      sections = Math.ceil(length / (2.24 + rand() * 0.83))
    const angle = Math.atan2(b - v, a - u) - (61 * Math.PI) / 180
    const start = ruinsPoint(u, v)
    const at = (d) => [start[0] + Math.cos(angle) * d, start[1] + Math.sin(angle) * d]
    let left = -0.048
    for (let j = 0; j < sections; j++) {
      const right = j + 1 === sections ? length + 0.048 : ((j + 1) * length) / sections + rand() * 0.23 - 0.11
      const y = wallTop - 0.024 * rand() - 0.006 * (i % 2)
      const [x, z] = at((right + left) * 0.5)
      for (const cap of [false, true]) {
        const L = right - left - (cap ? 0.017 : 0.004),
          width = w + (cap ? 0.052 : 0),
          height = cap ? 0.146 : 1.34
        const chunk = new T.BoxGeometry(L, height, width, Math.ceil(L * 6), cap ? 1 : 4, 3)
        const { position, uv, normal } = chunk.attributes,
          colours = []
        const variant = 0.35 + 0.65 * rand(),
          phase = rand() * 7
        for (let k = 0; k < position.count; k++) {
          let p = position.getX(k),
            h = position.getY(k),
            r = position.getZ(k)
          const end = Math.abs(p) > L * 0.5 - 0.001
          const chip = Math.sin(271 * p + 316 * h + 193 * r) * 0.5 + 0.5
          if (end) p -= Math.sign(p) * chip ** 4 * (cap ? 0.041 : 0.018)
          if (cap) {
            r *= 1 - 0.14 * chip ** 3
            h -= chip ** 3 * (end ? 0.058 : 0.026)
          } else if (h > 0) h += 0.014 * chip
          const top = normal.getY(k) > 0.5
          const depth = (cap ? 0.073 : 0.799) - h
          position.setXYZ(k, p, -depth, r)
          uv.setXY(k, phase + (Math.abs(normal.getX(k)) > 0.9 ? r : p), top ? r + phase : depth)
          colours.push(Number(top), depth, variant)
        }
        chunk.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
        chunk.rotateY(-angle).translate(x, y, z)
        parts.push(chunk)
      }
      left = right
    }
  }
  add(mergeGeometries(parts), material(assets, season, true))
  debris(scene, season, rand, floor)
  for (let i = 0; i < 4700; i++) {
    const u = rand() * 31 - 16,
      v = rand() * 21 - 10.5,
      d = wallDistance(u, v)
    if (d < 0.07 || scatter(u, v, d) < 0.53 + rand() * 0.28) continue
    const [x, z] = ruinsPoint(u, v)
    plants.meadow.push(x, floor(u, v), z, 0.09 + 0.265 * rand())
  }
}

// Small-scale debris on the gravel, chipped slab ends, lifting eyes and
// worn traces of paint. Instanced grit is local to the clearing.
function debris(scene, season, rand, floor) {
  const stones = [],
    powder = [],
    stems = []
  const material = new T.MeshLambertMaterial({ vertexColors: false })
  const at = (u, v, y) => {
    const [x, z] = ruinsPoint(u, v)
    return new T.Vector3(x, y, z)
  }
  function chip(u, v, colour, scale, sink, flat = 0.48) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(rand() * 0.23, rand() * 6.28, rand() * 0.23))
    const d = scale * (0.58 + rand() * 0.96)
    stones.push([
      new T.Matrix4().compose(
        at(u, v, floor(u, v) + sink),
        q,
        new T.Vector3(d, d * flat, d * (0.48 + rand() * 0.68)),
      ),
      colour,
    ])
  }
  const tints = [0x514440, 0x776658, 0xded6ce, 0x514e45, 0xece4d6, 0xccc8c0, 0x423b3a]
  for (let i = 0; i < 2650; i++) {
    const u = 24 * rand() - 12,
      v = rand() * 20 - 10
    chip(u, v, tints[Math.floor(rand() * 7)], 0.014 + 0.049 * rand() ** 4, 0.007)
  }
  for (const [u, v, size, c] of [
    [-2.12, -6.17, 1, 0x393638],
    [-1.1, -1.91, 0.52, 0x406b50],
    [1.1, -4.29, 0.76, 0x504033],
    [-5.5, 4, 0.51, 0x716150],
    [0.9, 2, 0.56, 0xd5d1ba],
    [4.15, -2.71, 0.43, 0xc0b9b2],
    [-4.21, 3.98, 0.41, 0xd6cdbf],
  ]) {
    for (let i = 0; i < 65; i++) {
      const a = rand() * Math.PI * 2,
        r = rand() ** 1.5 * size
      chip(
        u + Math.cos(a) * r,
        v + Math.sin(a) * r,
        i % 7 === 2 ? 0x736762 : c,
        0.012 + rand() * 0.051,
        0.01,
        0.32,
      )
    }
  }
  for (const [u, v, color] of [
    [-1.14, -5.35, 0x4089b8],
    [-0.67, -7.41, 0xd6a430],
    [1.51, -7.1, 0x426898],
    [-1.56, 0.35, 0x205139],
    [3.45, -0.65, 0x465f79],
    [2.24, 4.82, 0xdecec0],
    [-2.2, 0.62, 0x305635],
    [2.24, -5.71, 0xdcd3bc],
    [5.22, 1.63, 0x9ccbe2],
  ]) {
    for (let i = 0; i < 5; i++)
      chip(
        u + 0.112 * rand(),
        v + 0.12 * rand(),
        i % 4 ? color : 0xe4e2db,
        0.028 + 0.036 * rand(),
        0.032,
        0.73,
      )
  }
  const rock = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), material, stones.length)
  for (let i = 0; i < stones.length; i++) {
    rock.setMatrixAt(i, stones[i][0])
    rock.setColorAt(i, new T.Color(stones[i][1]))
  }
  rock.receiveShadow = true
  rock.onBeforeRender = () => {
    material.color.setScalar(1 - season.value.z * 0.2)
  }
  scene.add(rock)
  for (const [u, v, angle] of [
    [4.13, -0.61, 0],
    [4.13, -2.24, 0],
    [-4.28, 0.71, 0],
    [-4.28, -1.48, 0],
    [6.3, 0, 1.57],
    [-2.56, -8.28, 1.57],
    [0, -7.88, 0],
  ]) {
    const loop = new T.TorusGeometry(0.058, 0.009, 5, 9, Math.PI)
    loop.rotateY((61 * Math.PI) / 180 + angle + Math.PI / 2).translate(...at(u, v, wallTop - 0.023).toArray())
    stems.push(loop)
  }
  scene.add(new T.Mesh(mergeGeometries(stems), new T.MeshLambertMaterial({ color: 0x48352a })))
  for (const [u, v, turn] of [
    [0, -1.63, 0],
    [6.93, 0, 1.57],
  ]) {
    // Fragmented brush marks on the caps.
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 92; i++) {
        const t = rand(),
          a = 0.096 * Math.sin(t * 7.1 + j) + rand() * 0.033,
          b = t * 0.198 + 0.265 * j
        const point = at(
          u + a * Math.cos(turn) + b * Math.sin(turn),
          v + b * Math.cos(turn) - a * Math.sin(turn),
          wallTop - 0.01 + rand() * 0.01,
        )
        const shape = new T.PlaneGeometry(0.017 + 0.019 * rand(), 0.015 + 0.021 * rand())
        shape
          .rotateX(-Math.PI / 2)
          .rotateY(t * 3.14)
          .translate(...point.toArray())
        powder.push(shape)
      }
  }
  const ink = new T.Mesh(
    mergeGeometries(powder),
    new T.MeshLambertMaterial({ color: 0xb84d40, transparent: true, opacity: 0.26, depthWrite: false }),
  )
  ink.onBeforeRender = () => {
    ink.material.opacity = 0.26 * (1 - season.value.z)
  }
  scene.add(ink)
}
