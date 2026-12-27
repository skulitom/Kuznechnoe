import * as T from 'three'
import { outcropStones, rubbleSize, stoneLook } from './outcropStones.js'
import { boundInstances } from './spatialBatches.js'
import { natural, quarried } from './cragField.js'
import { rockCrusts } from './knollGround.js'

// Shared between cut faces, loose blocks and the natural ground. Project
// in metres so the grain continues around a corner without a UV seam.
// Rock takes the most work after the ground itself. It is drawn just before that, so whatever
// stands in front has already hidden the rest of it.
export const rockOrder = 45
export function minerals(s, assets) {
  for (const [name, tex] of Object.entries({
    fracture: assets.rock_pitted_mossy,
    crust: assets.lichen_rock,
    fragments: assets.rocky_gravel,
    bumpStone: assets.rock_pitted_mossy_n,
  }))
    s.uniforms[name] = { value: tex }
  const common = 'varying vec3 rockP, rockN;\n'
  s.vertexShader = common + s.vertexShader
  s.fragmentShader =
    common +
    `
    // Grain, cracks and fine relief fade out by this distance in metres. Rock that is only
    // drawn beyond it (FAR) leaves out the dozen texture reads they need.
    #ifndef FADE
    #define FADE 64.
    #endif
    uniform sampler2D fracture,crust,fragments,bumpStone;
    // The three sides laid over each other, for a point that moves by dx and dy from one pixel
    // to the next. There are a dozen layers of these in a rock and most of it faces one or two
    // sides, so a side that hardly counts is not read.
    vec3 planeMix(sampler2D tex,vec3 p,vec3 w,vec3 dx,vec3 dy){
      vec3 sum=vec3(0.);
      w=max(w-.03,0.);
      w/=max(.001,w.x+w.y+w.z);
      if(w.x>0.)sum+=textureGrad(tex,p.yz,dx.yz,dy.yz).rgb*w.x;
      if(w.y>0.)sum+=textureGrad(tex,p.xz,dx.xz,dy.xz).rgb*w.y;
      if(w.z>0.)sum+=textureGrad(tex,p.xy,dx.xy,dy.xy).rgb*w.z;
      return sum;
    }
    vec3 planeMix(sampler2D tex,vec3 p,vec3 w){
      #ifdef FAR
      // One reading from the side the face is turned to most.
      return texture2D(tex,w.x>max(w.y,w.z)?p.yz:w.y>w.z?p.xz:p.xy).rgb;
      #else
      return planeMix(tex,p,w,dFdx(p),dFdy(p));
      #endif
    }
    vec3 granite(vec3 p, vec3 n,float fresh,float winter,float dist){
      vec3 w=n*n;
      w=w*w;
      w/=max(.001,w.x+w.y+w.z);
      vec3 q=p+vec3(.12*p.y,.24*p.z-.29*p.x,.06*p.x);
      float body=planeMix(fracture,q*.119,w).g;
      vec3 stain=planeMix(crust,q*.31,w);
      float grain=planeMix(fragments,q*.43,w).g;
      float coarse=.41*body+.59*stain.g;
      float pink=smoothstep(.28,.51,coarse+.13*(grain-.3));
      vec3 matrix=mix(vec3(.19,.188,.185),vec3(.34,.243,.201),pink);
      matrix=mix(matrix,vec3(.315,.302,.302),fresh*.72);
      float cleft=smoothstep(.285,.548,body);
      float vein=smoothstep(.66,.81,body+.28*(grain-.27));
      matrix=mix(matrix,vec3(.526,.503,.485),vein*.32);
      matrix*=.52+.37*cleft+.87*(body-.43);
      #ifndef FAR
      // Seams follow the same slightly tilted joint planes across adjoining
      // blocks. Increase the contrast only at visible grain sizes.
      vec3 px=dFdx(p),py=dFdy(p),qx=dFdx(q),qy=dFdy(q);
      float micro=0.,scale=1.-smoothstep(9.,FADE,dist);
      if(scale>0.){
        micro=planeMix(fracture,q*.67,w,qx*.67,qy*.67).g;
        vec2 bump=planeMix(bumpStone,q*.356,w,qx*.356,qy*.356).xy-.5;
        float joint=abs(fract(q.y*.58+body*.24+.07*micro)-.5);
        float split=1.-smoothstep(.001,.015,joint);
        matrix*=clamp(1.+scale*(1.17*bump.x-.87*bump.y+.84*(micro-.57)-.59*split),.32,1.51);
      }
      #endif
      matrix*=mix(vec3(1.),vec3(.898,.964,1.05),fresh);
      #ifndef FAR
      float rim=smoothstep(.58,.79,micro+grain*.32);
      matrix+=vec3(.055,.051,.047)*rim*scale;
      #endif
      // Dark mica and small, light quartz and feldspar inclusions.
      matrix*=clamp(.69+1.18*grain,.42,1.6);
      #ifndef FAR
      if(dist<37.){
        float crystal=planeMix(fragments,p*1.81,w,px*1.81,py*1.81).g;
        float salt=smoothstep(.38,.575,crystal);
        float pepper=1.-smoothstep(.105,.231,crystal);
        matrix*=1.+(1.-smoothstep(4.,37.,dist))*(salt*.79-pepper*.78);
      }
      #endif
      float growth=(1.-fresh)*smoothstep(.29,.46,stain.g+max(n.y,0.)*.072);
      matrix=mix(matrix,vec3(.86,.9,.6)*stain.g*stain.g,growth*.92);
      matrix*=.63+1.29*stain.g;
      float snow=smoothstep(.27,.825,n.y+.68*(grain-.29)+.68*(stain.g-.28))*winter;
      return mix(matrix,vec3(.73,.78,.853)*(.73+.87*grain),snow);
    }
  ` +
    s.fragmentShader
}

