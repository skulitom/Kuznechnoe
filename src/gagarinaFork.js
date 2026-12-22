import { roadIndex } from './roads.js'
import { forkLamps } from './lane.js'
import { dandelion } from './treePlacement.js'

// Looking south from 61.123689, 29.879845. The thin strip across the
// triangular lawn is walked independently of the steeper mapped path.
export const bankPath = [
  [1062.1, -60.2], [1065.51, -60.08], [1069.6, -59.61], [1074.2, -58.73],
  [1080.3, -58.74], [1086.1, -59.55], [1090.2, -61.93], [1093.6, -66.99],
]

// The single diagonal visible beyond the asphalt leads around the north
// end of No. 5. Use the same line for the map, the path and its planting.
export const gablePath = [
  [1064.98, -71.36], [1061.4, -71.1], [1056.36, -70.74], [1049.51, -70.15],
  [1041.7, -69.17], [1032.25, -67.82], [1024.26, -66.25], [1019.55, -64.51], [1013.99, -60.84],
]
// Mapped endpoints of the path up the bank. The worn line curves
// around the birches before returning to the mapped centre at the top.
export const climb = [
  [1066.3, -69.3], [1065.91, -64.2], [1065.77, -61.1], [1065.88, -58.9],
  [1065.66, -55.4], [1065.08, -52.3], [1064.6, -50.1], [1064.1, -43.7],
]
// Use the actual rounded asphalt edge for the planting clearance too.
// The centreline widths miss the corner where the two roads flare.
export const forkRim = [
  [1075.55, -71.42],
  [1072.97, -71.69],
  [1071.98, -71.64],
  [1070.65, -70.93],
  [1069.95, -70.19],
  [1069.27, -68.81],
  [1068.27, -66.98],
]
const shortcut = roadIndex([[bankPath, 1.14], [gablePath, 1.14], [forkRim, .64], [climb, 1.35]])

// The two wings of Gagarina 5 are offset by one gable. In the 2025
// view looking southwest the inner return is blank too. Only the two
// central stacks of the long frontage project at ground level.
const fiveFront = [
  { u: 4.68, width: 3.04, first: 1 },
  { u: 13.77, width: 5.82, first: 0 },
  { u: 19.76, width: 5.82, first: 0 },
  { u: 28.65, width: 3.04, first: 1 },
]
export function forkBalconies(id, x, z) {
  if (id !== 77045657) return null
  if (Math.hypot(x - 1030.1, z + 24) < .15) return []
  if (Math.hypot(x - 1020.4, z + 27.7) < .15) return fiveFront
  return null
}

// Keep the toes of the pines visible and let the birches frame the grey
// end walls. Positions and trunk sizes between the roads are estimates.
export const bankTrees = [
  [1073.91, -48.93, 13.27, .195, true],
  [1071.53, -46.32, 12.61, .161, true],
  [1076.8, -44.1, 11.23, .148, true],
  [1067.5, -52.7, 10.94, .134],
  [1061.97, -47, 10.4, .15],
  [1059.8, -40.3, 9.22, .113],
  [1055.64, -56.77, 8.12, .127],
  [1081.96, -54.79, 12.42, .165, false, true],
  [1085.9, -52.73, 13.16, .12, false, true],
  [1093.25, -53.48, 11.72, .13, false, true],
  [1095.54, -55.45, 10.31, .11],
  [1090.36, -55.54, 13.58, .104],
]

// Recover the rounded nose of rock lost in the smoothed height grid.
// The adjustment fades out before reaching either drive or the summit.
export function gradeBank(raw) {
  const n = Math.sqrt(raw.length), step = 5600 / (n - 1)
  for (let z = -56; z <= -36; z += step) {
    for (let x = 1068; x <= 1100; x += step) {
      const r = ((x - 1082 + .31 * (z + 45)) / 13) ** 2 + ((z + 45) / 11) ** 2
      if (r >= 1) continue
      const i = Math.round((z + 2800) / step) * n + Math.round((x + 2800) / step)
      raw[i] += Math.round(126 * (1 - r) ** 2)
    }
  }
}

