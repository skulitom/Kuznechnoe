import * as T from 'three'
import { okunovka } from './shoreRockPlan.js'

// Photos taken from the beach between 2021 and 2025 show clear water the colour of weak
// tea: ripples in the sand are visible for the first few metres, and past them the lake is
// dark and mirrors the sky. The survey holds no depths, so the slope of the bed is an estimate.
const west = -1052, north = -1548, step = 2, cols = 206, rows = 188
export const bedGrid = { west, north, step, cols, rows }
export const farthest = 32

// Metres from the bank for each point of a grid over the lake, up to `farthest`.
export function bankDistance(ring) {
  const near = new Float32Array(cols * rows).fill(farthest)
  for (let k = 0, last = ring.length - 1; k < ring.length; last = k++) {
    const [a, b] = ring[last], dx = ring[k][0] - a, dz = ring[k][1] - b, length = dx * dx + dz * dz
    if (!length) continue
    const from = (v, o) => Math.max(0, Math.floor((v - farthest - o) / step)), to = (v, o, n) => Math.min(n - 1, Math.ceil((v + farthest - o) / step))
    const left = from(Math.min(a, a + dx), west), right = to(Math.max(a, a + dx), west, cols)
    for (let j = from(Math.min(b, b + dz), north); j <= to(Math.max(b, b + dz), north, rows); j++)
      for (let i = left; i <= right; i++) {
        const u = west + i * step - a, v = north + j * step - b
        const t = Math.max(0, Math.min(1, (u * dx + v * dz) / length))
        const d = Math.hypot(u - t * dx, v - t * dz), n = j * cols + i
        if (d < near[n]) near[n] = d
      }
  }
  return near
}

