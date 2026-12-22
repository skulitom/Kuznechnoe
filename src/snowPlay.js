import { indoors } from './ambience.js'
import { eyeHeight } from './walk.js'
import { walkers, partySize } from './partyPlayers.js'

export const printLife = 20
export const maxPrints = 256
export const radius = 0.079
const gravity = 9.81
const speed = 17
const burstLife = 0.43

// Sample distance independently of sound playback, screen refresh and network messages.
function trail(press) {
  let last, distance = 0, side = 1
  return (pose) => {
    const prev = last
    last = pose
    if (!pose || !prev || pose.jumping || pose.onShoulders || pose.climbing || pose.roof || pose.seatYaw != null) {
      distance = 0
      return
    }
    const dx = pose.x - prev.x, dz = pose.z - prev.z
    const length = Math.hypot(dx, dz)
    if (length > 1.8 || prev.seatYaw != null || prev.roof || prev.onShoulders || prev.climbing) {
      distance = 0
      return
    }
    if (prev.jumping) {
      for (const foot of [-1, 1]) press(pose.x, pose.z, pose.yaw, foot)
      return
    }
    if (!length) return
    const stride = pose.crouch > 0.3 ? 0.54 : 0.81
    distance += length
    while (distance >= stride) {
      distance -= stride
      side *= -1
      press(pose.x - dx * distance / length, pose.z - dz * distance / length, pose.yaw, side)
    }
  }
}

export function snowPlay(s, player, sound = () => {}) {
  const prints = [], balls = [], bursts = []
  let time = 0, picked = -1, thrown = -1, revision = 0
  function press(x, z, yaw, side) {
    x += Math.cos(yaw) * side * 0.112
    z -= Math.sin(yaw) * side * 0.112
    if (indoors(x, z) || Math.abs(player.surface(x, z) - player.snowGround(x, z)) > 0.18) return
    if (prints.length >= maxPrints) prints.shift()
    prints.push({ x, z, yaw: yaw - side * 0.11, side, born: time })
    revision++
  }
  const localTrail = trail(press), trails = Array.from({ length: partySize }, () => trail(press))
  function clear() {
    if (prints.length) revision++
    prints.length = balls.length = bursts.length = 0
    picked = thrown = -1
    s.snowball = false
    localTrail(null)
    for (const track of trails) track(null)
  }
  function action() {
    if (s.mode !== 'walk' || s.season !== 3 || s.seat || s.wave || s.binoculars || s.rocket ||
        s.swimming || player.climbing || indoors(s.x, s.z)) return
    if (s.snowball) return 'throw'
    if (s.jump || player.onRoof || s.pitch < 0.32) return
    // Follow the centre sightline to snow within a short reach. A wall or a
    // raised platform between the player and the snow blocks the scoop.
    const y = player.surface(s.x, s.z) + eyeHeight(s)
    const dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw)
    const slope = Math.tan(s.pitch)
    for (let d = 0.1; d <= 2.61; d += 0.1) {
      const a = s.x + dx * d, b = s.z + dz * d, h = y - slope * d
      if (player.snowBlocked(a, h, b) || indoors(a, b)) return
      const ground = player.snowGround(a, b)
      if (player.surface(a, b) > Math.max(ground + 0.18, h)) return
      if (h <= ground + 0.04) return 'scoop'
    }
  }
  function launch(p, remote, source) {
    if (s.season !== 3 || balls.length >= 10 || p.seatYaw != null || p.swimming || p.climbing || indoors(p.x, p.z)) return
    const horizontal = speed * Math.cos(p.pitch)
    balls.push({
      x: p.x, z: p.z, y: p.y + 1.63 - p.crouch,
      vx: -Math.sin(p.yaw) * horizontal, vy: -Math.sin(p.pitch) * speed,
      vz: -Math.cos(p.yaw) * horizontal, remote, source, age: 0,
    })
    if (!remote) sound('throw')
    return true
  }
  function use() {
    const choice = action()
    if (choice === 'scoop') {
      s.snowball = true
      picked = time
      sound('scoop')
    } else if (choice === 'throw') {
      if (!launch({ ...s, y: player.surface(s.x, s.z) + s.jump }, false)) return
      s.snowball = false
      thrown = time
    }
    return choice
  }
  function fly(ball, dt, targets) {
    // Short substeps avoid tunnelling through narrow walls even at low frame rates.
    while (dt > 0) {
      const h = Math.min(dt, 1 / 180)
      dt -= h
      ball.age += h
      ball.x += ball.vx * h
      ball.z += ball.vz * h
      ball.y += h * (ball.vy - gravity * h / 2)
      ball.vy -= gravity * h
      const { x, y, z } = ball
      const ground = player.surface(x, z)
      const hit = targets.some(target => Math.hypot(x - target.x, z - target.z) < 0.38 &&
        y >= target.y && y < target.y + (target.seatYaw != null ? 1.12 : 1.9 - target.crouch))
      if (hit || y <= ground + radius || player.snowBlocked(x, y - radius, z)) {
        if (bursts.length >= 10) bursts.shift()
        bursts.push({ x, y: Math.max(y, Math.min(y + radius, ground)), z, born: time, hit: !!hit })
        if (s.mode === 'walk') sound('hit', Math.hypot(x - s.x, z - s.z))
        return true
      }
    }
    return ball.age > 5
  }
  function step(dt, other) {
    if (s.season !== 3) {
      if (s.snowball || balls.length || prints.length || bursts.length) clear()
      return false
    }
    time += dt
    const old = revision
    const walking = s.mode === 'walk'
    localTrail(walking ? {
      x: s.x, z: s.z, yaw: s.yaw, jumping: !!s.jump, crouch: s.crouch,
      seatYaw: s.seat?.yaw, climbing: player.climbing, roof: player.onRoof,
    } : null)
    const friends = walkers(other)
    trails.forEach((track, slot) => track(friends.find(p => (p.slot ?? 0) === slot)))
    while (prints.length && time - prints[0].born >= printLife) {
      prints.shift()
      revision++
    }
    const moving = balls.length || bursts.length || time - picked < 0.28 || time - thrown < 0.28
    while (bursts.length && time - bursts[0].born >= burstLife) bursts.shift()
    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i]
      const targets = ball.remote ? friends.filter(p => p.slot !== ball.source) : friends
      if (ball.remote && walking) targets.push({
        x: s.x, z: s.z, y: player.surface(s.x, s.z) + s.jump, crouch: s.crouch, seatYaw: s.seat?.yaw,
      })
      if (fly(ball, dt, targets)) balls.splice(i, 1)
    }
    const fading = prints.length && time - prints[0].born > printLife - 7
    return !!moving || old !== revision || (fading && Math.floor(time * 12) !== Math.floor((time - dt) * 12))
  }
  return {
    prints, balls, bursts, step, action, use, clear, ground: player.snowGround,
    receive: (pose, slot) => launch(pose, true, slot),
    get time() { return time },
    get revision() { return revision },
    get lift() { return time - picked },
    get release() { return time - thrown },
    get climbing() { return player.climbing },
    status: () => ({
      footprints: prints.length, held: !!s.snowball, action: action() ?? null,
      flying: balls.map(({ x, y, z, remote }) => ({ x, y, z, remote })),
      bursts: bursts.length, hit: bursts.some(b => b.hit),
    }),
  }
}
