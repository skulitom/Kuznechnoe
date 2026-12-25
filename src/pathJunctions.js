import * as T from 'three'
import { drape } from './paving.js'
import { roadIndex } from './roads.js'
import { coatHalf, gravelWidth } from './roadSurface.js'
import { looseGround } from './grit.js'

// Record the actual strips, after local reroutes, width changes and grading.
// Each half-edge points away from its shared centre. A bend inside one strip
// already has a continuous texture and a miter, so leave it alone.
// `wooded` tells where a path runs under trees.
export function pathNetwork(wooded) {
  const nodes = new Map()
  const paved = new Map(), tracks = new Map(), wide = 16
  // How far a line carries on in much the same direction, and its end if that is where it stops.
  function straight(points, i, step, limit = .985) {
    const x = points[i + step].x - points[i].x, z = points[i + step].z - points[i].z
    const length = Math.hypot(x, z)
    let run = length, k = i + step
    for (; points[k + step]; k += step) {
      const u = points[k + step].x - points[k].x, v = points[k + step].z - points[k].z
      const l = Math.hypot(u, v)
      if (l > .01 && u * x + v * z < limit * l * length) return { run }
      run += l
    }
    return { run, end: points[k].x + ',' + points[k].z }
  }
  function pave(points, width, height, surface, tone, station) {
    const grid = surface === 'asphalt' ? paved : tracks
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], r = width / 2
      const part = { points, i, width, height, surface, tone, station }
      for (let u = Math.floor((Math.min(a.x, b.x) - r) / wide); u <= Math.floor((Math.max(a.x, b.x) + r) / wide); u++)
        for (let v = Math.floor((Math.min(a.z, b.z) - r) / wide); v <= Math.floor((Math.max(a.z, b.z) + r) / wide); v++) {
          const key = u * 65536 + v
          if (!grid.has(key)) grid.set(key, [])
          grid.get(key).push(part)
        }
    }
  }
  // A lane is sometimes mapped only as far as the middle of a road, with no
  // shared point, or turns off again right beside one. Give the junction both
  // directions of any road within reach, so it stays behind their edges.
  function beside({ x, z, arms }, reach, grid = paved) {
    const near = new Map()
    for (let u = Math.floor((x - reach) / wide); u <= Math.floor((x + reach) / wide); u++)
      for (let v = Math.floor((z - reach) / wide); v <= Math.floor((z + reach) / wide); v++)
        for (const part of grid.get(u * 65536 + v) ?? []) {
          const a = part.points[part.i - 1], b = part.points[part.i]
          const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz
          if (part.width < 2.4 || d2 < 1e-4) continue
          const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / d2))
          const d = Math.hypot(x - a.x - t * dx, z - a.z - t * dz) - part.width / 2
          if (d < reach && d < (near.get(part.points)?.d ?? Infinity)) near.set(part.points, { d, part })
        }
    const found = []
    for (const { d, part: { points, i, width, height, surface, tone, station } } of near.values()) {
      const a = points[i - 1], b = points[i]
      let dx = b.x - a.x, dz = b.z - a.z
      const length = Math.hypot(dx, dz)
      if (length < .01) continue
      dx /= length
      dz /= length
      const s = (x - a.x) * dx + (z - a.z) * dz
      const side = (x - a.x) * dz - (z - a.z) * dx
      // Its own arms already describe a road that shares this point.
      if (arms.some(r => r.surface === surface && r.width === width && Math.abs(side) < .1 && Math.abs(r.dx * dx + r.dz * dz) > .9)) continue
      const arm = { width, height, surface, tone, station, past: surface === 'asphalt', inside: d < -.3 }
      const ahead = straight(points, i - 1, 1).run - s, behind = straight(points, i, -1).run - length + s
      if (ahead < .1 || behind < .1) {
        const at = ahead < .1 ? i : i - 1, bend = points[at]
        if (!points[at - 1] || !points[at + 1]) continue // it stops short of this point
        for (const step of [1, -1]) {
          const u = points[at + step].x - bend.x, v = points[at + step].z - bend.z, l = Math.hypot(u, v)
          found.push({ ...arm, dx: u / l, dz: v / l, length: straight(points, at, step).run, side: ((x - bend.x) * v - (z - bend.z) * u) / l })
        }
        continue
      }
      found.push({ ...arm, dx, dz, length: ahead, side }, { ...arm, dx: -dx, dz: -dz, length: behind, side: -side })
    }
    return found
  }
  // A lane or a drive that stops somewhere on a track runs on to the middle of it.
  function landing(node) {
    const [lane] = node.arms
    // Two bare ruts through the grass join another pair without one.
    if (lane.surface === 'trail' && lane.station < 1) return node
    const [to, back] = beside(node, 0, tracks)
    // One that starts under another strip of the same road has no mouth of its own.
    const cosine = to ? lane.dx * to.dx + lane.dz * to.dz : 0
    if (Math.abs(cosine) > .9) return to.height > lane.height ? null :
      { ...node, arms: to.width > lane.width + 1 ? [lane, to, back] : [lane, cosine < 0 ? to : back] }
    const sine = to ? lane.dx * to.dz - lane.dz * to.dx : 0
    if (Math.abs(sine) < .35) return node
    const t = to.side / sine, on = t * cosine
    return { ...node, x: node.x - t * lane.dx, z: node.z - t * lane.dz, arms: [
      { ...lane, length: lane.length + t, run: lane.run + t }, { ...to, length: to.length + on }, { ...back, length: back.length - on },
    ].filter(arm => arm.length > 1) }
  }
  function add(points, width, height, surface, tone = 0x808080, station = 0) {
    if (points.length < 2) return
    if (surface !== 'foot') pave(points, width, height, surface, tone, station)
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
        const { run, end } = straight(points, i, j - i, surface === 'asphalt' ? .985 : .995)
        node.arms.push({ dx: dx / length, dz: dz / length, length, run, end, width, height, surface, tone, station })
      }
    }
  }
  // A lane is often mapped in several pieces. Follow it into the next ones.
  function follow(arm) {
    let { run, end } = arm
    while (end && run < 12) {
      const next = nodes.get(end)?.arms.find(r => r.surface !== 'asphalt' && r.surface !== 'foot' &&
        r.dx * arm.dx + r.dz * arm.dz > .97 && Math.abs(r.width - arm.width) < 1.5)
      if (!next) break
      run += next.run
      end = next.end
    }
    return run
  }
  // `paved` tells where a forecourt covers the ground, `yard` where any laid ground does.
  function junctions(paved, yard = () => false) {
    const joins = []
    for (let node of nodes.values()) {
      if (node.end && node.arms.length === 1 && node.arms[0].surface !== 'foot') node = landing(node)
      if (!node) continue
      // A path that carries on under a forecourt leaves no mark on it.
      const arms = !paved ? node.arms : node.arms.filter(({ surface, dx, dz, length }) => surface !== 'foot' ||
        ![.55, .75, 1].every(t => paved(node.x + t * dx * Math.min(length, 8), node.z + t * dz * Math.min(length, 8))) &&
        ![1.5, 3.5].every(d => yard(node.x + Math.min(d, length) * dx, node.z + Math.min(d, length) * dz)))
      let a = arms, height = node.height
      // A lane mapped to the middle of a road it shares no point with.
      if (node.end && a.length === 1 && a[0].surface !== 'asphalt' && a[0].surface !== 'foot')
        a = [...a, ...beside(node, 0).filter(r => r.inside)]
      if (a.length < 2) continue
      // One road on top of another, or a point along the way, where nothing turns off.
      if (!node.end && a.every(r => Math.abs(r.dx * a[0].dx + r.dz * a[0].dz) > .985)) continue
      if (a.length === 2 && !node.end) continue
      // Both of these already have a continuous surface of their own.
      if (a.every(r => r.surface === 'asphalt') || a.every(r => r.surface === 'foot')) continue
      // Nor does one lane that is only mapped in two pieces need any.
      if (a.length === 2 && a[0].surface === a[1].surface && a[0].tone === a[1].tone && Math.abs(a[0].width - a[1].width) < .6 &&
          a[0].dx * a[1].dx + a[0].dz * a[1].dz < -0.985) continue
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
        height = Math.max(height, arm.height)
        if (arm.surface !== 'asphalt' && arm.surface !== 'foot') arm.run = follow(arm)
        if (arm.surface !== 'foot' || !wooded) continue
        const at = Math.min(arm.length, 4)
        arm.wood = [.25, .5, .75, 1].filter(t => wooded(node.x + t * at * arm.dx, node.z + t * at * arm.dz)).length / 4
      }
      const core = half + .6 + mouth
      // Lanes that run out within a step of each other share one patch, or the rim of one crosses the other.
      const twin = node.end && joins.find(j => j.end && Math.hypot(j.x - node.x, j.z - node.z) < 1.5 &&
        ![...j.arms, ...a].some(r => r.surface === 'asphalt'))
      if (twin) {
        const [lane, ...rest] = a, far = Math.min(lane.run, radius)
        const u = node.x + far * lane.dx - twin.x, v = node.z + far * lane.dz - twin.z, l = Math.hypot(u, v)
        twin.arms.push({ ...lane, dx: u / l, dz: v / l }, ...rest.filter(r => !twin.arms.some(s => s.dx * r.dx + s.dz * r.dz > .9)))
        twin.height = Math.max(twin.height, height)
        twin.radius = Math.max(twin.radius, radius)
        twin.core = Math.max(twin.core, core)
        twin.through ??= through
        continue
      }
      joins.push({ ...node, arms: a, height, through, radius, core })
    }
    return joins
  }
  return { add, junctions, beside, nodes }
}

