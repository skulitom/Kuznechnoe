import * as T from 'three'
import { courtWinter } from './courtWinter.js'
import { looseGround } from './grit.js'
import { litterMap } from './forestFloor.js'

// Use the terrain's 4 m squares. Each square is drawn once, regardless of
// how many treads meet in it. Distance to a capped line also covers forks
// between mapped nodes and the inside of a bend, without stacked ribbons.
export const pathLift = .0325
const cell = 4
const key = (x, z) => x * 65536 + z
const side = 1404, half = side / 2
const clamp = t => Math.min(1, Math.max(0, t))

// `wooded` tells where a path runs under trees.
export function footpaths(wooded) {
  const drawn = new Map(), bare = new Map()
  // Most plants stand in a square without any path. One look at this table settles that.
  const crossed = new Uint8Array(side * side)
  // The share of a link that lies in a wood, so that the edge of a wood is not a hard line.
  const woods = (x, z, dx, dz) => [0, .25, .5, .75, 1].filter(t => wooded?.(x + t * dx, z + t * dz)).length / 5
  function add(points, width, gravel = false, tiles = drawn) {
    const r = width * .5
    // Allow for scattered grit and tufts leaning in from the verge.
    const reach = r + .65
    for (let i = 1; i < points.length; i++) {
      const { x, z } = points[i - 1]
      const dx = points[i].x - x, dz = points[i].z - z
      const length2 = dx * dx + dz * dz
      if (length2 < .0001) continue
      const part = { x, z, dx, dz, inv: 1 / length2, r, gravel, wood: woods(x, z, dx, dz) }
      // Clip the centreline to each expanded row before finding its columns.
      // This keeps long diagonal trails linear in length.
      const low = Math.floor((Math.min(z, z + dz) - reach) / cell)
      const high = Math.floor((Math.max(z, z + dz) + reach) / cell)
      for (let j = low; j <= high; j++) {
        const a = dz ? clamp((j * cell - reach - z) / dz) : 0
        const b = dz ? clamp(((j + 1) * cell + reach - z) / dz) : 1
        const first = Math.floor((x + Math.min(a * dx, b * dx) - reach) / cell)
        const last = Math.floor((x + Math.max(a * dx, b * dx) + reach) / cell)
        for (let k = first; k <= last; k++) {
          const id = key(k, j)
          let tile = tiles.get(id)
          if (!tile) {
            tile = { x: k * cell, z: j * cell, parts: [] }
            tiles.set(id, tile)
            if (Math.min(k, j) >= -half && Math.max(k, j) < half) crossed[(k + half) * side + j + half] = 1
          }
          tile.parts.push(part)
        }
      }
    }
  }

  // Paving that is drawn elsewhere, and only has to stay free of plants.
  const keepClear = (points, width) => add(points.map(([x, z]) => ({ x, z })), width / .82, false, bare)

  function under(tile, x, z, margin) {
    if (!tile) return false
    for (const s of tile.parts) {
      const u = x - s.x, v = z - s.z
      const t = clamp((u * s.dx + v * s.dz) * s.inv)
      if ((u - t * s.dx) ** 2 + (v - t * s.dz) ** 2 < (s.r * .82 + margin) ** 2) return true
    }
    return false
  }

  // The verge generator runs after the model is built. Filter at the end
  // so replacement routes also clear tufts seeded alongside the old ways.
  function trim(rows, stride = 4) {
    let kept = 0
    const keep = i => {
      if (i !== kept) for (let j = 0; j < stride; j++) rows[kept + j] = rows[i + j]
      kept += stride
    }
    for (let i = 0; i < rows.length; i += stride) {
      const x = rows[i], z = rows[i + 2]
      const k = Math.floor(x / cell), j = Math.floor(z / cell), known = k >= -half && k < half && j >= -half && j < half
      if (known && !crossed[(k + half) * side + j + half]) { keep(i); continue }
      const id = key(k, j)
      const crown = stride === 8 && (rows[i + 4] >= 8 || rows[i + 7] < 0)
      const margin = Math.min(.57, rows[i + 3] * (stride === 8 ? .7 : .36))
      if (crown || !under(drawn.get(id), x, z, margin) && !under(bare.get(id), x, z, margin)) keep(i)
    }
    rows.length = kept
  }

  function draw({ scene, H, Batch, assets, season }) {
    const tiles = drawn
    if (!tiles.size) return
    const ground = new Batch()
    // Two texels per segment, addressed by the start and count on each face.
    const columns = 512
    let total = 0
    for (const tile of tiles.values()) total += tile.parts.length
    const rows = Math.ceil(total / columns)
    const data = new Float32Array(columns * rows * 8)
    let next = 0
    for (const { x, z, parts } of tiles.values()) {
      const i = ground.vertices.length / 3
      for (const [a, b] of [[x,z], [x,z+cell], [x+cell,z], [x+cell,z+cell]]) {
        ground.vertices.push(a, H(a,b) + pathLift, b)
        ground.uv.push(a, b)
        ground.colours.push(next % columns, Math.floor(next / columns), parts.length)
      }
      ground.index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
      for (const s of parts)
        data.set([s.x, s.z, s.dx, s.dz, s.inv, s.r, +s.gravel, s.wood], next++ * 8)
    }
    const field = new T.DataTexture(data, columns * 2, rows, T.RGBAFormat, T.FloatType)
    field.needsUpdate = true
    const mesh = ground.finish(scene, assets.gravel_road, {
      transparent: true, depthWrite: false, side: T.FrontSide,
    })
    mesh.renderOrder = -3 // under the flared mouths of vehicle junctions
    mesh.material.userData.pavement = true
    mesh.material.userData.unpaved = true
    mesh.material.onBeforeCompile = s => {
      courtWinter(s, season, assets)
      s.uniforms.links = { value: field }
      s.uniforms.aggregate = { value: assets.rocky_gravel }
      s.uniforms.litter = { value: wooded ? litterMap() : null }
      s.uniforms.season = season
      s.fragmentShader = 'uniform sampler2D links, aggregate, litter; uniform vec3 season;\n' +
        s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', soil)
      looseGround(s, assets)
    }
  }
  return { add, keepClear, trim, draw, clear: () => [drawn, bare].forEach(tiles => tiles.clear()) }
}

