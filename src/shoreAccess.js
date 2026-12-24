import { nearSlab } from './beachStone.js'

// Centres of the parking area, its two mouths and the sandy opening
// behind the fence. Keep the planting and ground material in agreement.
export const patches = [
  [-823.4, -1580.1, 9.7, 13.7],
  [-822.2, -1587.6, 8.6, 4.6],
  [-816.8, -1589.3, 5.1, 3.54],
  [-817.5, -1568.1, 11.5, 5.13],
  [-804.8, -1567.6, 9.3, 4.03],
  [-808.3, -1561.7, 4.53, 7.46],
  [-810.9, -1551.35, 6.41, 8.82],
  [-816.2, -1543.77, 7.93, 7.1],
  // The western half of the car park, past a few trees (2025 street view and satellite view).
  [-838.2, -1578.6, 7.4, 6.1],
]

// Where the drivers leave their cars above the beach.
export function onCarPark(x, z, margin = 0) {
  if (x < -849 || x > -788 || z < -1601 || z > -1528) return false
  return patches.some(([a, b, rx, rz]) => ((x - a) / (rx + margin)) ** 2 + ((z - b) / (rz + margin)) ** 2 < 1)
}

export function beachClearing(x, z, margin = 0) {
  return nearSlab(x, z, 1.5 + margin) || onCarPark(x, z, margin)
}

// The mapped paths end where they meet the beach polygon. A faint
// track continues on the sand below the two surveyed openings. Keep
// it off the transport map since its precise line is an estimate.
export const eastBeachWalk = [
  [-752.2, -1509.8],
  [-755.3, -1511.6],
  [-758.9, -1514.6],
  [-761.5, -1517.7],
  [-766.4, -1519.3],
  [-771.5, -1521.7],
  [-777.4, -1522.8],
  [-784, -1522.4],
  [-794, -1524.3],
]
const segments = eastBeachWalk.slice(1).map(([x, z], i) => {
  const [a, b] = eastBeachWalk[i]
  const dx = x - a,
    dz = z - b
  return [a, b, dx, dz, dx * dx + dz * dz]
})
export function sandTrack(x, z) {
  if (x < -800 || x > -746 || z < -1532 || z > -1504) return Infinity
  let best = Infinity
  for (const [a, b, dx, dz, den] of segments) {
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / den))
    best = Math.min(best, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2)
  }
  return Math.sqrt(best)
}
export function eastGap(x, z) {
  if (x < -800 || x > -746 || z < -1532 || z > -1504) return false
  // A few birches break the canopy where the sandy ribbon widens.
  return (
    sandTrack(x, z) < 3.24 ||
    ((x + 762) / 11.8) ** 2 + ((z + 1512) / 5.6) ** 2 < 1 ||
    ((x + 754) / 5.6) ** 2 + ((z + 1508) / 4.3) ** 2 < 1 ||
    ((x + 782) / 16) ** 2 + ((z + 1521) / 6.7) ** 2 < 1
  )
}

// Keep the trunks with high crowns beside the approach. The slope falls
// away below the road so the lake is visible through them. A second gap
// exposes the granite apron on the opposite shore.
export function shoreOpening(x, z, understory = false) {
  if (eastGap(x, z)) return true
  if (x < -827 || x > -600 || z < -1510 || z > -1215) return false
  const across = 0.75 * (x + 650) - 0.662 * (z + 1414)
  const along = 0.662 * (x + 650) + 0.75 * (z + 1414)
  // Clear the generic forest here. The narrow strip just behind the ditch
  // has its own mixed saplings, with gaps through to the water below.
  if (across < -3 && across > -45 && Math.abs(along + 5) < 27 + 5 * Math.sin(across * 0.63))
    return !understory || across > -6.2 || across < -16
  const dz = z + 1271 - (x + 762) * 0.29
  return ((x + 763) / 24) ** 2 + ((dz - 1.6) / 7.9) ** 2 < 1
}

export const containerPoint = ([x, z]) => [x - 1.57, z + 2.32]
export const parkingPost = ([x, z]) => [x - 4.39, z]

// The two breaks in the reeds frame the open part of the swimming beach.
export const beachReeds = [
  [
    [-847, -1510.5],
    [-842, -1511.8],
    [-838.7, -1512.1],
  ],
  [
    [-788.8, -1515.7],
    [-776.4, -1513.7],
    [-764.6, -1508.8],
  ],
]

