import * as T from 'three'
import { drape } from './paving.js'
import { courtWinter } from './courtWinter.js'
import { painter } from './hospital.js'
import { away } from './sheet.js'
import {
  bendCourse, bendLength, bendPosition, bendSpot, cracks, crazed, ditch, edgeLine, holes, oldEdgeLine, pathMouth, pathPuddles, platformEnd, sandyPatch, shoulderEdge,
} from './bendRoadPlan.js'
import { pavementRise, renewed, sidewalks } from './railBendPlan.js'
import { looseGround, strewn } from './grit.js'

const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math
const lift = .104 // over the old strips, under the paint of the crossing
// The field of sand and holes covers the road from 6 m left of its middle to 10 m right of it.
const across = 192, along = 1024, left = 6, wide = 16
const clamp = (v, a = 0, b = 1) => max(a, min(b, v))
const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const v = sin(x * 127.1 + y * 311.7) * 43758.5453; return v - floor(v) }
function noise(x, y) {
  const i = floor(x), j = floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v)
  const mix = (a, b, k) => a + (b - a) * k
  return mix(mix(hash(i, j), hash(i + 1, j), s), mix(hash(i, j + 1), hash(i + 1, j + 1), s), t) - .5
}

const rows = [-1, 1].map((side) => sidewalks.filter((w) => w.side === side && renewed(w)).flatMap(({ a, b, end }) => end ? [a, b] : [a]).map(([x, z]) => bendPosition(x, z)))
// Where the two kerbs stand, in metres from the middle.
export function kerbs(s) {
  return rows.map((row) => {
    const i = clamp(row.findIndex(([t]) => t >= s), 1, row.length - 1), [a, p] = row[i - 1], [b, q] = row[i]
    return p + (q - p) * clamp((s - a) / (b - a))
  })
}

// Red: soot and dirt round the cracks. Green: sand, half-way at its edge. Blue: holes. Alpha: how far in from the outer edge.
export function bendWear() {
  const data = new Uint8Array(across * along * 4), byte = (v) => v <= 0 ? 0 : v >= 1 ? 255 : 255 * v
  const long = bendLength / along, high = wide / across
  for (let i = 0; i < along; i++) {
    const s = (i + .5) * long, [north, south] = kerbs(s), open = s > platformEnd
    const grass = shoulderEdge(s), low = .56 + .7 * noise(s * .34, 3) + .4 * noise(s * 1.3, 8), bay = (s < 31 ? .8 + .06 * max(0, min(9, s - 20)) : .72) + .5 * noise(s * .41, 21) + .4 * noise(s * 1.5, 5)
    const bare = 4.72 + .7 * noise(s * .22, 30) + .5 * noise(s * .9, 12) + 1.35 * (1 - smooth((s - platformEnd) / 2.8)) + .5 * (1 - smooth((s - 44) / 4.5))
    const ends = min((s - .2) / 4, (bendLength - s) / 7)
    for (let j = 0, k = 4 * i; j < across; j++, k += 4 * along) {
      const d = (j + .5) * high - left, sand = max(low - d + north, open ? d - bare : bay - south + d)
      data[k + 1] = byte(.5 + sand / 1.2)
      data[k + 3] = byte(open ? min((grass - d) / 1.4, ends) : ends)
    }
  }
  const stamp = ([a, b, l, w, t], draw) => {
    const r = 1.5 * l
    for (let i = max(0, floor((a - r) / long)); i <= min(along - 1, (a + r) / long); i++) for (let j = floor((b - r + left) / high); j <= (b + r + left) / high; j++) {
      const u = (i + .5) * long - a, v = (j + .5) * high - left - b
      draw(4 * (j * along + i), 1 - hypot((u * cos(t) + v * sin(t)) / l, (v * cos(t) - u * sin(t)) / w))
    }
  }
  for (const hole of holes) stamp(hole, (k, inside) => { data[k + 2] = max(data[k + 2], byte(.5 + inside / 2)) })
  stamp(sandyPatch, (k, inside) => { data[k + 1] = max(data[k + 1], byte(.5 + .25 * inside)) })
  for (const [half, , ...points] of cracks) for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [c, e] = points[i], n = ceil(hypot(c - a, e - b) / .2)
    for (let k = 0; k <= n; k++) {
      const s = a + (c - a) * k / n, d = b + (e - b) * k / n, x = s / bendLength * along - .5, y = (d + left) / wide * across - .5
      for (let I = round(x) - 3; I <= round(x) + 3; I++) for (let J = round(y) - 3; J <= round(y) + 3; J++) {
        if (I < 0 || I >= along) continue
        const q = 4 * (J * along + I), far = hypot((I - x) * bendLength / along, (J - y) * wide / across)
        data[q] = max(data[q], 255 * (half > .03 ? 1 : .6) * clamp(1 - far / .3))
      }
    }
  }
  return data
}

