import * as T from 'three'
import { courtWinter } from './courtWinter.js'
import { looseGround } from './grit.js'
import { litterMap } from './forestFloor.js'
import { cell, distanceSquared, pathTiles } from './pathTiles.js'
import { cellKey, cullByBox } from './spatialBatches.js'
import { terrainSize, tilesAcross } from './terrainGrid.js'

// Use the terrain's 4 m squares. Each square is drawn once, regardless of
// how many treads meet in it. Distance to a capped line also covers forks
// between mapped nodes and the inside of a bend, without stacked ribbons.
export const pathLift = .0325

// The fragment shader drops every point more than .42 m past the rim.
// At a fork it can add .115 m, and the drift moves each axis by at most
// .085 m. Leave room for all three and the half-diagonal of a ground
// square. Keep both triangles, in order, if any path could touch it.
// Do this after computing normals so the edges keep their original light.
function trimVerge(geometry, patches) {
  const { array } = geometry.index
  let read = 0, write = 0
  for (const { x, z, n, parts } of patches) {
    const step = cell / n, extra = .7 + step * Math.SQRT1_2
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = x + (i + .5) * step, v = z + (j + .5) * step
      for (const s of parts) {
        if (distanceSquared(s, u, v) > (s.r + extra) ** 2) continue
        if (read !== write) for (let k = 0; k < 6; k++) array[write + k] = array[read + k]
        write += 6
        break
      }
      read += 6
    }
  }
  if (write < array.length) geometry.setIndex(new T.BufferAttribute(array.slice(0, write), 1))
}