// Relief finer than the triangles, on a stone with the given world normal.
export const bumped = (n) => `{
        float away=vViewPosition.z;
        vec3 w=${n}*${n}; w=w*w; w/=max(.001,w.x+w.y+w.z);
        vec3 bump=planeMix(bumpStone,rockP*.41,w)-.5;
        #ifndef FAR
        vec3 px=dFdx(rockP)*1.63,py=dFdy(rockP)*1.63;
        if(away<min(60.,FADE)) bump=bump*1.15+(planeMix(bumpStone,rockP*1.63+.3,w,px,py)-.5)*.8*(1.-smoothstep(25.,min(60.,FADE),away));
        #endif
        bump*=1.-smoothstep(60.,260.,away)*.6;
        bump-=${n}*dot(bump,${n});
        normal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz);
      }`

// Stones know the height of the water beside them. It travels behind the comma of their
// shape: nothing there means dry land, otherwise -3 to 3 m from the middle of the stone.
export const packWater = (shape, above) => shape + (above > -3 && above < 3 ? .02 + .46 * (above + 3) / 6 : 0)
const unpackWater = `
      float behind=fract(instanceColor.b+.001)-.001;
      overWater=behind<.01?99.:rockP.y-instanceMatrix[3].y-((behind-.02)/.46*6.-3.);`

