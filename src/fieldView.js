import * as T from 'three'
import { breezeGLSL } from './treeDetail.js'
import { outsideView, viewSlope } from './spatialBatches.js'
import { blooming, flowers, plotGap, plotKey, plotOf, side, tuftsPerPlot } from './fieldPlan.js'

const { PI, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math
export const mostWalkers = 6

// How many of the tufts are left at a distance, from 1 at the feet. Those
// that remain grow wider, so the meadow looks as thick as before.
const left = u => 1 / (1 + (4.5 * u) ** 1.7)
const leftGLSL = `
  uniform float limit;
  float left(float u){return 1./(1.+pow(4.5*u,1.7));}
  float grown(float rank,float range){
    float keep=left(range/limit);
    return clamp((keep-rank)/(.2*keep),0.,1.)*(1.-smoothstep(.72*limit,limit,range));
  }`
// Stems give way to whoever walks through them.
const partGLSL = `
  uniform vec3 walkers[${mostWalkers}];
  vec3 parted(vec2 foot,float high){
    vec2 push=vec2(0.); float down=0.;
    for(int i=0;i<${mostWalkers};i++){
      vec2 d=foot-walkers[i].xy;
      float near=walkers[i].z*(1.-smoothstep(.1,.78,length(d)));
      push+=normalize(d+vec2(.001,.0007))*near;
      down=max(down,near);
    }
    return vec3(push*.42*high,1.-.62*down);
  }`

// A tuft of bent blades, and two stalks with ears that stand above them.
function tuft(small) {
  let seed = 90127
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position = [], lateral = [], look = [], full = [], simple = []
  const blade = (turn, r, high, wide, bend, tone, ear) => {
    const k = position.length / 3, x = cos(turn) * r, z = sin(turn) * r, way = turn + 1.6 * (random() - .5), a = cos(way), b = sin(way)
    // An ear is a thin stalk that widens near the top.
    const rows = ear ? [[0, 1], [.8, .8], [.89, 3.1], [1, 0]] : [[0, 1], [.55, .8], [1, 0]]
    rows.forEach(([t, w], n) => {
      const last = n === rows.length - 1, at = k + 2 * n
      for (const s of last ? [0] : [-1, 1]) {
        position.push(x + a * bend * t * t, t * high, z + b * bend * t * t)
        lateral.push(-b * s * wide * w, a * s * wide * w)
        look.push(tone, ear ? min(1, max(0, (t - .7) * 8)) : 0)
      }
      if (last) full.push(at - 2, at - 1, at)
      else if (n) full.push(at - 2, at - 1, at, at, at - 1, at + 1)
    })
    if (ear) simple.push(k + 4, k + 5, k + 6)
    else simple.push(k, k + 1, k + 4)
  }
  for (let i = 0; i < (small ? 9 : 15); i++) blade(2 * PI * random(), sqrt(random()) * .3, .34 + .62 * random() ** 1.3, .005 + .006 * random(), .06 + .24 * random(), random())
  for (let i = 0; i < 2; i++) blade(2 * PI * random(), .16 * random(), 1.02 + .34 * random(), .0021, .04 + .12 * random(), random(), true)
  return {
    attributes: { position: new T.Float32BufferAttribute(position, 3), lateral: new T.Float32BufferAttribute(lateral, 2), look: new T.Float32BufferAttribute(look, 2) },
    full: new T.Uint16BufferAttribute(full, 1), simple: new T.Uint16BufferAttribute(simple, 1),
  }
}

const green = [.075, .15, .03], dark = [.05, .1, .025]
const petal = { white: [.84, .85, .8], gold: [.88, .52, .015], yellow: [.88, .62, .02], violet: [.2, .15, .66], pink: [.44, .09, .35], cream: [.72, .71, .62] }
// A flower of about one unit of height. `rich` is for a look from close by.
export function flowerShape(name, rich) {
  const position = [], paint = [], hub = [], index = []
  const vertex = (p, colour, centre = p, dyed = 0) => {
    position.push(...p)
    paint.push(...colour, dyed)
    hub.push(...centre)
    return position.length / 3 - 1
  }
  function stem(a, b, wide = .008, colour = green) {
    const k = position.length / 3
    for (const [p, w] of [[a, wide], [b, wide * .7]]) for (const s of [-1, 1]) vertex([p[0] + s * w, p[1], p[2] + s * w * .6], colour)
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  function leaf(a, turn, long, wide, rise) {
    const c = cos(turn), s = sin(turn), k = position.length / 3
    vertex(a, dark)
    vertex([a[0] + c * long * .5 - s * wide, a[1] + rise * .7, a[2] + s * long * .5 + c * wide], green)
    vertex([a[0] + c * long * .5 + s * wide, a[1] + rise * .7, a[2] + s * long * .5 - c * wide], green)
    vertex([a[0] + c * long, a[1] + rise, a[2] + s * long], green)
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  // Petals round a centre, tilted towards `turn`. `cup` lifts their tips.
  function head(p, r, petals, colour, heart, turn = 0, tilt = .35, cup = 0, inner = .3) {
    const c = cos(turn), s = sin(turn), ct = cos(tilt), st = sin(tilt)
    const at = (a, d, up) => {
      const x = cos(a) * d, z = sin(a) * d, u = x * ct + up * st, y = up * ct - x * st
      return [p[0] + u * c - z * s, p[1] + y, p[2] + u * s + z * c]
    }
    const count = rich ? petals : 5, middle = vertex(at(0, 0, .004), rich && heart ? colour.map(v => v * .7) : colour, p)
    for (let i = 0; i < count; i++) {
      const a = 2 * PI * i / count, w = PI / count * (rich ? .82 : 1)
      const shade = colour.map(v => v * (.86 + .14 * cos(2.6 * i)))
      index.push(middle, vertex(at(a - w, r * .93, cup * r), shade, p), vertex(at(a + w, r * .93, cup * r), shade, p))
      if (rich) index.push(position.length / 3 - 2, position.length / 3 - 1, vertex(at(a, r * 1.06, cup * r * 1.1), shade, p))
    }
    if (!heart) return
    const k = vertex(at(0, 0, .16 * r + .004), heart, p), sides = rich ? 7 : 4
    for (let i = 0; i < sides; i++) vertex(at(2 * PI * i / sides, inner * r, .008), heart.map(v => v * .75), p)
    for (let i = 0; i < sides; i++) index.push(k, k + 1 + i, k + 1 + (i + 1) % sides)
  }
  // A small five-sided bell or bud, `open` wide at its lower end.
  function bell(p, r, long, colour, dyed = 0, open = 1) {
    const sides = rich ? 5 : 3, k = vertex(p, colour.map(v => v * .7), p, dyed)
    for (let i = 0; i < sides; i++) vertex([p[0] + cos(2 * PI * i / sides) * r * open, p[1] - long, p[2] + sin(2 * PI * i / sides) * r * open], colour.map(v => v * (.85 + .3 * (i % 2))), p, dyed)
    for (let i = 0; i < sides; i++) index.push(k, k + 1 + i, k + 1 + (i + 1) % sides)
    if (dyed || !rich) return
    // The lip opens outwards.
    for (let i = 0; i < 2 * sides; i++) {
      const turn = PI * i / sides, wide = i % 2 ? 1.12 : 1.5
      vertex([p[0] + cos(turn) * r * wide, p[1] - long * (i % 2 ? 1.12 : 1.34), p[2] + sin(turn) * r * wide], colour.map(v => v * (i % 2 ? .95 : 1.3)), p)
    }
    const lip = k + 1 + sides
    for (let i = 0; i < sides; i++) {
      const a = k + 1 + i, b = k + 1 + (i + 1) % sides, m = lip + 2 * i + 1
      index.push(a, lip + 2 * i, m, a, m, b, b, m, lip + (2 * i + 2) % (2 * sides))
    }
  }
  const ring = (i, r) => [cos(2.4 * i) * r, sin(2.4 * i) * r]
  if (name === 'dandelion') {
    for (let i = 0; i < 5; i++) leaf([0, 0, 0], 1.26 * i, .85, .12, .16)
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .2 + .3 * i), y = 1 - .22 * i
      stem([0, 0, 0], [x, y, z], .016)
      head([x, y, z], .15, 13, petal.gold, [.7, .34, .01], 2.4 * i, .25, .25, .4)
    }
  } else if (name === 'buttercup') {
    for (let i = 0; i < 3; i++) leaf([0, .2, 0], 2.1 * i, .3, .06, .16)
    for (let i = 0; i < 4; i++) {
      const [x, z] = ring(i, .1 + .07 * i), y = 1 - .13 * i
      stem([0, .1 * i, 0], [x, y, z], .007)
      head([x, y, z], .052, 5, petal.yellow, [.5, .42, .02], 2.4 * i, .3, .45, .3)
    }
  } else if (name === 'daisy') {
    for (let i = 0; i < 4; i++) leaf([0, .12 * i, 0], 1.7 * i, .2, .03, .1)
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .05 + .11 * i), y = 1 - .15 * i
      stem([.3 * x, 0, .3 * z], [x, y, z], .006)
      head([x, y, z], .07, 11, petal.white, petal.gold, 2.4 * i, .4, -.08, .36)
    }
  } else if (name === 'bellflower') {
    stem([0, 0, 0], [.03, 1, .02], .006)
    for (let i = 0; i < 5; i++) {
      const [x, z] = ring(i, .09), y = 1 - .11 * i
      stem([.02, y - .05, .01], [x, y, z], .004)
      bell([x, y, z], rich ? .036 : .05, rich ? .07 : .1, petal.violet)
    }
  } else if (name === 'lupin') {
    for (let i = 0; i < 4; i++) {
      const [x, z] = ring(i, .2), y = .3 + .07 * i
      stem([0, 0, 0], [x, y, z], .006)
      for (let k = 0; k < (rich ? 6 : 3); k++) leaf([x, y, z], (rich ? 1.05 : 2.1) * k, .15, .024, .035)
    }
    for (let k = 0; k < 2; k++) {
      const [x, z] = ring(k + 1, .1 * k), top = 1 - .2 * k
      stem([0, 0, 0], [x, top, z], .009)
      const rows = rich ? 11 : 6
      for (let i = 0; i < rows; i++) for (let n = 0; n < (rich ? 4 : 2); n++) {
        const t = i / rows, y = top * (.52 + .48 * t), a = 1.57 * (rich ? 1 : 2) * n + .8 * i, r = .05 * (1 - .72 * t)
        bell([x + cos(a) * r, y + .02, z + sin(a) * r], .032 * (1 - .5 * t) * (rich ? 1 : 1.6), .055 * (rich ? 1 : 1.5), [1.05 - .35 * t, 1.05 - .35 * t, 1.05 - .35 * t], 1)
      }
    }
  } else if (name === 'knapweed') {
    for (let i = 0; i < 4; i++) leaf([0, .16 * i, 0], 2 * i, .2, .02, .08)
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .06 + .1 * i), y = 1 - .17 * i
      stem([.2 * x, .1, .2 * z], [x, y, z], .006)
      if (rich) bell([x, y + .012, z], .02, .05, [.09, .07, .03])
      head([x, y, z], .058, 12, petal.pink, [.3, .05, .26], 2.4 * i, .25, .5, .45)
    }
  } else {
    // Flat clusters of small heads: yarrow and tansy.
    const tansy = name === 'tansy', count = rich ? 9 : 4
    for (let i = 0; i < 6; i++) leaf([0, .13 * i + .05, 0], 2.4 * i, tansy ? .24 : .15, tansy ? .05 : .02, .06)
    stem([0, 0, 0], [0, .86, 0], .009)
    for (let i = 0; i < count; i++) {
      const [x, z] = ring(i, .055 * sqrt(i) * (tansy ? 1 : 1.25)), y = 1 - .012 * i
      if (rich) stem([0, .84, 0], [x, y, z], .005)
      head([x, y, z], (tansy ? .034 : .044) * (rich ? 1 : 1.8), 6, tansy ? petal.gold : petal.cream, tansy ? null : [.5, .47, .3], i, .1, tansy ? -.3 : .1)
    }
  }
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('paint', new T.Float32BufferAttribute(paint, 4))
  geometry.setAttribute('hub', new T.Float32BufferAttribute(hub, 3))
  geometry.setIndex(index)
  return geometry
}

