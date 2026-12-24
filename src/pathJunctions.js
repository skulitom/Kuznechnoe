import * as T from 'three'
import { drape } from './paving.js'
import { roadIndex } from './roads.js'
import { gravelWidth } from './roadSurface.js'
import { looseGround } from './grit.js'

// Record the actual strips, after local reroutes, width changes and grading.
// Each half-edge points away from its shared centre. A bend inside one strip
// already has a continuous texture and a miter, so leave it alone.
// `wooded` tells where a path runs under trees.
export function pathNetwork(wooded) {
  const nodes = new Map()
  const paved = new Map(), wide = 16
  // How far a line carries on in much the same direction.
  function straight(points, i, step, limit = .985) {
    const x = points[i + step].x - points[i].x, z = points[i + step].z - points[i].z
    const length = Math.hypot(x, z)
    let run = length
    for (let k = i + step; points[k + step]; k += step) {
      const u = points[k + step].x - points[k].x, v = points[k + step].z - points[k].z
      const l = Math.hypot(u, v)
      if (l > .01 && u * x + v * z < limit * l * length) break
      run += l
    }
    return run
  }
  function pave(points, width, height, tone, station) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], r = width / 2
      const part = { points, i, width, height, tone, station }
      for (let u = Math.floor((Math.min(a.x, b.x) - r) / wide); u <= Math.floor((Math.max(a.x, b.x) + r) / wide); u++)
        for (let v = Math.floor((Math.min(a.z, b.z) - r) / wide); v <= Math.floor((Math.max(a.z, b.z) + r) / wide); v++) {
          const key = u * 65536 + v
          if (!paved.has(key)) paved.set(key, [])
          paved.get(key).push(part)
        }
    }
  }
  // A lane is sometimes mapped only as far as the middle of a road, with no
  // shared point, or turns off again right beside one. Give the junction both
  // directions of any road within reach, so it stays behind their edges.
  function beside({ x, z, arms }, reach) {
    const near = new Map()
    for (let u = Math.floor((x - reach) / wide); u <= Math.floor((x + reach) / wide); u++)
      for (let v = Math.floor((z - reach) / wide); v <= Math.floor((z + reach) / wide); v++)
        for (const part of paved.get(u * 65536 + v) ?? []) {
          const a = part.points[part.i - 1], b = part.points[part.i]
          const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz
          if (part.width < 2.4 || d2 < 1e-4) continue
          const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / d2))
          const d = Math.hypot(x - a.x - t * dx, z - a.z - t * dz) - part.width / 2
          if (d < reach && d < (near.get(part.points)?.d ?? Infinity)) near.set(part.points, { d, part })
        }
    const found = []
    for (const { d, part: { points, i, width, height, tone, station } } of near.values()) {
      const a = points[i - 1], b = points[i]
      let dx = b.x - a.x, dz = b.z - a.z
      const length = Math.hypot(dx, dz)
      if (length < .01) continue
      dx /= length
      dz /= length
      const s = (x - a.x) * dx + (z - a.z) * dz
      const side = (x - a.x) * dz - (z - a.z) * dx
      // Its own arms already describe a road that shares this point.
      if (arms.some(r => r.surface === 'asphalt' && r.width === width && Math.abs(side) < .1 && Math.abs(r.dx * dx + r.dz * dz) > .9)) continue
      const arm = { width, height, surface: 'asphalt', tone, station, past: true, inside: d < -.3 }
      const ahead = straight(points, i - 1, 1) - s, behind = straight(points, i, -1) - length + s
      if (ahead < .1 || behind < .1) continue // it stops short of this point
      found.push({ ...arm, dx, dz, length: ahead, side }, { ...arm, dx: -dx, dz: -dz, length: behind, side: -side })
    }
    return found
  }
  function add(points, width, height, surface, tone = 0x808080, station = 0) {
    if (points.length < 2) return
    if (surface === 'asphalt') pave(points, width, height, tone, station)
    const last = points.length - 1
    const closed = points[0].x === points[last].x && points[0].z === points[last].z
    for (let i = 0; i < points.length; i++) {
      const { x, z } = points[i]
      const key = x + ',' + z
      let node = nodes.get(key)
      if (!node) {
        node = { x, z, arms: [], height, end: false }
        nodes.set(key, node)
      }
      node.height = Math.max(node.height, height)
      if (!closed && (i === 0 || i === last)) node.end = true
      for (const j of [i - 1, i + 1]) {
        if (!points[j]) continue
        const dx = points[j].x - x, dz = points[j].z - z
        const length = Math.hypot(dx, dz)
        if (length < 0.01) continue
        const run = straight(points, i, j - i, surface === 'asphalt' ? .985 : .995)
        node.arms.push({ dx: dx / length, dz: dz / length, length, run, width, height, surface, tone, station })
      }
    }
  }
  // `paved` tells where a yard or a forecourt covers the ground.
  function junctions(paved) {
    const joins = []
    for (const node of nodes.values()) {
      // A path that carries on under a forecourt leaves no mark on it.
      const arms = !paved ? node.arms : node.arms.filter(({ surface, dx, dz, length }) => surface !== 'foot' ||
        ![.55, .75, 1].every(t => paved(node.x + t * dx * Math.min(length, 8), node.z + t * dz * Math.min(length, 8))))
      let a = arms, height = node.height
      // A lane mapped to the middle of a road it shares no point with.
      if (node.end && a.length === 1 && a[0].surface !== 'asphalt' && a[0].surface !== 'foot')
        a = [...a, ...beside(node, 0).filter(r => r.inside)]
      if (a.length < 2 || (a.length === 2 && !node.end)) continue
      // Both of these already have a continuous surface of their own.
      if (a.every(r => r.surface === 'asphalt') || a.every(r => r.surface === 'foot')) continue
      if (a.length === 2 && a[0].surface === a[1].surface && a[0].width === a[1].width &&
          a[0].dx * a[1].dx + a[0].dz * a[1].dz < -0.995) continue
      // More room for the long taper between two roads that fork gradually.
      const half = Math.max(...a.map(r => r.width)) / 2
      let reach = half * 2 + 1.55
      let through = null, score = 0
      for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < i; j++) {
          const u = a[i], v = a[j]
          const cosine = u.dx * v.dx + u.dz * v.dz
          // Follow one likely through route. Prefer wide, nearly opposite
          // approaches and let the other tracks fade as they turn onto it.
          if (u.surface !== 'asphalt' && v.surface !== 'asphalt' &&
              u.surface !== 'foot' && v.surface !== 'foot' && cosine < -0.5 &&
              Math.min(u.width, v.width) >= 2.5) {
            const weight = -(u.width + v.width) * cosine
            if (weight > score) {
              score = weight
              through = [u, v]
            }
          }
          if (cosine > 0.45 && cosine < 0.998) {
            const overlap = (u.width + v.width) / Math.sqrt(8 * (1 - cosine))
            reach = Math.max(reach, Math.min(u.length, v.length, overlap) + 1.4)
          }
        }
      }
      // Room for the mouth of a lane where it widens to meet the kerb line.
      const mouth = a.filter(r => r.surface === 'asphalt').length > 1 ? 1.3 : 0
      const radius = Math.min(reach + mouth, 10)
      if (a === arms) a = [...a, ...beside(node, radius)]
      for (const arm of a) {
        if (arm.past) height = Math.max(height, arm.height)
        if (arm.surface !== 'foot' || !wooded) continue
        const at = Math.min(arm.length, 4)
        arm.wood = [.25, .5, .75, 1].filter(t => wooded(node.x + t * at * arm.dx, node.z + t * at * arm.dz)).length / 4
      }
      joins.push({ ...node, arms: a, height, through, radius, core: half + 0.6 + mouth })
    }
    return joins
  }
  return { add, junctions, beside, nodes }
}

