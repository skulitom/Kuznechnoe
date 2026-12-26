import * as T from 'three'
import { strewn } from './grit.js'

// Surveyed widths are the worn part of the route. Give loose aggregate
// some extra room outside it, on the same mesh as the road itself.
export function gravelWidth(width) {
  return width + (width < 2 ? 0.26 : 0.85)
}

// The old coats carry their own dusty shoulder inside the width of the strip.
export function coatHalf({ width, station }) {
  return width * (station ? .42 : .5)
}

// A batch can also include individually laid aprons with unrelated UVs.
// Keep those at zero width. Record one range per strip, then expand it once
// after clipping so inserted terrain vertices carry identical dimensions.
export function roadProfiles() {
  const spans = []
  function record(first, end, width, repeats) {
    if (end > first) spans.push({ first, end, width, repeats })
  }
  function attach(mesh) {
    const values = new Float32Array(mesh.geometry.attributes.position.count * 2)
    for (const { first, end, width, repeats } of spans) {
      for (let i = first; i < end; i++) {
        values[2 * i] = width
        values[2 * i + 1] = repeats
      }
    }
    mesh.geometry.setAttribute('roadSize', new T.BufferAttribute(values, 2))
    spans.length = 0
  }
  return { record, attach }
}

export function roadVarying(shader) {
  const varying = 'varying vec2 vRoadSize;\n'
  shader.vertexShader = 'attribute vec2 roadSize;\n' + varying +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoadSize=roadSize;')
  shader.fragmentShader = varying + shader.fragmentShader
}

// One surface across the intersecting strips, car parks and ramps.
// The metre-based projections continue across changes in road width.
export const townAsphalt = `
  vec2 p=courtXY;
  float bed=texture2D(aggregate,p*.021).g-.266;
  float dustBase=texture2D(aggregate,mat2(.101,.057,-.057,.101)*p).g-.266;
  float grain=texture2D(aggregate,p*.51).g-.266;
  float repair=smoothstep(-.045,.069,bed+.54*dustBase+.19*grain);
  float pools=smoothstep(.068,.099,-bed-.63*dustBase-.18*grain);
  vec3 old=texture2D(map,mat2(.128,.037,-.037,.128)*p).rgb;
  vec3 tarPatch=texture2D(map,mat2(.069,-.206,.206,.069)*p).rgb;
  vec3 surf=mix(old,tarPatch,repair);
  float sand=texture2D(map,p.yx*.572).g-.35;
  surf*=clamp(.944+.116*repair+.23*bed+.153*grain+.44*sand,.62,1.39);
`

// The same world projection as the car parks continues across the middle
// of the junction. Fade lateral details near the ends of the strip.
export const asphaltWear = `
  float width = vRoadSize.x;
  float grit = texture2D(aggregate, p * 1.49).g - .266;
  float coarse = texture2D(aggregate, p.yx * .248).r - .37;
  float fresh = smoothstep(.038, .065, bed + .63 * dustBase + .07 * grain + .06 * grit);
  float value = clamp(.2 + .32 * sand + .37 * grain + .32 * grit + .19 * coarse, .08, .39);
  vec3 bitumen = vec3(.984,.977,.964) * value;
  diffuseColor.rgb = mix(diffuseColor.rgb, bitumen, .34 + .31 * repair);
  diffuseColor.rgb *= (1.02 - .31 * fresh) * clamp(1. + .8 * bed + .51 * dustBase, .78, 1.24);
  float roadWear = 0.;
  if (width > 0.) {
    vec2 uv = vMapUv;
    float endFade = smoothstep(.01, .48, min(uv.y, vRoadSize.y - uv.y));
    float offset = abs(uv.x - .5) * width;
    float edge = width * .5 - offset;
    float drift = .043 * sin(2.3 * uv.y) + .06 * sin(.87 * uv.y) + .38 * dustBase;
    float lane = width > 5.3 ? abs(offset - width * .247 + drift) : offset;
    float delta = width < 2.6 ? offset : abs(lane - .79 + drift * .51);
    float polished = 1. - smoothstep(.04, .44 + .12 * (1. - step(2.6,width)), delta + grit * .22);
    roadWear = polished * endFade;
    float chip = .26 * grit + .18 * grain + .23 * coarse;
    float border = edge + chip;
    if (border < -.038 && endFade > .58) discard;
    float gutter = (1. - smoothstep(.0, .51, border)) * endFade;
    float dust = (1. - smoothstep(-.02, .21, border + .32 * sand)) * endFade;
    // Water stays in the wheel runs and just inside the broken edge.
    // Lose the camber at the ends, where the junction takes over.
    float channel = smoothstep(.035, .17, border) * gutter;
    float rut = smoothstep(.25, .84, roadWear) * step(3.4, width);
    float collect = max(channel, .69 * rut);
    pools = max(pools * (1. - .36 * endFade), collect * smoothstep(-.03, .067, -bed - .6*dustBase - .16*grain));
    diffuseColor.rgb *= 1. - .23 * gutter - roadWear * (.16 + .27 * grain);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.304,.26,.20) * (.92 + 2.3 * grit + 1.7 * grain), dust * .71);
  }
`

