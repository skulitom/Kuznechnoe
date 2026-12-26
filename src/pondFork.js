import * as T from 'three'
import { paving } from './paving.js'
import { addCrown } from './treePlacement.js'
import { looseGround, strewn } from './grit.js'

// The pond road runs west to east, the two ruts leave it towards the north.
// A common pair of signed distances lets both roads and their verge share a
// surface at the fork. UV coordinates are in metres here, even at the join.
export function pondAxes(data) {
  const lane = data.roads?.find(([p]) => p.some(([x, z]) => x === 644.4 && z === -86.3))?.[0]
  const spur = data.roads?.find(([p, w]) => w === 3 && p[0]?.[0] === 580.1 && p[0][1] === -118.6)?.[0]
  if (!lane || !spur) return null
  const left = lane.findIndex(([x]) => x === 537.7)
  const right = lane.findIndex(([x]) => x === 596.2)
  const end = spur.findIndex(([, z]) => z === -167.8)
  if (left < 1 || right <= left || end < 1) return null
  function offsets(points, axis) {
    const spans = points.slice(1).map((b, i) => {
      const a = points[i]
      const slope = (b[1 - axis] - a[1 - axis]) / (b[axis] - a[axis])
      return { a, b, slope, d: Math.hypot(1, slope) }
    })
    return (x, z) => {
      const u = axis === 0 ? x : z,
        v = axis === 0 ? z : x
      const { a, slope, d } = spans.find((s) => s.b[axis] >= u) ?? spans.at(-1)
      return (v - a[1 - axis] - (u - a[axis]) * slope) / d
    }
  }
  const through = offsets(lane.slice(left - 1, right + 2), 0)
  const branch = offsets(spur.slice(0, end + 2).reverse(), 1)
  return { lane, spur, left, right, end, through, branch }
}

export function forkPaving({ axes, H, Batch, scene, assets, season }) {
  const { through, branch } = axes
  const pad = new Batch()
  const white = new T.Color(0xffffff)
  const point = (x, z) => [x, z, through(x, z), branch(x, Math.min(z, -118.6))]
  // Tile the road once, including both arms, with a short overlap onto the
  // ordinary gravel outside the three ends. Split on the ground diagonals.
  for (let z = -168; z < -104; z += 2) {
    for (let x = 536; x < 598; x += 2) {
      if (Math.abs(through(x + 1, z + 1)) > 6 && (z > -116 || Math.abs(branch(x + 1, z + 1)) > 6)) continue
      paving(pad, [point(x, z), point(x, z + 2), point(x + 2, z + 2), point(x + 2, z)], 0.084, white, H)
    }
  }
  const mesh = pad.finish(scene, assets.gravel_road)
  mesh.material.userData.pavement = mesh.material.userData.unpaved = true
  mesh.material.onBeforeCompile = (s) => {
    s.uniforms.aggregate = { value: assets.rocky_gravel }
    s.uniforms.season = season
    s.fragmentShader =
      'uniform sampler2D aggregate; uniform vec3 season;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '')
    pondGravel(s, assets, 'fork')
    looseGround(s, assets)
  }
  return mesh
}

