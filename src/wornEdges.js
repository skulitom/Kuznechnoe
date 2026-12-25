import * as T from 'three'
import { onShoulder } from './bendRoadPlan.js'
import { looseGround } from './grit.js'

const { abs, ceil, floor, hypot, max, min } = Math
const cell = 4, wide = 16
const key = (a, b) => a * 65536 + b

function inside(ring, x, z) {
  let within = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p = ring[i], q = ring[j], b = p[1], d = q[1]
    if (b > z !== d > z && x < p[0] + (q[0] - p[0]) * (z - b) / (d - b)) within = !within
  }
  return within
}

// Pads, forecourts and parking bays are laid as plain polygons, and a lane
// stops where its mapped line does. Collect both and work out which stretches
// of their outline are really exposed. Those get trodden soil and loose grit
// where they meet the grass, and a dusty joint where they meet other paving.
export function wornEdges(buildings = []) {
  const pads = [], outline = []
  const grid = new Map()
  function file(item, x0, z0, x1, z1) {
    // Most of what lies in a square of the grid is nowhere near a given point.
    Object.assign(item, { west: x0 - 1e-6, north: z0 - 1e-6, east: x1 + 1e-6, south: z1 + 1e-6 })
    for (let i = floor(x0 / wide); i <= floor(x1 / wide); i++)
      for (let j = floor(z0 / wide); j <= floor(z1 / wide); j++) {
        const k = key(i, j)
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(item)
      }
  }
  function box(ring) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    return [min(...xs), min(...zs), max(...xs), max(...zs)]
  }
  for (const [, ring] of buildings) file({ ring, wall: true }, ...box(ring))

  function collect(batch, ground, kind) {
    batch.outline = (ring, lift, colour, height) => {
      // Pale paving is concrete, whichever batch it was laid in.
      const type = kind === 'asphalt' && colour.g > .42 ? 'slab' : kind
      // Levelled forecourts have kerbs and walls of their own. They still
      // hide the edges of whatever they are laid against. Loose sand on a yard thins out by itself.
      if (height !== ground || kind === 'margin') return file({ ring, lift: 0, kind: type }, ...box(ring))
      let area = 0
      ring.forEach(([x, z], i) => {
        const [u, v] = ring[(i + 1) % ring.length]
        area += x * v - u * z
      })
      const pad = { ring, lift, kind: type, turn: area > 0 ? 1 : -1 }
      file(pad, ...box(ring))
      if (abs(area) >= 3) pads.push(pad)
    }
  }
  // The outer part of a strip is loose, up to `loose` metres from its edge.
  function strip(points, width, lift, kind, loose = 0) {
    for (let i = 1; i < points.length; i++) {
      const { x, z } = points[i - 1], dx = points[i].x - x, dz = points[i].z - z
      const d2 = dx * dx + dz * dz, r = width / 2
      if (d2 > 0) file({ x, z, dx, dz, inv: 1 / d2, r, lift, kind, loose, first: i === 1, last: i === points.length - 1 },
        min(x, x + dx) - r, min(z, z + dz) - r, max(x, x + dx) + r, max(z, z + dz) + r)
    }
  }

  // Rounded at the bends and square at both ends of the strip.
  function along({ x, z, dx, dz, inv, first, last }, a, b, r) {
    const u = a - x, v = b - z, s = (u * dx + v * dz) * inv
    if ((first && s < 0) || (last && s > 1)) return false
    const t = max(0, min(1, s))
    return (u - t * dx) ** 2 + (v - t * dz) ** 2 <= r * r
  }
  const near = (x, z) => grid.get(key(floor(x / wide), floor(z / wide))) ?? []
  const beyond = (item, x, z) => x < item.west || x > item.east || z < item.north || z > item.south
  // 0 hidden or the same material carrying on, 1 against other paving, 2 against open ground.
  function meets(pad, x, z) {
    let found = 2
    for (const item of near(x, z)) {
      if (item === pad || item.kind === 'margin' || beyond(item, x, z)) continue
      if (item.ring) {
        if (!inside(item.ring, x, z)) continue
        if (item.wall || item.lift > pad.lift + .0015) return 0
      } else {
        if (!along(item, x, z, item.r)) continue
        if (item.lift > pad.lift) return 0
      }
      if (item.kind === pad.kind) return 0
      found = 1
    }
    return found
  }

  const yard = (x, z) => (grid.get(key(floor(x / wide), floor(z / wide))) ?? []).some(item => item.ring && item.kind !== 'margin' && inside(item.ring, x, z))
  function paved(x, z) {
    return near(x, z).some(item => {
      if (item.wall || item.kind === 'gravel' || item.kind === 'margin' || beyond(item, x, z)) return false
      if (item.ring) return inside(item.ring, x, z)
      return item.kind === 'asphalt' && along(item, x, z, item.r)
    })
  }

  // How high the loose margin of a road lies on the soil, 0 beside it, and nothing where the ground is paved or driven on.
  function footing(x, z) {
    let top = 0
    for (const item of near(x, z)) {
      if (item.wall || beyond(item, x, z)) continue
      if (item.ring) {
        if (inside(item.ring, x, z)) return
      } else if (along(item, x, z, item.r)) {
        if (item.loose < item.r && along(item, x, z, item.r - item.loose)) return
        top = max(top, item.lift)
      }
    }
    return top
  }

  // Dead ends. A strip stops square at its last mapped point.
  function ends(nodes) {
    for (const { x, z, arms } of nodes) {
      if (arms.length !== 1 || arms[0].surface === 'foot') continue
      const [{ dx, dz, width, height }] = arms
      // Nothing where paving carries on, nor where the end only just looks out from under a road.
      if (meets({ lift: height }, x - dx * .5, z - dz * .5) !== 2 || !meets({ lift: height }, x + dx, z + dz)) continue
      const r = width / 2
      outline.push({ x: x - dz * r, z: z + dx * r, dx: 2 * dz * r, dz: -2 * dx * r, side: 1, lift: height, style: 3 })
    }
  }

  function trace() {
    for (const pad of pads) {
      pad.ring.forEach(([x, z], i) => {
        const [u, v] = pad.ring[(i + 1) % pad.ring.length]
        const dx = u - x, dz = v - z, length = hypot(dx, dz)
        if (length < .2) return
        const nx = pad.turn * dz / length, nz = -pad.turn * dx / length
        const n = ceil(length / .9)
        let from = 0, was = 0
        for (let k = 0; k <= n; k++) {
          const t = (k + .5) / n
          const now = k < n ? meets(pad, x + dx * t + nx * .24, z + dz * t + nz * .24) : -1
          if (now === was) continue
          if (was > 0) outline.push({
            x: x + dx * from / n, z: z + dz * from / n, dx: dx * (k - from) / n, dz: dz * (k - from) / n,
            side: pad.turn, lift: pad.lift, style: was === 1 ? 1 : pad.kind === 'slab' ? 0 : 2,
          })
          from = k
          was = now
        }
      })
    }
  }

  // Short tufts lean over the bare rim in clumps, as along the lanes.
  function tufts(grass, H) {
    let seed = 40127
    const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    for (const { x, z, dx, dz, side, style } of outline) {
      if (style < 2) continue
      const length = hypot(dx, dz)
      for (let s = rand() * .7; s < length; s += .42 + rand() * .7) {
        const out = .3 + rand() * .95
        const a = x + (dx * s + side * dz * out) / length, b = z + (dz * s - side * dx * out) / length
        if (Math.sin(a * .83 + b * .55) + Math.cos(b * 1.17 - a * .41) < -.35 || meets({ lift: -1 }, a, b) !== 2 || onShoulder(a, b, .2)) continue
        grass.push(a, H(a, b) - .04, b, .1 + rand() ** 2 * .3)
      }
    }
  }

  function draw({ scene, H, Batch, assets, season, plants }) {
    trace()
    if (!outline.length) return
    if (plants) tufts(plants.grass, H)
    const tiles = new Map()
    for (const part of outline) {
      const { x, z, dx, dz, style } = part
      // Along a raised terrace the soil lies at its foot.
      const lift = part.lift > .12 ? .03 : part.lift
      const reach = style === 3 ? 1.5 : 1.05
      const level = Math.round(lift * 1000)
      for (let i = floor((min(x, x + dx) - reach) / cell); i <= floor((max(x, x + dx) + reach) / cell); i++)
        for (let j = floor((min(z, z + dz) - reach) / cell); j <= floor((max(z, z + dz) + reach) / cell); j++) {
          // Long diagonals only touch the squares along the line.
          const u = (i + .5) * cell - x, v = (j + .5) * cell - z
          const t = max(0, min(1, (u * dx + v * dz) / (dx * dx + dz * dz)))
          if (hypot(u - t * dx, v - t * dz) > reach + 2.83) continue
          const id = level + ':' + i + ':' + j
          let tile = tiles.get(id)
          if (!tile) tiles.set(id, tile = { x: i * cell, z: j * cell, lift, parts: [] })
          tile.parts.push(part)
        }
    }
    const ground = new Batch()
    const columns = 512
    let total = 0, next = 0
    for (const tile of tiles.values()) total += tile.parts.length
    const rows = ceil(total / columns)
    const data = new Float32Array(columns * rows * 8)
    for (const { x, z, lift, parts } of tiles.values()) {
      const i = ground.vertices.length / 3
      for (const [a, b] of [[x, z], [x, z + cell], [x + cell, z], [x + cell, z + cell]]) {
        ground.vertices.push(a, H(a, b) + lift + .002, b)
        ground.uv.push(a, b)
        ground.colours.push(next % columns, floor(next / columns), parts.length)
      }
      ground.index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
      for (const part of parts)
        data.set([part.x, part.z, part.dx, part.dz, 1 / (part.dx ** 2 + part.dz ** 2), part.side, part.style, 0], next++ * 8)
    }
    const field = new T.DataTexture(data, columns * 2, rows, T.RGBAFormat, T.FloatType)
    field.needsUpdate = true
    ground.draped = [{ from: 0, to: ground.vertices.length / 3, height: H }]
    const mesh = ground.finish(scene, assets.gravel_road, { transparent: true, depthWrite: false, side: T.FrontSide })
    mesh.renderOrder = -2.75 // over the footpaths, under the junctions
    mesh.material.userData.pavement = true
    mesh.material.userData.unpaved = true
    mesh.material.onBeforeCompile = shader => {
      shader.uniforms.outline = { value: field }
      shader.uniforms.aggregate = { value: assets.rocky_gravel }
      shader.uniforms.season = season
      shader.fragmentShader = 'uniform sampler2D outline, aggregate; uniform vec3 season;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', rim)
      looseGround(shader, assets)
    }
  }
  return { collect, strip, ends, draw, trace, paved, yard, footing, outline }
}

