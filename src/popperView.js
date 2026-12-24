import * as T from 'three'
import { discs } from './crackerView.js'
import { flakeShape, paperPaint } from './popperModel.js'
import { flakeAt, links, smokeLasts } from './popperPlan.js'

// Confetti, paper streamers and a puff of smoke. What has landed stays where it
// is until there is a lot of it, and then the oldest goes first.
const maxFlakes = 3000, maxStreamers = 60, steps = 96
const { sin, cos, min, max, exp, PI } = Math

export function popperView(scene, reduced) {
  const group = new T.Group()
  group.name = 'confetti'
  scene.add(group)
  const paper = new T.InstancedMesh(flakeShape(), paperPaint(), maxFlakes)
  paper.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * maxFlakes), 3)
  paper.count = 0
  paper.frustumCulled = paper.visible = false
  // Every streamer is a ribbon of so many steps, two corners to each.
  const corners = 2 * steps, geometry = new T.BufferGeometry(), index = []
  for (let n = 0; n < maxStreamers; n++) for (let i = 0; i < steps - 1; i++) {
    const a = n * corners + 2 * i
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  for (const name of ['position', 'normal', 'color']) geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(3 * corners * maxStreamers), 3).setUsage(T.DynamicDrawUsage))
  geometry.setIndex(index)
  const ribbons = new T.Mesh(geometry, paperPaint({ vertexColors: true }))
  ribbons.frustumCulled = ribbons.visible = false
  const smoke = discs(group, 96, false)
  group.add(paper, ribbons)

  const falling = [], uncurling = [], waiting = []
  let laid = 0, hung = 0, smoking = false
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), euler = new T.Euler(), at = {}, spot = new T.Vector3(), scale = new T.Vector3(), tint = new T.Color()
  const place = new T.Vector3(), before = new T.Vector3(), along = new T.Vector3(), across = new T.Vector3(), face = new T.Vector3()

  function flutter(p, t) {
    const down = t >= p.lands
    flakeAt(p, t, at)
    // Turns over and over on the way, and wavers once it has slowed down.
    const loose = down ? 0 : min(1, 1.5 * t) * min(1, 4 * (p.lands - t)), flat = down ? 1 : T.MathUtils.smoothstep(t, p.lands - .12, p.lands)
    spot.set(at.x + .045 * loose * sin(p.spin * 3 + 5.2 * t), at.y, at.z + .045 * loose * cos(p.spin * 5 + 4.6 * t))
    euler.set(-PI / 2 + (1 - flat) * (p.spin + p.rate * t) + flat * .13 * sin(p.spin * 9), (1 - flat) * .7 * p.rate * t + flat * .13 * cos(p.spin * 7), p.spin * 5)
    matrix.compose(spot, turn.setFromEuler(euler), scale.setScalar(p.size))
    paper.setMatrixAt(p.index, matrix)
    return down
  }
  const { position, normal, color } = geometry.attributes
  const ways = Array.from({ length: links }, () => ({ x: 0, y: 0, z: 0, down: 0, land: 0 }))
  const smooth = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  function uncurl(r, t) {
    const { side, over } = r, loose = min(1, 3 * t)
    let done = true, turned = 0
    r.links.forEach((p, i) => {
      const way = flakeAt(p, t, ways[i])
      way.down = T.MathUtils.smoothstep(t, p.lands - .25, p.lands)
      way.land = p.land
      turned = max(turned, min(t, p.lands))
      done &&= t >= p.lands
    })
    for (let i = 0; i < steps; i++) {
      const f = i / (steps - 1), u = f * (links - 1), j = min(links - 2, u | 0), v = u - j
      const a = ways[max(0, j - 1)], b = ways[j], c = ways[j + 1], d = ways[min(links - 1, j + 2)], down = b.down + (c.down - b.down) * v, ground = max(b.land, c.land)
      // Curls hang round the path in the air and lie down flat on the ground.
      const wide = r.curl * loose * (.55 + .45 * sin(PI * f)), angle = r.spin + 2 * PI * r.turns * f + (1 - down) * 2.2 * turned, p = wide * cos(angle), q = wide * sin(angle), up = q * (1 - down), flat = q * down
      place.set(smooth(a.x, b.x, c.x, d.x, v) + p * side[0] + up * over[0] + flat * side[2], smooth(a.y, b.y, c.y, d.y, v) + (p * side[1] + up * over[1]) * (1 - down), smooth(a.z, b.z, c.z, d.z, v) + p * side[2] + up * over[2] - flat * side[0])
      place.y = max(ground * down + (1 - down) * min(b.land, c.land), place.y) + .002
      if (i) along.subVectors(place, before)
      else along.set(-side[2], 0, side[0])
      before.copy(place)
      if (along.lengthSq() < 1e-10) along.set(1, 0, 0)
      along.normalize()
      // Upright in the air, half on its edge where it lies.
      across.set(.35 * sin(angle), 1 - .55 * down, .35 * cos(angle))
      across.addScaledVector(along, -across.dot(along)).normalize()
      face.crossVectors(across, along)
      const n = 2 * (r.index * steps + i)
      for (const [k, sign] of [[0, -1], [1, 1]]) {
        position.setXYZ(n + k, place.x + sign * r.wide * across.x, max(ground * down - 9 * (1 - down), place.y + sign * r.wide * across.y), place.z + sign * r.wide * across.z)
        normal.setXYZ(n + k, face.x, face.y, face.z)
      }
    }
    for (const attribute of [position, normal]) attribute.addUpdateRange(3 * corners * r.index, 3 * corners)
    return done
  }
  function begin(pop) {
    for (const p of pop.flakes) {
      p.index = laid++ % maxFlakes
      p.born = pop.born
      paper.setColorAt(p.index, tint.setHex(p.color))
      falling.push(p)
    }
    for (const r of pop.streamers) {
      r.index = hung++ % maxStreamers
      r.born = pop.born
      tint.setHex(r.color)
      for (let i = 0; i < corners; i++) color.setXYZ(r.index * corners + i, tint.r, tint.g, tint.b)
      uncurling.push(r)
    }
    paper.count = min(laid, maxFlakes)
    geometry.setDrawRange(0, 6 * (steps - 1) * min(hung, maxStreamers))
    paper.instanceColor.needsUpdate = color.needsUpdate = paper.visible = ribbons.visible = true
  }
  // Whoever asked for less motion sees it lying there, once every piece has its place.
  const age = (one, now) => reduced ? Infinity : now - one.born
  const placed = p => p.lands < Infinity, ready = pop => !reduced || pop.flakes.every(placed) && pop.streamers.every(r => r.links.every(placed))
  function draw(play) {
    if (!play) return
    const { fresh, puffs, now } = play
    waiting.push(...fresh.splice(0))
    while (waiting.length && ready(waiting[0])) begin(waiting.shift())
    if (falling.length) {
      for (let i = falling.length - 1; i >= 0; i--) if (flutter(falling[i], age(falling[i], now))) falling.splice(i, 1)
      paper.instanceMatrix.needsUpdate = true
    }
    if (uncurling.length) {
      for (let i = uncurling.length - 1; i >= 0; i--) if (uncurl(uncurling[i], age(uncurling[i], now))) uncurling.splice(i, 1)
      position.needsUpdate = normal.needsUpdate = true
    }
    if (!puffs.length && !smoking) return
    smoking = puffs.length > 0
    for (const { x, y, z, aim, born } of puffs) {
      const t = now - born
      for (let i = 0; i < 7; i++) {
        const f = (i + 1) / 7, last = smokeLasts * (.6 + .4 * f), out = .1 + .34 * f * (1 - exp(-6 * t)), a = i * 2.4, off = .05 * (1 - exp(-3 * t))
        if (t < last) smoke.disc(x + aim.x * out + off * cos(a), y + aim.y * out + .12 * t + off * sin(a), z + aim.z * out + off * sin(a * 1.7), .035 + .13 * f * (1 - exp(-3.2 * t)), [.66, .66, .69], .3 * (1 - t / last) ** 1.3 * min(1, 30 * t), f)
      }
    }
    smoke.finish()
  }
  return Object.assign(draw, { group })
}
