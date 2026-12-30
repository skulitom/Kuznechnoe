import { Box3, Frustum, Group, InstancedMesh, MathUtils, Matrix4, Mesh, Quaternion, Sphere, Vector3 } from 'three'
import { story } from './gameMode.js'
import { gravelDeparture as departure, morningCollection as ordinaryFrom } from './storyClock.js'
import { throughTrainModel, freightLength, metalwork, trainPaint } from './throughTrainModel.js'
import { locomotiveLight } from './locomotiveLight.js'
import { halt, stationLimit, stopMark, wagonPlace } from './pressTrain.js'

const yardSpeed = 10, lineSpeed = 15, traction = .24, brake = .52

// The service leaves the north approach 25 seconds from the crossing.
// The clock starts it, but a faster watch never speeds up the wheels.
function timetable(route) {
  const start = route.crossing - 25 * yardSpeed
  const horn = route.sample(start, new Vector3())
  let day, previous, gone
  return (s, ambience) => {
    const { day: today, minutes } = s.watch
    const before = previous
    previous = minutes
    // A reload or joining an existing walk sets the clock without replaying a departure.
    if (today !== day) {
      day = today
      gone = minutes >= departure
      return
    }
    if (gone || !(before < departure && minutes >= departure)) return
    gone = true
    // Guests hear the host's clock about once a second. Allow for a late
    // snapshot but never run a morning service on a jump to the afternoon.
    const secondsPerMinute = s.watch.duration / (18 * 60)
    if ((minutes - before) * secondsPerMinute > 4) return
    if (s.mode === 'walk') ambience?.freightHorn?.(horn)
    return start + (minutes - departure) * secondsPerMinute * yardSpeed
  }
}

// Calm and reduced motion keep the distant signal without a moving obstacle.
export function freightSoundOnly({ route }) {
  if (!route || !story()) return null
  const due = timetable(route)
  return {
    step(s, dt, ambience) {
      if (s.watch) due(s, ambience)
      return false
    },
    draw() {}, blocked: () => false, status: () => null,
  }
}

// Draw a rigid vehicle on the chord between its pivots. Each bogie in
// turn steers on the chord between its leading and trailing axles.
const rear = new Vector3(), front = new Vector3(), a = new Vector3(), b = new Vector3()
function align(object, from, to, yaw = 0, pitch = 0) {
  const x = to.x - from.x, z = to.z - from.z
  object.rotation.set(0, Math.atan2(-z, x) - yaw,
    Math.atan2(to.y - from.y, Math.hypot(x, z)) - pitch, 'YXZ')
}

// Both drawbars swing from the chassis to the same point in space.
const forward = new Vector3(1, 0, 0), inverse = new Quaternion()
function couple(left, right) {
  a.copy(left.position).applyQuaternion(left.parent.quaternion).add(left.parent.position)
  b.copy(right.position).applyQuaternion(right.parent.quaternion).add(right.parent.position)
  b.sub(a)
  left.scale.x = right.scale.x = b.length() / 1.08
  left.quaternion.setFromUnitVectors(forward, b.normalize()).premultiply(inverse.copy(left.parent.quaternion).invert())
  right.quaternion.setFromUnitVectors(forward, b.negate()).premultiply(inverse.copy(right.parent.quaternion).invert())
}

export function placeTrain(cars, route, head, direction) {
  let tip = head, previous
  for (const car of cars) {
    const { length, bogies, roll } = car.userData
    const centre = tip - direction * length / 2
    const pivot = direction * bogies[1].position.x
    route.sample(centre - pivot, rear)
    route.sample(centre + pivot, front)
    car.position.lerpVectors(rear, front, .5)
    align(car, rear, front)
    if (previous) couple(previous, car.userData.couplers[1])
    previous = car.userData.couplers[0]
    for (const truck of bogies) {
      const s = centre + direction * truck.position.x
      const axle = direction * (car === cars[0] ? 2.1 : .925)
      align(truck, route.sample(s - axle, a), route.sample(s + axle, b), car.rotation.y, car.rotation.z)
    }
    roll(direction * head)
    tip -= direction * length
  }
}

// Slow before the points at either end of the station. Keep the whole
// train at 36 km/h in the yard, then pick up to 54 km/h on the open line.
function limit(head, direction) {
  const tail = head - direction * freightLength
  const outside = Math.max(0, 3750 - Math.max(head, tail), Math.min(head, tail) - 5560)
  return Math.min(lineSpeed, Math.sqrt(yardSpeed ** 2 + 2 * traction * outside))
}