// Include the same loose margins as the adjoining roads.
function halfWidth({ surface, width }) {
  return (surface === 'gravel' ? gravelWidth(width) : width) / 2
}

// Check the newly rounded corners after planting. This preserves the seed
// sequence along the route and leaves foliage attached to tree trunks alone.
export function trimJunctions(joins, plants) {
  const edges = []
  for (const { x, z, arms, radius } of joins) {
    for (const arm of arms) {
      if (arm.surface === 'asphalt') continue
      const half = halfWidth(arm)
      const d = Math.min(arm.length, radius - half)
      edges.push([[[x, z], [x + d * arm.dx, z + d * arm.dz]], half * 2])
    }
  }
  const verge = roadIndex(edges)
  for (const [rows, stride] of [[plants.shrubs, 8], [plants.grass, 4]]) {
    let kept = 0
    for (let i = 0; i < rows.length; i += stride) {
      const crown = stride === 8 && (rows[i + 4] >= 8 || rows[i + 7] < 0)
      const spread = rows[i + 3] * (stride === 8 ? 0.72 : 0.24)
      if (!crown && verge.blocked(rows[i], rows[i + 2], null, 0.22 + spread)) continue
      if (i !== kept) for (let j = 0; j < stride; j++) rows[kept + j] = rows[i + j]
      kept += stride
    }
    rows.length = kept
  }
}

