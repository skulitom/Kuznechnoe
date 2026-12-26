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
  return ({ x, y, z }, size) => {
    const h = ground(x, z), lift = Math.max(0, y - h)
    disc.position.set(x, h + .012, z)
    normal.set(ground(x - size, z) - ground(x + size, z), 2 * size, ground(x, z - size) - ground(x, z + size))
    disc.quaternion.setFromUnitVectors(up, normal.normalize())
    disc.scale.set(size, size * .78, 1)
    material.opacity = .24 / (1 + lift * .85)
  }
}

function players(floor, winter) {
  const game = courtyardPass(floor, winter), group = new T.Group()
  group.name = 'Schoolyard catch'
  const kids = game.kids.map((kid, i) => {
    const child = courtyardChild(i, winter)
    group.add(child.mesh)
    const shadow = shade(group, game.ground)
    return dt => {
      child.pose(kid, game, dt)
      shadow(kid, .266 * kid.scale)
    }
  })
  const ball = winter ? new T.Mesh(new T.IcosahedronGeometry(game.radius, 1),
    new T.MeshLambertMaterial({ color: 0xe8f5ff, flatShading: true })) : toyModels.myach().group
  if (!winter) ball.scale.setScalar(game.radius / .079)
  ball.name = winter ? 'Snowball' : 'Rubber ball'
  group.add(ball)
  const shadow = shade(group, game.ground)
  function pose(dt) {
    for (const draw of kids) draw(dt)
    ball.position.copy(game.ball)
    shadow(game.ball, game.radius)
  }
  pose()
  return { group, step(dt, s, context) {
    game.step(dt, s, context)
    if (game.flight) ball.rotation.x += (game.owner ? 6 : -6) * dt
    pose(dt)
  } }
}

export function courtyardGame(scene, floor, reduced, prepare) {
  const pairs = new Map()
  let current, elapsed = 0
  return (s, dt, context) => {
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
      if (next) next.group.visible = true
      current = next
      elapsed = 0
    }
    if (!current || reduced) return changed
    elapsed += dt
    if (elapsed <= 0 || distance > 22 ** 2 && elapsed < .05) return changed
    current.step(elapsed, s, context)
    elapsed = 0
    return true
  }
}
