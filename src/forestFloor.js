import * as T from 'three'

// One tile of a few metres. Red holds contact darkening, green holds
// woody debris and blue holds the leaves so only they turn gold in autumn.
let painted
export const litterMap = () => painted ??= paintLitter()
function paintLitter() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  g.fillStyle = '#f00'
  g.fillRect(0, 0, size, size)
  g.lineCap = 'round'
  let seed = 842
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function scatter(count, span, draw) {
    for (let i = 0; i < count; i++) {
      const x = rand() * size, y = rand() * size, a = rand() * 6.28
      const r = 0.57 + rand() * 0.53, colour = rand()
      // Wrap over both edges, including the corners.
      for (let u = x > size - span ? x - size : x; u < size + span; u += size)
        for (let v = y > size - span ? y - size : y; v < size + span; v += size) {
          g.setTransform(r, 0, 0, r, u, v)
          g.rotate(a)
          draw(colour)
        }
    }
  }
  function ink(colour, width) {
    g.strokeStyle = colour
    g.lineWidth = width
    g.stroke()
  }
  scatter(1150, 21, t => {
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(5, 1.5, 14, -5 * t)
    if (t < 0.41) {
      g.moveTo(0, 0)
      g.lineTo(11, -3 - 8 * t)
    }
    ink('#690000', 2.2)
    ink(t < 0.5 ? '#80af00' : '#805d00', 0.94)
  })
  scatter(24, 61, t => {
    g.beginPath()
    g.moveTo(-28, 1)
    g.lineTo(-7, 5)
    g.lineTo(9, 3)
    g.lineTo(33 + t * 15, -3)
    g.moveTo(9, 3)
    g.lineTo(24, 6 + t * 7)
    ink('#470000', 5.2)
    ink('#844000', 3.5)
    ink('#b58700', 1.25)
  })
  scatter(178, 27, t => {
    g.beginPath()
    g.moveTo(-6, 0)
    g.bezierCurveTo(-10, -8, 4, -6, 12, -1)
    g.quadraticCurveTo(-2, 11, -6, 0)
    ink('#530000', 2.3)
    g.fillStyle = t < 0.26 ? '#820078' : t < 0.65 ? '#9900ba' : '#cf00ee'
    g.fill()
    g.beginPath()
    g.moveTo(-11, 0)
    g.lineTo(11, -1)
    for (let x = -4; x < 5; x += 3) {
      g.moveTo(x + 3, -3.4)
      g.lineTo(x, -0.5)
      g.lineTo(x + 3, 2.7)
    }
    ink('#fe00ff', 0.72)
  })
  // Old cones, on their sides, with the scales across.
  scatter(26, 24, t => {
    const l = 6 + 7 * t * t, w = 4.4
    g.beginPath()
    g.ellipse(0, 0, l, w, 0, 0, 6.3)
    ink('#4a0000', 3)
    g.fillStyle = t < .5 ? '#d8b800' : '#ffe000'
    g.fill()
    g.beginPath()
    for (let x = -l + 2; x < l; x += 3.2) {
      g.moveTo(x - 1, -w)
      g.quadraticCurveTo(x + 2.4, 0, x - 1, w)
    }
    ink('#5e3800', 1.1)
  })
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