const output = `
  varying vec3 tint;
  uniform float overcast;
  void main(){
    gl_FragColor=vec4(tint*mix(vec3(1.),vec3(.75,.86,.89),overcast),1.);
    #include <colorspace_fragment>
  }`

export function fieldView(scene, plan, season, overcast, breeze, small) {
  const reach = small ? 46 : 84, bloomReach = small ? 34 : 62, rich = small ? 7 : 13
  const walkers = { value: Array.from({ length: mostWalkers }, () => new T.Vector3()) }
  const grass = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze, walkers, limit: { value: reach } },
    vertexShader: `
      ${breezeGLSL}
      ${leftGLSL}
      ${partGLSL}
      attribute vec4 root;
      attribute float rank;
      attribute vec2 lateral, look;
      uniform vec3 season;
      varying vec3 tint;
      void main(){
        float range=distance(root.xyz,cameraPosition);
        // In winter only a few dry stalks still show above the snow.
        float up=season.z>.5?step(rank,.09)*step(.5,look.y+look.x)*(1.-smoothstep(.5*limit,.8*limit,range)):grown(rank,range);
        if(up<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float seed=fract(dot(root.xz,vec2(63.289,19.557))), rot=seed*6.283;
        mat2 axis=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
        float t=position.y, high=root.w*(1.-.42*season.x-.16*season.y-.2*season.z);
        float spread=.6+.7*root.w, wide=season.z>.5?.62:pow(max(.05,left(range/limit)),-.62);
        // Ears come out in summer.
        if(look.y>0.&&season.x>.5)high*=.72;
        float swath=.5+.25*sin(dot(root.xz,vec2(.23,.17)))+.25*cos(dot(root.xz,vec2(.13,-.31)));
        vec3 way=parted(root.xz,high);
        vec3 p=root.xyz;
        p.xz+=axis*(position.xz*spread+lateral*wide);
        float wind=gust(root.xz);
        p.xz+=(vec2(.26,.11)*(wind+.2)*high+vec2(cos(seed*41.),sin(seed*41.))*.14*high+way.xy)*t*t;
        p.y+=t*high*up*way.z;
        vec3 leaf=mix(vec3(.06,.125,.026),vec3(.27,.31,.07),.4*look.x+.2*seed+.4*swath);
        vec3 ear=mix(vec3(.36,.29,.13),vec3(.3,.17,.12),step(.5,fract(seed*7.)));
        vec3 dry=vec3(.43,.31,.13)*(.75+.45*look.x);
        leaf=mix(leaf,vec3(.15,.29,.05)*(.8+.4*look.x),season.x*.7);
        leaf=mix(leaf,dry,max(season.y*.72,season.z));
        ear=mix(ear,dry*1.08,max(season.y,season.z));
        ear=mix(ear,vec3(.2,.31,.09),season.x);
        // It is dark down between the blades.
        tint=mix(leaf,ear,look.y*.8)*(.3+.82*t+.1*wind*t);
        // Far off it takes the colour of the ground that goes on behind it.
        tint=mix(tint,mix(vec3(.1,.105,.024),vec3(.13,.095,.035),season.y)*(.8+.4*swath),.75*smoothstep(.4,.95,range/limit)*(1.-season.z));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: output,
  })
  const bloom = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze, walkers, limit: { value: bloomReach } },
    vertexShader: `
      ${breezeGLSL}
      ${leftGLSL}
      ${partGLSL}
      attribute vec4 root, paint;
      attribute vec3 hub;
      attribute float rank;
      uniform vec3 season;
      varying vec3 tint;
      void main(){
        float range=distance(root.xyz,cameraPosition), up=grown(rank,range);
        if(up<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float seed=fract(dot(root.xz,vec2(41.17,29.83))), rot=seed*6.283;
        mat2 axis=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
        // From afar the heads count more than their true size.
        vec3 q=hub+(position-hub)*(1.+.05*max(0.,range-6.));
        vec3 way=parted(root.xz,root.w);
        float t=clamp(hub.y,0.,1.);
        vec3 p=root.xyz;
        p.xz+=axis*q.xz*root.w;
        p.xz+=(vec2(.3,.13)*(gust(root.xz)+.35)*root.w+way.xy)*t*t;
        p.y+=q.y*root.w*up*way.z;
        vec3 c=paint.rgb;
        if(paint.a>.5)c*=seed<.62?vec3(.17,.12,.6):seed<.86?vec3(.5,.16,.42):vec3(.74,.7,.74);
        else {
          bool stalk=paint.g>1.5*paint.r&&paint.g>paint.b*1.5;
          if(stalk)c=mix(c,vec3(.3,.2,.08),max(.6*season.y,season.z));
          else c=mix(c,vec3(.13,.075,.03),season.z);
        }
        tint=c*(.45+.6*t)*(.9+.2*seed);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: output,
  })
  const { attributes, full, simple } = tuft(small)
  const plots = new Map(), low = new Map()
  const forward = new T.Vector3(), here = { x: Infinity, z: Infinity }
  let fresh = true, packed = '', waiting = []

  function plant(plot, index) {
    const geometry = new T.InstancedBufferGeometry()
    for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute)
    geometry.setAttribute('root', plot.root)
    geometry.setAttribute('rank', plot.rank)
    geometry.setIndex(index)
    geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity)
    const mesh = new T.Mesh(geometry, grass)
    mesh.name = 'field'
    mesh.matrixAutoUpdate = mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  // The shared programs need something to draw before the first plot is there.
  plant({ root: new T.InstancedBufferAttribute(new Float32Array(4), 4), rank: new T.InstancedBufferAttribute(new Float32Array(1), 1) }, full).geometry.instanceCount = 0

  const shorten = (rows, x, z, r) => {
    let any = false
    for (let k = 0; k < rows.length; k += 4) if (hypot(rows[k] - x, rows[k + 2] - z) < r && rows[k + 3] > .05) {
      rows[k + 3] = .05
      any = true
    }
    return any
  }
  function make(i, j) {
    const { tufts, blooms } = plan.plot(i, j), count = tufts.length / 5, plot = { i, j, count, blooms, near: null, far: null }
    plots.set(plotKey(i, j), plot)
    if (blooms.length) fresh = true
    if (!count) return
    const root = new Float32Array(count * 4), rank = new Float32Array(count)
    for (let n = 0; n < count; n++) {
      root.set(tufts.subarray(5 * n, 5 * n + 4), 4 * n)
      rank[n] = tufts[5 * n + 4]
    }
    for (const spot of low.get(plotKey(i, j)) ?? []) shorten(root, ...spot)
    plot.root = new T.InstancedBufferAttribute(root, 4)
    plot.rank = new T.InstancedBufferAttribute(rank, 1)
  }
  function drop(key, plot) {
    for (const mesh of [plot.near, plot.far]) if (mesh) {
      scene.remove(mesh)
      mesh.geometry.dispose()
    }
    plots.delete(key)
  }
  // Keeps the grass short round something small on the ground.
  function part(x, z, r) {
    for (const [i, j] of new Map([[x - r, z - r], [x - r, z + r], [x + r, z - r], [x + r, z + r]].map(p => plotOf(...p)).map(p => [plotKey(...p), p])).values()) {
      const key = plotKey(i, j), root = plots.get(key)?.root
      if (!low.has(key)) low.set(key, [])
      low.get(key).push([x, z, r])
      if (root && shorten(root.array, x, z, r)) root.needsUpdate = true
    }
  }

  // New plots come one at a time, the nearest first. After a jump those close by are needed at once.
  function tend(x, z) {
    const jumped = hypot(x - here.x, z - here.z) > side * 1.5
    if (jumped || waiting.length === 0 && hypot(x - here.x, z - here.z) > 4) {
      here.x = x
      here.z = z
      const [a, b] = plotOf(x, z), r = ceil(reach / side) + 1
      waiting = []
      for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j++)
        if (!plots.has(plotKey(i, j)) && plotGap(i, j, x, z) < reach + 6) waiting.push([i, j, plotGap(i, j, x, z)])
      waiting.sort((a, b) => b[2] - a[2])
      for (const [key, plot] of plots) if (plotGap(plot.i, plot.j, x, z) > reach * 1.8) drop(key, plot)
    }
    const until = performance.now() + 2
    while (waiting.length && (jumped && waiting.at(-1)[2] < 26 || performance.now() < until)) make(...waiting.pop())
  }

  // One batch for each kind of flower and each distance, filled again after a few steps.
  const beds = flowers.map(name => [true, false].map(close => {
    const mesh = new T.Mesh(flowerShape(name, close), bloom)
    mesh.name = name
    mesh.matrixAutoUpdate = mesh.frustumCulled = mesh.visible = false
    scene.add(mesh)
    return { mesh, rows: [] }
  }))
  function pack(x, z, time) {
    for (const pair of beds) for (const bed of pair) bed.rows.length = 0
    for (const plot of plots.values()) {
      if (!plot.blooms.length || plotGap(plot.i, plot.j, x, z) > bloomReach + 3) continue
      const rows = plot.blooms
      for (let k = 0; k < rows.length; k += 5) {
        const share = blooming[flowers[rows[k + 4]]][time], d = hypot(rows[k] - x, rows[k + 2] - z), seed = (rows[k] * 7.13 + rows[k + 2] * 3.71) % 1, rank = seed < 0 ? seed + 1 : seed
        if (rank >= share || rank / share > left(max(0, d - 3) / bloomReach)) continue
        beds[rows[k + 4]][d < rich ? 0 : 1].rows.push(rows[k], rows[k + 1], rows[k + 2], rows[k + 3], rank / share)
      }
    }
    for (const pair of beds) for (const { mesh, rows } of pair) {
      const { geometry } = mesh, count = rows.length / 5
      mesh.visible = count > 0
      if (!count) continue
      if (!geometry.attributes.root || geometry.attributes.root.count < count) {
        if (geometry.attributes.root) geometry.dispose()
        const room = max(64, floor(count * 1.6))
        geometry.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(4 * room), 4).setUsage(T.DynamicDrawUsage))
        geometry.setAttribute('rank', new T.InstancedBufferAttribute(new Float32Array(room), 1).setUsage(T.DynamicDrawUsage))
      }
      const { root, rank } = geometry.attributes
      for (let n = 0; n < count; n++) {
        for (let c = 0; c < 4; c++) root.array[4 * n + c] = rows[5 * n + c]
        rank.array[n] = rows[5 * n + 4]
      }
      root.needsUpdate = rank.needsUpdate = true
      geometry.instanceCount = count
    }
  }

  function draw(camera, people = []) {
    const { x, y, z } = camera.position
    for (let i = 0; i < mostWalkers; i++) people[i] ? walkers.value[i].set(people[i].x, people[i].z, 1) : walkers.value[i].set(0, 0, 0)
    tend(x, z)
    const slope = viewSlope(camera, forward), winter = season.value.z > .5
    for (const plot of plots.values()) {
      if (!plot.count) continue
      const gap = plotGap(plot.i, plot.j, x, z), up = max(0, y - 2 - plot.root.array[1])
      const range = hypot(gap, up), shown = range < reach && !outsideView((plot.i + .5) * side - x, (plot.j + .5) * side - z, forward, slope, 12.5 * hypot(1, slope))
      let count = 0
      if (shown) {
        const keep = winter ? .09 : left(range / reach), { array } = plot.rank
        let a = 0, b = plot.count
        while (a < b) {
          const m = a + b >> 1
          if (array[m] < keep) a = m + 1
          else b = m
        }
        count = a
      }
      const close = range < reach * .3
      if (count && close) plot.near ??= plant(plot, full)
      if (count && !close) plot.far ??= plant(plot, winter ? full : simple)
      for (const [mesh, on] of [[plot.near, close], [plot.far, !close]]) if (mesh) {
        mesh.visible = on && count > 0
        mesh.geometry.instanceCount = count
      }
    }
    const time = winter ? 3 : season.value.y > .5 ? 2 : season.value.x > .5 ? 0 : 1, now = `${floor(x / 3)} ${floor(z / 3)} ${time}`
    if (fresh && !waiting.length || now !== packed) {
      pack(x, z, time)
      packed = now
      fresh = false
    }
  }
  // Flowers that are open now, for the butterflies and the bees.
  function heads(x, z, r, time) {
    const found = []
    for (const plot of plots.values()) if (plotGap(plot.i, plot.j, x, z) < r) for (let k = 0, rows = plot.blooms; k < rows.length; k += 5) {
      const name = flowers[rows[k + 4]], seed = (rows[k] * 7.13 + rows[k + 2] * 3.71) % 1
      if ((seed < 0 ? seed + 1 : seed) < blooming[name][time] && hypot(rows[k] - x, rows[k + 2] - z) < r) found.push({ kind: name, x: rows[k], y: rows[k + 1], z: rows[k + 2], size: rows[k + 3] })
    }
    return found
  }
  return { draw, part, heads, plots, most: tuftsPerPlot }
}
