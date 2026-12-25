import {
  span,
  reach,
  deckHeight,
  crossings,
  hatchCovers,
  brace,
  portal,
  trees,
  vergePosts,
  glasshouse,
  mast,
} from './creekPlan.js'
import { creekDeadwood } from './creekWood.js'

// The summer views show warm crushed stone, fine pale wheel wear and
// standing water in the shallower holes. UV.y runs continuously uphill.
export const grit = `
 vec2 uv = vMapUv;
 bool apron=vColor.r<.5;
 float stone=texture2D(aggregate,uv.yx*vec2(1.67,1.24)).r;
 float chip=texture2D(aggregate,uv*vec2(5.46,6.65)).g;
 float fine=texture2D(map,uv.yx*vec2(7.5,6.5)).g;
 float silt=texture2D(map,uv*vec2(.49,.302)).r;
 float meander=sin(uv.y*1.71)+.6*sin(uv.y*3.15+.28);
 float lateral=uv.x-.5+.018*meander+.045*(surf.r-.36);
 float debris=texture2D(aggregate,uv.yx*vec2(.73,.51)).g;
 float edge=abs(lateral)+.107*(stone-.41)+.223*(chip-.27)+.156*(fine-.38)+.024*sin(uv.y*2.27)+.014*sin(uv.y*6.84);
 if(edge>.47) discard;
 float track=abs(abs(lateral)-.191-.012*sin(uv.y*.96));
 float wheel=1.-smoothstep(.008,.109,track+.041*(fine-.34));
 vec3 bed=mix(vec3(.282,.145,.094),vec3(.333,.263,.218),clamp(.39*wheel+1.12*(silt-.2)+.52*(stone-.31),0.,1.));
 // The stones themselves come from grit.js.
 vec3 scatter=mix(bed,vec3(.7,.629,.508),smoothstep(.43,.67,chip+.16*fine)*(.2-.12*wheel));
 float textureGain=clamp(.73*surf.g+.4*fine+.3*chip+.256,.27,1.42);
 vec3 base=scatter*textureGain*(.56+1.01*silt+.33*stone)*(.96+.184*wheel);
 float streak=smoothstep(.245,.462,debris+.094*sin(uv.y*1.9));
 base*=.85+.26*streak+.32*(chip-.21);
 base*=1.-.39*smoothstep(.342,.451,edge);
 base=mix(base,vec3(.43,.34,.29)*textureGain,(1.-wheel)*smoothstep(.337,.505,chip+.18*stone)*.18);
 // Shallow pools are fed by both ruts. Irregular margins and a darker
 // damp rim surround the sky reflection, suppressed under snow.
 vec2 pos=vec2(lateral*4.2,uv.y*4.8);
 float hole=2.;
 for(int i=0;i<2;i++){
   float side=i==0?-1.:1.;
   float id=floor((pos.y+side*1.39)/4.8);
   float noise=fract(sin(id*51.35+side*7.1)*456.412);
   vec2 p=vec2(pos.x-side*(.68+.44*noise),mod(pos.y+side*1.39,4.8)-1.25-2.4*noise);
   p.x+=p.y*.127+.062*sin(p.y*14.6+id)+.03*cos(p.x*17.+id);
   p.y+=.057*cos(p.x*18.+id);
   hole=min(hole,length(p*vec2(1.55,1.))-.83*noise*noise-.09);
 }
 hole+=.294*(stone-.38)+.226*(fine-.41)+.264*(chip-.24);
 float water=1.-smoothstep(-.029,.008,hole);
 stony=mix(.42,.15,wheel)*(1.-water);
 float rim=1.-smoothstep(-.064,.133,hole);
 float reflection=pow(1.-abs(normalize(vViewPosition).y),3.);
 reflection*=.664+.32*smoothstep(.16,.4,silt+sin(uv.x*14.3+uv.y*9.)*.136);
 base=mix(base,base*vec3(.49,.46,.404),rim*.87);
 vec3 wet=mix(vec3(.13,.092,.052)*textureGain,vec3(.49,.582,.642),.076+reflection*.88);
 if(apron){
   float toe=smoothstep(.05,.5,uv.y)*(1.-smoothstep(1.51,2.07,uv.y));
   if(edge+.194*(fine-.32)+.13*(stone-.3)>.41*toe) discard;
   base=mix(vec3(.39,.335,.28),vec3(.207,.149,.101),wheel*.45+.29*rim)*textureGain;
 }
 diffuseColor.rgb=mix(base,wet,water*(1.-season.z));
`