// Short grass leaves the yellow flower heads visible around the bend.
export function forkGarden({ plants, petals, H, roadLookup }) {
  // Use a separate sequence for the verge so edits here leave the forest alone.
  let seed = 761
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [x0, z0, rx, rz, count] of [
    [1076, -67, 8.4, 5.6, 2050], [1088, -61, 12.5, 5.5, 1960],
    [1056, -65, 7.4, 6.1, 1340], [1045, -50, 6.7, 7.5, 830],
    [1042, -64.1, 9.2, 5.3, 1720], [1049, -70, 7.6, 3.9, 1030],
    [1054, -77.5, 5.6, 2.3, 750], [1058.8, -75.46, 4.3, 2.63, 450],
    [1058.9, -64.2, 3.5, 6.1, 720], [1072.5, -64.4, 4.5, 4.3, 570],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand())
      const x = x0 + rx * Math.cos(a) * r, z = z0 + rz * Math.sin(a) * r
      // The apron rounds off the tip beyond the mapped road widths.
      if ((z < -70.93 && x > 1061) || (z < -67 && x < 1070 && x > 1062) || roadLookup.blocked(x, z, null, .72)) continue
      const patch = Math.sin(x * .93 + z * .59) + Math.cos(z * 1.84 - x * .54)
      const y = H(x, z)
      if (shortcut.blocked(x, z, null, .27)) continue
      if (forkLamps.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < .54)) continue
      const h = .081 + rand() * .066 + .024 * patch
      plants.meadow.push(x, y, z, h)
      if (patch + rand() * 1.45 > .73) {
        dandelion(petals, x, y, z, i, .73 + rand() * .33, -1.36)
        if (i % 3) dandelion(petals, x + .106, y, z - .07, i + 2, .73 + rand() * .19)
      }
    }
  }
  // Low thickets on both sides of the diagonal path and at the foot
  // of the rock. Keep the lawn closest to the corner open.
  for (const [cx, cz, rx, rz, size] of [
    [1059.1, -65.8, 1.2, 2.7, .53], [1056.2, -62.3, 2.4, 2.9, .88],
    [1052.6, -64.6, 2.7, 1.6, .97], [1047.7, -61.1, 2.1, 1.7, .82],
    [1053.4, -75.3, 1.7, 2.1, .54], [1076.8, -56.1, 1.8, 1.3, .51],
    [1085.2, -55.8, 3.3, 1.5, 1.29], [1093.3, -57.6, 2.6, 3.3, 1.44],
    [1071.6, -49.5, 1.6, 2.8, .87], [1065.7, -43.6, 1.2, 3.2, 1.15],
  ]) {
    for (let i = 0; i < 21; i++) {
      const a = rand() * 6.28, r = Math.sqrt(rand())
      const x = cx + Math.sin(a) * r * rx, z = cz + Math.cos(a) * r * rz
      const h = size * (.43 + .48 * rand() + .35 * (1 - r))
      if (roadLookup.blocked(x, z, null, h + .44) || shortcut.blocked(x, z, null, h + .22)) continue
      plants.shrubs.push(x, H(x, z) - .038, z, h, 4 + i % 4, rand(), rand() * .78, rand())
    }
  }
}

// Match the sand washed across the asphalt, gravel strips, paths and
// lawn in one coordinate system. Origin at the bend by No. 5 (1066.3, -69.3).
export const forkMargin = `
  {
    vec2 p=mat2(.93356,.35843,-.35843,.93356)*courtXY+vec2(118.4,130.2);
    if(dot(p,p)<841. && season.z<.5){
      float road=dot(p,vec2(.937,.349));
      float along=dot(p,vec2(-.349,.937));
      float street=abs(road-.246*min(0.,p.y))-2.9;
      float drive=p.x>0.?dot(p-vec2(6.5,-5.8),vec2(-.36,.933))-2.65
        :dot(p-vec2(1.,-9.2),vec2(-.313,.95))-2.;
      float gap=min(street,drive);
      float fan=1.-smoothstep(1.6,4.1,length((p-vec2(4.9,-1.6))*vec2(.84,1.2)));
      float west=1.-smoothstep(.25,1.44,abs(p.y+2.18+.089*p.x));
      west*=smoothstep(-22.,-14.,p.x)*(1.-smoothstep(-2.,-.6,p.x));
      float toe=1.-smoothstep(.24,2.41,abs(along-8.8));
      float fine=texture2D(courtGrit,p*1.27).g-.266;
      float chip=texture2D(courtGrit,p*.336).g-.266;
      float wash=texture2D(courtGrit,p.yx*.104).g-.266;
      float breakup=.95*fine+1.46*chip+2.3*wash+.091*sin(4.5*along);
      float edge=abs(gap-.15+breakup)-.23*toe-.37*west-.28*fan;
      float weight=1.-smoothstep(.014,.68,edge+.52*chip);
      weight=max(weight,.74*west*(1.-smoothstep(.37,1.05,1.-west+breakup)));
      float fade=(1.-smoothstep(17.,29.,length(p)))*smoothstep(-7.5,-3.,p.y);
      vec3 grit=mix(vec3(.179,.144,.105),vec3(.411,.366,.313),smoothstep(-.11,.12,wash+chip+.34*fine));
      grit*=clamp(1.+1.73*fine+1.09*chip,.54,1.42);
      grit=mix(grit,vec3(.39,.326,.269)*(1.+.88*fine+1.63*chip),west*.79);
      #ifdef TRAIL
      #if TRAIL==3
        // The footpaths have pale, compacted centres and green, broken edges.
        float rim=abs(vMapUv.x-.5)+.31*fine+.4*chip;
        vec3 pack=vec3(.462,.423,.387)*clamp(1.+1.52*fine+2.*chip+.81*wash,.51,1.47);
        vec3 dust=mix(pack,vec3(.216,.192,.108),smoothstep(.24,.47,rim));
        diffuseColor.rgb=mix(diffuseColor.rgb,dust,.91*fade);
      #endif
      #endif
      diffuseColor.rgb=mix(diffuseColor.rgb,grit,weight*fade*.81);
    }
  }
`

