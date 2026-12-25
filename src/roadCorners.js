import { packedCorner, snowNoise } from './junctionSnow.js'
import * as T from 'three'
import { drape } from './paving.js'
import { asphaltWear, coatHalf, townAsphalt } from './roadSurface.js'
import { courtWinter } from './courtWinter.js'
import { forkWear } from './gagarinaFork.js'
import { looseGround } from './grit.js'

const { atan2, cos, max, min, PI, sin } = Math

// Tyres round off the inside of a turn. A lane gets a wide sweep and a paved
// walk a small one, always within the length of the two approaches.
function sweep(a, b) {
  const narrow = min(a.width, b.width)
  return narrow < 2.2 ? .95 : narrow < 3.4 ? 2.1 : narrow < 5 ? 3.2 : 4.4
}

// Asphalt strips are laid straight through a junction and leave a notch
// between each pair of arms. Find the circle that touches both of their edges.
export function roadCorners(nodes, paved = () => false, beside = () => []) {
  const found = []
  for (const { x, z, arms: all, end } of nodes) {
    // A crossing that is mapped from kerb to kerb has no mouth.
    const arms = all.filter(arm => arm.surface === 'asphalt' && !(arm.width < 2.4 && all.some(road => {
      const sine = Math.abs(arm.dx * road.dz - arm.dz * road.dx)
      return road.surface === 'asphalt' && road.width > 2 * arm.width && sine > .3 && arm.run * sine < road.width / 2 + .8
    })))
    if (arms.length < 2) continue
    const order = arms.map(arm => ({ arm, angle: atan2(arm.dz, arm.dx) })).sort((p, q) => p.angle - q.angle)
    const arcs = []
    let notch = false
    for (let i = 0; i < order.length; i++) {
      const { arm: a, angle } = order[i], { arm: b, angle: next } = order[(i + 1) % order.length]
      const turn = (next - angle + 2 * PI) % (2 * PI)
      // Two square ends that meet at an angle leave a wedge of grass on the outside.
      const out = angle + turn / 2, rim = coatHalf(a) - .3
      if (end && turn > PI + .03 && !paved(x + rim * cos(out), z + rim * sin(out))) notch = true
      if (turn < .3 || turn > 2.8) continue
      // Outward normals of the two facing edges.
      const nx = -a.dz, nz = a.dx, mx = b.dz, mz = -b.dx
      const det = nx * mz - nz * mx
      const centre = r => {
        const p = coatHalf(a) + r, q = coatHalf(b) + r
        return [(p * mz - q * nz) / det, (q * nx - p * mx) / det]
      }
      let r = sweep(a, b) * (turn > 1.9 ? 1.7 : 1), at, reach
      // An acute fork needs a long run for a small radius.
      for (let k = 0; k < 14; k++, r *= .82) {
        at = centre(r)
        reach = [at[0] * a.dx + at[1] * a.dz, at[0] * b.dx + at[1] * b.dz]
        if (reach[0] < min(a.run, 11) && reach[1] < min(b.run, 11)) break
        at = null
      }
      if (!at || r < .3) continue
      const l = Math.hypot(nx + mx, nz + mz), bx = -(nx + mx) / l, bz = -(nz + mz) / l
      // Leave out the verge, or the whole corner, where a yard covers it. The shoulders of the two arms do not count.
      const verge = .4 + max(a.width / 2 - coatHalf(a), b.width / 2 - coatHalf(b))
      let covered = 0
      for (let k = -2; k <= 2; k++) {
        const w = k * .24 * (PI - turn), c = cos(w) * (r - verge), s = sin(w) * (r - verge)
        if (paved(x + at[0] + bx * c - bz * s, z + at[1] + bz * c + bx * s)) covered++
      }
      if (covered < 5)
        arcs.push({ x: at[0], z: at[1], r, bx, bz, open: cos((PI - turn) / 2), reach: max(...reach), covered })
    }
    // A road that narrows at a mapped point does so over a few metres.
    const blend = arms.some(arm => arm.tone !== arms[0].tone || arm.station !== arms[0].station)
    const grow = arms.map(arm => {
      let step = 0
      for (const other of arms) {
        if (arm.dx * other.dx + arm.dz * other.dz > -.9) continue
        step = max(step, coatHalf(other) - coatHalf(arm))
      }
      return step < .12 || step > 2.4 ? 0 : step
    })
    const whole = arcs.length || blend || grow.some(Boolean)
    if (!whole && !notch) continue
    const core = max(...arms.map((arm, i) => max(arm.width / 2 + .6, 4 * grow[i])), ...arcs.map(arc => arc.reach + .3))
    // Another strip may end inside this junction without sharing its point.
    const height = max(...arms.map(arm => arm.height), ...beside({ x, z, arms }, 1).map(arm => arm.height))
    found.push({ x, z, arms, grow, arcs, whole, notch, core, radius: core + (whole ? 2.4 : .6), height })
  }
  return found
}