// One continuous surface, from compacted grit to the loose verge. Narrow
// paths have a single wandering tread. The wheel spacing stays in metres.
export const unpavedWear = `
  vec2 q = courtXY;
  float grit = texture2D(aggregate, q * 1.18).g - .266;
  float stone = texture2D(aggregate, q.yx * .44).g - .266;
  float bank = texture2D(aggregate, q * .132).r - .399;
  float sand = texture2D(map, q.yx * .173).g - .344;
  float noise = .39 * stone + .48 * grit + .55 * sand;
  // The stones themselves come from grit.js. This is the wider unevenness of the colour.
  float grain = clamp(.96 + .16 * grit + .4 * stone + .8 * sand, .6, 1.4);
  float width = vRoadSize.x;
  float roadWear = 0.;
  stony = .5;
  float laneWater = 0.;
  if (width > 0.) {
    bool walk = width < ${gravelWidth(2.5).toFixed(2)};
    float along = vMapUv.y;
    float drift = (walk ? .119 : .07) * sin(along * 3.1) + .049 * sin(along * 8.3) + .29 * sand;
    float offset = abs((vMapUv.x - .5) * width + drift);
    float spread = walk ? .153 : .33;
    float edge = width * .5 - offset - spread + noise + .46 * bank + .068 * sin(5.2 * along);
    bool past = edge < -.042;
    if (past && !${strewn('-.042 - edge')}) discard;
    // Gravel that ends on top of paving frays instead of stopping square.
    if (vRoadSize.y < 0. && 8. * (-vRoadSize.y - along) < .75 + 2.6 * noise + 2.2 * bank) discard;
    float rim = 1. - smoothstep(-.12, walk ? .35 : .63, edge);
    float tread = walk ? offset : abs(offset - .79);
    roadWear = (1. - smoothstep(.06, walk ? .41 : .48, tread + .34 * noise))
      * (.66 + .34 * smoothstep(-.1, .05, bank + .32 * stone));
    float soilMix = smoothstep(-.16, .19, .58 * bank + .86 * sand + .2 * stone);
    vec3 loam = mix(vec3(.217,.158,.111), vec3(.35,.297,.232), soilMix);
    vec3 road = mix(loam, vec3(.487,.394,.299), .74 * roadWear);
    // Wheels press the stones into the earth and throw the loose ones to the sides.
    float loose = smoothstep(.02, .3, .4 * stone + .9 * bank + .3 * grit) * (1. - .7 * roadWear);
    road = mix(road, vec3(.5,.45,.37), .5 * loose);
    stony = mix(mix(.4, .17, roadWear) + .2 * loose, .3, rim);
    road = mix(road, vec3(.098,.084,.042), rim * (.61 + .24 * soilMix));
    #ifdef USE_COLOR
    // The quarry roads carry a bluish tint. They are crushed granite with hardly any soil in it.
    if (vColor.b > vColor.r * 1.1) {
      road = mix(mix(vec3(.225,.202,.191), vec3(.33,.305,.29), soilMix), vec3(.45,.42,.4), .74 * roadWear);
      road = mix(mix(road, vec3(.47,.443,.424), .38 * loose), vec3(.27,.243,.228), rim * .7);
      stony += .18 * (1. - roadWear);
    }
    #endif
    diffuseColor.rgb = road * mix(grain, 1., .19 * roadWear) * clamp(1. + .34 * bank, .74, 1.19);
    // Follow the bends of the railway lane with paired, staggered ruts.
    // Keep the puddles on the existing mesh so they never fight the road.
    vec2 town = vec2(1184.7,60.9) + mat2(.93356,.35843,-.35843,.93356)*courtXY;
    if (town.x > 492. && town.x < 606. && town.y > 454. && town.y < 708.) {
      float s = town.y - 555.1;
      float axis = 517.36 + .282*s + .17*max(0., -14.4-s)
        + .23*max(0., s-77.4) + .23*max(0., s-96.) + .18*max(0., s-119.3);
      float area = smoothstep(-101.,-64.,s) * (1.-smoothstep(113.,152.,s))
        * (1.-smoothstep(5.,22.,abs(town.x-axis)));
      float lane = (vMapUv.x-.5)*width + .14*sin(.29*s) + .088*sin(.74*s) + .31*bank;
      float rut = abs(abs(lane)-.83) + .19*sand;
      float rolling = 1.-smoothstep(.065,.46,rut+.23*noise);
      float scuff = 1.-smoothstep(.03,.13,abs(rut-.19)+.16*noise);
      vec3 stoneBed = mix(vec3(1.06,.956,.91), vec3(1.12,.894,.751), rim+.2*soilMix);
      stoneBed *= clamp(.2+.41*bank+.26*sand+.22*stone,.09,.35);
      stoneBed *= clamp(mix(grain,1.,.22+.22*rolling)+.27*rolling-.18*scuff, .49, 1.5);
      stoneBed += vec3(.08)*loose;
      stoneBed *= 1.-rim*.44;
      if (width > 6.) {
        float side = sign(lane);
        float hollow = s + .51*side + .57*sin(.34*s+side);
        float depth = .48*sin(.71*hollow - 1.37) + .27*sin(1.41*hollow + side)
          + .3*sin(.27*hollow+2.) + 1.2*bank + .38*sand;
        float lip = 1.66*rut + .26*noise + .12*grit - depth + .37 - .3*air.z;
        stoneBed *= .63+.37*smoothstep(-.05,.42,lip);
        laneWater = (1.-smoothstep(-.05,.012,lip)) * area * (1.-season.z);
      }
      roadWear = mix(roadWear, rolling, area);
      diffuseColor.rgb = mix(diffuseColor.rgb, stoneBed, area);
    }
    // The broad hollow on the gravel loop just before the crossing.
    // Follow the road surface so the muddy lip stays flush with the ruts.
    if (town.x > 548. && town.x < 560. && town.y > 780. && town.y < 798.) {
      vec2 d = vec2((vMapUv.x-.5)*width + .34, town.y-789.2);
      float rim = length(d * vec2(.66,.19)) + .63*bank + .35*noise - .22*air.z;
      diffuseColor.rgb *= .54 + .46*smoothstep(.64,1.36,rim);
      laneWater = (1.-smoothstep(.72,.81,rim))*(.73+.27*air.z)*(1.-season.z);
    }
    stony = past ? 1. : stony * (1. - laneWater);
  } else {
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.31,.262,.209), .4) * grain;
    // Station yard, 2025. Two sets of tyre arcs turn off Privokzalnaya.
    // The centre of the gate is (-44.5, -39.92) in platform coordinates.
    if (vRoadSize.y > 0.) {
      vec2 bay = vMapUv * vRoadSize.y;
      vec2 d = bay + vec2(44.5,39.92);
      float approach = d.x + .016*d.y*d.y + .085*sin(.57*d.y);
      float turn = length(d - vec2(10.4,-.6)) - 10.4;
      float mark = min(abs(abs(approach)-.78),abs(abs(turn)-.84));
      float crossing = length(d + vec2(15.5,1.)) - 15.5;
      float arc = abs(abs(crossing)-.78);
      float edge = smoothstep(-60.25,-58.2,bay.y) * (1.-smoothstep(-41.,-39.8,bay.y));
      float tread = 1.-smoothstep(.045,.22,mark+.36*noise);
      float scuff = 1.-smoothstep(.057,.26,arc+.4*noise);
      float rut = 1.-smoothstep(.04,.16,abs(mark-.48)+.28*noise);
      roadWear = edge * clamp((.74*tread+.55*scuff+.27*rut)*(.74+1.8*bank+stone),0.,1.);
      float pools = min(length((bay+vec2(48.9,50.3))*vec2(.64,1.3)),
        min(length((bay+vec2(51.5,55.2))*vec2(1.03,1.56)),length((bay+vec2(44.9,44.2))*vec2(.88,1.2))));
      float lip = pools + 1.18*bank + .55*noise - .41*air.z;
      laneWater = (1.-smoothstep(.7,.82,lip))*(.44+.5*air.z)*(1.-season.z);
      diffuseColor.rgb *= clamp(1. + .78*bank + .51*sand - .48*roadWear,.49,1.25);
      diffuseColor.rgb *= .55+.45*smoothstep(.87,1.44,lip);
      stony = mix(.45, .2, roadWear) * (1. - laneWater);
    }
  }
`

