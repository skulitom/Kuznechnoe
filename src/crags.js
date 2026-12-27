import * as T from 'three'
import { minerals, weathering, bumped, rockOrder } from './granite.js'
import { cellKey, cullByBox } from './spatialBatches.js'
import { chipShader, cragBlocks, flanks, frontIndex, frontLines, frontRim, lipDrop } from './cragBlocks.js'
import { indexedNormals } from './meshNormals.js'

// One block between joints, open at the back. The outer ring of the front is the
// chipped arris. The shader sets its width in metres and pushes the face out, so the
// plain block used for shadows and distant views always lies inside the full one.
function jointBlock() {
  const lines = frontLines, n = lines.length, vertices = [], index = [...frontIndex]
  for (const y of lines) for (const x of lines) vertices.push(x, y, 1)
  const rim = frontRim, back = n * n
  for (const i of rim) vertices.push(vertices[i * 3], vertices[i * 3 + 1], -1)
  index.push(...flanks(rim, back))
  // The plain block for shadows and distant views. Its front lies a little further in.
  const plain = [0, 1, 2, 3].map((i) => back + 4 + i)
  for (const i of rim) vertices.push(vertices[i * 3] * 0.97, vertices[i * 3 + 1] * 0.98, 0.93)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  // Lambert needs the attribute. Flat shading takes the normal from the triangle.
  geo.setAttribute('normal', new T.Float32BufferAttribute(vertices.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3))
  geo.setIndex(index)
  const [p, q, r, t] = plain, far = geo.clone()
  far.setIndex([p, q, r, p, r, t, ...flanks(plain, back, 1)])
  return { near: geo, far }
}

// Blocks around the walker use the full shape. They are picked in whole squares, so the
// shader can fold away the plain copies of exactly the same ones.
const square = 24, detail = 132