export const weathering = rockCrusts + `
  // Rock within reach of the waves is dark and wet, and algae and moss grow on it. Soles find
  // no hold there, see dampness() in tread.js. `+"`above`"+` is the height over the water in metres.
  vec3 slimed(vec3 rock,float above,float grain,float fine,float snow){
    float reach=above+.9*(grain-.3);
    float film=(1.-smoothstep(.12,.72,reach))*(1.-snow);
    rock*=mix(vec3(1.),vec3(.47,.5,.47),film);
    float growth=(1.-smoothstep(.45,1.15,reach))*smoothstep(-.35,-.05,above)*smoothstep(.2,.42,fine+.5*(grain-.3)+.2*film)*(1.-.9*snow);
    return mix(rock,mix(vec3(.036,.052,.014),vec3(.118,.152,.036),smoothstep(.15,.5,fine))*(.55+1.2*grain),.82*growth);
  }
  // Colour shared by cliffs and loose stones: sheltered moss, pale lichen, seepage
  // below the joints and rust or dust in the workings.
  vec3 weathered(vec3 rock,float hue,vec3 p,vec3 n,float cut,float along,float ledge,float low,vec3 season,float dist){
    vec3 w=n*n; w=w*w; w/=max(.001,w.x+w.y+w.z);
    float cloud=planeMix(crust,p*.083,w).g;
    float fleck=planeMix(fragments,p*.61,w).g;
    float soft=planeMix(crust,p*.94+3.,w).g;
    float streak=texture2D(crust,vec2(along*.19,p.y*.0135)).g;
    float thin=texture2D(fragments,vec2(along*.47+.2,p.y*.021)).g;
    float side=1.-smoothstep(.25,.62,n.y);
    // Black seepage on natural faces, rust and lime in the quarry.
    float seep=smoothstep(.36,.52,streak+.24*(thin-.27)+.1*(cloud-.35))*side;
    rock=mix(rock,rock*mix(vec3(.38,.385,.4),vec3(1.04,.79,.6),cut),seep*mix(.82,.5,cut));
    // Red-pink granite lies beside dark grey gneiss, often block by block.
    float zone=texture2D(crust,p.xz*.011+p.y*.004).g;
    float kind=.42*fract(hue*13.7)+2.6*(zone-.35)+.7*(cloud-.35)+mix(.6,.4,cut);
    rock*=mix(vec3(1.2,.87,.77),mix(vec3(1.01,.98,.95),vec3(.76,.78,.8),smoothstep(.5,.82,kind)),smoothstep(.1,.45,kind));
    // Long exposed rock pales to a pinkish grey, as on the bank above Gagarina.
    rock=mix(mix(vec3(1.05,.995,.955)*dot(rock,vec3(.3,.55,.15)),rock,.62)*1.3,rock,cut);
    // The granite of Lovers' Rock is a paler grey than the rest.
    float grey=1.-smoothstep(95.,120.,distance(p.xz,vec2(733.,485.)));
    rock=mix(rock,vec3(1.03,1.,.955)*dot(rock,vec3(.3,.55,.15))*1.16,.78*grey);
    // Lichen has long covered whatever the quarry did not touch, first as a grey film.
    float wild=1.-smoothstep(0.,.15,cut);
    rock*=mix(vec3(1.),mix(vec3(.79,.86,.98),vec3(1.13,1.15,1.15),smoothstep(-.07,.15,soft-.22)),.7*wild*(1.-.6*grey));
    #ifndef FAR
    // Hairline cracks wander across the blocks.
    vec3 px=dFdx(p)*.23,py=dFdy(p)*.23;
    if(dist<min(60.,FADE)){
      float trace=abs(planeMix(crust,p*.23+.4,w,px,py).r-.36);
      rock*=1.-.5*(1.-smoothstep(.002,.012,trace))*(1.-smoothstep(12.,min(60.,FADE),dist));
    }
    #endif
    float pale=(1.-cut)*(.45+.55*side)*smoothstep(.36,.5,soft+.35*(cloud-.35))*(1.-seep);
    rock=mix(rock,vec3(.4,.425,.375)*(.55+1.3*fleck),pale*.5);
    #ifndef FAR
    // Its crusts show from near by, those of a finger's breadth only close up.
    float crust1=(1.-smoothstep(.25,.6,cut))*(1.-smoothstep(9.,24.,dist))*(1.-seep);
    if(crust1>0.){
      vec3 a=abs(n);
      vec2 q=a.y>.62?p.xz:a.x>a.z?p.zy:p.xy;
      q+=.16*(texture2D(crust,q*1.3).rg-.22);
      rock=crusted(rock,q*3.3,soft-.22,crust1,false);
      if(dist<12.)rock=crusted(rock,mat2(.8,.6,-.6,.8)*q*7.9+31.,.7*(soft-.22),crust1*(1.-smoothstep(4.,12.,dist)),true);
    }
    #endif
    // Most boulders in the woods wear a cap of golden moss, some hardly any.
    float cap=wild*smoothstep(.5,.85,n.y)*(.25+.75*fract(hue*37.7));
    float damp=clamp(.55*ledge+.85*low+.5*smoothstep(.1,.8,n.y)+.62*cap-.12*n.x-.1*n.z,0.,1.4);
    float moss=(1.-.93*cut)*smoothstep(.42,.64,damp*.62+.9*(cloud-.2)+.34*(fleck-.27));
    vec3 green=mix(vec3(.05,.074,.021),vec3(.16,.185,.052),smoothstep(.2,.55,soft+.5*(fleck-.27)));
    green=mix(green,mix(vec3(.07,.07,.016),vec3(.29,.27,.075),soft*1.9),.8*cap);
    green=mix(green,green*vec3(1.35,1.02,.8),season.y*.7)*(.62+1.4*fleck);
    rock=mix(rock,green,moss*(1.-.9*season.z*smoothstep(.2,.6,n.y)));
    // Rock flour settles on flat ledges and along the foot of the working faces.
    float flour=cut*max(smoothstep(.45,.85,n.y),low*.8)*smoothstep(.2,.5,cloud+fleck*.4);
    rock=mix(rock,vec3(.4,.365,.33)*(.6+1.35*fleck),flour*.75*(1.-season.z));
    // The colours above also tint the snow, so lay it again. Sheer faces stay bare.
    float drift=smoothstep(.34,.76,n.y+.5*(fleck-.27)+.45*(cloud-.33)-.2*seep)*season.z;
    rock=mix(rock,vec3(.73,.79,.86)*(.76+.8*fleck),drift*.97);
    return rock;
  }
`