// A compacted centre and disturbed, stony margins on the smaller hand-laid
// paths. Keep their local colours and occlusion under the railway bridge.
export const footWear = `
  float stones = texture2D(aggregate, courtXY * 1.09).g - .266;
  float clay = texture2D(aggregate, courtXY.yx * .184).g - .266;
  float dust = texture2D(map, courtXY * .476).g - .344;
  float edgeNoise = .26 * stones + .23 * clay + .19 * dust;
  rim += edgeNoise + .018 * sin(uv.y * 7.1);
  marks = 1. - smoothstep(.032, .231, x + edgeNoise * .39);
  float gritPatch = smoothstep(-.078, .094, clay + .52 * dust);
  diffuseColor.rgb *= mix(vec3(.67,.591,.47), vec3(.96,.945,.91), gritPatch)
    * clamp(1.05 + .25 * stones + .94 * dust, .48, 1.49);
  stony = mix(.42, .16, marks);
`

// The lower strip beneath asphalt is the gravel shoulder. Its texture
// runs in metres so it does not stretch along a long bend.
export const shoulderWear = `
  if (vRoadSize.x > 0.) {
    float fine = texture2D(aggregate, courtXY * 1.26).g - .266;
    float grit = texture2D(aggregate, courtXY * .57).g - .266;
    float sand = texture2D(aggregate, courtXY * .185).g - .266;
    float side = min(vMapUv.x, 1. - vMapUv.x) * vRoadSize.x;
    // Trodden earth beside Gagarina, and wide shoulders. They narrow to nothing at the ends.
    bool low = vRoadSize.y == 0.;
    float wide = low ? 0. : max(smoothstep(8.9, 9.1, vRoadSize.x), step(2.5, vRoadSize.x) * step(vRoadSize.x, 2.7));
    side -= 1.7 * wide * (1. - smoothstep(0., .8, min(vMapUv.y, vRoadSize.y - vMapUv.y)));
    float rim = side + .62 * grit + .51 * fine + .96 * sand - .094;
    bool past = rim < 0.;
    if (past && !${strewn('-rim')}) discard;
    vec3 dust = mix(vec3(.186,.155,.119), vec3(.333,.283,.22), smoothstep(-.08,.1,sand + .52 * grit));
    vec3 loose = dust * clamp(1. + .2 * fine + .6 * grit, .55, 1.45);
    // Traffic packs a wide shoulder into smooth reddish dirt.
    float packed = wide * smoothstep(.02, .6, rim);
    vec3 soil = mix(vec3(.29,.2,.142), vec3(.47,.36,.272), smoothstep(-.16,.15,sand + .2 * grit));
    diffuseColor.rgb = mix(loose, soil * clamp(1. + .15 * fine + .4 * grit, .6, 1.4), packed) * (.8 + .2 * smoothstep(0.,.28,rim));
    stony = past ? 1. : mix(.52, .16, packed);
    if (low && !past) {
      // A thin lip of grit left by the passing tyres. The sandy apron
      // behind it keeps the local colour and merges into the footpath.
      float bank = smoothstep(.015, .36, rim);
      diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb * clamp(.94 + .32*grit + .57*sand, .7, 1.16), bank);
      stony = mix(stony, .09, bank);
      sandy = .49 * bank;
    }
  }
`