// Carry the same loose granite and packed snow a short way onto each
// connecting strip. Distances in the centre mesh come from the two roads,
// while each outer strip only needs its own transverse coordinate.
export function pondGravel(s, assets, part) {
  s.uniforms.laneSand = { value: assets.gravel_road }
  s.uniforms.laneGrass = { value: assets.grass_ground }
  const v = 'varying vec2 forkPos;\n'
  s.vertexShader =
    v + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n forkPos=position.xz;')
  const approach =
    part === 'fork'
      ? 'float coverage=1.;vec2 lanes=vMapUv;'
      : part === 'through'
        ? `
    float coverage=smoothstep(522.,535.,town.x)*(1.-smoothstep(600.,667.,town.x))*smoothstep(-134.,-127.,town.y)*(1.-smoothstep(-69.,-58.,town.y));
    vec2 lanes=vec2((vMapUv.x-.5)*4.24,12.);
  `
        : `
    float coverage=smoothstep(-188.,-169.,town.y)*(1.-smoothstep(-166.,-163.,town.y))*(1.-smoothstep(7.,12.,abs(town.x-579.)));
    vec2 lanes=vec2(12.,(vMapUv.x-.5)*3.47);
  `
  s.fragmentShader =
    v +
    `uniform sampler2D laneSand, laneGrass;
    float grassClumps(vec2 p) {
      vec2 u = fract(p);
      u = u*u*(3.-2.*u);
      vec2 k = floor(p);
      vec4 h = dot(k,vec2(1.,59.))+vec4(0.,1.,59.,60.);
      vec4 r = fract(h*.1031);
      r *= (r+33.33)*(r+r);
      r = fract(r);
      return mix(mix(r.x,r.y,u.x),mix(r.z,r.w,u.x),u.y)-.5;
    }
    ` +
    s.fragmentShader.replace(
      '#include <alphamap_fragment>',
      `
    {
     vec2 town=forkPos;
     ${approach}
     if(coverage>0.){
      vec2 q=town-vec2(580.1,-118.6);
      float d=-q.y;
      float road=abs(lanes.x);
      float branch=abs(lanes.y+.058*sin(d*1.37)+.044*sin(d*.61));
      float grit=texture2D(aggregate,q*.77).g;
      float pieces=texture2D(aggregate,q*1.71).r;
      float soil=texture2D(laneSand,q*.23).r;
      float dust=texture2D(laneSand,q*vec2(.64,.51)).g;
      float patchiness=texture2D(aggregate,q*.19).g;
      float scuff=.73*(patchiness-.27)+.52*(grit-.27)+.36*(dust-.3);
      // The two pale ruts fan out over a triangle of crushed pink stone.
      float mouth=1.-smoothstep(.1,4.5,d);
      float flare=1.-smoothstep(1.4,8.7,abs(q.x-1.45));
      float rim=road-1.77-flare*(lanes.x<0.?1.14:.52);
      float apron=max(branch-1.49-mouth*1.39,-d-.46);
      float shoulder=min(rim,apron)+scuff;
      if(shoulder>.23 && coverage>.98 && !(shoulder<.7 && ${strewn('shoulder-.23')}))discard;
      float tyre=abs(branch-.637-.12*mouth+.044*sin(2.13*lanes.y+d*1.4));
      // Broken patches of weed and fine pink spoil in the centre strip.
      float fleck=texture2D(laneGrass,q.yx*.73).g;
      float mottling=.78*(grit-.27)+.48*(pieces-.37)+.95*(fleck-.32)+.87*(patchiness-.27);
      float spread=.91*grassClumps(q*vec2(2.8,1.92))+.66*grassClumps(q*8.3)+.32*grassClumps(q*25.7);
      spread*=1.-smoothstep(.04,.22,fwidth(d));
      float trace=clamp(tyre+.74*scuff+.46*mottling+.62*spread+.08*smoothstep(2.,7.,d),0.,1.);
      float arm=1.-smoothstep(1.86,3.67,branch);
      float green=smoothstep(.27,.41,trace)*smoothstep(-.8,2.58,d+1.45*spread)*arm;
      green=max(green,smoothstep(.14,.57,mottling)*smoothstep(-1.51,.54,d)*arm*.82);
      green*=smoothstep(-.54,-.16,spread+.14*smoothstep(1.,4.,d));
      float bare=smoothstep(.1,.57,branch-1.04);
      float wild=smoothstep(.04,.39,shoulder+.35*patchiness);
      float mask=max(green,wild);
      mask*=clamp(.97+spread*.77,.25,1.);
      float rut=1.-smoothstep(.114,.41,abs(road-.83)+scuff*.21);
      float path=smoothstep(-.08,2.7,d)*arm;
      float compact=mix(.28+.45*rut,.21+.54*(1.-smoothstep(.01,.32,tyre)),path);
      float warm=clamp((.42*soil+.35*dust+.54*grit+.42*pieces)*1.43,.29,1.53);
      // The stones themselves come from grit.js.
      float grain=mix(.68,mix(warm*warm,warm,compact),.45);
      vec3 gravel=mix(vec3(.399,.353,.328),vec3(.562,.513,.46),compact)*grain;
      float coarse=clamp(.6*grit+.48*pieces+1.04*patchiness+.38,.41,1.75);
      gravel*=vec3(1.18,1.087,.946)*mix(1.,mix(coarse*coarse,coarse,compact),.4);
      gravel*=1.-.23*bare*path;
      // Pale stone dust between the gardens and the causeway, with
      // coarser exposed chips at the worn edges and in the ruts.
      float powder=(1.-path)*smoothstep(-.18,.63,1.72-road-.56*scuff);
      vec3 fines=vec3(.53,.462,.383)*(.38+.74*soil+.46*dust+.39*patchiness+.32*grit);
      gravel=mix(gravel,fines,.62*powder);
      gravel*=1.-.26*smoothstep(1.32,1.98,road)*(1.-arm);
      vec3 leaves=texture2D(laneGrass,q/3.8).rgb*vec3(.43,.66,.248)*clamp(.47+1.84*fleck,.64,1.36);
      vec3 turf=mix(leaves,vec3(.164,.087,.034)*(.52+1.87*grit),.3*season.y);
      turf*=1.-.42*green;
      turf+=vec3(.019,.04,.009)*fleck*green;
      float tufts=smoothstep(.15,.84,mask+1.52*(grit-.27)+1.44*(patchiness-.27)+.38*(pieces-.41));
      float grown=.93*max(tufts,green*.82);
      vec3 color=mix(gravel,turf*clamp(warm,.64,1.31),grown);
      float wheel=mix(rut,1.-green,path);
      vec3 snow=vec3(.74,.796,.88)*(.74+.83*dust-.145*wheel);
      vec3 result=mix(color,snow,season.z*(.95-.055*tufts));
      diffuseColor.rgb=mix(diffuseColor.rgb,result,coverage);
      stony=mix(stony,shoulder>.23?1.:mix(.55,.2,compact)*(1.-grown)*(1.-.85*season.z),coverage);
      sandy=mix(sandy,.5*season.z,coverage);
     }
    }
    #include <alphamap_fragment>
  `,
    )
}