// Cracks are thin ribbons. A flat mask fine enough for them would be far larger.
export function crackRuns() {
  const runs = [], span = .16
  for (const [half, stray, ...points] of cracks) {
    const run = []
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [c, d] = points[i], n = ceil(hypot(c - a, d - b) / span)
      for (let k = 0; k < n + (i === points.length - 1); k++) {
        const s = a + (c - a) * k / n, e = b + (d - b) * k / n, j = noise(s * 3.1 + 40 * half, e * 3.1) + .55 * noise(s * 8.3, e * 8.3 + 200 * half)
        run.push([s + stray * 1.4 * noise(e * 4, s * 4 + 9), e + 2.4 * stray * j, half * (.75 + 1.1 * abs(noise(s * 2.3, 17 + half * 90)))])
      }
    }
    runs.push(run)
    // Short branches leave the thin ones.
    if (half < .03 && !(points[0][0] < crazed.to && points.at(-1)[0] > crazed.from && points[0][1] < 1)) for (let i = 9; i < run.length - 4; i += 11 + floor(9 * hash(i, half * 1e3))) {
      const [s, d] = run[i], [u, v] = run[i + 1], t = Math.atan2(v - d, u - s) + (hash(i, 3) < .5 ? -1 : 1) * (.7 + .6 * hash(i, 5)), n = 3 + floor(5 * hash(i, 9)), branch = [[s, d, half * .7]]
      for (let k = 1; k <= n; k++) {
        const [a, b] = branch.at(-1), w = t + 1.6 * noise(k * .9, i)
        branch.push([a + .13 * cos(w), b + .13 * sin(w), half * .7 * (1 - .7 * k / n)])
      }
      runs.push(branch)
    }
  }
  // A net of small plates beside the middle line.
  const { from, to, side: [inner, outer] } = crazed, step = .27, across = .19, node = (i, j) => [from + step * (i + .9 * (hash(i, j) - .5)), inner + across * (j + .8 * (hash(j + 40, i) - .5))]
  const n = floor((to - from) / step), m = floor((outer - inner) / across) + 1
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const reach = 1 - abs((i / n - .42) * 1.7), [s, d] = node(i, j)
    if (d > inner + (outer - inner) * (reach + .35 * noise(i * .5, 77))) continue
    for (const [p, q] of [[i + 1, j], [i, j + 1]]) {
      if (hash(i * 3 + p, j * 7 + q) < .22 || q >= m) continue
      const [u, v] = node(p, q), w = .004 + .008 * hash(i + 9, p + q)
      const run = []
      for (let k = 0; k < 5; k++) {
        const t = k / 4, sag = .055 * sin(PI * t)
        run.push([s + (u - s) * t + sag * (hash(i + k, q + 70) - .5) * 2, d + (v - d) * t + sag * (hash(j + k, p + 70) - .5) * 2, w * (.6 + hash(k + i, j + q))])
      }
      runs.push(run)
    }
  }
  return runs
}

const white = new T.Color(1, 1, 1), black = new T.Color(0, 1, 1)

