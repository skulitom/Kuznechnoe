import * as T from 'three'
import { classics, packs } from './classicRange.js'
import { outlines } from './classicShelves.js'
import { drinks } from './foodModel.js'
import { food, isRest } from './foodPlan.js'
import { glassKind, pieces } from './glassPlan.js'
import { solid } from './foodParts.js'
import { late } from './liquid.js'

// What is left of a bottle: splinters that fly and glint where they lie, the bottom and the neck,
// and a puddle of whatever was in it.
const most = 1600, each = { bottle: 30, jar: 24, tumbler: 20 }, gravity = 9.81
const { sin, cos, max, min, sqrt, abs, PI } = Math
const jar = [[0, 0], [0, .43], [.05, .496], [.85, .49], [.9, .41], [1, .4]], tumbler = [[0, 0], [0, .38], [.5, .43], [1, .48]]
const familyOf = id => Object.values(classics).find(items => Object.hasOwn(items, id))?.[id]
const packOf = id => packs[familyOf(id)?.[3]] ?? {}
const sizes = { jar: [.08, .11], tumbler: [.075, .11] }
const smooth = T.MathUtils.smoothstep

// Part of the outline from one height to another, broken unevenly at one end.
function cut(outline, [w, h], from, to, jagged) {
  const at = y => {
    const i = max(1, outline.findIndex(([q]) => q >= y)), [a, r] = outline[i - 1], [b, q] = outline[i]
    return [y, b === a ? q : r + (q - r) * (y - a) / (b - a)]
  }
  const rows = [at(from), ...outline.filter(([y]) => y > from && y < to), at(to)]
  if (!from) rows.unshift([0, 0])
  const sides = 14, g = new T.LatheGeometry(rows.map(([y, r]) => new T.Vector2(max(r * w, 1e-4), y * h)), sides), p = g.attributes.position, tall = (to - from) * h
  for (let i = 0; i <= sides; i++) {
    const row = i * rows.length + (jagged > 0 ? rows.length - 1 : 0)
    p.setY(row, p.getY(row) - jagged * tall * (.15 + .5 * (.5 + .5 * sin(2.4 * (i % sides) + sin(5.1 * (i % sides))))))
  }
  g.computeBoundingBox()
  const { min: low, max: high } = g.boundingBox
  g.translate(0, jagged > 0 ? -low.y : -(low.y + high.y) / 2, 0)
  g.computeVertexNormals()
  return g
}
const cuts = new Map()
function pair(kind, id) {
  const { shape = 'jar', size } = packOf(id), form = kind === 'bottle' ? outlines[shape] ?? outlines.glass : kind === 'jar' ? jar : tumbler
  const [w, h] = size ?? sizes[kind] ?? [.073, .297], key = kind + shape + w + h
  if (!cuts.has(key)) cuts.set(key, { base: cut(form, [w, h], 0, kind === 'bottle' ? .24 : .4, 1), neck: kind === 'tumbler' ? null : cut(form, [w, h], kind === 'bottle' ? .68 : .8, 1, -1), wide: w / 2 })
  return cuts.get(key)
}

// An empty bottle on its side among the litter.
export function lyingBottle(id) {
  const of = food(id).of, { shape, size: [w, h] } = packOf(of), [glass] = drinks[of], paper = familyOf(of)[5], low = shape === 'milk' ? .24 : .2
  return solid(outlines[shape].map(([y, r]) => [y * h, r * w]), (x, y) => y > low * h && y < .58 * h ? paper : glass, 12).rotateX(-PI / 2).translate(0, w / 2, h / 2)
}

const paint = more => new T.MeshPhongMaterial({ userData: late, transparent: true, opacity: .8, side: T.DoubleSide, forceSinglePass: true, flatShading: true, shininess: 95, specular: 0xe6f0ee, ...more })
const endPaint = color => paint({ color, opacity: .66, flatShading: false })
const spillPaint = color => new T.MeshPhongMaterial({ userData: late, vertexColors: true, color, transparent: true, opacity: 0, depthWrite: false, shininess: 60, specular: 0x54585a, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
function splinter() {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.36, .1, .09, -.05, .52, 0, -.22, .52, 0, -.22, .1, .09, -.05, -.08, 0, .56, -.08, 0, .56, .1, .09, -.05, -.5, 0, -.36], 3))
  g.computeVertexNormals()
  return g
}

