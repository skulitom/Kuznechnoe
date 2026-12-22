import * as T from 'three'
import { minerals, weathering, bumped } from './granite.js'
import { edgeDetail } from './spatialBatches.js'
import { capDepth } from './cragPlan.js'

// One block between joints, open at the back. The outer ring of the front is the
// chipped arris. The shader sets its width in metres and pushes the face out, so the
// plain block used for shadows and distant views always lies inside the full one.
function jointBlock() {
  const lines = [-1, -0.8, -0.3, 0.3, 0.8, 1], n = lines.length, vertices = [], index = []
  for (const y of lines) for (const x of lines) vertices.push(x, y, 1)
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i
      if ((i + j) % 2) index.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
      else index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n)
    }
  const sides = (rim, back) => rim.flatMap((a, i) => {
    const j = (i + 1) % 4
    return [a, back + i, back + j, a, back + j, rim[j]]
  })
  const rim = [0, n - 1, n * n - 1, n * n - n], back = n * n
  for (const i of rim) vertices.push(vertices[i * 3], vertices[i * 3 + 1], -1)
  index.push(...sides(rim, back))
  // The plain block for shadows and distant views. Its front lies a little further in.
  const plain = [0, 1, 2, 3].map((i) => back + 4 + i)
  for (const i of rim) vertices.push(vertices[i * 3] * 0.97, vertices[i * 3 + 1] * 0.98, 0.93)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  // Lambert needs the attribute. Flat shading takes the normal from the triangle.
  geo.setAttribute('normal', new T.Float32BufferAttribute(vertices.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3))
  geo.setIndex(index)
  const [p, q, r, t] = plain
  return { geo, plain: new T.Uint16BufferAttribute([p, q, r, p, r, t, ...sides(plain, back)], 1) }
}