// Reuse the terrain's stone and grass maps. The face breaks through the
// turf in sloping bands with lichen and patches of thin soil between them.
export const bankSurface = `
  if (rockP.x > 1030. && rockP.x < 1117. && rockP.z > -78. && rockP.z < -31.) {
    vec2 q=rockP.xz-vec2(1079.,-49.);
    float clump=texture2D(grass,q*.29).g;
    float moss=texture2D(crust,q*.154).g;
    float grit=texture2D(fragments,q*.78).g;
    float meadow=1.-smoothstep(.66,1.,length((q+vec2(8.,12.))*vec2(.024,.057)));
    meadow*=smoothstep(-29.,-25.,q.y);
    vec3 lawn=mix(vec3(.068,.119,.021),vec3(.183,.267,.036),smoothstep(.14,.5,moss+.32*clump));
    float tuft=texture2D(grass,q.yx*.118).g;
    lawn*=clamp(.07+clump*2.28+grit*.65,.38,1.53)*mix(vec3(1.),vec3(1.16,.79,.65),season.y);
    lawn*=mix(vec3(.48,.74,.54),vec3(1.18,1.3,.94),smoothstep(.14,.55,tuft+.22*clump));
    // The grass thins in a broad fan where the two shortcuts meet.
    float fan=length((rockP.xz-vec2(1065.54,-60.1))*vec2(.25,.55));
    float sand=1.-smoothstep(.22,1.2,fan+1.7*(moss-.29)+.8*(grit-.28));
    lawn=mix(lawn,vec3(.373,.31,.211)*(.49+1.63*grit),sand*.84);
    diffuseColor.rgb=mix(diffuseColor.rgb,lawn,meadow*.86*(1.-season.z));
    // Bare soil around the wired poles, broken up by patches of turf.
    vec2 west=rockP.xz-vec2(${forkLamps[0].slice(0, 2).join(',')});
    vec2 east=rockP.xz-vec2(${forkLamps[1].slice(0, 2).join(',')});
    float toe=min(length(west*vec2(.6,.84)),length(east*vec2(.81,1.15)));
    float dirt=1.-smoothstep(.28,1.12,toe+1.73*(clump-.32)+.64*(grit-.27));
    vec3 soil=vec3(.26,.19,.133)*clamp(.11+2.64*moss+.85*grit,.44,1.4);
    diffuseColor.rgb=mix(diffuseColor.rgb,soil,dirt*(1.-season.z)*smoothstep(-29.,-28.,q.y));
    vec2 cut=vec2(q.x+.45*q.y,q.y-.45*q.x);
    float lip=length((cut-vec2(.1,2.5))*vec2(.15,.074));
    lip=min(lip,length((cut-vec2(6.,-1.2))*vec2(.125,.26)));
    if(lip<1.43){
      float chips=texture2D(fracture,cut*.21).g;
      float fissure=abs(sin(cut.x*1.42+.49*cut.y+.63*chips));
      float edge=lip+.58*(moss-.29)+.41*(grit-.28)+.21*(chips-.4);
      float rock=1.-smoothstep(.44,1.02,edge+.14*fissure);
      vec3 stone=mix(vec3(.073,.062,.058),vec3(.315,.27,.25),smoothstep(.14,.59,chips));
      stone*=clamp(.17+1.98*grit+.96*moss,.37,1.49)*(.61+.39*smoothstep(.015,.18,fissure));
      float lichen=smoothstep(.39,.56,moss+.052*fissure+.15*lip);
      stone=mix(stone,lawn*.55,lichen*.77);
      diffuseColor.rgb=mix(diffuseColor.rgb,stone,rock*(1.-season.z*smoothstep(.17,.37,grit)));
    }
  }
`