// These three shader variants first appear together on impact. Tiny
// samples let the program queue compile them without staging a throw.
export function glassSamples() {
  const group = new T.Group(), chip = splinter(), drop = splinter()
  const shards = new T.InstancedMesh(chip, paint(), 1)
  shards.setColorAt(0, new T.Color())
  drop.setAttribute('color', new T.BufferAttribute(new Float32Array(drop.attributes.position.count * 4), 4))
  group.add(shards, new T.Mesh(chip, endPaint(0xffffff)), new T.Mesh(drop, spillPaint(0xffffff)))
  for (const mesh of group.children) mesh.receiveShadow = mesh !== shards
  group.visible = false
  return group
}

// A puddle with a soft edge, longer the way the bottle flew, and the drops around it.
function spill(item, size, way) {
  const spots = [], index = [], far = Math.hypot(...way) || 1, [c, d] = way.map(v => v / far), stretch = .35 * min(1, far)
  const blob = (x, z, r, n, wave) => {
    const first = spots.length
    spots.push([x, z])
    for (let i = 0; i < n; i++) for (const edge of [0, 1]) {
      const a = 2 * PI * i / n, q = r * (1 + wave * (.2 * sin(2 * a + item.s % 7) + .13 * sin(3 * a + item.s % 11) + .06 * sin(7 * a + item.s % 5))) * (edge ? 1.13 : .94), u = q * cos(a), w = q * sin(a), on = stretch * (u * c + w * d)
      spots.push([x + u + on * c, z + w + on * d, edge])
    }
    for (let i = 0; i < n; i++) {
      const p = first + 1 + 2 * i, q = first + 1 + 2 * ((i + 1) % n)
      index.push(first, q, p, p, q, p + 1, p + 1, q, q + 1)
    }
  }
  blob(.3 * size * way[0], .3 * size * way[1], size, 36, 1)
  for (const { vx, vz, lean } of pieces({ s: item.s + 5 }, 16, 1, way)) if (Math.hypot(vx - .3 * way[0], vz - .3 * way[1]) > 1.2) blob(size * 1.2 * vx, size * 1.2 * vz, size * (.05 + .12 * lean ** 2), 10, .5)
  return { spots, index }
}

