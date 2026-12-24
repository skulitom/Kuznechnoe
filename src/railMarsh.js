// The stepped bridge on the Okunovka path crosses a shallow marsh
// between the main line and the sidings. Its outline is estimated from
// the banks visible in the reference, bounded by the bridge landings.
export const marshLevel = 11.935
export const marshBox = [240, -180, 284, -84]
export const deckWidth = 1.485
export function nearMarsh(x, z) {
  return x > marshBox[0] && z > marshBox[1] && x < marshBox[2] && z < marshBox[3]
}
// Widen the neck between the tracks to meet the two surveyed banks.
// Each row is [z, west, east]. The northern rows overlap the old outline
// so the bed, unlike a closed pool, has no raised end across the lake.
const banks = [
  [-108, 269.1, 277.4],
  [-111, 267.2, 276.95],
  [-115, 263.2, 276.43],
  [-119, 260.6, 275.7],
  [-123, 257.4, 275.92],
  [-128, 254.3, 275.26],
  [-132, 251.2, 274.7],
  [-137, 249.7, 273.1],
  [-142, 246.9, 272.6],
  [-147, 245.6, 270.4],
  [-153, 245.26, 268.1],
  [-158, 246.03, 265.95],
  [-164, 245.8, 265.46],
  [-168.8, 244.6, 265.9],
  [-174.7, 245, 264.7],
  [-176.6, 245.1, 265.65],
  [-192.3, 243.4, 267],
]
export function marshDepth(x, z) {
  if (z >= -108) return landingDepth(x, z)
  let i = 1
  while (i < banks.length - 1 && z < banks[i][0]) i++
  const [a, l, r] = banks[i - 1], [b, u, v] = banks[i]
  const t = (z - a) / (b - a)
  const depth = Math.min(x - l - t * (u - l), r + t * (v - r) - x)
  const blend = ease((-108 - z) / 3)
  return blend === 1 ? depth : depth * blend + landingDepth(x, z) * (1 - blend)
}
function landingDepth(x, z) {
  const y = z + 104.15
  const dx = x - 273.75 - 0.052 * y - 0.46 * Math.sin(y * 0.41)
  const radius = 4.22 + 0.37 * Math.sin(y * 0.74) + 0.18 * Math.cos(y * 1.62)
  const rough = 0.133 * Math.sin(2.4 * x + 1.84 * z) + 0.127 * Math.sin(2.86 * z - 0.63 * x)
  return (1 - Math.hypot(dx / radius, y / (y > 0 ? 11.5 : 14.2))) * 4.3 + rough
}
export function marshDeck(x, z) {
  const dx = x - 278.8,
    dz = z + 105.2
  const along = (-10 * dx + 2.1 * dz) / Math.hypot(10, 2.1)
  const side = (-2.1 * dx - 10 * dz) / Math.hypot(10, 2.1)
  return { along, side }
}
export function marshCrossing(x, z) {
  if (!nearMarsh(x, z)) return false
  const { along, side } = marshDeck(x, z)
  if (along >= 0 && along <= Math.hypot(10, 2.1) && Math.abs(side) < deckWidth / 2)
    return Math.abs(side) > deckWidth / 2 - 0.107 ? 'rail' : 'deck'
  return false
}
function ease(t) {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
// Fraction of each stem left above the winter marsh. Around the deck
// the ice is almost bare, then broken clumps merge into taller reeds.
// Sample once at the root so both edges of a blade fold together.
export function winterReedHeight(x, z) {
  if (x < 226 || x > 284 || z < -172 || z > -88) return 0.21 + 0.54 * ease((-z - 110.4) / 4.6)
  const { side } = marshDeck(x, z)
  const patch =
    0.41 * Math.sin(1.92 * x + 1.45 * z) +
    0.28 * Math.cos(3.78 * z - 1.23 * x) +
    0.17 * Math.sin(7.84 * x - 5.35 * z) +
    0.14 * Math.cos(12.2 * x + 6.71 * z)
  // Looking north in January 2017, the standing straw curves away
  // towards the west bank. The ice opens out on its right. Leave a
  // narrow strip of snow between the near tussocks and the left alders.
  const north = -z - 104
  const axis = 274.1 - .455 * north + .77 * Math.sin(.25 * north)
  const width = 3.2 + 2.1 * ease((north - 12) / 24)
  const edge = width - Math.abs(x - axis) + 1.4 * patch
  const core = ease((edge + .8) / 2.6) * ease((side + 6 * patch - 15) / 16)
  const fringe = ease((edge + 2.6) / 3.5) * ease((side - 2.5) / 5)
  const tufts = fringe * ease((patch + .06) / .58)
  const broken = .036 + .34 * tufts
  const height = broken + (.48 + .29 * patch - broken) * core
  return height + (.75 - height) * ease((north - 53) / 15)
}
// Keep the same four margins in the terrain material and plant sampler.
const west = [262.1, 0.5, 98.3]
const east = [278.64, 0.098, 112]
export function meadowMargin(x, z) {
  if (x < 220 || x > 286 || z < -177 || z > -97) return -Infinity
  return Math.min(
    x - west[0] - west[1] * (z + west[2]),
    east[0] + east[1] * (z + east[2]) - x,
    -104.6 - Math.min(2.1, Math.max(-3, (x - 267) * 0.2)) - z,
    z + 157,
  )
}
// The low foreshore stays open to the north.
export function reedOpening(x, z) {
  if (x < 204 || x > 286 || z > -97 || z < -218) return false
  if (meadowMargin(x, z) > -2.6) return true
  return z < -152 && x > 260 + 0.5 * (z + 98.3) && x < 272 + 0.04 * (z + 165)
}
export const meadowShader = `
  if (season.z>.5 && close>0. && rockP.x>209. && rockP.x<274. && rockP.z> -138. && rockP.z< -68.) {
    // Thin snow over needle litter on the wooded cut west of the line.
    vec2 p=rockP.xz;
    float wood=1.-smoothstep(0.,11.,p.x-243.-.46*(p.y+101.));
    float edge=1.-smoothstep(16.,31.,abs(p.y+100.));
    float gravel=texture2D(fragments,p*.34).r;
    float hummock=texture2D(floorMap,p*.107).g;
    float needles=texture2D(floorMap,p*.58).g;
    float gaps=noise(p*1.46)*.47+noise(p*4.7)*.34+noise(p*12.)*.19;
    float shore=1.-smoothstep(.6,4.1,abs(p.x-266.8)+2.3*(gaps-.5));
    float trail=1.-smoothstep(.97,2.32,abs(p.y+102.5+.21*(p.x-266.)));
    float shelter=wood+shore*(1.-trail);
    float cover=smoothstep(.56,.69,.24*gravel+.24*hummock+.2*needles+.68*gaps+.09*shelter);
    float bare=wood*(.19+.79*cover)+shore*.92*cover*(1.-trail);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.106,.087,.06)*(.28+2.3*needles),close*edge*bare);
  }
  if (rockP.x>274. && rockP.x<281. && rockP.z> -132. && rockP.z< -106.) {
    vec2 p=rockP.xz;
    float granite=texture2D(fragments,p*.396).r;
    float soil=texture2D(floorMap,p*.32).g;
    float strip=abs(p.x-278.46-.071*(p.y+113.)-.135*sin(1.17*p.y));
    float berm=(1.-smoothstep(.34,1.5,strip+.75*(granite-.26)))*smoothstep(-131.,-125.,p.y)*(1.-smoothstep(-111.,-107.,p.y));
    vec3 earth=mix(vec3(.114,.086,.063),vec3(.515,.423,.361),smoothstep(.13,.48,granite));
    float frost=smoothstep(.34,.49,soil*.58+granite*.63+.11*noise(p*2.4));
    diffuseColor.rgb=mix(diffuseColor.rgb,earth*(.51+soil),berm*(.87-.73*frost*season.z));
  }
  if (rockP.x>266. && rockP.x<280. && rockP.z> -108. && rockP.z< -100.) {
    vec2 relative=rockP.xz-vec2(278.8,-105.2);
    vec2 deck=mat2(-.97865,-.20552,.20552,-.97865)*relative;
    float shade=(1.-smoothstep(.53,1.19,abs(deck.y)))*smoothstep(-.38,.12,deck.x)*(1.-smoothstep(10.06,10.56,deck.x));
    diffuseColor.rgb*=1.-.79*shade;
  }
  if(rockP.x>226. && rockP.x<281. && rockP.z> -158. && rockP.z< -100.){
    vec2 p=rockP.xz;
    float west=p.x-${west[0]}-${west[1]}*(p.y+${west[2]});
    float east=${east[0]}+${east[1]}*(p.y+${east[2]}.)-p.x;
    float margin=min(min(west,east),min(-104.6-clamp((p.x-267.)*.2,-3.,2.1)-p.y,p.y+157.));
    float grass=texture2D(floorMap,p*.21).g;
    float bog=texture2D(floorMap,p*.091).r;
    float tussocks=smoothstep(.18,.51,bog*.49+grass);
    float peat=smoothstep(-.55,1.61,margin+grass*2.1-.64);
    vec3 roots=mix(vec3(.053,.063,.021),vec3(.26,.281,.065),tussocks);
    roots*=mix(vec3(1.),vec3(1.16,.74,.65),season.y);
    vec3 frost=mix(vec3(.285,.248,.194),vec3(.829,.868,.90),smoothstep(.1,.26,grass+bog*.21));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(roots,frost,season.z),peat*.82);
  }
`
// A narrow pile of spoil separates the trackside footpath from
// the wet bank. Both ends die away before the trail turns across it.
export function bySpoilBank(x, z) {
  return x > 274 && x < 281 && z > -132 && z < -106
}
function spoilRise(x, z) {
  if (!bySpoilBank(x, z)) return 0
  const along = z + 113
  const crest = 278.46 + 0.071 * along + 0.135 * Math.sin(z * 1.17)
  const end = ease((-107 - z) / 3.8) * ease((z + 131) / 6)
  const shoulder = ease((1.4 - Math.abs(x - crest)) / 1.19)
  return end * shoulder * (0.68 + 0.11 * Math.cos(z * 0.8) + 0.069 * Math.sin(4.3 * x + z * 3.4))
}
export function marshBed(x, z, h) {
  const d = marshDepth(x, z)
  const rise = spoilRise(x, z)
  if (d < -1.47) return rise ? { y: h + rise, wet: 0 } : null
  const rough = 0.053 * Math.sin(1.4 * x + z) * Math.sin(2.24 * z - x)
  const below = (0.26 + 0.14 * Math.sin(z * 0.59 + x * 0.28) + rough) * ease(d / 1.06)
  const rim = marshLevel - Math.min(0.11, d) * 0.63 - below
  // Blend to the original land before reaching the gravel and sleepers.
  // Keep the raised peat rim out of the gravel at the lower landing.
  // Its highest part used to hide the final metre of footpath.
  const landing = ease((269.41 - x) / 0.48) * ease((1.78 - Math.abs(z + 103.1)) / 0.52)
  const f = Math.max(ease(-d / 1.47), landing * ease(-d / 0.33))
  return { y: rim * (1 - f) + (h + rise) * f, wet: ease((d + 0.83) / 0.94) * (1 - landing) }
}
// Follow the irregular southern shore around both landings. Sample the
// short transition at the same zero crossing as the terrain and walker.
function shorelinePoint(point, hi) {
  let lo = 0
  for (let k = 0; k < 17; k++) {
    const r = (lo + hi) * 0.5
    if (marshDepth(...point(r)) > 0) lo = r
    else hi = r
  }
  return point(lo)
}
function bank(side) {
  const line = banks.slice(1, side === 1 ? 16 : 14).reverse().map(row => [row[side], row[0]])
  for (let i = 1; i <= 15; i++)
    line.push(shorelinePoint(r => [273.5 + (side === 1 ? -r : r), -111 + i / 5], 10))
  return line
}
const cap = Array.from({ length: 85 }, (_, i) => {
  const a = Math.PI * (1 - i / 84)
  return shorelinePoint(r => [273.5 + r * Math.cos(a) * 0.34, -108 + r * Math.sin(a)], 18)
})
export const marshRing = [...bank(1), ...cap.slice(1, -1), ...bank(2).reverse()]

// Replace only the old southern tip. Water and map use the same ring.
// Keep the mapped data immutable for the route survey.
export function joinMarsh(lake) {
  const [, ring, holes] = lake
  const start = ring.findIndex(([x, z]) => x === 245.1 && z === -176.6)
  if (start < 0) return lake
  const end = ring.findIndex(([x, z]) => x === 265.9 && z === -168.8)
  if (end <= start) return lake
  return [marshLevel, [...ring.slice(0, start), ...marshRing, ...ring.slice(end + 1)], holes]
}

export function railwayLake(lakes = []) {
  for (const lake of lakes) {
    const joined = joinMarsh(lake)
    if (joined !== lake) return joined
  }
}

// Bring the low ground around the old shoreline up to the bridge datum.
// Taper the adjustment before it reaches either railway. The half-metre
// bank mesh then meets the water exactly along the mapped shore.
export function fitRailLake(raw, lakes) {
  const [, ring] = railwayLake(lakes) ?? []
  if (!ring) return
  const n = Math.sqrt(raw.length), step = 5600 / (n - 1)
  const sides = ring.map(([a, b], j) => {
    const [u, v] = ring[(j + 1) % ring.length], dx = u - a, dz = v - b
    return { a, b, u, v, dx, dz, long: dx * dx + dz * dz, low: Math.min(b, v), high: Math.max(b, v) }
  })
  for (let z = -408; z <= -112; z += step) {
    for (let x = 160; x <= 320; x += step) {
      const i = ((z + 2800) * n + x + 2800) / step
      const clearance = Math.min(x - 259 - 0.5 * (z + 98.3), 283 - x + Math.max(0, -z - 150) * 0.31)
      const blend = ease((clearance - 7) / 7) * ease((-z - 116) / 17)
      if (!blend) continue
      let wet = false, distance = 24
      for (const { a, b, u, v, dx, dz, long, low, high } of sides) {
        if (b > z !== v > z && x < a + (z - b) * (u - a) / (v - b)) wet = !wet
        if (z < low - distance || z > high + distance) continue
        const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / long)), p = x - a - dx * t, q = z - b - dz * t
        if (p * p + q * q < distance * distance * 1.000001) distance = Math.min(distance, Math.hypot(p, q))
      }
      const h = raw[i] / 100
      const target = wet ? Math.min(h, marshLevel - 0.31) : Math.max(h, marshLevel + 0.14 + 0.013 * distance)
      raw[i] = Math.round((h + (target - h) * blend * (wet ? 1 : ease((24 - distance) / 17))) * 100)
    }
  }
}

// Young birches on the wet ground north of the railway lake and low
// scrub at the foot of the pale spoil heaps. Keep full height forest on
// either flank. Use world coordinates so this also holds from the lake.
export function marshTreeHeight(x, z, h, H) {
  if (z > -175 || z < -1030 || x < -65 || x > 330) return h
  const north = -z - 104
  const left = 265 - 0.365 * north + 6 * Math.sin(z * 0.045)
  const right = 263 + 0.04 * north + 5 * Math.cos(z * 0.06)
  const wet = ease(Math.min(x - left, right - x, -175 - z) / 21)
  if (wet === 0) return h
  const ground = H(x, z)
  const patch = 1.18 * Math.sin(z * 0.22 + x * 0.31) + 0.83 * Math.cos(0.73 * x - z * 0.14)
  const canopy = Math.max(1.32, 14.75 + 0.0105 * north + patch - ground)
  return h + (Math.min(h, canopy) - h) * wet
}

// The general forest raster spills onto both sand faces and the skyline.
export function onSandHeaps(x, z, H) {
  return x > -43 && x < 399 && z < -957 && z > -1374 && H(x, z) > 18.8
}