export function freightTraffic(scene, { route, crossing, entrances }, prepare, climate, quiet = false) {
  if (!route) return null
  const due = story() && timetable(route)
  let day, morning = false
  const nose = new Vector3(), ahead = new Vector3(), services = new Map()
  const clip = new Matrix4(), view = new Frustum(), bounds = new Sphere(new Vector3(), freightLength / 2 + 6)
  const roadBounds = new Sphere(route.sample(route.crossing, new Vector3()), 33)
  const beamBounds = new Sphere(new Vector3(), 47)
  const carBounds = new Box3()
  let camera, cover
  let active, direction, head, speed, untilFront, sinceRear, service
  let seconds = 0, layover = 0, audible = false, nextCheck = 0

  function clearStart(s) {
    // Put the entire consist clear of anyone already on this stretch.
    // Work backwards so making room for one walker never covers a second.
    const approach = 5 + speed ** 2 / (2 * brake)
    const walkers = [...(s.freightFriends ?? [])]
    if (s.mode === 'walk') walkers.push(s)
    const onLine = walkers.map(p => route.nearest(p.x, p.z)).filter(p => p.distance < 1.94)
    for (const p of onLine.sort((a, b) => direction * (b.s - a.s))) {
      const gap = direction * (p.s - head)
      if (gap > -freightLength - .35 && gap < approach) head = p.s - direction * approach
    }
  }

  function clearLine(ambience) {
    service = null
    direction = layover = 0
    morning = false
    if (active) active.group.visible = false
    crossing.update(seconds, Infinity, -Infinity)
    entrances?.update(0, 0, seconds)
    ambience?.crossing?.(false, seconds)
    if (audible) ambience?.train?.(null)
    audible = false
  }

  // Catch a working already approaching the step. For other traffic, let
  // its tail clear the stop and the road before bringing in the shunter.
  function request(s, order, ambience) {
    const way = order.direction, stop = stopMark(way)
    const gap = way * (stop - head)
    // Ambient traffic depends on each walker's first view and motion
    // preference. Start a shared call from a common approach instead.
    const running = direction && layover <= 0 && (service || !s.freightFriends?.length)
    if (running && direction === way && gap >= 2 && gap <= 170) {
      service = order
      return
    }
    if (running && (crossing.warning || Math.abs(head - direction * freightLength / 2 - stop) < 115)) return
    service = order
    morning = false
    direction = way
    speed = yardSpeed
    head = stop - direction * 42
    layover = 0
    clearStart(s)
    ambience?.freightHorn?.(route.sample(head, nose))
  }

  function dispatch(s) {
    if (seconds < nextCheck || s.mode !== 'walk' && s.mode !== 'aerial') return false
    const near = route.nearest(s.x, s.z)
    if (near.distance > 520 && s.mode !== 'aerial') {
      nextCheck = seconds + 1
      return false
    }
    // By an entrance signal, start with traffic into the yard. Elsewhere
    // favour the line of sight. Only this first dispatch uses the observer.
    const entrance = entrances?.signals.find(p => Math.hypot(p.x - s.x, p.z - s.z) < 60)
    const tangent = route.sample(near.s + 10, ahead).sub(route.sample(near.s - 10, nose)).normalize()
    const lookingSouth = s.mode === 'walk' && s.yaw != null &&
      -Math.sin(s.yaw) * tangent.x - Math.cos(s.yaw) * tangent.z > .45
    direction = entrance?.direction ?? (near.s < 500 || (lookingSouth && near.s < route.length - 500) ? -1 : 1)
    head = near.s - direction * 20 * limit(near.s, direction)
    speed = limit(head, direction)
    return true
  }

  function step(s, dt, ambience, flying) {
    seconds += dt
    if (due) {
      if (!s.watch) return false
      const reset = day !== s.watch.day && !!direction
      if (reset) clearLine(ambience)
      day = s.watch.day
      const at = due(s, ambience)
      const order = s.shunt?.day === day ? s.shunt : null
      if (order && order !== service) request(s, order, ambience)
      // The horn still sounds at 07:15. Never replace a consist under
      // its passengers or let the timetable move a stopped wagon.
      if (service) {
        if (service.phase === 'leaving' && Math.abs(head - stopMark(direction, true)) > 180) {
          if (s.shunt === service) s.shunt = null
          service = null
          if (quiet) {
            clearLine(ambience)
            return true
          }
        }
      } else if (quiet) return reset
      else if (at != null && !order) {
        direction = 1
        speed = yardSpeed
        morning = true
        head = at
        clearStart(s)
        dt = 0 // The first step already includes time since 07:15.
      } else if (!direction) {
        // A late arrival misses the departure. Once the morning diesel
        // has had time to reach the station, ordinary traffic can resume.
        if (s.watch.minutes < ordinaryFrom || flying || !dispatch(s)) return reset
        clearStart(s)
      }
    } else {
      // A place link flies from the town overview. Start near the destination
      // once it settles, without pausing a working already on the line.
      if (!direction && (flying || !dispatch(s))) return false
    }
    if (layover > 0) {
      layover -= dt
      if (layover > 0) return false
      morning = false
      direction *= -1
      head = direction > 0 ? 0 : route.length
      speed = lineSpeed
    }
    route.sample(head, nose)
    const walking = s.mode === 'walk'
    const distance = Math.hypot(nose.x - s.x, nose.z - s.z)
    const remaining = service ? stationLimit(service, head, dt, s.seat?.wagon) : Infinity
    const braking = remaining < Infinity ? 1.5 : brake
    let target = service ? Math.min(lineSpeed, Math.sqrt(2 * braking * remaining)) : limit(head, direction)
    let deceleration = braking
    // Leave room for a person on the track to get clear. Use stopping
    // distance, so a walker standing still sees the diesel brake to rest.
    function brakeFor(x, z) {
      const person = route.nearest(x, z, head - 245, head + 245)
      const gap = direction * (person.s - head)
      if (person.distance < 1.94 && gap >= 0) {
        const room = Math.max(0, gap - 5)
        target = Math.min(target, Math.sqrt(2 * brake * room))
        // Someone may step on after normal braking should have begun.
        deceleration = Math.max(deceleration, speed ** 2 / (2 * Math.max(.01, room)))
      }
    }
    if (walking && distance < 240) brakeFor(s.x, s.z)
    if (due && s.freightFriends) for (const p of s.freightFriends) {
      if (Math.hypot(nose.x - p.x, nose.z - p.z) < 240) brakeFor(p.x, p.z)
    }
    const next = MathUtils.clamp(target, speed - deceleration * dt, speed + (service ? 1.4 : traction) * dt)
    const advance = (speed + next) * .5 * dt
    head += direction * Math.min(advance, remaining)
    speed = advance >= remaining ? 0 : next
    if (advance >= remaining && (service.phase === 'approach' || service.phase === 'rolling')) halt(service)
    route.sample(head, nose)
    const road = direction * (route.crossing - head)
    // The warning must stay on if the train slows on the crossing.
    untilFront = road / yardSpeed
    sinceRear = (-road - freightLength) / yardSpeed
    const changed = crossing.update(seconds, untilFront, sinceRear)
    const aspectChanged = entrances?.update(head, direction, seconds)
    ambience?.crossing?.(walking && crossing.warning, seconds)
    if (walking && distance < 230) {
      route.sample(head + direction, ahead).sub(nose)
      ambience?.train?.({ x: nose.x, z: nose.z, dx: ahead.x, dz: ahead.z, speed, ...(morning && { morning }) })
      audible = true
    } else if (audible) {
      ambience?.train?.(null)
      audible = false
    }
    if (head > route.length + freightLength || head < -freightLength) layover = 75
    // Keep the timetable and sound running off camera without asking
    // for a full repaint of a stationary view for the entire journey.
    if (!camera || changed && view.intersectsSphere(roadBounds)) return true
    if (aspectChanged && entrances.signals.some(signal => view.intersectsSphere(signal.bounds))) return true
    if (!speed || nose.distanceToSquared(camera.position) > 1460 ** 2) return false
    route.sample(head - direction * freightLength / 2, bounds.center)
    if (view.intersectsSphere(bounds)) {
      // Only skip when the *last* picture also hid the train. A visible
      // tail disappearing behind a hill still needs one final repaint.
      return !cover?.revision || nearby() || !hidden(cover)
    }
    // The headlight can be visible on the track before the cab enters view.
    if (climate?.dusk.value > .08 && nose.distanceToSquared(camera.position) < 215 ** 2) {
      route.sample(head + direction * 40, beamBounds.center)
      return view.intersectsSphere(beamBounds)
    }
    return false
  }

  function blocked(x, z) {
    if (!direction || layover > 0) return false
    if (crossing.blocked(x, z, .28)) return true
    if (Math.abs(x - nose.x) > 106 || Math.abs(z - nose.z) > 106) return false
    const near = route.nearest(x, z, head - 110, head + 110)
    const ahead = direction * (near.s - head)
    // Keep a short safety margin in front as well as beside the wagons.
    return near.distance < 1.94 && ahead > -freightLength - .35 && ahead < 1 + 1.6 * speed
  }

  // Fading changes the program for both the body and the lights. Keep
  // both sets ready even when the first glimpse is through a far window.
  function finish(transparent) {
    const paint = trainPaint()
    for (const mat of [paint.enamel, paint.light]) {
      mat.forceSinglePass = true
      mat.transparent = transparent
      prepare(mat)
    }
    return paint
  }
  const solid = finish(false), fading = finish(true)
  function samples(prepareOutput) {
    // One piece of the same painted steel covers the hull, instanced
    // wheels and lamps without building either train during loading.
    const part = metalwork(), group = new Group()
    part.box(0, 0, 0, 1, 1, 1, 0xffffff)
    const shape = part.finish()
    for (const { enamel, light } of [solid, fading]) {
      group.add(new Mesh(shape, enamel), new InstancedMesh(shape, enamel, 1), new Mesh(shape, light))
    }
    for (const mesh of group.children) mesh.receiveShadow = true
    if (climate) locomotiveLight(group, climate)
    // The samples never join the scene. Give them the same colour
    // conversion that the scene adds to each arriving train.
    for (const { material } of group.children) prepareOutput(material)
    return group.children
  }

  function build() {
    const cars = throughTrainModel(direction, solid), group = new Group()
    group.add(...cars)
    const light = climate && locomotiveLight(cars[0], climate)
    scene.add(group)
    const service = { group, cars, paint: solid, light }
    services.set(direction, service)
    return service
  }

  // The long sphere can cover half a street. Centre each box between
  // the bogies as in placeTrain, with room beyond the couplers and
  // two metres above the highest part of the cab on a grade.
  function hidden(land) {
    let tip = head
    for (const car of active.cars) {
      const { length, bogies } = car.userData
      const centre = tip - direction * length / 2, pivot = bogies[1].position.x
      route.sample(centre - pivot, rear)
      route.sample(centre + pivot, front)
      rear.lerp(front, .5)
      const r = length / 2 + 3
      carBounds.min.set(rear.x - r, rear.y - 7, rear.z - r)
      carBounds.max.set(rear.x + r, rear.y + 7, rear.z + r)
      if (view.intersectsBox(carBounds) && !land.hidden(carBounds, car)) return false
      tip -= direction * length
    }
    return true
  }
  function hide(land) {
    if (active?.group.visible && land.revision && !nearby() && hidden(land)) {
      active.group.visible = false
      cover = land
    }
  }

  function draw(lens) {
    cover = null
    if (climate) climate.fires.value.elements[11] = 0
    if (!direction) return
    camera = lens
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const tail = head - direction * freightLength
    // The survey extends beyond the walking boundary. Fade the whole
    // consist in the distance before any wheel could leave the rails.
    const edge = Math.min(head, tail, route.length - tail, route.length - head)
    const opacity = MathUtils.smoothstep(edge, 0, 95) * (1 - MathUtils.smoothstep(nose.distanceTo(camera.position), 1100, 1450))
    if (active) active.group.visible = false
    if (layover > 0 || !opacity) return
    active = services.get(direction) ?? build()
    const { group, cars, light } = active
    group.visible = true
    const paint = opacity < 1 ? fading : solid
    if (active.paint !== paint) {
      group.traverse(o => {
        if (o.material === active.paint.enamel) o.material = paint.enamel
        else if (o.material === active.paint.light) o.material = paint.light
      })
      active.paint = paint
    }
    paint.enamel.opacity = paint.light.opacity = opacity
    placeTrain(cars, route, head, direction)
    light?.(camera, opacity)
  }

  function status() {
    if (!direction || layover > 0) return null
    return {
      x: nose.x, z: nose.z, head, direction, speed, untilFront, sinceRear,
      cargo: direction > 0 ? 'gravel' : 'empty', crossingWarning: crossing.warning,
      ...(morning && { morning }),
      signals: entrances?.signals.map(p => ({ x: p.x, z: p.z, clear: p.clear, upper: p.upper })),
    }
  }
  // Preserve the full cadence near the diesel, the gates and the signals.
  function nearby() {
    if (!camera || nose.distanceToSquared(camera.position) < 240 ** 2 ||
        roadBounds.center.distanceToSquared(camera.position) < 240 ** 2) return true
    return entrances?.signals.some(p => p.bounds.center.distanceToSquared(camera.position) < 240 ** 2) ?? false
  }
  function perch(slot) {
    if (service) return wagonPlace(route, head, direction, slot)
  }
  return { step, draw, hide, blocked, status, nearby, perch, prepare: samples }
}