function roadMesh({ scene, H, Batch, assets, season }) {
  const batch = new Batch()
  const edge = (s) => { const [n, k] = kerbs(s); return [n - .06, s < platformEnd ? k + .06 : shoulderEdge(s) + .5] }
  const point = (s, d) => [...bendSpot(s, d), s, d]
  // The loose earth settles onto the grass outside the tyre marks.
  const floorAt = (x, z) => {
    const y = H(x, z)
    if (x < 806) return y
    const [s, d] = bendPosition(x, z)
    return y - .055 * clamp((d - 4.6) / 1.5) * clamp((s - 45) / 3)
  }
  const steps = [...bendCourse.map(({ s }) => s).filter((s) => abs(s - platformEnd) > .4), platformEnd, platformEnd + .001].sort((a, b) => a - b)
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i]
    if (b - a < .01) continue
    const [n, k] = edge(a), [m, l] = edge(b - (b === platformEnd ? .001 : 0))
    drape(batch, [point(a, n), point(a, 0), point(b, 0), point(b, m)], lift, white, floorAt)
    drape(batch, [point(a, 0), point(a, k), point(b, l), point(b, 0)], lift, white, floorAt)
  }
  for (const run of crackRuns()) for (let i = 1; i < run.length; i++) {
    const [a, b, w] = run[i - 1], [c, d, v] = run[i], p = run[max(0, i - 2)], q = run[min(run.length - 1, i + 1)]
    const turn = (g, h) => { const l = hypot(h[0] - g[0], h[1] - g[1]) || 1; return [-(h[1] - g[1]) / l, (h[0] - g[0]) / l] }
    const [e, f] = turn(p, run[i]), [g, h] = turn(run[i - 1], q)
    const at = (s, o, x, y, k) => [...bendSpot(clamp(s + x * k, 0, bendLength), o + y * k), s, 0]
    const A = at(a, b, e, f, -w), B = at(a, b, e, f, w), C = at(c, d, g, h, v), D = at(c, d, g, h, -v)
    A[3] = D[3] = -1
    B[3] = C[3] = 1
    drape(batch, [A, B, C, D], lift + .003, black, floorAt)
  }
  const wear = new T.DataTexture(bendWear(), along, across, T.RGBAFormat, T.UnsignedByteType)
  wear.magFilter = T.LinearFilter
  wear.minFilter = T.LinearMipmapLinearFilter
  wear.generateMipmaps = true
  wear.anisotropy = 8
  wear.needsUpdate = true
  const mesh = batch.finish(scene, assets.asphalt_02, { transparent: true, depthWrite: false, side: T.FrontSide })
  mesh.name = 'station bend road'
  mesh.renderOrder = -2.4 // after the patches over the junctions
  mesh.material.userData.pavement = true
  mesh.material.defines = { CITY_ASPHALT: 1, BARE_EARTH: 1 }
  mesh.material.onBeforeCompile = (shader) => {
    courtWinter(shader, season, assets)
    Object.assign(shader.uniforms, { wear: { value: wear }, aggregate: { value: assets.rocky_gravel }, season })
    shader.fragmentShader = 'uniform sampler2D wear, aggregate; uniform vec3 season;\n' + grain + shader.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', roadway)
    looseGround(shader, assets)
  }
}