function rockMaterial(season, assets, faces, zone) {
  const mat = new T.MeshLambertMaterial({ flatShading: faces })
  mat.userData.rock = true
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
      (faces ? chipShader : '') +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        faces
          ? `
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 transformed=position*size;
      vec3 place=instanceMatrix[3].xyz;
      if(position.z>.96){
        vec4 h=chips(place,position.xy);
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

const copy = ({ matrix, look }, list, toMatrix, toLook) => list.forEach((block, i) => {
  toMatrix.set(matrix.subarray(16 * block, 16 * block + 16), 16 * i)
  toLook.set(look.subarray(3 * block, 3 * block + 3), 3 * i)
})
// What a block fills before its matrix gives it size and place.
const cube = new T.Box3(new T.Vector3(-1, -1, -1), new T.Vector3(1, 1, 1))

// The numbers of all cliffs: the blocks, the batches in which they are drawn with the brow on top, and
// which of them lie in which square. They follow from the plan alone, so the worker for the ground can
// have them ready.
export function cragShapes(plan) {
  const blocks = cragBlocks(plan), batches = [], one = new T.Box3(), place = new T.Matrix4()
  const cells = new Map(), squares = new Map()
  const cell = (c) => {
    // Keep blocks and brows together, but let the ridge hide distant cliffs
    // even when a neighbouring outcrop is in view.
    const k = cellKey(c.x, c.z, 360)
    if (!cells.has(k)) cells.set(k, { blocks: [], vertices: [], shade: [], index: [], sparse: [] })
    return cells.get(k)
  }
  plan.columns.forEach((c, order) => {
    const group = cell(c)
    for (let i = blocks.first[order]; i < blocks.first[order + 1]; i++) group.blocks.push(i)
    // The brow is a strip between this column and the previous one.
    const base = group.vertices.length / 3, { rings, of } = plan.strip(c)
    rings.forEach((ring, i) => {
      for (const [x, y, z, d] of ring) {
        group.vertices.push(x, y, z)
        group.shade.push(of[i].cut, (Math.max(0, -d - 0.6) / 4.2) * (of[i].bald ? 0.2 : 1))
      }
    })
    for (let i = 0; i < rings.length - 1; i++) {
      const quad = (list, j, k) => {
        const a = base + i * 6, b = a + 6
        list.push(a + j, b + j, a + k, a + k, b + j, b + k)
      }
      for (let j = 0; j < 5; j++) quad(group.index, j, j + 1)
      for (const [j, k] of [[0, 2], [2, 4], [4, 5]]) quad(group.sparse, j, k)
    }
    // Close the lip where the block under it does not come up as far.
    const drop = lipDrop(plan, blocks, c)
    if (drop) for (let i = 0; i < rings.length - 1; i++) {
      const first = group.vertices.length / 3
      for (const v of [base + i * 6, base + i * 6 + 6]) for (const down of [0, drop]) {
        group.vertices.push(group.vertices[v * 3], group.vertices[v * 3 + 1] - down, group.vertices[v * 3 + 2])
        group.shade.push(c.cut, 0)
      }
      group.index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3)
    }
  })
  for (const { blocks: own, vertices, shade, index, sparse } of cells.values()) {
    const matrix = new Float32Array(16 * own.length), look = new Float32Array(3 * own.length), box = new T.Box3()
    copy(blocks, own, matrix, look)
    // The plain joint blocks only use the inset front and the back
    // corners. The chipped faces below still keep their wider bound.
    for (let i = 0; i < matrix.length; i += 16) box.union(one.copy(cube).applyMatrix4(place.fromArray(matrix, i)))
    const cap = new T.BufferGeometry()
    cap.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    cap.setIndex(index)
    indexedNormals(cap)
    cap.computeBoundingSphere()
    cap.computeBoundingBox()
    const { attributes: { position, normal }, index: { array: full }, boundingBox, boundingSphere } = cap
    batches.push({
      matrix, look, box,
      cap: { position: position.array, look: new Float32Array(shade), normal: normal.array, index: full, sparse: new full.constructor(sparse), box: boundingBox, sphere: boundingSphere },
    })
    for (const block of own) {
      const u = Math.floor(blocks.matrix[16 * block + 12] / square), v = Math.floor(blocks.matrix[16 * block + 14] / square), k = u * 1000 + v
      if (!squares.has(k)) squares.set(k, { x: (u + 0.5) * square, z: (v + 0.5) * square, blocks: [] })
      squares.get(k).blocks.push(block)
    }
  }
  return { blocks, batches, squares: [...squares.values()] }
}

export function cragMeshes(scene, plan, season, assets, { blocks, batches, squares } = cragShapes(plan)) {
  const focus = () => {}
  if (!batches.length) return { focus, blocks }
  const zone = { value: new T.Vector3() }
  const shape = jointBlock()
  const face = rockMaterial(season, assets, true), plain = rockMaterial(season, assets, true, zone)
  const brow = rockMaterial(season, assets, false)
  for (const { matrix, look, box, cap: { position, look: shade, normal, index, sparse, box: around, sphere } } of batches) {
    const mesh = new T.InstancedMesh(shape.far, plain, 0)
    mesh.count = matrix.length / 16
    mesh.instanceMatrix = new T.InstancedBufferAttribute(matrix, 16)
    mesh.instanceColor = new T.InstancedBufferAttribute(look, 3)
    mesh.boundingBox = new T.Box3().copy(box)
    mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(new T.Sphere())
    cullByBox(mesh, mesh.boundingBox)
    const cap = new T.BufferGeometry(), full = new T.BufferAttribute(index, 1), light = new T.BufferAttribute(sparse, 1)
    cap.setAttribute('position', new T.BufferAttribute(position, 3))
    cap.setAttribute('look', new T.BufferAttribute(shade, 2))
    cap.setAttribute('normal', new T.BufferAttribute(normal, 3))
    cap.setIndex(full)
    cap.boundingBox = new T.Box3().copy(around)
    cap.boundingSphere = new T.Sphere().copy(sphere)
    const top = new T.Mesh(cap, brow)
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
  }
  // The plain copies cast the shadows, so these can change without a new shadow map.
  const close = new T.InstancedMesh(shape.near, face, 1024)
  close.instanceColor = new T.InstancedBufferAttribute(new Float32Array(1024 * 3), 3)
  close.count = 0
  close.matrixAutoUpdate = false
  close.receiveShadow = true
  close.renderOrder = rockOrder
  close.visible = false
  // These are all around the eye. The scene remembers where a thing lies for a few frames, so
  // after a jump across the map the cliffs would have been missing at first.
  close.frustumCulled = false
  close.boundingSphere = new T.Sphere()
  scene.add(close)
  return {
    close, blocks,
    focus({ x, y, z }) {
      if (zone.value.z && Math.hypot(x - zone.value.x, z - zone.value.y) < 14) return
      // Nudged past the shader's own rounding. An extra copy hides inside the full block.
      zone.value.set(x, z, detail)
      const found = squares.filter((s) => Math.hypot(s.x - x, s.z - z) < detail + 0.05).flatMap((s) => s.blocks)
      const count = found.length
      if (count > close.instanceMatrix.count) {
        const room = Math.ceil(count * 1.4)
        // Replacing the attributes leaves the old buffers to the renderer until dispose.
        close.dispose()
        close.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(room * 16), 16)
        close.instanceColor = new T.InstancedBufferAttribute(new Float32Array(room * 3), 3)
      }
      copy(blocks, found, close.instanceMatrix.array, close.instanceColor.array)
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