// Hard paving comes first, so the soft arms can follow its edge. A lane carries straight on over a
// narrow paved walk. `own` are the paved arms that begin at the junction itself.
function sortArms(arms) {
  const lane = arms.some(arm => arm.surface !== 'asphalt' && arm.width >= 2.5)
  const walks = arms.filter(arm => arm.surface === 'asphalt' && arm.width < 2.4)
  const hard = arms.filter(arm => arm.surface === 'asphalt' && !(lane && walks.length > 1 && walks.includes(arm)))
  return { hard, own: hard.filter(arm => !arm.past), soft: arms.filter(arm => arm.surface !== 'asphalt') }
}

// How far a place lies inside the worn ground of these junctions, where lanes and paths widen
// towards a road. It is less than 0 beside them. The patches below draw the same shapes.
export function onMouths(joins) {
  const cell = 16, grid = new Map()
  for (const { x, z, arms, core, radius } of joins) {
    const { hard, own, soft } = sortArms(arms), far = (core + radius) / 2
    const mouth = { x, z, far, soft, hard: hard.filter(arm => arm.past || own.length > 1), within: own.length > 1 || hard.some(arm => arm.inside) }
    for (let i = Math.floor((x - far) / cell); i <= Math.floor((x + far) / cell); i++)
      for (let j = Math.floor((z - far) / cell); j <= Math.floor((z + far) / cell); j++) {
        const key = i * 65536 + j
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(mouth)
      }
  }
  function inside({ dx, dz, length, run = length, side = 0 }, u, v, half) {
    const a = u + dz * side, b = v - dx * side, t = Math.max(0, Math.min(run, a * dx + b * dz))
    return half - Math.hypot(a - dx * t, b - dz * t)
  }
  return (x, z) => {
    let deep = -9
    for (const { x: a, z: b, far, soft, hard, within } of grid.get(Math.floor(x / cell) * 65536 + Math.floor(z / cell)) ?? []) {
      const u = x - a, v = z - b
      if (Math.hypot(u, v) > far) continue
      const kerb = Math.max(-99, ...hard.map(arm => inside(arm, u, v, arm.width / 2)))
      for (const arm of soft) {
        const half = halfWidth(arm), lane = half > 1.2, flare = Math.max(0, 1 + Math.min(kerb, 0) / (lane ? 2.5 : 1.2))
        const wide = inside(arm, u, v, half) + (lane ? 1.35 : .5) * flare * flare
        deep = Math.max(deep, within ? Math.min(wide, u * arm.dx + v * arm.dz + .3) : wide)
      }
    }
    return deep
  }
}

// One texture row per junction, starting with the blend distances and the
// two through directions. Each arm stores its tangent, length, half-width,
// mineral colour and wheel spacing. Negative spacing reserves hard paving.
const soil = {
  gravel: [0.32, 0.272, 0.222],
  red: [0.29, 0.167, 0.12],
  trail: [0.423, 0.316, 0.207],
  foot: [0.312, 0.248, 0.185],
  asphalt: [0.218, 0.205, 0.19],
}
const litter = [.175, .124, .084]

