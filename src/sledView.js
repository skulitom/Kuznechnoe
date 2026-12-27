import * as T from 'three'
import { discModel } from './discModel.js'
import { heldItem } from './pocket.js'
import { cordColor, knots, sledModel } from './sledModel.js'
import { ahead, discId, discWide, isSled, maxTrack, sledId, sledWide, trackLife } from './sledPlan.js'
import { wornHat } from './hats.js'
import { trailWalker } from './trailWalker.js'
import { printFade } from './snowImprint.js'

// Every sled and disc in sight, the ropes, the tracks they leave, the snow that
// they throw up, and your own legs when you sit on one.
const { sin, cos, hypot, min, max, sqrt, random } = Math
const cords = 6, links = 14, flecks = 150, runner = sledWide / 2 - .02, width = .043

// Across a groove: pressed snow in the middle and a bright edge on both sides.
function grooveTexture() {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = 32
  c.height = 128
  for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) {
    const u = Math.abs(x - 15.5) / 16, rough = .06 * sin(y * 2.3 + x) * sin(y * .71) + .05 * sin(y * 5.7 + 2 * x)
    const deep = 1 - T.MathUtils.smoothstep(u + rough, .3, .5), lip = T.MathUtils.smoothstep(u + rough, .42, .6) * (1 - T.MathUtils.smoothstep(u + rough, .68, .98))
    const shade = x < 15.5 ? .62 : .4
    g.fillStyle = deep > lip ? `rgba(62, 92, 130, ${(deep * shade).toFixed(3)})` : `rgba(255, 255, 255, ${(lip * .66).toFixed(3)})`
    g.fillRect(x, y, 1, 1)
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

// Each piece of track has its own place in the buffers, so a long ride writes
// only what is new.
function grooves(group, roads) {
  const geometry = new T.BufferGeometry(), count = maxTrack * 8
  const position = new T.BufferAttribute(new Float32Array(3 * count), 3), color = new T.BufferAttribute(new Float32Array(4 * count).fill(1), 4)
  const uv = new Float32Array(2 * count), index = []
  for (let i = 0; i < maxTrack * 2; i++) {
    const j = 4 * i, v = Math.floor(i / 2) * .42 * 1.7
    uv.set([0, v, 1, v, 0, v + .714, 1, v + .714], 2 * j)
    index.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
  }
  position.setUsage(T.DynamicDrawUsage)
  color.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', color)
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.setDrawRange(0, 0)
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map: grooveTexture(), vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1 }))
  mesh.frustumCulled = mesh.visible = false
  mesh.material.customProgramCacheKey = () => 'snowGrooves'
  mesh.material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `
      #include <color_vertex>
      vColor.a *= 1. - ${printFade};`)
  }
  group.add(mesh)
  let last = 0, faded = 0, cover, refresh = 0
  // A disc leaves one wide, shallow track instead of two narrow ones.
  function lay(k, { from, to, make }, height) {
    const disc = make === discId, ends = [from, to]
    ends.forEach((at, end) => {
      const f = ahead(at.yaw), paved = roads.blocked(at.x, at.z, null, 0)
      for (const side of [0, 1]) for (const edge of [0, 1]) {
        const off = disc ? side ? 0 : (edge ? 1 : -1) * discWide * .52 : (side ? 1 : -1) * runner + (edge ? 1 : -1) * width, x = at.x - f.z * off, z = at.z + f.x * off
        position.setXYZ(k * 8 + side * 4 + end * 2 + edge, x, height(x, z, paved), z)
      }
    })
    position.addUpdateRange(k * 24, 24)
    position.needsUpdate = true
  }
  function shade(k, a) {
    for (let i = 0; i < 8; i++) color.setW(k * 8 + i, a)
    color.addUpdateRange(k * 32, 32)
    color.needsUpdate = true
  }
  return function draw({ pieces }, height, time, fresh) {
    mesh.visible = pieces.length > 0
    if (!mesh.visible) {
      if (!last) return
      // All melted. The next ones start on a clean buffer.
      for (let i = 0; i < count; i++) color.setW(i, 0)
      color.clearUpdateRanges()
      color.needsUpdate = true
      last = refresh = 0
      return
    }
    for (let i = pieces.length - 1; i >= 0 && pieces[i].n > last; i--) {
      const piece = pieces[i], k = piece.n % maxTrack
      lay(k, piece, height)
      shade(k, piece.make === discId ? .5 : 1)
    }
    // The deepest loose layer changes by at most 7 mm per interval. Spread
    // the old grooves over several frames, without resetting their fade.
    const next = Math.round((fresh || 0) * 20)
    if (next !== cover) {
      cover = next
      refresh = last
    }
    const first = pieces[0].n
    for (let i = 0; i < 32 && refresh >= first; i++, refresh--) lay(refresh % maxTrack, pieces[refresh - first], height)
    last = pieces.at(-1).n
    geometry.setDrawRange(0, 12 * (last < maxTrack ? last + 1 : maxTrack))
    // Snow settles in the old ones.
    if (Math.abs(time - faded) < .4) return
    faded = time
    for (const { n, born, make } of pieces) {
      const left = trackLife - time + born
      if (left > 17) break
      shade(n % maxTrack, T.MathUtils.smoothstep(left, 0, 16) * (make === discId ? .5 : 1))
    }
  }
}