// The floor under the trees. In forestBed `kinds` has the share of leafy trees and that of trees other than
// spruces, so all that is left are pines. As in the photographs of the woods around, brown
// needles lie on half of the ground under pines and moss on a quarter. A spruce wood is all
// needles, twigs and cones, with hardly any moss, and birches and aspens bury everything
// under their grey-brown leaves, a few of which blow in among the pines.
export const fallenLeaves = `
  uniform sampler2D litterMap;
  // The needles, cones, twigs and leaves that lie on the bed, close enough to be told apart. The four
  // kinds are the shares of leafy trees, of spruces, of moss and of small green plants.
  vec3 litter(vec3 bed, vec3 low, vec3 ochre, vec2 p, float rough, vec4 kinds, float fresh, float shade) {
    float leafy=kinds.x, spruce=kinds.y, moss=kinds.z, herbs=kinds.w;
    vec3 bits=texture2D(litterMap,p*.41).rgb;
    float drift=smoothstep(.17,.43,rough+.13*shade);
    float needles=bits.g*(.32+.61*drift)*(1.-.62*moss)*(1.-.7*leafy);
    // Use two orientations and different scales so the denser drifts
    // don't repeat in rows. A few old leaves persist through spring.
    vec3 other=texture2D(litterMap,mat2(.31,.223,-.223,.31)*p).rgb;
    needles=max(needles,other.g*(1.-moss)*(.75-.55*leafy));
    float leaves=max(bits.b*drift*(.7+.3*leafy)*(1.-.6*spruce),other.b*(1.-moss*.79)*max(leafy,.3*(1.-spruce)));
    if(leafy>.02){
      // Where only leafy trees stand they lie in several layers.
      vec3 more=texture2D(litterMap,mat2(-.17,.4,-.4,-.17)*p+.31).rgb;
      leaves=max(leaves,more.b*leafy*(1.-moss*.6));
      bits.r=min(bits.r,mix(1.,min(more.r,other.r),leafy));
    }
    bed*=1.-(.66+.23*fresh)*(1.-bits.r)*(1.-.6*moss);
    bed=mix(bed,mix(vec3(.35,.212,.105),vec3(.235,.155,.1),spruce),needles);
    bed=mix(bed,ochre,leaves*(.88+.11*fresh));
    float sprig=texture2D(litterMap,mat2(-.41,-.52,.52,-.41)*p+.67).b;
    return mix(bed,low,herbs*max(.3,sprig));
  }
  vec3 forestBed(vec3 base, vec2 p, float woodland, float shade, float dist, vec2 kinds) {
    float autumn=season.y;
    // Far off only the colour of the litter shows between the trees.
    base=mix(base,mix(vec3(.112,.092,.045),mix(vec3(.098,.09,.047),vec3(.21,.13,.035),autumn),kinds.x),.36*woodland);
    if(dist>85.)return base;
    vec3 floorGrain=texture2D(floorMap,p*.247).rgb;
    float coverGrain=texture2D(grass,p*.147).g;
    // The trees do not stand in straight borders, and their leaves blow about.
    float broad=noise(p*.17)+.55*noise(p*.41+7.3)+.3*noise(p*1.13);
    float leafy=smoothstep(.12,.75,kinds.x+.22*(broad-.92)), spruce=smoothstep(.25,.8,1.-kinds.y-.2*(broad-.92))*(1.-leafy);
    // Drifts of moss a few metres across, broken up at the edges. Between
    // them lie bare needles, and here and there the pale lichen of dry woods.
    float moss=smoothstep(1.1,1.34,broad+.9*(coverGrain-.38)+.6*(floorGrain.g-.33)-.12*leafy-.3*spruce);
    float dry=noise(p*.043+31.)-.5*noise(p*.31+11.);
    float lichen=smoothstep(.44,.62,dry+.5*(floorGrain.r-.35))*(1.-leafy)*(1.-spruce);
    vec3 soil=mix(mix(vec3(.168,.107,.06),vec3(.122,.083,.055),spruce),vec3(.115,.088,.064),leafy);
    soil*=clamp(.13+1.72*floorGrain.g+.63*coverGrain,.35,1.56);
    float close=1.-smoothstep(7.,15.,dist), fine=close>0.&&max(moss,lichen)>.01?mix(.5,noise(p*47.),close):.5;
    if(moss>.01){
      // Feathery tufts, bright on top and dark between.
      float tuft=.22+.75*noise(p*7.7)+.55*noise(p*19.)+.5*fine;
      vec3 green=mix(vec3(.07,.092,.017),vec3(.14,.162,.036),noise(p*.6+19.))*tuft*(1.-.12*autumn);
      soil=mix(soil,green,.93*moss);
    }
    if(lichen>.01){
      // It grows in round cushions the size of a hand, with dark gaps between.
      float cushion=noise(p*4.3+3.)+.35*noise(p*11.);
      lichen*=smoothstep(.62,.86,cushion+.3*(coverGrain-.38));
      soil=mix(soil,vec3(.33,.345,.25)*(.1+.55*cushion+.55*fine),lichen*(1.-moss)*.66);
    }
    // Grass, seedlings and small leaves close to the ground make some of it green, the most
    // where leafy trees let the light in.
    float herbs=smoothstep(.44,.69,.55*noise(p*.29+40.)+.45*noise(p*.87+9.)+.16*(coverGrain-.38)+.09*leafy-.18*spruce)*(1.-moss);
    vec3 low=herbs>.01?mix(mix(vec3(.066,.098,.034),vec3(.118,.165,.058),noise(p*5.3)),vec3(.19,.135,.045),autumn*(.35+.4*noise(p*1.9)))*(.45+1.45*coverGrain):soil;
    soil=mix(soil,low,.5*herbs);
    // Last year's leaves are grey and brown. The fresh ones of autumn lie on top.
    float fresh=0.;
    vec3 ochre=mix(vec3(.2,.137,.1),vec3(.36,.27,.225),noise(p*6.1));
    if(autumn>0.){
      fresh=autumn*smoothstep(.1,.5,leafy+.2*noise(p*.23));
      ochre=mix(ochre,mix(vec3(.50,.25,.045),vec3(.72,.46,.055),noise(p*.9+3.)),fresh);
    }
    ochre*=.49+1.38*floorGrain.g;
    vec3 bed=mix(base,mix(soil,ochre,.3*leafy),.62+.18*moss);
    // Litter blurs away sooner than the drifts of moss.
    if(dist<30.)bed=mix(bed,litter(mix(base,soil,.8+.12*moss),low*1.35,ochre,p,floorGrain.r,vec4(leafy,spruce,moss,herbs),fresh,shade),1.-smoothstep(12.,30.,dist));
    return mix(base,bed,woodland*(1.-smoothstep(38.,85.,dist)));
  }
`

