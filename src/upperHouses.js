import { lakePlan, lanePlan, plotPlan, roadPlan } from './upperPlots.js'
import { mintId } from './zaozyornayaPlan.js'
import { doorParts } from './doorParts.js'

// The long roofs are grey, with small independent sheets on the returns.
// Hardware and glazing use the same batches as the neighbouring brick blocks.
function materials(surface, assets, rand) {
  const boards = surface(1024, 512, (g, w, h) => {
    for (let i = 0; i < 16; i++) {
      const y = i * 32
      const fade = g.createLinearGradient(0, y, 0, y + 32)
      const tone = 222 + rand() * 32
      for (const [f, k] of [
        [0, 0.61],
        [0.09, 0.88],
        [0.8, 1],
        [0.95, 1.05],
        [1, 0.57],
      ])
        fade.addColorStop(f, 'rgb(' + [tone * k, tone * k, tone * k * 0.98].join(',') + ')')
      g.fillStyle = fade
      g.fillRect(0, y, w, 32)
      const join = 90 + rand() * 841
      for (let j = 0; j < 85; j++) {
        g.fillStyle = j % 4 ? '#38211410' : '#fbf5da44'
        const x = rand() * w
        g.fillRect(x, y + rand() * 31, rand() * 308, rand() * 0.87 + 0.3)
      }
      g.fillStyle = '#49372b93'
      g.fillRect(join, y, 1.3, 32)
      for (const x of [join - 5, join + 6, 42, 265, 457, 644, 882]) {
        g.fillStyle = '#3d291b6b'
        g.fillRect(x, y + 12, 1.9, 1.86)
      }
    }
    g.globalAlpha = 0.17
    g.globalCompositeOperation = 'multiply'
    g.drawImage(assets.concrete_moss.image, 0, 0, w, h)
  })
  const sheet = surface(768, 768, (g, w, h) => {
    for (let i = 0; i < 36; i++) {
      const x = (i * w) / 36
      const fold = g.createLinearGradient(x, 0, x + w / 36, 0)
      for (const [f, c] of [
        [0, '#676560'],
        [0.08, '#999998'],
        [0.41, '#eeeeec'],
        [0.6, '#ffffff'],
        [1, '#737371'],
      ])
        fold.addColorStop(f, c)
      g.fillStyle = fold
      g.fillRect(x, 0, 22, h)
      for (let j = 0; j < 3; j++) {
        g.fillStyle = '#2d241811'
        g.fillRect(x, 256 * j, 22 * rand(), 256)
      }
    }
    for (let y = 0; y < h; y += 256) {
      g.fillStyle = '#322f2aaa'
      g.fillRect(0, y, w, 3)
      g.fillStyle = '#ffffff96'
      g.fillRect(0, y + 3, w, 2)
      for (let x = 10; x < w; x += 106.7) {
        g.fillStyle = '#493b36'
        g.fillRect(x, y + 18, 4, 4)
      }
    }
    g.globalCompositeOperation = 'multiply'
    g.globalAlpha = 0.32
    g.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
  })
  return { boards, sheet }
}

