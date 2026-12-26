import * as T from 'three'
import { courtyardChild } from './courtyardChild.js'
import { courtyard, courtyardPass, playtime } from './courtyardPass.js'
import { toyModels } from './toyModel.js'

// Contact shadows hug the asphalt, including the downhill half of the court.
function shade(group, ground) {
  const material = new T.MeshBasicMaterial({ color: 0x211b23, transparent: true, depthWrite: false })
  const disc = new T.Mesh(new T.CircleGeometry(1, 16), material)
  const up = new T.Vector3(0, 0, 1), normal = new T.Vector3()
  group.add(disc)
  return ({ x, y, z }, size, amount = 1) => {
    disc.visible = amount > 0
    if (!disc.visible) return
    const h = ground(x, z), lift = Math.max(0, y - h)
    disc.position.set(x, h + .012, z)
    normal.set(ground(x - size, z) - ground(x + size, z), 2 * size, ground(x, z - size) - ground(x, z + size))
    disc.quaternion.setFromUnitVectors(up, normal.normalize())
    disc.scale.set(size, size * .78, 1)
    material.opacity = amount * .24 / (1 + lift * .85)
  }
}

// Fade over the final half step in the shelter of the doorway. The rubber
// ball's paint is shared with the toy shop, so give this copy its own.
function fading(object, copy = false) {
  const surfaces = []
  object.traverse(o => {
    if (!o.isMesh) return
    if (copy) o.material = o.material.clone()
    o.material.transparent = true
    surfaces.push(o.material)
  })
  return amount => {
    object.visible = amount > 0
    for (const surface of surfaces) surface.opacity = amount
  }
}

function players(floor, winter) {
  let game = courtyardPass(floor, winter)
  const group = new T.Group()
  group.name = 'Schoolyard catch'
  const kids = game.kids.map((_, i) => {
    const child = courtyardChild(i, winter)
    group.add(child.mesh)
    const shadow = shade(group, game.ground), fade = fading(child.mesh)
    return dt => {
      const kid = game.kids[i]
      fade(kid.present)
      child.pose(kid, game, dt)
      shadow(kid, .266 * kid.scale, kid.present)
    }
  })
  const ball = winter ? new T.Mesh(new T.IcosahedronGeometry(game.radius, 1),
    new T.MeshLambertMaterial({ color: 0xe8f5ff, flatShading: true })) : toyModels.myach().group
  if (!winter) ball.scale.setScalar(game.radius / .079)
  ball.name = winter ? 'Snowball' : 'Rubber ball'
  group.add(ball)
  const shadow = shade(group, game.ground), fade = fading(ball, !winter)
  function pose(dt) {
    for (const draw of kids) draw(dt)
    ball.position.copy(game.ball)
    fade(game.kids[game.owner].present)
    shadow(game.ball, game.radius, game.kids[game.owner].present)
  }
  pose()
  return { group, listen: context => game.listen(context), reset() {
    game = null
    group.visible = false
  }, enter() {
    if (!game) {
      game = courtyardPass(floor, winter)
      ball.rotation.x = 0
      pose()
    }
    group.visible = true
  }, step(dt, s, context) {
    game.step(dt, s, context)
    if (game.flight) ball.rotation.x += (game.owner ? 6 : -6) * dt
    pose(dt)
  } }
}

export function courtyardGame(scene, floor, reduced, prepare) {
  const pairs = new Map()
  let current, elapsed = 0
  return (s, dt, context) => {
    if (context.outside === false || context.remaining <= 0) {
      const changed = !!current
      for (const pair of pairs.values()) pair.reset()
      current = undefined
      elapsed = 0
      return changed
    }
    const distance = (s.x - courtyard.x) ** 2 + (s.z - courtyard.z) ** 2
    const visible = distance < 48 ** 2 && playtime(s, context.day) &&
      (!context.clear || context.clear(s.x, s.z, courtyard.x, courtyard.z))
    const winter = s.season === 3
    let next
    if (visible) {
      next = pairs.get(winter)
      if (!next) {
        next = players(floor, winter)
        prepare(next.group)
        scene.add(next.group)
        pairs.set(winter, next)
      }
    }
    const changed = current !== next
    if (changed) {
      if (current) current.group.visible = false
      if (next) next.enter()
      current = next
      elapsed = 0
    }
    if (!current || reduced) return changed
    elapsed += dt
    if (elapsed <= 0 || distance > 22 ** 2 && elapsed < .05) {
      current.listen(context)
      return changed
    }
    current.step(elapsed, s, context)
    elapsed = 0
    return true
  }
}
