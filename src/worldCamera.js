import * as T from 'three'
import { eyeHeight } from './walk.js'
import { away } from './sledPlan.js'
import { tremor } from './quarry.js'
import { seatView } from './seating.js'
import { besideBike } from './cycleWalk.js'
import { rideView } from './ridePlan.js'
import { openAir } from './openAir.js'
import { raining } from './conditions.js'
import { swayed } from './climbTrees.js'

// A fixed target, a walk and an orbit share a lens. Set the aim first so
// petting a cat, riding and recoil can adjust it in that order.
export function worldCamera(camera, { H, floor = H, eye, treeAt, cats, reduced }) {
  const view = new T.Vector3()
  let hugged = {}, rush = 0, drawnAt = 0, bike, offset = 0

  function aim(state, time, walkSurface, slot) {
    const { x, z, yaw, pitch, r, mode, target: at } = state
    let fov = mode === 'walk' ? (state.fov ?? 73) : (state.orbitFov ?? (innerWidth < 700 ? 62 : 46))
    if (at) {
      camera.position.set(...at.from)
      view.set(...at.to)
      fov = at.fov || 58
    } else if (mode === 'walk') {
      const height = walkSurface(x, z) + eyeHeight(state) + state.jump
      camera.position.set(x, height, z)
      view.set(
        x - Math.sin(yaw) * Math.cos(pitch),
        height - Math.sin(pitch),
        z - Math.cos(yaw) * Math.cos(pitch),
      )
      seatView(state, camera.position, view)
      if (state.seat?.play) {
        const { dx, dy, dz } = rideView(state.seat, reduced)
        const seated = 1 - (state.seatMotion?.remaining ?? 0)
        for (const point of [camera.position, view]) {
          point.x += seated * dx
          point.y += seated * dy
          point.z += seated * dz
        }
      }
      // Sit just behind the cranks, with the handlebars in the lower view.
      const cycle = state.seat?.cycle
      if (cycle) {
        const seated = 1 - (state.seatMotion?.remaining ?? 0)
        // Follow the grips up a slope without tilting the horizon.
        const sideGoal = cycle.push || 0
        if (bike !== cycle || reduced) offset = sideGoal
        else offset = T.MathUtils.damp(offset, sideGoal, 12, Math.max(0, time - drawnAt))
        bike = cycle
        const back = T.MathUtils.lerp(.27 + Math.sin(cycle.pitch), .12, Math.abs(offset)) * seated
        const side = (offset * besideBike - Math.sin(cycle.lean)) * seated
        const sin = Math.sin(cycle.yaw), cos = Math.cos(cycle.yaw)
        for (const point of [camera.position, view]) {
          point.x += back * sin + side * cos
          point.z += back * cos - side * sin
        }
      }
      // Whoever hangs on a tree moves with it in the wind.
      const held = !reduced && state.climb?.limbs.some(l => l.bark) ? state.climb : null
      if (held !== hugged.climb) hugged = { climb: held, tree: held && treeAt(held.x, held.z, 1.3) }
      if (hugged.tree) {
        const by = swayed(hugged.tree, height, time)
        for (const at of [camera.position, view]) {
          at.x += by.x
          at.z += by.z
        }
      }
    } else {
      const height = H(x, z) + (state.lift || 0)
      const X = x + Math.sin(yaw) * Math.cos(pitch) * r,
        Z = z + Math.cos(yaw) * Math.cos(pitch) * r
      camera.position.set(X, Math.max(eye(X, Z), height + Math.sin(pitch) * r), Z)
      view.set(x, height, z)
    }
    return cats.draw(state, time, camera.position, view, fov, reduced, camera.aspect, slot)
  }

  function place(state, time, {
    walkSurface = floor, slot, blast, shells, hearth, snow, crackers, meals, player, belaying, loose,
  } = {}) {
    const { r, mode, target: at } = state
    let fov = aim(state, time, walkSurface, slot)
    // The view opens a little with the speed.
    const riding = mode === 'walk' && !reduced && !state.binoculars && (state.ride ?? state.seat?.cycle)
    const speed = riding ? T.MathUtils.smoothstep(riding.speed, 3, 13) : 0
    const dt = Math.max(0, Math.min(.1, time - drawnAt))
    rush += (speed - rush) * (5 * dt)
    drawnAt = time
    if (rush > .002) fov += 6 * rush
    else rush = 0
    let near = mode === 'walk' ? 0.12 : Math.max(0.23, Math.min(4, r * 0.007))
    if (mode === 'aerial' && !at && !shells?.length) {
      // Rain and snow fill the air in front of the camera too.
      const wet = raining(state.weather) || state.weather === 'snow', { x, y, z } = camera.position
      near = Math.max(near, Math.min(wet ? .04 * (y - H(x, z)) : Infinity, openAir(camera.position, view, Math.tan(fov * Math.PI / 360), H, hearth?.around().some(f => f.lit) ? 80 : 38)))
    }
    if (fov !== camera.fov || camera.near !== near) {
      camera.fov = fov
      camera.near = near
      camera.updateProjectionMatrix()
    }
    camera.lookAt(view)
    if (riding && state.seat?.cycle && !at) camera.rotateZ(.28 * riding.lean)
    if (state.ride?.last && mode === 'walk' && !at) {
      // On an upright phone the friend in front would fill the picture.
      const narrow = Math.max(0, Math.min(1, 2 * (1.05 - camera.aspect))), back = away + .1 * narrow, facing = state.seat?.yaw ?? state.yaw
      camera.position.add({ x: Math.sin(facing) * back, y: .22 * narrow, z: Math.cos(facing) * back })
    }
    // Lean into a turn on the sled, and a little with the hill.
    if (state.ride && mode === 'walk' && !reduced && !at) camera.rotateZ(.4 * state.ride.bank - .05 * state.ride.turn * Math.min(1, state.ride.speed / 5))
    if (blast && mode === 'walk' && !reduced) {
      const motion = tremor(blast)
      if (motion) {
        camera.translateX(motion.x)
        camera.translateZ(motion.z)
        camera.position.y += motion.y
        // Binoculars would blow the same shake up out of all proportion.
        const steady = Math.min(1, Math.sqrt(fov / 60))
        camera.rotateY(steady * motion.yaw)
        camera.rotateX(steady * motion.pitch)
        camera.rotateZ(motion.roll)
      }
    }
    for (const shaken of [snow, crackers, meals, player, belaying, loose]) {
      const kick = mode === 'walk' && !reduced && shaken?.kick()
      if (!kick) continue
      camera.rotateX(kick.pitch)
      camera.rotateZ(kick.roll)
    }
  }

  return {
    place,
    get tree() { return hugged.tree },
    get changingFov() { return rush > 0 && rush < .999 },
  }
}

