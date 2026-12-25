import * as T from 'three'
import { breezeGLSL } from './treeDetail.js'
import { fanMaterial, fanShape } from './sedgeFans.js'
import { outsideView, viewSlope } from './spatialBatches.js'

// Tufts of sedge and reeds with brown heads along the ponds and in the floating beds. `tufts` has
// six numbers for each: x, y, z, size, kind and a number of its own between 0 and 1. Kind 0 is sedge,
// 1 bulrush with brown heads, 2 tall reed with plumes, 3 the pale sedge of a floating mat with its
// cotton grass, 4 tall meadow grass, 5 thread sedge and 5.5 a tussock of cotton grass (sedgeFans.js).
// `beds` are plots whose tufts are only worked out when a visitor comes near.
const plot = 28, far = 96
export function sedgePlots(tufts, wanted = () => true) {
  const plots = new Map()
  for (let i = 0; i < tufts.length; i += 6) {
    if (!wanted(tufts[i + 4])) continue
    const key = Math.floor(tufts[i] / plot) * 4096 + Math.floor(tufts[i + 2] / plot)
    if (!plots.has(key)) plots.set(key, [])
    plots.get(key).push(i)
  }
  return [...plots.values()]
}

// Blades bend over from the foot. Three thin stalks stand among them, which only the reeds show.
export function tuftShape(small) {
  let seed = 7731
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position = [], side = [], look = [], near = [], distant = []
  const blades = small ? 11 : 17
  for (let k = 0; k < blades + 3; k++) {
    const stalk = k >= blades, a = k * 2.4 + random(), r = Math.sqrt(random()) * (stalk ? .16 : .24)
    const x = Math.cos(a) * r, z = Math.sin(a) * r, way = a + random() - .5
    const bend = stalk ? .03 + .05 * random() : .1 + .34 * random(), h = stalk ? .86 + .14 * random() : .55 + .45 * random()
    const wide = stalk ? .0045 : .0105 + .0065 * random(), tone = random(), first = position.length / 3
    const cut = stalk ? [[0, 1], [.78, .8], [.785, 3.2], [.955, 3.2], [1, .5]] : [[0, .7], [.5, 1], [.8, .75], [1, 0]]
    for (const [t, w] of cut) for (const s of [-1, 1]) {
      if (!w && s > 0) continue
      position.push(x + Math.cos(way) * bend * t * t, t * h * (1 - .35 * bend * t), z + Math.sin(way) * bend * t * t)
      side.push(-Math.sin(way) * s * w * wide, Math.cos(way) * s * w * wide)
      look.push(t, tone, stalk ? (t > .782 && t < .96 ? 2 : 1) : 0)
    }
    const last = position.length / 3 - 1
    for (let i = first; i + 2 <= last; i += 2) {
      near.push(i, i + 1, i + 2)
      if (i + 3 <= last) near.push(i + 2, i + 1, i + 3)
    }
    distant.push(first, first + 1, last)
  }
  return { position, side, look, near, distant }
}

// Tall reed as a small group of stems. Leaves stand out on both sides of a stem, bent the way of the wind,
// and a loose plume of thin strands nods at its top.
export function reedShape(small) {
  let seed = 5527
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position = [], side = [], look = [], near = [], distant = []
  const vertex = (x, y, z, sx, sz, t, tone, part) => {
    position.push(x, y, z)
    side.push(sx, sz)
    look.push(t, tone, part)
    return position.length / 3 - 1
  }
  for (let k = 0; k < (small ? 4 : 6); k++) {
    const a = k * 2.4 + random(), r = .44 * Math.sqrt(random()), way = a + 2 * random() - 1, lean = .05 + .13 * random(), h = .78 + .22 * random()
    const X = Math.cos(a) * r, Z = Math.sin(a) * r, tone = random(), c = Math.cos(way), s = Math.sin(way)
    const stem = t => [X + c * lean * t * t, t * h, Z + s * lean * t * t]
    const ribbon = [[0, .005], [.52, .0042], [.9, .002]].map(([t, w]) => [-1, 1].map(e => vertex(...stem(t), -s * e * w, c * e * w, t, tone, 1)))
    for (let i = 1; i < 3; i++) near.push(ribbon[i - 1][0], ribbon[i - 1][1], ribbon[i][0], ribbon[i][0], ribbon[i - 1][1], ribbon[i][1])
    // Leaves in two rows. The wind has turned most of them to one side.
    const leaves = small ? 5 : 9, row = 6.283 * random()
    for (let i = 0; i < leaves; i++) {
      const t = .2 + .68 * (i + .6 * random()) / leaves, turn = row + (i % 2 ? 2.2 : 0) + .9 * random(), u = Math.cos(turn), v = Math.sin(turn)
      const long = (.3 + .16 * random()) * (1.08 - .45 * Math.abs(t - .5)), shade = random(), [x, y, z] = stem(t), wide = .0095 + .005 * random()
      const foot = [-1, 1].map(e => vertex(x, y, z, -v * e * wide * .6, u * e * wide * .6, t, shade, 0))
      const mid = [-1, 1].map(e => vertex(x + u * long * .5, y + .085 + .03 * shade, z + v * long * .5, -v * e * wide, u * e * wide, t + .07, shade, 0))
      const tip = vertex(x + u * long, y + .03 + .06 * random(), z + v * long, 0, 0, t + .1, shade, 0)
      near.push(foot[0], foot[1], mid[0], mid[0], foot[1], mid[1], mid[0], mid[1], tip)
      if (i % 2) distant.push(foot[0], mid[1], tip)
      else distant.push(foot[0], foot[1], tip)
    }
    const nod = 6.283 * random()
    for (let i = 0; i < 6; i++) {
      const t = .84 + .026 * i, turn = nod + 1.5 * (random() - .5) + (i % 3 ? 0 : 2.4), u = Math.cos(turn), v = Math.sin(turn), long = .1 - .009 * i, shade = random()
      const [x, y, z] = stem(t), foot = vertex(x, y, z, 0, 0, t, shade, 2)
      const mid = [-1, 1].map(e => vertex(x + u * long * .5, y + .06, z + v * long * .5, -v * e * .0125, u * e * .0125, t + .05, shade, 2))
      const tip = vertex(x + u * long, y + .055 - .02 * random(), z + v * long, 0, 0, t + .08, shade, 2)
      near.push(foot, mid[0], mid[1], mid[0], tip, mid[1])
      if (i % 3 === 1) distant.push(foot, mid[0], tip, foot, tip, mid[1])
    }
  }
  return { position, side, look, near, distant }
}