// Plank grain runs across the span. Each board has its own seed so
// the dark seams and the sun-bleached wear follow the sawn edges.
export function finishSpan(batch, scene, assets, season, bleached = false) {
  const m = batch.finish(scene, assets.rocky_gravel)
  m.material.defines = { ...m.material.defines, SUN_BLEACHED: +bleached }
  m.material.onBeforeCompile = (s) => {
    s.uniforms.weather = season
    s.fragmentShader =
      'uniform vec3 weather;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 uv=vMapUv;
     {
       float id=floor(uv.y);
       float randBoard=fract(sin(id*31.867)*1374.552);
       float along=uv.x+randBoard;
       float u=fract(uv.y);
       float patina=texture2D(map,vec2(uv.x*.67,uv.y*.145)).r;
       float v=u+.031*sin(along*3.+id)+.021*sin(along*9.+id)+.042*patina;
       float grain=texture2D(map,vec2(along*.276,v*.91+randBoard)).g;
       float grain2=texture2D(map,vec2(along*1.3,v*3.7)).g;
       float split=smoothstep(.48,.72,grain+.57*grain2+.046*sin(178.*v));
       float fade=.75+.25*smoothstep(.02,.21,min(uv.x,1.84-uv.x)+.13*patina);
       vec3 wood=mix(vec3(.109,.083,.056),diffuseColor.rgb,mix(.81,1.,randBoard));
       wood*=clamp(.188+.83*grain+.44*grain2+.81*patina-.25*split,.31,1.41)*fade;
       #if SUN_BLEACHED
       float streak=texture2D(map, vec2(along*.083, v*1.63+randBoard)).g;
       float grey=.086*streak+.063*grain;
       wood=wood*vec3(1.19,1.14,1.09)+vec3(grey);
       wood*=.87+.48*streak;
       if(id>=14.){
         float shade=1.-smoothstep(.012,.65,1.-u+.141*grain2);
         wood*=1.-.42*shade;
       }
       #endif
       float joint=smoothstep(.0,.047,min(u,1.-u));
       float snow=.69+.26*smoothstep(.23,.61,patina+.19*grain);
       diffuseColor.rgb=mix(wood,vec3(.829,.881,.965)*(.75+.53*patina),weather.z*snow)*(.34+.66*joint);
     }`,
      )
  }
}

export function creekWorks({ frame, rod, apron, H, scene, assets, Batch, season }) {
  const finish = new Batch()
  const f = frame(span[0], 0, span[1], span[2])
  const at = (s, h, d) => f.local(s, deckHeight(s) + h, d)
  for (const d of [-0.708, 0.708]) {
    rod(at(0, -0.193, d), at(reach, -0.193, d), 0.127, 0x493d36)
    rod(at(0, -0.114, d), at(reach, -0.114, d), 0.093, 0x69635d)
  }
  for (const s of [0, reach]) {
    const sign = s ? 1 : -1
    f.box(s, deckHeight(s) - 0.432, 0, 0.388, 0.69, 1.973, 0x81786a)
    f.box(s + sign * 0.433, deckHeight(s + sign * 0.433) - 0.241, 0, 0.87, 0.326, 1.847, 0xa29583)
  }
  const n = 41
  for (let i = 0; i < n; i++) {
    const a = (i * reach) / n,
      b = ((i + 1) * reach) / n - 0.007
    const w = 0.913 + 0.013 * Math.cos(i * 12.21)
    const colour = [0xc9bdab, 0xc0b8aa, 0xccbea8, 0xbfb5a3, 0xbfb09e][(i * i + 3 * i + Math.floor(i / 4)) % 5]
    f.box((a + b) / 2, deckHeight((a + b) / 2) - 0.053, 0, b - a, 0.095, 2 * w, colour)
    finish.face([at(a, 0, -w), at(a, 0, w), at(b, 0, w), at(b, 0, -w)], colour, [
      0,
      i + 0.001,
      2 * w,
      i + 0.001,
      2 * w,
      i + 0.999,
      0,
      i + 0.999,
    ])
    for (const d of [-0.71, 0.71]) rod(at(a + 0.12, 0, d), at(a + 0.12, 0.007, d), 0.0165, 0x4e463c)
  }
  // One triangular truss rail, on the north side only.
  const hand = (u, y) => at(u, y, 0.891)
  for (const [y, r, c] of [
    [0.153, 0.023, 0x674435],
    [1.021, 0.035, 0x824d38],
  ]) {
    rod(hand(0, y), hand(reach, y), r, c)
  }
  for (let j = 0; j <= 12; j++) {
    const s = (j * reach) / 12
    if (j % 2 === 0) rod(hand(s, -0.135), hand(s, 1.034), 0.028, 0x6b4436)
    if (j) rod(hand(s - reach / 12, j % 2 ? 0.154 : 1.02), hand(s, j % 2 ? 1.02 : 0.154), 0.021, 0x704331)
  }
  for (const [x, z, t] of crossings) {
    const { local, box } = frame(x, 0, z, t)
    // Leave a flangeway either side of both rails. The wood sits just
    // below the rail head and the shorter end boards step into the ballast.
    for (const d of [-1.91, -1.57, -1.28, -0.99, -0.506, -0.253, 0, 0.253, 0.506, 0.99, 1.28, 1.57, 1.91]) {
      const h = Math.abs(d) > 1.75 ? 0.17 : 0.298
      const wid = Math.abs(d) < 0.7 ? 0.246 : h < 0.2 ? 0.38 : 0.28
      const p = local(0, 0, d)
      box(0, H(p.x, p.z) + h - 0.098, d, 2.87, 0.169, wid, 0x756354)
      for (let j = 0; j < 2; j++) {
        const a = j * 1.44 - 1.44,
          b = a + 1.438
        const surface = (u, v) => {
          const p = local(u, 0, d + (v * wid) / 2)
          p.y = H(p.x, p.z) + h
          return p
        }
        apron.face([surface(a, -1), surface(a, 1), surface(b, 1), surface(b, -1)], j ? 0x98897c : 0x99846b, [
          0,
          d * 0.3,
          0,
          d * 0.3 + 0.067,
          0.48,
          d * 0.3 + 0.067,
          0.48,
          d * 0.3,
        ])
        for (const u of [a + 0.097, b - 0.097]) {
          const p = surface(u, 0)
          rod(p, p.clone().setY(p.y + 0.01), 0.021, 0x4a413b)
        }
      }
    }
  }
  // Recessed iron covers in concrete rings at the gravel turnout.
  for (const [x, z] of hatchCovers) {
    const { local, box } = frame(x, H(x, z), z, 0.34)
    for (const [y, h, r, c] of [
      [-0.13, 0.212, 0.612, 0xaba18f],
      [0.081, 0.024, 0.452, 0x534035],
      [0.1, 0.027, 0.385, 0x76503a],
    ]) {
      rod(local(0, y, 0), local(0, y + h, 0), r, c)
    }
    for (let j = 0; j < 20; j++) {
      const phi = (j * Math.PI) / 10
      box(Math.cos(phi) * 0.185, 0.13, Math.sin(phi) * 0.185, 0.245, 0.013, 0.016, 0x957053, phi)
    }
    rod(local(0, 0.126, 0), local(0, 0.136, 0), 0.076, 0x4e3a31)
  }
  finishSpan(finish, scene, assets, season)
}

// Different supports appear either side of the gravel road. Return the
// attachment points directly to the line builder so cables end on the trusses.
export function valleyTower({ x, z, angle, H, frame, rod, posts }) {
  const iron = 0x514d46,
    fix = 0x302e29
  if (x === 409 && z === 25.5) {
    const [a, b, t] = portal
    const { local, box } = frame(a, H(a, b), b, t)
    for (const side of [-1, 1]) {
      const d = side * 2.53
      rod(local(0, -1.2, d), local(0, 13.67, d), 0.166, 0x44372e)
      rod(local(-3.92, -1.61, d), local(0, 10.14, d), 0.138, 0x574537)
      for (const u of [0, -3.92]) {
        box(u, 0.22, d, 0.4, 3.5, 0.4, 0x82796b)
        for (const h of [0.84, 1.78]) box(u, h, d, 0.433, 0.085, 0.439, fix)
      }
      for (const h of [3.85, 7.96]) {
        rod(local(0, h, d), local(0, h + 3.73, -d), 0.066, 0x4c3d30)
      }
      for (const h of [10.84, 7.18]) {
        rod(local(0, h - 1.18, 0), local(0, h, side * 4.15), 0.084, iron)
        for (let j = 0; j < 8; j++)
          rod(local(0, h - 0.142 * j, side * 4.01), local(0, h - 0.142 * j - 0.094, side * 4.01), 0.124, fix)
      }
    }
    for (const h of [4.01, 7.18, 10.84, 11.53]) box(0, h, 0, 0.24, 0.212, h < 6 ? 5.5 : 8.75, 0x433c32)
    return [local(0, 9.76, -4.01), local(0, 9.76, 4.01), local(0, 6.1, -4.01), local(0, 6.1, 4.01)]
  }
  if ((x !== 391.4 || z !== 91.4) && (x !== 414.9 || z !== 8.1)) return null
  const { local, box } = frame(x, H(x, z), z, angle)
  const joint = (i, h, j) => {
    const r = Math.max(0.26, 2.56 - h * 0.134)
    return local(r * i, h, r * j)
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = joint(i, 0, j)
      posts.push(p.x, H(p.x, p.z) + .63, p.z, .42)
      box(2.56 * i, H(p.x, p.z) - H(x, z) + 0.084, 2.56 * j, 0.766, 1.1, 0.766, 0x89877d)
      for (let k = 0; k < 12; k++) {
        const h = k * 2,
          side = k % 2 ? 1 : -1
        rod(joint(i, h, j), joint(i, h + 2, j), 0.078, iron)
        rod(joint(i, h, j), joint(-i, h, j), 0.036, iron)
        if (i === side) rod(joint(i, h, j), joint(-i, h + 2, j), 0.05, iron)
        if (j === side) rod(joint(i, h, j), joint(i, h + 2, -j), 0.05, iron)
      }
    }
  for (const [side, h] of [
    [1, 13.98],
    [-1, 17.7],
    [1, 20.84],
    [-1, 13.98],
  ]) {
    for (const s of [-1, 1]) {
      const arm = (d, y) => local(s * (0.48 - 0.043 * d), y, side * d)
      rod(arm(0.4, h), arm(5, h), 0.06, iron)
      rod(arm(0.4, h + 1.59), arm(5, h), 0.053, iron)
      for (let j = 1; j < 5; j++) rod(arm(j, h + 1.69 - 0.33 * j), arm(j + 0.59, h), 0.03, iron)
    }
    for (let j = 0; j < 9; j++)
      rod(local(0, h - 0.132 * j, side * 4.91), local(0, h - 0.132 * j - 0.098, side * 4.91), 0.136, 0x3d4d43)
  }
  return [local(0, 16.56, -4.91), local(0, 19.7, 4.91), local(0, 12.84, -4.91), local(0, 12.84, 4.91)]
}

function utilityPoles({ H, frame, rod, cable }) {
  const hang = (a, b, d) => {
    let start = a
    for (let j = 1; j <= 14; j++) {
      const t = j / 14,
        end = a.clone().lerp(b, t)
      end.y -= 4 * d * t * (1 - t)
      cable(start, end, 0x383733)
      start = end
    }
  }
  const fixed = ([x, z, t = 1.18]) => frame(x, H(x, z), z, t)
  let previous
  for (const axis of [[278.3, -24.4, 0.096], [323.8, -21, 0.078], brace, [412.7, -41.9, -0.49]]) {
    const { box, local } = fixed(axis)
    const colour = axis === brace ? 0xd8d4c3 : 0x918578
    box(0, 4.95, 0, 0.241, 10.74, 0.232, colour)
    rod(local(3.56, -1.33, 0), local(0.036, 8.47, 0), 0.147, colour)
    box(0, 1.72, 0, 0.26, 0.175, 0.25, 0x484742)
    const wires = []
    for (let i = 0; i < 3; i++) {
      const h = 8.08 + i * 0.949
      box(0, h, 0, 0.114, 0.081, 2.578, 0x393d38)
      for (const side of [-1, 1]) {
        const w = side * 1.103
        for (let j = 0; j < 3; j++) box(0, h + 0.091 * j + 0.061, w, 0.166, 0.055, 0.166, 0x302e2c)
        wires.push(local(0, h + 0.283, w))
      }
    }
    if (previous) wires.forEach((p, j) => hang(previous[j], p, 1.41 - 0.027 * j))
    previous = wires
  }
  previous = null
  for (const axis of vergePosts) {
    const { local, box } = fixed(axis)
    rod(local(0, -0.18, 0), local(0, 7.79, 0), 0.114, 0x574636)
    box(0, 1.04, 0, 0.264, 2.57, 0.247, 0x887c6c)
    box(0, 7.349, 0, 0.119, 0.14, 1.57, 0x453d34)
    const wires = [-0.68, 0, 0.68].map((d) => local(0, d ? 7.551 : 7.88, d))
    wires.forEach((p, j) => {
      rod(p.clone().setY(p.y - 0.19), p, 0.079, 0x282d2a)
      if (previous) hang(previous[j], p, 1.018)
    })
    previous = wires
  }
  // Slim open floodlight mast visible beyond the service yard.
  const { local, box, flood } = fixed(mast)
  for (const side of [-1, 1])
    for (const d of [-1, 1]) {
      const a = (s, h) => local(s * (0.81 - h * 0.019), h, d * (0.81 - h * 0.019))
      rod(a(side, -0.5), a(side, 22), 0.071, 0x545551)
      for (let i = 0; i < 22; i += 2) {
        rod(a(side, i), a(-side, i + 2), 0.037, 0x444944)
        rod(
          a(side, i),
          local(0.78 * side - 0.019 * side * i, i + 2, -d * (0.78 - i * 0.019)),
          0.035,
          0x444944,
        )
      }
    }
  box(0, 22, 0, 3.31, 0.28, 2.637, 0x343937)
  for (const side of [-1, 1]) {
    box(0, 22.57, side * 1.22, 3.3, 1.17, 0.152, 0x383b3b)
    for (let i = -1; i < 2; i++) flood(i * 0.93, 22.63, side * 1.356, side, 1.34)
  }
}

// The tallest scrub is alder and birch with proper trunks. Between them only low bushes stay.
const upright = (x, z) => { const v = Math.sin(x * 12.99 + z * 78.23) * 43758.55; return v - Math.floor(v) }

export function creekBanks(ctx) {
  const { H, frame, rod, plants, random, shade, roadLookup, grass, strip, gravel, data, solid } = ctx
  utilityPoles(ctx)
  const lane = data.roads.find(([p, w, , name]) => name === 'Зелёная улица' && w === 3.45)[0]
  const between = (line, z) => {
    const i = line.findIndex((p) => p[1] <= z)
    if (i <= 0) return i < 0 ? line.at(-1)[0] : line[0][0]
    const [a, b] = line[i - 1],
      [c, d] = line[i]
    return a + ((c - a) * (z - b)) / (d - b)
  }
  // Remove grass generated on the enlarged white chip apron.
  const clear = (x, z) =>
    x > 351 && x < 370 && z > 3.1 + Math.max(0, x - 360) * 0.3 && z < 8.67 + Math.max(0, x - 360) * 0.36
  for (const arr of [plants.meadow, plants.grass]) {
    for (let i = arr.length - 4; i >= 0; i -= 4) if (clear(arr[i], arr[i + 2])) arr.splice(i, 4)
  }
  plants.trees.push(...trees)
  for (const axis of [portal, brace, mast, ...vergePosts, ...hatchCovers]) shade(axis[0], axis[1], 1.45, 0.31)
  const brush = (x, z, h) => {
    if (clear(x, z) || roadLookup.blocked(x, z, null, Math.max(0.59, 1.03 * h))) return
    // Keep the sightline from the junction to the bridge, including
    // the offset view south of the gravel turnout.
    if (
      x > 331 &&
      x < 367 &&
      z > -0.8 - h &&
      z < 11.4 + h &&
      Math.abs(z - (8.4 - 0.09 * (x - 346))) < h + 2.05
    )
      return
    if (x > 352 && x < 366 && z > 1.69 - h && z < 5.3) return
    const row = [x, H(x, z) - 0.08, z, h, random() < 0.51 ? 5 : random() < 0.72 ? 7 : 6, random() * 0.73, random() * 0.69, random()]
    if (h > 2.5) {
      const lot = upright(x, z)
      if (lot < 0.32) plants.trees.push([x, z, 1.32 * h, lot < 0.07 ? 0 : 2])
      if (lot < 0.32 || lot > 0.74) return
      row[3] = h = 0.44 * h
    } else if (h > 1.45 && z < 3 && x < 353) {
      // Saplings instead of a clipped hedge beside the bridge.
      const lot = upright(x, z)
      if (lot < 0.3) plants.trees.push([x, z, 1.85 * h, lot < 0.05 ? 0 : 2])
      if (lot < 0.3 || lot > 0.6) return
      row[3] = h = 0.55 * h
    }
    plants.shrubs.push(...row)
    if (h > 1.65) shade(x, z, h * 0.82, 0.15)
  }
  // Close, broken bands of scrub rather than a regular row of tall trees.
  for (let j = 0; j < 474; j++) {
    const z = random() * 165 - 55
    const depth = random()
    const x = between(lane, z) - 2.04 - depth * 10
    const h = (1.1 + 4.8 * depth) * (0.48 + 0.69 * random()) * (1 + 0.25 * Math.sin(z * 0.21))
    if (!(x < 362 && x > 353 && z > -0.6 && z < 13.43)) brush(x, z, h)
  }
  for (const [x, z, w, d, h, n] of [
    [339, -2, 16, 18, 5.4, 45],
    [346, 18.6, 17, 10, 5.26, 39],
    [345, 2.2, 11, 6, 2.96, 20],
    [356.7, 13.6, 9, 7, 5.43, 27],
    [353, 0.56, 6, 7, 5.31, 21],
    [362.67, 1.82, 4, 2.4, 1.56, 16],
    [334, 9, 8, 12, 3.9, 26],
    [380, -47, 27, 13, 5.1, 62],
    [382.4, -31, 6, 32, 4.94, 58],
    [339, -31, 11, 23, 4.39, 36],
    [410.7, 82, 6.44, 10, 2.05, 12],
    [397, -22, 19, 28, 4.37, 41],
    [391, -1.8, 22, 18, 5.23, 55],
    [409, 3, 16, 28, 5.53, 54],
    [406, 38.7, 18, 7, 2.5, 15],
    [426.6, 57, 21, 53, 4.17, 51],
    [398, 69, 7, 17, 1.48, 12],
    [404, 85, 8, 12, 2.61, 21],
    [403, 97, 12, 28, 4.79, 23],
    [334, -30, 8, 14, 3.81, 24],
  ]) {
    for (let j = 0; j < n; j++)
      brush(x + (random() - 0.5) * w, z + (random() - 0.5) * d, h * (0.46 + random() * 0.71))
  }
  for (let i = 0; i < 4550; i++) {
    const z = -51 + random() * 149
    const x = between(lane, z) + (random() - 0.29) * 27
    if (clear(x, z) || roadLookup.blocked(x, z, null, 0.222) || Math.hypot(x - 382, z - 25) < 2.65) continue
    const h = 0.139 + random() ** 2 * 0.39
    plants.meadow.push(x, H(x, z) - 0.033, z, h)
    if (i % 7 === 0 && x > 373 && z < 60 && !roadLookup.blocked(x, z, null, 1.63))
      plants.grass.push(x, H(x, z) - 0.054, z, h * 0.765)
    if (i % 13 === 0 && x > 378 && z < 32) plants.flowers.push(x, H(x, z), z, h * 1.31)
  }
  for (const [x, z, h] of [
    [343.2, 15.76, 1.86],
    [346.11, 14.7, 1.17],
    [341.25, 13.54, 1.2],
    [341.33, 3.4, 1.1],
    [345.9, 2, 1.5],
    [347.22, 4.38, 0.89],
  ])
    brush(x, z, h)
  // Reeds along the margins and low loose aggregate at the fork.
  for (let i = 0; i < 390; i++) {
    const z = random() * 21 - 5,
      x = 344 + (random() > 0.5 ? 1 : -1) * (1.12 + random() * 2.64)
    if (!roadLookup.blocked(x, z, null, 0.28))
      plants.meadow.push(x, H(x, z) - 0.06, z, 0.365 + 0.498 * random())
  }
  for (let i = 0; i < 162; i++) {
    const a = 2.39996 * i,
      r = Math.sqrt(random()),
      x = 354.97 + r * 1.37 * Math.cos(a),
      z = 8.29 + r * Math.sin(a)
    const { local } = frame(x, H(x, z), z, a)
    rod(
      local(0, -0.075, 0),
      local(0.028, (1 - r) * 0.352 + random() * 0.14, 0.04),
      0.05 + random() * 0.154,
      random() < 0.45 ? 0x938b82 : 0xc2bdb4,
    )
  }
  creekDeadwood({ H, rod, V: frame(0, 0, 0, 0).local })
  // The pitched roof on the garden side appears through the shrubs.
  const [a, b, t] = glasshouse
  const { box, local } = frame(a, H(a, b), b, t)
  box(0, 0.46, 0, 6.1, 2.36, 3.01, 0x939d8b)
  for (const end of [-3.05, 3.05]) {
    solid.face(
      [local(end, 1.62, -1.534), local(end, 2.39, 0), local(end, 1.62, 1.534)],
      0xb8c2b4,
      null,
      [0, 1, 2],
    )
    for (const d of [-1.534, -0.43, 0.43, 1.534]) box(end, 0.79, d, 0.069, 1.76, 0.071, 0x6e6f65)
    box(end, 1.649, 0, 0.07, 0.056, 3.081, 0x72786d)
    box(end, 0.73, 0, 0.083, 1.76, 0.81, 0xa6b2a8)
    box(end, 0.672, 0, 0.101, 0.043, 0.88, 0x646d63)
  }
  for (let i = 0; i < 13; i++) {
    const x = a - 3.12 + 1.13 * Math.sin(2.41 * i),
      z = b - 4 + 0.69 * i,
      h = 1.21 + 0.42 * Math.cos(i * 1.77)
    plants.shrubs.push(x, H(x, z) - 0.13, z, h, 5 + (i % 3), 0.27, 0.14 + (i % 4) * 0.16, 0.41)
    shade(x, z, h * 0.82, 0.18)
  }
  for (const side of [-1, 1]) {
    const roof = (u, v) => local(u, 2.39 - v * 0.752, side * 1.534 * v)
    for (let j = 0; j < 8; j++) {
      const x = j * 0.764 - 3.056
      solid.face(
        [roof(x, 0), roof(x, 1), roof(x + 0.764, 1), roof(x + 0.764, 0)],
        j % 3 ? 0xc0c4b7 : 0xd4d5cb,
      )
      rod(roof(x, 0), roof(x, 1), 0.032, 0x65675c)
      rod(roof(x, 1), local(x, -0.69, side * 1.534), 0.031, 0x757269)
    }
  }
  rod(local(-3.056, 2.4, 0), local(3.056, 2.4, 0), 0.054, 0x625d51)
  const bend = data.roads.find(([p, w]) => w === 7.5 && p[0][0] === 577)[0]
  for (let i = 0; i < 310; i++) {
    const z = 171 + random() * 227
    const side = i % 2 ? 1 : -1
    const x = between(bend, z) + side * (5.8 + random() * 7.9)
    if (i % 19 === 0 && !roadLookup.blocked(x, z, null, 4.5)) plants.trees.push([x, z, 11 + random() * 6, 1])
    brush(x, z, 0.43 + random() ** 2 * 3.23)
  }
  for (const [x, z] of [
    [267, 317.8],
    [249.6, 243.4],
    [276, 373.66],
  ]) {
    strip(
      gravel,
      [
        [x - 2, z + 0.21],
        [x + 2, z - 0.21],
      ],
      4.92,
      0.061,
      0xb7aba0,
      4.78,
    )
    for (const side of [-1, 1]) grass(x, z + 3.48 * side, 6, 2, 86)
  }
}