export function junctionSurface(joins, { scene, H, Batch, assets, season }) {
  if (!joins.length) return
  const columns = Math.max(...joins.map(j => j.arms.length)) * 2 + 2
  const rows = new Float32Array(columns * joins.length * 4)
  const ground = new Batch()
  joins.forEach(({ x, z, arms, through, radius, core, height }, i) => {
    // Where a paved arm stops, its end is worn back to the near side of the lane it runs into.
    const { hard, own, soft } = sortArms(arms)
    const worn = through ? Math.min(...through.map(halfWidth)) - .3 : .3
    const order = [...hard, ...soft]
    const start = i * columns * 4
    const bend = through ? Math.min(core * 1.55, through[0].length, through[1].length) : 0
    rows.set([order.length, core, radius, bend], start)
    if (through) {
      const [a, b] = through
      rows.set([a.dx, a.dz, b.dx, b.dz], start + 4)
    }
    order.forEach((arm, j) => {
      const { dx, dz, length, width, surface, past, side = 0, inside = own.length > 1 } = arm
      const track = surface === 'asphalt' ? (past || own.length > 1 ? -1 : -2 - worn) : surface === 'foot' || width < 2.5 ? 0 : Math.min(0.83, width * 0.205)
      const at = start + 8 + j * 8
      // Crushed granite on the quarry roads.
      const granite = surface === 'gravel' && (arm.tone & 255) > (arm.tone >> 16) * 1.1
      // A curving road is cut into short pieces. Follow it past the first.
      rows.set([dx, dz, arm.run ?? length, halfWidth(arm) - (granite ? .25 : 0)], at)
      // The pale red road by the highway, coloured the same way in its strip.
      const u = x - 1184.7, v = z - 60.9
      const pale = surface === 'red' && .93356 * u + .35843 * v > -95 && .93356 * v - .35843 * u > 221
      // Needles lie on the paths under trees.
      const earth = pale ? [.375, .283, .255] : granite ? [.29, .266, .253] :
        soil[surface].map((c, k) => c + (arm.wood ?? 0) * (litter[k] - c))
      rows.set(surface === 'asphalt' ? [side, +inside, 0, track] : [...earth, track], at + 4)
    })
    const point = (a, b) => [x + a, z + b, a, b]
    const r = radius
    // Keep the blend on the same triangular terrain facets as the approaches.
    // UV holds metres from the node and colour holds the origin and row.
    drape(ground, [point(-r, -r), point(-r, r), point(r, r), point(r, -r)],
      height + 0.004, { r: x, g: z, b: i }, H)
  })
  const field = new T.DataTexture(rows, columns, joins.length, T.RGBAFormat, T.FloatType)
  field.needsUpdate = true
  const patch = ground.finish(scene, assets.gravel_road, {
    transparent: true, depthWrite: false, side: T.FrontSide,
  })
  patch.renderOrder = -2
  patch.material.userData.pavement = true
  patch.material.userData.unpaved = true
  patch.material.onBeforeCompile = shader => {
    shader.uniforms.arms = { value: field }
    shader.uniforms.aggregate = { value: assets.rocky_gravel }
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform sampler2D arms, aggregate; uniform vec3 season;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', crossing)
    looseGround(shader, assets)
  }
}

