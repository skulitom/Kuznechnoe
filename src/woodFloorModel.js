import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { barkTexture } from './branchAtlas.js'
import { litterMap } from './forestFloor.js'
import { noise } from './stoneSurface.js'
import { anthill, anthillTop, boulderRim, boulderShapes, boulderTop, logShapes, stumpShapes } from './woodFloorPlan.js'

// Fallen trunks, stumps, boulders and anthills, in metres. A trunk lies along X
// with its foot to the left, everything else stands on zero.
const { sin, cos, PI, max, min, abs, floor, hypot, atan2 } = Math
const dice = n => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453
  return v - floor(v)
}
// What each part is made of, for the shader below.
const skin = { bark: 0, wood: 1, stone: 2, needles: 3, earth: 4, fungus: 5 }

function build(place, uv, index, kind) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('skin', new T.Float32BufferAttribute(new Float32Array(place.length / 3).fill(kind), 1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Round wood through some points, [x, y, z, radius]. The bark runs on along it,
// and the seam where its picture meets itself is shared by the light.
function round(points, sides, { seed = 1, rough = .08, kind = skin.bark, ends = true } = {}) {
  const at = points.map(([x, y, z]) => new T.Vector3(x, y, z)), n = at.length, place = [], uv = [], index = []
  const along = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), ref = new T.Vector3()
  let far = 0
  const rims = at.map((p, i) => {
    along.subVectors(at[min(n - 1, i + 1)], at[max(0, i - 1)]).normalize()
    ref.set(0, 0, 1)
    if (abs(along.z) > .8) ref.set(0, 1, 0)
    a.crossVectors(along, ref).normalize()
    b.crossVectors(along, a)
    if (i) far += p.distanceTo(at[i - 1])
    const rim = []
    for (let k = 0; k <= sides; k++) {
      const turn = 2 * PI * k / sides, r = points[i][3] * (1 - rough + 2 * rough * dice(seed * 31 + i * 7.3 + (k % sides) * 3.1)), u = cos(turn) * r, v = sin(turn) * r
      rim.push([p.x + a.x * u + b.x * v, p.y + a.y * u + b.y * v, p.z + a.z * u + b.z * v])
      place.push(...rim[k])
      uv.push(k / sides, far * .32)
    }
    return rim
  })
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const q = i * (sides + 1) + k, r = q + sides + 1
    index.push(q, q + 1, r, q + 1, r + 1, r)
  }
  const bark = build(place, uv, index, kind), normals = bark.attributes.normal
  for (let i = 0; i < n; i++) {
    const q = i * (sides + 1), r = q + sides
    a.fromBufferAttribute(normals, q).add(b.fromBufferAttribute(normals, r)).normalize()
    normals.setXYZ(q, a.x, a.y, a.z)
    normals.setXYZ(r, a.x, a.y, a.z)
  }
  const parts = [bark]
  if (ends) for (const [i, way] of [[0, 1], [n - 1, 0]]) if (points[i][3] > .02) {
    // The rings are drawn from the distance to the middle.
    const flat = [...points[i].slice(0, 3)], rings = [0, 0], fan = []
    for (const [k, p] of rims[i].entries()) {
      const r = points[i][3], turn = 2 * PI * k / sides
      flat.push(...p)
      rings.push(r * cos(turn), r * sin(turn))
      if (k) fan.push(...(way ? [0, k + 1, k] : [0, k, k + 1]))
    }
    parts.push(build(flat, rings, fan, skin.wood))
  }
  return parts
}

// Domes and boulders: rings out from the middle, each at some share of the rim.
function heap(rings, sides, rim, top, kind) {
  const place = [0, top(0, 0), 0], uv = [0, 0], index = []
  rings.forEach((out, i) => {
    for (let k = 0; k < sides; k++) {
      const turn = 2 * PI * (k + (i % 2) / 2) / sides, r = out * rim(turn), x = cos(turn) * r, z = sin(turn) * r
      place.push(x, top(x, z, out), z)
      uv.push(x, z)
      const q = 1 + i * sides + k, next = 1 + i * sides + (k + 1) % sides
      if (!i) index.push(0, next, q)
      else {
        const p = q - sides, last = next - sides
        // Every other ring is turned by half a step.
        if (i % 2) index.push(p, last, q, last, next, q)
        else index.push(p, next, q, p, last, next)
      }
    }
  })
  return build(place, uv, index, kind)
}