export function upperHouses({
  tops,
  scene,
  data,
  surface,
  Batch,
  assets,
  H,
  frame,
  parts,
  rod,
  glazing,
  atlas,
  contacts,
  steps,
  season,
}) {
  let seed = 848
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { boards, sheet } = materials(surface, assets, rand)
  const lining = new Batch(),
    cladding = new Batch(),
    base = new Batch()
  const iron = 0x555658
  for (const {
    ring,
    id,
    walls,
    entry,
    primary,
    u: door,
    l,
    r,
    depth,
    span,
    tint,
    paint,
    eave,
    rise,
    roof,
    chimneys,
    bays: across,
  } of [...plotPlan(data.buildings), ...lanePlan(data.buildings), ...roadPlan(data.buildings), ...lakePlan(data.buildings)]) {
    const y = ring.map((p) => H(...p)).sort((a, b) => a - b)
    // On the slopes of Zelyonaya the plinth rises until the uphill corner is clear.
    const sill = Math.max((y[1] + y[2]) * 0.5 + 0.565, roof ? y[3] + 0.16 : -Infinity)
    const top = sill + eave
    const mint = id === mintId
    const bottom = y[0] - 1.66
    const white = id % 3 === 1 ? 0xe2e4dc : 0xebe6d6
    const trim = [0x72827d, 0x706355, 0x9b8a6a, 0x526760][id % 4]
    const roofing = roof ?? [0xb9b9b2, 0xbab8ad, 0xaba59d, 0x9fa19e][id % 4]
    for (const [i, wall] of walls.entries()) {
      const { length: w, x, z, angle, point } = wall
      const { local } = frame(x, 0, z, angle)
      const box = parts.at(local, angle)
      const tube = (a, b, r, c = iron) => rod(local(...a), local(...b), r, c)
      const face = (a, b, lo, hi, d) => [local(a, lo, d), local(b, lo, d), local(b, hi, d), local(a, hi, d)]
      const wood = (a, b, lo, hi, d, c = tint) =>
        lining.face(face(a, b, lo, hi, d), c, [
          0,
          0,
          (b - a) / 5,
          0,
          (b - a) / 5,
          (hi - lo) / 2.21,
          0,
          (hi - lo) / 2.21,
        ])
      const stone = (a, b, lo, hi, d) =>
        base.face(face(a, b, lo, hi, d), 0xd0c3ad, [
          0,
          0,
          (b - a) / 2.18,
          0,
          (b - a) / 2.18,
          (hi - lo) / 1.82,
          0,
          (hi - lo) / 1.82,
        ])
      const tile = (index, at, v, w, h, d) =>
        glazing.face(face(at - w / 2, at + w / 2, v, v + h, d), 0xffffff, atlas.uv(index))
      const shade = (a, b, y, h, d) =>
        contacts.face(face(a, b, y - h, y, d), 0xffffff, [0, 0, 1, 0, 1, 1, 0, 1])
      function window(a, y, width, h, d = 0, style = null) {
        box(a, y + h / 2, d + 0.022, width + 0.153, h + 0.208, 0.065, 0x433831)
        tile(style ?? Math.floor(rand() * 8), a, y, width, h, d + 0.068)
        for (const sign of [-1, 1]) {
          const p = a + sign * (width * 0.5 + 0.036)
          box(p, y + h * 0.5, d + 0.077, 0.089, h + 0.173, 0.086, white)
          box(p + sign * 0.057, y + h * 0.5, d + 0.049, 0.026, h + 0.128, 0.078, trim)
        }
        box(a, y + h + 0.058, d + 0.084, width + 0.225, 0.115, 0.112, white)
        box(a, y + h + 0.145, d + 0.11, width + 0.264, 0.051, 0.141, trim)
        box(a, y - 0.06, d + 0.1, width + 0.24, 0.081, 0.175, white)
        box(a, y - 0.102, d + 0.182, width + 0.249, 0.028, 0.057, 0x868582)
        shade(a - width * 0.695, a + width * 0.695, y - 0.084, 0.35, d + 0.014)
      }
      const gable = i % 2 !== primary
      stone(0, w, bottom, sill, 0)
      wood(0, w, sill, top, 0)
      shade(0, w, top, 1.018, 0.013)
      box(w / 2, sill + 0.026, 0.041, w, 0.107, 0.132, trim)
      box(w / 2, sill + 0.09, 0.061, w, 0.047, 0.153, 0xb6b3a8)
      box(w / 2, top - 0.142, 0.041, w, 0.101, 0.112, white)
      for (const q of [0.068, w - 0.068]) box(q, (sill + top) / 2, 0.036, 0.172, eave, 0.097, white)
      const bays = gable ? across ?? 3 : Math.round(w / 3.51)
      for (let j = 0; j < bays; j++) {
        const a = (w * (j + 0.5)) / bays
        if (i === entry && a > l - 0.967 && a < r + 0.967) continue
        window(a, sill + 0.796, j % 3 === 2 ? 1.54 : 1.21, 1.481, 0, j % 3 === 2 ? 8 + (id % 8) : null)
        box(a, sill - 0.27, 0.04, 0.349, 0.123, 0.085, 0x423b30)
        for (let k = -2; k <= 2; k++) box(a + 0.058 * k, sill - 0.27, 0.088, 0.017, 0.122, 0.016, iron)
      }

      if (gable) {
        lining.face(
          [local(0, top, 0), local(w, top, 0), local(w / 2, top + rise, 0)],
          tint,
          [0, 0, w / 5, 0, w / 10, rise / 2.21],
          [0, 1, 2],
        )
        box(w / 2, top + 0.064, 0.038, w, 0.111, 0.088, trim)
        if (rise > 2.1) window(w / 2, top + 0.32, 0.743, 0.908, 0, 2 + (id % 5))
        for (const end of [0, w]) {
          const a = end === 0 ? -0.417 : w + 0.417
          const b = top - (0.417 * rise * 2) / w
          if (mint) {
            // The two white verges seen across the meadow. Mitre them at
            // the ridge and turn the boards back to the mint gable.
            const verge = (offset, d) => [local(a, b + offset, d), local(w / 2, top + rise + offset, d)]
            const strip = (bottom, upper, tint, height) => {
              const length = bottom[0].distanceTo(bottom[1]) / 5
              lining.face([...bottom, upper[1], upper[0]], tint, [0, 0, length, 0, length, height, 0, height])
            }
            strip(verge(-0.18, 0.46), verge(0.018, 0.46), white, 0.065)
            strip(verge(-0.18, 0), verge(-0.18, 0.46), 0xb5b19b, 0.207)
            strip(verge(0.018, 0.46), verge(0.018, 0.4), roofing, 0.027)
            box(a, b - 0.097, 0.224, 0.126, 0.165, 0.45, white)
          } else {
            tube([a, b, 0.43], [w / 2, top + rise, 0.43], 0.093, white)
            tube([a, b + 0.057, 0.448], [w / 2, top + rise + 0.065, 0.448], 0.043, iron)
          }
        }
      } else {
        // A separate face for each roof slope. Cross the ridge just enough
        // to cover the small skew between the two ends of the footprint.
        const half = (walls[(i + 1) % 4].length + walls[(i + 3) % 4].length) / 4
        const lo = top - (0.417 * rise) / half
        const rim = 0.437
        const a = local(-rim, lo, 0.417),
          b = local(w + rim, lo, 0.417)
        const m = local(-rim, top + rise, -half),
          n = local(w + rim, top + rise, -half)
        const du = (w + 0.874) / 3.41,
          dv = Math.hypot(half + 0.417, rise) / 4.27
        cladding.face([a, b, n, m], roofing, [0, 0, du, 0, du, dv, 0, dv])
        tops.roof?.face([a, b, n, m])
        // The mint porch rises through this eave. Keep the gutter and
        // fascia outside its cheeks, with a stop at each cut end.
        const runs = mint && i === entry ? [[-0.433, l], [r, w + 0.433]] : [[-0.433, w + 0.433]]
        for (const [a, b] of runs) {
          box((a + b) / 2, lo - 0.048, 0.397, b - a, 0.144, 0.078, trim)
          tube([a + 0.014, lo - 0.022, 0.485], [b - 0.013, lo - 0.022, 0.485], 0.074, 0x878880)
        }
        if (runs.length > 1) for (const u of [l, r]) box(u, lo - 0.022, 0.485, 0.044, 0.168, 0.173, iron)
        if (i === primary) {
          tube([-0.47, top + rise + 0.022, -half], [w + 0.47, top + rise + 0.022, -half], 0.129, 0xb2afa6)
          for (const at of [w * 0.236, w * 0.728].slice(0, chimneys)) {
            const high = top + rise + 0.478
            box(at, high - 1.06, -half + 0.744, 0.537, 2.12, 0.688, 0x8c6852)
            box(at, high - 0.136, -half + 0.744, 0.577, 0.092, 0.748, 0x765943)
            box(at, high, -half + 0.744, 0.621, 0.051, 0.756, iron)
            box(at, high + 0.093, -half + 0.744, 0.39, 0.214, 0.429, 0x3b3935)
            box(at, high + 0.205, -half + 0.744, 0.532, 0.046, 0.532, iron)
            tops.flues?.push(local(at, high + .228, -half + .744))
          }
        }
        const out = H(...point(0.35, 0.367)) + 0.29
        tube([0.343, lo, 0.47], [0.343, lo - 0.415, 0.132], 0.065, 0x797976)
        tube([0.343, lo - 0.415, 0.132], [0.343, out, 0.132], 0.065, 0x91918b)
        tube([0.343, out, 0.132], [0.343, out - 0.16, 0.393], 0.071, 0x7c7f7c)
        for (let h = out + 0.19; h < lo - 0.32; h += 1.04) box(0.343, h, 0.119, 0.143, 0.044, 0.172, iron)
      }
      if (i !== entry) continue
      const low = H(...point(door, depth + 1.43))
      const floor = Math.max(low + 0.19, Math.min(sill, low + 0.738))
      const roof = floor + 2.563
      stone(l, r, bottom, floor, depth)
      wood(l, r, floor, roof, depth)
      for (const end of [l, r]) {
        const side = [
          local(end, bottom, 0),
          local(end, bottom, depth),
          local(end, floor, depth),
          local(end, floor, 0),
        ]
        base.face(side, 0xb8a78f, [0, 0, 1, 0, 1, 1, 0, 1])
        lining.face([side[3], side[2], local(end, roof, depth), local(end, roof + 0.51, 0)], tint, [
          0,
          0,
          depth / 5,
          0,
          depth / 5,
          1.16,
          0,
          1.39,
        ])
        box(end, floor + 1.271, depth, 0.146, 2.553, 0.142, white)
        tube([end, roof, depth + 0.26], [end, roof + 0.51, 0.015], 0.043, iron)
        if (span > 3.8) {
          const n = span > 8 ? 3 : span > 6 ? 2 : 1
          const room = span / 2 - 0.82
          for (let j = 0; j < n; j++)
            window(
              door + Math.sign(end - door) * (0.82 + (room * (j + 0.5)) / n),
              floor + 0.908,
              Math.min(1.19, room / n - 0.29),
              1.217,
              depth,
            )
        }
      }
      const porch = [
        local(l - 0.182, roof, depth + 0.276),
        local(r + 0.182, roof, depth + 0.276),
        local(r + 0.182, roof + 0.533, -0.056),
        local(l - 0.182, roof + 0.533, -0.056),
      ]
      tops.roof?.face(porch, undefined, false)
      cladding.face(
        porch,
        paint,
        [0, 0, span / 3.16, 0, span / 3.16, depth / 4, 0, depth / 4],
      )
      if (mint) {
        // Carry the high end back to the steeper burgundy pitch. The short
        // return and triangular cheeks close the gap above the side walls.
        const pitch = rise * 2 / walls[(i + 1) % 4].length
        const back = -0.056, head = roof + 0.533, joint = (top - head) / pitch
        const lap = (u) => local(u, head, joint)
        cladding.face([porch[3], porch[2], lap(r + 0.182), lap(l - 0.182)], paint,
          [0, 0, span / 3.16, 0, span / 3.16, (back - joint) / 4, 0, (back - joint) / 4])
        for (const u of [l, r]) {
          lining.face([local(u, top, 0), local(u, head, 0), lap(u)], tint,
            [0, 0, 0, (head - top) / 2.21, -joint / 5, (head - top) / 2.21], [0, 1, 2])
          tube([u, head, joint], [u, head, 0.024], 0.046, iron)
        }
        box(door, head + 0.015, joint, span + 0.39, 0.056, 0.134, 0x633235)
      }
      box(door, roof - 0.035, depth + 0.237, span + 0.382, 0.126, 0.086, trim)
      shade(l, r, roof, 0.676, depth + 0.025)
      box(door, floor + 1.082, depth + 0.062, 1.199, 2.235, 0.118, trim)
      tile(20 + (id % 4), door, floor, 1.07, 2.113, depth + 0.135)
      doorParts(box, door, floor, depth + 0.135, 1.07, 2.113, 20 + (id % 4))
      if (atlas.ids.has(id)) tile(atlas.ids.get(id), door + 0.808, floor + 2.29, 0.374, 0.218, depth + 0.163)
      box(door, floor + 2.308, depth + 0.091, 0.27, 0.095, 0.247, 0xe5ddc3)
      const count = Math.ceil((floor - low) / 0.16)
      for (let j = 0; j < count; j++) {
        const d = depth + 0.864 + j * 0.284
        const y = floor - (j * (floor - low)) / count
        const span = j ? 0.286 : 0.867
        const b = Math.min(low, H(...point(door, d))) - 0.186
        box(door, (b + y) * 0.5, d - span / 2, 1.555, y - b, span, 0x817765)
        box(door, y - 0.037, d - 0.114, 1.63, 0.084, 0.261, 0xa8a092)
        steps.add(local(door, 0, d - span / 2), angle, 1.59, span, y)
        if (count >= 4) {
          const side = door + 0.742
          const p = d - 0.139
          const h = y + 0.845
          box(side, y + 0.412, p, 0.049, 0.878, 0.047, trim)
          box(side, y + 0.04, p, 0.086, 0.064, 0.086, iron)
          if (j === 0) {
            tube([side, h, depth], [side, h, p], 0.041, iron)
            tube([side, h - 0.426, depth], [side, h - 0.426, p], 0.022, trim)
          } else {
            for (const offset of [0, -0.426])
              tube(
                [side, h + offset + (floor - low) / count, p - 0.284],
                [side, h + offset, p],
                offset ? 0.022 : 0.041,
                offset ? trim : iron,
              )
          }
        }
      }
    }
  }
  const surfaceMesh = lining.finish(scene, boards, {}, true)
  surfaceMesh.material.bumpMap = boards
  surfaceMesh.material.bumpScale = 0.029
  // Stains are strongest on the lower courses and around the foundation.
  surfaceMesh.material.onBeforeCompile = (s) => {
    s.uniforms.stains = { value: assets.concrete_moss }
    s.fragmentShader =
      'uniform sampler2D stains;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 moss=texture2D(stains,vMapUv*vec2(.503,.611)).rgb;
      float faded=smoothstep(.0,.51,vMapUv.y+.39*(moss.g-.21));
      diffuseColor.rgb*=mix(vec3(.46,.37,.26),vec3(1.),.13+faded*.87);
      diffuseColor.rgb*=.878+.48*moss.g;
    `,
      )
  }
  const stone = base.finish(scene, assets.concrete_wall_004, {}, true)
  stone.material.bumpMap = assets.concrete_wall_004
  stone.material.bumpScale = 0.064
  stone.material.color.setScalar(1.4)
  const metal = cladding.finish(scene, sheet, {}, true)
  metal.material.bumpMap = sheet
  metal.material.bumpScale = 0.027
  metal.material.onBeforeCompile = (s) => {
    s.uniforms.upperWeather = season
    s.fragmentShader =
      'uniform vec3 upperWeather;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.789,.84)*(.86+.132*texture2D(map,vMapUv).g),upperWeather.z*.938);`,
      )
  }
}