// Densest on the opposite bank. Keep below the road on the eastern side,
// leave the swimming beach and the little southern sedge bed open.
export function shoreFringe(data, H, roads, plants) {
  const lake = data.lakes.find(([, p]) => p.some(([x, z]) => x === -818.7 && z === -1515.3))
  if (!lake) return
  const [level, ring] = lake
  let seed = 81034
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const area = ring.reduce((sum, [x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    return sum + x * v - z * u
  }, 0)
  const sign = Math.sign(area)
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i],
      [u, v] = ring[(i + 1) % ring.length]
    const dx = u - a,
      dz = v - b,
      length = Math.hypot(dx, dz)
    const inland = (d, depth) => {
      const x = a + (d * dx + sign * depth * dz) / length
      const z = b + (d * dz - sign * depth * dx) / length
      if (z <= -1483 || z >= -1207 || roads.blocked(x, z, null, 2.22)) return null
      const y = H(x, z)
      return y < level + 0.15 ? null : [x, z, y]
    }
    for (let d = rand() * 0.46; d < length; d += 0.46) {
      const depth = 0.48 + rand() ** 1.51 * 15.4
      const sample = inland(d, depth)
      if (!sample) continue
      const [x, z, y] = sample
      const clump = Math.sin(0.086 * x + 0.205 * z) + Math.cos(0.33 * x - 0.047 * z)
      if (depth > 4.2 && rand() < 0.44 + 0.13 * clump) {
        const pine = rand() < 0.64 - 0.19 * clump
        const h = 5.1 + rand() * 8.2 + depth * 0.22 + 0.98 * clump
        plants.trees.push([x, z, h, Math.floor(rand() * 4) - (pine ? 4 : 0)])
      } else if (rand() < 0.83) {
        const h = 1.42 + rand() * 2.7 + 0.36 * clump
        plants.shrubs.push(x, y - h * 0.069, z, h, 4 + Math.floor(rand() * 4), rand(), rand(), rand())
      }
    }

    // Looking across the ice, the lower trees form a nearly continuous
    // band below the high crowns. Follow the surveyed bends in two rows.
    // Start a separate sequence so new planting can't move the taller trees.
    if (b < -1495 || b > -1207 || a < -985 || a > -630) continue
    const saved = seed
    for (let row = 0; row < 2; row++) {
      for (let d = rand() * 1.7; d < length; d += 1.35 + 1.15 * rand()) {
        const sample = inland(d, 1.5 + rand() * 2.6 + row * 4.6)
        if (!sample) continue
        const [x, z, y] = sample
        if (y < level + 0.18 || Math.hypot(x + 691, z + 1442.4) < 5) continue
        const overlook = shoreOpening(x, z)
        if (overlook && z >= -1310) continue // exposed granite
        if (overlook && (y > level + 2.2 || sandTrack(x, z) < 3.6)) continue
        const h = overlook ? 3.2 + 3.8 * rand() : 5.8 + 5.2 * rand() + row * 3.8
        const fir = rand() < (row ? 0.76 : 0.59) + 0.2 * Math.sin(0.29 * x + 0.15 * z)
        plants.trees.push([x, z, h, Math.floor(rand() * 4) - (fir ? 4 : 0), -0.06])
      }
    }
    seed = saved
  }
}

