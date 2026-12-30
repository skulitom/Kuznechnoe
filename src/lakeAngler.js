import * as T from 'three'
import { anglerModel } from './anglerModel.js'
import { bank, fishingDay, park, ridePath, visit } from './anglerPath.js'
import { rodModel } from './rodModel.js'
import { pieces } from './pickerModel.js'

const { PI, sin, cos, abs, min, max, hypot } = Math
const { smoothstep: ease } = T.MathUtils

function tackle(root, rod) {
  const p = pieces()
  p.rod(0x43291e, [0, -.123, 0], [0, .185, 0], .008)
  p.oval(0xfff5df, 0, .033, 0, .029, .071, .029)
  p.rod(0xff4723, [0, .086, 0], [0, .19, 0], .017)
  const float = new T.Mesh(p.finish(), new T.MeshLambertMaterial({ vertexColors: true }))
  float.name = 'Float'
  const ring = new T.Mesh(new T.RingGeometry(.945, 1, 28).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xe3f7ef, transparent: true, depthWrite: false }))
  const segments = 16, geometry = new T.BufferGeometry()
  const line = new T.Line(geometry, new T.LineBasicMaterial({ color: 0xd2ddcf, transparent: true, opacity: .66 }))
  const points = new T.BufferAttribute(new Float32Array(3 * (segments + rod.guides.length)), 3)
  geometry.setAttribute('position', points.setUsage(T.DynamicDrawUsage))
  line.frustumCulled = false
  root.add(float, ring, line)
  const start = new T.Vector3(), end = new T.Vector3(), point = new T.Vector3()
  return (u, now, flight, bite) => {
    float.visible = line.visible = u > 3
    ring.visible = false
    if (!line.visible) return
    // Reading the rod alone consumes the rider's move before the scene
    // can pass it on to his skin, hat and reel. Move the whole figure.
    rod.group.parent.updateWorldMatrix(true, true)
    const guides = rod.guides
    for (let i = 0; i < guides.length; i++) {
      start.copy(guides[i]).applyMatrix4(rod.group.matrixWorld)
      points.setXYZ(i, start.x, start.y, start.z)
    }
    end.set(bank.x + .27 * sin(now * .51), bank.level + .011 * sin(now * 3.4) - .095 * bite, bank.z + 7.5)
    float.position.copy(start)
    float.position.y -= .52 * ease(u, 3, 5)
    float.position.lerp(end, flight)
    float.position.y += 1.32 * sin(PI * flight)
    float.rotation.z = .09 * sin(now * 2.5) + .47 * bite
    if (flight === 1) {
      ring.visible = true
      const wave = ((now - 8) % 2 + 2) % 2 / 2
      ring.position.set(float.position.x, bank.level + .023, float.position.z)
      ring.scale.setScalar(.07 + wave * .52)
      ring.material.opacity = .59 * (1 - wave)
    }
    for (let i = 1; i <= segments; i++) {
      const k = i / segments
      point.lerpVectors(start, float.position, k)
      point.y -= flight * .16 * sin(PI * k)
      points.setXYZ(guides.length + i - 1, point.x, point.y, point.z)
    }
    points.needsUpdate = true
  }
}

function fisherman(root, floor) {
  const rod = rodModel(), pose = anglerModel(root, rod, floor, bank), line = tackle(root, rod)
  return (p, now, notice) => {
    // Put a boot down, lift the rod from the handlebars and walk to the
    // water. Reverse those steps while packing up after the second cast.
    const u = max(0, min(now, visit - now)), shore = ease(u, 2.64, 4.72)
    const phase = now - (now >= 19 ? 19 : 5)
    // Gather the line before turning away from the water.
    const gather = p.loss ? ease(p.loss.age, 0, .62) : 0
    const extend = ease(u, 4.22, 5.53) * (1 - gather)
    const windup = ease(phase, .62, 1.68) - ease(phase, 1.68, 2.15)
    const snap = ease(phase, 1.7, 2.11) - ease(phase, 2.11, 2.88)
    const out = (ease(phase, 2, 3) - ease(phase, 12.05, 13.85)) * (1 - gather)
    const bite = max(0, sin((phase - 7) * 6)) * (ease(phase, 7, 7.5) - ease(phase, 8.6, 9.3))
    const angle = -.55 - .52 * extend + 1.47 * windup - .36 * snap + .13 * bite
    const reel = ease(phase, 11.84, 13.98) * 8 * PI
    pose(p, u, shore, now, windup * (1 - gather), angle, reel, notice)
    rod.pose(extend, .055 * extend - .18 * snap + .11 * bite)
    line(gather === 1 ? 0 : u, now, out, bite)
  }
}