function log(shape, small) {
  const { length, foot, tip, wood, plate } = logShapes[shape], parts = [], sides = small ? 8 : 12, pieces = wood === 'rotten' ? 6 : 9, seed = shape + 1
  // A little crooked, but never so much that the boots would miss it.
  const spine = t => [length * (t - .5), .12 * foot * sin(7 * t + seed), .2 * foot * sin(5 * t + 2 * seed)]
  const thick = t => (foot + (tip - foot) * t) * (wood === 'rotten' ? 1 + .06 * sin(17 * t) : 1)
  parts.push(...round(Array.from({ length: pieces + 1 }, (_, i) => [...spine(i / pieces), thick(i / pieces) * (i ? 1 : 1.12)]), sides, { seed, rough: { rotten: .14, bare: .1 }[wood] ?? .06 }))
  // What is left of the branches, mostly towards the tip and seldom below.
  const stubs = { pine: 8, spruce: small ? 12 : 22, birch: 6, rotten: 2, bare: 4 }[wood]
  for (let i = 0; i < stubs; i++) {
    const t = .24 + .74 * (i + .8 * dice(i * 3.3 + seed)) / stubs, turn = -.45 + (PI + .9) * dice(i * 7.7 + seed), r = thick(t), p = spine(t)
    const reach = (wood === 'spruce' ? .22 + .75 * dice(i + 9 * seed) : .1 + .42 * dice(i + 5 * seed) ** 2) * (1.1 - .5 * t), start = wood === 'spruce' ? .014 : .03, up = sin(turn), side = cos(turn)
    const point = (k, bow = 0) => [p[0] + k * .5 * reach, p[1] + up * (r * .7 + k * reach) + bow, p[2] + side * (r * .7 + k * reach)]
    parts.push(...round([[...point(0), start], [...point(.55, .03 * reach), start * .7], [...point(1, -.05 * reach), start * .35]], small ? 4 : 5, { seed: seed + i, ends: false }))
  }
  if (wood === 'birch') for (let i = 0; i < 5; i++) {
    // Bracket fungi, flat below and round above.
    const t = .2 + .13 * i + .05 * dice(i), side = i % 2 ? 1 : -1, size = .055 + .04 * dice(i + 3), p = spine(t), r = thick(t)
    const g = heap([.5, .85, 1, .9], 9, () => size, (x, z, out = 0) => out === .9 ? -.012 : size * .55 * max(0, 1 - (hypot(x, z) / size) ** 2) ** .5, skin.fungus)
    parts.push(g.translate(p[0], p[1] + .25 * r, p[2] + side * (r * .95)))
  }
  if (plate) {
    const x = -length / 2
    const rim = turn => plate * (.86 + .1 * sin(3 * turn + 1) + .07 * sin(7 * turn))
    for (const way of [-1, 1]) {
      const g = heap([.25, .5, .75, .93, 1], small ? 12 : 18, rim, (u, v, out = 0) => .15 * (1 - out ** 2) + .05 * sin(9 * u) * cos(8 * v) * (1 - out) + .015, skin.earth)
      parts.push(g.rotateZ(-way * PI / 2).translate(x + way * .02, 0, 0))
    }
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + .3 * dice(i), out = plate * (.95 + .42 * dice(i + 4)), back = -.12 - .3 * dice(i + 8), go = (k, lift) => [x + back * k + lift, sin(a + .3 * k) * out * k, cos(a + .3 * k) * out * k]
      parts.push(...round([[...go(.05, -.08), .085], [...go(.4, -.13), .06], [...go(.75, -.05), .034], [...go(1, 0), .012]], small ? 4 : 6, { seed: 40 + i, rough: .14, ends: false }))
    }
  }
  return parts
}