// Red is the distance to the bank. The other three are what grows on the water: see growOnBed.
export function bedTexture(lakes) {
  const lake = okunovka(lakes), data = new Uint8Array(4 * cols * rows)
  if (lake) bankDistance(lake[1]).forEach((d, i) => { data[4 * i] = Math.round((d / farthest) * 255) })
  const map = new T.DataTexture(data, cols, rows)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
// The share of every square under small lilies, under white ones and under the belt at the
// bank, which shorePlan works out while the lake is already there.
export function growOnBed(map, cover) {
  const { data } = map.image
  for (let i = 0; i < cols * rows; i++) for (let k = 0; k < 3; k++) data[4 * i + k + 1] = cover[3 * i + k]
  map.needsUpdate = true
}
// How much of the water lies under leaves of either lily at a place, from the same grid.
export function lilyShare(cover) {
  const grown = Float32Array.from({ length: cols * rows }, (_, i) => Math.min(1, (cover[3 * i] + cover[3 * i + 1]) / 255))
  return (x, z) => grown[Math.round((z - north) / step) * cols + Math.round((x - west) / step)] * +(x > west && x < west + (cols - 1) * step && z > north) || 0
}
const onBed = `texture2D(bed,(p-vec2(${(west - step / 2).toFixed(1)},${(north - step / 2).toFixed(1)}))/vec2(${(cols * step).toFixed(1)},${(rows * step).toFixed(1)}))`

// Rafts of lilies have holes and dense corners a few steps across. This is how thick they lie at a
// spot, compared with the share in the texture.
export const lilyRafts = `
  float raft(vec2 p){return 1.4*smoothstep(.3,.48,noise(p*.55+5.)*.6+noise(p*1.7)*.4);}
`
// The leaves on the water: small lilies and larger white ones, turned against each other and each
// smaller than a pixel from some way off. Where the plants of the belt end it goes on in green.
// Needs c, ray, dist and bend from the lake, and padLayer.
export const lakeLilies = small => `
  vec4 grown=${onBed};
  if(season.z<.5&&max(grown.g,max(grown.b,grown.a))>.01){
    // A pixel is much deeper than wide on water seen from the bank. Half way between the two the
    // leaves stay leaves a good deal longer than with the depth alone.
    float wide=length(dFdx(p)), deep=length(dFdy(p)), pixel=.5*sqrt(wide*deep), autumn=season.y, spring=season.x;
    vec3 glaze=mix(horizon,vec3(dot(horizon,vec3(.33))),.4)*.08*pow(1.-max(0.,ray.y),6.);
    float streaks=1.3*(noise(p*3.3)-.5)*(1.-smoothstep(.15,.6,max(wide,deep)));
    for(int i=0;i<2;i++){
      bool white=i==1;
      float share=white?grown.b:grown.g;
      if(share<.01) continue;
      // The young leaves of late May are smaller already, so the small lilies need not be fewer.
      share*=white?1.-.2*spring-.65*autumn:1.+.3*spring-.65*autumn;
      float scale=white?4.4:9., blur=max(.012,scale*pixel), sharp=1.-smoothstep(.22,.6,blur);
      vec3 leaf=white?mix(vec3(.112,.19,.108),vec3(.23,.36,.24),noise(p*1.7)):mix(vec3(.105,.153,.12),vec3(.21,.29,.22),noise(p*2.9));
      leaf=mix(leaf,vec3(.254,.195,.054),.8*autumn);
      // From afar they are short streaks.
      vec3 seen=mix(c,leaf+glaze,min(.92,share*raft(p))*(1.-.6*spring)*(1.+streaks));
      if(sharp>0.){
        vec3 pads=c;
        vec2 q=(p+bend*.3)*scale+.8*vec2(noise(p*2.3),noise(p*2.3+11.));
        // Three layers of loose leaves lie over each other where they have to cover most of the water.
        for(int k=0;k<3;k++){
          float turn=.65*float(k)+(white?.65:0.);
          mat2 way=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
          vec2 u=way*q+float(k)*17.3, cell=floor(u);
          // The middle of a leaf decides for all of it, or the edge of a raft would cut leaves in two.
          float crowd=min(1.,(1.-pow(1.-min(.92,share*raft(p+(cell+.5-u)*way/scale)),.3333))*2.6), lot=padHash(cell+5.).x;
          vec3 pad=padLayer(u,crowd,blur);
          // Every eighth small leaf is going brown, and a few old ones of the white lily.
          vec3 tone=white?mix(leaf*mix(vec3(1.),vec3(1.3,1.12,.85),lot),vec3(.24,.16,.07),step(.94,lot)):mix(leaf,vec3(.22,.165,.06),.8*step(.875,lot));
          pads=mix(pads,tone*pad.x+glaze,pad.y);
          pads=mix(pads,white?vec3(.74,.73,.66):vec3(.62,.44,.02),pad.z*pad.y*step(spring+autumn,.5));
        }
        seen=mix(seen,pads,sharp);
      }
      c=seen;
    }
    // Between the plants the water is dark, and farther off their leaves close over it.
    c*=1.-.5*grown.a;
    float tufts=mix(smoothstep(.28,.72,noise(p*1.4)*.5+noise(p*3.7)*.5),.5,smoothstep(.4,2.,max(wide,deep)));
    vec3 rim=mix(vec3(.078,.14,.066)*(1.-.25*spring),vec3(.15,.13,.045),.8*autumn)*(.35+1.3*tufts);
    c=mix(c,rim,(1.-.3*spring-.4*autumn)*smoothstep(.2,.42,grown.a+.35*(tufts-.5))*smoothstep(${small ? '10.,18.' : '16.,27.'},dist));
  }
`

// Sets `under`, the light that comes back out of the water, from the distance to the bank.
export const clearWater = `
  float bank=${onBed}.r*${farthest.toFixed(1)};
  float sandy=smoothstep(-864.,-846.,p.x)*(1.-smoothstep(-786.,-764.,p.x))*(1.-smoothstep(-1496.,-1470.,p.y));
  float fall=mix(.22*bank,.055*bank+.13*max(0.,bank-4.5),sandy)*(.84+.32*a);
  // Light goes down to the bed and comes back at the angle of the view inside the water.
  float inside=sqrt(1.-(1.-ray.y*ray.y)*.565);
  vec3 through=exp(-fall*(1.+1./inside)*vec3(.62,.98,2.05));
  float sharp=1.-smoothstep(4.,17.,dist);
  vec3 floorTone=vec3(0.);
  // Out on the lake nothing of the bed comes through.
  if(through.x>.012){
    // Ripples of sand lie across the slope. Stones and drowned leaves cover the rest of the bed.
    vec2 lens=p+bend*3.*fall;
    float ridge=sin(lens.y*31.+lens.x*5.+7.*noise(lens*.7)+3.*noise(lens*2.3))*.5+.5;
    float broad=noise(lens*vec2(.5,1.1));
    float grains=noise(lens*5.3);
    floorTone=mix(vec3(.105,.074,.043)*(.45+1.1*noise(lens*1.7)),vec3(.37,.242,.126)*(.62+.22*grains+.3*broad+sharp*(.3*ridge-.15)),sandy);
    floorTone*=1.+(1.-cloudLevel)*sharp*(.9*pow(ripple,4.)-.09);
  }
  vec3 under=vec3(.0105,.0185,.0185)*(1.-through)*(.8+.4*a)+floorTone*through*.88;
  under*=mix(vec3(1.),vec3(.2,.26,.36),smoothstep(.1,1.,dusk));
`

// The swimming beach after a summer day: coarse orange sand full of dents from feet.
export const troddenSand = `
  if(season.z<.5 && rockP.x> -866. && rockP.x< -760. && rockP.z> -1558. && rockP.z< -1490.){
    vec2 p=rockP.xz;
    float warm=smoothstep(.05,.13,diffuseColor.r-diffuseColor.b)*smoothstep(.15,.24,diffuseColor.r);
    // Sand does not turn with the leaves. Undo the tint that autumn and spring give the turf.
    float inland=p.x<-840.?-1526.-.9*(p.x+840.):p.x<-805.?-1553.+.27*(p.x+820.):-1545.+.46*(p.x+805.);
    float open=smoothstep(-2.,1.,p.y-inland+1.2*(noise(p*4.7)-.5));
    diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.),vec3(.8,1.13,1.25),season.y)*mix(vec3(1.),vec3(.93,.86,.88),season.x),warm*open);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.97,.87),warm);
  }
`