// A smooth union rounds the worn corners between adjacent arms. Project the
// stone, loose dust and snow from town metres so none restart at a strip end.
const crossing = `
  vec2 p = vMapUv;
  vec2 town = p + vColor.xy;
  int row = int(vColor.b + 0.5);
  vec4 node = texelFetch(arms, ivec2(0, row), 0);
  float radius = length(p);
  if (radius >= node.z) discard;
  float fine = texture2D(aggregate, town * 1.14).g - .26;
  float grit = texture2D(aggregate, town * .41).g - .26;
  float rubble = texture2D(aggregate, town * .145).r - .36;
  float dust = texture2D(map, town.yx * .238).g - .39;
  float fleck = texture2D(map, town * 1.73).g - .39;
  float silt = texture2D(map, town * .099).r - .4;
  float scatter = .61 * rubble + .48 * grit + .36 * fine + .5 * dust;
  float wander = .026 * sin(2.8 * town.x + town.y) + .52 * silt + .24 * scatter;
  float edge = -100., pavedEdge = -100., wear = 0., overlap = -100.;
  float kerb = -100., spill = 0., base = node.y, within = 0.;
  vec4 tint = vec4(.0312,.0248,.0185,.1) * .001;
  float rounding = min(1.42, node.y * .5);
  vec2 last = vec2(0.);
  for (int i = 0; i < int(node.x); i++) {
    vec4 arm = texelFetch(arms, ivec2(2 + 2*i, row), 0);
    vec4 soil = texelFetch(arms, ivec2(3 + 2*i, row), 0);
    float projection = dot(p, arm.xy);
    float along = clamp(projection, 0., arm.z);
    float d = length(p - arm.xy * along);
    float signedWidth = arm.w - d;
    if (soil.w < -1.5) {
      // Asphalt that stops here is broken back unevenly, and loose stone
      // lies all along the end of it, out to both of its corners.
      float lateral = abs(dot(p, vec2(-arm.y, arm.x)));
      float ahead = projection + soil.w + 2. + 3.4 * silt + 2.1 * rubble + 1.1 * grit;
      pavedEdge = max(pavedEdge, min(signedWidth, ahead));
      edge = max(edge, min(arm.w + .12 - lateral, .75 - abs(projection)));
      continue;
    }
    if (soil.w < 0.) {
      // Straight past, and possibly some way off to one side.
      vec2 v = p - vec2(-arm.y, arm.x) * soil.x;
      float past = min(arm.w - length(v - arm.xy * clamp(dot(v, arm.xy), 0., arm.z)), projection + .4);
      pavedEdge = max(pavedEdge, past);
      kerb = max(kerb, past);
      if (soil.y > .5) {
        base = node.y - 1.3;
        within = 1.;
      }
      continue;
    }
    if (kerb > -99.) {
      // Turning wheels widen the last metres of a lane, and trodden grass
      // does the same to a path. Neither carries on across the road.
      bool lane = arm.w > 1.2;
      float flare = max(0., 1. + min(kerb, 0.) / (lane ? 2.5 : 1.2));
      signedWidth += (lane ? 1.35 : .5) * flare * flare;
      signedWidth = min(signedWidth, projection + mix(100., .3, within));
      if (lane) spill = max(spill, smoothstep(-.35, .9, signedWidth) * (1. - smoothstep(.05, 1.9, kerb + 1.9 * silt + rubble)));
    }
    // A road that carries straight on has no inside corner to round.
    float fillet = max(0., rounding - abs(edge - signedWidth)) * smoothstep(-.995, -.86, dot(arm.xy, last));
    overlap = max(overlap, min(signedWidth, edge));
    if (signedWidth > edge) last = arm.xy;
    edge = max(edge, signedWidth) + .25 * fillet * fillet / rounding;
    float w = exp2(-2.45 * d * d / (arm.w * arm.w));
    tint += vec4(soil.rgb, 1.) * w;
    float lane = abs(d - soil.w + wander);
    float rut = 1. - smoothstep(.04, .37 + .14 * soil.w, lane);
    wear = max(wear, rut * smoothstep(.34 * base, 1.35 * base, along) * (1. - smoothstep(arm.z - 1.4, arm.z, projection)));
  }
  // Distance across a quadratic turn tangent to the pair of through arms.
  // Project onto their bisector to parameterise it without a search.
  if (node.w > .1) {
    vec4 pair = texelFetch(arms, ivec2(1, row), 0);
    vec2 a = pair.xy, b = pair.zw;
    float t = clamp(.5 + .5 * dot(p, b - a) / (node.w * (1. - dot(a,b))), 0., 1.);
    vec2 tangent = mix(-a, b, t);
    float curve = node.w * (a.x * b.y - a.y * b.x) * t * (1. - t);
    float lateral = (dot(p, vec2(-tangent.y, tangent.x)) + curve) / length(tangent);
    float track = abs(abs(lateral + wander) - .79);
    wear = max(wear, 1. - smoothstep(.058, .445, track));
  }
  float outer = 1. - smoothstep(node.y, node.z, radius + scatter * 1.6);
  outer = max(outer, smoothstep(-.7, .1, overlap)) * (1. - smoothstep(node.z - 1.25, node.z, radius));
  float rim = edge + scatter;
  float cover = smoothstep(-.53, -.035, rim) * outer;
  cover *= 1. - smoothstep(-.25, .4, pavedEdge - scatter);
  // Stones and dust carried a little way onto the asphalt.
  float strewn = .33 * smoothstep(-.12, .24, dust + rubble + silt) + .8 * smoothstep(.09, .27, fine + .7 * grit);
  cover = max(cover, spill * smoothstep(-.1, .1, pavedEdge) * strewn * outer);
  if (cover < .003) discard;
  vec3 earth = tint.rgb / max(tint.w, .0001);
  // The stones and grains themselves come from grit.js.
  float grain = clamp(.94 + .6 * grit + .2 * fine + .35 * fleck + 1.18 * dust + .83 * rubble, .5, 1.6);
  // Crushed granite is as pale at the sides as under the wheels.
  float granite = smoothstep(.8, .86, earth.b / earth.r);
  float bank = (1. - smoothstep(-.23, .68, rim)) * (1. - .7 * granite);
  float compact = wear * (.54 + .46 * smoothstep(-.09, .07, silt + .4 * rubble));
  vec3 road = mix(earth, mix(vec3(.58,.476,.364), vec3(.5,.467,.443), granite), .52 * compact);
  // Match the grey screenings at the garden turn on Zelyonaya.
  if (distance(vColor.xy,vec2(513.3,540.7)) < 1.) {
    road = vec3(.215,.191,.179) * (1. + .16 * compact);
  }
  road *= grain * (1. + 1.17 * silt - .42 * bank);
  road += .05 * smoothstep(.1, .36, grit + fine) * (1. - compact * .7);
  vec3 snow = vec3(.83, .87, .93) * (.92 + .17 * grain - .12 * compact);
  diffuseColor.rgb = mix(road, snow, season.z * clamp(.84 + .86 * scatter - .13 * compact, .35, 1.));
  stony = mix(mix(.42, .3, bank), .17, compact) + .12 * granite * (1. - compact);
  stony = mix(stony, 1., spill * smoothstep(-.1, .1, pavedEdge)) * (1. - .85 * season.z);
  sandy = .5 * season.z;
  diffuseColor.a *= cover;
`
