import * as T from 'three'
import { grassTrail, partGLSL } from './grassTrail.js'
import { breezeGLSL } from './treeDetail.js'
import { woodland, ferns } from './undergrowth.js'

import { bogTrunks, southShelf, westShelf } from './volkovskoye.js'

// The open bog, rock pavement and regrowth have very different densities.
// Seed independently so changes here don't move trees elsewhere in town.
export function bogForest(scene, H, bog, assets, season, overcast, plants, roads, small, breeze) {
  let seed = 52254038
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const { tree, wood, finish } = woodland(scene, H, assets, plants, rand)
  const { sin, cos, hypot } = Math
  const sedge = [],
    sprouts = [],
    sprays = []
  const crown = (x, y, z, h) => sprays.push([x, y, z, h])
  function sapling(x, z, h, birch = false) {
    const kind = Math.floor(rand() * 4)
    plants.trees.push([x, z, h, birch ? kind : -kind - 1])
  }
  function bush(x, z, h, evergreen = false) {
    const kind = (evergreen ? 8 : 4) + Math.floor(4 * rand())
    plants.shrubs.push(x, H(x, z) - 0.076, z, h, kind, 0.06 + 0.42 * rand(), rand() * 0.56, rand())
  }
  function clump(x, z, h, dry = false) {
    if (dry || bog.peat(x, z)) sedge.push(x, H(x, z), z, dry && !bog.peat(x, z) ? -h : h)
    else plants.meadow.push(x, H(x, z) + 0.021, z, h)
  }

  // Low open mat, small hummocks and scattered young trees. Leave the
  // water free of vegetation, including the thin cuts on the west side.
  for (let i = 0; i < 11300; i++) {
    const x = 1399 + 249 * rand(),
      z = -778 + 295 * rand()
    const d = bog.shore(x, z)
    if (!bog.peat(x, z) || d < 0.3) continue
    const patch = sin(0.12 * x + 0.071 * z) + cos(0.18 * z) + 0.49 * sin(0.92 * x - 0.227 * z)
    if (i % 2 === 0 || d < 3.4 || patch > 0.54) {
      clump(x, z, 0.18 + 0.32 * rand(), rand() < 0.48)
      if (patch > 0.53) plants.grass.push(x, H(x, z) - 0.045, z, 0.22 + rand() * 0.39)
    }
    if (d > 3 && patch > 1.57 && rand() < 0.128) {
      if (rand() < 0.47) sapling(x, z, 1.4 + rand() * 3.1, rand() < 0.32)
      else bush(x, z, 0.57 + 1.37 * rand())
    }
  }
  // Break the waterline with a continuous, varying fringe of rushes.
  for (const [, ring] of bog.water) {
    for (const [i, [a, b]] of ring.entries()) {
      const [u, v] = ring[(i + 1) % ring.length],
        length = hypot(u - a, v - b)
      for (let j = 0; j < length; j += 0.29) {
        const x = a + ((u - a) * j) / length + rand() * 2.4 - 1.2,
          z = b + ((v - b) * j) / length + rand() * 2.4 - 1.2
        if (bog.shore(x, z) > 0) clump(x, z, 0.22 + rand() * 0.48, true)
      }
    }
  }
  // The ring of spruce is thickest beyond the backwater. The former
  // clearing to the west has young pine and birch on pink granite grit.
  for (let i = 0; i < 6300; i++) {
    const x = 1386 + 326 * rand(),
      z = -796 + 336 * rand()
    if (bog.peat(x, z) || bog.shore(x, z) < 2 || bog.rock(x, z)) continue
    const south = hypot(x - southShelf[0], z - southShelf[1])
    const west = hypot(x - westShelf[0], z - westShelf[1])
    if (south < 18 || west < 18 || hypot(x - 1485, z + 520) < 10) continue
    const opening = hypot(x - 1434, (z + 544) * 0.69) < 21
    if (!opening && !bog.scrub(x, z) && x < 1610 && z > -700) continue
    const young = opening || bog.scrub(x, z)
    const h = opening ? 1.15 + rand() * 2.3 : young ? 1.2 + rand() ** 2 * 11 : 5 + rand() * 14
    if (roads.blocked(x, z, null, Math.max(0.7, h * 0.23))) continue
    if (i % 4 === 0) bush(x, z, 0.95 + rand() * 1.64)
    else sapling(x, z, h, rand() < (young ? 0.51 : 0.24))
  }
  for (let i = 0; i < 2800; i++) {
    const x = 1392 + 299 * rand(),
      z = -766 + 261 * rand()
    if (bog.shore(x, z) < 0.91 || bog.peat(x, z) || bog.rock(x, z)) continue
    if (
      x < 1432 ||
      hypot(x - 1587, z + 531) < 21 ||
      hypot(x - 1488, z + 608) < 16 ||
      hypot(x - 1485, z + 520) < 21
    )
      continue
    if (z > -598 && x < 1498) continue
    if (i % 3 === 0) bush(x, z, 1.4 + rand() * 2.6)
    else sapling(x, z, 2 + rand() ** 1.25 * 9.6, i % 4 === 0)
  }
  // Low thickets beneath the taller trees along the forest margin.
  for (let i = 0; i < 3400; i++) {
    const x = 1410 + 260 * rand(),
      z = -768 + 253 * rand()
    if (bog.peat(x, z) || bog.rock(x, z) || bog.shore(x, z) < 0.75 || bog.shore(x, z) > 15) continue
    if ((x < 1498 && z > -614) || hypot(x - 1587, z + 531) < 21) continue
    if (i % 3 === 0) bush(x, z, 1.81 + rand() * 3.2)
    else sapling(x, z, 3.5 + rand() * 7, i % 4 === 0)
  }
  // Isolated pine crowns and willow at the bottom of the slopes frame
  // the two views of the pool without filling the channel with trees.
  for (const t of [
    [1575, -537, 5.2],
    [1577, -539, 3.3, true],
    [1580, -540, 2.3],
    [1583, -542, 4.2, true],
    [1590, -542, 4.7],
    [1595, -541, 3.5, true],
    [1599, -539, 7.5],
    [1597, -534, 4.3, true],
    [1573, -534, 5.5, true],
    [1573, -542, 2.9],
    [1594, -537, 3.2],
    [1571, -548, 2.5],
    [1478, -618, 9.2],
    [1482, -620, 4.8, true],
    [1485, -623, 4.6],
    [1492, -622, 5.4, true],
    [1499, -619, 7.2],
    [1502, -611, 6],
    [1502, -606, 4.5, true],
    [1501, -602, 8.7],
    [1479, -510, 7.3],
    [1485, -505, 7.6, true],
    [1486, -507, 4],
    [1494, -504, 9.1],
    [1480, -511, 3.1, true],
    [1473, -508, 9.3],
    [1488, -531, 5.3],
    [1492, -530, 7.4, true],
  ])
    sapling(...t)
  for (const [x, z, h, r, pine = true] of bogTrunks) tree(x, z, h, r, pine, crown)

  // Live lower branches on the pine just below the south lip.
  const origin = new T.Vector3(1585.88, H(1585.88, -536.8), -536.8)
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.411
    const length = 0.78 + rand() * 0.76
    const base = origin.clone().add(new T.Vector3(0, 2.85 + i * 0.218, 0))
    const end = base.clone().add(new T.Vector3(length * cos(angle), rand() * 0.45 - 0.4, length * sin(angle)))
    wood(base, end, 0.036, 0.011, 0x684535)
    for (let j = 0; j < 6; j++) {
      const mid = base.clone().lerp(end, 0.29 + j * 0.14)
      const a = angle + (j % 2 ? 1 : -1) * (0.74 + rand() * 0.66)
      const tip = mid.clone().add(new T.Vector3(0.37 * cos(a), rand() * 0.36, 0.37 * sin(a)))
      wood(mid, tip, 0.014, 0.004, 0x694731)
      crown(tip.x, tip.y, tip.z, 0.46 + rand() * 0.56)
    }
  }
  // Rooted in seams, not an even lawn. Small clumps of dry blades at the
  // higher lip give way to a wetter, brushy band below.
  for (const [a, b] of [southShelf, westShelf, [1485, -520], [1495, -507], [1434, -544]]) {
    for (let i = 0; i < 790; i++) {
      const x = a + rand() * 29 - 14.5,
        z = b + rand() * 27 - 13.5
      const d = hypot(x - a, z - b)
      if (bog.shore(x, z) < 0.8 || d < 1.3) continue
      const seam = Math.abs(sin(0.16 * x + 0.44 * z + 0.33 * sin(0.89 * x) + 0.21 * rand()))
      const bare = bog.rock(x, z)
      if (bare && (seam > 0.158 || sin(x * 1.33 + z * 0.48) > 0.69)) continue
      if (!bare && i % 6 === 0 && d > 5.4) bush(x, z, 0.42 + rand() * 1.74, i % 4 === 0)
      if (bare && d > 7.4 && seam < 0.18 && i % 4 === 0) bush(x, z, 0.32 + rand() * 0.77, true)
      clump(x, z, 0.13 + rand() * (bare ? 0.25 : 0.49), bare || rand() < 0.32)
    }
  }
  for (const [a, b] of [southShelf, westShelf]) {
    for (let i = 0; i < 185; i++) {
      const x = a + rand() * 16 - 8,
        z = b - 7 + 0.72 * sin(x * 0.54) + rand() * 1.58
      clump(x, z, 0.11 + rand() * 0.37, true)
      if (i % 5 === 0) bush(x, z, 0.39 + rand() * 0.91, i % 3 === 0)
      if (i % 7 === 0) plants.flowers.push(x, H(x, z), z, 0.48 + rand() * 0.22)
    }
  }
  for (let i = 0; i < 600; i++) {
    const x = 1449 + 67 * rand(),
      z = -668 + 98 * rand()
    if (bog.peat(x, z) || bog.shore(x, z) < 0.37 || bog.rock(x, z) || hypot(x - 1488, z + 608) < 17) continue
    sapling(x, z, 3 + rand() * 8, i % 3 === 0)
  }
  for (let i = 0; i < 168; i++) {
    const x = 1574 + 24 * rand(),
      z = -539 - 1.48 * sin(x * 1.37) - rand() * 3.4
    if (x > 1592 && z < -539) continue
    const height = x > 1580 && x < 1589 ? 0.48 : 0.83
    if (i % 5 === 0) sapling(x, z, (1.73 + rand() * 3.22) * height, i % 2 === 0)
    else bush(x, z, (1.38 + rand() * 2.36) * height, i % 4 === 0)
  }
  for (const [a, b] of [southShelf, westShelf, [1495, -507], [1485, -520]]) {
    for (let i = 0; i < 150; i++) {
      const x = a + rand() * 18 - 9,
        z = b + rand() * 20 - 10
      if (!bog.rock(x, z) || hypot(x - a, z - b) < 2.35) continue
      const crack = sin(0.41 * x + 0.82 * z + sin(0.58 * x))
      if (Math.abs(crack) < 0.23) {
        for (let j = 0; j < 5; j++) clump(x + rand() * 0.9, z + rand() * 0.6, 0.17 + 0.24 * rand(), true)
      }
    }
  }
  // A pocket of mature woods on the Ladozhskaya side. Windfall with
  // snapped branches above a carpet of bracken and grasses.
  const point = (x, z, h) => new T.Vector3(x, H(x, z) + h, z)
  for (const [a, b] of [
    [point(1368.6, -562.4, 3.68), point(1364.2, -565.5, 0.12)],
    [point(1370.4, -562, 0.11), point(1376.3, -564, 0.16)],
    [point(1372.5, -575.8, 0.14), point(1366, -576.6, 0.13)],
  ]) {
    wood(a, b, 0.11, 0.176, 0x77604e)
    for (let j = 0; j < 14; j++) {
      const p = a.clone().lerp(b, rand()),
        t = rand() * 6.28
      wood(
        p,
        p.clone().add(new T.Vector3(0.46 * sin(t), 0.12 + 0.59 * rand(), 0.57 * cos(t))),
        0.037,
        0.007,
        0x806453,
      )
    }
  }
  finish()
  pineSprays(scene, sprays, season, overcast, rand)
  for (let i = 0; i < 1510; i++) {
    const x = 1371 + rand() * 25 - 12.5,
      z = -568 + rand() * 25 - 12.5
    clump(x, z, 0.16 + 0.41 * rand())
    if (i % 4 === 0) sprouts.push([x, z])
    if (hypot(x - 1371, z + 572) < 3) continue
    if (i % 11 === 0) bush(x, z, 0.48 + rand() * 1.14)
    if (i % 55 === 0) sapling(x, z, 1.42 + rand() * 2.73, rand() < 0.46)
  }
  // A dense strip of alder and young spruce on the steep western bank.
  for (let i = 0; i < 450; i++) {
    const x = 1494 + 40 * rand(),
      z = -597 + 62 * rand()
    if (bog.shore(x, z) < 0.35 || bog.peat(x, z) || H(x, z) > 30.75) continue
    if (i % 3 === 0) sapling(x, z, 3.72 + rand() * 5.63, i % 2 === 0)
    else bush(x, z, 1.57 + rand() * 3.47)
  }
  ferns(scene, sprouts, season, rand, H)
  return tussocks(scene, sedge, season, overcast, rand, small, breeze)
}