const grain = `
  float bit(vec2 p) { return texture2D(aggregate, p).g - .266; }
  // Only the wider light and dark patches, without the stones of the picture.
  float broad(vec2 p, float soft) { return texture2D(aggregate, p, soft).g - .266; }
  // Walked and driven snow, thin enough for the ground to show between. It is smoother on earth.
  vec3 wintry(vec3 ground, vec2 p, float bare, float earthen) {
    float prints = texture2D(aggregate, p.yx * vec2(.61,.78), 2.5 * earthen).r, silt = texture2D(aggregate, p * .14).b, fine = mix(texture2D(aggregate, p * 1.7).g, .27, .7 * earthen);
    prints = mix(prints, 1.8 * prints - .27, earthen);
    float snow = smoothstep(.24, .49, prints * .56 + fine * .34 + silt * .27);
    vec3 cover = vec3(.87,.893,.93) * (.76 + .46 * fine + .14 * prints);
    return mix(ground, cover, (.5 + .48 * snow) * (1. - bare));
  }
  // The red granite of the quarries, crushed to grit. The stones themselves come from grit.js.
  vec3 granite(vec3 tone, vec2 p) {
    float b = broad(p * .63, 3.), c = broad(p.yx * .17, 3.), e = bit(mat2(.027,.016,-.016,.027) * p);
    return tone * clamp(1. + .5 * b + 1.3 * c + .7 * e, .5, 1.5) * (vec3(1.) + vec3(.1,-.02,-.06) * clamp(9. * c, -1., 1.));
  }
`
const box = (w) => `(clamp((${w} - off) / aa + .5, 0., 1.) - clamp((-${w} - off) / aa + .5, 0., 1.))`
const roadway = `
  vec2 p = courtXY;
  float s = vMapUv.x, d = vMapUv.y, pools = 0., soaked = 0.;
  float fine = bit(p * 1.9), grit = bit(p * .71), bed = bit(p * .043), slow = bit(mat2(.011,.007,-.007,.011) * p);
  if (vColor.r < .5) {
    float edge = abs(d) + 2.6 * fine + 1.9 * grit;
    float inside = 1. - smoothstep(.3, 1., edge);
    vec4 around = texture2D(wear, vec2(s / ${bendLength.toFixed(3)}, .4));
    diffuseColor.rgb = vec3(.052,.05,.047) * (1. + 1.5 * fine);
    diffuseColor.a *= .8 * inside * smoothstep(.1, .6, around.a) * (1. - .72 * season.z);
  } else {
    vec4 worn = texture2D(wear, vec2(s / ${bendLength.toFixed(3)}, (d + ${left.toFixed(1)}) / ${wide.toFixed(1)}));
    float tar = dot(texture2D(map, p * .37).rgb, vec3(.333)), tar2 = dot(texture2D(map, p.yx * .113).rgb, vec3(.333));
    // Smooth, greenish grey asphalt, a little warmer on the uphill side and paler in the bus bay.
    vec3 road = mix(vec3(.214,.232,.229), vec3(.236,.241,.236), smoothstep(-.5, .3, -d + 3. * bed));
    road *= clamp(1. + .6 * fine + .42 * grit + .3 * bed + .4 * slow + .34 * (tar - .36) + .12 * (tar2 - .36), .72, 1.26);
    float bay = smoothstep(3.5, 3.8, d + 2. * grit);
    road = mix(road, road * vec3(1.12,1.07,1.06), bay);
    float tyre = 1. - smoothstep(.1, .62, abs(abs(abs(d) - 1.75) - .8) + 1.4 * bed);
    road *= 1. - .075 * tyre * (1. - bay);
    road *= 1. - .34 * worn.r * (.75 + 2.2 * grit);
    float hole = smoothstep(.47, .56, worn.b + .55 * grit + .3 * fine);
    road = mix(road, vec3(.062,.06,.057) * (1. + 2.2 * fine), .9 * hole);
    // Paint, worn through where the stones stand up.
    float aa = max(fwidth(d), .003), chipped = smoothstep(-.115, -.03, .7 * fine + .5 * grit + .5 * bed);
    float off = abs(d + .012 * sin(s * .37) + .01 * sin(s * 1.3)), line = ${box('.052')} * (.52 + .4 * chipped);
    off = abs(d - ${edgeLine.toFixed(2)} + .02 * sin(s * .21));
    line = max(line, ${box('.06')} * (.66 + .3 * chipped));
    off = abs(d - ${oldEdgeLine.at.toFixed(2)} + .05 * sin(s * .17));
    line = max(line, ${box('.055')} * smoothstep(${oldEdgeLine.from.toFixed(1)}, ${(oldEdgeLine.from + 1).toFixed(1)}, s) * (1. - smoothstep(60., ${oldEdgeLine.to.toFixed(1)}, s)) * (.2 + .5 * chipped));
    line *= smoothstep(.2, .9, s);
    // Sand washed down to the kerbs, and the open shoulder.
    float verge = worn.g + .62 * grit + .5 * bed + .32 * fine, loose = smoothstep(.46, .575, verge);
    // Single stones roll out onto the asphalt.
    bool stray = verge > .3 && verge < .5 && ${strewn('1.3 * (.52 - verge)')};
    float film = .3 * smoothstep(.2, .5, worn.g + .8 * bed);
    vec3 earth = granite(vec3(.186,.138,.117), p);
    float deep = smoothstep(4.9, 6., d) * smoothstep(42., 46., s);
    // Buses pull off here. Two pale tracks run along the earth, and water stood in the lowest places.
    float rut = 3. * broad(vec2(s * .045, d * .11), 5.), track = 1. - smoothstep(.12, .5, abs(abs(d - 6. + 1.6 * rut) - .78) + .5 * grit);
    earth *= 1. + deep * (.8 * rut + .16 * track);
    earth = mix(earth, vec3(.083,.061,.052) * (1. + .5 * fine), .5 * deep * smoothstep(.05, .13, -rut + .3 * bed));
    line *= 1. - .85 * loose;
    soaked = loose;
    stony = stray ? 1. : loose * mix(.3, mix(.55, .22, track), deep);
    sandy = .3 * loose;
    road = mix(road, earth, stray ? 1. : max(loose, film * (1. - hole)));
    diffuseColor.rgb = mix(road, vec3(.63,.635,.6) * (1. + .5 * fine), line);
    if (season.z > .01) {
      float ruts = 1. - smoothstep(.05, .5, abs(abs(abs(d) - 1.75) - .8) + 1.6 * bed + .5 * grit);
      vec3 snowy = wintry(diffuseColor.rgb, p, .36 * ruts * (1. - bay) + .1, loose);
      stony *= 1. - .85 * season.z;
      sandy = mix(sandy, .5 * loose, season.z);
      diffuseColor.rgb = mix(diffuseColor.rgb, snowy, season.z);
    }
    pools = max(smoothstep(.068, .1, -bed - .6 * slow - .2 * fine), hole) * (1. - loose);
    diffuseColor.a *= max(smoothstep(.12, .42, worn.a + .7 * grit + .4 * fine), line);
    if (diffuseColor.a < .004) discard;
  }
`

