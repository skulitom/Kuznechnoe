import * as T from 'three'
import { merge, part, plain, solid, speckle } from './foodParts.js'
import { pits, plots, sandPoint, sandStyle } from './sandcastles.js'

const { sin, cos, PI, max, min, hypot } = Math
const riseTime = .42
const dirt = { top: 0xffdd95, mid: 0xdcb573, base: 0xb58b53, shade: 0x966c41, dark: 0x61402b }
const snow = { top: 0xfaffff, mid: 0xcfe6f2, base: 0x9ebbd2, shade: 0x86a7c5, dark: 0x4b667d }
const box = (w, h, d, col, x, y, z) => part(new T.BoxGeometry(w, h, d).translate(x, y, z), col)

function pennant(bits, y, color, k) {
  bits.push(solid([[y - .026, .007], [y + .227, .005], [y + .23, 0]], 0x785033, 5))
  const [u, v] = plots[k]
  const flag = new T.BufferGeometry()
  flag.setAttribute('position', new T.Float32BufferAttribute([
    .003, 0, 0, .08, -.006, .023, .003, -.097, 0,
    .003, -.097, 0, .08, -.006, .023, .08, -.079, .023,
    .08, -.006, .023, .176, -.054, -.013, .08, -.079, .023,
  ], 3))
  bits.push(part(flag.rotateY(.44 + .45 * u - .21 * v).translate(0, y + .215, 0), color))
}

function tower(code, k, tint) {
  const { color, kind } = sandStyle(code), keep = k === 4, bits = []
  const tipper = kind === 'truck', molded = kind === 'pail'
  const r = keep ? .192 : .155
  const h = keep ? .622 : molded ? .443 : tipper ? .385 : .302
  const grit = speckle(tint.mid, tint.top), damp = speckle(tint.base, tint.mid)
  // A skirt of crumbs left by the rim of the pail.
  bits.push(solid([[-.064, r + .04], [.009, r + .089], [.038, r + .047], [.113, r - .015], [.12, 0]], damp, 14))
  for (let j = 0; j < 14; j++) {
    const a = j * 2.4 + k, rad = r + .046 + .038 * sin(a * 3.5)
    bits.push(part(new T.IcosahedronGeometry(.019 + .008 * sin(5 * a))
      .translate(rad * cos(a), .024, rad * sin(a)), j % 2 ? tint.mid : tint.base))
  }
  if (keep || tipper) {
    // Square gatehouse, recessed openings with arched crowns.
    bits.push(box(2 * r, h - .035, 2 * r, grit, 0, h / 2, 0))
    for (const face of [-1, 1]) {
      const z = (r + .002) * face, w = r * .49
      bits.push(box(2 * w, .145, .009, tint.dark, 0, .108, z))
      bits.push(part(new T.CircleGeometry(w, 10, 0, PI).translate(0, .179, z + .005 * face), tint.dark))
      for (let i = 0; i < 7; i++) {
        const a = PI * (i + .5) / 7
        bits.push(box(.035, .044, .032, tint.top, 0, 0, 0).rotateZ(a)
          .translate((w + .018) * cos(a), .18 + (w + .018) * sin(a), z))
      }
      for (const side of [-1, 1]) {
        bits.push(box(.035, .16, .032, tint.mid, side * (w + .018), .099, z))
        bits.push(box(.015, .074, .032, tint.shade, side * r, h - .135, .055 * face))
      }
      if (keep) for (const side of [-1, 0, 1])
        bits.push(box(.034, .084, .013, tint.shade, side * .089, h - .159, z))
    }
    bits.push(box(2 * r + .035, .041, 2 * r + .035, tint.top, 0, h - .023, 0))
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j)
      bits.push(box(.079, .067, .079, grit, i * (r - .023), h + .028, j * (r - .023)))
  } else {
    // A loose mound made by hand, or a tapered, tightly packed mould.
    const cap = molded ? .135 : .082
    bits.push(solid([[.028, r + .018], [.15, r], [h - .062, cap], [h, cap * .86], [h + .012, 0]], grit, 16))
    if (molded) {
      bits.push(solid([[h - .07, .13], [h - .049, .154], [h - .016, .154], [h - .011, 0]], tint.top, 16))
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4
        bits.push(box(.063, .065, .055, grit, 0, h + .008, .117).rotateY(a))
      }
    }
    for (let j = 0; j < 4; j++) bits.push(box(.029, .066, .039, tint.shade, 0,
      h - .15, molded ? .14 : .131).rotateY(PI / 2 * j))
  }
  pennant(bits, h, color, k)
  return merge(bits)
}