// Each clump has bent leaves and a few stalks carrying seed. Two crossed
// fans hold their volume when viewed obliquely from the rocks.
export function tussocks(scene, roots, season, overcast, rand, small, breeze, winterStems = false, pale = 1) { // paler rows are last year's straw, not seen in spring and summer
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext('2d')
  // Leave air between the blades, even around the base. The red channel
  // distinguishes the warm oat-like sprays from the surrounding greens.
  for (let i = 0; i < 103; i++) {
    const k = rand() * 2 - 1
    const seed = i % 31 === 0
    const start = 256 + k * 151
    const tip = 256 + k * 189 + rand() * 94 - 47
    const level = seed ? 36 + rand() * 55 : 69 + 131 * rand() + k * k * 37
    const bend = start + k * 22 + rand() * 63 - 32
    const shade = 122 + Math.floor(rand() * 130)
    const width = seed ? 1.18 : .89 + rand() * 2.35
    ctx.fillStyle = 'rgb(' + [shade, shade, shade].join(',') + ')'
    ctx.beginPath()
    ctx.moveTo(start - width, 320)
    ctx.quadraticCurveTo(bend - width * .65, level + 24, tip, level)
    ctx.quadraticCurveTo(bend + width * .65, level + 24, start + width, 320)
    ctx.fill()
    if (seed) {
      ctx.fillStyle = '#ffb763'
      for (let j = 0; j < 9; j++) {
        const side = j % 2 ? 1 : -1
        ctx.beginPath()
        ctx.ellipse(tip + j * k + side * 1.35, level - 3 * j, 1.1, 5, .36 * side + k * .2, 0, 6.29)
        ctx.fill()
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, 0, 0, -1, 0, 0, 1, 0, 1, 1, 0, 1, -1],
      3,
    ),
  )
  geometry.setIndex(small ? [0, 1, 2, 0, 2, 3] : [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  const data = new T.InstancedBufferAttribute(new Float32Array(roots), 4)
  geometry.setAttribute('root', data)
  geometry.boundingSphere = new T.Box3()
    .setFromBufferAttribute(data)
    .expandByScalar(1)
    .getBoundingSphere(new T.Sphere())
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { tuft: { value: map }, season, overcast, breeze, ...grassTrail(scene).uniforms, pale: { value: pale } },
    vertexShader: `
      ${breezeGLSL}
      ${partGLSL}
      attribute vec4 root;
      varying vec2 tex;
      varying float thin;
      varying vec3 colour;
      uniform vec3 season;
      uniform float pale;
      void main(){
        float d=distance(root.xyz,cameraPosition);
        if(d>155. || (season.z>.5 && root.w>=0.) || (pale>1. && season.y+season.z<.4)){gl_Position=vec4(2.,2.,2.,1.);return;}
        float k=fract(dot(root.xz,vec2(15.293,63.07)));
        float a=k*6.28;
        thin=root.w<0. && root.z>200. && root.x>1500.?1.:0.;
        float green=step(0.,root.w);
        float swath=.5+.25*sin(root.x*.54-root.z*.31)+.25*cos(root.z*.53+root.x*.18);
        float h=abs(root.w)*(1.-smoothstep(97.,155.,d))*mix(.93,1.08+.24*swath,green);
        h*=mix(1.,.72+.23*k,thin);
        float t=position.y;
        float wave=gust(root.xz);
        vec3 p=root.xyz;
        p.xz+=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xz*h*(1.02+.43*smoothstep(9.,60.,d));
        p.xz+=t*h*(vec2(k-.37,.18-k*.42)*.51+vec2(.22,.095)*wave);
        vec3 way=parted(root.xz,h,d);
        p.xz+=way.xy*t;
        p.y+=(t*way.z-.17-.11*season.z)*h;
        tex=vec2(.5+.5*(position.x+position.z),t);
        vec3 stalk=mix(vec3(.063,.164,.031),vec3(.402,.361,.086),.52*k+.48*swath);
        if(root.w<0.)stalk=mix(vec3(.092,.053,.024),vec3(.372,.236,.089),k);
        if(thin>.5)stalk=mix(vec3(.047,.093,.012),vec3(.21,.253,.025),k);
        stalk=mix(stalk,vec3(.143,.285,.047),season.x*.63);
        stalk*=mix(vec3(1.),vec3(1.38,.78,.65),season.y);
        stalk=mix(stalk,vec3(.161,.105,.069)*(.85+.68*k)*pale,season.z);
        colour=stalk*(.18+1.07*t+.17*wave*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 tex;
      varying vec3 colour;
      varying float thin;
      uniform sampler2D tuft;
      uniform vec3 season;
      uniform float overcast;
      void main(){
        vec4 t=texture2D(tuft,tex);
        // Break up the solid silhouettes that filtered alpha would leave at a distance.
        float grain=fract(52.982*fract(dot(floor(tex*vec2(239.,61.)),vec2(.06711,.00584))));
        float fringe=smoothstep(.12,.49,abs(tex.x-.5));
        float split=fract(floor(tex.x*114.)*.618034);
        float base=1.-smoothstep(.18,.49,tex.y);
        if(t.a<.17+.38*grain+.55*fringe+.72*base*split+max(thin,season.z)*.18)discard;
        vec3 grass=colour*(.42+1.02*t.g);
        grass+=vec3(.155,.102,.035)*smoothstep(.055,.23,t.r-t.g)*(1.-season.z)*(1.-season.x);
        gl_FragColor=vec4(grass*mix(vec3(1.),vec3(.65,.74,.83),overcast),1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  scene.add(mesh)
  return (camera) => {
    mesh.visible =
      (winterStems || season.value.z < 0.5) && geometry.boundingSphere.distanceToPoint(camera.position) < 155
  }
}

// Tufts of needles on forks of the branches. Draw one cutout and instance
// it at varied angles to give each bough depth when viewed from underneath.
export function pineSprays(scene, sprays, season, overcast, rand, frosty = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 384
  const c = canvas.getContext('2d')
  const stroke = (x, y, u, v, width, tone) => {
    c.strokeStyle = tone
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  const bark = '#443427',
    greens = ['#172a16', '#344924', '#2a4525', '#3c542e', '#546834', '#263827']
  const point = (x, y, a, r) => [x + Math.sin(a) * r, y - Math.cos(a) * r]
  for (let i = 0; i < 16; i++) {
    const angle = (rand() - 0.5) * 3.93
    const [x, y] = point(256, 234, angle, 65 + rand() * 73)
    stroke(256, 234, x, y, 5, bark)
    for (let j = 0; j < 7; j++) {
      const slope = angle * 0.54 + rand() * 2.1 - 1.05
      const [u, v] = point(x, y, slope, 12 + rand() * 51)
      stroke(x, y, u, v, 2.46, bark)
      for (let k = 0; k < 36; k++) {
        const t = rand()
        const p = t * x + (1 - t) * u,
          q = t * y + (1 - t) * v
        const [a, b] = point(p, q, slope + rand() * 3.68 - 1.84, 8 + rand() * 26)
        stroke(p, q, a, b, 1 + rand() * 1.76, greens[Math.floor(rand() * greens.length)])
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.33 })
  mat.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.overcast = overcast
    s.uniforms.frosty = { value: frosty }
    s.fragmentShader =
      'uniform vec3 season;uniform float overcast,frosty;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      // Snow settles on the bright needle tips even under a grey sky.
      // Sample before dimming so the frost survives overcast weather.
      float frost=frosty*smoothstep(.042,.129,diffuseColor.g);
      diffuseColor.rgb*=1.-overcast*.37;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.55,.63),season.z*frost);
    `,
      )
  }
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 0.75), mat, sprays.length * 4)
  const transform = new T.Object3D()
  let i = 0
  for (const [x, y, z, h] of sprays) {
    transform.position.set(x, y, z)
    for (let j = 0; j < 4; j++) {
      transform.scale.setScalar(h * (0.79 + rand() * 0.63))
      transform.rotation.set(-0.5 - rand() * 0.94, 1.57 * j + rand(), rand() - 0.5, 'YXZ')
      transform.updateMatrix()
      mesh.setMatrixAt(i++, transform.matrix)
    }
  }
  scene.add(mesh)
}