function rockMaterial(season, assets, faces) {
  const mat = new T.MeshLambertMaterial({ flatShading: faces })
  mat.onBeforeCompile = (s) => {
    minerals(s, assets)
    s.uniforms.season = season
    const common = faces
      ? 'varying vec3 blockAt,blockSize,blockLook; varying float blockAlong;\n'
      : 'attribute vec2 look; varying vec2 browLook;\n'
    s.vertexShader =
      common +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        faces
          ? `
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 transformed=position*size;
      vec3 place=instanceMatrix[3].xyz;
      if(position.z>.96){
        vec4 h=fract(sin(vec4(dot(position.xy,vec2(12.99,78.23)),dot(position.yx,vec2(39.35,11.14)),
          dot(position.xy,vec2(73.16,52.24)),dot(position.yx,vec2(27.17,61.7)))+dot(place,vec3(1.31,2.17,3.73)))*4375.85);
        vec2 way=sign(position.xy), at=abs(position.xy);
        vec2 inner=1.-step(.9,at), middle=1.-step(.5,at);
        float body=inner.x*inner.y;
        // Broken corners and a chipped arris of 5 to 40 cm.
        vec2 arris=min(size.xy*.45,.05+.38*h.xy*h.xy*h.xy);
        transformed.xy=mix(transformed.xy,way*(size.xy-arris),(1.-middle)*inner);
        transformed.xy+=(h.xy-.5)*size.xy*.42*middle;
        float bulk=min(1.,min(size.x,size.y)*.62);
        transformed.z+=body*(.04+bulk*(.1+.5*h.z*h.z))-(1.-body)*.16*h.w*bulk;
        transformed.xy-=(1.-inner.x)*(1.-inner.y)*way*size.xy*vec2(.05,.09)*h.zw;
      }
      blockAt=transformed;
      blockSize=size;
      blockLook=instanceColor;
      transformed/=size;
      rockP=(instanceMatrix*vec4(transformed,1.)).xyz;
      vec3 run=instanceMatrix[0].xyz/size.x;
      blockAlong=dot(rockP,run)+place.y*.07;
      rockN=instanceMatrix[2].xyz/size.z;
    `
          : `
      #include <begin_vertex>
      rockP=position; rockN=normal; browLook=look;
    `,
      )
    s.fragmentShader =
      common.replace(/attribute[^;]*;/, '') +
      'uniform vec3 season;\n' +
      s.fragmentShader
        .replace('#include <common>', '#include <common>\n')
        .replace(
          '#include <color_fragment>',
          faces
            ? `
      vec3 flatN=normalize(cross(dFdx(rockP),dFdy(rockP)));
      float dist=vViewPosition.z;
      vec3 stone=granite(rockP,flatN,blockLook.r*.86,season.z,dist);
      vec2 rim=blockSize.xy-abs(blockAt.xy);
      float wander=planeMix(fragments,rockP*.9,flatN*flatN).g;
      float edge=min(rim.x,rim.y);
      float near=1.-smoothstep(30.,190.,dist);
      float ledge=1.-smoothstep(.05,.75,blockSize.y-blockAt.y);
      float low=1.-smoothstep(-.2,1.5,rockP.y-blockLook.b+.9*(wander-.3));
      stone=weathered(stone,blockLook.g,rockP,flatN,blockLook.r,blockAlong,ledge,low,season,dist);
      // Open joints are dark, with a bruised pale arris in fresh rock.
      float crack=1.-smoothstep(.0,.05+.1*wander,edge);
      stone*=1.-.66*crack*(.35+.65*near);
      stone*=1.+.3*blockLook.r*near*smoothstep(.06,.12,edge)*(1.-smoothstep(.14,.3,edge));
      // Shade below an overhanging joint and deep between the columns.
      stone*=mix(.62,1.,smoothstep(-.6,.25,blockAt.z-blockSize.z+.35));
      // Half barrels of the drill holes on a few of the quarry faces.
      float drilled=step(.74,fract(blockLook.g*7.31))*step(.5,blockLook.r)*step(.3,1.-flatN.y);
      float hole=abs(fract(blockAlong*.72)-.5)*1.39;
      stone*=1.-drilled*near*.42*(1.-smoothstep(.02,.065,hole))*smoothstep(.2,.42,wander+.2);
      diffuseColor.rgb=stone*blockLook.g;
    `
            : `
      vec3 stone=granite(rockP,normalize(rockN),browLook.x*.8,season.z,vViewPosition.z);
      float rough=texture2D(fragments,rockP.xz*.21).g;
      stone=weathered(stone,.3,rockP,normalize(rockN),browLook.x,rockP.x+rockP.z,.35+.5*browLook.y,0.,season,vViewPosition.z);
      // Needles, turf and lingonberry cover the rock away from the lip.
      float turf=(1.-browLook.x)*smoothstep(.3,.75,browLook.y+.9*(rough-.3)+.5*(texture2D(crust,rockP.xz*.07).g-.35));
      vec3 litter=mix(vec3(.13,.088,.048),vec3(.115,.128,.045),smoothstep(.22,.46,texture2D(crust,rockP.xz*.19).g))
        *(.45+1.9*rough);
      litter=mix(litter,vec3(.66,.72,.8)*(.75+.7*rough),season.z*.94);
      diffuseColor.rgb=mix(stone,litter,turf);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          faces
            ? `
      #include <normal_fragment_maps>
      ${bumped('flatN')}
    `
            : '#include <normal_fragment_maps>',
        )
    s.fragmentShader = s.fragmentShader.replace('void main() {', weathering + 'void main() {')
  }
  mat.customProgramCacheKey = () => 'crag' + faces
  return mat
}

export function cragMeshes(scene, plan, season, assets) {
  if (!plan.columns.length) return []
  const { geo, plain } = jointBlock()
  const face = rockMaterial(season, assets, true), brow = rockMaterial(season, assets, false)
  let seed = 90211
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cells = new Map(), meshes = []
  const cell = (c) => {
    const k = Math.floor(c.x / 150) * 1000 + Math.floor(c.z / 150)
    if (!cells.has(k)) cells.set(k, { blocks: [], look: [], vertices: [], shade: [], index: [] })
    return cells.get(k)
  }
  const matrix = new T.Matrix4()
  plan.columns.forEach((c, order) => {
    const group = cell(c)
    // Cut the column at the shared bedding joints, leaving some of them closed.
    const joints = [c.top - 0.34 + 0.12 * rand()]
    for (let i = c.beds.length - 1; i >= 0; i--)
      if (rand() > (c.cut ? 0.36 : 0.24)) joints.push(c.beds[i] + (rand() - 0.5) * (c.cut ? 0.7 : 0.3))
    joints.push(c.foot - 1.6)
    joints.sort((a, b) => b - a)
    let ledge = 0
    c.twist = (rand() - 0.5) * (c.cut ? 0.5 : 0.3)
    c.slant = c.slope + (rand() - 0.5) * 0.05
    for (let i = 1; i < joints.length; i++) {
      const high = joints[i - 1], low = joints[i], y = (high + low) / 2, tall = (high - low) / 2 + 0.03
      if (tall < 0.16) continue
      ledge += (rand() - 0.38) * (c.cut ? 0.62 : 0.5)
      const front = c.out + c.lean * (c.top - y) + Math.max(-0.45, Math.min(0.85, ledge)) * Math.min(1, i - 1) - 0.12
      const deep = (front + 2.4) / 2, d = front - deep
      const yaw = c.twist + (rand() - 0.5) * (c.cut ? 0.36 : 0.2), tilt = (rand() - 0.5) * 0.12
      const roll = c.slant + (rand() - 0.5) * (c.cut ? 0.2 : 0.09)
      const nx = c.nx * Math.cos(yaw) - c.tx * Math.sin(yaw), nz = c.nz * Math.cos(yaw) - c.tz * Math.sin(yaw)
      const tx = nz, tz = -nx
      const wide = c.half + 0.06 + 0.12 * rand()
      group.blocks.push(
        matrix.clone().set(
          tx * wide, -nx * c.lean * tall, nx * deep, c.x + c.nx * d,
          roll * wide, tall, tilt * deep, y,
          tz * wide, -nz * c.lean * tall, nz * deep, c.z + c.nz * d,
          0, 0, 0, 1,
        ),
      )
      group.look.push(c.cut, 0.8 + 0.42 * rand(), c.foot)
    }
    // The brow is a strip between this column and the previous one.
    const prior = c.before && Math.hypot(c.before.x - c.x, c.before.z - c.z) < 9 ? c.before : null
    const base = group.vertices.length / 3
    const rows = (p) => [p.out - 0.22, p.out - 0.62, p.out - 1.5, -3.4, -5.8, -capDepth]
    const ring = (p, u) => rows(p).forEach((d, j) => {
      const x = p.x + p.tx * u + p.nx * d, z = p.z + p.tz * u + p.nz * d
      group.vertices.push(x, plan.brow(p, d) - (j === 5 ? 0.16 : 0), z)
      group.shade.push(p.cut, Math.min(1, Math.max(0, -d - 0.6) / 4.2))
    })
    ring(prior ?? c, prior ? 0 : -c.half)
    ring(c, 0)
    if (!prior || plan.columns[order + 1]?.before !== c) ring(c, c.half)
    const strips = (group.vertices.length / 3 - base) / 6 - 1
    for (let i = 0; i < strips; i++)
      for (let j = 0; j < 5; j++) {
        const a = base + i * 6 + j, b = a + 6
        group.index.push(a, b, a + 1, a + 1, b, b + 1)
      }
  })
  for (const { blocks, look, vertices, shade, index } of cells.values()) {
    const mesh = new T.InstancedMesh(geo, face, blocks.length)
    blocks.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(look), 3)
    mesh.computeBoundingSphere()
    mesh.boundingSphere.radius += 0.6
    edgeDetail(mesh, plain, 210)
    const cap = new T.BufferGeometry()
    cap.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    cap.setAttribute('look', new T.Float32BufferAttribute(shade, 2))
    cap.setIndex(index)
    cap.computeVertexNormals()
    const top = new T.Mesh(cap, brow)
    for (const m of [mesh, top]) {
      m.matrixAutoUpdate = false
      m.castShadow = m.receiveShadow = true
      scene.add(m)
      meshes.push(m)
    }
  }
  return meshes
}