// Half the width that shows of each road before its edge breaks up.
function halfWidth(arm) {
  const { surface, width } = arm
  if (surface === 'asphalt') return coatHalf(arm)
  return surface === 'gravel' ? gravelWidth(width) / 2 - .33 : width * (surface === 'red' ? .47 : surface === 'foot' ? .49 : .44)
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
      const kerb = Math.max(-99, ...hard.map(arm => inside(arm, u, v, halfWidth(arm))))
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
  gravel: [.283, .228, .171],
  red: [.25, .155, .112],
  foot: [.29, .214, .15],
}
// The other tracks are tinted by the colour of their strip.
const trail = ({ tone, station }) => {
  const { r, g, b } = new T.Color(tone).multiplyScalar(station || 1)
  return [1.15 * r, 1.02 * g, .92 * b]
}
const litter = [.13, .088, .057]

export function junctionSurface(joins, { scene, H, Batch, assets, season }) {
  if (!joins.length) return
  const columns = Math.max(...joins.map(j => j.arms.length)) * 2 + 2
  const rows = new Float32Array(columns * joins.length * 4)
  const ground = new Batch()
  joins.forEach(({ x, z, arms, through, radius, core, height }, i) => {
    // Where a paved arm stops, its end is worn back to the near side of the lane that passes it.
    const { hard, own, soft } = sortArms(arms)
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
      // The shoulder that runs along under a road has no ruts and no mouth.
      const under = surface !== 'asphalt' && hard.some(road => road.dx * dx + road.dz * dz > .97 && road.width < width)
      const track = under ? 9 : surface === 'asphalt' ? (past || own.length > 1 ? -1 : -2.3) : surface === 'foot' || width < 2.5 ? 0 : surface === 'gravel' ? .79 : .19 * width
      const at = start + 8 + j * 8
      // Crushed granite on the quarry roads.
      const { r: red, b: blue } = new T.Color(arm.tone), granite = surface === 'gravel' && blue > red * 1.1
      // A curving road is cut into short pieces. Follow it past the first.
      rows.set([dx, dz, arm.run ?? length, halfWidth(arm)], at)
      // The pale red road by the highway, coloured the same way in its strip.
      const u = x - 1184.7, v = z - 60.9
      const pale = surface === 'red' && .93356 * u + .35843 * v > -95 && .93356 * v - .35843 * u > 221
      // Needles lie on the paths under trees.
      const earth = pale ? [.3, .225, .2] : granite ? [.278, .254, .24] :
        (soil[surface] ?? trail(arm)).map((c, k) => c + (arm.wood ?? 0) * (litter[k] - c))
      rows.set(surface === 'asphalt' ? [side, +inside, +!!past, track] : [...earth, track], at + 4)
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
  int row = int(vColor.b + 0.5);
  vec4 node = texelFetch(arms, ivec2(0, row), 0);
  float radius = length(p);
  if (radius >= node.z) discard;
  // The grain and the tones of unpavedWear, so that a lane runs on through the patch unchanged.
  float grit = texture2D(aggregate, courtXY * 1.18).g - .266;
  float stone = texture2D(aggregate, courtXY.yx * .44).g - .266;
  float bank = texture2D(aggregate, courtXY * .132).r - .399;
  float sand = texture2D(map, courtXY.yx * .173).g - .344;
  float scatter = .39 * stone + .48 * grit + .55 * sand + .46 * bank;
  float wander = .3 * sand + .13 * stone + .16 * grit;
  float edge = -100., pavedEdge = -100., wear = 0., overlap = -100.;
  float kerb = -100., spill = 0., base = node.y, within = 0., reach = 0., broad = 0.;
  vec4 tint = vec4(.0312,.0248,.0185,.1) * .001;
  float rounding = min(2.2, node.y * .8);
  vec4 cut = vec4(0., 0., -100., 0.);
  vec3 last = vec3(0.), across = vec3(0.);
  float ahead = -100.;
  for (int i = 0; i < int(node.x); i++) {
    vec4 arm = texelFetch(arms, ivec2(2 + 2*i, row), 0);
    vec4 soil = texelFetch(arms, ivec2(3 + 2*i, row), 0);
    float projection = dot(p, arm.xy);
    float along = clamp(projection, 0., arm.z);
    float d = length(p - arm.xy * max(projection, 0.));
    float signedWidth = arm.w - d;
    if (soil.w < -1.5) {
      // Asphalt that stops here is broken back unevenly, and loose stone
      // lies all along the end of it, out to both of its corners.
      float lateral = abs(dot(p, vec2(-arm.y, arm.x)));
      cut = vec4(arm.xy, signedWidth, projection + soil.w + 2.);
      edge = max(edge, min(arm.w + .12 - lateral, .75 - abs(projection)));
      reach = max(reach, 1. - smoothstep(1.5, 2.5, abs(projection)));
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
        if (soil.z > .5) across = vec3(-arm.y, arm.x, soil.x);
        within = 1.;
      }
      continue;
    }
    if (cut.z > -99. && arm.w > 1.2) {
      vec2 aside = vec2(-arm.y, arm.x);
      float turn = dot(cut.xy, aside);
      if (abs(turn) > .35) cut.w = min(cut.w, max(dot(p, aside) * sign(turn) - arm.w + .3, dot(p, cut.xy) - 4.5));
    }
    // The strips have corners on the outside of a bend, so the round between them is made a little wider.
    signedWidth += arm.w * clamp(-.2 * projection, 0., .06);
    float off = dot(arm.xy, across.xy);
    if (abs(off) > .25) ahead = max(ahead, (dot(p, across.xy) - across.z) * sign(off));
    if (kerb > -99. && soil.w < 9.) {
      // Turning wheels widen the last metres of a lane, and trodden grass
      // does the same to a path. Neither carries on across the road.
      bool lane = arm.w > 1.2;
      float flare = max(0., 1. + min(kerb, 0.) / (lane ? 2.5 : 1.2));
      signedWidth += (lane ? 1.35 : .5) * flare * flare;
      signedWidth = min(signedWidth, projection + mix(100., .3, within));
      if (lane) spill = max(spill, smoothstep(-.35, .9, signedWidth) * (1. - smoothstep(.05, 1.9, kerb + 1.9 * sand + bank)));
    }
    // A lane that is mapped for only a few metres hands over to the next one.
    reach = max(reach, smoothstep(-2., -.7, signedWidth) * (1. - smoothstep(arm.z - 1.6, arm.z, projection)));
    // Round the corner between two lanes. A road that carries straight on has none, nor has the far side of it.
    float fillet = max(0., rounding - abs(edge - signedWidth)) * smoothstep(-.995, -.86, dot(arm.xy, last.xy))
      * smoothstep(0., 1.2, min(projection, last.z));
    overlap = max(overlap, min(signedWidth, edge));
    if (signedWidth > edge) {
      last = vec3(arm.xy, projection);
      broad = arm.w;
    }
    edge = max(edge, signedWidth) + .25 * fillet * fillet / rounding;
    float w = exp2(-2.45 * d * d / (arm.w * arm.w));
    tint += vec4(soil.rgb, 1.) * w;
    float lane = abs(d - soil.w + wander);
    float rut = 1. - smoothstep(.04, .37 + .14 * soil.w, lane);
    wear = max(wear, rut * smoothstep(.34 * base, 1.35 * base, along) * (1. - smoothstep(arm.z - 1.4, arm.z, projection)));
  }
  // The far side of a road that runs straight past may have a mouth of its own.
  if (ahead > -99. && ahead < 0.) discard;
  if (cut.z > -99.) pavedEdge = max(pavedEdge, min(cut.z, cut.w + 2.6 * sand + 1.9 * bank + 1.1 * grit));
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
  float cover = smoothstep(-.16, .04, rim) * outer * reach;
  cover *= 1. - smoothstep(-.25, .4, pavedEdge - scatter);
  // Stones and dust carried a little way onto the asphalt.
  float strewn = .33 * smoothstep(-.12, .24, sand + bank) + .8 * smoothstep(.09, .27, .8 * grit + .5 * stone);
  cover = max(cover, spill * smoothstep(-.1, .1, pavedEdge) * strewn * outer);
  if (cover < .003) discard;
  vec3 earth = tint.rgb / max(tint.w, .0001);
  // The stones and grains themselves come from grit.js.
  float grain = clamp(.96 + .16 * grit + .4 * stone + .8 * sand, .6, 1.4);
  // Crushed granite is as pale at the sides as under the wheels.
  float granite = smoothstep(.8, .86, earth.b / earth.r);
  // The dark edge of a lane fades where it runs out over asphalt.
  float verge = (1. - smoothstep(-.12, min(.63, .7 * broad), rim)) * (1. - .75 * smoothstep(-1.6, -.2, max(kerb, cut.z)));
  float mould = smoothstep(-.16, .19, .58 * bank + .86 * sand + .2 * stone);
  float compact = wear * (.66 + .34 * smoothstep(-.1, .05, bank + .32 * stone));
  float loose = smoothstep(.02, .3, .4 * stone + .9 * bank + .3 * grit) * (1. - .7 * compact);
  vec3 road = earth * mix(vec3(.77,.69,.65), vec3(1.24,1.3,1.36), mould);
  road = mix(road, earth * (1.72 - .3 * smoothstep(.36, .5, earth.r)), .74 * compact);
  road = mix(road, max(vec3(.5,.45,.37), earth * 1.25), .5 * loose);
  road = mix(road, earth * mix(.36, .97, granite), verge * (.61 + .24 * mould));
  // Match the grey screenings on Zelyonaya, either side of the garden turn.
  if (distance(vColor.xy,vec2(514.,543.)) < 30.) {
    road = dot(road, vec3(.21, .72, .07)) * vec3(1.13, .98, .88) * (1. - .22 * compact);
  }
  road *= mix(grain, 1., .19 * compact) * clamp(1. + .34 * bank, .74, 1.19);
  // As much earth shows through the snow as on the lanes. Paths lie whiter.
  float white = smoothstep(.25, .48, .39 + .5 * grit + .45 * stone - .07 * compact);
  vec3 snow = vec3(.89, .92, .97) * (1. + 1.2 * sand);
  diffuseColor.rgb = mix(road, snow, season.z * mix(.9, .26 + .7 * white, smoothstep(.8, 1.2, broad)));
  stony = mix(mix(.4, .17, compact) + .2 * loose, .3, verge) + .18 * granite * (1. - compact);
  stony = mix(stony, 1., spill * smoothstep(-.1, .1, pavedEdge)) * (1. - .85 * season.z);
  sandy = .5 * season.z;
  diffuseColor.a *= cover;
`