// Tells whether a place lies on one of the wider corners, or no farther than `margin` from it.
export function onCorners(corners) {
  const cell = 16, grid = new Map()
  for (const corner of corners) {
    const { x, z, core } = corner
    for (let i = Math.floor((x - core) / cell); i <= Math.floor((x + core) / cell); i++)
      for (let j = Math.floor((z - core) / cell); j <= Math.floor((z + core) / cell); j++) {
        const key = i * 65536 + j
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(corner)
      }
  }
  return (x, z, margin) => grid.get(Math.floor(x / cell) * 65536 + Math.floor(z / cell))?.some(corner => {
    const u = x - corner.x, v = z - corner.z
    return corner.arcs.some(arc => {
      const a = u - arc.x, b = v - arc.z, d = Math.hypot(a, b)
      return d > arc.r - margin && d < arc.r / arc.open + 1 && a * arc.bx + b * arc.bz > d * arc.open
    })
  })
}

// Clear low plants from the ground that the wider corners now cover.
export function trimCorners(corners, plants) {
  const covered = onCorners(corners)
  for (const [rows, stride] of [[plants.shrubs, 8], [plants.grass, 4]]) {
    let kept = 0
    for (let i = 0; i < rows.length; i += stride) {
      const crown = stride === 8 && (rows[i + 4] >= 8 || rows[i + 7] < 0)
      if (!crown && covered(rows[i], rows[i + 2], .2 + rows[i + 3] * (stride === 8 ? .7 : .24))) continue
      if (i !== kept) for (let j = 0; j < stride; j++) rows[kept + j] = rows[i + j]
      kept += stride
    }
    rows.length = kept
  }
}

// One soft patch over each junction. It hides the worn edge of one road where
// it runs across the next, fills the corners and gives them a gravel shoulder.
export function cornerSurface(corners, { scene, H, Batch, assets, season }) {
  if (!corners.length) return
  const columns = 1 + max(...corners.map(c => 2 * (c.arms.length + c.arcs.length)))
  const rows = new Float32Array(columns * corners.length * 4)
  const ground = new Batch()
  corners.forEach(({ x, z, arms, grow, arcs, whole, notch, core, radius, height }, i) => {
    const row = i * columns * 4
    rows.set([arms.length + (notch ? .5 : 0), whole ? arcs.length : -1, core, radius], row)
    arms.forEach((arm, j) => {
      const { r, g, b } = new T.Color(arm.tone)
      rows.set([arm.dx, arm.dz, arm.run, coatHalf(arm), r, g, b, grow[j] + 10 * arm.station], row + 4 + 8 * j)
    })
    arcs.forEach((arc, j) => rows.set([arc.x, arc.z, arc.r, arc.open, arc.bx, arc.bz, arc.covered ? 1 : 0, 0], row + 4 + 8 * (arms.length + j)))
    const point = (a, b) => [x + a, z + b, a, b]
    drape(ground, [point(-radius, -radius), point(-radius, radius), point(radius, radius), point(radius, -radius)],
      height + .003, { r: i, g: 0, b: 0 }, H)
  })
  const field = new T.DataTexture(rows, columns, corners.length, T.RGBAFormat, T.FloatType)
  field.needsUpdate = true
  const mesh = ground.finish(scene, assets.asphalt_02, { transparent: true, depthWrite: false, side: T.FrontSide })
  mesh.renderOrder = -2.5 // over the footpaths, under the gravel mouths
  mesh.material.userData.pavement = true
  mesh.material.defines = { CITY_ASPHALT: 1 }
  mesh.material.onBeforeCompile = shader => {
    courtWinter(shader, season, assets)
    shader.uniforms.corners = { value: field }
    shader.uniforms.aggregate = { value: assets.rocky_gravel }
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform sampler2D corners, aggregate; uniform vec3 season;\n' + snowNoise +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', turning)
    looseGround(shader, assets)
  }
}