// A stone bounded by a few random planes. Ice rounded the older boulders, so their
// planes blend. Blasted blocks keep sharp edges. Heights run from a buried skirt at
// -1.85 to a crown near 1, and the widest part is one unit from the axis.
function stone(seed, sharp) {
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const planes = []
  const cut = (turn, lift, d) => planes.push([Math.cos(lift) * Math.cos(turn), Math.sin(lift), Math.cos(lift) * Math.sin(turn), d])
  const sides = sharp ? 5 : 6, start = 6.28 * rand()
  for (let i = 0; i < sides; i++)
    cut(start + ((i + 0.55 * (rand() - 0.5)) * 6.283) / sides, (sharp ? 0.34 : 0.3) * (rand() - 0.25), 0.7 + 0.3 * rand())
  cut(6.28 * rand(), 1.5 - 0.24 * rand(), 0.62 + 0.14 * rand())
  for (let i = 0; i < 3; i++) cut(6.28 * rand(), 0.5 + 0.6 * rand(), 0.74 + 0.22 * rand())
  const power = sharp ? 30 : 6
  const reach = (x, y, z) =>
    planes.reduce((sum, [a, b, c, d]) => sum + Math.max(0, (a * x + b * y + c * z) / d) ** power, 1e-9) ** (-1 / power)
  const segments = 12, points = []
  for (const lift of [-0.12, 0.26, 0.62, 1.05])
    for (let i = 0; i < segments; i++) {
      const turn = ((i + (points.length / segments % 2 >= 1 ? 0.5 : 0)) * 6.283185) / segments + (sharp ? 0.2 * (rand() - 0.5) : 0)
      const y = Math.sin(lift), x = Math.cos(lift) * Math.cos(turn), z = Math.cos(lift) * Math.sin(turn)
      const r = Math.min(1.5, reach(x, y, z)) * (1 + (sharp ? 0.05 : 0.07) * (rand() - 0.5))
      points.push([x * r, y * r, z * r])
    }
  points.push([0, reach(0, 1, 0), 0])
  const wide = Math.max(...points.map(([x, , z]) => Math.hypot(x, z))), high = points.at(-1)[1]
  for (const p of points) p.forEach((v, i) => (p[i] = i === 1 ? v / high : v / wide))
  const skirt = points.slice(0, segments).map(([x, , z]) => [x * 0.86, -1.85, z * 0.86])
  const ring = (i) => points.slice(i * segments, (i + 1) * segments)
  return {
    near: stoneMesh([skirt, ring(0), ring(1), ring(2), ring(3)], points.at(-1), 1, sharp ? 0.22 : 0.86),
    far: stoneMesh([skirt, ring(1), ring(3)], points.at(-1), 2),
  }
}

function stoneMesh(rings, crown, step, soft) {
  const segments = rings[0].length, corners = [], faces = []
  for (const ring of rings) for (let i = 0; i < segments; i += step) corners.push(...ring[i])
  corners.push(...crown)
  const n = segments / step, top = rings.length * n
  for (let j = 0; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n)
      if (j === rings.length - 1) faces.push(a, top, b)
      else faces.push(a, a + n, b, b, a + n, b + n)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  // The plain shape keeps its shared corners. Its pixels find the flat of each face themselves.
  if (soft === undefined) return g
  const face = g.toNonIndexed(), smooth = face.attributes.normal.array.slice()
  face.computeVertexNormals()
  const normals = face.attributes.normal.array
  for (let i = 0; i < normals.length; i++) normals[i] += (smooth[i] - normals[i]) * soft
  face.normalizeNormals()
  return face
}

// Small stones never switch to a more detailed copy. Give those same
// nineteen vertices to a low water-worn pebble, a cobble with a high
// back, a flake split along the grain and a block with a sheared corner.
function rubbleShapes() {
  // Each point gives x, z and the height of the upper edge. Pull that
  // edge in towards the crown to round off the shoulders.
  function chip(crown, inset, rim) {
    const skirt = rim.map(([x, z]) => [.83 * x, -1.85, .83 * z])
    const base = rim.map(([x, z]) => [x, .14, z])
    const shoulder = rim.map(([x, z, h]) => [x + (crown[0] - x) * inset, h, z + (crown[2] - z) * inset])
    return stoneMesh([skirt, base, shoulder], crown, 1)
  }
  return together([
    chip([-.08, .69, .09], .39, [
      [.96, .12, .48], [.38, .85, .54], [-.56, .76, .52],
      [-.98, -.03, .47], [-.41, -.82, .5], [.54, -.71, .45],
    ]),
    chip([.25, .98, -.1], .31, [
      [.89, .28, .69], [.36, .92, .77], [-.64, .66, .64],
      [-.92, -.27, .41], [-.42, -.84, .57], [.52, -.79, .8],
    ]),
    chip([-.39, .67, -.04], .13, [
      [.98, -.09, .22], [.21, .56, .39], [-.62, .57, .59],
      [-.89, .14, .66], [-.61, -.53, .61], [.14, -.38, .45],
    ]),
    chip([.36, .96, .24], .11, [
      [.87, .44, .86], [.39, .85, .94], [-.57, .78, .68],
      [-.72, -.58, .3], [.21, -.91, .51], [.82, -.32, .68],
    ]),
  ])
}

// Triangles under each small square of a stone, for walking on it.
function footing(geometry) {
  const v = geometry.attributes.position.array, cells = Array.from({ length: 144 }, () => [])
  const at = (u) => Math.max(0, Math.min(11, Math.floor((u + 1.05) / 0.175)))
  for (let j = 0; j < v.length; j += 9) {
    const x = [v[j], v[j + 3], v[j + 6]], z = [v[j + 2], v[j + 5], v[j + 8]]
    for (let a = at(Math.min(...x)); a <= at(Math.max(...x)); a++)
      for (let b = at(Math.min(...z)); b <= at(Math.max(...z)); b++) cells[a * 12 + b].push(j)
  }
  return (x, z) => cells[at(x) * 12 + at(z)]
}

// The plain shapes share one set of triangles, so stones of every shape can go in one
// draw call. Each stone picks its own corners by the number in its colour.
const pick = (name) => `(kind<.5?${name}:kind<1.5?${name}1:kind<2.5?${name}2:${name}3)`
const variants = 'attribute vec3 position1,position2,position3,normal1,normal2,normal3;\n'