// `wooded` tells where a path runs under trees.
export function footpaths(wooded) {
  const { drawn, canopy, ...paths } = pathTiles(wooded)

  function draw({ scene, H, Batch, assets, season }) {
    const tiles = drawn
    if (!tiles.size) return
    // Keep the two-triangle walks together. The much denser woodland
    // sections can leave the view independently, with their terrain tile.
    const batches = new Map()
    // Two texels per segment, addressed by the start and count on each face.
    const columns = 512
    let total = 0
    for (const tile of tiles.values()) total += tile.parts.length
    const rows = Math.ceil(total / columns)
    const data = new Float32Array(columns * rows * 8)
    let next = 0
    for (const { x, z, parts } of tiles.values()) {
      const n = H.trailSteps?.(x, z) ?? 1
      const key = n === 1 ? null : cellKey(x, z, terrainSize / tilesAcross)
      if (!batches.has(key)) batches.set(key, { ground: new Batch(), patches: [] })
      const { ground, patches } = batches.get(key), from = ground.vertices.length / 3
      if (key !== null) patches.push({ x, z, n, parts })
      // Same half-metre triangles as the worn ground. Interpolate the four
      // original canopy samples rather than sampling trees at each step.
      const a = canopy(x / cell, z / cell), b = canopy(x / cell, z / cell + 1)
      const c = canopy(x / cell + 1, z / cell), d = canopy(x / cell + 1, z / cell + 1)
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const u = i / n, v = j / n, X = x + cell * u, Z = z + cell * v
        ground.vertices.push(X, H(X, Z) + pathLift, Z)
        ground.uv.push(X, Z)
        // The integer part indexes the links, with a quarter unit left
        // for the interpolated shade. No extra vertex stream or sampler.
        const shade = u + v <= 1 ? a * (1 - u - v) + b * v + c * u : d * (u + v - 1) + b * (1 - u) + c * (1 - v)
        ground.colours.push(next % columns, Math.floor(next / columns), parts.length + .25 * shade)
        if (i < n && j < n) {
          const k = from + i * (n + 1) + j
          ground.index.push(k, k + 1, k + n + 1, k + n + 1, k + 1, k + n + 2)
        }
      }
      for (const s of parts)
        data.set([s.x, s.z, s.dx, s.dz, s.inv, s.r, +s.gravel, s.invLength], next++ * 8)
    }
    const field = new T.DataTexture(data, columns * 2, rows, T.RGBAFormat, T.FloatType)
    field.needsUpdate = true
    const options = { transparent: true, depthWrite: false, side: T.FrontSide }
    let material
    for (const [key, { ground, patches }] of batches) {
      // Only the original coarse triangles need the wide normal filter.
      if (key === null) ground.draped = [{ from: 0, to: ground.vertices.length / 3, height: H }]
      const mesh = ground.finish(scene, assets.gravel_road, options, false, material)
      mesh.renderOrder = -3 // under the flared mouths of vehicle junctions
      material ??= mesh.material
      if (key !== null) {
        trimVerge(mesh.geometry, patches)
        mesh.geometry.computeBoundingBox()
        cullByBox(mesh, mesh.geometry.boundingBox)
      }
    }
    material.userData.pavement = true
    material.userData.unpaved = true
    material.onBeforeCompile = s => {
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
  return { ...paths, draw }
}

// All materials share world-space grain. Use the clearest tread and blend
// mineral colour across the overlap, including when two trails cross mid-link.
const soil = `
  vec2 p = vMapUv;
  vec2 drift = .047*sin(p.yx*1.13 + .45*p) + .038*sin(p*.63-p.yx*.45);
  float edge = -10., overlap = -10., wear = 0.;
  vec2 mineral = vec2(0.), profile = vec2(0.), nearestDir = vec2(0.);
  ivec3 tile = ivec3(vColor + .5);
  float wood = clamp(4. * (vColor.z - float(tile.z)), 0., 1.);
  int cols = textureSize(links, 0).x / 2;
  for (int i=0; i<tile.z; i++) {
    int col = tile.x + i;
    ivec2 loc = ivec2(2*(col % cols), tile.y + col/cols);
    vec4 link = texelFetch(links, loc, 0);
    vec4 size = texelFetch(links, loc + ivec2(1,0), 0);
    vec2 v = p + drift - link.xy;
    float d = length(v - link.zw * clamp(dot(v,link.zw) * size.x, 0., 1.));
    float rim = size.y - d;
    // A second sample on a straight path is not a fork. Widen only
    // where two different directions actually meet, most at right angles.
    vec2 dir = link.zw * size.w;
    float turn = abs(dir.x * nearestDir.y - dir.y * nearestDir.x);
    overlap = max(overlap, min(rim, edge) + .46 * smoothstep(.15, .85, turn));
    if (rim > edge) nearestDir = dir;
    edge = max(edge, rim);
    float amount = smoothstep(-.29, .42, rim);
    // Count each surface once. Two halves of the same gravel lane must
    // have the same colour at a crossing as one unbroken stretch.
    mineral = max(mineral, vec2(size.z, 1. - size.z) * amount);
    // Retain both widths where a shortcut meets a wider walk. Let the
    // wider surface take over gradually, even at a mid-link crossing.
    float broad = smoothstep(.46, .87, size.y);
    profile = max(profile, vec2(1. - broad, broad) * smoothstep(-.24, .12, rim));
    wear = max(wear, 1. - smoothstep(.035, size.y * .89, d));
  }
  // Ease the inside corner of a fork. Limit the fillet to two arms so
  // a finely sampled bend cannot inflate the verge.
  edge += .115 * smoothstep(0., .46, overlap - edge);
  if (edge < -.42) discard;
  float gravel = mineral.x / max(.001, mineral.x + mineral.y);
  float grit = texture2D(aggregate, p * 1.12, -.72).g - .266;
  float stones = texture2D(aggregate, p.yx * .54, -.46).g - .266;
  float silt = texture2D(map, p.yx * .231).g - .35;
  float fine = texture2D(map, p * 1.49, -.8).g - .35;
  // Sample coarse colour separately from the tiny fragments underfoot.
  float earth = texture2D(aggregate, p * .212, .31).g - .266;
  float dust = texture2D(map, p * .082, 1.65).g - .35;
  float scatter = clamp(.31*grit + .42*stones + .48*silt + .23*fine + .59*earth, -.205,.205);
  // A few centimetres of turf can obscure a single-file trail. Keep
  // its broken outline but leave a continuous tread between the tufts.
  float singleFile = profile.x * (1. - profile.y);
  float fray = scatter + .036*sin(2.9*p.x+1.4*p.y) + .051*sin(.81*p.x-2.16*p.y);
  float rim = edge + fray * (1. - .4 * singleFile);
  float cover = smoothstep(-.115, .249 - .065 * singleFile, rim);
  float pressed = singleFile * smoothstep(.21, .76, wear);
  cover = max(cover, pressed);
  if (cover < .002) discard;
  float centre = smoothstep(.04,.89,wear + .72*silt + .31*stones);
  float packed = centre * clamp(.74 + 1.26*dust + 1.1*earth,.32,1.);
  packed += .39 * pressed * (1. - packed);
  float speck = texture2D(aggregate, p.yx * 1.97, -.6).g - .266;
  // The stones and grains themselves come from grit.js.
  float grain = clamp(.98 + .2*grit + .3*fine + .5*stones + .6*silt, .6,1.45);
  float tint = smoothstep(-.16,.17,earth + .62*silt + .87*dust);
  vec3 dirt = mix(vec3(.14,.085,.051),vec3(.289,.196,.132), tint);
  vec3 soil = mix(dirt, vec3(.338,.292,.24), gravel*.65);
  soil = mix(soil,vec3(.45,.343,.245),packed*.78);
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
  // Shoes sweep fines into the hollow and push larger chips to the
  // margins. Preserve the coarser gravel where a service path comes in.
  float scoured = centre * (1. - .73 * gravel) * (1. - .64 * wood);
  sandy = mix(.12 + .21 * scoured, .5, fade) * (1.-.6*wood);
  // The same pairs of feet press a shallow groove. Broken bits of
  // granite collect in patches on its lips, leaving finer sand inside.
  float lip = singleFile * (1. - centre) * smoothstep(-.08, .15, silt + stones);
  stony += .19 * lip * (1. - wood) * cover;
  sandy += .21 * pressed * (1. - wood) * (1. - gravel);
  soil *= 1. - .14 * pressed * air.z;
  // Keep stone positions fixed in metres. Varying the scale with wear
  // stretches the whole gravel texture across the edge of a tread.
  stony *= 1. - .54 * scoured;
  soil *= 1. - .21 * scoured * smoothstep(.0, .17, -dust - .53*earth) * air.z;
  float traffic = smoothstep(.04, .89, .87*packed + .38*wear + .53*stones);
  vec3 snow = mix(vec3(.764,.807,.87),vec3(.425,.476,.544),traffic) * (.64+.36*grain);
  diffuseColor.rgb = mix(soil,snow,season.z * clamp(.935 + .78*scatter - .21*traffic,.54,1.));
  stony *= 1. - .85*season.z;
  sandy = mix(sandy, .55, season.z);
  diffuseColor.a *= cover;
`
