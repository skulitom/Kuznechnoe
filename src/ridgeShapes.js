import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { gridIndex } from './cellMeshes.js'
import { courses, excavation, pitEdge, ridge, ridgeCaps, ridgePoint, ruinsPoint, trackMargin, wallDistance, wallTop } from './forestPlan.js'
import { numbers } from './unshaped.js'

// The bare rock of the ridge in the forest, and the gravel and the walls of the ruins beside it.
export const wallDetail = 0.35
export const ridgeShapes = H => ({ rock: rock(H), gravel: gravel(H), walls: walls(wallBlocks(ridgeDice())) })

// Keep the forest clearing independent of the garden on the hill.
export function ridgeDice() {
  let seed = 2777965128
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

function cap(x, z, u, v, a, b, h) {
  const f = 1 - ((x - u) / a) ** 2 - ((z - v) / b) ** 2
  return f > 0 ? h * Math.sqrt(f) : f * 2
}
export function rise(u, v) {
  const noise =
    0.075 * Math.sin(0.77 * u + 0.91 * v) +
    0.05 * Math.sin(v * 2.8 - u * 0.62) +
    0.025 * Math.cos(3.2 * u + v * 2.4)
  let top = -Infinity
  for (const lobe of ridgeCaps) top = Math.max(top, cap(u, v, ...lobe))
  return top + noise - 0.21
}

function rock(H) {
  const width = ridge.rx * 2,
    depth = ridge.rz * 2
  const rate = 5
  const geo = new T.PlaneGeometry(width, depth, width * rate, depth * rate)
  geo.rotateX(-Math.PI / 2)
  const { position, uv } = geo.attributes
  const relief = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getZ(i),
      [x, z] = ridgePoint(u, v)
    const y = H(x, z)
    const top = y + rise(u, v)
    relief[i] = top - y
    position.setXYZ(i, x, Math.max(y - 0.45, top), z)
    uv.setXY(i, u / 5, v / 5)
  }
  geo.setAttribute('relief', new T.BufferAttribute(relief, 1))
  geo.computeVertexNormals()
  return { ...numbers(geo), sparse: gridIndex(geo, 2).array }
}

export function scatter(u, v, d) {
  // Preserve the relative positions of the moss patches across the expanded bays.
  u /= 1.3
  v /= 1.3
  const local = (x, z, w, r) => Math.exp(-(((u - x) / w) ** 2 + ((v - z) / r) ** 2))
  const g =
    0.076 +
    0.57 * Math.max(0, 1 - d / 1.39) +
    0.085 * Math.cos(u * 1.27 + v * 0.91) +
    0.092 * Math.sin(v * 2.13 - u * 0.65)
  return Math.min(
    1,
    g +
      0.81 * local(2.23, -6, 1.28, 4.2) +
      0.52 * local(-2.8, -6.16, 1.16, 0.9) +
      0.83 * local(1.55, 8.75, 4, 2.6) +
      0.66 * local(6.85, 4.21, 2.7, 1.9) +
      0.79 * local(-7, -1.26, 2.4, 2.98) +
      0.35 * (Math.abs(u) > 7.7 ? 1 : 0),
  )
}

export const gravelHeight = H => (u, v) => excavation(u, v, H(...ruinsPoint(u, v)))
function gravel(H) {
  const floor = gravelHeight(H)
  const ground = new T.PlaneGeometry(56, 44, 224, 176).rotateX(-Math.PI / 2)
  const { position, uv } = ground.attributes,
    channels = []
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getZ(i),
      [x, z] = ruinsPoint(u, v)
    position.setXYZ(i, x, floor(u, v), z)
    uv.setXY(i, u, v)
    const d = wallDistance(u, v)
    const bank = T.MathUtils.smoothstep(pitEdge(u, v), -0.66, 0.95)
    const wear = bank ? 1 - T.MathUtils.smoothstep(trackMargin(x, z), -0.28, 0.58) : 0
    const cover =
      scatter(u, v, d) * (1 - bank) +
      bank * (0.26 + 0.13 * Math.sin(u * 1.43 + v) + 0.47 * Number(Math.abs(u) > 13 || Math.abs(v) > 19))
    channels.push(Math.min(1, Math.max(0, d)), cover * (1 - wear), bank * (1 - 0.57 * wear))
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(channels, 3))
  ground.computeVertexNormals()
  return { ...numbers(ground), sparse: gridIndex(ground, 2).array }
}

// Where the blocks of the walls lie. The page throws these dice as well, because the grit and the
// plants of the ruins go on from there.
export function wallBlocks(rand) {
  const blocks = []
  for (const [i, [u, v, a, b, w]] of courses.entries()) {
    const length = a - u + b - v,
      sections = Math.max(1, Math.min(Math.floor(length / 1.5), Math.ceil(length / (2.54 + rand() * 0.62))))
    const angle = Math.atan2(b - v, a - u) - (61 * Math.PI) / 180
    const start = ruinsPoint(u, v)
    const at = (d) => [start[0] + Math.cos(angle) * d, start[1] + Math.sin(angle) * d]
    // Two courses with offset joints, buried below the lowest gravel.
    // Keep the cap and upper block together, including their chipped ends.
    let left = 0, lowerLeft = 0
    for (let j = 0; j < sections; j++) {
      const right = j + 1 === sections ? length : ((j + 1) * length) / sections + rand() * 0.18 - 0.09
      const lowerRight = j + 1 === sections ? length : right + Math.min(0.74, length / sections - 1.32)
      const y = wallTop - 0.014 * rand() - 0.004 * (i % 2)
      for (const [cap, offset, height, from, to] of [
        [true, 0, 0.15, left, right],
        [false, 0.13, 0.74, left, right],
        [false, 0.86, 1.08, lowerLeft, lowerRight],
      ]) {
        const [x, z] = at((from + to) / 2)
        blocks.push({
          cap, offset, height, angle, x, y, z,
          L: to - from - (cap ? 0.014 : 0.005),
          deep: cap ? w : w - 0.035,
          variant: 0.35 + 0.65 * rand(),
          phase: rand() * 7,
        })
      }
      left = right
      lowerLeft = lowerRight
    }
  }
  return blocks
}

function walls(blocks) {
  return numbers(mergeGeometries(blocks.map(({ cap, offset, height, angle, x, y, z, L, deep, variant, phase }) => {
    const chunk = new T.BoxGeometry(L, height, deep, Math.ceil(L * 5), cap ? 1 : 3, 4)
    const { position, uv, normal } = chunk.attributes,
      colours = []
    for (let k = 0; k < position.count; k++) {
      let p = position.getX(k),
        h = position.getY(k),
        r = position.getZ(k)
      const end = Math.abs(p) > L * 0.5 - 0.001
      const chip = Math.sin(271 * p + 316 * h + 193 * r) * 0.5 + 0.5
      if (end) p -= Math.sign(p) * chip ** 4 * (cap ? 0.041 : 0.018)
      if (cap) {
        r -= Math.sign(r) * 0.048 * chip ** 3
        h -= chip ** 3 * (end ? 0.058 : 0.026)
      } else if (h > 0) h += 0.014 * chip
      const top = normal.getY(k) > 0.5
      const depth = offset + height / 2 - h
      position.setXYZ(k, p, -depth, r)
      uv.setXY(k, phase + (Math.abs(normal.getX(k)) > 0.9 ? r : p), top ? r + phase : depth)
      colours.push(Number(top), depth, variant)
    }
    chunk.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    chunk.rotateY(-angle).translate(x, y, z)
    return chunk
  })), wallDetail)
}
