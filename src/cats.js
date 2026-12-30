import * as T from 'three'
import { raining } from './conditions.js'
import { inRange } from './disturbance.js'
import { stepwise } from './frameBudget.js'
import { birchSprig, catLighting, catModel, petModel, strideLength, trotLength, turnRadius } from './catModel.js'
import { acts, angling, carry, recognition, regularMeals, sprigTrust, comfort, companions, dash, doze, fright, give, groom, interest, irritated, keen, lie, napSites, natures, nuzzle, offered, pastime, sees, sit, solitude, springs, stalk, startled, stretch, stretching, wash, welcome } from './catNature.js'
import { boxTime } from './catCarton.js'
import { offerLasers } from './catLaser.js'
import { signalRange, signalTime } from './catSignal.js'
import { catCall, cries, cryKinds, mouthAt } from './catVoice.js'
import { catPaths, distancesFrom, junctions } from './catPaths.js'
import { animalFloor, driftFar } from './snowDepth.js'
import { pathLift } from './footpaths.js'
import { inShop } from './marketPlan.js'
import { inSunShop } from './sunPlan.js'
import { inStairs, flatRoom, stairPoint, stairBay, halfWidth, rise } from './stairPlan.js'
import { flatStep, flatDepth } from './flatPlan.js'
import { story } from './gameMode.js'
import { inTicketOffice } from './ticketPlan.js'
import { shopAt } from './openShops.js'
import { foldInside } from './foldRoomPlan.js'
import { inGrocer } from './grocerPlan.js'
import { aboard } from './stationPlan.js'
import { chance, offPath, writeCats } from './sharedCats.js'
import { oldSet } from './litterPlan.js'
import { above, hiders, inView, noticed } from './hiders.js'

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