const soil = `
  vec2 p = courtXY;
  float kind = vMapUv.y, inner = vMapUv.x;
  float a = bit(p * 1.7), b = bit(p * .6), c = bit(p.yx * .16);
  stony = kind > 1.5 ? 0. : kind > .5 ? .12 : .42;
  sandy = kind > 1.5 ? 0. : kind > .5 ? 1. : .3;
  vec3 tone = granite(vec3(.19,.143,.121), p);
  // Black soil along the ditch, dug over and wet.
  vec3 peat = mix(vec3(.028,.021,.016), vec3(.092,.068,.05), smoothstep(-.05, .11, b + .5 * c)) * clamp(1. + .9 * a, .4, 1.7);
  tone = mix(tone, peat, step(.5, kind));
  diffuseColor.a *= smoothstep(.16, .5, inner + 1.1 * b + .8 * a + .7 * c);
  if (kind > 1.5) {
    // Standing water. It takes the colour of the sky at a low angle.
    float low = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition)));
    tone = mix(vec3(.07,.058,.05), vec3(.42,.45,.48), .1 + .62 * low * low);
    diffuseColor.a = .92 * smoothstep(.26, .4, inner + 1.5 * b + 2.4 * c + .3 * a);
  }
  diffuseColor.rgb = mix(tone, wintry(tone, p, .25, 1.), season.z);
  stony *= 1. - .85 * season.z;
  diffuseColor.a *= 1. - .85 * season.z * step(.5, kind);
  if (diffuseColor.a < .004) discard;
`

