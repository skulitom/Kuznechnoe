import * as T from 'three'
import { okunovka } from './shoreRockPlan.js'

// Photos taken from the beach between 2021 and 2025 show clear water the colour of weak
// tea: ripples in the sand are visible for the first few metres, and past them the lake is
// dark and mirrors the sky. The survey holds no depths, so the slope of the bed is an estimate.
const west = -1052, north = -1548, step = 2, cols = 206, rows = 188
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

export function bedTexture(lakes) {
  const lake = okunovka(lakes), data = new Uint8Array(cols * rows)
  if (lake) bankDistance(lake[1]).forEach((d, i) => { data[i] = Math.round((d / farthest) * 255) })
  const map = new T.DataTexture(data, cols, rows, T.RedFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.unpackAlignment = 1
  map.needsUpdate = true
  return map
}

// Sets `under`, the light that comes back out of the water, from the distance to the bank.
export const clearWater = `
  float bank=texture2D(bed,(p-vec2(${(west - step / 2).toFixed(1)},${(north - step / 2).toFixed(1)}))/vec2(${(cols * step).toFixed(1)},${(rows * step).toFixed(1)})).r*${farthest.toFixed(1)};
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
  under*=mix(vec3(1.),vec3(.2,.26,.36),smoothstep(.1,1.,air.y));
`

// The swimming beach after a summer day: coarse orange sand full of dents from feet.
export const troddenSand = `
  if(season.z<.5 && rockP.x> -866. && rockP.x< -760. && rockP.z> -1558. && rockP.z< -1490.){
    vec2 p=rockP.xz;
    float warm=smoothstep(.05,.13,diffuseColor.r-diffuseColor.b)*smoothstep(.15,.24,diffuseColor.r);
    float seen=1.-smoothstep(14.,46.,vViewPosition.z), dents=.5, lit=0., trod=0.;
    if(seen*warm>0.){
      dents=.58*noise(p*4.7)+.42*noise(p*9.3+4.);
      vec2 aside=p+vec2(.07,.05);
      lit=dents-.58*noise(aside*4.7)-.42*noise(aside*9.3+4.);
      trod=smoothstep(.2,.62,noise(p*.23+9.)+.35*noise(p*.9));
    }
    // Sand does not turn with the leaves. Undo the tint that autumn and spring give the turf.
    float inland=p.x<-840.?-1526.-.9*(p.x+840.):p.x<-805.?-1553.+.27*(p.x+820.):-1545.+.46*(p.x+805.);
    float open=smoothstep(-2.,1.,p.y-inland+1.2*(dents-.5));
    diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.),vec3(.8,1.13,1.25),season.y)*mix(vec3(1.),vec3(.93,.86,.88),season.x),warm*open);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.97,.87)*(1.+seen*trod*(1.05*lit+.2*(dents-.5))),warm);
  }
`