// Bases located by sightlines down both arms of the fork. The concrete
// collar is low and passable, the braced wooden pole blocks the walker.
export const collar = [584.02, -123.61]
export const forkPosts = [
  [576.28, -122.24],
  [579.56, -125.61],
  [581.06, -129.95],
  [577.44, -155.18],
]
// Willow stools sit below the causeway. Branches fan along the bank
// so the crowns screen the pond without reaching into the wheel tracks.
export function pondWillows({ H, rod, plants }) {
  for (const [x, z, height] of [
    [563.3, -122.76, 4.89],
    [566.42, -122.82, 6.61],
    [569.8, -123.05, 5.38],
    [572.81, -123.68, 5.14],
    [575.1, -124.45, 4.78],
    [578.2, -126.9, 5.25],
    [579.82, -106.1, 5.66],
  ]) {
    const foot = new T.Vector3(x, H(x, z) - 0.24, z)
    for (let i = 0; i < 5; i++) {
      const span = i - 2
      const t = x * 3.74 + i * 2.38
      const tip = foot.clone().add(new T.Vector3(
        span * 0.76 + 0.23 * Math.sin(t),
        height * (0.72 - 0.06 * Math.abs(span)) + 0.31 * Math.cos(t),
        Math.sin(t) * 0.61,
      ))
      const bend = foot.clone().lerp(tip, 0.47)
      bend.x += 0.27 * Math.sin(2.8 * t)
      rod(foot, bend, 0.042, 0x4a4134)
      rod(bend, tip, 0.026, 0x514537)
      rod(bend, tip.clone().add(new T.Vector3(0.75 * Math.sin(t), -0.23, 0.41)), 0.014, 0x574c3d)
      for (const sign of [-1, 1]) {
        const twig = new T.Vector3(sign * 0.43 + 0.3 * Math.sin(t), 0.66 + 0.3 * Math.cos(t + sign), sign * 0.33)
        rod(tip, tip.clone().add(twig), 0.009, 0x473d31)
      }
      addCrown(plants, tip.x, tip.y - 1.3, tip.z, height * 0.57, 4 + (i % 4), 0.32, 0.41, i * 0.19, 1.3 / (height * 0.57))
    }
  }
}