// The paving is packed red grit. Around it lie the soft patches of earth.
function gritMeshes({ scene, H, Batch, assets, season }, top, asphalt) {
  const slab = new Batch(), patch = new Batch(), tint = new T.Color(1, 1, 1)
  for (const { a, b, side } of sidewalks.filter(renewed)) {
    const ring = [a.slice(0, 2), a.slice(2), b.slice(2), b.slice(0, 2)].map(([x, z]) => [x, z, x, z])
    if (side < 0) ring.reverse()
    // The worn edges of the old strips end under it.
    asphalt.outline?.(ring, 0, tint, top)
    drape(slab, ring, 0, tint, top)
  }
  const { from, to, near, deep } = ditch, step = 1.1
  const bank = (s) => {
    const taper = min(1, (s - from) / 4, (to - s) / 5), reach = (deep[0] + (deep[1] - deep[0]) * (.5 + noise(s * .4, 60))) * max(.12, taper)
    return [near + .1, near - reach * .45, near - reach].map((d) => bendSpot(s, d))
  }
  for (let s = from; s < to - .01; s += step) {
    const e = min(to, s + step), [a, b, c] = bank(s), [d, g, h] = bank(e), y = 1
    drape(patch, [[...c, 0, y], [...b, 1, y], [...g, 1, y], [...h, 0, y]], .034, tint, H)
    drape(patch, [[...b, 1, y], [...a, 1, y], [...d, 1, y], [...g, 1, y]], .034, tint, H)
  }
  pathMouth.forEach((p, i) => {
    const q = pathMouth[(i + 1) % pathMouth.length]
    drape(patch, [[802.3, 767.9, 1, 0], [...q, 0, 0], [...p, 0, 0]], .066, tint, H)
  })
  for (const [x, z, l, w, turn] of pathPuddles) for (let i = 0, n = 14; i < n; i++) {
    const at = (k) => { const t = 2 * PI * k / n, u = l * cos(t), v = w * sin(t); return [x + u * cos(turn) - v * sin(turn), z + u * sin(turn) + v * cos(turn), 0, 2] }
    drape(patch, [[x, z, 1, 2], at(i + 1), at(i)], .072, tint, H)
  }
  for (const [batch, code, options] of [
    [slab, `
      vec2 p = courtXY;
      diffuseColor.rgb = granite(vec3(.205,.152,.133), p);
      diffuseColor.rgb = mix(diffuseColor.rgb, wintry(diffuseColor.rgb, p, .05, 1.), season.z);
      stony = .3 * (1. - .85 * season.z);
      sandy = .3 + .2 * season.z;`, { polygonOffset: true, polygonOffsetUnits: -1 }],
    [patch, soil, { transparent: true, depthWrite: false, side: T.FrontSide }],
  ]) {
    const mesh = batch.finish(scene, assets.asphalt_02, options)
    mesh.name = 'station bend ' + (batch === slab ? 'pavement' : 'earth')
    if (batch === patch) mesh.renderOrder = -2.3
    mesh.material.userData.pavement = true
    mesh.material.defines = { [batch === slab ? 'BEND_PAVING' : 'BEND_EARTH']: 1 }
    mesh.material.onBeforeCompile = (shader) => {
      courtWinter(shader, season, assets)
      Object.assign(shader.uniforms, { aggregate: { value: assets.rocky_gravel }, season })
      shader.fragmentShader = 'uniform sampler2D aggregate; uniform vec3 season;\n' + grain + shader.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', code)
      looseGround(shader, assets)
    }
  }
}

// Four finishes for a metre of stone, in two versions each: lime, tar paint, lime nearly gone, bare.
const tile = [256, 120]
export function bendKerbPaint(surface) {
  return away(surface, 'bendKerbPaint')(512, 512, (c) => {
    const { random, rect, blot } = painter(c, 733)
    rect(0, 0, 512, 512, '#8f8b83')
    for (let i = 0; i < 8; i++) {
      const [w, h] = tile, x = (i % 2) * w, y = 4 + floor(i / 2) * (h + 6), kind = floor(i / 2)
      c.save()
      c.beginPath()
      c.rect(x, y - 3, w, h + 6)
      c.clip()
      rect(x, y - 3, w, h + 6, '#96928a')
      for (let k = 0; k < 90; k++) blot(x + random() * w, y + random() * h, 3 + random() * 26, 2 + random() * 9, k % 3 ? '#6f6b6322' : '#bab5aa2c')
      if (kind < 3) {
        const coat = ['#dedfda', '#2b3140', '#cdccc5'][kind]
        rect(x, y - 3, w, h + 6, coat)
        for (let k = 0; k < 40; k++) blot(x + random() * w, y + random() * h, 8 + random() * 40, 3 + random() * 10, kind === 1 ? '#5a626f26' : '#a9a79f24')
        // Chips along the upper edge and scuffs from tyres on the face.
        const lost = [26, 34, 105][kind]
        for (let k = 0; k < lost; k++) {
          const px = x + random() * w, py = y + (random() < .55 ? h * (.28 + .16 * random()) : h * random()), r = 2 + 9 * random() ** 2
          for (let q = 0; q < 4; q++) blot(px + (random() - .5) * 2.2 * r, py + (random() - .5) * r, r * (.3 + .6 * random()), r * (.2 + .35 * random()), '#8b867d')
        }
        for (let k = 0; k < (kind === 2 ? 5 : 2); k++) blot(x + random() * w, y + h * (.45 + .4 * random()), 14 + 26 * random(), 4 + 6 * random(), '#33333199')
      }
      // Dirt creeps up from the gutter.
      const g = c.createLinearGradient(0, y + h * .52, 0, y + h + 3)
      g.addColorStop(0, '#6b534500')
      g.addColorStop(1, '#6b5345d0')
      rect(x, y + h * .52, w, h * .48 + 3, g)
      for (let k = 0; k < 700; k++) rect(x + random() * w, y + random() * h, 1.3, 1.3, random() < .5 ? '#3f3c3738' : '#ffffff30')
      rect(x, y - 3, 3, h + 6, '#3a363199')
      rect(x + w - 3, y - 3, 3, h + 6, '#3a363199')
      c.restore()
    }
  })
}