// Brake only for someone in the lane ahead. The whole ride runs on one
// clock, so the pedals and wheels slow to rest with the rider.
function passing(p, walker) {
  const x = walker.x - p.x, z = walker.z - p.z
  const ahead = -x * sin(p.yaw) - z * cos(p.yaw)
  if (ahead < 0 || ahead > 4.5 || abs(x * cos(p.yaw) - z * sin(p.yaw)) > .79) return 1
  return ahead < 1.8 ? 0 : ease(ahead, 1.55, 4.5)
}

// One trip per outing. Start on the last stretch of the inbound lane and
// leave the scene where the road bends east, before it doubles back.
const approach = 12, home = visit + 26.7

export function lakeAngler(scene, floor, reduced, prepare) {
  let root, path, setPose, clock, last, loss
  function hide() {
    if (!root?.visible) return false
    root.visible = false
    return true
  }
  function step(s, dt, { day, surface = floor, others, outside = true, elapsed = 0, notice, paused, bikeTaken = false } = {}) {
    if (paused) return hide()
    if (!outside || s.mode !== 'walk' || !fishingDay(s, day)) {
      clock = undefined
      last = loss = undefined
      return hide()
    }
    if (clock >= home) return false
    if (hypot(s.x - park.x, s.z - park.z) > (reduced ? 88 : 154)) {
      if (clock !== undefined) clock += dt
      last = undefined
      return hide()
    }
    let pace = 1
    if (!reduced && !bikeTaken && last && (clock < 0 || clock > visit)) {
      let limit = passing(last, s)
      if (others) for (const friend of others) limit = min(limit, passing(last, friend))
      pace = max(last.pace - 2.2 * dt, min(limit, last.pace + .78 * dt))
    }
    // Let the surprise pass in real time, even if he has braked to a stop.
    // A fright checks the pedals or interrupts his cast for a moment.
    const reply = last?.reply
    if (reply) reply.age += dt
    const hesitate = reply?.shock ? reply.shock * (ease(reply.age, 0, .18) - ease(reply.age, .38, 1.08)) : 0
    // Join an outing in progress. After that his own clock accounts for
    // time spent yielding to walkers and pausing at the bank.
    clock = (clock ?? elapsed - approach) + dt * pace * (1 - .82 * hesitate)
    if (clock >= home) {
      last = undefined
      return hide()
    }
    if (reduced && root?.visible && last.taken === bikeTaken) return false
    path ??= ridePath()
    if (!bikeTaken) loss = undefined
    if (bikeTaken && !reduced && last && !last.taken && root?.visible) {
      const now = last.now, u = min(now, visit - now)
      // If he was already fishing, he must first walk up the bank. In
      // either lane on the causeway he can continue east on foot.
      const rise = T.MathUtils.lerp(.64 * ease(u, .2, 1.7), bank.z - park.z, ease(u, 2.64, 4.72))
      loss = { now, rise, age: 0, pace: last.pace }
    }
    // Visitors arriving after the bicycle has gone may find Kolya
    // fishing, but never see him arrive or leave on another bicycle.
    if (bikeTaken && !loss && !reduced && (clock < 5 || clock > visit - 5)) return hide()
    const now = reduced ? 10.4 : loss?.now ?? clock
    let p
    if (loss) {
      loss.age += dt
      const back = now <= visit
      loss.walk = max(0, loss.age - 2.5) * 1.45
      loss.road = max(0, loss.walk - loss.rise)
      const start = back ? path.duration + min(0, now) : now - visit
      p = path.sample(start, surface, back ? -loss.road : loss.road)
      // Leave by the bend. Otherwise the loop would bring him all the
      // way back to the bank again after an early interception.
      if (loss.road && p.x > 642.5) {
        clock = home
        last = undefined
        return hide()
      }
      pace = T.MathUtils.lerp(loss.pace, 1, ease(loss.age, 0, .5))
      p.loss = loss
    } else p = path.sample(now < 0 ? path.duration + now : max(0, now - visit), surface)
    p.now = now
    p.taken = bikeTaken
    p.pace = pace
    p.lean *= pace * pace * (1 - .78 * hesitate)
    last = p
    if (hypot(s.x - p.x, s.z - p.z) > 88) return hide()
    if (!root) {
      root = new T.Group()
      root.name = 'Lake angler'
      setPose = fisherman(root, floor)
      prepare(root)
      scene.add(root)
    }
    if (root.visible && reply?.age < 3) p.reply = reply
    root.visible = true
    setPose(p, now, reduced ? undefined : notice)
    return true
  }
  function bike() {
    if (!root?.visible || !last || last.taken) return
    const { x, y, z, yaw, now } = last
    const moving = now < 0 || now > visit
    return { x, y, z, yaw, moving, speed: moving ? last.speed * last.pace : 0 }
  }
  return Object.assign(step, { bike })
}
