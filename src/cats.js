import * as T from 'three'
import { raining } from './conditions.js'
import { catLighting, catModel, petModel, strideLength, turnRadius } from './catModel.js'
import { catPaths, junctions } from './catPaths.js'
import { pathLift } from './footpaths.js'
import { inShop } from './marketPlan.js'
import { inSunShop } from './sunPlan.js'
import { inStairs, flatRoom, stairPoint, stairBay, halfWidth, rise } from './stairPlan.js'
import { flatStep, flatDepth } from './flatPlan.js'
import { inTicketOffice } from './ticketPlan.js'
import { shopAt } from './openShops.js'
import { inGrocer } from './grocerPlan.js'
import { chance, writeCats } from './sharedCats.js'

// Local metres, height above terrain, resting yaw and the surface
// that reflects light onto the underside of the coat.
export const cats = [
  ['Ryzhik', 'Рыжика', 'ginger', 1204.108, 84.638, 0.084, 0.67, 'gravel'], // Solnishko
  ['Busya', 'Бусю', 'calico', 800.746, 1082.3, 0.114, -0.6, 'sand'], // station
  ['Dymok', 'Дымка', 'smoke', 1261.729, -165.717, 0.077, -0.7, 'paving'], // fountain
  ['Marusya', 'Марусю', 'tuxedo', 880.6, -423.2, 0.044, 2.18, 'paving'], // school stadium
  ['Barsik', 'Барсика', 'brown', -169.5, -230.6, 0.07, -0.8, 'asphalt'], // Vulkan
  ['Persik', 'Персика', 'ginger', -830, -1534.5, 0.033, 0.32, 'gravel'], // Okunovka beach
  ['Sonya', 'Соню', 'calico', 1201.574, 396.248, 0, 2.9, 'grass'], // church
  ['Sima', 'Симу', 'smoke', 582.4, -121.5, 0.07, -0.33, 'gravel'], // pond junction
].map(([name, ru, coat, x, z, lift, yaw, surface]) => ({ name, ru, coat, x, z, lift, yaw, surface }))

// Visitors start at junctions on the existing routes. Falling snow and
// winter ground cover are independent choices in the weather menu.
export const visitors = [
  ['Luna', 'Луну', 'silver', 'restHouse', 0.07, -1.22, 'asphalt', 'night'],
  ['Iskra', 'Искру', 'tortie', 'lane', 0.073, 2.1, 'gravel', 'night'],
  ['Nochka', 'Ночку', 'midnight', 'upperCourt', 0.07, 1.4, 'asphalt', 'night'],
  ['Snezhok', 'Снежка', 'snow', 'rink', 0, -1.9, 'grass', 'winter'],
  ['Plyushka', 'Плюшку', 'biscuit', 'hospital', 0.061, 2.85, 'paving', 'winter'],
  ['Kaplya', 'Каплю', 'slate', 'steps', 0, 1.6, 'grass', 'rain'],
  ['Tuman', 'Тумана', 'seal', 'pondGardens', 0.07, -1.79, 'gravel', 'mist'],
  ['Luchik', 'Лучика', 'honey', 'square', 0.103, 2.3, 'paving', 'morning'],
  ['Metel', 'Метель', 'magpie', 'mason', 0.055, 1.15, 'asphalt', 'snowNight'],
].map(([name, ru, coat, site, lift, yaw, surface, when]) => {
  const [x, z] = junctions[site]
  return { name, ru, coat, site, lift, yaw, surface, when, x, z }
})

export function outNow({ when }, s) {
  if (!when) return true
  if (when === 'rain') return raining(s.weather)
  if (when === 'snowNight') return s.timeOfDay === 'night' && s.weather === 'snow'
  if (when === 'winter') return s.season === 3
  return when === s.timeOfDay || when === s.weather
}

// The indoor cat belongs in the album but never joins the street path graph.
const [bedX, bedZ] = stairPoint(halfWidth + 5.37, -flatDepth - 5.38)
const houseCat = {
  name: 'Nyusha', ru: 'Нюшу', coat: 'black', x: bedX, z: bedZ,
  y: stairBay.sill + flatStep * rise + 0.5, heading: -stairBay.angle - Math.PI / 2,
  stride: 0, cycle: 0, rise: 0, surface: 'paving',
}
export const albumCats = [...cats, houseCat, ...visitors]
// Seconds of petting. A treat is eaten out of the hand first.
const duration = 3, eating = 1.5
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const distance = (s, cat) => Math.hypot(s.x - cat.x, s.z - cat.z)