function stump(shape, small) {
  const { radius, height, wood } = stumpShapes[shape], sides = (small ? 14 : 22) / (wood ? 2 : 1), sawn = shape === 0, place = [], uv = [], index = []
  // The roots spread at the foot, five of them.
  const levels = [-.16, 0, .05, .13, .26, 1]
  levels.forEach((level, i) => {
    for (let k = 0; k <= sides; k++) {
      const turn = 2 * PI * k / sides, low = max(0, 1 - max(0, level) * 3.4) ** 2, r = radius * (1 + low * (.28 + .5 * max(0, cos(5 * turn + 1)) ** 2) + .05 * sin(3 * turn))
      const jag = sawn || i < levels.length - 1 ? 0 : -.16 * dice((k % sides) * 1.7 + (wood ? shape : 0)) * (.5 + .5 * sin(turn))
      place.push(cos(turn) * r, height * level + jag, sin(turn) * r)
      uv.push(k / sides, height * level * .32 + .4)
      if (!i || k === sides) continue
      const q = (i - 1) * (sides + 1) + k, up = q + sides + 1
      index.push(q, up, q + 1, q + 1, up, up + 1)
    }
  })
  const bark = build(place, uv, index, skin.bark), last = (levels.length - 1) * (sides + 1) * 3
  const top = [0, sawn ? height : height - .13, 0], rings = [0, 0], fan = []
  for (let k = 0; k <= sides; k++) {
    top.push(...place.slice(last + 3 * k, last + 3 * k + 3))
    rings.push(place[last + 3 * k], place[last + 3 * k + 2])
    if (k) fan.push(0, k + 1, k)
  }
  const parts = [bark, build(top, rings, fan, skin.wood)]
  // Bracket fungi crowd together under the broken top of an old one.
  if (shape === 3) for (let i = 0; i < 5; i++) {
    const turn = 1.2 + .75 * i, size = .05 + .025 * dice(i + 2)
    parts.push(heap([.5, .85, 1, .9], 7, () => size, (x, z, out = 0) => out === .9 ? -.012 : size * .5 * max(0, 1 - (hypot(x, z) / size) ** 2) ** .5, skin.fungus).translate(cos(turn) * radius * 1.05, height * (.66 + .22 * dice(i)), sin(turn) * radius * 1.05))
  }
  return parts
}

const boulder = (shape, small) => [heap(small ? [.3, .6, .85, .97, 1, 1.02] : [.16, .32, .48, .62, .75, .86, .94, .985, 1, 1.02], small ? 16 : 32, turn => boulderRim(shape, turn),
  (x, z, out = 0) => out > 1 ? -.9 : out === 1 ? -.04 : boulderTop(shape, x, z), skin.stone)]
const mound = small => [heap(small ? [.2, .45, .7, .9, 1.08] : [.1, .22, .36, .5, .64, .78, .9, 1, 1.1], small ? 14 : 26, turn => anthill.radius * (1 + .05 * sin(3 * turn) + .03 * sin(7 * turn)),
  (x, z, out = 0) => out > 1 ? -.12 : anthill.height * anthillTop(out) + .022 * sin(13 * x) * sin(11 * z + 1), skin.needles)]

const made = new Map()
export function floorGeometry(kind, shape = 0, small = false) {
  const name = kind + shape + small
  if (!made.has(name)) made.set(name, mergeGeometries(kind === 'log' ? log(shape, small) : kind === 'stump' ? stump(shape, small) : kind === 'boulder' ? boulder(shape, small) : mound(small)))
  return made.get(name)
}

// One material for all of it. `trait` holds how mossy a thing is, its shade, its
// wood and a number of its own.
export const mossGLSL = `
  // The same feathery moss as on the ground around.
  vec3 mossy(vec2 p,float tuft,float autumn){
    return mix(vec3(.058,.112,.017),vec3(.125,.172,.029),noise(p*.6+19.))*tuft*(1.-.12*autumn);
  }
  // The same grain from every side, so that nothing is drawn out down a steep face.
  float grain3(vec3 p,vec3 w){ return noise(p.yz+5.)*w.x+noise(p.xz)*w.y+noise(p.xy+11.)*w.z; }`