function together(shapes) {
  const geo = new T.BufferGeometry()
  geo.setIndex(shapes[0].index)
  geo.boundingBox = new T.Box3()
  shapes.forEach((far, i) => {
    for (const name of ['position', 'normal']) geo.setAttribute(name + (i || ''), far.attributes[name])
    // The shader selects one of four position attributes per stone.
    far.computeBoundingBox()
    geo.boundingBox.union(far.boundingBox)
  })
  const reach = Math.max(...shapes.map(far => {
    far.computeBoundingSphere()
    return far.boundingSphere.center.length() + far.boundingSphere.radius
  }))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), reach)
  return geo
}

// The 950 m squares are cheap for scattered blocks. A quarry or a
// boulder field can fill one with thousands of stones. Bound each dense
// quadrant separately so a turn can leave the whole slope behind.
const fieldSpan = 950
function stoneGroups(list, rows) {
  if (list.length <= 3200) return [list]
  const parts = [[], [], [], []]
  for (const rock of list) {
    const column = Math.floor(rows[20 * rock + 12] * 2 / fieldSpan) & 1
    const row = Math.floor(rows[20 * rock + 14] * 2 / fieldSpan) & 1
    parts[column + row * 2].push(rock)
  }
  return parts.filter(part => part.length)
}

// The detailed copies stand within this many metres. Small stones have a narrower ring.
const detail = 62, ring = (r) => detail * Math.min(3, 0.45 + 0.4 * r)
export function graniteField(scene, data, H, season, assets, roads, stones, fallen = [], waterline = () => undefined, strewn = outcropStones(data.outcrops, H, roads, waterline)) {
  // Stones close to the walker use the full shape. The shader folds away their
  // plain copies inside the same ring: centre x and z, then the radius.
  const zone = { value: new T.Vector3() }
  const mat = new T.MeshLambertMaterial(), plain = new T.MeshLambertMaterial(), chips = new T.MeshLambertMaterial()
  for (const m of [mat, plain, chips]) m.userData.rock = true
  const surface = (near, far) => (s) => {
    minerals(s, assets)
    s.uniforms.season = season
    s.uniforms.zone = zone
    const common = 'varying vec3 stoneLook; varying float overWater;\n' + (near ? '' : 'varying float soft;\n')
    s.vertexShader =
      common +
      'uniform vec3 zone;\n' +
      (near ? '' : variants) +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          near ? '#include <beginnormal_vertex>' : `float kind=instanceColor.b; vec3 objectNormal=${pick('normal')}; soft=kind<1.5?.7:.22;`,
        )
        .replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=${near ? 'position' : pick('position')};
      rockP=(instanceMatrix*vec4(transformed,1.)).xyz;
      rockN=inverseTransformDirection(transformedNormal,viewMatrix);
      stoneLook=vec3(instanceColor.r,instanceColor.g,transformed.y);${unpackWater}
      ${!far ? '' : `// Close to the walker the detailed copy stands in.
      float reach=length(instanceMatrix[0].xz);
      if(distance(instanceMatrix[3].xz,zone.xy)<zone.z*min(3.,.45+.4*reach))
        transformed=vec3(0.,-1.85,0.);`}
    `,
      )
    s.fragmentShader =
      `#define FADE ${ring(rubbleSize).toFixed(1)}\n` + (far ? '#define FAR\n' : '') +
      common +
      'uniform vec3 season;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      vec3 stoneN=normalize(rockN);
      ${near ? '' : 'stoneN=normalize(mix(normalize(cross(dFdx(rockP),dFdy(rockP))),stoneN,soft));'}
      float dist=vViewPosition.z;
      vec3 stone=granite(rockP,stoneN,stoneLook.r*.8,season.z,dist);
      float wander=texture2D(fragments,rockP.xz*.7+rockP.y*.31).g;
      // Soil, needles and moss gather where the stone enters the ground.
      float low=1.-smoothstep(.2,.62,stoneLook.z+.5*(wander-.3));
      stone=weathered(stone,stoneLook.g,rockP,stoneN,stoneLook.r,rockP.x*.7-rockP.z*.7,0.,low,season,dist);
      stone*=.55+.45*smoothstep(.12,.5,stoneLook.z+.3*(wander-.3));
      if(overWater<2.) stone=slimed(stone,overWater,wander,texture2D(crust,rockP.xz*.9+rockP.y*vec2(.63,.71)).g,season.z);
      diffuseColor.rgb=stone*stoneLook.g;
    `,
        )
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${near ? '' : 'normal=normalize((viewMatrix*vec4(stoneN,0.)).xyz);'}\n${bumped('stoneN')}`)
        .replace('void main() {', weathering + 'void main() {')
  }
  mat.onBeforeCompile = surface(true)
  plain.onBeforeCompile = surface(false, true)
  chips.onBeforeCompile = surface(false, false)
  mat.customProgramCacheKey = () => 'stone'
  plain.customProgramCacheKey = () => 'plain stone'
  chips.customProgramCacheKey = () => 'rubble'
  const shapes = [stone(1489), stone(80534), stone(34498, true), stone(907, true)]
  const plainShapes = together(shapes.map(shape => shape.far)), fragments = rubbleShapes()
  const depth = new T.MeshDepthMaterial()
  depth.onBeforeCompile = (s) => {
    s.vertexShader = variants + s.vertexShader.replace(
      '#include <begin_vertex>', `float kind=instanceColor.b; vec3 transformed=${pick('position')};`)
  }
  const footings = shapes.map(({ near }) => footing(near))
  // Counts the searches, so that a stone in several squares is found once in each.
  let visit = 0
  const groups = new Map(),
    bins = new Map(),
    rubble = new Map()
  const key = (x, z) => Math.floor(x / 12) * 1024 + Math.floor(z / 12)
  function put(map, k, stone) {
    const list = map.get(k)
    if (list) list.push(stone)
    else map.set(k, [stone])
  }
  let seed = 151
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // A broken block on the approach, stepped faces on the scarp, and
  // shallow slabs along the crowns. Use the same triangles for walking.
  const slabs = [
    [1805.2, 258.1, -0.34, 1.62, 1.12, 1.72],
    [1805.8, 259.4, 0.67, 0.86, 0.56, 0.7],
    [1806.7, 258.8, 0.2, 0.61, 0.49, 0.48],
    [1780, 439, -0.76, 6.3, 2.73, 2.55],
    [1781, 448, -0.81, 5.45, 2.85, 2.67],
    [1803, 454, -0.41, 5.68, 2.35, 3.14],
    [1809, 455, -0.17, 7.65, 4.15, 3.3],
    [1819, 459, -0.35, 6.16, 2.73, 2.83],
    [1829, 460, 0.05, 5.9, 3.54, 1.89],
    [1557, 423.6, -0.47, 2.6, 2.15, 0.81],
    [1561.1, 408.9, -0.59, 2.93, 2.32, 0.96],
    [1631.2, 591.2, 0.17, 1.75, 0.91, 0.54],
    [1629, 592.9, -0.25, 1.76, 1.31, 0.94],
    [1632.6, 595.5, 0.46, 1.74, 1.72, 1.35],
    [1630.5, 598, 0.13, 2.84, 1.78, 1.52],
    [1635.8, 597, -0.41, 1.42, 1.3, 0.93],
  ]
  // A stone is a row of twenty numbers, see outcropStones.js, and goes by the number of its row. There are over a hundred
  // thousand of them, and it took longer to make an object with a matrix for each than to do all the rest. Those that somebody
  // may stand on come first. The small ones fill the rows from the end, and are let go once they are in their meshes.
  const count = stones.length + fallen.length + slabs.length + strewn.length / 20, radii = []
  let rows = new Float64Array(20 * count), large = 0, end = count
  function place(row, from = 0) {
    const r = Math.hypot(row[from], row[from + 2]), x = row[from + 12], z = row[from + 14]
    const rock = r < rubbleSize ? --end : large++
    for (let k = 0; k < 20; k++) rows[20 * rock + k] = row[from + k]
    if (r < rubbleSize) {
      put(rubble, Math.floor(x / 300) + 32 * Math.floor(z / 300), rock)
      return
    }
    radii.push(r)
    put(groups, Math.floor(x / fieldSpan) + 20 * Math.floor(z / fieldSpan), rock)
    const reach = r + Math.hypot(row[from + 8], row[from + 10])
    for (let i = Math.floor((x - reach) / 12); i <= Math.floor((x + reach) / 12); i++)
      for (let j = Math.floor((z - reach) / 12); j <= Math.floor((z + reach) / 12); j++) put(bins, i * 1024 + j, rock)
  }
  const add = (matrix, cut = 0) => place([...matrix, cut, ...stoneLook(matrix, cut, rand, waterline)])
  // Makes a stone the copy number i of a mesh.
  function copy(mesh, i, rock, shape = rows[20 * rock + 17]) {
    const matrices = mesh.instanceMatrix.array, looks = mesh.instanceColor.array, at = 20 * rock
    for (let k = 0; k < 16; k++) matrices[16 * i + k] = rows[at + k]
    looks[3 * i] = rows[at + 16]
    looks[3 * i + 1] = rows[at + 18]
    looks[3 * i + 2] = packWater(shape, rows[at + 19])
  }
  function makeRoom(mesh, copies) {
    mesh.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(copies * 16), 16)
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(copies * 3), 3)
  }
  for (const [matrix] of stones) add(matrix.elements)
  // Blocks below the cliffs and benches lean with the slope of the scree.
  for (const { x, z, r, spin, flat, deep, cut, y = H(x, z) } of fallen) {
    const c = Math.cos(spin), s = Math.sin(spin), b = r * deep, h = r * flat
    const dx = (H(x + r, z) - H(x - r, z)) / (2 * r), dz = (H(x, z + r) - H(x, z - r)) / (2 * r)
    add([
      c * r, 0.6 * r * (c * dx + s * dz), s * r, 0, 0, h, 0, 0,
      -s * b, 0.6 * b * (-s * dx + c * dz), c * b, 0, x, y - (cut ? 0.2 : 0.34) * h, z, 1], cut)
  }
  for (let i = 0; i < strewn.length; i += 20) place(strewn, i)
  seed = 9842
  for (const [x, z, yaw, length, width, rise] of slabs) {
    if (roads.blocked(x, z, null, length + 0.4)) continue
    const slab = new T.Matrix4().makeRotationY(yaw)
    slab.scale(new T.Vector3(length, rise, width))
    slab.setPosition(x, H(x, z) - 0.18 * rise, z)
    add(slab.elements)
  }
  // Divide crowded fields into smaller draws, but keep the original field's
  // distance switch. The same stones must be present at every zoom level.
  const stoneSphere = new T.Sphere(), transform = new T.Matrix4()
  function divide(list, shape, size) {
    const sphere = new T.Sphere(), parts = new Map()
    for (const rock of list) {
      const at = 20 * rock
      // Match InstancedMesh's Float32 positions and original union order.
      for (let k = 0; k < 16; k++) transform.elements[k] = Math.fround(rows[at + k])
      sphere.union(stoneSphere.copy(shape.boundingSphere).applyMatrix4(transform))
      put(parts, Math.floor(rows[at + 12] / size) + 128 * Math.floor(rows[at + 14] / size), rock)
    }
    return { sphere, parts }
  }
  function field(list, small, range) {
    // With their number given here, every copy would first get a matrix that is thrown away.
    const mesh = new T.InstancedMesh(small ? fragments : plainShapes, small ? chips : plain, 0)
    mesh.count = list.length
    makeRoom(mesh, list.length)
    mesh.renderOrder = rockOrder
    list.forEach((rock, i) => copy(mesh, i, rock))
    boundInstances(mesh)
    if (!small) {
      mesh.castShadow = true
      mesh.customDepthMaterial = depth
      const { center, radius } = range.sphere ?? mesh.boundingSphere, total = list.length
      const { left, right, back, front } = range
      mesh.onBeforeRender = (renderer, _, camera) => {
        const { x, z } = camera.position
        const dx = Math.max(0, left - x, x - right), dz = Math.max(0, back - z, z - front)
        const depth = Math.max(Math.hypot(dx, dz), center.distanceTo(camera.position) - radius) / camera.projectionMatrix.elements[5]
        // Radius in metres of a stone about a pixel and a half wide.
        const limit = 1.6 * depth / Math.max(renderer.software ? 320 : 850, renderer.domElement.height)
        let low = 0, high = total
        while (low < high) {
          const middle = (low + high) >> 1
          if (radii[list[middle]] > limit) low = middle + 1
          else high = middle
        }
        mesh.count = low
      }
      mesh.onBeforeShadow = () => (mesh.count = total)
    }
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  for (const group of groups.values()) for (const list of stoneGroups(group, rows)) {
    // Largest first, so every part still draws just a prefix.
    list.sort((a, b) => radii[b] - radii[a])
    let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity
    for (const rock of list) {
      const x = rows[20 * rock + 12], z = rows[20 * rock + 14]
      left = Math.min(left, x); right = Math.max(right, x)
      back = Math.min(back, z); front = Math.max(front, z)
    }
    const range = { left, right, back, front }
    if (list.length < 1000) field(list, false, range)
    else {
      const { sphere, parts } = divide(list, plainShapes, fieldSpan / 4)
      range.sphere = sphere
      for (const part of parts.values()) field(part, false, range)
    }
  }

  const loose = []
  for (const list of rubble.values()) {
    if (list.length < 1500) {
      const mesh = field(list, true)
      loose.push({ sphere: mesh.boundingSphere, meshes: [mesh] })
      continue
    }
    const { sphere, parts } = divide(list, fragments, 100)
    loose.push({ sphere, meshes: Array.from(parts.values(), part => field(part, true)) })
  }
  // The small stones are drawn from copies and nobody walks on them.
  rubble.clear()
  rows = rows.slice(0, 20 * large)
  const seen = new Uint32Array(large), inverses = new Array(large)
  // The plain copies cast the shadows, so these can change without a new shadow map.
  const close = shapes.map(({ near }) => {
    const mesh = new T.InstancedMesh(near, mat, 256)
    mesh.renderOrder = rockOrder
    mesh.setColorAt(0, new T.Color())
    mesh.count = 0
    mesh.receiveShadow = true
    mesh.boundingSphere = new T.Sphere()
    scene.add(mesh)
    return mesh
  })
  function focus(x, z) {
    if (Math.hypot(x - zone.value.x, z - zone.value.y) < 9 && zone.value.z) return
    zone.value.set(x, z, detail)
    visit++
    const found = shapes.map(() => [])
    const span = Math.ceil((detail * 3) / 12)
    const u = Math.floor(x / 12), v = Math.floor(z / 12)
    for (let i = u - span; i <= u + span; i++)
      for (let j = v - span; j <= v + span; j++)
        for (const rock of bins.get(i * 1024 + j) ?? []) {
          if (seen[rock] === visit) continue
          seen[rock] = visit
          const at = 20 * rock
          if (Math.hypot(rows[at + 12] - x, rows[at + 14] - z) < ring(radii[rock])) found[rows[at + 17]].push(rock)
        }
    close.forEach((mesh, i) => {
      const list = found[i]
      if (list.length > mesh.instanceMatrix.count) {
        mesh.instanceMatrix.dispose?.()
        mesh.instanceColor.dispose?.()
        makeRoom(mesh, Math.ceil(list.length * 1.4))
      }
      list.forEach((rock, k) => copy(mesh, k, rock, 1))
      mesh.count = list.length
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
      mesh.boundingSphere.center.set(x, H(x, z), z)
      mesh.boundingSphere.radius = detail * 3 + 40
    })
  }
  // The instances have a vertical Y axis, even on a slope. Intersect
  // their actual triangles in local XZ instead of an enclosing sphere.
  const local = new T.Vector3()
  const floor = (x, z, ground) => {
    const nearby = bins.get(key(x, z))
    if (!nearby) return ground
    for (const rock of nearby) {
      const at = 20 * rock, high = rows[at + 5], shape = rows[at + 17]
      if (high < 0.16) continue
      // Hardly anybody comes near most of the stones, so only the others are ever turned round.
      inverses[rock] ??= new T.Matrix4().fromArray(rows, at).invert()
      local.set(x, 0, z).applyMatrix4(inverses[rock])
      if (Math.abs(local.x) > 1.02 || Math.abs(local.z) > 1.02) continue
      const v = shapes[shape].near.attributes.position.array
      for (const j of footings[shape](local.x, local.z)) {
        const u = local.x - v[j],
          w = local.z - v[j + 2]
        const ax = v[j + 3] - v[j],
          az = v[j + 5] - v[j + 2],
          bx = v[j + 6] - v[j],
          bz = v[j + 8] - v[j + 2]
        const det = ax * bz - az * bx
        if (Math.abs(det) < 1e-8) continue
        const a = (u * bz - w * bx) / det,
          b = (w * ax - u * az) / det
        if (a < 0 || b < 0 || a + b > 1) continue
        const top = v[j + 1] * (1 - a - b) + a * v[j + 4] + b * v[j + 7]
        ground = Math.max(ground, (top - local.y) * high)
      }
    }
    return ground
  }
  floor.near = (x, z) => bins.has(key(x, z))
  // The same triangles for hands, see climb.js.
  floor.faces = (x0, y0, z0, x1, y1, z1, add) => {
    visit++
    const c = new Float64Array(9)
    for (let i = Math.floor(x0 / 12); i <= Math.floor(x1 / 12); i++) for (let j = Math.floor(z0 / 12); j <= Math.floor(z1 / 12); j++)
      for (const rock of bins.get(i * 1024 + j) ?? []) {
        const e = rows.subarray(20 * rock)
        if (seen[rock] === visit || e[5] < 0.16) continue
        seen[rock] = visit
        const reach = radii[rock] + Math.hypot(e[8], e[10])
        if (e[12] + reach < x0 || e[12] - reach > x1 || e[14] + reach < z0 || e[14] - reach > z1) continue
        if (e[13] + e[5] + Math.abs(e[1]) + Math.abs(e[9]) < y0 || e[13] - 1.85 * e[5] - Math.abs(e[1]) - Math.abs(e[9]) > y1) continue
        const v = shapes[e[17]].near.attributes.position.array
        for (let k = 0; k < v.length; k += 9) {
          for (let n = 0; n < 9; n += 3) for (let m = 0; m < 3; m++) c[n + m] = e[m] * v[k + n] + e[4 + m] * v[k + n + 1] + e[8 + m] * v[k + n + 2] + e[12 + m]
          if (Math.min(c[0], c[3], c[6]) > x1 || Math.max(c[0], c[3], c[6]) < x0 || Math.min(c[1], c[4], c[7]) > y1 ||
              Math.max(c[1], c[4], c[7]) < y0 || Math.min(c[2], c[5], c[8]) > z1 || Math.max(c[2], c[5], c[8]) < z0) continue
          add(c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], e[16] ? quarried : natural)
        }
      }
  }
  floor.focus = focus
  floor.close = close
  // Reject distant debris before Three builds and sorts the render list.
  // Horizontal distance is shared by the eye and the lake reflection.
  floor.showRubble = ({ x, z }) => {
    for (const { sphere: { center, radius }, meshes } of loose) {
      const visible = (center.x - x) ** 2 + (center.z - z) ** 2 < (radius + 193) ** 2
      for (const mesh of meshes) mesh.visible = visible
    }
    focus(x, z)
  }
  return floor
}