export function pondFixtures({ H, frame, rod, cable, tops, solid }) {
  const [x, z] = collar
  const { local } = frame(x, H(x, z), z, 0)
  const ring = (angle, r, h) => local(r * Math.cos(angle), h, r * Math.sin(angle))
  const brown = 0x554532
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      b = ((i + 1) * Math.PI) / 16
    const point = (t, r, y) => ring(t, r, y + 0.035 * Math.sin(t) + 0.006 * Math.sin(7 * t))
    const p = (t) => point(t, 0.409, 0.232),
      q = (t) => point(t, 0.249, 0.232)
    tops.face([p(a), q(a), q(b), p(b)], [0xc2ac8d, 0xb7a180, 0xb29a78, 0xb9a483][i % 4])
    solid.face([p(b), p(a), point(a, 0.409, -0.096), point(b, 0.409, -0.096)], 0x776754)
    solid.face([q(a), q(b), point(b, 0.249, 0.091), point(a, 0.249, 0.091)], i % 3 ? brown : 0x483628)
  }
  rod(local(0, -0.01, 0), local(0, 0.115, 0), 0.245, 0x271f16)
  for (const i of [1, 1.8, 3.8, 4.1, 5.57]) rod(ring(i, 0.025, 0.117), ring(i, 0.254, 0.147), 0.009, 0x493821)
  const [, foot, toe, next] = forkPosts
  const base = (pos, height) => new T.Vector3(pos[0], H(...pos) + height, pos[1])
  const contact = base(foot, 7.92)
  const at = (a, b, c) => contact.clone().add(new T.Vector3(a, b, c))
  rod(base(foot, -0.27), at(0, 0.42, 0), 0.132, 0x302820)
  const anchor = base(toe, -0.45)
  const brace = at(0.08, -0.08, 0)
  rod(anchor, brace, 0.111, 0x453827)
  // The low crosspiece follows the sloping leg, just above the undergrowth.
  const joint = anchor.clone().lerp(brace, 0.255)
  const rail = new T.Vector3(contact.x, joint.y, contact.z)
  rod(rail, joint, 0.068, 0x6b5c4c)
  for (const end of [rail, joint]) {
    rod(end.clone().add(new T.Vector3(0, -0.04, 0)), end.clone().add(new T.Vector3(0, 0.04, 0)), 0.146, 0x342e28)
    rod(end, end.clone().add(new T.Vector3(0.163, 0, 0.056)), 0.028, 0x8c8175)
  }
  for (const pos of [foot, toe, next]) {
    const { box } = frame(pos[0], H(...pos), pos[1], 0.16)
    box(0.055, 0.695, 0, 0.194, 1.95, 0.271, 0x827861)
    for (const y of [0.26, 1.42, 1.6]) box(0, y, 0, 0.32, 0.043, 0.298, 0x292720)
  }
  for (const t of [0.33, 0.46, 0.81, 0.84, 0.91]) {
    rod(anchor.clone().lerp(brace, t), anchor.clone().lerp(brace, t + 0.009), 0.126, 0x211f1b)
  }
  rod(base(next, -0.25), base(next, 7.68), 0.113, 0x463b2d)
  for (const offset of [-0.615, 0.615]) {
    const p = at(offset, -0.331, 0)
    const end = base(next, 7.21)
    end.x += offset
    for (const u of [p, end]) {
      rod(u.clone().add(new T.Vector3(-offset, 0, 0)), u, 0.054, 0x383830)
      rod(u, u.clone().add(new T.Vector3(0, 0.238, 0)), 0.024, 0x443a31)
      for (const h of [0.066, 0.126, 0.186])
        rod(
          u.clone().add(new T.Vector3(0, h, 0)),
          u.clone().add(new T.Vector3(0, h + 0.032, 0)),
          0.071,
          0x241f1c,
        )
    }
    const pin = p.clone().add(new T.Vector3(0, 0.19, 0))
    cable(at(0, -0.89, 0), p)
    const tie = base(forkPosts[0], 7.06 + offset * 0.38)
    let prev = tie
    for (let i = 1; i <= 8; i++) {
      const t = i / 8
      const v = tie.clone().lerp(pin, t)
      v.y -= 0.68 * t * (1 - t)
      cable(prev, v, 0x322c24)
      prev = v
    }
    for (let i = 1; i <= 16; i++) {
      const t = i / 16
      const v = pin.clone().lerp(end, t)
      v.y += 0.19 * t - 1.87 * t * (1 - t)
      cable(prev, v, 0x342f29)
      prev = v
    }
  }
}