export function pondSedge(scene, tufts, season, overcast, small, breeze, beds = []) {
  const drawn = shape => ({
    shared: {
      position: new T.Float32BufferAttribute(shape.position, 3),
      side: new T.Float32BufferAttribute(shape.side, 2),
      look: new T.Float32BufferAttribute(shape.look, 3),
    },
    near: new T.Uint16BufferAttribute(shape.near, 1), distant: new T.Uint16BufferAttribute(shape.distant, 1),
  })
  const tuft = drawn(tuftShape(small)), stems = beds.length ? drawn(reedShape(small)) : tuft
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze },
    vertexShader: `
      ${breezeGLSL}
      attribute vec4 root;
      attribute vec2 kind,side;
      attribute vec3 look;
      uniform vec3 season;
      varying vec3 tint;
      void main(){
        float range=distance(root.xyz,cameraPosition);
        float own=kind.y, reeds=step(.5,kind.x)*step(kind.x,1.5), plume=step(1.5,kind.x)*step(kind.x,2.5), mat=step(2.5,kind.x)*step(kind.x,3.5), hay=step(3.5,kind.x);
        float stalk=step(.5,look.z)*(1.-plume), cotton=mat*step(.34,own)*step(own,.62)*step(season.y+season.z,.5);
        // Fewer and wider tufts farther out, until the colour of the bed takes over.
        float share=1.-.62*smoothstep(26.,80.,range);
        float grown=(1.-smoothstep(share-.06,share+.06,own))*(1.-smoothstep(${far - 22}.,${far}.,range));
        // In high summer only some of the young stems carry a plume.
        bool bald=plume>.5&&look.z>1.5&&fract(own*13.+floor(look.y*3.)*.37)>.3+.7*max(season.x,max(season.y,season.z));
        if(grown<=0.||bald||stalk>reeds+cotton+hay*step(own,.55)+.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        float turn=own*49., c=cos(turn), s=sin(turn), t=look.x;
        mat2 axis=mat2(c,-s,s,c);
        float dry=max(season.y*.8,season.z);
        float tall=root.w*mix(.8+.55*reeds+.4*fract(own*3.),1.72+.3*fract(own*7.),stalk);
        tall=mix(tall,root.w*(.92+.26*fract(own*3.)),plume);
        tall=mix(tall,root.w*mix(.8+.4*fract(own*3.),1.1+.35*fract(own*7.),stalk),mat);
        tall=mix(tall,root.w*mix(.75+.4*fract(own*3.),1.35+.3*fract(own*7.),stalk),hay)*grown;
        tall*=1.-mix(.42,.13,plume)*season.z-mix(.38,.14,plume)*season.x*(1.-stalk);
        float wind=gust(root.xz)*(1.-.8*season.z);
        vec3 p=root.xyz;
        // A plume swells above the stalk, and so does the white tuft of cotton grass.
        float head=step(1.5,look.z), spread=mix((.72+.6*root.w)*(1.+.7*season.z),1.05,plume);
        spread*=1.-.3*hay;
        float wide=(1.+.045*range+head*mat*.5)*(1.-hay*(.5-.012*min(range,30.)))*(1.-plume*head*.3);
        p.xz+=axis*(position.xz*spread+side*wide);
        // Cotton grass ends in a short round tuft.
        p.y+=(head*mat>.5?.8+.3*(position.y-.8):position.y)*tall;
        p.xz+=(vec2(.12,.055)*wind+season.z*.22*sin(own*vec2(31.,57.)))*t*t*tall;
        vec3 green=mix(vec3(.052,.098,.028),vec3(.135,.185,.052),.55*look.y+.45*own);
        green=mix(green,vec3(.088,.125,.045),.55*reeds);
        green=mix(green,mix(vec3(.054,.107,.032),vec3(.138,.196,.066),.6*look.y+.4*own),plume);
        green=mix(green,mix(vec3(.135,.155,.056),vec3(.245,.232,.108),.6*look.y+.4*own),mat);
        green=mix(green,mix(vec3(.066,.118,.03),vec3(.165,.205,.066),.6*look.y+.4*own),hay);
        vec3 straw=mix(vec3(.23,.155,.062),vec3(.36,.265,.125),look.y);
        tint=mix(green,straw,clamp(dry+season.x*step(.45,look.y)*.8,0.,1.))*(.34+.95*t+.08*wind*t);
        // Two summers of dead stems lean between the green ones.
        tint=mix(tint,straw*(.4+.9*t),plume*max(step(.93,fract(own*5.+look.y*3.)),.32*step(.5,look.z))*(1.-dry)*.8);
        if(head>.5){
          vec3 seed=vec3(.088,.042,.019)*(1.+.7*season.z+.5*season.x);
          seed=mix(seed,mix(vec3(.165,.138,.082),vec3(.44,.35,.235),max(dry,season.x))*(.55+.8*look.y)*(.8+1.6*max(0.,t-.85)),plume);
          seed=mix(seed,mix(vec3(.2,.185,.092),vec3(.38,.3,.17),max(dry,season.x))*(.8+.4*look.y),hay);
          tint=mix(seed,vec3(.78,.77,.72)*(.8+.2*t),mat);
        }
        tint=mix(tint,vec3(.7,.76,.84),season.z*.45*smoothstep(.55,1.,t)*step(.5,fract(own*11.+look.y)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      uniform float overcast;
      void main(){
        gl_FragColor=vec4(tint*mix(vec3(1.),vec3(.78,.87,.9),overcast),1.);
        #include <colorspace_fragment>
      }`,
  })
  const fans = { ...drawn(fanShape(small)), material: fanMaterial(season, overcast, breeze, far) }
  const formOf = ({ fan, reed }) => fan ? fans : reed ? stems : tuft
  const grown = [false, true].flatMap(fan => sedgePlots(tufts, kind => kind > 4.5 === fan).map(list => {
    const box = new T.Box3(), point = new T.Vector3()
    for (const i of list) box.expandByPoint(point.set(tufts[i], tufts[i + 1], tufts[i + 2]))
    return { list, fan, sphere: box.expandByScalar(1.4).getBoundingSphere(new T.Sphere()), mesh: null }
  }))
  const plots = grown.concat(beds.map(({ centre, radius, make, reed, fan }) => ({ make, reed, fan, sphere: new T.Sphere(new T.Vector3(...centre), radius), mesh: null })))
  function plant(item) {
    const { list, make, sphere } = item, { shared, near, material: own = material } = formOf(item)
    const rows = make ? make() : tufts, count = make ? rows.length / 6 : list.length
    const root = new Float32Array(count * 4), kind = new Float32Array(count * 2)
    for (let n = 0; n < count; n++) {
      const i = make ? 6 * n : list[n]
      root.set([rows[i], rows[i + 1], rows[i + 2], rows[i + 3]], n * 4)
      kind.set([rows[i + 4], rows[i + 5]], n * 2)
    }
    const geometry = new T.InstancedBufferGeometry()
    for (const [name, attribute] of Object.entries(shared)) geometry.setAttribute(name, attribute)
    geometry.setAttribute('root', new T.InstancedBufferAttribute(root, 4))
    geometry.setAttribute('kind', new T.InstancedBufferAttribute(kind, 2))
    geometry.instanceCount = count
    geometry.setIndex(near)
    geometry.boundingSphere = sphere
    const mesh = new T.Mesh(geometry, own)
    mesh.matrixAutoUpdate = false
    mesh.visible = false
    scene.add(mesh)
    return mesh
  }
  // The first registers the material with the light of the day. The rest wait for a visitor.
  if (plots.length) plots[0].mesh = plant(plots[0])
  const forward = new T.Vector3(), eye = new T.Vector3(Infinity), way = new T.Vector3()
  let slope
  return camera => {
    const lean = viewSlope(camera, forward)
    if (slope === lean && eye.equals(camera.position) && way.equals(forward)) return
    slope = lean
    eye.copy(camera.position)
    way.copy(forward)
    const padding = Math.hypot(1, slope), close = camera.isPerspectiveCamera ? Math.max(24, 15 * camera.projectionMatrix.elements[5]) : 40
    for (const item of plots) {
      const { center, radius } = item.sphere, d2 = center.distanceToSquared(eye)
      const shown = d2 < (far + radius) ** 2 && !outsideView(center.x - eye.x, center.z - eye.z, forward, slope, radius * padding)
      if (!shown) {
        if (item.mesh) item.mesh.visible = false
        continue
      }
      item.mesh ??= plant(item)
      item.mesh.visible = true
      const { near, distant } = formOf(item)
      const wanted = d2 < (close + radius) ** 2 ? near : distant
      if (item.mesh.geometry.index !== wanted) item.mesh.geometry.setIndex(wanted)
    }
  }
}
