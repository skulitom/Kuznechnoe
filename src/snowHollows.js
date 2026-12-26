import * as T from 'three'
import { printLife } from './snowPlay.js'

// Replace only the metre squares touched by nearby boots. A square can
// contain several crossing tracks, but still has just one surface.
const cells = 56, steps = 32, width = steps + 1, points = width * width
const { floor, min, max, sqrt, sin, cos, hypot } = Math
const smooth = T.MathUtils.smoothstep
const key = (x, z) => x * 16384 + z

function patches(scene, material) {
  const geometry = new T.BufferGeometry(), indices = new Uint16Array(cells * steps * steps * 6)
  for (let m = 0, k = 0; m < cells; m++) for (let j = 0; j < steps; j++) for (let i = 0; i < steps; i++) {
    const p = m * points + j * width + i
    indices[k++] = p
    indices[k++] = p + width
    indices[k++] = p + 1
    indices[k++] = p + 1
    indices[k++] = p + width
    indices[k++] = p + width + 1
  }
  geometry.setIndex(new T.BufferAttribute(indices, 1))
  for (const [name, size] of [['position', 3], ['normal', 3], ['thickness', 1], ['compression', 1]]) {
    const attribute = new T.BufferAttribute(new Float32Array(points * cells * size), size)
    geometry.setAttribute(name, attribute.setUsage(T.DynamicDrawUsage))
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Pressed snow'
  mesh.visible = mesh.frustumCulled = false
  mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}

// A boot packs the bottom flat, then breaks off a sloping wall and
// pushes some loose snow up around the opening. Pile it unevenly at the
// toe and the outside edge. Deep steps also drag some snow behind them.
function press(heights, x, z, mark) {
  const { c, s, side, sink, wide, long, reach, drag } = mark
  const dx = mark.x - x, dz = mark.z - z
  const west = max(-1, floor((dx - reach) * steps)), east = min(width, Math.ceil((dx + reach) * steps))
  const north = max(-1, floor((dz - reach) * steps)), south = min(width, Math.ceil((dz + reach) * steps))
  for (let j = north; j <= south; j++) for (let i = west; i <= east; i++) {
    const a = i / steps - dx, b = j / steps - dz
    const u = (a * c - b * s) * side / wide, v = (a * s + b * c) / long
    // The ball of the foot is wider than the heel. Keep a little waist
    // under the arch, even when the surrounding powder falls back in.
    const square = u * u * (1 + .32 * v + .32 * max(0, 1 - 8 * (v - .19) ** 2)) + v * v
    if (square > 3.3 && (!drag || v < 0)) continue
    const k = (j + 1) * (width + 2) + i + 1
    const scuff = drag * max(0, 1 - .62 * u * u - .55 * (v - .64) ** 2)
    if (square > 3.3 && !scuff) continue
    const r = sqrt(square) + .068 * sin(6 * v + 4 * u) * sin(11 * u - v + mark.phase)
    const hollow = sink * (1 - smooth(r, .55, 1.23))
    const ridge = max(0, 1 - ((r - 1.3) / .39) ** 2)
    const rim = min(.052, .24 * sink) * ridge * ridge * (.85 + .19 * u - .2 * v + .28 * sin(15 * v + 8 * u + mark.phase))
    const change = max(hollow, scuff) - rim
    // No summing holes when somebody steps in an old print.
    if (change > 0) heights[k] = max(change, heights[k])
    else if (heights[k] <= 0) heights[k] = min(change, heights[k])
  }
}

export function snowHollows(scene, sheet, depth, span) {
  const { index, attributes } = sheet.geometry, stride = span + 1
  const original = index.array.slice(), removed = [], patchesByPlace = new Map()
  const heights = new Float32Array((width + 2) ** 2)
  let mesh, active = new Map()
  // Do not paint a flat tread across the mouth of a hollow.
  depth.hollow = print => active.get(print) || 0
  depth.revision = 0

  function restore() {
    for (const k of removed) index.array.set(original.subarray(k, k + 6), k)
    if (removed.length) index.needsUpdate = true
    removed.length = 0
  }

  // Reserve every square or none of them, so a footprint at the limit
  // of the budget can never leave an open seam in the snow.
  function stamp(x, z, yaw, side, sink, fresh, strength) {
    const wide = .092 + .053 * strength, long = .174 + .068 * strength
    const drag = sink * .34 * strength, reach = long * 2 + .04
    const west = floor(x - reach), east = floor(x + reach), north = floor(z - reach), south = floor(z + reach)
    let needed = 0
    for (let j = north; j <= south; j++) for (let i = west; i <= east; i++)
      if (!patchesByPlace.has(key(i, j))) needed++
    if (needed + patchesByPlace.size > cells) return false
    const mark = { x, z, c: cos(yaw), s: sin(yaw), side, sink: sink * fresh, wide, long, reach, drag: drag * fresh, phase: 3 * x + 4 * z }
    for (let j = north; j <= south; j++) for (let i = west; i <= east; i++) {
      const id = key(i, j)
      let cell = patchesByPlace.get(id)
      if (!cell) patchesByPlace.set(id, cell = { x: i, z: j, marks: [] })
      cell.marks.push(mark)
    }
    return true
  }

  function shape(cell, west, north, offset) {
    const { x, z } = cell, a = (z - north) * stride + x - west
    heights.fill(0)
    for (const mark of cell.marks) press(heights, x, z, mark)
    const { position, normal, thickness, compression } = mesh.geometry.attributes
    const base = attributes.position.array, n = attributes.normal.array, snow = attributes.thickness.array
    // Along a shared edge the interpolation and the displacement agree
    // exactly. Sample a spare row on every side for the normal.
    for (let j = 0, p = offset; j <= steps; j++) for (let i = 0; i <= steps; i++, p++) {
      const u = i / steps, v = j / steps, first = i + j <= steps
      const b = a + 1, c = a + stride, d = first ? a : c + 1
      const l = first ? u : 1 - v, m = first ? v : 1 - u, r = 1 - l - m
      const amount = snow[b] * l + snow[c] * m + snow[d] * r
      const level = base[3*b+1] * l + base[3*c+1] * m + base[3*d+1] * r
      const h = (j + 1) * (width + 2) + i + 1
      const loose = smooth(amount, .012, .045)
      const cut = min(max(0, amount - .012), heights[h]) * loose
      compression.setX(p, cut)
      position.setXYZ(p, x + u, level - cut, z + v)
      thickness.setX(p, amount)
      const sx = (heights[h + 1] - heights[h - 1]) * steps * .5 * loose
      const sz = (heights[h + width + 2] - heights[h - width - 2]) * steps * .5 * loose
      const nx = n[3*b] * l + n[3*c] * m + n[3*d] * r + sx
      const ny = n[3*b+1] * l + n[3*c+1] * m + n[3*d+1] * r
      const nz = n[3*b+2] * l + n[3*c+2] * m + n[3*d+2] * r + sz
      const scale = 1 / sqrt(nx * nx + ny * ny + nz * nz)
      normal.setXYZ(p, nx * scale, ny * scale, nz * scale)
    }
  }

  // A moving ankle should not rebuild every footprint behind it. Keep
  // unchanged squares in their old buffer slots and only upload edits.
  const slots = []
  function sameMark(a, b) {
    return a.x === b.x && a.z === b.z && a.side === b.side && a.c === b.c && a.s === b.s &&
      a.sink === b.sink && a.wide === b.wide && a.drag === b.drag
  }
  function update(west, north, moved) {
    const count = patchesByPlace.size
    if (!count) {
      restore()
      slots.length = 0
      if (mesh) mesh.visible = false
      return
    }
    mesh ??= patches(scene, sheet.material)
    mesh.renderOrder = sheet.renderOrder
    mesh.visible = true
    mesh.geometry.boundingSphere = sheet.geometry.boundingSphere
    const attrs = Object.values(mesh.geometry.attributes)
    for (const attr of attrs) attr.clearUpdateRanges()
    const free = []
    for (let i = 0; i < count; i++) {
      const old = slots[i]
      if (old && patchesByPlace.has(key(old.x, old.z))) {
        const cell = patchesByPlace.get(key(old.x, old.z))
        cell.slot = i
        cell.clean = !moved && old.marks.length === cell.marks.length && old.marks.every((m, j) => sameMark(m, cell.marks[j]))
      } else free.push(i)
    }
    if (free.length || moved || count !== slots.length) {
      restore()
      for (const { x, z } of patchesByPlace.values()) {
        const k = 6 * ((z - north) * span + x - west)
        removed.push(k)
        index.array.fill((z - north) * stride + x - west, k, k + 6)
      }
      index.needsUpdate = true
    }
    slots.length = count
    for (const cell of patchesByPlace.values()) {
      if (cell.clean) continue
      const i = cell.slot ?? free.pop()
      slots[i] = cell
      shape(cell, west, north, i * points)
      for (const attr of attrs) attr.addUpdateRange(i * points * attr.itemSize, points * attr.itemSize)
    }
    mesh.geometry.setDrawRange(0, count * steps * steps * 6)
    for (const attr of attrs) if (attr.updateRanges.length) attr.needsUpdate = true
  }

  let previous = [], standing
  function draw(state, eye, play, visitors, west, north, moved) {
    const marks = [], next = new Map()
    function boot(x, y, z, kx, ky, kz, yaw, side) {
      if (Math.abs(eye.x - x) > 10 || Math.abs(eye.z - z) > 10) return
      const top = depth.surface(x, z), under = min(depth(x, z), top - y + .109)
      if (under < .036) return
      const t = smooth(top - y, -.07, max(.08, ky - y))
      marks.push([x + (kx - x) * t, z + (kz - z) * t, yaw, side, min(.33, under * .91), 1, smooth(under, .035, .34)])
    }
    for (const visitor of visitors) if (visitor.visible) visitor.userData.snowBoots?.(boot)
    // In first person, a glance to the side should not turn the marks
    // underfoot. Hand off to alternating, fixed prints as we start moving.
    const planted = state.sink > .035 && state.snowDepth && !state.jump && !state.seat && !state.climb &&
      Math.abs(state.x - eye.x) < 10 && Math.abs(state.z - eye.z) < 10
    const weight = planted ? 1 - smooth(play?.speed ?? 0, .05, .6) : 0
    if (weight) {
      if (!standing || hypot(standing.x - state.x, standing.z - state.z) > .07) {
        standing = { x: state.x, z: state.z, yaw: state.yaw }
      }
      const { x, z, yaw } = standing, sink = state.sink
      for (const side of [-1, 1]) {
        marks.push([x + side * .12 * cos(yaw), z - side * .12 * sin(yaw), yaw, side, min(.32, sink), weight, smooth(sink, .035, .34)])
      }
    } else standing = null
    for (let i = (play?.prints.length ?? 0) - 1; i >= 0; i--) {
      const print = play.prints[i], { x, z, yaw, side, born } = print
      const distance = hypot(x - eye.x, z - eye.z)
      if (distance >= 10) continue
      const amount = depth(x, z)
      const fade = Math.round(48 * (1 - smooth(distance, 6, 10)) * smooth(amount, .025, .095) * smooth(printLife - play.time + born, 0, 7)) / 48
      if (fade > .01) marks.push([x, z, yaw, side, min(.245, amount * .55), fade, smooth(amount, .08, .47), print])
    }
    if (!moved && marks.length === previous?.length && marks.every((m, i) => m.every((v, j) => v === previous[i][j]))) return
    previous = marks
    patchesByPlace.clear()
    for (const [x, z, yaw, side, sink, fade, strength, print] of marks) {
      if (stamp(x, z, yaw, side, sink, fade, strength) && print) next.set(print, fade)
    }
    let changed = next.size !== active.size
    for (const [print, amount] of next) if (amount !== active.get(print)) changed = true
    if (changed) depth.revision++
    active = next
    update(west, north, moved)
  }
  return { restore, draw, hide() { if (mesh) mesh.visible = false; previous = null } }
}