// Common metre coordinates on both approaches keep the worn band and
// cracks continuous across the apron, even where the road UVs turn.
export const forkWear = `
  vec2 fork=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY-vec2(1067.3,-78.5);
  if(dot(fork,fork)<1681.){
    float fade=1.-smoothstep(19.,41.,length(fork));
    float gritFork=texture2D(aggregate,p*1.35).g-.266;
    float silt=clamp(.29+.51*grain+.37*sand+.19*gritFork+.37*dustBase,.13,.42);
    vec3 tarmac=vec3(1.03,.982,.94)*silt;
    // A broken repair crosses both wheel tracks partway up Gagarina.
    // Align it with the local road normal and roughen its two edges.
    vec2 lane=mat2(.935,-.354,.354,.935)*(fork-vec2(-2.93,14.38));
    // Sand swept across the crown and the worn edges leading into both paths.
    float shoulder=smoothstep(1.57,2.89,abs(lane.x)+1.67*grain+1.24*bed);
    float junction=1.-smoothstep(9.,17.,abs(lane.y));
    tarmac*=1.+junction*(.03+.19*shoulder+.54*bed+.25*grain);
    // Long dusty strips have darker worn tracks and a few short splits.
    vec2 axle=lane+vec2(.053*sin(1.43*lane.y)+.47*bed+.23*dustBase,0.);
    float track=abs(abs(abs(axle.x)-1.32)-.74);
    float rub=(1.-smoothstep(.03,.36,track+.69*grain))*smoothstep(-.12,.12,bed+grain+.53*dustBase);
    float seamLine=abs(axle.x-.47+.093*sin(2.3*lane.y)+.057*sin(8.*lane.y)+.63*dustBase);
    float splitLine=(1.-smoothstep(.006,.039,seamLine))*smoothstep(-.035,.069,bed+grain);
    tarmac*=1.-junction*(.23*rub+.52*splitLine);
    float band=abs(lane.y+.086*lane.x+.17*sin(lane.x*3.2)+.98*dustBase+.38*grain);
    float chips=smoothstep(-.067,.085,.75*grain+.63*dustBase+.54*gritFork);
    float repairBand=(1.-smoothstep(.095,.6,band+.53*grain+.32*gritFork))*(.51+.49*chips);
    repairBand+=.37*smoothstep(.094,.176,bed+.57*dustBase+.44*grain);
    vec2 wear=lane+vec2(.23*grain+.119*sin(8.*lane.y),.48*dustBase+.16*sin(7.*lane.x));
    float pits=length((wear+vec2(1.32,1.11))*vec2(3.5,1.2));
    pits=min(pits,length((wear-vec2(.73,-.46))*vec2(1.72,2.7)));
    pits=min(pits,length((wear-vec2(1.13,-2.22))*vec2(4.7,2.2)));
    pits+=1.7*grain+gritFork+.28*sin(13.*lane.x+5.*lane.y);
    pits=min(pits,length((wear-vec2(-.58,-4.33))*vec2(2.82,3.74))+2.2*gritFork+grain);
    pits=min(pits,length((wear-vec2(1.91,-3.51))*vec2(3.2,4.2))+2.*gritFork+.64*grain);
    float pothole=(1.-smoothstep(.43,1.23,pits))*(.43+.57*chips);
    float lip=1.-smoothstep(.03,.23,abs(pits-.81));
    vec2 seam=fork+vec2(.27*dustBase+.1*grain,.45*bed+.053*gritFork);
    float split=min(abs(seam.y-3.51-.29*seam.x),abs(seam.x-7.68+.52*seam.y));
    float crack=(1.-smoothstep(.005,.03+fwidth(split),split))*smoothstep(-.09,.07,dustBase+.38*grain);
    float repairEdge=length((fork-vec2(11.4,4.8))*vec2(1.9,3.3))+.8*dustBase+grain;
    float wornPatch=1.-smoothstep(.68,1.,repairEdge);
    tarmac*=max(.14,1.-.59*repairBand-.77*crack-.57*wornPatch-.81*pothole);
    tarmac+=vec3(.14,.131,.123)*lip*(.4+chips);
    tarmac+=.054*(1.-smoothstep(.76,1.07,repairEdge+gritFork))*(1.-wornPatch);
    diffuseColor.rgb=mix(diffuseColor.rgb,tarmac,.9*fade);
  }
`