// Two familiar faces take a second walk on the church lane at dusk.
// Keep their original numbers in the phone and on a shared walk.
const dusk = {
  Iskra: { site: 'kennelLane', surface: 'gravel', lift: .067, yaw: .2 },
  Luchik: { site: 'kennelVerge', surface: 'grass', lift: 0, yaw: 1.6 },
}
export function outNow({ when, name }, s) {
  if (!when) return true
  if (s.timeOfDay === 'evening' && dusk[name]) return true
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
export const albumCats = [...cats, houseCat, ...visitors, ...hiders]
// Seconds of petting. A treat is eaten out of the hand first.
const duration = 3, eating = 1.5
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const distance = (s, cat) => Math.hypot(s.x - cat.x, s.z - cat.z)

const inCarton = (c, box) => box && Math.abs(c.x - box.x) < .48 && Math.abs(c.z - box.z) < .32
const pawsAt = c => c.y + (c.snowLift || 0)
const sight = 42
const lifts = { sand: 0.092, paving: 0.083, gravel: 0.067, asphalt: 0.082, grass: 0 }
const indoors = (x, z) => inShop(x, z, true) || inSunShop(x, z) || inTicketOffice(x, z) || inGrocer(x, z) || !!shopAt(x, z) || inStairs(x, z)
const { clamp, damp, lerp } = T.MathUtils
// How near a visiting cat sits down, and when it gets up to come after you.
const besides = 1.02, behind = 1.95
const crumb = 0.45, trot = 3
// How far from the place that the host tells its cat may really be.
const rounded = 0.08
// Seconds a running cat sticks to a turn, whoever is around it.
const resolve = 4

// Average speed over this frame when braking at 2 m/s² to stop at the
// destination. Limit the actual stride as well as the desired speed: damping
// alone leaves most of a stride to take after reaching the last centimetre.
const braking = (left, dt) => dt && left <= dt * dt ? left / dt : 2 * Math.sqrt(left) - dt

const upset = act => act === dash || act === irritated || act === startled
const bristling = 2.4

// What every cat has in common: its poses, its character and its voice.
function living(c, roll) {
  Object.assign(c, { nature: { ...natures[c.name] }, act: sit, said: 0, cry: null, hush: 1 + 4 * roll(), news: false, groom: 0, nuzzle: 0, duck: 0, dip: 0,
    lie: 0, sleep: 0, wash: 0, beat: 0, stretch: 0, tail: 0, bristle: 0, mouth: 0, run: 0, crouch: 0, wiggle: 0, up: 0, mood: 0, pace: 0 })
  c.become = act => {
    if (act === c.act) return
    c.act = act
    c.news = true
  }
  c.utter = said => {
    c.said = said
    if (!cryKinds[said % 10]) return
    c.cry = { ...catCall(c.nature, said), t: 0 }
    if (c.act === irritated) c.cry.kind = 'hiss'
    c.spoke = true
  }
  // Let a sudden fright interrupt even a greeting, a nap or a wash. Send
  // the hiss as a meow with the new pose so older pages can play it too.
  c.startle = act => {
    c.become(act)
    c.cry = null
    c.spoke = false
    c.hush = 6
    if (act === irritated) c.utter(10 * ((Math.floor(c.said / 10) + 1) % 100) + cryKinds.indexOf('meow'))
  }
  c.say = (kind, hush = 16) => {
    // Not in its sleep, nor with a paw in its mouth, nor with a bird in view.
    if (c.act === carry || c.act === give || c.act === groom || c.act === nuzzle || c.hush > 0 || c.cry || c.sleep > .3 || c.wash > .1 || c.act === wash || c.act === stalk) return
    c.utter(10 * ((Math.floor(c.said / 10) + 1) % 100) + cryKinds.indexOf(kind))
    c.hush = hush * (.8 + .5 * roll())
    c.news = true
  }
  // Ease one part of the pose along, and tell whether anybody could see it.
  function ease(part, goal, rate, dt) {
    const from = c[part], next = damp(from, goal, rate, dt)
    c[part] = Math.abs(next - goal) < .004 ? goal : next
    return Math.abs(c[part] - from) > .0004
  }
  c.pose = (dt, { rest = 0, speed = 0, petting, wiggle = 0, up = 0, dip = 0 }) => {
    c.hush = Math.max(0, c.hush - dt)
    c.pace = speed
    c.sprig = (c.act === carry || c.act === give && c.giving < .48) && !petting
    if (c.cry) {
      c.cry.t += dt
      if (c.cry.t > 1.2 * cries[c.cry.kind].seconds / c.cry.pitch) c.cry = null
    }
    const tense = upset(c.act)
    const calm = rest && !petting && speed < .05, down = calm && c.rise < .2 && (c.act === lie || c.act === doze)
    if (!c.wash) c.beat = 0
    else c.beat += dt
    const moving = [
      ease('lie', down ? 1 : 0, down ? 2.6 : 3.4, dt),
      ease('sleep', down && c.act === doze && c.lie > .9 ? 1 : 0, c.act === doze ? 1.3 : 4, dt),
      ease('groom', calm && c.act === groom && c.rise < .1 ? 1 : 0, 6, dt),
      ease('nuzzle', calm && c.act === nuzzle && c.rise < .1 ? 1 : 0, 6, dt),
      ease('wash', calm && c.act === wash && c.rise < .1 ? 1 : 0, 5, dt),
      ease('stretch', calm && c.act === stretch && c.rise > .9 && rest > .6 ? 1 : 0, 4.2, dt),
      ease('bristle', tense ? 1 : 0, tense ? 14 : 5, dt),
      ease('tail', petting ? 0 : tense ? -1 : c.mood, 4, dt),
      ease('mouth', c.cry ? mouthAt(c.cry.kind, c.cry.t, c.cry.pitch, c.cry.voice) : 0, 40, dt),
      ease('run', smooth(speed, 1.05, 2.3), 7, dt),
      ease('dip', dip, 9, dt),
      ease('duck', c.low ? 1 : 0, 10, dt),
      ease('crouch', dip || (c.low ? 1 - c.lie : c.act === stalk && !petting ? 1 - .6 * smooth(speed, .5, 1.6) : 0), 5, dt),
      ease('wiggle', wiggle, 9, dt),
      ease('up', petting ? 0 : up, 6, dt),
    ]
    return moving.includes(true) || c.groom > 0 || c.wash > 0 || !!c.cry || c.bristle > 0
  }
  return c
}

// Cats notice how somebody moves: how fast, which way, and for how long they
// have been standing still.
function onlookers() {
  const known = new Map()
  return (people, me, dt) => {
    const name = p => p === me ? 'me' : p.slot
    for (const key of known.keys()) if (!people.some(p => name(p) === key)) known.delete(key)
    return people.map(p => {
      const key = name(p)
      let k = known.get(key)
      if (!k) known.set(key, k = { id: key, x: p.x, z: p.z, vx: 0, vz: 0, still: 0, cats: new Map() })
      const dx = p.x - k.x, dz = p.z - k.z
      // Nobody covers so much ground on foot.
      k.gone = Math.hypot(dx, dz) > 3 + 12 * dt
      if (k.gone) k.vx = k.vz = k.still = 0
      else if (dt > 0) {
        k.vx = damp(k.vx, dx / dt, 6, dt)
        k.vz = damp(k.vz, dz / dt, 6, dt)
      }
      k.speed = Math.hypot(k.vx, k.vz)
      k.still = k.speed < .9 ? k.still + dt : 0
      k.p = p
      k.mine = p === me
      k.x = p.x
      k.z = p.z
      k.yaw = p.yaw
      return k
    })
  }
}

function roamingCat(original, index, exits, roads, given, links, terrain, land) {
  const offset = new T.Vector3()
  const pace = 0.76 + (index * 0.07) % 0.18
  const phase = index * 2.4
  let home = original, start = home.site || home.name
  let territory = distancesFrom(exits, start)
  // What only the host decides needs no dice that everybody shares.
  const roll = given ?? Math.random
  const c = living({ ...home, lighting: catLighting(), move, leave, told, follow: hear, petted, rememberPet, standing }, roll)
  let link, direction, along, remaining, rest, close, speed, yawRate
  // Friends on one walk count along, so their cats choose the same way.
  let choices = Math.floor(1e6 * Math.random()), haste = 0, next
  const random = given ?? (() => chance(index * 7919 + choices++))
  // Off the path: a visit to somebody, or the place that the host has told.
  let visit = null, led = null, over = 0, level = 0, sampled = null, spy = roll()
  let shy = 0, scared = 0, met = 0, sated = 0, regard = null, chaser = null, sky = {}
  // How long a running cat still keeps to the way it has turned.
  let firm = 0
  let listening, nextWhistle, lookForRest, storm = false, usedBox = false, giftWait = 0, nextMeal = 1, lastDish
  reset()
  const walk = dusk[c.name]
  if (walk) {
    const [x, z] = junctions[walk.site], evening = { ...walk, x, z }
    c.schedule = s => {
      const place = s.timeOfDay === 'evening' ? evening : original
      if (home === place) return
      if (link) link.users--
      link = null
      home = place
      start = home.site
      territory = distancesFrom(exits, start)
      reset()
      standing()
      c.news = true
      return true
    }
  }

  function reset() {
    Object.assign(c, { x: home.x, z: home.z, surface: home.surface, lift: home.lift,
      heading: home.yaw, rise: 0, stride: 0, cycle: 0, forward: 0, bend: 0, gaze: 0,
      act: sit, lie: 0, sleep: 0, wash: 0, groom: 0, nuzzle: 0, stretch: 0, tail: 0, bristle: 0, run: 0, crouch: 0, wiggle: 0, up: 0, mood: 0, pace: 0, cry: null, mouth: 0, away: false })
    speed = yawRate = over = level = 0
    remaining = 14 + index * 1.6
    rest = 1.8 + (index % 4) * 0.35
    close = false
    visit = led = sampled = regard = null
    shy = 1 + 3 * roll()
    scared = met = 0
    listening = null
    nextWhistle = 0
    lookForRest = 3 + index * .47
    c.low = null
    c.snowLift = undefined
    c.duck = c.dip = 0
    c.sprig = false
    c.giving = 0
    sated = 12 + 40 * roll()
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
  const destination = () => direction > 0 ? link.to : link.from
  const atHome = site => cats.some(cat => cat.name === site)
  const favourite = site => napSites[c.name] === site && sky.season !== 3 &&
    sky.weather && !raining(sky.weather) && sky.weather !== 'snow'
  const outside = site => territory.get(site) > 85 &&
    territory.get(direction > 0 ? link.from : link.to) < territory.get(site)
  // Carry a stride through a gentle bend. At a fork, a sharp turn or a
  // resting place, slow enough to plant the paws before changing direction.
  function through() {
    const site = destination(), routes = exits.get(site)
    if (atHome(site) || favourite(site) || outside(site) || routes.length !== 2) return false
    const onward = routes[0] === link ? routes[1] : routes[0]
    if (onward.users) return false
    const forward = onward.from === site
    onward.path.getTangentAt(forward ? 0 : 1, offset)
    return (offset.x * Math.sin(c.heading) + offset.z * Math.cos(c.heading)) * (forward ? 1 : -1) > .65
  }
  function arrive(lead) {
    const site = destination()
    const open = exits.get(site).filter(edge => !edge.users)
    link.users--
    // After a long ramble prefer the fork back towards the home patch.
    // Use the usual shared roll so a guest takes the same turn.
    const choice = open.length ? random() : 0
    let picked = open.length ? open[Math.floor(choice * open.length)] : link
    const homeward = territory.get(site)
    if (c.act !== dash && homeward > 85 && choice < smooth(homeward, 85, 190)) {
      const cost = edge => edge.length + territory.get(edge.from === site ? edge.to : edge.from)
      for (const edge of open) if (cost(edge) < cost(picked)) picked = edge
      // The way back can also be the one we came by. Only turn back
      // at a junction where the cat has already slowed down.
      if ((open.length > 1 || outside(site)) && !link.users && cost(link) < cost(picked)) picked = link
    }
    const returning = picked === link
    follow(next && exits.get(site).includes(next) ? next : picked, site)
    next = null
    if (returning || atHome(site) || favourite(site)) {
      const seconds = 5 + random() * 9, more = 15 + random() * 22
      // Whoever has just been chased goes on around the corner.
      if (c.act !== dash) {
        remaining = more
        if (favourite(site) && link.users === 1) {
          rest = 14 + 26 * c.nature.lazy
          if (lead) {
            c.become(doze)
            c.news = true
          }
        } else settle(seconds, lead)
      }
    }
  }
  function settle(seconds, lead) {
    rest = seconds
    if (!lead) return
    const plan = pastime(c.nature, sky, roll)
    c.become(plan.act)
    if (plan.act !== sit) rest = plan.seconds
    c.news = true
  }

  function ground(step) {
    const road = roads?.underfoot(c.x, c.z)
    let lift
    // The stadium track and hospital forecourt have their own paving heights.
    if (distance(c, home) <= 2 || (!road && !c.away && link.surface === 'paving' && home.surface === 'paving')) {
      c.surface = home.surface
      lift = home.lift
    } else if (road) {
      c.surface = road.dirt ? 'gravel' : 'asphalt'
      // The concrete treads along the church approach stand above the path.
      if (road.stairs) lift = 0.185
      else if (road.width < 2) lift = road.dirt ? pathLift : 0.055
      else lift = road.width < 5 ? 0.07 : 0.087
    } else {
      c.surface = c.away ? 'grass' : !roads || link.surface === 'paving' || link.surface === 'sand' ? link.surface : 'grass'
      lift = lifts[c.surface]
    }
    c.lift = T.MathUtils.damp(c.lift, lift, 9, step)
  }
  // Away from its path a cat steps on whatever is drawn there: kerbs, steps,
  // paving or a bank of snow.
  function standing() {
    const base = terrain(c.x, c.z) + c.lift
    return c.y = over ? base + over : base
  }
  function footing(dt) {
    // Step down from a kerb even if the cat sits as soon as it gets back.
    if (!c.away) level = 0
    else if (!sampled || Math.hypot(c.x - sampled[0], c.z - sampled[1]) > .16) {
      const base = terrain(c.x, c.z) + c.lift, floor = land.level(c.x, c.z)
      // The walker's support here would be the roof of the car.
      const box = land.places?.carton
      const seen = inCarton(c, box) ? terrain(box.x, box.z) + box.lift : c.low?.floor ?? land.drawn?.(c.x, floor, c.z)
      // Ask again as long as the ground there is not known yet.
      sampled = land.drawn && seen === undefined ? null : [c.x, c.z]
      level = clamp((seen ?? Math.max(floor, base)) - base, -.4, .8)
    }
    const sinks = over !== level
    if (sinks) {
      const change = Math.abs(over - level) < .002 ? level - over : damp(over, level, 13, dt) - over
      over += clamp(change, -2.4 * dt, 2.4 * dt)
    }
    return sinks
  }

  // Where it is on its way, for friends on the same walk.
  function told() {
    if (!link) return
    const whole = v => Math.max(0, Math.round(10 * v))
    return [index, links.indexOf(link), +(direction > 0), whole(along), whole(rest), whole(remaining), choices, c.act, c.said,
      ...(c.away ? [offPath + Math.round(10 * c.x), offPath + Math.round(10 * c.z)] : [])]
  }
  // Go where the host's cat goes. A small lead or lag is walked off; `jump`
  // allows it to turn up somewhere else, which nobody should see happen.
  function hear([, at, way, a, wait, left, count, act = c.act, said = c.said, px, pz], jump, first) {
    const edge = links[at]
    if (!edge) return
    const there = Math.min(a / 10, edge.length), still = wait / 10, far = left / 10
    visit = null
    c.act = act < acts.length ? act : sit
    if (said !== c.said) {
      // Whatever was said before somebody joined is over.
      if (first) c.said = said
      else c.utter(said)
    }
    choices = count
    haste = 0
    next = null
    if (px != null || c.away) {
      // The host's cat has left its path, or is on its way back to it.
      if (edge !== link) {
        if (link) link.users--
        link = edge
        link.users++
      }
      direction = way ? 1 : -1
      along = there
      remaining = Math.max(.01, far)
      if (px != null) led = { x: (px - offPath) / 10, z: (pz - offPath) / 10, still }
      else {
        link.path.getPointAt(along / link.length, offset)
        led = { x: offset.x, z: offset.z, still, home: true }
      }
      c.away = true
      rest = still
      const lag = Math.hypot(led.x - c.x, led.z - c.z)
      // A stream of late packets is never permission to teleport in view.
      if (!jump || lag < .3) return
      const home = led.home
      Object.assign(c, { x: led.x, z: led.z })
      speed = 0
      sampled = null
      if (home) {
        rejoin()
        over = level = 0
      }
      ground(10)
      if (c.away) {
        footing(10)
        over = level
      }
      return true
    }
    if (!link && !jump) follow(exits.get(start)[0], start)
    const same = edge === link && Math.abs(there - along) < .5
    if (jump && !same) {
      // Nobody is looking.
    } else if (edge === link) {
      direction = way ? 1 : -1
      const behind = (there - along) * direction
      // If it has stopped, cover the whole gap along the curve, including
      // retracing our steps when we overshot. Otherwise adjust the pace.
      if ((still && Math.abs(behind) > .3) || behind < -4) {
        if (behind < 0) direction *= -1
        rest = 0
        remaining = Math.abs(behind)
        haste = .35
      } else {
        rest = still
        remaining = Math.max(.01, far + behind)
        haste = clamp(.3 * behind, -.35, .35)
      }
      return
    } else if (link) {
      // One of the two has just turned the corner.
      const ends = way ? edge.from : edge.to
      if (link.to === ends || link.from === ends) {
        direction = link.to === ends ? 1 : -1
        next = edge
        rest = 0
        remaining = (direction > 0 ? link.length - along : along) + 1
        haste = .35
      }
      // If the report is from the previous street or an unrelated route,
      // keep walking until they agree or we are out of sight.
      return
    }
    if (link) link.users--
    link = edge
    link.users++
    direction = way ? 1 : -1
    along = there
    rest = still
    remaining = Math.max(.01, far)
    over = level = speed = 0
    link.path.getPointAt(along / link.length, offset)
    c.x = offset.x
    c.z = offset.z
    link.path.getTangentAt(along / link.length, offset).multiplyScalar(direction)
    c.heading = Math.atan2(offset.x, offset.z)
    ground(10)
    return true
  }
  function rejoin() {
    visit = led = sampled = null
    c.away = false
    if (c.act === carry) c.become(sit)
    c.sprig = false
    c.mood = 0
    c.news = true
  }

  // A straight way over open ground, without steps, walls or water in it.
  function clear([x, z], [u, v], playing = false) {
    const far = Math.hypot(u - x, v - z), parts = Math.max(1, Math.ceil(far / (playing ? .18 : .3)))
    let before = land.level(x, z)
    for (let i = playing ? 0 : 1; i <= parts; i++) {
      const a = x + (u - x) * i / parts, b = z + (v - z) * i / parts, y = land.level(a, b)
      if (playing && (!Number.isFinite(y) || indoors(a, b) || foldInside(a, b) || aboard(a, b) || land.iced?.(a, b) ||
          land.thawed?.(a, b) || land.places?.low?.(a, b))) return false
      // The edge of the ice is a small hop.
      if (Math.abs(y - before) > (land.iced?.(a, b) ? .3 : .2) || !land.open(a, b)) return false
      before = y
    }
    return true
  }
  // Up to somebody's feet, where there may be a bench or a wall behind them.
  const within = (k, gap = besides) => {
    const d = Math.max(.01, distance(k, c)), f = Math.max(0, d - gap) / d
    return [c.x + (k.x - c.x) * f, c.z + (k.z - c.z) * f]
  }
  // On their feet and under the open sky. Out on the ice only an angler is
  // worth the cold paws.
  function reachable({ p, mine, x, z, gone }) {
    if (gone || p.swimming || p.climbing || p.onShoulders || p.target || indoors(x, z) || aboard(x, z)) return false
    return mine ? p.mode === 'walk' && !p.wading && (!p.onIce || angling(p) || !!offered(p)) && !land.aloft?.() : !p.roof && !p.upper && !(p.depth > .03)
  }

  function willing(k) {
    return !!land.open && reachable(k) && !k.p.hid && k.p.busy !== 'away' &&
      !c.alarm && !c.pending && !c.stroked && !c.friend && !scared && !listening &&
      !led && !regard && !c.low && !c.sleep && !c.lie && !c.wash && !c.groom && !c.nuzzle && !c.stretch
  }
  // Only the host offers a spot, to a free street cat on the same stretch
  // of open ground. Remember each turn so it can retrace the whole game.
  c.playing = k => visit?.phase === 'laser' && visit.player === k
  c.chase = k => {
    if (!willing(k) || (!c.playing(k) && (visit || c.act !== sit))) return false
    const mark = k.dot, here = [c.x, c.z]
    if (!clear(here, [mark.x, mark.z], true)) return false
    const track = visit?.track ?? []
    if (!track.length || Math.hypot(track.at(-1)[0] - c.x, track.at(-1)[1] - c.z) > .1) track.push(here)
    const windup = c.act === stalk ? visit.windup : .4
    visit = { phase: 'laser', player: k, mark, track, windup, sniff: 0, left: mark.grade === 2 ? 8 : 3 }
    c.away = c.news = true
    c.mood = 0
    sampled = null
    rest = haste = 0
    c.become(stalk)
    return true
  }

  function call(k, seconds) {
    visit = { k, left: seconds, way: [], track: [[c.x, c.z]], phase: 'with', near: distance(k, c) < behind, beside: 0, begged: 0, asked: 0, plays: 7 + 8 * roll() }
    if (!visit.near) visit.way.push([k.x, k.z])
    c.away = true
    c.mood = 1
    regard = null
    rest = 0
    haste = 0
    sampled = null
    c.become(sit)
    c.news = true
  }
  // A familiar signal is a definite invitation, unlike the ordinary whistle.
  // Check the whole line, even the last metre where a wall might divide them.
  c.canSignal = (k, grade) => {
    const range = signalRange(grade)
    // A friendly cat can start coming over on its own while the player
    // opens the album. Only that same walker's visit can become a call.
    const free = !visit || (visit.phase === 'with' && visit.k.p === k.p && !visit.signal)
    return free && c.act === sit && range > 0 && distance(k, c) <= range &&
      !k.p.onIce && !k.p.jump && !k.p.jumping && willing(k) && clear([c.x, c.z], [k.x, k.z], true)
  }
  c.answerSignal = (k, grade) => {
    if (visit) visit.left = Math.max(visit.left, signalTime(grade))
    else call(k, signalTime(grade))
    visit.signal = grade
    c.hush = 0
    c.say('trill', 12)
  }
  // Had enough. It sits and looks after them for a moment before it goes home.
  function part(pause = 2.4 + 3.4 * roll(), hurry = false) {
    const back = visit.track.reverse()
    // Occasionally bring a fallen sprig back to the spot where the cat
    // left its route. The sprig is scenery and takes nothing from a bag.
    if (land.places && !visit.box && !visit.meal && visit.left <= 0 && (visit.phase === 'rest' || visit.phase === 'with') &&
        !hurry && !c.low && sky.weather === 'clear' && sky.season !== 3 && c.surface === 'grass' &&
        Math.hypot(c.x - back.at(-1)[0], c.z - back.at(-1)[1]) > 1 && roll() < .52) {
      visit.pick = true
      pause = Math.max(2.5, pause)
    }
    Object.assign(visit, { phase: 'home', way: back, pause, hurry, look: 1 })
    if (visit.k) shy = solitude(towards(visit.k), roll)
    c.mood = hurry ? -1 : 0
    c.become(sit)
    c.news = true
  }
  // The walker's own history survives a reload. Guests keep their own
  // impressions for this walk, never inherited by a newcomer in the same slot.
  function towards(k) {
    if (!k) return c.nature
    let known = k.cats.get(c.name)
    if (!known) {
      const trust = k.mine ? land.trust?.get(c.name) ?? 0 : 0
      k.cats.set(c.name, known = { trust, bold: clamp(c.nature.bold + trust / 100, 0, 1) })
    }
    return known
  }
  function remember(k, change) {
    if (!k) return
    const known = towards(k)
    known.trust = clamp(known.trust + change, -80, 80)
    known.bold = clamp(c.nature.bold + known.trust / 100, 0, 1)
    if (k.mine) land.trust?.set(c.name, known.trust)
  }
  // Somebody has stroked it, or fed it. Even a shy one remembers that.
  function rememberPet(k, treat) {
    remember(k, treat ? 22 : 7)
    if (treat && k?.mine && !c.low && !land.iced?.(c.x, c.z)) {
      land.trust?.feed?.(c.name, c.x, c.z, sky.timeOfDay)
      nextMeal = 160
    }
  }
  function petted(k, treat) {
    rememberPet(k, treat)
    scared = shy = 0
    if (!land.open || !k || led) return
    if (roll() < .35 + .5 * c.nature.chatty) {
      c.hush = 0
      c.say('trill', 12)
    }
    if (visit && visit.phase !== 'with' && visit.phase !== 'home') part()
    const more = interest(towards(k), roll) * (treat ? 1.5 : .8)
    if (visit?.phase === 'with') visit.left = Math.max(visit.left, more)
    else if (visit) {
      visit.track = [visit.way.at(-1) ?? [c.x, c.z], ...visit.way.slice(0, -1).reverse(), [c.x, c.z]]
      Object.assign(visit, { k, left: more, way: [], phase: 'with', near: true, beside: 0, asked: 1, plays: 9, mark: null })
      c.mood = 1
    } else if (towards(k).bold > .3 && reachable(k)) {
      call(k, more)
      visit.asked = 1
    }
  }

  // If there is no street leading away from a bang, make a short dash
  // over clear ground. Remember how to get back even mid-visit or mid-hunt.
  function escape(from) {
    if (!land.open) return false
    const away = Math.atan2(c.x - from.x, c.z - from.z), here = [c.x, c.z]
    for (const length of [7, 3]) for (const turn of [0, .8, -.8, 1.4, -1.4]) {
      const to = [c.x + length * Math.sin(away + turn), c.z + length * Math.cos(away + turn)]
      if (!clear(here, to)) continue
      const track = visit?.phase === 'home' ? visit.way.slice().reverse() : visit?.track ?? []
      track.push(here)
      visit = { phase: 'flee', track, to, from }
      c.away = true
      return true
    }
    return false
  }

  function bolt(from) {
    scared = 14
    regard = null
    chaser = from
    link.path.getTangentAt(along / link.length, offset).multiplyScalar(direction)
    const reverse = offset.x * (c.x - from.x) + offset.z * (c.z - from.z) < 0
    const room = (reverse ? -direction : direction) > 0 ? link.length - along : along
    if (from.kind === 'blast' && (visit || room < 3) && escape(from)) {
      rest = 0
      chaser = null
    } else if (visit) {
      if (visit.phase !== 'home') part(0, true)
      else Object.assign(visit, { pause: 0, hurry: true })
      c.mood = -1
      if (from.kind !== 'blast') return
    } else {
      if (reverse && (!firm || from.kind === 'blast')) {
        direction *= -1
        firm = resolve
      }
      rest = 0
      remaining = 7 + 5 * roll()
    }
    c.become(dash)
    c.news = true
  }

  function react(event) {
    if (event.kind === 'blast') {
      c.startle(dash)
      bolt(event)
      return
    }
    // Break off a hunt or a visit, hiss once and watch the landing spot.
    if (visit) {
      if (visit.phase !== 'home') part(bristling)
      visit.pause = bristling
      visit.eyes = event
    } else regard = { cat: event, left: bristling }
    rest = bristling
    scared = 6
    c.startle(irritated)
  }

  // First turn to the whistle, then answer in the pause after it.
  // Remember the walker, not just a point they may have left by then.
  c.listen = k => {
    if (nextWhistle || scared || upset(c.act) || visit && !c.visits(k) && visit.phase !== 'rest' || !reachable(k)) return
    nextWhistle = 12
    listening = { k, wait: .85 + .5 * roll() }
    if (!visit) c.greet(k, 2.5)
    else if (visit.phase === 'rest' && !c.low) c.become(sit)
  }

  // What the cat makes of the people and the other cats around it.
  function think(people, others, petting, dt, hushed) {
    shy = Math.max(0, shy - dt)
    scared = Math.max(0, scared - dt)
    met = Math.max(0, met - dt)
    sated = Math.max(0, sated - dt)
    nextWhistle = Math.max(0, nextWhistle - dt)
    giftWait = Math.max(0, giftWait - dt)
    nextMeal = Math.max(0, nextMeal - dt)
    const say = (kind, hush) => { if (!hushed()) c.say(kind, hush) }
    const thunder = sky.weather === 'thunderstorm' && !!land.places && !!land.open
    if (thunder && !storm) lookForRest = .12 * index
    storm = thunder
    if (petting || scared || upset(c.act) || storm) listening = null
    if (petting) return
    for (const k of people) {
      const d = distance(k, c)
      if (k.speed < 5.4 || d > fright(towards(k)) || scared > 9 || indoors(k.x, k.z)) continue
      // Only somebody coming this way.
      if ((k.vx * (c.x - k.x) + k.vz * (c.z - k.z)) / k.speed < .35 * d) continue
      bolt(k)
    }
    const near = people.reduce((a, b) => distance(b, c) < distance(a, c) ? b : a), d = distance(near, c)
    if (storm && !upset(c.act)) {
      // Leave a nap or a visit by the same safe way in. Search again
      // from the path, with the cats staggered across several frames.
      if (visit) {
        if (!visit.wet && visit.phase !== 'home' && visit.phase !== 'flee') part(0, true)
      } else if ((lookForRest -= dt) <= 0) {
        lookForRest = 3 + 3 * roll()
        rest = 0
        regard = null
        c.become(sit)
        seekRest(true, others)
      }
      return
    }
    // Steps beside a sleeper wake it, but it need not get up.
    if (c.act === doze && c.lie > .5 && (d < 1.9 || (d < 4.2 && near.speed > 1.5))) c.become(lie)
    if (listening) {
      const { k } = listening
      if (!people.includes(k) || scared || !reachable(k) || distance(k, c) > 16) listening = null
      else {
        if ((listening.wait -= dt) > 0) return
        listening = null
        const friendly = towards(k).bold >= .5 || k.p.crouch > .5 || offered(k.p)
        if (friendly && (!visit || visit.phase === 'rest' && !c.low) && land.open && shy < 5 && k.still > .6 && distance(k, c) < 13 &&
            !others.some(o => o !== c && o.visits(k)) && clear([c.x, c.z], within(k))) {
          const track = visit?.track
          call(k, interest(towards(k), roll))
          if (track) visit.track = [...track, ...visit.track]
        }
        if (friendly && !hushed() && !c.cry) {
          c.hush = 0
          c.say(c.nature.chatty > .6 ? 'trill' : 'mew', 12)
        }
        return
      }
    }
    if (c.act === nuzzle) {
      if (regard?.cat.act === groom) return
      c.become(sit)
      rest = .7
    }
    if (visit) return
    if (scared || !land.open || c.act === dash) return

    // The shopping neighbour leaves a bite for her own street cat. Check
    // the route only once per helping and keep it out of the walker's trust.
    const dish = land.dish
    if (dish && dish !== lastDish && dish.for === c.name && !dish.gone && !upset(c.act)) {
      lastDish = dish
      if (!raining(sky.weather) && distance(c, dish) < 12 && !land.thawed?.(dish.x, dish.z) &&
          clear([c.x, c.z], [dish.x, dish.z])) {
        visit = { phase: 'supper', dish, to: within(dish, .34), track: [[c.x, c.z]], left: 2.7 }
        c.away = c.news = true
        c.mood = 1
        regard = sampled = null
        rest = haste = 0
        c.become(sit)
        say('trill', 9)
        return
      }
    }

    // Two meals at the same bench are a habit. Leave the path only
    // when the spot is within reach and the whole route is still open.
    if (!nextMeal && !regard && c.act === sit && !raining(sky.weather)) {
      nextMeal = 5
      const meal = land.trust?.meal?.(c.name)
      if (meal?.count >= regularMeals && meal.when === sky.timeOfDay && distance(meal, c) < 20 &&
          land.trust.get(c.name) > 0 && !land.thawed?.(meal.x, meal.z) &&
          !others.some(o => o !== c && distance(o, meal) < 1) && clear([c.x, c.z], [meal.x, meal.z])) {
        nextMeal = 210
        visit = { phase: 'rest', meal, to: [meal.x, meal.z], track: [[c.x, c.z]], left: 20 + 8 * meal.count }
        c.away = c.news = true
        c.mood = .75
        sampled = null
        haste = 0
        return
      }
    }

    for (const k of people) {
      const food = !!offered(k.p) || angling(k.p), far = distance(k, c)
      if (far > 20 || (shy && !(food && shy < 40))) continue
      const known = towards(k)
      // Familiar footsteps carry across a yard. Wait for the walker to
      // slow down, and check the whole approach before calling out.
      const greeted = known.trust >= recognition && far > 5 && k.speed < 2 && c.act === sit &&
        !raining(sky.weather) && !regard && far <= 14 + known.trust * .075
      const w = greeted ? { reach: 20, rate: 1.6 } : welcome(known, { still: k.still, crouch: k.p.crouch > .5, food })
      if (!w || far > w.reach || roll() > w.rate * dt || !reachable(k)) continue
      const company = others.filter(o => o !== c && o.visits(k)).length
      if (company > (food ? 2 : 1) || !clear([c.x, c.z], within(k))) continue
      call(k, interest(known, roll))
      if (greeted) {
        visit.recognised = true
        if (known.trust >= sprigTrust && !giftWait && !food && sky.season !== 3 && sky.weather === 'clear' &&
            (c.surface === 'grass' || c.surface === 'gravel') && roll() < .34) {
          visit.pickUp = 1.3
          giftWait = 180
        } else {
          c.hush = 0
          say('trill')
        }
      } else if (roll() < .3 + .7 * c.nature.chatty) say(offered(k.p) ? 'plea' : roll() < .55 ? 'trill' : 'mew')
      return
    }
    const box = land.places?.carton
    if (box && !usedBox && c.name === 'Ryzhik' && boxTime(sky) && d > 2.6 && !rest && !regard &&
        c.x < box.x - .9 && distance(c, box) < 2 && Math.abs(c.z - box.z) < .3 &&
        !others.some(o => o !== c && distance(o, box) < 1) && clear([c.x, c.z], [box.x, box.z])) {
      usedBox = true
      visit = { phase: 'rest', box, to: [box.x, box.z], peek: { x: c.x, z: c.z }, track: [[c.x, c.z]], left: 48 }
      c.away = c.news = true
      sampled = null
      haste = 0
      return
    }
    // A sparrow on the ground is worth a try. Looking out for one twice a second is enough.
    if (land.prey && !sated && c.act === sit && (spy -= dt) < 0) {
      spy = .5
      const bird = roll() < .5 * keen(c.nature) && land.prey(c.x, c.z, sees)
      if (bird && distance(bird, c) > springs && clear([c.x, c.z], [bird.x, bird.z])) return hunt(bird)
    }
    // Two cats that see each other stop and stare, as cats do.
    if (!met && !rest) {
      const other = others.find(o => o !== c && !o.away && !o.friend && !o.alarm && !upset(o.act) && o.act !== nuzzle && o.lie < .1 && distance(o, c) < 8)
      if (other && !clear([c.x, c.z], [other.x, other.z])) met = 6
      else if (other) {
        const gap = distance(other, c)
        // Friends meet on the lane at dusk. Elsewhere an occasional pair
        // gets close enough for one to wash the other's forehead.
        if (gap > .75 && gap < 6.5 && !raining(sky.weather) && !other.stroked &&
            (companions(c.name, other.name) || roll() < .24)) {
          met = 80
          other.greet(c, 22)
          visit = { phase: 'groom', other, track: [[c.x, c.z]], left: 16, together: 0 }
          c.away = c.news = true
          regard = null
          rest = haste = 0
          sampled = null
          c.become(sit)
          return
        }
        const seconds = 3.5 + 4 * roll()
        for (const [one, two] of [[c, other], [other, c]]) one.greet(two, seconds + 1.5 * roll())
        if (companions(c.name, other.name) || roll() < .5) say('trill')
        return
      }
    }
    // Look just a few times per minute, staggered across the neighbourhood.
    // A cat on its way to a person, a bird or another cat never detours.
    if (land.places && !regard && c.act === sit && !rest && (lookForRest -= dt) <= 0) {
      const wet = raining(sky.weather)
      lookForRest = wet ? 6 + 4 * roll() : 18 + 19 * roll()
      if (wet || sky.weather === 'clear' && sky.season !== 3 && (sky.timeOfDay === 'morning' || sky.timeOfDay === 'daytime') &&
          roll() < .15 + .5 * c.nature.lazy) {
        if (seekRest(wet, others)) return
      }
    }
    // Now and then a cat has something to say to nobody in particular.
    if (d < 26 && c.act !== doze && roll() < c.nature.chatty / 150 * dt) say(roll() < .7 ? 'meow' : 'mew', 45)
  }
  function seekRest(wet, others) {
    const spot = land.places.find(c, wet, to =>
      !indoors(...to) && !land.iced?.(...to) && !land.thawed?.(...to) &&
      !others.some(o => o !== c && Math.hypot(o.x - to[0], o.z - to[1]) < 1) &&
      clear([c.x, c.z], to))
    if (spot) {
      visit = { phase: 'rest', wet, ...spot, track: [[c.x, c.z]], left: wet ? 24 + 32 * roll() : 12 + 22 * c.nature.lazy }
      c.away = c.news = true
      sampled = null
      haste = 0
      return true
    }
  }
  c.visits = k => visit?.phase === 'with' && (k ? visit.k === k : visit.k.mine)
  c.watching = other => regard?.cat === other && !visit && !c.friend && !c.stroked && !upset(c.act)
  c.greet = (other, seconds) => {
    met = 80
    regard = { cat: other, left: seconds }
    rest = seconds
    c.become(sit)
    c.news = true
  }

  // With somebody: sit down beside them, beg, wash, and come along when they go.
  function keepCompany(others, dt, petting, hushed) {
    const v = visit, { k } = v, d = distance(k, c), say = (kind, hush) => { if (!hushed()) c.say(kind, hush) }
    // Nobody walks away from a piece of sausage in a hurry.
    v.left -= petting ? 0 : offered(k.p) || angling(k.p) ? .4 * dt : dt
    const reach = v.signal ? signalRange(v.signal) : v.recognised ? 22 : 14
    if (!petting && (v.left <= 0 || d > reach || v.track.length > 170 || !reachable(k))) {
      const lost = v.left > 0 || d > behind
      part()
      if (lost && roll() < .5 * c.nature.chatty) say('meow')
      return
    }
    // Where they have walked, a cat can walk too. A jump over a fence is another matter.
    const last = v.way.at(-1) ?? [c.x, c.z], gone = Math.hypot(k.x - last[0], k.z - last[1])
    if (!v.near && gone > crumb && !(k.p.jump > .05) && !k.p.jumping) {
      if (Math.abs(land.level(k.x, k.z) - land.level(...last)) > .5 ||
          (v.signal || gone > 3 * crumb) && !clear(last, [k.x, k.z], !!v.signal)) return part()
      v.way.push([k.x, k.z])
    }
    // Two cats at the same feet leave room for each other.
    const crowded = d < 2.4 && others.some(o => o !== c && distance(o, c) < .62 && distance(o, k) < d)
    if (v.near ? d > behind : d < besides || crowded) {
      v.near = !v.near
      v.beside = 0
      if (v.near) v.way.length = 0
      else {
        v.way.push([k.x, k.z])
        c.become(sit)
        rest = 0
      }
      c.news = true
    }
    if (petting || offered(k.p)) {
      v.pickUp = 0
      if (c.act === carry || c.act === give) c.become(sit)
    }
    if (!v.near) return
    v.recognised = false
    if (c.act === carry) c.become(give)
    if (c.act === give) {
      if (c.giving < .9) return
      c.become(sit)
      c.hush = 0
      say('trill')
    }
    v.beside += dt
    if (petting) v.beside = v.asked = 0
    // Where somebody fishes through the ice, it sits down by the hole with them.
    if (!v.turned && v.beside > .5 && k.still > .8 && !petting && angling(k.p) && land.iced?.(k.x, k.z)) {
      v.turned = 1
      v.round = byHole(k)
    }
    // A friend is worth a turn round the legs before it sits down.
    if (!v.turned && v.beside > .5 && k.still > .8 && !petting) {
      v.turned = 1
      if (roll() < 1.15 * towards(k).bold - .15) v.round = around(k)
    }
    if (petting || k.speed > .7) v.round = null
    // Under their feet it is no place to sit.
    if (d < .5 && k.speed > .5 && !v.aside) {
      const a = Math.atan2(c.x - k.x, c.z - k.z)
      for (const turn of [0, .7, -.7, 1.4, -1.4]) {
        const to = [c.x + .75 * Math.sin(a + turn), c.z + .75 * Math.cos(a + turn)]
        if (clear([c.x, c.z], to)) { v.aside = to; break }
      }
    }
    if (offered(k.p) && v.begged < 4 && v.beside > 2.2 + 8 * v.begged) {
      v.begged++
      say('plea', 6)
    } else if (!v.asked && !c.hush && c.act === sit && v.beside > 4.5 + 4 * (1 - c.nature.chatty)) {
      v.asked++
      if (roll() < .25 + .75 * c.nature.chatty) say('meow')
    }
    if (c.act === sit && v.beside > v.plays && !offered(k.p)) {
      // Nothing happens, so it makes itself at home.
      v.plays = v.beside + 16 + 14 * roll()
      const plan = pastime(c.nature, sky, roll, 1.4 * comfort(sky))
      c.become(plan.act === doze ? lie : plan.act)
      v.until = v.beside + plan.seconds
    } else if (c.act !== sit && v.beside > v.until) c.become(sit)
  }

  // Once round somebody who stands still, the long way, to sit down in front of them. With a
  // wall behind them it goes past their legs and back instead.
  function around(k) {
    const from = Math.atan2(c.x - k.x, c.z - k.z), left = wrap((k.yaw ?? 0) + Math.PI - from)
    const along = turns => {
      const way = []
      let a = from
      turns.forEach((turn, n) => {
        const parts = Math.max(1, Math.ceil(Math.abs(turn) / .6)), end = n === turns.length - 1
        for (let i = n ? 1 : 0; i <= parts; i++) {
          const b = a + turn * i / parts, r = end && i === parts ? .95 : .5
          way.push([k.x + r * Math.sin(b), k.z + r * Math.cos(b)])
        }
        a += turn
      })
      return way.every((to, i) => clear(way[i - 1] ?? [c.x, c.z], to)) ? way : null
    }
    const side = roll() < .5 ? 1.35 : -1.35
    return along([left > 0 ? left - 2 * Math.PI : left + 2 * Math.PI]) ?? along([side, left - side]) ?? along([-side, left + side])
  }

  // To one side of the hole in front of somebody, round whatever they sit on.
  function byHole(k) {
    const from = Math.atan2(c.x - k.x, c.z - k.z), front = (k.p.seat?.yaw ?? k.p.seatYaw ?? k.yaw ?? 0) + Math.PI
    // On the left if it can, where neither the rod nor the arm hides it.
    for (const turn of [.65, -.65].map(side => wrap(front + side - from))) {
      const parts = Math.max(1, Math.ceil(Math.abs(turn) / .5)), way = Array.from({ length: parts }, (_, i) => {
        const a = from + turn * (i + 1) / parts
        return [k.x + 1.15 * Math.sin(a), k.z + 1.15 * Math.cos(a)]
      })
      if (way.every((to, i) => clear(way[i - 1] ?? [c.x, c.z], to))) return way
    }
    return null
  }

  // Off after a bird on the ground.
  function hunt(bird) {
    visit = { phase: 'hunt', bird, way: [], track: [[c.x, c.z]], left: 34, bout: .8, creeping: true, set: 0, look: 0, seen: [bird.x, bird.z] }
    c.away = true
    c.mood = 0
    regard = null
    rest = 0
    haste = 0
    sampled = null
    c.become(stalk)
    c.news = true
  }
  // Creep and freeze, and creep again. Then a wiggle and a spring, always too late.
  function sneak(dt, petting) {
    const v = visit, { bird } = v, d = distance(bird, c), sits = bird.mode === 'stand' && bird.alarm === undefined && !bird.gone
    v.left -= dt
    const last = v.track.at(-1)
    if (Math.hypot(last[0] - c.x, last[1] - c.z) > crumb) v.track.push([c.x, c.z])
    const over = eyes => {
      const before = shy
      part(eyes ? 3.5 + 3 * roll() : 1.2 + 1.5 * roll())
      // It bears nobody a grudge for that.
      shy = before
      sated = 70 + 110 * roll()
      visit.eyes = eyes
    }
    if (petting) return over(null)
    if (v.spring != null) {
      // It lands and comes to a halt before it looks up after the bird.
      const left = Math.hypot(v.leap[0] - c.x, v.leap[1] - c.z)
      if ((v.spring -= dt) <= 0 || left < .02) return over(bird)
      return [v.leap, trot, left]
    }
    if (!sits) return over(bird.gone ? null : bird)
    if (v.left < 0 || d > sees + 4) return over(null)
    // A hop to the side does not put it off any more.
    if (d < springs || (v.set && d < springs + .8)) {
      v.set += dt
      if (v.set < 1.25) return [[bird.x, bird.z], 0]
      const f = Math.max(0, d - .45) / d
      v.leap = [c.x + (bird.x - c.x) * f, c.z + (bird.z - c.z) * f]
      if (!clear([c.x, c.z], v.leap)) return over(bird)
      v.spring = 1.6
      return [v.leap, trot]
    }
    v.set = 0
    // The bird does not stand still either. Look again whether there is a way, and if there is
    // none, sit down and watch it.
    if ((v.look -= dt) < 0 || Math.hypot(v.seen[0] - bird.x, v.seen[1] - bird.z) > .5) {
      v.look = 1
      v.seen = [bird.x, bird.z]
      if (!clear([c.x, c.z], v.seen)) return over(bird)
    }
    if ((v.bout -= dt) < 0) {
      v.creeping = !v.creeping
      v.bout = v.creeping ? 1 + 1.4 * roll() : .5 + 1.1 * roll()
    }
    // Far off it only keeps low. The nearer it gets, the slower it goes.
    if (d > 5.5) return [v.seen, 1]
    // It freezes softly, over the last few centimetres.
    return [v.seen, v.creeping ? .26 + .07 * d : 0]
  }

  // Over open ground, from point to point. The caller says how fast at most.
  function roam(s, people, dt, petting, others, lead, hushed) {
    let to = null, want = 0, stop = Infinity
    if (visit?.phase === 'with' && lead) {
      const { k } = visit
      if (visit.signal && (!people.includes(k) || k.p.hid || k.p.busy === 'away' || sky.weather === 'thunderstorm')) part(0)
      else keepCompany(others, dt, petting, hushed)
    }
    let pose
    if (visit?.phase === 'laser') {
      const v = visit, { mark, player, track } = v
      const left = Math.max(0, distance(mark, c) - .25)
      if (!lead || petting || !people.includes(player) || !reachable(player) || player.p.hid ||
          player.p.busy === 'away' || player.dot !== mark ||
          track.length >= 96 || !land.open || sky.weather === 'thunderstorm') part(0)
      else if (left > .005) {
        const last = track.at(-1)
        if (Math.hypot(last[0] - c.x, last[1] - c.z) > crumb) track.push([c.x, c.z])
        const ready = (v.windup -= dt) <= 0
        return tread(mark, [mark.x, mark.z], ready ? trot : 0, dt, false, { wiggle: ready ? 0 : 1 }, left)
      } else if ((v.left -= dt) > 0) {
        // Nose down for a moment, then sit for a stroke or a new dot.
        rest = 1
        c.become(sit)
        c.mood = 1
        v.sniff += dt
        return tread(mark, null, 0, dt, false, { dip: v.sniff < .55 ? 1 : 0 }, 0)
      } else part(0)
    }
    if (visit?.phase === 'supper') {
      const v = visit, food = v.dish, far = Math.hypot(v.to[0] - c.x, v.to[1] - c.z)
      if (food.gone || petting || raining(sky.weather) || distance(s, c) < .8) part(.4)
      else if (far > 1e-6) return tread(food, v.to, 1.46, dt, false, null, far)
      else {
        v.left -= dt
        if (v.left < 1.5) food.eaten = true
        if (v.left <= 0) part(.8)
        else return tread(food, null, 0, dt, false, { dip: .84 + .16 * Math.cos(v.left * 11) })
      }
    }
    if (visit?.phase === 'rest') {
      const v = visit, target = v.entry ?? v.to
      const left = Math.hypot(target[0] - c.x, target[1] - c.z)
      const appropriate = v.box ? boxTime(sky) : v.meal ? v.meal.when === sky.timeOfDay && !raining(sky.weather) : v.wet ? raining(sky.weather) :
        sky.weather === 'clear' && sky.season !== 3 && (sky.timeOfDay === 'morning' || sky.timeOfDay === 'daytime')
      const sheltered = storm && v.wet
      if (v.meal && appropriate && !petting && reachable(s) && distance(c, s) < 7 &&
          (offered(s.p) || s.mine && s.still > 1.2) && clear([c.x, c.z], within(s))) {
        const track = v.track
        call(s, interest(towards(s), roll))
        visit.track = [...track, ...visit.track]
        if (!hushed()) c.say('trill')
      } else if (!appropriate || petting || !sheltered && (v.left <= 0 || distance(c, s) < 1.6 || offered(s.p ?? s) && distance(c, s) < 7)) {
        part(petting ? 0 : .45)
      } else if (left > 1e-6) {
        rest = 0
        return tread(s, target, sheltered ? 2.45 : v.wet ? 1.62 : .77, dt, false, null, left)
      } else if (v.entry) {
        v.peek = { x: v.entry[0], z: v.entry[1] }
        v.track.push(v.entry)
        v.entry = null
        return true
      } else {
        rest = 1
        v.left -= dt
        // Turn to face the opening before curling up inside.
        if (v.box && Math.cos(c.heading + Math.PI / 2) < .87) {
          rest = 0
          return tread(v.peek, null, 0, dt, false)
        }
        if (!listening) c.become(v.meal ? sit : v.wet ? lie : doze)
        return tread(v.meal ? s : v.peek ?? c, null, 0, dt, false)
      }
    }
    if (visit?.phase === 'groom') {
      const v = visit, { other } = v
      const gap = distance(c, other), left = Math.max(0, gap - .36)
      if (petting || !others.includes(other) || !other.watching(c) || (v.left -= dt) <= 0 || v.together > 5.6) {
        if (other.watching(c)) other.greet(c, 1)
        const before = shy
        part(.6)
        shy = before
      } else {
        // The resting cat turns to face the visitor. Slow down before
        // contact and tuck in the forepaws before starting to lick.
        if (left > .002) {
          rest = 0
          return tread(other, within(other, .36), .81, dt, false, null, left)
        }
        rest = 1
        if ((v.together += dt) > .55 && c.act !== groom) {
          c.become(groom)
          other.become(nuzzle)
        }
        return tread(other, null, 0, dt, false)
      }
    }
    if (visit?.phase === 'flee') {
      const { to, from } = visit, left = Math.hypot(to[0] - c.x, to[1] - c.z)
      if (left > 1e-7) return tread(s, to, trot, dt, false, null, left)
      part(4)
      visit.eyes = from
    }
    if (visit?.phase === 'hunt') {
      const go = sneak(dt, petting)
      if (visit.phase === 'hunt') {
        if (go) [to, want, stop = Infinity] = go
        s = visit.bird
        rest = 0
        pose = { wiggle: visit.set > .25 && visit.spring == null ? 1 : 0 }
        return tread(s, to, want, dt, petting, pose, stop)
      }
    }
    if (led) {
      if (c.act === groom) s = others.find(o => o.act === nuzzle && distance(c, o) < 1) ?? s
      const lag = Math.hypot(led.x - c.x, led.z - c.z)
      if (led.home && lag < 1e-7) {
        rest = led.still
        if (rest) speed = 0
        rejoin()
        return true
      }
      // Walk a little faster than the host's cat, never at the last moment.
      if (led.home || lag > (led.still ? .12 : .01)) {
        to = led.home ? [led.x, led.z] : steady(led.x - c.x, led.z - c.z)
        // Even a creeping cat keeps moving between decimetre reports.
        want = clamp(2.1 * lag, led.home ? 1.1 : 0, trot + .2)
        if (led.home && led.still) stop = lag
      }
      rest = to ? 0 : Math.max(rest, .3)
      c.mood = c.act === dash ? -1 : led.home || c.act === stalk ? 0 : 1
      // With eyes only for what is in front of it, wherever that may be on the host's page.
      if (c.act === stalk) s = { x: c.x + 3 * Math.sin(c.heading), z: c.z + 3 * Math.cos(c.heading) }
    } else if (visit.phase === 'home') {
      visit.pause = petting ? visit.pause : Math.max(0, visit.pause - dt)
      if (petting || scared || visit.hurry) {
        visit.pick = false
        if (c.act === carry) c.become(sit)
      }
      if (visit.pick && visit.pause > 0 && visit.pause < 1.65) {
        if (visit.pause < .58) c.become(carry)
        pose = { dip: visit.pause < 1.06 && visit.pause > .52 ? 1 : 0 }
      }
      if (!visit.pause && !petting) {
        if (c.act === irritated) c.become(sit)
        // Cut the corners that the walk with somebody has taken.
        if ((visit.look -= dt) < 0 && visit.way.length > 2) {
          visit.look = 1.6
          for (const i of [visit.way.length - 1, visit.way.length >> 1, visit.way.length >> 2]) {
            const p = visit.way[i]
            if (i > 1 && Math.hypot(p[0] - c.x, p[1] - c.z) < 12 && clear([c.x, c.z], p, !!(visit.mark || visit.signal))) {
              visit.way.splice(0, i)
              break
            }
          }
        }
        while (visit.way.length > 1 && Math.hypot(visit.way[0][0] - c.x, visit.way[0][1] - c.z) < .22) visit.way.shift()
        to = visit.way[0]
        if (Math.hypot(to[0] - c.x, to[1] - c.z) < 1e-7) {
          c.x = to[0]
          c.z = to[1]
          if (c.act === carry) {
            rest = 1
            visit.setDown = (visit.setDown ?? 0) + dt
            if (visit.setDown < .7) return tread(c, null, 0, dt, false, { dip: 1 })
          }
          rest = .6
          if (c.act === dash) c.become(sit)
          rejoin()
          return true
        }
        want = visit.hurry ? 2.4 : 1.05
        if (visit.way.length === 1) stop = Math.hypot(to[0] - c.x, to[1] - c.z)
      }
      rest = to ? 0 : 1
      if (rest && visit.eyes && !petting) {
        // Gone, and out of reach.
        const { eyes } = visit
        s = eyes
        pose = { up: clamp(Math.atan2((eyes.y ?? c.y) - c.y - .3, Math.max(.6, distance(eyes, c))), 0, .75) * (1 - smooth(distance(eyes, c), 9, 14)) }
      }
    } else {
      const { k, way } = visit, d = distance(k, c)
      if (visit.pickUp > 0) {
        rest = 1
        visit.pickUp -= dt
        if (visit.pickUp < .45) c.become(carry)
        return tread(s, null, 0, dt, petting, { dip: visit.pickUp < .93 && visit.pickUp > .4 ? 1 : 0 })
      }
      while (way.length > 1 && Math.hypot(way[0][0] - c.x, way[0][1] - c.z) < .22) visit.track.push(way.shift())
      if (visit.aside) {
        to = visit.aside
        want = 1.3
        stop = Math.hypot(to[0] - c.x, to[1] - c.z)
        if (stop < .002) to = visit.aside = null
      } else if (visit.near && visit.round) {
        const round = visit.round, [next] = round
        if (Math.hypot(next[0] - c.x, next[1] - c.z) < (round.length > 1 ? .16 : .002)) round.shift()
        if (!round.length) visit.round = null
        else {
          to = round[0]
          want = .66
          if (round.length === 1) stop = Math.hypot(to[0] - c.x, to[1] - c.z)
        }
      } else if (!visit.near) {
        to = way[0]
        // Straight up to the feet, but not into them.
        if (way.length === 1) {
          stop = Math.max(0, d - besides + .001)
          const f = stop / Math.max(.01, d)
          to = [c.x + (k.x - c.x) * f, c.z + (k.z - c.z) * f]
        }
        want = Math.min(trot, .5 + .8 * Math.max(0, d - besides), Math.max(.95, 1.25 * k.speed + .4 * (d - 1.6)))
      }
      if (petting) to = null
      rest = to ? 0 : 1
    }
    return tread(s, to, petting ? 0 : want, dt, petting, pose, stop)
  }
  // Friends hear where a cat is to the nearest decimetre. Going to each of those points
  // in turn would take it from side to side. It keeps to its line while that may still be
  // right, and otherwise turns just as far as it has to.
  function steady(dx, dz) {
    const sin = Math.sin(c.heading), cos = Math.cos(c.heading), ahead = dx * sin + dz * cos, side = dx * cos - dz * sin
    const on = ahead < 0 ? Math.min(0, ahead + rounded) : ahead, off = Math.sign(side) * Math.max(0, Math.abs(side) - rounded)
    return Math.hypot(on, off) > .01 ? [c.x + on * sin + off * cos, c.z + on * cos - off * sin] : null
  }
  function tread(s, to, want, dt, petting, more, stop = Infinity) {
    const d = distance(s, c), facing = d < .33 ? s.yaw ?? c.heading : Math.atan2(s.x - c.x, s.z - c.z), look = wrap(facing - c.heading)
    const dx = to ? to[0] - c.x : 0, dz = to ? to[1] - c.z : 0, far = Math.hypot(dx, dz)
    // Seated, it shuffles round once somebody has gone behind its back.
    const turn = far > 1e-7 ? wrap(Math.atan2(dx, dz) - c.heading) : petting || visit?.phase === 'supper' || visit?.box && visit.phase === 'rest' || c.low && rest || (d < 6 && Math.abs(look) > 1 && c.lie < .1 && !c.wash) ? look : 0
    const wasUp = c.rise > 0
    // Flat on the ground, but on its feet.
    const low = (c.act === stalk || c.act === carry || c.act === give || visit?.pickUp > 0 || visit?.pick && visit.pause < 1.65) && !petting
    c.rise = clamp(c.rise + dt * (rest && !low && (speed < .08 || petting) ? -2.3 : c.lie < .25 ? 1.95 : 0), 0, 1)
    const rate = petting ? 8 : rest ? 2.4 : 5.5 * smooth(c.rise, .05, .61)
    yawRate = damp(yawRate, clamp(turn * 7, -rate, rate), 14, dt)
    const pivot = Math.sign(yawRate) * Math.min(Math.abs(yawRate * dt), Math.abs(turn))
    c.heading += pivot
    const watch = clamp(look, -.62, .62) * (1 - smooth(d, 6, 12)) * (1 - smooth(Math.abs(look), 1.65, 2.8))
    const gaze = rest || low ? watch : .45 * watch + .55 * clamp(turn, -.56, .56), glancing = Math.abs(c.gaze - gaze) > .002
    c.gaze = damp(c.gaze, gaze, 9, dt)
    const target = rest ? 0 : want * smooth(c.rise, .34, .95) * (1 - smooth(Math.abs(turn), .4, 1.5)) * (1 - smooth(c.lie, 0, .3))
    speed = petting ? 0 : Math.min(braking(stop, dt), damp(speed, target, rest ? 12 : 7, dt))
    if (rest && speed < .025) speed = 0
    // It goes where its nose points, round a bend instead of sideways across it, and takes a
    // last step when it stops. Only the end of the way leads straight to the very place.
    let step = 0
    if (to ? far > 0 && speed > 0 : speed > .15) {
      const go = Math.min(to ? far : Infinity, speed * dt), nose = to ? smooth(far, .05, .35) : 1
      let mx = go * Math.sin(c.heading) * nose, mz = go * Math.cos(c.heading) * nose
      if (nose && Math.abs(turn) > .2 && land.open && !land.open(c.x + mx * .2 / go, c.z + mz * .2 / go)) mx = mz = 0
      if (to) {
        mx += dx / far * go * (1 - nose)
        mz += dz / far * go * (1 - nose)
      }
      step = Math.hypot(mx, mz)
      // A turn can bow out of the checked line, and a new obstacle can
      // appear mid-chase. Also check the actual stride on the way home.
      if (step > 0 && (visit?.mark || visit?.signal) && !clear([c.x, c.z], [c.x + mx, c.z + mz], true)) {
        speed = step = 0
        if (visit.phase !== 'home') part(0)
      }
      if (step > 0) {
        c.x += mx
        c.z += mz
        ground(step)
      }
    }
    steps(step, rest && !turn ? 0 : pivot * turnRadius, dt)
    // The shared give pose also tells friends when the sprig leaves the mouth.
    if (c.act === give && !petting) {
      c.giving += dt
      more = { dip: c.giving < .57 ? 1 : 0 }
      if (c.giving >= .48 && c.giving - dt < .48) {
        const x = c.x + .34 * Math.sin(c.heading), z = c.z + .34 * Math.cos(c.heading)
        c.gift = { x, z, y: Math.max(land.level(x, z), c.y) + .022, yaw: c.heading, left: 60 }
      }
    } else c.giving = 0
    const sinks = footing(dt), posed = c.pose(dt, { rest, speed, petting, ...more })
    return posed || sinks || petting || wasUp || c.rise > 0 || glancing || Math.abs(pivot) > .001
  }
  // The paws keep up with the ground, and take longer strides at a trot.
  function steps(step, arc, dt) {
    const travel = Math.hypot(step, arc)
    if (travel > 0) {
      c.cycle = (c.cycle + travel / lerp(strideLength, trotLength, c.run)) % 1
      c.forward = T.MathUtils.damp(c.forward, step / travel, 16, dt)
      c.bend = T.MathUtils.damp(c.bend, arc / travel, 16, dt)
    }
    c.stride = T.MathUtils.damp(c.stride, smooth(travel, 0, dt * 0.42), 13, dt)
  }

  function move(people, dt, petting, others, { lead = true, now = {}, hushed = () => false } = {}) {
    // The nearest of the people about, or whoever is stroking it.
    const s = c.friend ?? people.reduce((a, b) => distance(b, c) < distance(a, c) ? b : a)
    sky = now
    if (usedBox && !boxTime(sky)) usedBox = false
    c.low = c.away && land.places?.low(c.x, c.z)
    if (!link) {
      const routes = exits.get(start)
      follow(routes.find(edge => !edge.users) || routes[0], start)
    }
    // Whoever has just taken over the walk also takes over the cats.
    if (lead && led) {
      visit = { phase: 'home', way: [[c.x, c.z], [led.x, led.z]], track: [], pause: 0, look: 1 }
      link.path.getPointAt(along / link.length, offset)
      visit.way.push([offset.x, offset.z])
      led = null
    }
    if (c.alarm) {
      // A distant bang startles everyone, but only a close hit has a culprit.
      if (c.alarm.by != null && distance(c, c.alarm) < 1.25) remember(people.find(k => k.id === c.alarm.by), -26)
      react(c.alarm)
    }
    if (lead) think(people, others, petting, dt, hushed)
    else if (c.act === nuzzle) {
      const cat = others.find(o => o.act === groom && distance(c, o) < 1)
      if (cat) regard = { cat, left: .4 }
    }
    // The ice has gone from under it, so it is back in its own street.
    if (visit && land.thawed?.(c.x, c.z)) {
      ;[c.x, c.z] = visit.phase === 'home' ? visit.way.at(-1) : visit.track[0]
      rejoin()
      ground(10)
      return true
    }
    if (visit || led) return roam(visit?.phase === 'with' ? visit.k : s, people, dt, petting, others, lead, hushed)
    const d = distance(s, c)
    const facing = d < 0.33 ? s.yaw : Math.atan2(s.x - c.x, s.z - c.z)
    const running = c.act === dash
    firm = running ? Math.max(0, firm - dt) : 0
    // Give a new visitor time to pet the cat, then carry on even if
    // they stand still watching. Don't walk through their feet.
    if (d < 1.94 && !close && !running) {
      close = true
      rest = Math.max(rest, 2.4)
    } else if (d > 2.6) close = false
    link.path.getTangentAt(along / link.length, offset).multiplyScalar(direction)
    const aheadOfCat = o => (o.x - c.x) * offset.x + (o.z - c.z) * offset.z > 0.02
    // A runner circles a cat faster than it can turn. If it changed its mind each
    // time, it would only swing to and fro on the spot. It slips past them instead.
    const blocked = !firm && aheadOfCat(s)
    if ((d < 0.68 && blocked) ||
        !firm && others.some(o => o !== c && o !== regard?.cat && distance(c, o) < 0.75 && aheadOfCat(o))) {
      direction *= -1
      offset.negate()
      speed = 0
      if (running) firm = resolve
      else {
        remaining = 10 + random() * 15
        rest = Math.max(rest, 2.4)
      }
    }
    if (petting) c.become(sit)
    const rested = rest > 0
    rest = petting ? 3.5 : Math.max(0, rest - dt)
    if (rested && !rest && c.act !== sit) {
      // After lying down for long enough, a good stretch comes first.
      if (c.act === lie || c.act === doze) {
        rest = stretching
        c.act = stretch
      } else if (!running) c.become(sit)
    }
    if (regard && ((regard.left -= dt) < 0 || petting)) regard = null
    c.mood = running ? -1 : regard ? .8 : 0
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
    const eyed = regard && wrap(Math.atan2(regard.cat.x - c.x, regard.cat.z - c.z) - c.heading)
    const turn = rest ? (petting ? look : eyed ?? 0) : wrap(tangent + curve * 0.28 - c.heading)
    const wasUp = c.rise > 0
    // It turns to what it looks at before it sits down.
    const stopping = rest && (speed < 0.08 || petting) && c.act !== stretch && !(eyed != null && Math.abs(eyed) > .3 && (c.act === sit || c.act === irritated) && !petting)
    c.rise = T.MathUtils.clamp(c.rise + dt * (stopping ? -2.3 : c.lie < .25 ? 1.95 : 0), 0, 1)
    const rate = petting ? 8 : 3.7 * smooth(c.rise, 0.05, 0.61)
    yawRate = T.MathUtils.damp(yawRate, T.MathUtils.clamp(turn * 7, -rate, rate), 14, dt)
    const pivot = Math.sign(yawRate) * Math.min(Math.abs(yawRate * dt), Math.abs(turn))
    c.heading += pivot
    const watch = eyed != null ? clamp(eyed, -.62, .62) : T.MathUtils.clamp(look, -0.62, 0.62) * (1 - smooth(d, 5, 11)) *
      (1 - smooth(Math.abs(look), 1.65, 2.8)) * (1 - c.sleep)
    const lead_ = T.MathUtils.clamp(turn + curve * 0.53, -0.56, 0.56)
    const gaze = rest ? watch : 0.17 * watch + 0.83 * lead_
    const glancing = Math.abs(c.gaze - gaze) > 0.002
    c.gaze = T.MathUtils.damp(c.gaze, gaze, 9, dt)

    // Ease up from a sit, slow before a corner or a planned stop and
    // take a gentler pace near a visitor. Never coast into a petting pose.
    const cruise = running ? trot : storm ? 1.42 : T.MathUtils.lerp(0.61, pace, smooth(d, 1.5, 3.4))
    const rhythm = 1 + 0.055 * Math.sin(1.37 * along + phase)
    const room = Math.min(remaining, ahead + (running ? .5 : 0.01), blocked ? Math.max(0, d - 0.63) : Infinity)
    const target = rest ? 0 : Math.min(Math.sqrt(4 * room),
      cruise * (1 + haste) * rhythm * smooth(c.rise, 0.34, 0.95) * (1 - smooth(Math.abs(turn), 0.24, 1.04))) * (1 - smooth(c.lie, 0, .3))
    speed = petting ? 0 : T.MathUtils.damp(speed, target, rest ? 12 : 8, dt)
    if (rest && speed < 0.025) speed = 0
    const stop = ahead < .6 && !running && !through() ? Math.min(ahead, remaining) : remaining
    speed = Math.min(speed, braking(stop, dt))
    let step = Math.min(ahead, remaining, speed * dt)
    along += direction * step
    remaining -= step
    // Spend the rest of this frame on the next street. Clipping a stride
    // to the junction made the paws and the body pause for a single frame.
    if (ahead - step < 1e-7 && remaining >= 1e-7 && !rest) {
      arrive(lead)
      if (rest) speed = 0
      else {
        const extra = Math.min(remaining, speed * dt - step)
        along += direction * extra
        remaining -= extra
        step += extra
      }
    }
    steps(step, rest ? 0 : pivot * turnRadius, dt)
    if (step > 0) {
      link.path.getPointAt(along / link.length, offset)
      c.x = offset.x
      c.z = offset.z
      ground(step)
      if (remaining < 1e-7) {
        speed = 0
        remaining = 15 + random() * 22
        const seconds = 2.8 + random() * 5
        if (running) {
          // Far enough. It sits down and looks back at what that was.
          rest = 4 + seconds
          c.become(sit)
          if (chaser) regard = { cat: chaser, left: rest }
          chaser = null
        } else settle(seconds, lead)
      }
    }
    const sinks = footing(dt), posed = c.pose(dt, { rest, speed, petting })
    return sinks || posed || petting || wasUp || c.rise > 0 || glancing || Math.abs(pivot) > 0.001
  }
  return c
}

// The cat in the flat sleeps on the bed, washes there, and greets whoever
// comes in. She never leaves the room. Where nobody could lie down, `soft` is 0.
function homeCat(home, index, roll, soft = 1.2) {
  const c = living({ ...home, lighting: catLighting(), away: false }, roll)
  let rest = 6, company = 0
  c.told = () => [index, 0, 0, 0, Math.round(10 * rest), 0, 0, c.act, c.said]
  c.follow = ([, , , , wait, , , act = sit, said = c.said], first) => {
    c.act = act < acts.length ? act : sit
    rest = wait / 10
    if (said !== c.said) first ? c.said = said : c.utter(said)
  }
  // `guest` is whether anybody is in the room.
  c.move = (dt, petting, lead, guest) => {
    if (c.alarm) {
      c.startle(c.alarm.kind === 'blast' ? startled : irritated)
      rest = bristling
    }
    if (guest && !company && lead && roll() < .5 + c.nature.chatty) c.say(roll() < .6 ? 'trill' : 'mew')
    company = guest ? 20 : Math.max(0, company - dt)
    if (petting) c.become(sit)
    rest = petting ? 3 : Math.max(0, rest - dt)
    if (!rest) {
      const plan = pastime(c.nature, {}, roll, soft)
      rest = plan.seconds
      if (lead) c.become(plan.act)
    }
    return c.pose(dt, { rest: 1, petting })
  }
  c.petted = () => {
    c.hush = 0
    if (roll() < .5) c.say('trill')
  }
  return c
}

// How near somebody has to be before a hidden cat says anything.
const earshot = 14
// A hidden cat stays in its place. It calls quietly while somebody is about, which is
// how it is found, and once it has been stroked it keeps still for a while.
function hidingCat(home, index, roll, terrain) {
  const c = homeCat({ ...home, y: home.y ?? terrain(home.x, home.z) + home.up, stride: 0, cycle: 0, rise: 0 }, index, roll, home.lies ? 1.2 : 0)
  if (story() && c.name === 'Vintik') {
    // Keep the tail clear of the slider. The lid is level across the set.
    const [x, z] = oldSet.point(-.192, -.016)
    c.x = x
    c.z = z
    c.heading += .26
  }
  if (home.room) {
    c.lighting.material.userData.cabin = true
    c.lighting.material.emissive.setHex(0x110e0c)
  }
  const { move } = c
  c.move = (dt, petting, lead, near) => {
    if (near && lead && !petting && !c.hush) {
      if (c.act === doze) c.become(sit)
      c.say('mew', 24 - 10 * c.nature.chatty)
    }
    return move(dt, petting, lead, false)
  }
  c.petted = () => {
    c.hush = 0
    c.say('trill')
    c.hush = 75
  }
  return c
}

// A preloaded cat has dozens of moving parts. Its path continues in step(),
// but only a visible pose needs world matrices. Keep explicit scene updates
// (including a changed parent transform) and refresh the whole pose on return.
function updateCatMatrices(force) {
  if (this.visible || force) T.Group.prototype.updateMatrixWorld.call(this, force)
}

// `shy` is the chance that the hidden ones live by. It never changes what the others do.
export function neighbourhoodCats(scene, terrain, roads, random, shy = Math.random) {
  const exits = catPaths(cats), links = [...new Set([...exits.values()].flat())]
  // Without a map of what is open, the cats keep to their paths.
  const land = { open: null, level: terrain, drawn: null, aloft: null, prey: null, iced: null, thawed: null }
  const spots = [...cats, ...visitors].map((home, i) => {
    const c = roamingCat(home, i, exits, roads, random, links, terrain, land)
    c.standing()
    return c
  })
  const nyusha = homeCat(houseCat, spots.length, random ?? Math.random)
  nyusha.lighting.material.userData.cabin = true
  nyusha.lighting.material.emissive.setHex(0x110e0c)
  // They come last, because friends know every cat by its number.
  const hidden = hiders.map((home, i) => hidingCat(home, spots.length + 1 + i, shy, terrain))
  const all = [...spots, nyusha, ...hidden]
  const point = new T.Vector3()
  const watched = onlookers()
  // What the cats have just said, for whoever is there to hear it.
  const words = [], whistles = new Set(), signals = new Map()
  let stroke, closeMotion = false, about = false, silence = 0
  let bedside, bedsidePurr = false
  const hushed = () => silence > 0
  const roaming = spots.slice(0, cats.length)
  // Only the permanent street cats have a signal. Never look up a hidden
  // cat by name, even on a signal received from another walker.
  const streetCat = name => spots[cats.findIndex(c => c.name === name)]
  function nyushaState() {
    if (nyusha.pending || nyusha.alarm || upset(nyusha.act)) return 'upset'
    if (stroke?.cat === nyusha || nyusha.friend || nyusha.fond) return 'busy'
    if (nyusha.act === doze || nyusha.sleep > .1) return 'asleep'
    if (nyusha.act !== sit || nyusha.lie > .05 || nyusha.wash > .05) return 'resting'
    return 'ready'
  }
  function welcomes(g) {
    if (g?.stop !== 'cat' || !story() || distance(g, nyusha) > .9 || (g.act !== 'watch' && g.act !== 'stroke')) return false
    const state = nyushaState()
    // Sit up to meet her, but finish washing and sleep through a quiet visit.
    return state === 'ready' || g.act === 'watch' && state === 'resting' && (nyusha.act === lie || nyusha.act === sit)
  }
  function nearby(s, floor) {
    if (s.mode !== 'walk' || s.target) return
    let closest, range = sight
    const home = s.stairStep === flatStep && flatRoom(s.x, s.z) === 'nyusha'
    for (const c of all) {
      if (!c.hidden && home !== (c === nyusha) || !outNow(c, s)) continue
      const d = distance(s, c)
      if (d < range) {
        // Nobody is told about a hidden one before they look at it.
        if (c.hidden) {
          if (!floor || !noticed(s, c, floor(s.x, s.z))) continue
        } else if (floor) {
          if (d > 2 || Math.abs(floor(s.x, s.z) - c.y) > 0.55) continue
          const forward = (s.x - c.x) * Math.sin(s.yaw) + (s.z - c.z) * Math.cos(s.yaw)
          // Nyusha shares her bed. Looking along it offers the pillow instead.
          if (d >= 0.33 && (forward <= d * (home ? 0.93 : 0.45) || s.pitch <= -0.29)) continue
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
    if (c && (c.low || upset(c.act))) return
    if (c === nyusha || c?.hidden) return c
    if (c && !indoors(s.x, s.z)) return c
  }
  function pet(s, floor, treat) {
    const cat = action(s, floor)
    if (!cat) return false
    stroke = { cat, t: 0, x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch, treat, wait: treat ? eating : 0 }
    return true
  }
  // Friends receive the host's decision with the usual poses and calls.
  // A volley in one tick produces only one reaction, with the bang first.
  function disturb(event) {
    for (const c of all) {
      if (c.act === dash || c.act === startled || c.act === irritated && event.kind !== 'blast') continue
      if (inRange(c, event) && c.pending?.kind !== 'blast') c.pending = event
    }
  }
  // The trail checks the original paw height against bare ground. Keep that
  // and the shared route unchanged, lifting just the cat and the petting view.
  function snowPaws(c, s, dt) {
    const { snowDepth } = land, { x, z } = c
    const far = s.season === 3 && s.mode === 'walk' && !s.target ? distance(c, s) : Infinity
    if (far >= driftFar) {
      c.snowLift = undefined
      return false
    }
    let lift = 0
    if (!c.low && !inCarton(c, land.places?.carton) && !land.iced?.(x, z)) {
      const y = animalFloor(snowDepth, s, x, z, terrain(x, z), 'cat')
      if (y > c.y) lift = Math.min(y - c.y, snowDepth(x, z))
    }
    const was = c.snowLift ?? lift
    const to = Math.abs(was - lift) < .001 ? lift : damp(was, lift, 24, dt)
    c.snowLift = was + clamp(to - was, -2.4 * dt, 2.4 * dt)
    return c.snowLift !== was
  }
  function step(s, dt, friends = [], lead = true) {
    const active = !!stroke
    if (stroke && (lead && stroke.cat.pending || upset(stroke.cat.act))) stroke = null
    let content = null
    words.length = 0
    silence = Math.max(0, silence - dt)
    if (stroke) {
      stroke.t += dt
      if (stroke.t >= duration + stroke.wait) content = stroke
      if (stroke.t >= duration + stroke.wait || !outNow(stroke.cat, s) || s.mode !== 'walk' || s.jump || s.target ||
          distance(s, stroke) > 0.22 || Math.abs(wrap(s.yaw - stroke.yaw)) > 0.22 ||
          Math.abs(s.pitch - stroke.pitch) > 0.2) stroke = null
    }
    let redraw = active
    closeMotion = about = false
    // Release routes before picking new ones. Only cats on this walk
    // can make a neighbour turn back, even at a shared starting point.
    roaming.length = 0
    for (const c of spots) {
      if (outNow(c, s)) {
        if (c.schedule?.(s) && stroke?.cat === c) stroke = null
        roaming.push(c)
      }
      else if (c.leave()) c.standing()
    }
    const here = s.mode === 'walk' && !s.target, people = watched(here ? [s, ...friends] : friends, s, dt)
    if (content) {
      const me = people.find(k => k.mine)
      if (lead) content.cat.petted(me, !!content.treat)
      // Visitors remember their own completed encounters. Only the leader
      // chooses a response, a route or a call for the shared street cat.
      else content.cat.rememberPet?.(me, !!content.treat)
    }
    for (const c of all) {
      c.stroked = stroke?.cat === c
      c.alarm = lead && c.pending
      c.pending = null
      const busy = c.alarm || upset(c.act)
      c.friend = busy || stroke?.cat === c ? null : friends.find(p => all[p.pet] === c) ?? null
      if (c.fan != null && !busy && !c.friend && lead) c.petted(people.find(k => !k.mine && k.p.slot === c.fan))
      c.fan = c.friend?.slot
      const fond = c.fond ?? 0
      c.fond = Math.max(0, Math.min(1, fond + (c.friend ? 1.7 : -2.4) * dt))
      if (c.fond !== fond || c.friend) redraw ||= distance(s, c) <= sight
    }
    // Recheck the caller, the named cat and the route on the host's walk.
    if (signals.size) {
      if (lead && s.weather !== 'thunderstorm') for (const k of people) {
        const request = signals.get(k.id)
        if (!request || roaming.some(c => c !== request.cat && c.visits(k))) continue
        const { cat, grade } = request
        if (cat.canSignal(k, grade)) cat.answerSignal(k, grade)
      }
      signals.clear()
    }
    // The host picks just the closest street cat. The usual pose and
    // voice updates carry its answer, even to friends who heard the whistle.
    if (whistles.size) {
      if (lead) for (const k of people) if (whistles.has(k.id)) {
        let nearest, reach = 16
        for (const c of roaming) {
          const d = distance(k, c)
          if (d < reach) [nearest, reach] = [c, d]
        }
        if (nearest && !nearest.alarm && !nearest.friend && stroke?.cat !== nearest) nearest.listen(k)
      }
      whistles.clear()
    }
    if (lead && land.lasers && s.weather !== 'thunderstorm') offerLasers(people, roaming, land.lasers(), land.level)
    // While friends are about, their cats walk on whatever this player does.
    if (!people.length) {
      bedside = null
      bedsidePurr = false
      return active
    }
    // What a cat has just said, unless nobody here could hear it.
    const heard = c => {
      if (!c.spoke) return
      c.spoke = false
      silence = 3.2
      if (here && distance(s, c) < sight) words.push({ ...c.cry, x: c.x, z: c.z, inside: c === nyusha || c.room !== undefined })
    }
    for (const c of roaming) {
      if (here && distance(s, c) < sight) about = true
      if (c.gift && (c.gift.left -= dt) <= 0) {
        c.gift = null
        redraw = true
      }
      const moving = c.move(people, dt, stroke?.cat === c || !!c.friend, roaming, { lead, now: s, hushed })
      heard(c)
      if (moving) c.standing()
      const settling = land.snowDepth && snowPaws(c, s, dt)
      if (here && (moving || settling)) {
        const range = distance(s, c)
        if (range <= sight + 1) redraw = true
        if (range < 8 + 8 * c.run && (c.stride > .02 || c.rise % 1 || c.bristle > 0 || c.wiggle > .02) && (s.x - c.x) * Math.sin(s.yaw) + (s.z - c.z) * Math.cos(s.yaw) > -0.5)
          closeMotion = true
      }
    }
    const room = here && s.stairStep === flatStep && flatRoom(s.x, s.z)
    const guest = k => k.mine ? room === 'nyusha' : flatRoom(k.x, k.z) === 'nyusha' && Math.abs(k.p.y - nyusha.y) < 1.2
    const g = s.grandma
    const visit = welcomes(g) && (!!room || friends.some(p =>
      !p.hid && p.busy !== 'away' && Math.abs(p.y - nyusha.y) < 1.2 && flatRoom(p.x, p.z)))
    if (lead && visit && !bedside && !hushed()) nyusha.say('trill')
    bedside = visit ? g : null
    bedsidePurr = visit && g.act === 'stroke' && g.progress > .18 && g.progress < .82 &&
      !stroke && room === 'nyusha' && distance(s, nyusha) < 2.5
    const petting = stroke?.cat === nyusha || !!nyusha.friend || lead && visit
    if (nyusha.move(dt, petting, lead, people.some(guest)) && room) redraw = true
    about ||= !!room
    if (room) heard(nyusha)
    else nyusha.spoke = false
    const feet = here && land.level(s.x, s.z) + (s.jump || 0)
    const inWay = (c, k) => above(c, k.x, k.z, k.mine ? feet : k.p.y) === undefined
    for (const c of hidden) {
      // A drift can cover a low perch outside, such as the fireside log.
      if (c.room === undefined && land.snowDepth && snowPaws(c, s, dt)) redraw = true
      const near = people.filter(k => Math.hypot(k.x - c.x, k.z - c.z) < sight && !inWay(c, k))
      if (!near.length && !c.alarm && !upset(c.act)) continue
      const close = near.some(k => Math.hypot(k.x - c.x, k.z - c.z) < earshot), mine = near.some(k => k.mine)
      if (c.move(dt, stroke?.cat === c || !!c.friend, lead, close && !hushed()) && mine) redraw = true
      about ||= mine
      if (mine) heard(c)
      else c.spoke = false
    }
    return redraw
  }
  // What the host tells friends, and what they make of it. A cat out of sight
  // may turn up in its new place at once.
  function news(some) {
    // A visitor that sits still is where it was.
    const list = [...roaming, nyusha, ...hidden].filter(c => !some || c.news || c.away && Math.hypot(c.x - c.toldX, c.z - c.toldZ) > .05)
    for (const c of list) Object.assign(c, { news: false, toldX: c.x, toldZ: c.z })
    return writeCats(list.map(c => c.told()).filter(Boolean))
  }
  // The initial snapshot can span several messages. Give each cat one
  // starting place, even if more updates arrive while friends are joining.
  const introduced = new Set()
  function hear(list, s, joining) {
    if (!joining) introduced.clear()
    for (const cat of list) {
      const c = all[cat[0]]
      if (!c) continue
      const first = joining && !introduced.has(c)
      if (first) introduced.add(c)
      if (c === nyusha || c.hidden) {
        c.follow(cat, first)
        continue
      }
      c.schedule?.(s)
      const unseen = s.mode !== 'walk' || distance(s, c) > sight || (s.x - c.x) * Math.sin(s.yaw) + (s.z - c.z) * Math.cos(s.yaw) < -1
      if ((stroke?.cat !== c || upset(cat[7])) && c.follow(cat, first || unseen, first)) c.standing()
    }
  }
  function status(s, floor) {
    const target = action(s, floor)
    const c = stroke && outNow(stroke.cat, s) ? stroke.cat : target || nearby(s)
    return c ? { name: c.name, coat: c.coat, x: c.x, z: c.z, heading: c.heading, distance: distance(s, c),
      y: pawsAt(c), walking: c.stride > 0.1 && !stroke, doing: acts[c.act], visiting: !!c.away, canPet: !!target, petting: stroke?.cat === c } : null
  }
  function place(c) {
    c.root = new T.Group()
    c.root.userData.alive = true
    c.root.updateMatrixWorld = updateCatMatrices
    c.body = new T.Group()
    c.root.add(c.body)
    c.animate = catModel(c.body, c.coat, c.lighting.material, c.name)
    scene.add(c.root)
  }
  function reach(c) {
    c.hand = new T.Group()
    c.hand.animate = petModel(c.hand, c.lighting.material, c.lighting.heart)
    c.body.add(c.hand)
  }
  // A cat gets its model when it comes into sight, or in advance with the rest.
  const models = all.map(c => stepwise(function* () {
    if (!c.root) place(c)
    yield
    if (!c.hand) reach(c)
    return c.root
  }, { getWorldPosition: to => to.set(c.x, pawsAt(c), c.z) }))
  const furnish = () => models.map(make => make())
  const vertical = new T.Vector3(0, 1, 0), up = new T.Vector3(), slope = new T.Vector3()
  function draw(s, time, camera, view, fov, reduced, aspect, slot) {
    // Only build models in sight. Animate neighbours before a close-up
    // changes the camera, keeping the petted cat in focus throughout.
    for (const c of all) {
      if (c.gift && s.mode === 'walk' && !s.target && distance(c.gift, s) < 24) {
        const g = c.gift
        const twig = c.dropped ??= birchSprig(scene, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
        twig.name = 'gift from ' + c.name
        twig.visible = true
        twig.position.set(g.x, animalFloor(land.snowDepth, s, g.x, g.z, g.y - .022, 'twig') + .022, g.z)
        twig.rotation.set(-Math.PI / 2, g.yaw, 0, 'YXZ')
        twig.scale.setScalar(Math.min(1, g.left))
      } else if (c.dropped) c.dropped.visible = false
      const visible = s.mode === 'walk' && !s.target && outNow(c, s) && distance(s, c) < sight &&
        (c !== nyusha || (s.stairStep === flatStep && !!flatRoom(s.x, s.z))) &&
        (!c.hidden || inView(c, s, land.level(s.x, s.z)))
      if (c.root) c.root.visible = visible
      if (c.hand) c.hand.visible = false
      if (visible && stroke?.cat !== c) pose(c, s, time, camera, view, fov, reduced, aspect)
    }
    if (!stroke || !outNow(stroke.cat, s)) return fov
    return pose(stroke.cat, s, time, camera, view, fov, reduced, aspect, slot)
  }
  function pose(c, s, time, camera, view, fov, reduced, aspect, slot) {
    if (!c.root) place(c)
    if ((c.standing || c.hidden && c.room === undefined) && c.snowLift == null && land.snowDepth && s.season === 3) snowPaws(c, s, 0)
    const y = pawsAt(c)
    c.root.position.set(c.x, y, c.z)
    // Sample across the paws so even the church bank changes slope smoothly.
    const { x, z } = c
    up.set(terrain(x - 0.16, z) - terrain(x + 0.16, z), 0.32, terrain(x, z - 0.16) - terrain(x, z + 0.16))
    if (c.snowLift && land.snowDepth?.surface) {
      const { surface } = land.snowDepth
      slope.set(surface(x - .16, z) - surface(x + .16, z), .32, surface(x, z - .16) - surface(x, z + .16))
      up.lerp(slope, smooth(c.snowLift, 0, .06))
    }
    // The ice is level, whatever the bottom of the lake does.
    if (c.away && land.iced?.(x, z)) up.lerp(vertical, smooth(c.y - terrain(x, z), .08, .16))
    if (c !== nyusha && !c.hidden) c.root.quaternion.setFromUnitVectors(vertical, up.normalize())
    c.lighting.update(c, s)
    c.root.visible = true
    const d = distance(s, c)
    const mine = stroke?.cat === c, friend = !mine && c.friend, t = mine ? stroke.t : 0, late = mine ? Math.max(0, t - stroke.wait) : 0, treat = mine && stroke.treat
    if (friend) c.toward = Math.atan2(friend.x - c.x, friend.z - c.z)
    let facing = !mine && c.fond ? c.toward : d < 0.33 ? s.yaw : Math.atan2(s.x - c.x, s.z - c.z)
    let focus = t ? (reduced ? 1 : smooth(t, 0, 0.64) * (1 - smooth(late, 2.42, duration))) : mine ? 0 : smooth(c.fond ?? 0, 0, 1)
    let rub = t ? smooth(late, 0.48, 0.81) * (1 - smooth(late, 2.14, 2.48)) : mine ? 0 : smooth(c.fond ?? 0, .6, 1)
    let phase = (t ? late - 0.78 : time) * 8
    // The same head lift and closed eyes as a player stroke. Only a
    // player's own hand moves the camera and brings up the heart.
    if (c === nyusha && bedside && !mine && !friend) {
      const progress = bedside.act === 'stroke' ? bedside.progress : 0
      facing = c.heading
      focus = 1
      rub = smooth(progress, .08, .15) * (1 - smooth(progress, .85, .92))
      phase = reduced ? 0 : progress * 12 * Math.PI
    }
    const offer = treat ? smooth(t, 0.3, 0.72) * (1 - smooth(t, 1.62, 2)) : 0, eaten = smooth(t, 0.92, 1.56)
    const rise = smooth(c.rise, 0, 1)
    const attention = (1 - smooth(d, 3, 7)) * (1 - focus) * (1 - 0.85 * rise)
    const turn = c === nyusha || c.hidden ? T.MathUtils.clamp(wrap(facing - c.heading), -0.62, 0.62) * attention
      : c.gaze * (1 - focus)
    c.body.rotation.y = c.heading + wrap(facing - c.heading) * focus
    // The head goes down to the hand, with small nods as it chews.
    const nod = offer && !reduced ? offer * (0.1 + 0.035 * Math.sin(17 * t)) : 0
    const tilt = c.low ? 0 : Math.min(0.53, Math.atan2(camera.y - y - 0.39, d))
    c.animate(time, turn, tilt * attention * (1 - c.crouch) + c.up * (1 - focus) + 0.19 * focus - 0.11 * rise - nod, rub, phase,
      rise, c.stride * rise, c.cycle, c.forward, c.bend, c, reduced)
    if (!t) return fov

    // Move only the rendered camera. Walking, jumping or looking away
    // immediately releases the view without changing position or heading.
    if (!c.hand) reach(c)
    c.hand.visible = true
    c.hand.animate(rub, phase, late / duration, offer, treat, eaten, slot, s)
    point.set(c.x + Math.sin(facing) * 0.8, y + (c.lens ?? 0.695), c.z + Math.cos(facing) * 0.8)
    camera.lerp(point, focus)
    view.lerp(point.set(c.x, y + 0.303, c.z), focus)
    // Keep the ears, whiskers and heart in frame on portrait phones.
    const portrait = 2 * T.MathUtils.radToDeg(Math.atan(0.324 / aspect))
    return T.MathUtils.lerp(fov, Math.max(56, portrait), focus)
  }
  return {
    materials: all.flatMap(({ lighting }) => [lighting.material, lighting.heart]),
    locations: s => (s ? spots.filter(c => outNow(c, s)) : roaming).map(({ name, x, z }) => ({ name, x, z })),
    action, step, pet, disturb, status, draw, models, furnish, news, hear, words,
    // The coat indoors uses the flat's lighting. Exercise the outdoor
    // coat separately without building a second cat during loading.
    streetSample() {
      const geometry = new T.PlaneGeometry()
      const colours = new Float32Array(geometry.attributes.position.count * 3).fill(1)
      geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
      const sample = new T.Mesh(geometry, spots[0].lighting.material)
      sample.receiveShadow = true
      return sample
    },
    // Only the cat who lives in the flat, without the hand or its treats.
    prepareHome() {
      if (!nyusha.root) {
        place(nyusha)
        nyusha.root.visible = false
      }
      return nyusha.root
    },
    whistle(slot = 'me') { whistles.add(slot) },
    canSignal(name, grade, s) {
      const cat = streetCat(name)
      return !!cat && stroke?.cat !== cat && s.weather !== 'thunderstorm' && !roaming.some(c => c !== cat && c.visits()) &&
        cat.canSignal({ p: s, mine: true, x: s.x, z: s.z }, grade)
    },
    signal(name, grade, slot = 'me') {
      const cat = streetCat(name)
      if (cat && signalRange(grade)) signals.set(slot, { cat, grade })
    },
    // Where the ground is open and how high it is, once the walker knows, and where the birds are.
    explore: more => Object.assign(land, more),
    // Whether friends should hear at once what a cat is up to.
    get stirred() { return roaming.some(c => c.news) || nyusha.news || hidden.some(c => c.news) },
    get visiting() { return roaming.some(c => c.away) },
    // Which one is being stroked, and where its head is, for friends.
    get stroked() { return stroke ? all.indexOf(stroke.cat) : null },
    at: i => all[i] && { x: all[i].x, y: pawsAt(all[i]) + .36, z: all[i].z },
    get petting() { return !!stroke },
    get nyusha() { return nyushaState() },
    // Let the cat finish eating and settle under the hand before purring.
    get purring() { return stroke && stroke.t >= stroke.wait + .34 ? stroke.cat : bedsidePurr ? nyusha : null },
    get closeMotion() { return closeMotion },
    // The same paw cycle that plants the feet also leaves a trail.
    get roaming() { return roaming },
    // What the birds make of them.
    get prowling() { return roaming.map(c => ({ x: c.x, z: c.z, pace: c.pace, low: c.act === stalk && c.pace < 1.6 })) },
    // Whether one is near enough to be heard.
    get about() { return about },
  }
}