const sight = 42
const lifts = { sand: 0.092, paving: 0.083, gravel: 0.067, asphalt: 0.082, grass: 0 }

function roamingCat(home, index, exits, roads, given, links) {
  const offset = new T.Vector3()
  const pace = 0.76 + (index * 0.07) % 0.18
  const phase = index * 2.4
  const start = home.site || home.name
  const c = { ...home, lighting: catLighting(), move, leave, told, follow: hear }
  let link, direction, along, remaining, rest, close, speed, yawRate
  // Friends on one walk count along, so their cats choose the same way.
  let choices = Math.floor(1e6 * Math.random()), haste = 0, next, astray = 0
  const random = given ?? (() => chance(index * 7919 + choices++))
  reset()

  function reset() {
    Object.assign(c, { x: home.x, z: home.z, surface: home.surface, lift: home.lift,
      heading: home.yaw, rise: 0, stride: 0, cycle: 0, forward: 0, bend: 0, gaze: 0 })
    speed = yawRate = 0
    remaining = 14 + index * 1.6
    rest = 1.8 + (index % 4) * 0.35
    close = false
  }

  function follow(edge, site) {
    link = edge
    link.users++
    direction = link.from === site ? 1 : -1
    along = direction === 1 ? 0 : link.length
  }

  // A visitor can join a street while another cat is on it. Release only
  // this cat's place when the weather changes, even at a busy junction.
  function leave() {
    if (!link) return
    link.users--
    link = null
    reset()
    return true
  }

  // Prefer an unoccupied path other than the one just taken. A dead end
  // or a busy junction is a good place to sit and then double back.
  function arrive() {
    const site = direction > 0 ? link.to : link.from
    const open = exits.get(site).filter(edge => !edge.users)
    link.users--
    const picked = open.length ? open[Math.floor(random() * open.length)] : link
    follow(next && exits.get(site).includes(next) ? next : picked, site)
    next = null
    if (!open.length || cats.some(cat => cat.name === site)) {
      rest = 5 + random() * 9
      remaining = 15 + random() * 22
    }
  }

  function ground(step) {
    const road = roads?.underfoot(c.x, c.z)
    let lift
    // The stadium track and hospital forecourt have their own paving heights.
    if (distance(c, home) <= 2 || (!road && link.surface === 'paving' && home.surface === 'paving')) {
      c.surface = home.surface
      lift = home.lift
    } else if (road) {
      c.surface = road.dirt ? 'gravel' : 'asphalt'
      // The concrete treads along the church approach stand above the path.
      if (road.stairs) lift = 0.185
      else if (road.width < 2) lift = road.dirt ? pathLift : 0.055
      else lift = road.width < 5 ? 0.07 : 0.087
    } else {
      c.surface = !roads || link.surface === 'paving' || link.surface === 'sand' ? link.surface : 'grass'
      lift = lifts[c.surface]
    }
    c.lift = T.MathUtils.damp(c.lift, lift, 9, step)
  }

  // Where it is on its way, for friends on the same walk.
  function told() {
    if (!link) return
    const whole = v => Math.max(0, Math.round(10 * v))
    return [index, links.indexOf(link), +(direction > 0), whole(along), whole(rest), whole(remaining), choices]
  }
  // Go where the host's cat goes. A small lead or lag is walked off; `jump`
  // allows it to turn up somewhere else, which nobody should see happen.
  function hear([, at, way, a, wait, left, count], jump) {
    const edge = links[at]
    if (!edge) return
    const there = a / 10, still = wait / 10, far = left / 10
    choices = count
    haste = 0
    const same = edge === link && Math.abs(there - along) < .5
    if (jump && !same) {
      // Nobody is looking.
    } else if (edge === link) {
      direction = way ? 1 : -1
      const behind = (there - along) * direction
      if (Math.abs(behind) < 4) {
        astray = 0
        if (still && behind > .3) {
          rest = 0
          remaining = behind
        } else {
          rest = still
          remaining = Math.max(.01, far + behind)
          haste = T.MathUtils.clamp(.3 * behind, -.35, .35)
        }
        return
      }
    } else if (link) {
      // One of the two has just turned the corner.
      const ends = way ? edge.from : edge.to, left = direction > 0 ? link.length - along : along
      if ((direction > 0 ? link.to : link.from) === ends && left + (way ? there : edge.length - there) < 4) {
        next = edge
        rest = 0
        remaining = left + 1
        haste = .35
        return
      }
      const start = direction > 0 ? link.from : link.to, gone = direction > 0 ? along : link.length - along
      if ((way ? edge.to : edge.from) === start && gone + (way ? edge.length - there : there) < 4) return
    }
    if (!jump && link && ++astray < 14) return
    astray = 0
    if (link) link.users--
    link = edge
    link.users++
    direction = way ? 1 : -1
    along = Math.min(there, link.length)
    rest = still
    remaining = Math.max(.01, far)
    speed = 0
    link.path.getPointAt(along / link.length, offset)
    c.x = offset.x
    c.z = offset.z
    link.path.getTangentAt(along / link.length, offset).multiplyScalar(direction)
    c.heading = Math.atan2(offset.x, offset.z)
    ground(10)
    return true
  }

  function move(people, dt, petting, others) {
    // The nearest of the people about, or whoever is stroking it.
    const s = c.friend ?? people.reduce((a, b) => distance(b, c) < distance(a, c) ? b : a)
    if (!link) {
      const routes = exits.get(start)
      follow(routes.find(edge => !edge.users) || routes[0], start)
    }
    const d = distance(s, c)
    const facing = d < 0.33 ? s.yaw : Math.atan2(s.x - c.x, s.z - c.z)
    // Give a new visitor time to pet the cat, then carry on even if
    // they stand still watching. Don't walk through their feet.
    if (d < 1.94 && !close) {
      close = true
      rest = Math.max(rest, 2.4)
    } else if (d > 2.6) close = false
    link.path.getTangentAt(along / link.length, offset).multiplyScalar(direction)
    const aheadOfCat = o => (o.x - c.x) * offset.x + (o.z - c.z) * offset.z > 0.02
    const blocked = aheadOfCat(s)
    if ((d < 0.68 && blocked) ||
        others.some(o => o !== c && distance(c, o) < 0.75 && aheadOfCat(o))) {
      direction *= -1
      offset.negate()
      speed = 0
      remaining = 10 + random() * 15
      rest = 2.4
    }
    rest = petting ? 3.5 : Math.max(0, rest - dt)
    const tangent = Math.atan2(offset.x, offset.z)
    const ahead = direction === 1 ? link.length - along : along
    // Look into a bend before the shoulders reach it. Only the eyes and
    // head follow a passer-by while seated, unless they start petting us.
    const look = wrap(facing - c.heading)
    let curve = 0
    if (!rest && ahead > 0) {
      const preview = along + direction * Math.min(0.32, ahead)
      link.path.getTangentAt(preview / link.length, offset).multiplyScalar(direction)
      curve = wrap(Math.atan2(offset.x, offset.z) - tangent)
    }
    const turn = rest ? (petting ? look : 0) : wrap(tangent + curve * 0.28 - c.heading)
    const wasUp = c.rise > 0
    const stopping = rest && (speed < 0.08 || petting)
    c.rise = T.MathUtils.clamp(c.rise + dt * (stopping ? -2.3 : 1.95), 0, 1)
    const rate = petting ? 8 : 3.7 * smooth(c.rise, 0.05, 0.61)
    yawRate = T.MathUtils.damp(yawRate, T.MathUtils.clamp(turn * 7, -rate, rate), 14, dt)
    const pivot = Math.sign(yawRate) * Math.min(Math.abs(yawRate * dt), Math.abs(turn))
    c.heading += pivot
    const watch = T.MathUtils.clamp(look, -0.62, 0.62) * (1 - smooth(d, 3, 7)) *
      (1 - smooth(Math.abs(look), 1.65, 2.8))
    const lead = T.MathUtils.clamp(turn + curve * 0.53, -0.56, 0.56)
    const gaze = rest ? watch : 0.17 * watch + 0.83 * lead
    const glancing = Math.abs(c.gaze - gaze) > 0.002
    c.gaze = T.MathUtils.damp(c.gaze, gaze, 9, dt)

    // Ease up from a sit, slow before a corner or a planned stop and
    // take a gentler pace near a visitor. Never coast into a petting pose.
    const cruise = T.MathUtils.lerp(0.61, pace, smooth(d, 1.5, 3.4))
    const rhythm = 1 + 0.055 * Math.sin(1.37 * along + phase)
    const room = Math.min(remaining, ahead + 0.01, blocked ? Math.max(0, d - 0.63) : Infinity)
    const target = rest ? 0 : Math.min(Math.sqrt(4 * room),
      cruise * (1 + haste) * rhythm * smooth(c.rise, 0.34, 0.95) * (1 - smooth(Math.abs(turn), 0.24, 1.04)))
    speed = petting ? 0 : T.MathUtils.damp(speed, target, rest ? 12 : 8, dt)
    if (rest && speed < 0.025) speed = 0
    const step = Math.min(ahead, remaining, speed * dt)
    // Rotation also costs steps. The paws follow shorter arcs while
    // turning in place, with different reaches on the inside and outside.
    const arc = rest ? 0 : pivot * turnRadius
    const travel = Math.hypot(step, arc)
    if (travel > 0) {
      c.cycle = (c.cycle + travel / strideLength) % 1
      c.forward = T.MathUtils.damp(c.forward, step / travel, 16, dt)
      c.bend = T.MathUtils.damp(c.bend, arc / travel, 16, dt)
    }
    c.stride = T.MathUtils.damp(c.stride, smooth(travel, 0, dt * 0.42), 13, dt)
    if (step > 0) {
      along += direction * step
      link.path.getPointAt(along / link.length, offset)
      c.x = offset.x
      c.z = offset.z
      ground(step)
      remaining -= step
      if (remaining < 0.001) {
        remaining = 15 + random() * 22
        rest = 2.8 + random() * 5
      }
    }
    if (ahead - step < 0.001 && !rest) arrive()
    return petting || wasUp || c.rise > 0 || glancing || Math.abs(pivot) > 0.001
  }
  return c
}