export function leafShape(geometry = new T.BufferGeometry()) {
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -0.056, 0, 0, -0.026, 0.01, -0.029, 0.009, 0.008, -0.033, 0.061, 0, 0,
    0.011, 0.009, 0.033, -0.028, 0.011, 0.026, -0.005, -0.006, 0,
  ], 3))
  geometry.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6])
  return geometry
}

// Start at actual broadleaf crowns. One batch follows the same local grid
// as the ferns. Derive the phase from the tree so it survives a cell change.
export function driftingLeaves(scene, shade, { base, species }, { season, treeEye, breeze }) {
  const geometry = leafShape(new T.InstancedBufferGeometry())
  const source = new T.InstancedBufferAttribute(new Float32Array(4 * 512), 4)
  geometry.setAttribute('source', source.setUsage(T.DynamicDrawUsage))
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { treeEye, breeze },
    vertexShader: `
      attribute vec4 source;
      uniform vec3 treeEye;
      uniform float breeze;
      varying vec3 tint;
      void main(){
        float seed=fract(dot(source.xz,vec2(.39,1.418))+.5*float(gl_InstanceID%2));
        float t=fract(seed+breeze*(.7+seed*.44)/source.w);
        float phase=36.*seed+t*source.w*2.5;
        vec3 p=source.xyz;
        p.y+=source.w*(1.-t)+.068*sin(phase*1.89);
        p.xz+=vec2(1.4*cos(seed*13.)+1.16*t,1.34*sin(seed*13.))+
              vec2(.48*sin(phase),.37*cos(1.5*phase));
        float dist=distance(p,treeEye);
        float size=smoothstep(.0,.1,t)*(1.-smoothstep(.86,1.,t));
        size*=smoothstep(.48,1.3,dist)*(1.-smoothstep(9.,18.,dist));
        float c=cos(phase),s=sin(phase);
        vec3 q=position*size;
        q.xy=mat2(c,-s,s,c)*q.xy;
        q.yz=mat2(s,c,-c,s)*q.yz;
        tint=mix(vec3(.55,.29,.028),vec3(.88,.61,.075),seed)*(.61+abs(s)*.38+position.y*17.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`,
  }))
  mesh.visible = mesh.frustumCulled = false
  mesh.name = 'autumn leaves'
  scene.add(mesh)
  return () => {
    let count = 0
    if (season.value.y && breeze.value) {
      for (const i of shade.nearby) {
        if (species.getX(i) < 4 || base.getW(i) < 4) continue
        const x = base.getX(i), z = base.getZ(i), height = base.getW(i) * 0.77
        if (Math.hypot(x - shade.centre.x, z - shade.centre.y) > 33) continue
        const ground = base.getY(i) + 0.08 + base.getW(i) * 0.04
        for (let j = 0; j < 2; j++) source.setXYZW(count++, x, ground, z, height)
        if (count === source.count) break
      }
    }
    geometry.instanceCount = count
    mesh.visible = count > 0
    if (mesh.visible) source.needsUpdate = true
  }
}
