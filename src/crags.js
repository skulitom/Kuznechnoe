import * as T from 'three'
import { minerals, weathering, bumped, rockOrder } from './granite.js'
import { cellKey, cullByBox } from './spatialBatches.js'
import { capDepth } from './cragPlan.js'
import { indexedNormals } from './meshNormals.js'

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
  const sides = (rim, back, first = 0) => rim.slice(first).flatMap((a, n) => {
    const i = n + first, j = (i + 1) % 4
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
  const [p, q, r, t] = plain, far = geo.clone()
  far.setIndex([p, q, r, p, r, t, ...sides(plain, back, 1)])
  return { near: geo, far }
}

// Blocks around the walker use the full shape. They are picked in whole squares, so the
// shader can fold away the plain copies of exactly the same ones.
const square = 24, detail = 132

function rockMaterial(season, assets, faces, zone) {
  const mat = new T.MeshLambertMaterial({ flatShading: faces })
  mat.onBeforeCompile = (s) => {
    minerals(s, assets)
    s.uniforms.season = season
    if (zone) s.uniforms.zone = zone
    const common = faces
      ? 'varying vec3 blockAt,blockSize,blockLook; varying float blockAlong;\n'
      : 'attribute vec2 look; varying vec2 browLook;\n'
    s.vertexShader =
      common +
      (zone ? 'uniform vec3 zone;\n' : '') +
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
      ${zone ? `if(distance((floor(place.xz/${square}.)+.5)*${square}.,zone.xy)<zone.z)transformed=vec3(0.);` : ''}
    `
          : `
      #include <begin_vertex>
      rockP=position; rockN=normal; browLook=look;
    `,
      )
    s.fragmentShader =
      (zone ? '#define FAR\n' : '') +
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
      stone=weathered(stone,.3,rockP,normalize(rockN),browLook.x,rockP.x+rockP.z,.35+.5*min(1.,browLook.y),0.,season,vViewPosition.z);
      // Needles, turf and lingonberry cover the rock away from the lip.
      float turf=(1.-browLook.x)*smoothstep(.3,.75,browLook.y+.9*(rough-.3)+.5*(texture2D(crust,rockP.xz*.07).g-.35));
      vec3 litter=mix(vec3(.13,.088,.048),vec3(.115,.128,.045),smoothstep(.22,.46,texture2D(crust,rockP.xz*.19).g))
        *(.45+1.9*rough);
      litter=mix(litter,vec3(.66,.72,.8)*(.75+.7*rough),season.z*.94);
      // Crushed stone and fines lap over the quarry benches in an uneven line, in the
      // colours of the ground behind them.
      float grit=texture2D(fragments,rockP.xz*1.74).g, drift=texture2D(crust,rockP.xz*.052).g;
      vec3 spoil=mix(vec3(.3,.27,.25),vec3(.231,.226,.232),smoothstep(.2,.4,drift))
        *clamp(.6+1.48*grit,.29,1.6)*clamp(.79+2.2*(rough-.27),.3,1.6);
      spoil=mix(spoil,vec3(.73,.79,.84)*(.73+.87*grit),season.z*.9);
      float lap=browLook.x*smoothstep(.12,.3,browLook.y*.62+1.5*(drift-.36)+.7*(rough-.27));
      diffuseColor.rgb=mix(mix(stone,litter,turf),spoil,lap);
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
  mat.customProgramCacheKey = () => 'crag' + faces + !!zone
  return mat
}

export function cragMeshes(scene, plan, season, assets) {
  const focus = () => {}
  if (!plan.columns.length) return { focus }
  const zone = { value: new T.Vector3() }
  const shape = jointBlock()
  const face = rockMaterial(season, assets, true), plain = rockMaterial(season, assets, true, zone)
  const brow = rockMaterial(season, assets, false)
  let seed = 90211
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cells = new Map(), squares = new Map()
  const cell = (c) => {
    // A few large batches. These are on show from most of the map, so every one costs a draw call.
    const k = cellKey(c.x, c.z, 1200)
    if (!cells.has(k)) cells.set(k, { blocks: [], look: [], vertices: [], shade: [], index: [], sparse: [] })
    return cells.get(k)
  }
  const matrix = new T.Matrix4()
  plan.columns.forEach((c, order) => {
    const group = cell(c), prior = c.before && Math.hypot(c.before.x - c.x, c.before.z - c.z) < 9 ? c.before : null
    // Cut the column at the shared bedding joints, leaving some of them closed.
    const joints = [c.top - 0.34 + 0.12 * rand()]
    for (let i = c.beds.length - 1; i >= 0; i--)
      if (rand() > (c.cut ? 0.36 : 0.24)) joints.push(c.beds[i] + (rand() - 0.5) * (c.cut ? 0.7 : 0.3))
    joints.push(c.foot - 1.6)
    joints.sort((a, b) => b - a)
    let ledge = 0
    const after = plan.columns[order + 1]?.before === c ? plan.columns[order + 1] : null
    // Height of the lip to either side, so that no corner of the top block breaks through it.
    const lip = (u) => {
      const p = u < 0 ? prior : after
      const t = p ? Math.min(1, Math.abs(u) / Math.max(0.5, Math.hypot(p.x - c.x, p.z - c.z))) : 0
      return Math.min(plan.brow(c, c.out - 0.3), plan.brow(c, -2.2)) * (1 - t) +
        (p ? Math.min(plan.brow(p, p.out - 0.3), plan.brow(p, -2.2)) : 0) * t
    }
    const left = lip(-c.half), right = lip(c.half), rake = (right - left) / (2 * c.half)
    joints[0] = (left + right) / 2 - 0.1 - Math.max(0, lip(0) < (left + right) / 2 ? (left + right) / 2 - lip(0) : 0)
    c.twist = (rand() - 0.5) * (c.cut ? 0.5 : 0.3)
    c.slant = c.slope + (rand() - 0.5) * 0.05
    for (let i = 1; i < joints.length; i++) {
      const high = joints[i - 1], low = joints[i], y = (high + low) / 2, tall = (high - low) / 2 + 0.03
      if (tall < 0.16) continue
      ledge += (rand() - 0.38) * (c.cut ? 0.62 : 0.5)
      const front = c.out + c.lean * (c.top - y) + Math.max(-0.45, Math.min(0.85, ledge)) * Math.min(1, i - 1) - 0.12
      const deep = (front + 2.4) / 2, d = front - deep
      const first = i === 1 ? 0.25 : 1
      const yaw = (c.twist + (rand() - 0.5) * (c.cut ? 0.3 : 0.2)) * first, tilt = (rand() - 0.5) * 0.12 * first
      const roll = i === 1 ? rake : c.slant + (rand() - 0.5) * (c.cut ? 0.11 : 0.09)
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
    const base = group.vertices.length / 3
    const rows = (p) => [p.out - 0.22, p.out - 0.62, p.out - 1.5, -3.4, -5.8, -capDepth]
    const ring = (p, u) => rows(p).forEach((d, j) => {
      const x = p.x + p.tx * u + p.nx * d, z = p.z + p.tz * u + p.nz * d
      group.vertices.push(x, plan.brow(p, d) - (j === 5 ? 0.16 : 0), z)
      group.shade.push(p.cut, (Math.max(0, -d - 0.6) / 4.2) * (p.bald ? 0.2 : 1))
    })
    ring(prior ?? c, prior ? 0 : -c.half)
    ring(c, 0)
    if (!prior || plan.columns[order + 1]?.before !== c) ring(c, c.half)
    const strips = (group.vertices.length / 3 - base) / 6 - 1
    for (let i = 0; i < strips; i++) {
      const quad = (list, j, k) => {
        const a = base + i * 6, b = a + 6
        list.push(a + j, b + j, a + k, a + k, b + j, b + k)
      }
      for (let j = 0; j < 5; j++) quad(group.index, j, j + 1)
      for (const [j, k] of [[0, 2], [2, 4], [4, 5]]) quad(group.sparse, j, k)
    }
  })
  for (const { blocks, look, vertices, shade, index, sparse } of cells.values()) {
    const mesh = new T.InstancedMesh(shape.far, plain, blocks.length)
    blocks.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(look), 3)
    // The plain joint blocks only use the inset front and the back
    // corners. The chipped faces below still keep their wider bound.
    mesh.computeBoundingBox()
    mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(new T.Sphere())
    cullByBox(mesh, mesh.boundingBox)
    const cap = new T.BufferGeometry()
    cap.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    cap.setAttribute('look', new T.Float32BufferAttribute(shade, 2))
    cap.setIndex(index)
    indexedNormals(cap)
    const top = new T.Mesh(cap, brow), full = cap.index
    const light = new T.BufferAttribute(new full.array.constructor(sparse), 1)
    cap.computeBoundingSphere()
    cap.computeBoundingBox()
    cullByBox(top, cap.boundingBox)
    top.onBeforeRender = (_, __, camera) =>
      cap.setIndex(cap.boundingSphere.distanceToPoint(camera.position) > 260 && camera.fov > 45 ? light : full)
    top.onBeforeShadow = () => cap.setIndex(full)
    for (const m of [mesh, top]) {
      m.matrixAutoUpdate = false
      m.castShadow = m.receiveShadow = true
      m.renderOrder = rockOrder
      scene.add(m)
    }
    const at = mesh.instanceMatrix.array
    for (let i = 0; i < blocks.length; i++) {
      const u = Math.floor(at[i * 16 + 12] / square), v = Math.floor(at[i * 16 + 14] / square), k = u * 1000 + v
      if (!squares.has(k)) squares.set(k, { x: (u + 0.5) * square, z: (v + 0.5) * square, matrix: [], look: [] })
      const here = squares.get(k)
      for (let j = 0; j < 16; j++) here.matrix.push(at[i * 16 + j])
      for (let j = 0; j < 3; j++) here.look.push(look[i * 3 + j])
    }
  }
  const all = [...squares.values()].map(({ x, z, matrix, look }) =>
    ({ x, z, matrix: new Float32Array(matrix), look: new Float32Array(look) }))
  // The plain copies cast the shadows, so these can change without a new shadow map.
  const close = new T.InstancedMesh(shape.near, face, 1024)
  close.instanceColor = new T.InstancedBufferAttribute(new Float32Array(1024 * 3), 3)
  close.count = 0
  close.matrixAutoUpdate = false
  close.receiveShadow = true
  close.renderOrder = rockOrder
  close.visible = false
  close.boundingSphere = new T.Sphere()
  scene.add(close)
  return {
    close,
    focus({ x, y, z }) {
      if (zone.value.z && Math.hypot(x - zone.value.x, z - zone.value.y) < 14) return
      // Nudged past the shader's own rounding. An extra copy hides inside the full block.
      zone.value.set(x, z, detail)
      const found = all.filter((s) => Math.hypot(s.x - x, s.z - z) < detail + 0.05)
      const count = found.reduce((sum, s) => sum + s.look.length / 3, 0)
      if (count > close.instanceMatrix.count) {
        const room = Math.ceil(count * 1.4)
        // Replacing the attributes leaves the old buffers to the renderer until dispose.
        close.dispose()
        close.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(room * 16), 16)
        close.instanceColor = new T.InstancedBufferAttribute(new Float32Array(room * 3), 3)
      }
      let i = 0
      for (const s of found) {
        close.instanceMatrix.array.set(s.matrix, i * 16)
        close.instanceColor.array.set(s.look, i * 3)
        i += s.look.length / 3
      }
      close.count = count
      close.visible = count > 0
      for (const a of [close.instanceMatrix, close.instanceColor]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * a.itemSize)
        a.needsUpdate = true
      }
      close.boundingSphere.center.set(x, y, z)
      close.boundingSphere.radius = detail + 90
    },
  }
}