// Get fresh ground for a break, and again when the final height becomes known.
export function glassView(scene, reduced, groundAt = () => undefined) {
  let shards
  const broken = new Map(), free = [], matrix = new T.Matrix4(), turn = new T.Quaternion(), euler = new T.Euler(), at = new T.Vector3(), scale = new T.Vector3(), tint = new T.Color()
  function begin() {
    shards = new T.InstancedMesh(splinter(), paint(), most)
    shards.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * most), 3)
    shards.count = 0
    shards.name = 'broken glass'
    shards.frustumCulled = false
    matrix.makeScale(0, 0, 0)
    for (let i = most - 1; i >= 0; i--) {
      shards.setMatrixAt(i, matrix)
      free.push(i)
    }
    scene.add(shards)
  }
  function levels({ x, z }, y) {
    const ground = groundAt(x, y + .12, z)
    return (u, v) => {
      const seen = ground?.(u, v)
      return Number.isFinite(seen) && abs(seen - y) < .4 ? seen : y
    }
  }
  // Roads and paving lie a little above the simplified ground. Until that is measured, a little higher
  // will do: glass under the road is not seen at all.
  const known = item => item.b !== undefined || item.seen !== undefined
  const bottom = item => item.y + (item.b !== undefined ? 0 : item.seen ?? .04)
  // Over the ground it lies on, and not across the edge of a step.
  function wetten({ geometry, position: { x, y, z }, userData }, level) {
    const p = geometry.attributes.position, shown = [], { index } = userData
    for (let i = 0; i < p.count; i++) p.setY(i, level(x + p.getX(i), z + p.getZ(i)) - y + .006)
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [p.getY(index[i]), p.getY(index[i + 1]), p.getY(index[i + 2])]
      if (max(a, b, c) - min(a, b, c) < .05) shown.push(index[i], index[i + 1], index[i + 2])
    }
    p.needsUpdate = true
    geometry.setIndex(shown)
  }
  function smash(item) {
    if (!shards) begin()
    const id = food(item.k).of ?? item.k, kind = glassKind(item.k), [glass = 0xd3dfcb, wet = familyOf(id)?.[4] ?? 0x9a5a2c] = drinks[id] ?? [], inBin = item.b !== undefined
    const { x, z, legs = [], g } = item, low = bottom(item), last = legs[min(g, legs.length) - 1], drop = legs[g]
    // Where it broke, seen from where the pieces end up, and where they are thrown.
    const from = drop ?? (last ? [0, .05, 0] : [0, 0, 0]), l = drop && sqrt(drop[3] ** 2 + drop[5] ** 2) || 1
    const way = inBin || !last ? [0, 0] : drop ? [1.1 * drop[3] / l, 1.1 * drop[5] / l] : last.length === 7 ? [.13 * last[3], .13 * last[5]] : [0, 0]
    const level = !inBin && levels(item, low)
    const parts = pieces(item, inBin ? 12 : each[kind], inBin ? .1 : 1, way).map((p, i) => {
      const index = free.pop()
      if (index === undefined) return
      shards.count = max(shards.count, index + 1)
      // Down to the ground, and a little way along it.
      const high = max(.02, from[1]), t = (p.vy + sqrt(p.vy ** 2 + 2 * gravity * high)) / gravity, slide = .09 * (1 + p.lean), X = x + from[0] + p.vx * (t + slide), Z = z + from[2] + p.vz * (t + slide)
      tint.setHex(glass).lerp(white, .25 + .45 * p.lean)
      shards.setColorAt(index, tint)
      return { ...p, index, t, X, Z, Y: (inBin ? low + .02 * p.lean : level(X, Z)) + .004, wide: .036 * p.size, spin: (i % 2 ? 1 : -1) * (9 + 14 * p.lean) }
    }).filter(Boolean)
    shards.instanceColor.needsUpdate = true
    const group = new T.Group(), { base, neck, wide } = pair(kind, id), material = endPaint(glass), ends = []
    for (const [i, form] of [base, neck].entries()) {
      if (!form || inBin && i) continue
      const { vx, vz, turn, lean } = pieces({ s: item.s + 77 * (i + 1) }, 1, .35, way)[0], mesh = new T.Mesh(form, material), X = x + .45 * vx, Z = z + .45 * vz
      ends.push({ mesh, X, Z, Y: inBin ? low : level(X, Z), yaw: turn, tip: i ? PI / 2 : .5 * lean ** 3, up: i ? .42 * wide : .002 + .5 * wide * lean ** 3 })
      group.add(mesh)
    }
    let puddle
    if (item.r && !isRest(item.k) && !inBin) {
      const thick = kind === 'jar' || ['steklo', 'kefirchik'].includes(id), { spots, index } = spill(item, kind === 'bottle' ? .27 : .12, way)
      const form = new T.BufferGeometry()
      form.setAttribute('position', new T.Float32BufferAttribute(spots.flatMap(([a, b]) => [a, 0, b]), 3))
      form.setAttribute('normal', new T.Float32BufferAttribute(spots.flatMap(() => [0, 1, 0]), 3))
      form.setAttribute('color', new T.Float32BufferAttribute(spots.flatMap(([, , edge]) => [1, 1, 1, edge ? 0 : 1]), 4))
      puddle = new T.Mesh(form, spillPaint(tint.setHex(wet).multiplyScalar(thick ? .9 : .32)))
      puddle.position.set(x, low, z)
      puddle.userData.index = index
      wetten(puddle, level)
      puddle.userData.full = thick ? .85 : .5
      group.add(puddle)
    }
    group.traverse(o => { if (o.isMesh) o.receiveShadow = true })
    scene.add(group)
    return { item, parts, ends, group, puddle, material, from: [x + from[0], low + from[1], z + from[2]], done: false, sure: known(item) }
  }
  // The ground has been measured since: everything goes down, or up, to where it lies.
  function settle(b) {
    const low = bottom(b.item), level = levels(b.item, low)
    for (const p of b.parts) p.Y = level(p.X, p.Z) + .004
    for (const e of b.ends) e.Y = level(e.X, e.Z)
    if (b.puddle) {
      b.puddle.position.y = low
      wetten(b.puddle, level)
    }
    b.sure = true
    b.done = false
  }
  function sweep(b) {
    matrix.makeScale(0, 0, 0)
    for (const { index } of b.parts) {
      shards.setMatrixAt(index, matrix)
      free.push(index)
    }
    shards.instanceMatrix.needsUpdate = true
    if (free.length === most) shards.count = 0
    scene.remove(b.group)
    b.material.dispose()
    b.puddle?.geometry.dispose()
    b.puddle?.material.dispose()
  }
  const white = new T.Color(0xf4faf8)
  function lay(b, age) {
    const [x, y, z] = b.from, still = age > 1.4 || reduced
    for (const p of b.parts) {
      const f = still ? 1 : min(1, age / p.t), past = still ? 1 : smooth(age, p.t, p.t + .22), share = (f * p.t + past * .09 * (1 + p.lean)) / (p.t + .09 * (1 + p.lean)), t = f * p.t, away = still ? 0 : max(0, p.t - age)
      at.set(x + (p.X - x) * share, f === 1 ? p.Y : max(p.Y, y + p.vy * t - gravity / 2 * t * t), z + (p.Z - z) * share)
      euler.set((p.lean - .5) * .5 + p.spin * away, p.turn + p.spin * .4 * away, (p.lean * 7 % 1 - .5) * .5)
      shards.setMatrixAt(p.index, matrix.compose(at, turn.setFromEuler(euler), scale.set(p.wide * p.long, p.wide, p.wide)))
    }
    for (const { mesh, X, Y, Z, yaw, tip, up } of b.ends) {
      const f = still ? 1 : min(1, age / .42), h = Y + up
      mesh.position.set(x + (X - x) * f, f === 1 ? h : h + max(0, (y - h) * (1 - f * f)) + .16 * sin(PI * f), z + (Z - z) * f)
      mesh.rotation.set(0, yaw + 3 * (1 - f), tip + 5 * (1 - f), 'YXZ')
    }
    shards.instanceMatrix.needsUpdate = true
    b.done = still
  }
  return (items, eye) => {
    for (const [item, b] of broken) if (!items?.has(b.id) || items.get(b.id) !== item) {
      sweep(b)
      broken.delete(item)
    }
    if (!items?.size) return
    for (const [id, item] of items) {
      const age = (item.age ?? 0) - item.crash
      if (!item.g || age < 0) continue
      const near = !eye || Math.hypot(item.x - eye.x, item.z - eye.z) < 70
      let b = broken.get(item)
      if (!b) {
        if (!near || broken.size > 60) continue
        broken.set(item, b = smash(item))
      }
      // A throw of your own gets its number from the host while it flies.
      b.id = id
      b.group.visible = near
      if (!b.sure && known(item)) settle(b)
      if (!b.done) lay(b, age)
      if (b.puddle) {
        const spread = reduced ? 1 : smooth(age, .02, .7), wet = b.puddle.userData.full * spread * (1 - smooth(age, 110, 200))
        b.puddle.material.opacity = wet
        b.puddle.visible = wet > .01
        b.puddle.scale.set(.35 + .65 * spread, 1, .35 + .65 * spread)
      }
    }
  }
}