// A stone from its top edge at the back, over the rounded nose and down to the gutter.
const profile = [[.15, .012, 0], [.024, .012, .36], [0, -.012, .44], [0, -.17, 1]]
export function stoneFinish(side, i, x) {
  if (side > 0) return x > 776 ? (i % 3 ? 0 : 1) : 3
  return x < 772 ? 3 : i % 6 === 2 ? 1 : i % 4 === 1 ? 0 : 2
}
function kerbMesh({ scene, Batch, surface, season }, top) {
  const batch = new Batch(), uv = (kind, version, t, v) => {
    const [w, h] = tile, x = version * w + 3 + t * (w - 6), y = 4 + kind * (h + 6) + v * h
    return [x / 512, 1 - y / 512]
  }
  const laid = { [-1]: 0, 1: 0 }
  const white = 0xffffff
  for (const walk of sidewalks.filter(renewed)) {
    const { a, b, side, end } = walk, long = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(long / 1.04))
    const u = (b[0] - a[0]) / long, v = (b[1] - a[1]) / long, inward = [-v * side, u * side]
    const at = (t, [off, h]) => { const x = a[0] + (b[0] - a[0]) * t + inward[0] * off, z = a[1] + (b[1] - a[1]) * t + inward[1] * off; return [x, top(x, z) + h, z] }
    for (let i = 0; i < n; i++) {
      const j = laid[side]++, s = (i + .006) / n, e = (i + .994) / n, sunk = hash(j, side + 4) < .2 ? -.012 : 0
      const kind = stoneFinish(side, j, a[0] + (b[0] - a[0]) * s), version = j % 2
      for (let k = 1; k < profile.length; k++) {
        const [p, q] = [profile[k - 1], profile[k]], low = (r) => [r[0], r[1] + sunk]
        const quad = [at(s, low(p)), at(s, low(q)), at(e, low(q)), at(e, low(p))], map = [...uv(kind, version, 0, p[2]), ...uv(kind, version, 0, q[2]), ...uv(kind, version, 1, q[2]), ...uv(kind, version, 1, p[2])]
        batch.face(quad, white, map, side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])
      }
    }
    // A thin white edging holds the grit in at the back, and across the end of the platform.
    const edging = (p, q, from) => {
      const l = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, m = max(1, round(l))
      const spot = (t, off, h) => { const x = p[0] + dx * l * t - dz * off, z = p[1] + dz * l * t + dx * off; return [x, top(x - (x - from[0]) * .02, z) + h, z] }
      for (let i = 0; i < m; i++) {
        const s = (i + .005) / m, e = (i + .995) / m, kind = hash(i, p[0]) < .24 ? 2 : 0, up = .03 + .012 * hash(i, p[1])
        const faces = [[[-.04, -.26], [-.04, up]], [[-.04, up], [.04, up]], [[.04, up], [.04, -.03]]]
        for (const [[o, g], [r, h]] of faces) batch.face([spot(s, o, g), spot(e, o, g), spot(e, r, h), spot(s, r, h)], white, [...uv(kind, i % 2, 0, .3), ...uv(kind, i % 2, 1, .3), ...uv(kind, i % 2, 1, .05), ...uv(kind, i % 2, 0, .05)])
      }
    }
    const middle = [(a[0] + b[2]) / 2, (a[1] + b[3]) / 2]
    edging(a.slice(2), b.slice(2), middle)
    if (end) edging(b.slice(0, 2), b.slice(2), middle)
  }
  const mesh = batch.finish(scene, bendKerbPaint(surface))
  mesh.name = 'station bend kerbs'
  mesh.material.userData.streetObjects = true
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float up = abs(dot(normalize(vNormal), (viewMatrix * vec4(0.,1.,0.,0.)).xyz));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8,.83,.87), season.z * (.12 + .66 * smoothstep(.7, .95, up)));`)
  }
}

export function bendRoad(context) {
  const top = (x, z) => context.H(x, z) + pavementRise(x, z)
  roadMesh(context)
  gritMeshes(context, top, context.asphalt)
  kerbMesh(context, top)
}