const turning = `
  vec2 q = vMapUv;
  int row = int(vColor.r + .5);
  vec4 node = texelFetch(corners, ivec2(0, row), 0);
  float from = length(q);
  if (from > node.w) discard;
  float edge = -100., bend = 0., ahead = -100., shoulder = 0.;
  vec4 tone = vec4(0.);
  float mixed = 0., rolled = 0., cracked = 0., bare = 0.;
  int arms = int(node.x);
  for (int i = 0; i < arms; i++) {
    vec4 arm = texelFetch(corners, ivec2(1 + 2*i, row), 0);
    vec4 stuff = texelFetch(corners, ivec2(2 + 2*i, row), 0);
    float along = clamp(dot(q, arm.xy), 0., arm.z);
    float d = arm.w - length(q - arm.xy * along);
    float station = floor(stuff.w * .1 + .01), grow = stuff.w - 10. * station;
    if (grow > .05) {
      float taper = dot(q, arm.xy) < 0. ? 0. : grow * (1. - smoothstep(0., 4.2 * grow, along));
      bend = max(bend, smoothstep(.02, .12, taper) * smoothstep(-.8, -.5, d + taper) * (1. - smoothstep(.5, .9, d)));
      d += taper;
    }
    edge = max(edge, d);
    ahead = max(ahead, dot(q, arm.xy));
    // Approaches in slightly different asphalt melt into one another.
    float weight = exp2(1.7 * clamp(d, -9., 3.));
    tone += weight * vec4(stuff.rgb, 1.);
    mixed += weight * step(.5, station) * step(station, 1.5);
    rolled += weight * step(1.5, station);
    cracked += weight * step(2.5, station);
    // A road has a loose shoulder and a paved walk hardly any.
    shoulder += weight * (arm.w < 1.15 ? .06 : station > .5 ? .15 * arm.w : .4);
  }
  // The outside of two square ends, unless it lies on other paving.
  if (fract(node.x) > .1) bend = (1. - smoothstep(-.02, .12, ahead)) * smoothstep(-.8, -.5, edge);
  for (int i = 0; i < int(node.y); i++) {
    vec4 arc = texelFetch(corners, ivec2(1 + 2*(arms + i), row), 0);
    vec2 way = texelFetch(corners, ivec2(2 + 2*(arms + i), row), 0).xy;
    float yard = texelFetch(corners, ivec2(2 + 2*(arms + i), row), 0).z;
    vec2 v = q - arc.xy;
    float d = length(v);
    if (d > arc.z / arc.w + .8) continue;
    // It ends at the middle of both arms, or it would show behind a narrow walk.
    if (dot(q, way) * arc.w + abs(q.x * way.y - q.y * way.x) * sqrt(1. - arc.w * arc.w) > 0.) continue;
    float within = smoothstep(arc.w - .035, arc.w + .012, dot(v, way) / max(d, .001));
    edge = max(edge, mix(-100., d - arc.z, step(.001, within)));
    bend = max(bend, within * smoothstep(-.75, -.4, d - arc.z));
    bare = max(bare, yard * step(.001, within));
  }
  ${townAsphalt}
  float worn = dot(surf, vec3(.8,1.3,.4));
  diffuseColor.rgb = tone.rgb / tone.w * worn * worn * 1.45;
  mixed /= tone.w;
  rolled /= tone.w;
  cracked /= tone.w;
  shoulder /= tone.w;
  {
    #define vRoadSize vec2(0.)
    ${asphaltWear}
    #undef vRoadSize
    ${forkWear}
    // The same broken rim, silt and loose shoulder as along the strips.
    float border = edge + .26 * grit + .18 * grain + .23 * coarse;
    float gutter = (1. - smoothstep(.0, .51, border)) * (1. - bare);
    float dust = (1. - smoothstep(-.02, .21, border + .32 * sand)) * (1. - bare);
    diffuseColor.rgb *= 1. - .23 * gutter;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.304,.26,.20) * (.92 + 2.3 * grit + 1.7 * grain), dust * .71);
    float fine = texture2D(aggregate, p * 1.26).g - .266;
    float stones = texture2D(aggregate, p * .57).g - .266;
    float wash = texture2D(aggregate, p * .185).g - .266;
    float rim = edge + shoulder + (.62 * stones + .51 * fine + .96 * wash) * min(1., 2.5 * shoulder);
    vec3 loose = mix(vec3(.186,.155,.119), vec3(.333,.283,.22), smoothstep(-.08,.1,wash + .52 * stones))
      * clamp(1. + .2 * fine + .6 * stones, .55, 1.45) * (.8 + .2 * smoothstep(0.,.28,rim));
    // The smooth old coat has a paler shoulder.
    loose *= 1. + .3 * (rolled - cracked);
    float paved = smoothstep(-.07, .0, border);
    stony = .52 * (1. - paved) * (1. - .85 * season.z);
    sandy = .5 * (1. - paved) * season.z;
    diffuseColor.rgb = mix(loose, diffuseColor.rgb, paved);
    // The streets in chipped grey asphalt have a finish of their own.
    if (mixed > .01) {
      float chips = texture2D(aggregate, p * .53).g;
      float silty = texture2D(aggregate, p.yx * .118).r;
      float worked = texture2D(map, p.yx * vec2(.34,.63)).r;
      float patches = smoothstep(.34, .55, silty + .08 * chips);
      vec3 chipped = mix(tone.rgb / tone.w * worn * worn * 1.36,
        vec3(.268,.247,.223) * pow(max(.35, worked * 2.81), 1.15), .29 + .29 * patches);
      chipped *= (.89 + .56 * silty) * (.83 + .59 * worked);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(chipped, vec3(.298,.253,.207), dust * .6), mixed * paved);
    }
    if (rolled > .01) {
      // The tone is that of the whole coat, not of the stones in it.
      float chips = texture2D(aggregate, p * .43).g, silty = texture2D(map, p * .37).g;
      vec3 coat = tone.rgb / tone.w * (.84 + .3 * chips + .22 * silty) * mix(1., 1.3 * worn * worn, .6 * cracked);
      diffuseColor.rgb = mix(diffuseColor.rgb, coat, .92 * rolled * paved * (1. - .6 * dust));
    }
    // Away from the corners the strips keep their own edges.
    float inside = node.y < 0. ? 0. : smoothstep(.12, .75, edge + .3 * grain);
    float cover = mix(inside, max(paved, smoothstep(.0, .14, rim) * (1. - bare)), bend);
    cover *= 1. - smoothstep(node.z, node.w, from + 1.7 * grain + 1.1 * bed);
    if (cover < .004) discard;
    diffuseColor.a *= cover;
    pools *= paved;
  }
  if (season.z > .5) {
    float prints = texture2D(aggregate, p.yx * vec2(.61,.78)).r;
    float silt = texture2D(aggregate, p * .14).b;
    float snow = smoothstep(.251,.482,prints*.578+surf.g*.328+silt*.273);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.895,.926,.975)*(.56+.465*worn), .26+.701*snow);
    ${packedCorner}
  }
`