function wall(from, to, slope, tint) {
  const dx = to[0] - from[0], dz = to[1] - from[1], d = hypot(dx, dz)
  const bits = [box(d, .21, .117, speckle(tint.mid, tint.top), 0, .07, 0),
    box(d, .064, .162, tint.base, 0, .023, 0)]
  const n = d > 1 ? 6 : 4
  for (let i = 1; i < n; i++)
    bits.push(box(.083, .055, .12, tint.top, (i / n - .5) * d, .197, 0))
  return merge(bits).rotateZ(Math.atan2(slope, d)).rotateY(-Math.atan2(dz, dx))
}

// One batch per occupied pit. Only a new contribution gets a little
// upward settling motion. Late arrivals see the whole existing castle.
export function castleModel(pit, cells, H, snowTop, previous) {
  const tint = snowTop ? snow : dirt, bits = [], fresh = []
  const height = plots.map((_, i) => {
    const { x, y, z } = sandPoint(pit, i, H)
    return snowTop ? max(y, snowTop(x, z)) : y
  })
  const floor = height[4]
  let offset = 0
  function add(piece, x, y, z, newPart) {
    const n = piece.attributes.position.count
    if (newPart) fresh.push({ offset, n, y: y - floor })
    offset += n
    bits.push(piece.translate(x, y - floor, z))
  }
  cells.forEach((code, i) => {
    if (!code) return
    const [u, v] = plots[i]
    const changed = previous && code !== previous[i]
    add(tower(code, i, tint), u, height[i], v, changed)
    const next = (i + 1) % 4
    if (i === 4 || !cells[next]) return
    add(wall(plots[i], plots[next], height[next] - height[i], tint), (u + plots[next][0]) / 2,
      (height[i] + height[next]) / 2, (v + plots[next][1]) / 2, previous && (!previous[i] || !previous[next]))
  })
  const geometry = merge(bits), points = geometry.attributes.position
  geometry.computeBoundingSphere()
  const rise = fresh.map(({ offset, n, y }) => ({ offset, y, heights: Float32Array.from({ length: n }, (_, j) => points.getY(offset + j) - y) }))
  return { geometry, floor, grow: !fresh.length ? null : t => {
    const f = min(1, t / riseTime), scale = .05 + .95 * f * f * (3 - 2 * f)
    for (const { offset, y, heights } of rise)
      for (let j = 0; j < heights.length; j++) points.setY(offset + j, y + heights[j] * scale)
    points.needsUpdate = true
    return f < 1
  } }
}

export function sandcastleView(scene, H, reduced) {
  const castles = pits.map(() => ({}))
  return (game, season, camera, snowTop, time) => {
    let growing = false
    const cold = season === 3
    for (const [id, pit] of pits.entries()) {
      const [x, z, a] = pit.at, view = castles[id]
      if (!game || cold && pit.summer || hypot(camera.x - x, camera.z - z) > 68) {
        if (view.mesh) view.mesh.visible = false
        view.away = true
        continue
      }
      // Keep the mesh across the draw distance. On returning, show
      // everything already built at full height, even after a short visit.
      const start = id * plots.length
      if (!view.cells || cold !== view.cold || view.cells.some((code, i) => game.cells[start + i] !== code)) {
        const cells = game.cells.slice(start, start + plots.length)
        if (cells.some(Boolean)) {
          const { geometry, floor, grow } = castleModel(pit, cells, H, cold ? snowTop : null, !reduced && !view.away && view.cells)
          if (!view.mesh) {
            view.mesh = new T.Mesh(geometry, plain())
            view.mesh.rotation.y = -a
            view.mesh.castShadow = view.mesh.receiveShadow = true
            scene.add(view.mesh)
          } else {
            view.mesh.geometry.dispose()
            view.mesh.geometry = geometry
          }
          view.mesh.position.set(x, floor, z)
          view.mesh.visible = true
          view.start = time
          view.grow = grow
        } else if (view.mesh) {
          view.mesh.visible = false
          view.grow = null
        }
        view.cells = cells
        view.cold = cold
      } else if (view.away && view.mesh) {
        view.mesh.visible = view.cells.some(Boolean)
      }
      if (view.grow) {
        if (view.grow(view.away ? riseTime : max(0, time - view.start))) growing = true
        else view.grow = null
      }
      view.away = false
    }
    return growing
  }
}