// A preloaded cat has dozens of moving parts. Its path continues in step(),
// but only a visible pose needs world matrices. Keep explicit scene updates
// (including a changed parent transform) and refresh the whole pose on return.
function updateCatMatrices(force) {
  if (this.visible || force) T.Group.prototype.updateMatrixWorld.call(this, force)
}

export function neighbourhoodCats(scene, terrain, roads, random) {
  const exits = catPaths(cats), links = [...new Set([...exits.values()].flat())]
  const spots = [...cats, ...visitors].map((home, i) => {
    const c = roamingCat(home, i, exits, roads, random, links)
    c.y = terrain(c.x, c.z) + c.lift
    return c
  })
  const nyusha = { ...houseCat, lighting: catLighting() }
  nyusha.lighting.material.userData.cabin = true
  nyusha.lighting.material.emissive.setHex(0x110e0c)
  const all = [...spots, nyusha]
  const point = new T.Vector3()
  let stroke, closeMotion = false
  const roaming = spots.slice(0, cats.length)
  function nearby(s, floor) {
    if (s.mode !== 'walk' || s.target) return
    let closest, range = sight
    const indoors = s.stairStep === flatStep && flatRoom(s.x, s.z) === 'nyusha'
    for (const c of all) {
      if (indoors !== (c === nyusha) || !outNow(c, s)) continue
      const d = distance(s, c)
      if (d < range) {
        if (floor) {
          if (d > 2 || Math.abs(floor(s.x, s.z) - c.y) > 0.55) continue
          const forward = (s.x - c.x) * Math.sin(s.yaw) + (s.z - c.z) * Math.cos(s.yaw)
          // Nyusha shares her bed. Looking along it offers the pillow instead.
          if (d >= 0.33 && (forward <= d * (indoors ? 0.93 : 0.45) || s.pitch <= -0.29)) continue
        }
        closest = c
        range = d
      }
    }
    return closest
  }
  function action(s, floor) {
    if (stroke || s.seat || s.jump || s.swimming || s.wading || s.onIce) return
    const c = nearby(s, floor)
    if (c === nyusha) return c
    if (c && !inShop(s.x, s.z, true) && !inSunShop(s.x, s.z) && !inTicketOffice(s.x, s.z) && !inGrocer(s.x, s.z) && !shopAt(s.x, s.z) && !inStairs(s.x, s.z)) return c
  }
  function pet(s, floor, treat) {
    const cat = action(s, floor)
    if (!cat) return false
    stroke = { cat, t: 0, x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch, treat, wait: treat ? eating : 0 }
    return true
  }
  function step(s, dt, friends = []) {
    const active = !!stroke
    if (stroke) {
      stroke.t += dt
      if (stroke.t >= duration + stroke.wait || !outNow(stroke.cat, s) || s.mode !== 'walk' || s.jump || s.target ||
          distance(s, stroke) > 0.22 || Math.abs(wrap(s.yaw - stroke.yaw)) > 0.22 ||
          Math.abs(s.pitch - stroke.pitch) > 0.2) stroke = null
    }
    let redraw = active
    closeMotion = false
    // Release routes before picking new ones. Only cats on this walk
    // can make a neighbour turn back, even at a shared starting point.
    roaming.length = 0
    for (const c of spots) {
      if (outNow(c, s)) roaming.push(c)
      else if (c.leave()) c.y = terrain(c.x, c.z) + c.lift
    }
    for (const c of all) {
      c.friend = stroke?.cat === c ? null : friends.find(p => all[p.pet] === c) ?? null
      const fond = c.fond ?? 0
      c.fond = Math.max(0, Math.min(1, fond + (c.friend ? 1.7 : -2.4) * dt))
      if (c.fond !== fond || c.friend) redraw ||= distance(s, c) <= sight
    }
    // While friends are about, their cats walk on whatever this player does.
    const here = s.mode === 'walk' && !s.target, people = here ? [s, ...friends] : friends
    if (!people.length) return active
    for (const c of roaming) {
      const moving = c.move(people, dt, stroke?.cat === c || !!c.friend, roaming)
      if (!here && moving) c.y = terrain(c.x, c.z) + c.lift
      if (!here) continue
      if (moving) {
        c.y = terrain(c.x, c.z) + c.lift
        const range = distance(s, c)
        if (range <= sight + 1) redraw = true
        if (range < 8 && (s.x - c.x) * Math.sin(s.yaw) + (s.z - c.z) * Math.cos(s.yaw) > -0.5)
          closeMotion = true
      }
    }
    return redraw
  }
  // What the host tells friends, and what they make of it. A cat out of sight
  // may turn up in its new place at once.
  const news = () => writeCats(roaming.map(c => c.told()).filter(Boolean))
  function hear(list, s, all) {
    for (const cat of list) {
      const c = spots[cat[0]]
      if (!c) continue
      const unseen = s.mode !== 'walk' || distance(s, c) > sight || (s.x - c.x) * Math.sin(s.yaw) + (s.z - c.z) * Math.cos(s.yaw) < -1
      if (stroke?.cat !== c && c.follow(cat, all || unseen)) c.y = terrain(c.x, c.z) + c.lift
    }
  }
  function status(s, floor) {
    const target = action(s, floor)
    const c = stroke && outNow(stroke.cat, s) ? stroke.cat : target || nearby(s)
    return c ? { name: c.name, coat: c.coat, x: c.x, z: c.z, distance: distance(s, c),
      y: c.y, walking: c.stride > 0.1 && !stroke, canPet: !!target, petting: stroke?.cat === c } : null
  }
  function place(c) {
    c.root = new T.Group()
    c.root.updateMatrixWorld = updateCatMatrices
    c.body = new T.Group()
    c.root.add(c.body)
    c.animate = catModel(c.body, c.coat, c.lighting.material)
    scene.add(c.root)
  }
  function reach(c) {
    c.hand = new T.Group()
    c.hand.animate = petModel(c.hand, c.lighting.material, c.lighting.heart)
    c.body.add(c.hand)
  }
  // A cat gets its model when it comes into sight, or in advance with the rest.
  function furnish() {
    for (const c of all) {
      if (!c.root) place(c)
      if (!c.hand) reach(c)
    }
    return all.map(c => c.root)
  }
  const vertical = new T.Vector3(0, 1, 0), up = new T.Vector3()
  function draw(s, time, camera, view, fov, reduced, aspect) {
    // Only build models in sight. Animate neighbours before a close-up
    // changes the camera, keeping the petted cat in focus throughout.
    for (const c of all) {
      const visible = s.mode === 'walk' && !s.target && outNow(c, s) && distance(s, c) < sight &&
        (c !== nyusha || (s.stairStep === flatStep && !!flatRoom(s.x, s.z)))
      if (c.root) c.root.visible = visible
      if (c.hand) c.hand.visible = false
      if (visible && stroke?.cat !== c) pose(c, s, time, camera, view, fov, reduced, aspect)
    }
    if (!stroke || !outNow(stroke.cat, s)) return fov
    return pose(stroke.cat, s, time, camera, view, fov, reduced, aspect)
  }
  function pose(c, s, time, camera, view, fov, reduced, aspect) {
    if (!c.root) place(c)
    c.root.position.set(c.x, c.y, c.z)
    // Sample across the paws so even the church bank changes slope smoothly.
    const { x, z } = c
    up.set(terrain(x - 0.16, z) - terrain(x + 0.16, z), 0.32, terrain(x, z - 0.16) - terrain(x, z + 0.16))
    if (c !== nyusha) c.root.quaternion.setFromUnitVectors(vertical, up.normalize())
    c.lighting.update(c, s)
    c.root.visible = true
    const d = distance(s, c)
    const mine = stroke?.cat === c, friend = !mine && c.friend, t = mine ? stroke.t : 0, late = mine ? Math.max(0, t - stroke.wait) : 0, treat = mine && stroke.treat
    if (friend) c.toward = Math.atan2(friend.x - c.x, friend.z - c.z)
    const facing = !mine && c.fond ? c.toward : d < 0.33 ? s.yaw : Math.atan2(s.x - c.x, s.z - c.z)
    const focus = t ? (reduced ? 1 : smooth(t, 0, 0.64) * (1 - smooth(late, 2.42, duration))) : mine ? 0 : smooth(c.fond ?? 0, 0, 1)
    const rub = t ? smooth(late, 0.48, 0.81) * (1 - smooth(late, 2.14, 2.48)) : mine ? 0 : smooth(c.fond ?? 0, .6, 1)
    const offer = treat ? smooth(t, 0.3, 0.72) * (1 - smooth(t, 1.62, 2)) : 0, eaten = smooth(t, 0.92, 1.56)
    const phase = (t ? late - 0.78 : time) * 8
    const rise = smooth(c.rise, 0, 1)
    const attention = (1 - smooth(d, 3, 7)) * (1 - focus) * (1 - 0.85 * rise)
    const turn = c === nyusha ? T.MathUtils.clamp(wrap(facing - c.heading), -0.62, 0.62) * attention
      : c.gaze * (1 - focus)
    c.body.rotation.y = c.heading + wrap(facing - c.heading) * focus
    // The head goes down to the hand, with small nods as it chews.
    const nod = offer && !reduced ? offer * (0.1 + 0.035 * Math.sin(17 * t)) : 0
    const tilt = Math.min(0.53, Math.atan2(camera.y - c.y - 0.39, d))
    c.animate(time, turn, tilt * attention + 0.19 * focus - 0.11 * rise - nod, rub, phase,
      rise, c.stride * rise, c.cycle, c.forward, c.bend)
    if (!t) return fov

    // Move only the rendered camera. Walking, jumping or looking away
    // immediately releases the view without changing position or heading.
    if (!c.hand) reach(c)
    c.hand.visible = true
    c.hand.animate(rub, phase, late / duration, offer, treat, eaten)
    point.set(c.x + Math.sin(facing) * 0.8, c.y + 0.695, c.z + Math.cos(facing) * 0.8)
    camera.lerp(point, focus)
    view.lerp(point.set(c.x, c.y + 0.303, c.z), focus)
    // Keep the ears, whiskers and heart in frame on portrait phones.
    const portrait = 2 * T.MathUtils.radToDeg(Math.atan(0.324 / aspect))
    return T.MathUtils.lerp(fov, Math.max(56, portrait), focus)
  }
  return {
    materials: all.flatMap(({ lighting }) => [lighting.material, lighting.heart]),
    locations: s => (s ? spots.filter(c => outNow(c, s)) : roaming).map(({ name, x, z }) => ({ name, x, z })),
    action, step, pet, status, draw, furnish, news, hear,
    // Which one is being stroked, and where its head is, for friends.
    get stroked() { return stroke ? all.indexOf(stroke.cat) : null },
    at: i => all[i] && { x: all[i].x, y: all[i].y + .36, z: all[i].z },
    get petting() { return !!stroke },
    get closeMotion() { return closeMotion },
  }
}