export function trimPondVerge(plants, data, H) {
  const axes = pondAxes(data)
  if (!axes) return plants
  const { through, branch } = axes
  const inside = (x, z) => x > 533 && x < 601 && z > -161 && z < -94
  // Leave a low triangle of grass on the southern bank. Keep shrub cards
  // clear of the gravel even when they turn to face the camera.
  const inMeadow = (x, z) => x > 578.5 && x < 597 && z > -115.5 && z < -96
  const nearFork = (x, z) => Math.hypot(x - 581, z + 119) < 5.5
  const edge = (x, z) =>
    Math.min(
      Math.abs(through(x, z)) - (nearFork(x, z) ? 2.28 : 1.56),
      Math.max(Math.abs(branch(x, Math.min(-118.6, z))) - 1.31, z + 118.35),
    )
  const grove = plants.trees.filter(
    ([x, z, h]) => !inside(x, z) || (!inMeadow(x, z) && edge(x, z) > h * 0.218),
  )
  const shrubs = []
  for (let i = 0; i < plants.shrubs.length; i += 8) {
    const row = plants.shrubs.slice(i, i + 8),
      [x, , z, h] = row
    if (inside(x, z)) {
      if (inMeadow(x, z) || nearFork(x, z)) continue
      const gap = edge(x, z)
      if (gap < 0.47) continue
      const gapInWillows = x > 545 && x < 558 && z < -120
      // Keep short shoots on the footpath to the fishing spot. The tall
      // screen of willows on the water's edge stays behind it.
      const fishingGap = x > 565 && x < 571.1 && z > -118 && z < -115.8
      row[3] = Math.min(
        h,
        gap * 1.12,
        fishingGap ? .23 : 5,
        gapInWillows ? 0.62 + 0.37 * Math.sin(0.85 * x) + 0.19 * Math.cos(2.24 * x) : 5,
      )
    }
    shrubs.push(...row)
  }
  function clear(set) {
    const out = []
    for (let i = 0; i < set.length; i += 4) {
      const x = set[i],
        z = set[i + 2],
        h = set[i + 3]
      if (inside(x, z)) {
        if (Math.hypot(x - collar[0], z - collar[1]) < 0.44) continue
        const strip = Math.abs(branch(x, z))
        if (z < -122.7 && strip < 0.19 && h < 0.31) {
          out.push(x, H(x, z) + 0.049, z, h * 0.58)
          continue
        }
        if (edge(x, z) < 0.23 * h || nearFork(x, z)) continue
      }
      out.push(x, set[i + 1], z, h)
    }
    return out
  }
  const grass = clear(plants.grass),
    meadow = clear(plants.meadow),
    flowers = clear(plants.flowers)
  let seed = 78531
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  // Clear the mouth of the turn, with taller pines rising beyond the ruts.
  for (const t of [
    [564.35, -116.28, 10.88, 3],
    [575.63, -112.7, 7.75, 2],
    [587.63, -129.5, 8.53, 1],
    [578.56, -143.93, 13.38, -2],
    [584.41, -149.82, 15.31, -2],
    [591.6, -104.62, 6.29, 2],
    [584.27, -101.04, 7.68, 1],
    [596.18, -115.17, 8.61, 3],
  ])
    grove.push(t)
  // Keep the taller willows in clumps, with glimpses of water between the poles.
  for (let i = 0; i < 49; i++) {
    const x = 557.5 + 17 * rand(),
      z = -122.08 - 1.36 * rand()
    const h = Math.min(edge(x, z) * 1.06, 1.35 + rand() * 1.72)
    if (h > 0.48) shrubs.push(x, H(x, z) - 0.1, z, h, 4 + (i % 4), rand() * 0.76, rand(), rand())
  }
  for (let i = 0; i < 640; i++) {
    const x = 568 + rand() * 33,
      z = -141 + rand() * 39
    if (nearFork(x, z)) continue
    const gap = edge(x, z)
    const close = x > 583 && z < -123
    const lowBank = x > 584 && x < 591 && z > -125.8 && z < -117
    const tall = close || (x > 592 && z < -114) || (x < 577 && z < -121)
    if (gap < 0.64 || (!tall && !inMeadow(x, z))) continue
    const height = lowBank ? 0.48 + rand() * 0.82 : tall ? 1.67 + rand() * 2.98 : 0.26 + rand() * 0.57
    const h = Math.min(gap * 1.08, height)
    shrubs.push(x, H(x, z) - 0.16, z, h, 4 + (i % 4), rand() * 0.74, rand(), rand())
  }
  // The July view has a continuous willow screen behind the pole. Follow
  // the dry lip of each pond, leaving the meadow and the fork itself low.
  function bank(x, z, height, i) {
    const gap = edge(x, z)
    const h = Math.min(height, (gap - 0.5) * 1.28)
    if (h < 0.6) return
    shrubs.push(x, H(x, z) - 0.09, z, h, 4 + (i % 4), rand() * 0.58, rand() * 0.53, rand())
  }
  for (let i = 0; i < 44; i++) {
    bank(561 + i * 0.32, -122.66 - rand() * 0.38, 2.3 + rand(), i)
    bank(575.1 + rand() * 2.75, -123.43 - i * 0.3, 3.8 + rand() * 1.52, i)
    bank(578.48 + rand() * 2.35, -113.12 + i * 0.36, 2.55 + rand() * 1.93, i)
  }
  for (let i = 0; i < 2900; i++) {
    const x = 571 + rand() * 28,
      z = -136 + rand() * 34,
      gap = edge(x, z)
    if (z < -121.4 && Math.abs(branch(x, z)) < 0.25) {
      grass.push(x, H(x, z) + 0.069, z, 0.06 + rand() * 0.15)
      continue
    }
    if (gap < -0.17 || Math.hypot(x - collar[0], z - collar[1]) < 0.44) continue
    const h = (0.29 + rand() * 0.81) * Math.max(0.17, Math.min(1, 0.72 * gap))
    const y = H(x, z)
    if (i % 3) meadow.push(x, y - 0.018, z, h)
    else grass.push(x, y - 0.035, z, h)
    if (i % 37 === 0 && gap > 1.41 && z < -130)
      flowers.push(x, y, z, 0.71 * h)
  }
  return { trees: grove, shrubs, grass, meadow, flowers }
}