export function screenQueries(camera, H, distance) {
  const projected = new T.Vector3()
  const raycaster = new T.Raycaster()
  function point(x, z, h = 0) {
    return project(x, H(x, z) + h, z)
  }
  function project(x, y, z) {
    projected.set(x, y, z).project(camera)
    return [((projected.x + 1) * innerWidth) / 2, ((1 - projected.y) * innerHeight) / 2, projected.z]
  }
  function groundAt(x, y) {
    raycaster.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera)
    const r = raycaster.ray
    const p = new T.Vector3()
    for (let d = 0.5; d < 4300; d += Math.max(1, d * 0.018)) {
      r.at(d, p)
      if (p.y <= H(p.x, p.z)) {
        let lo = d - Math.max(1, d * 0.018),
          hi = d
        for (let i = 0; i < 10; i++) {
          const m = (lo + hi) / 2
          r.at(m, p)
          if (p.y > H(p.x, p.z)) lo = m
          else hi = m
        }
        return [p.x, p.z]
      }
    }
  }
  // What is seen at a spot on the screen, or in the middle of the view.
  function sight(at) {
    const from = camera.position.clone()
    const way = new T.Vector3(at ? at.x / innerWidth * 2 - 1 : 0, at ? 1 - at.y / innerHeight * 2 : 0, .5).unproject(camera).sub(from).normalize()
    return { from, way, distance: distance(from, way.clone().add(from)) }
  }
  return { point, project, groundAt, sight }
}