export function sledView(scene, roads, { reduced = false, ready = () => {} } = {}) {
  const group = new T.Group(), shown = new Map(), spare = { [sledId]: [], [discId]: [] }
  group.name = 'sledding'
  scene.add(group)
  let me, tracks, powder
  // Thin round ropes, bent a little by their own weight.
  const cord = new T.BufferGeometry(), strand = new T.BufferAttribute(new Float32Array(3 * cords * links * 5), 3).setUsage(T.DynamicDrawUsage), lit = new T.BufferAttribute(new Float32Array(3 * cords * links * 5), 3).setUsage(T.DynamicDrawUsage)
  cord.setAttribute('position', strand)
  cord.setAttribute('normal', lit)
  const weave = []
  for (let c = 0; c < cords; c++) for (let i = 0; i < links - 1; i++) for (let j = 0; j < 5; j++) {
    const a = (c * links + i) * 5 + j, b = (c * links + i) * 5 + (j + 1) % 5
    weave.push(a, a + 5, b, b, a + 5, b + 5)
  }
  cord.setIndex(weave)
  const ropes = new T.Mesh(cord, new T.MeshLambertMaterial({ color: cordColor }))
  ropes.frustumCulled = false
  ropes.castShadow = true
  group.add(ropes)
  const a = new T.Vector3(), b = new T.Vector3(), at = new T.Vector3(), going = new T.Vector3(), side = new T.Vector3(), over = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  let strung = 0
  function rope(from, to, long) {
    if (strung >= cords) return
    const far = from.distanceTo(to), sag = .5 * sqrt(max(0, long * long - far * far)) * .75, first = strung++ * links * 5
    going.subVectors(to, from).normalize()
    side.crossVectors(going, up).normalize()
    if (!side.lengthSq()) side.set(1, 0, 0)
    over.crossVectors(side, going)
    for (let i = 0; i < links; i++) {
      const k = i / (links - 1)
      at.lerpVectors(from, to, k)
      at.y -= sag * 4 * k * (1 - k)
      for (let j = 0; j < 5; j++) {
        const w = j * Math.PI * .4, x = cos(w), y = sin(w), n = first + i * 5 + j
        lit.setXYZ(n, side.x * x + over.x * y, side.y * x + over.y * y, side.z * x + over.z * y)
        strand.setXYZ(n, at.x + .0062 * lit.getX(n), at.y + .0062 * lit.getY(n), at.z + .0062 * lit.getZ(n))
      }
    }
  }
  // Asked before the picture is drawn, so everything above it is flagged again.
  function find(node, out) {
    node.updateWorldMatrix(true, false)
    for (let o = node; o.parent; o = o.parent) o.matrixWorldNeedsUpdate = true
    return out.setFromMatrixPosition(node.matrixWorld)
  }

  const bits = [], matrix = new T.Matrix4(), owed = new Map()
  // Snow comes off the runners, off the heels, and most of all off a skid.
  function throwUp(sled, dt) {
    const { key, on, speed, heels, skid = 0, air, ridden } = sled
    if (!ridden || air || on !== 'snow' && on !== 'ice' || speed < 1.6) return
    const rate = (1.3 * speed + (heels ? 9 * speed : 0) + 11 * skid * speed) * (on === 'ice' ? .3 : 1) * (reduced ? .3 : 1)
    let due = (owed.get(key) ?? 0) + min(170, rate) * dt
    const f = ahead(sled.yaw), half = sled.make === discId ? discWide * .45 : runner
    for (; due >= 1; due--) {
      if (bits.length >= flecks) bits.shift()
      const left = random() < .5 ? -1 : 1, foot = heels && random() < .8, along = foot ? .62 : (random() - .35) * .8, off = left * (half + (foot ? .12 : .02))
      const out = left * (.25 + random() * (.5 + 1.2 * skid)), keep = foot ? .35 : .42
      bits.push({
        x: sled.x + f.x * along - f.z * off, y: sled.y + .03 + sled.tip * along, z: sled.z + f.z * along + f.x * off,
        vx: (sled.vx ?? 0) * keep - f.z * out, vy: .5 + random() * (foot ? 1.5 : .8) + .5 * skid, vz: (sled.vz ?? 0) * keep + f.x * out,
        size: (.008 + .017 * random()) * (foot ? 1.3 : 1), age: 0, life: .35 + .4 * random(),
      })
    }
    owed.set(key, due)
  }
  function fly(dt) {
    if (!bits.length && !powder?.count) return
    powder ??= (() => {
      const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xe9f2ff }), flecks)
      mesh.frustumCulled = false
      group.add(mesh)
      return mesh
    })()
    powder.count = 0
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i]
      p.age += dt
      if (p.age > p.life) {
        bits.splice(i, 1)
        continue
      }
      p.vy -= 6.5 * dt
      p.vx *= 1 - 1.4 * dt
      p.vz *= 1 - 1.4 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const size = p.size * (1 - (p.age / p.life) ** 2)
      powder.setMatrixAt(powder.count++, matrix.makeScale(size, size, size).setPosition(p.x, p.y, p.z))
    }
    powder.instanceMatrix.needsUpdate = true
  }

  let drawnAt = 0
  // `figures` finds the friend with some number, and `level` the ground.
  function draw(s, play, slot, figures, level, time) {
    const dt = min(.1, max(0, time - drawnAt)), walking = s.mode === 'walk'
    drawnAt = time
    group.visible = !!play && (walking || s.mode === 'aerial')
    if (!group.visible) return me?.update(null)
    const { sleds } = play, riding = walking && !!s.ride && !!s.seat
    // Your own legs, sleeves and mittens.
    if (riding && !me) ready((me = trailWalker(reduced, true)).root)
    if (me) {
      if (riding) me.update({ handed: !!heldItem(s) && !isSled(s.food), x: s.x, y: s.seat.y, z: s.z, yaw: s.yaw, pitch: s.pitch, crouch: 0, depth: 0, seatYaw: s.seat.yaw, ride: s.ride.own ? slot : -1, disc: s.ride.disc, heels: s.ride.heels, tip: s.ride.tip, bank: s.ride.bank, turn: s.ride.turn, pushing: s.ride.pushing, slot, pack: s.pack, hat: wornHat(s, slot), top: s.top, bottom: s.bottom, canvas: s.canvas }, dt, slot, null)
      else me.update(null)
    }
    for (const [key, model] of shown) if (!sleds.some(a => a.key === key && a.make === model.name)) {
      model.visible = false
      spare[model.name].push(model)
      shown.delete(key)
    }
    strung = 0
    for (const sled of sleds) {
      let model = shown.get(sled.key)
      if (!model) {
        model = spare[sled.make].pop()
        if (!model) {
          model = sled.make === discId ? discModel(true) : sledModel()
          model.name = sled.make
          model.rotation.order = 'YXZ'
          model.castShadow = model.receiveShadow = true
          group.add(model)
        }
        shown.set(sled.key, model)
        model.visible = true
      }
      model.position.set(sled.x, sled.y, sled.z)
      model.rotation.set(sled.tip, sled.yaw, sled.bank)
      throwUp(sled, dt)
      const own = sled.key === 'me', figure = own ? me?.root : figures(sled.key)
      if (own && !riding && !walking) continue
      const fists = figure?.visible && figure.userData.fists
      if (sled.make === discId) continue
      if (sled.ridden && fists) {
        // Both ends come up to the mittens.
        model.updateMatrixWorld(true)
        knots.forEach((knot, i) => rope(a.copy(knot).applyMatrix4(model.matrixWorld), find(fists[i], b), .62))
      } else if (sled.rope) {
        model.updateMatrixWorld(true)
        if (own) {
          // Your right hand, just below what you see.
          const c = cos(s.yaw), n = sin(s.yaw)
          b.set(s.x + .27 * c + .06 * n, level(s.x, s.z) + s.jump + (s.snowLift || 0) + .82 - .5 * (s.crouch ?? 0), s.z - .27 * n + .06 * c)
        } else if (fists) find(fists[1], b)
        else continue
        a.set(0, .2, -.462).applyMatrix4(model.matrixWorld)
        rope(a, b, 1.25)
      }
    }
    cord.setDrawRange(0, strung * (links - 1) * 30)
    ropes.visible = strung > 0
    strand.needsUpdate = lit.needsUpdate = strung > 0
    if (play.tracks.pieces.length && !tracks) tracks = grooves(group, roads)
    tracks?.(play.tracks, play.trackHeight ?? ((x, z, paved) => level(x, z) + (paved ? .106 : .016)), play.time, s.freshSnow)
    fly(dt)
    return bits.length > 0
  }
  return Object.assign(draw, { group, get lively() { return bits.length > 0 } })
}