// Signed distance to the nearest exposed edge, positive on the paving. Round
// the corners from both sides and let the grit in the texture break the line.
const rim = `
  vec2 p = vMapUv;
  ivec3 tile = ivec3(vColor + .5);
  int cols = textureSize(outline, 0).x / 2;
  float near = 100., side = -1., square = -1., second = 100., end = -10., back = 0.;
  vec4 style = vec4(0.);
  for (int i = 0; i < tile.z; i++) {
    int col = tile.x + i;
    ivec2 loc = ivec2(2 * (col % cols), tile.y + col / cols);
    vec4 line = texelFetch(outline, loc, 0);
    vec4 kind = texelFetch(outline, loc + ivec2(1,0), 0);
    vec2 v = p - line.xy;
    float across = (v.x * line.w - v.y * line.z) * sqrt(kind.x) * kind.y;
    if (kind.z > 2.5) {
      // A dead end wears round within the width of its lane.
      float wide = .5 / sqrt(kind.x), bow = min(wide, .95);
      vec2 q = vec2(abs(dot(v, line.zw) * kind.x * 2. - 1.) * wide - wide - .12, across - bow) + bow;
      float within = bow - length(max(q, 0.)) - min(max(q.x, q.y), 0.);
      // A short pad has another end close by.
      if (across > -1.7 && within > end) {
        end = within;
        back = -across;
      }
      continue;
    }
    float d = length(v - line.zw * clamp(dot(v, line.zw) * kind.x, 0., 1.));
    // At a shared corner the edge seen most squarely decides the side.
    if (d < near - .001 || (d < near + .001 && abs(across) > square)) {
      if (near < 99. && abs(d - near) > .02) second = near;
      near = d;
      square = abs(across);
      side = -sign(across);
    } else second = min(second, d);
    style[int(kind.z + .5)] += exp2(-5. * d);
  }
  if (near > 1.05 && end < -.3) discard;
  style /= max(.0001, dot(style, vec4(1.)));
  float edge = near * side;
  if (side > 0.) edge -= .16 * smoothstep(.7, .0, second - near) * smoothstep(1.1, .1, near);
  float fine = texture2D(aggregate, p * 1.31).g - .266;
  float grit = texture2D(aggregate, p.yx * .62).g - .266;
  float stones = texture2D(aggregate, p * .27).g - .266;
  float wash = texture2D(aggregate, p.yx * .101).g - .266;
  float silt = texture2D(map, p * .193).g - .35;
  float speck = texture2D(map, p.yx * 1.61).g - .35;
  float wander = clamp(.42 * grit + .62 * stones + 1.15 * wash + .7 * silt, -.3, .3);
  // slab, joint, pad against grass
  float inner = max(.1, dot(style.xyz, vec3(.13, .3, .56)));
  float outer = max(.1, dot(style.xyz, vec3(.24, .26, .62)));
  float e = edge + wander * dot(style.xyz, vec3(.45, .8, 1.)) + .1 * fine;
  float cover = smoothstep(-outer, -.34 * outer, e) * (1. - smoothstep(.12 * inner, inner, e));
  float joint = style.y;
  // Dust lies thinly over other paving and collects in the joint itself.
  float seam = (1. - smoothstep(.015, .085, abs(edge + .16 * wander) + .1 * grit));
  cover = mix(cover, max(cover * smoothstep(-.12, .2, wash + .8 * silt + .5 * grit) * .62, seam * .5), joint);
  float moist = smoothstep(-.6 * outer, .55 * inner, e);
  end += wander + .1 * fine;
  float tail = smoothstep(.0, .5, end) * (1. - smoothstep(.1, 1.15, back + 1.6 * wander));
  if (tail > cover) {
    cover = tail;
    moist = smoothstep(.1, .9, end);
  }
  if (cover < .004) discard;
  // The stones and grains themselves come from grit.js.
  float grain = clamp(.97 + .25 * fine + .5 * grit + .7 * stones + .25 * speck, .55, 1.5);
  float tint = smoothstep(-.17, .18, wash + .8 * silt + .4 * stones);
  vec3 earth = mix(vec3(.158,.118,.072), vec3(.335,.27,.2), tint);
  vec3 dust = mix(vec3(.3,.252,.195), vec3(.44,.375,.3), tint);
  // Dark damp soil under the grass roots, paler dust where wheels carry it.
  vec3 soil = mix(earth * .74, dust, moist);
  soil = mix(soil, vec3(.52,.475,.4), .15 * smoothstep(.13, .33, fine + .7 * grit));
  soil *= grain;
  soil = mix(soil, vec3(.085,.077,.066) * grain, joint * seam * .8);
  vec3 snow = vec3(.8,.84,.9) * (.72 + .3 * grain);
  diffuseColor.rgb = mix(soil, snow, season.z * clamp(.8 + .9 * wander, .45, .97));
  diffuseColor.a *= cover;
  stony = .48 * (1. - .85 * season.z);
`