function floorMaterial(season, fade, assets) {
  const material = new T.MeshLambertMaterial()
  material.customProgramCacheKey = () => 'wood-floor'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { season, fade, barkMap: { value: barkTexture() }, crust: { value: assets.lichen_rock }, pitted: { value: assets.rock_pitted_mossy }, litterMap: { value: litterMap() } })
    shader.vertexShader = 'attribute float skin; attribute vec4 trait; varying float vSkin; varying vec4 vTrait; varying vec3 lieP,lieN; varying vec2 lieUv;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vSkin=skin; vTrait=trait; lieUv=uv;
      lieP=(instanceMatrix*vec4(position,1.)).xyz;
      lieN=inverseTransformDirection(transformedNormal,viewMatrix);`)
    shader.fragmentShader = 'uniform sampler2D barkMap,crust,pitted,litterMap; uniform vec3 season; uniform vec2 fade; varying float vSkin; varying vec4 vTrait; varying vec3 lieP,lieN; varying vec2 lieUv;\n' + noise + mossGLSL + '\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      float away=distance(cameraPosition,lieP), seen=1.-smoothstep(fade.x,fade.y,away);
      if(seen<1. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=seen)discard;
      vec3 n=normalize(lieN);
      vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
      float lump=grain3(lieP*2.1+vTrait.w*40.,w), small=grain3(lieP*11.+vTrait.w*17.,w), own=vTrait.w*7.;
      // Fine grain is only worked out where it can be seen.
      float close=1.-smoothstep(7.,16.,away), fine=close>0.?mix(.5,grain3(lieP*47.,w),close):.5;
      float hold=1., relief=0.;
      vec3 c;
      if(vSkin<.5){
        vec2 bark=texture2D(barkMap,lieUv+own).rg;
        float crack=texture2D(barkMap,lieUv*vec2(3.,2.4)+own).r, rough=.24+bark.r*1.12+crack*.58;
        c=vTrait.z<.5?vec3(.2,.108,.06):vTrait.z<1.5?vec3(.128,.102,.08):vTrait.z<2.5?vec3(.1,.08,.062):vec3(.1,.064,.038);
        // Old wood turns grey where the bark has gone.
        c=mix(c,vec3(.215,.2,.18),smoothstep(.5,.75,lump)*(vTrait.z<1.5?.6:.2))*rough;
        relief=.016*bark.r+.006*crack;
        if(vTrait.z>1.5 && vTrait.z<2.5)c=mix(c*.6,vec3(.6,.575,.52)*(.66+.4*bark.r+.24*crack),smoothstep(.12,.92,bark.g));
        // Without its bark the wood is split along the grain, silvery where the sun reaches it and
        // brown below. Under water it turns yellow with algae.
        if(vTrait.z>3.5){
          float split=texture2D(barkMap,lieUv*vec2(4.,.55)+own).r;
          c=vTrait.z<4.5?mix(vec3(.17,.125,.082),vec3(.31,.29,.245),smoothstep(.2,.75,lump+.35*n.y)):mix(vec3(.19,.135,.035),vec3(.33,.255,.1),lump);
          c*=.42+.8*split+.35*(fine-.5);
          relief=.014*split;
        }
      }else if(vSkin<1.5){
        float r=length(lieUv)*(1.+.06*small);
        c=mix(vec3(.33,.2,.1),vec3(.47,.32,.175),.5+.5*sin(r*330.))*(.6+.55*small);
        c=mix(c,vec3(.17,.145,.12),.3+.4*lump);
        hold=.45;
      }else if(vSkin<2.5){
        vec3 grain=texture2D(crust,lieP.yz*.42).rgb*w.x+texture2D(crust,lieP.xz*.42).rgb*w.y+texture2D(crust,lieP.xy*.42).rgb*w.z;
        vec3 pits=texture2D(pitted,lieP.yz*.9).rgb*w.x+texture2D(pitted,lieP.xz*.9).rgb*w.y+texture2D(pitted,lieP.xy*.9).rgb*w.z;
        c=mix(vec3(.17,.155,.146),vec3(.33,.292,.265),lump)*(.3+1.6*pits.g)*(.5+fine);
        relief=.03*small+.012*fine+.05*pits.g;
        // Grey-green lichen in round patches.
        c=mix(c,vec3(.33,.36,.3)*(.5+1.1*grain.g),.75*smoothstep(.42,.62,grain.g+.35*(small-.5)));
      }else if(vSkin<3.5){
        // Needles by the hundred thousand, lighter where the ants have just been at work.
        vec3 straw=texture2D(litterMap,lieP.xz*1.15+own).rgb*w.y+texture2D(litterMap,lieP.zy*1.15+own).rgb*w.x+texture2D(litterMap,lieP.xy*1.15+own).rgb*w.z;
        vec3 twig=texture2D(litterMap,mat2(.8,.6,-.6,.8)*(lieP.xz+lieP.y*.4)*2.3).rgb;
        c=mix(vec3(.066,.038,.02),vec3(.285,.17,.08),clamp(.15+.75*straw.g+.55*twig.g,0.,1.))*(.45+.75*straw.r)*(.6+.75*small)*(.8+.4*lump);
        relief=.02*straw.g+.014*twig.g+.012*small;
        hold=.0;
      }else if(vSkin<4.5){
        c=mix(vec3(.07,.05,.034),vec3(.2,.15,.1),small*.7+.3*lump)*(.5+fine);
        relief=.04*small+.02*fine;
        hold=.3;
      }else{
        c=mix(vec3(.3,.22,.15),vec3(.62,.56,.46),smoothstep(.1,.7,small+.2*n.y));
        hold=0.;
      }
      c*=vTrait.y;
      float tuft=.3+.62*small+.4*grain3(lieP*23.,w)+.55*fine;
      // Bare wood is mossy only near the ground.
      float low=vTrait.z>3.5?.42*(1.-smoothstep(.41,.54,lieUv.y)):0.;
      float moss=hold*smoothstep(.16,.42,n.y*.62+.95*(lump-.5)+.5*(small-.5)+.2*(fine-.5)+vTrait.x+low-.38);
      c=mix(c,mossy(lieP.xz+.3*lieP.y,tuft,season.y),.95*moss);
      relief=mix(relief,.03*tuft,moss);
      // Fallen needles and leaves lie on top in autumn.
      if(season.y>0.){
        float leaf=max(texture2D(litterMap,lieP.xz*.41).b,texture2D(litterMap,mat2(.31,.223,-.223,.31)*lieP.xz).b);
        c=mix(c,vec3(.63,.283,.042)*(.6+.7*small),season.y*leaf*smoothstep(.45,.85,n.y)*.9);
      }
      // It is dark underneath.
      c*=.34+.66*smoothstep(-.75,.35,n.y);
      float snow=season.z*smoothstep(.12,.5,n.y+.35*(lump-.5));
      c=mix(c,vec3(.74,.8,.87)*(.92+.08*small),snow);
      relief*=1.-.93*snow;
      diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>', `
      // Let the light catch the bark, the moss and the pits in the stone.
      if(away<22.){
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),across=cross(py,normal),down=cross(normal,px);
        float det=dot(px,across);
        vec3 lean=sign(det)*(dFdx(relief)*across+dFdy(relief)*down);
        normal=normalize(mix(normalize(abs(det)*normal-lean),normal,smoothstep(12.,22.,away)));
      }`)
  }
  return material
}

const woods = ['pine', 'spruce', 'birch', 'rotten', 'bare', 'sunken']
const woodOf = p => p.kind === 'log' ? woods.indexOf(p.wood ?? logShapes[p.shape].wood) : p.kind === 'stump' ? stumpShapes[p.shape].wood ? woods.indexOf(stumpShapes[p.shape].wood) : p.shape : 0
const mossiness = { log: p => p.moss ?? [.18, .2, .06, .55, -.1][p.shape] + .26 * dice(p.seed * 60), stump: p => (stumpShapes[p.shape].wood ? -.06 : .24) + .34 * dice(p.seed * 60), boulder: p => .02 + .42 * dice(p.seed * 60), anthill: () => 0 }

// Ants hurry over the heap and out along their roads. Each keeps to its own way.
const crowd = 70
function antShape() {
  const parts = [[-.0032, .0021], [0, .0013], [.0029, .0016]].map(([x, r]) => new T.IcosahedronGeometry(r, 0).scale(1.4, .9, 1).translate(x, .0022, 0))
  const legs = [-1, 0, 1].map(i => new T.BoxGeometry(.0005, .0005, .0095).rotateY(.35 * i).translate(.001 * i, .0016, 0).toNonIndexed())
  return mergeGeometries([...parts, ...legs])
}

export function woodFloorView(scene, camera, things, season, small, assets) {
  const reach = small ? 44 : 78, count = small ? 24 : 56, fade = { value: new T.Vector2(.8 * reach, reach - 3) }
  const material = floorMaterial(season, fade, assets), meshes = new Map()
  function batch(kind, shape) {
    const g = floorGeometry(kind, shape, small).clone(), mesh = new T.InstancedMesh(g, material, count)
    g.setAttribute('trait', new T.InstancedBufferAttribute(new Float32Array(4 * count), 4).setUsage(T.DynamicDrawUsage))
    mesh.count = 0
    mesh.visible = false
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name = kind
    scene.add(mesh)
    meshes.set(kind + shape, mesh)
    return mesh
  }
  logShapes.forEach((_, i) => batch('log', i))
  stumpShapes.forEach((_, i) => batch('stump', i))
  for (let i = 0; i < boulderShapes; i++) batch('boulder', i)
  batch('anthill', 0)
  const ants = new T.InstancedMesh(antShape(), new T.MeshLambertMaterial({ color: 0x2b1209 }), crowd)
  ants.visible = ants.frustumCulled = false
  ants.name = 'ants'
  scene.add(ants)

  const eye = new T.Vector3(Infinity, 0, 0), matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3()
  let lying = [], heaps = []
  function lay() {
    eye.copy(camera.position)
    lying = things.near(eye.x, eye.z, reach).sort((a, b) => hypot(a.x - eye.x, a.z - eye.z) - hypot(b.x - eye.x, b.z - eye.z))
    heaps = lying.filter(p => p.kind === 'anthill')
    for (const mesh of meshes.values()) mesh.count = 0
    for (const p of lying) {
      const mesh = meshes.get(p.kind + p.shape)
      if (mesh.count === count) continue
      tilt.set(0, p.yaw, p.kind === 'log' ? atan2(p.to - p.from, p.length) : p.lean ?? 0)
      if (p.kind === 'boulder') size.set(p.size, p.height, p.size)
      else size.setScalar(p.size)
      matrix.compose(at.set(p.x, p.y, p.z), turn.setFromEuler(tilt), size)
      mesh.geometry.attributes.trait.setXYZW(mesh.count, mossiness[p.kind](p), .82 + .36 * dice(p.seed * 90), woodOf(p), p.seed)
      mesh.setMatrixAt(mesh.count++, matrix)
    }
    for (const mesh of meshes.values()) {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.trait.needsUpdate = true
    }
  }
  function crawl(time) {
    const near = season.value.z < .5 && heaps.find(p => hypot(p.x - eye.x, p.z - eye.z) < 9)
    ants.visible = !!near
    if (!near) return
    const spot = (i, t, out) => {
      const way = 2 * PI * dice(i * 3.1) + .5 * sin(t * .21 + i) + .2 * sin(t * .9 + 2 * i), share = .16 + 1.2 * (.5 + .5 * sin(t * (.1 + .08 * dice(i + 5)) + 9 * dice(i)))
      const r = share * near.radius
      out.set(near.x + cos(way) * r, 0, near.z + sin(way) * r)
      out.y = share < 1 ? near.y + near.height * anthillTop(share) + .012 : things.level(out.x, out.z, near.y) + .006
      return out
    }
    for (let i = 0; i < crowd; i++) {
      spot(i, time, at)
      spot(i, time + .1, size).sub(at)
      tilt.set(0, atan2(-size.z, size.x), atan2(size.y, hypot(size.x, size.z) + 1e-6))
      ants.setMatrixAt(i, matrix.compose(at, turn.setFromEuler(tilt), size.setScalar(1.25 + .5 * dice(i))))
    }
    ants.instanceMatrix.needsUpdate = true
  }
  return {
    draw(time) {
      if (eye.distanceTo(camera.position) > 3) lay()
      crawl(time)
    },
    // Dark, damp soil along the edge of everything that lies there.
    stamp(press, middle) {
      for (const p of things.near(middle.x, middle.y, 32)) {
        if (p.kind !== 'log') press(p.x, p.z, p.kind === 'boulder' ? 1.55 * p.size : 1.6 * p.radius + .1, .95)
        else for (let s = 0; s <= p.length; s += .5) {
          const t = s / p.length
          press(p.x + p.dx * (s - p.length / 2), p.z + p.dz * (s - p.length / 2), 2.3 * (p.foot + (p.tip - p.foot) * t) + .16, .92)
        }
      }
    },
  }
}