// Burnished old wheel arcs on a bed of mixed sand and crushed stone.
// Use metres for the noise so the surface continues underneath the ruts.
export const shoreSurface = `
  if (rockP.x> -800. && rockP.x< -746. && rockP.z> -1532. && rockP.z< -1504.) {
    vec2 p=rockP.xz;
    float d2=100.;
    ${segments
      .map(
        ([a, b, dx, dz, den]) =>
          `{
       vec2 q=p-vec2(${a.toFixed(2)},${b.toFixed(2)});
       vec2 dir=vec2(${dx.toFixed(2)},${dz.toFixed(2)});
       q-=dir*clamp(dot(q,dir)/${den.toFixed(3)},0.,1.);
       d2=min(d2,dot(q,q));
     }`,
      )
      .join('\n')}
    float grain=sandTone(p*.11).r;
    float rock=texture2D(fragments,p*.45).g;
    float pine=texture2D(floorMap,p*.31).g;
    float roots=texture2D(grass,p*.16).g;
    float d=sqrt(d2);
    float litter=texture2D(floorMap,p.yx*.079).r;
    float mottles=texture2D(grass,p.yx*.37).g;
    float grit=noise(p*6.9);
    float edge=d+.83*(pine-.3)+1.38*(roots-.29)+.49*(rock-.28)+.43*(grit-.45);
    // The narrow stretch below the fence collects needles and washed
    // sand on the downhill side. Let the woodland close over its ends.
    float downhill=p.y+1522.+clamp((p.x+777.)*.082,-1.,1.);
    float dry=1.-smoothstep(-2.5,3.6,p.x+771.-downhill*.54+6.*(mottles-litter));
    float toes=1.-smoothstep(-793.,-775.,p.x+3.2*(grit-.5)+7.*(mottles-.31));
    float tuft=smoothstep(.41,.88,.54*litter+.44*mottles+.56*roots+.24*grit+.052*d-.041*downhill);
    tuft*=1.-.93*toes;
    float detail=clamp(.21+.83*rock+.84*pine+.49*grain+.63*grit,.42,1.56);
    vec3 turf=mix(vec3(.131,.088,.052),vec3(.086,.107,.031),tuft);
    turf=mix(turf,vec3(.357,.243,.142),dry*(1.-tuft*.94))*detail;
    turf*=mix(vec3(1.),vec3(1.21,.85,.56),season.y);
    turf=mix(turf,vec3(.71,.78,.88)*(.71+.25*detail),season.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,turf,1.-smoothstep(3.7,6.,d));
    float soil=smoothstep(-775.,-753.,p.x);
    vec3 base=mix(vec3(.419,.304,.184),vec3(.187,.131,.094),soil);
    float fleck=.45+grain*.97+rock*.3+pine*.36;
    base*=clamp(fleck,.42,1.66);
    float wear=1.-smoothstep(.19,.74,abs(edge));
    base*=.72+.2*grit+.51*roots;
    base*=.87+.27*wear;
    vec3 winter=vec3(.615,.694,.782)*(.67+.31*fleck+.12*grain);
    base=mix(base,winter,season.z);
    float veil=(1.-smoothstep(.27,1.45,edge))*(1.-.91*toes);
    diffuseColor.rgb=mix(diffuseColor.rgb,base,veil*.95);
    sandy=mix(sandy,.75-.4*soil,veil);
    stony=mix(stony,.12+.2*soil,veil);
  }
  if (rockP.x > -849. && rockP.x < -788. && rockP.z > -1601. && rockP.z < -1528.) {
    vec2 p=rockP.xz;
    float edge=10.;
    ${patches
      .map(
        ([x, z, rx, rz]) =>
          `edge=min(edge,(length((p-vec2(${x},${z}))/vec2(${rx},${rz}))-1.)*${Math.min(rx, rz)});`,
      )
      .join('\n')}
    vec2 uv=mat2(.52,.854,-.854,.52)*p;
    float loose=texture2D(fragments,uv*.64).g;
    float chips=texture2D(fragments,p*.17).g;
    float grain=sandTone(p*.13).r;
    float mottles=texture2D(grass,p*.144).g;
    float rim=edge+1.8*(chips-.27)+1.37*(mottles-.27)+1.05*(loose-.27);
    vec2 centre=p+vec2(817.1,1577.92);
    float scuff=abs(length(vec2(min(centre.x,0.),centre.y)) - 10.86);
    float worn=texture2D(fragments,mat2(.042,.021,-.021,.042)*p).r;
    scuff+=.039*sin(p.x*3.721-p.y*2.81)+.35*(worn-.3);
    float rut=1.-smoothstep(.09,.46,abs(scuff-.805)+.18*(chips-.31));
    float sun=clamp(.43+.16*loose+.81*chips+.46*grain,.21,1.63);
    sun*=clamp(.72+.89*worn+.12*noise(p*7.1),.69,1.36);
    float wash=smoothstep(-1581.,-1543.,p.y+5.*mottles);
    vec3 base=mix(vec3(.341,.263,.203),vec3(.482,.337,.219),wash);
    float lane=1.-smoothstep(.91,2.86,scuff+.45*mottles);
    float trail=length(p+vec2(808.43,1556.24));
    lane=max(lane,1.-smoothstep(1.,2.93,abs(p.x+808.15)+.16*trail));
    base*=sun*(.62+.61*grain+.29*mottles+.125*rut-.165*lane);
    base=mix(base,vec3(.126,.109,.068)*(.65+1.62*mottles),
             .84*smoothstep(-3.53,.57,rim+1.69*worn-1.68*chips)*(1.-lane));
    float snow=smoothstep(-.4,.37,grain+.62*chips-.25-.22*rut);
    base=mix(base,vec3(.747,.794,.865)*(.66+.79*grain),season.z*snow);
    float laid=1.-smoothstep(-.7,1.25,rim);
    diffuseColor.rgb=mix(diffuseColor.rgb,base,laid);
    // Tyres press the stones into the sand and roll the hollows flat.
    float pressed=max(rut,.8*lane);
    stony=mix(stony,mix(.33,.17,pressed),laid);
    sandy=mix(sandy,mix(.5,.2,pressed),laid);
  }
`