// All materials share world-space grain. Use the clearest tread and blend
// mineral colour across the overlap, including when two trails cross mid-link.
const soil = `
  vec2 p = vMapUv;
  vec2 drift = .047*sin(p.yx*1.13 + .45*p) + .038*sin(p*.63-p.yx*.45);
  float edge = -10., overlap = -10., wear = 0., wood = 0.;
  vec2 mineral = vec2(0.);
  ivec3 tile = ivec3(vColor + .5);
  int cols = textureSize(links, 0).x / 2;
  for (int i=0; i<tile.z; i++) {
    int col = tile.x + i;
    ivec2 loc = ivec2(2*(col % cols), tile.y + col/cols);
    vec4 link = texelFetch(links, loc, 0);
    vec4 size = texelFetch(links, loc + ivec2(1,0), 0);
    vec2 v = p + drift - link.xy;
    float d = length(v - link.zw * clamp(dot(v,link.zw) * size.x, 0., 1.));
    float rim = size.y - d;
    overlap = max(overlap, min(rim, edge));
    edge = max(edge, rim);
    float amount = smoothstep(-.29, .42, rim);
    mineral += vec2(size.z, 1.) * amount;
    wood += size.w * amount;
    wear = max(wear, 1. - smoothstep(.035, size.y * .89, d));
  }
  // Ease the inside corner of a fork. Limit the fillet to two arms so
  // a finely sampled bend cannot inflate the verge.
  edge += .115 * smoothstep(-.46, .0, overlap - edge);
  if (edge < -.42) discard;
  float gravel = mineral.x / max(.001,mineral.y);
  wood /= max(.001,mineral.y);
  float grit = texture2D(aggregate, p * 1.12, -.72).g - .266;
  float stones = texture2D(aggregate, p.yx * .54, -.46).g - .266;
  float silt = texture2D(map, p.yx * .231).g - .35;
  float fine = texture2D(map, p * 1.49, -.8).g - .35;
  // Sample coarse colour separately from the tiny fragments underfoot.
  float earth = texture2D(aggregate, p * .212, .31).g - .266;
  float dust = texture2D(map, p * .082, 1.65).g - .35;
  float scatter = clamp(.31*grit + .42*stones + .48*silt + .23*fine + .59*earth, -.205,.205);
  float rim = edge + scatter + .036*sin(2.9*p.x+1.4*p.y) + .051*sin(.81*p.x-2.16*p.y);
  float cover = smoothstep(-.115, .249, rim);
  if (cover < .002) discard;
  float centre = smoothstep(.04,.89,wear + .72*silt + .31*stones);
  float packed = centre * clamp(.74 + 1.26*dust + 1.1*earth,.32,1.);
  float speck = texture2D(aggregate, p.yx * 1.97, -.6).g - .266;
  // The stones and grains themselves come from grit.js.
  float grain = clamp(.98 + .2*grit + .3*fine + .5*stones + .6*silt, .6,1.45);
  float tint = smoothstep(-.16,.17,earth + .62*silt + .87*dust);
  vec3 dirt = mix(vec3(.14,.085,.051),vec3(.289,.196,.132), tint);
  // Paths are strewn with the same pink and grey granite as the shoulders, earth paths thinly.
  dirt = mix(dirt, vec3(.352,.301,.275) * (.6 + .6*tint), .3 * (1.-wood));
  vec3 soil = mix(dirt, vec3(.352,.301,.275), gravel*.65);
  soil = mix(soil,mix(vec3(.45,.343,.245),vec3(.44,.381,.356),gravel),packed*.78);
  // The three shortcuts below Gagarina 5 are worn through the short
  // turf to grey sand. Use the merged path distance, including at the
  // Y on the hill, so the arms share a single pale centre and soft rim.
  // The tracks through the pine hollow show the same pale grit from above.
  vec2 fork = (p - vec2(1065., -61.)) * vec2(.026, .044);
  vec2 hollow = (p - vec2(1766., 303.)) * vec2(.0112, .0074);
  float shortcut = 1. - smoothstep(.43, 1., dot(fork,fork));
  float fade = max(shortcut, 1. - smoothstep(.84, 1., dot(hollow,hollow)));
  if (fade > 0.) {
    float tread = smoothstep(.07, .51, rim + .12*wear + .38*earth);
    vec3 verge = mix(vec3(.12,.147,.04), vec3(.30,.26,.16), tint);
    vec3 sand = mix(vec3(.378,.326,.271), vec3(.52,.48,.418), packed);
    soil = mix(soil, mix(verge, sand, tread), fade);
    cover *= mix(1., smoothstep(-.14,.34,rim+.24*stones),fade*(1.-season.z));
  }
  // Under trees the tread is dark humus with needles and old leaves, kicked aside in the
  // middle. The same tile lies on the forest floor on both sides.
  if (wood > .01 && season.z < .5) {
    vec3 bits = texture2D(litter, p * .41).rgb;
    float lies = 1. - .7*packed;
    vec3 humus = mix(vec3(.077,.05,.031), vec3(.168,.112,.072), tint);
    humus = mix(humus, vec3(.236,.17,.118), packed*.72);
    humus *= 1. - .62*(1.-bits.r)*lies;
    humus = mix(humus, vec3(.285,.155,.055), bits.g*.75*lies);
    humus = mix(humus, mix(vec3(.21,.115,.04),vec3(.56,.255,.04),season.y), bits.b*lies*(.4+.5*season.y));
    soil = mix(soil, humus, wood*(1.-.5*gravel));
  }
  float chip = smoothstep(.13,.32,speck + .58*grit) * (1. - .91*centre) * (1. - .8*wood);
  soil = mix(soil, vec3(.51,.466,.392), chip*.16);
  soil *= mix(grain,1.,.29*packed) * (.84 + .16*smoothstep(.04,.45,rim));
  soil *= clamp(1. + 1.09*dust + .7*earth,.8,1.21);
  stony = mix(mix(.34,.5,gravel), mix(.1,.18,gravel), packed) * (1.-.75*wood) * smoothstep(.0,.3,cover);
  sandy = mix(.12, .5, fade) * (1.-.6*wood);
  float traffic = smoothstep(.04, .89, .87*packed + .38*wear + .53*stones);
  vec3 snow = mix(vec3(.764,.807,.87),vec3(.425,.476,.544),traffic) * (.64+.36*grain);
  diffuseColor.rgb = mix(soil,snow,season.z * clamp(.935 + .78*scatter - .21*traffic,.54,1.));
  stony *= 1. - .85*season.z;
  sandy = mix(sandy, .55, season.z);
  diffuseColor.a *= cover;
`
