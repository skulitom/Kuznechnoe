import * as T from 'three'
import { stepwise } from './frameBudget.js'
import { crackerIds, crackerKinds } from './crackerPlan.js'
import { smokeLife } from './crackers.js'
import { crackerModel } from './crackerModel.js'

const { PI, sin, cos, exp, min, max, hypot, floor } = Math
const maxScraps = 1600, maxSoot = 90
const wind = [.34, .12]
const hot = [1, .93, .7], gold = [1, .6, .16], ember = [1, .3, .06]
const papers = {
  petards: [0xa8473b, 0x8f3a30, 0xc06a55, 0xd9c9ae],
  owls: [0x1f1c27, 0x2b2734, 0xec1f78, 0xcdb48d, 0xb79a72],
}

function seeded(seed) {
  let n = seed >>> 0
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}

// Soft discs that always face the camera, drawn in one call. Sizes are radii.
// Each is drawn a little nearer than it is, so the ground never cuts it off.
export function discs(scene, count, glowing) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  const attribute = (name, size) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, a)
    return a
  }
  const spot = attribute('spot', 4), tint = attribute('tint', 4), grain = glowing ? null : attribute('grain', 1)
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: glowing ? T.OneFactor : T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec4 spot, tint;
      ${glowing ? '' : 'attribute float grain; varying float vGrain;'}
      varying vec4 colour;
      varying vec2 at;
      void main(){
        vec4 p = modelViewMatrix * vec4(spot.xyz, 1.);
        p.xy += position.xy * spot.w;
        gl_Position = projectionMatrix * p;
        vec4 q = projectionMatrix * vec4(p.xy, min(-.13, p.z + min(spot.w * 2.4, max(spot.w * 1.1, .9))), 1.);
        gl_Position.z = q.z / q.w * gl_Position.w;
        at = position.xy;
        colour = tint;
        ${glowing ? '' : 'colour.a *= smoothstep(.2, 1.3, -p.z); vGrain = grain;'}
      }`,
    fragmentShader: `
      varying vec4 colour;
      varying vec2 at;
      ${glowing ? '' : `
      varying float vGrain;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f *= f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
      }`}
      void main(){
        float r = dot(at, at);
        if (r > 1.) discard;
        float body = 1. - r;
        ${glowing ? `
        float cover = colour.a * (exp(-11. * r) + .2 * body * body * body);
        gl_FragColor = vec4(colour.rgb, 1.);
        ` : `
        // Billows with ragged edges, lit from above.
        vec2 p = at * 1.7 + vGrain * vec2(37., 91.);
        float curl = .56 * noise(p) + .29 * noise(p * 2.3 + 5.) + .15 * noise(p * 5.1 + 9.);
        float cover = colour.a * smoothstep(.06, .72, body * 1.25 - curl * .82);
        gl_FragColor = vec4(colour.rgb * (.8 + .22 * at.y + .42 * (curl - .4)), 1.);
        `}
        #include <colorspace_fragment>
        gl_FragColor *= cover;
      }`,
  }))
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = glowing ? 4 : 3
  scene.add(mesh)
  let used = 0
  return {
    disc(x, y, z, size, colour, opacity, seed = .3) {
      if (used >= count || opacity <= .004) return
      grain?.setX(used, seed)
      spot.setXYZW(used, x, y, z, size)
      tint.setXYZW(used++, colour[0], colour[1], colour[2], opacity)
    },
    finish() {
      mesh.visible = used > 0
      geometry.instanceCount = used
      for (const a of [spot, tint, grain]) {
        if (!a) continue
        a.clearUpdateRanges()
        a.addUpdateRange(0, used * a.itemSize)
        a.needsUpdate = used > 0
      }
      used = 0
    },
  }
}

function sootTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d', { willReadFrequently: true }), rand = seeded(77)
  const spread = g.createRadialGradient(64, 64, 2, 64, 64, 60)
  spread.addColorStop(0, '#1b1614d8')
  spread.addColorStop(.3, '#2a2420a0')
  spread.addColorStop(.65, '#38302b38')
  spread.addColorStop(1, '#38302b00')
  g.fillStyle = spread
  g.fillRect(0, 0, 128, 128)
  // Streaks thrown outwards.
  for (let i = 0; i < 46; i++) {
    const a = rand() * 2 * PI, from = 6 + rand() * 16, to = from + 10 + rand() * 30
    g.strokeStyle = `rgba(28,23,20,${.12 + .3 * rand()})`
    g.lineWidth = 1 + rand() * 3
    g.beginPath()
    g.moveTo(64 + cos(a) * from, 64 + sin(a) * from)
    g.lineTo(64 + cos(a) * to, 64 + sin(a) * to)
    g.stroke()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Create the smoke, paper and soot before the outdoor light is applied to
// the scene. Sparks and flashes make their own light, so they come later.
export function crackerView(scene, reduced) {
  const group = new T.Group()
  scene.add(group)
  const flying = Object.fromEntries(crackerIds.map(id => [id, [crackerModel(id)]]))
  for (const id of crackerIds) for (const model of flying[id]) {
    model.visible = false
    group.add(model)
  }
  const smoke = discs(group, 1500, false)
  let glow, glare, foam
  function instanced(geometry, material, count, coloured = false) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    // Colours that came later would need another shader at the first bang.
    if (coloured) mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * count), 3)
    mesh.count = 0
    mesh.frustumCulled = false
    material.userData.unpainted = true
    group.add(mesh)
    return mesh
  }
  const scraps = instanced(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ side: T.DoubleSide }), maxScraps, true)
  const soot = instanced(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.MeshLambertMaterial({
    map: sootTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), maxSoot)
  const powder = instanced(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xe3efff }), 420)
  const seen = new WeakSet(), falling = []
  let laid = 0, marks = 0
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), euler = new T.Euler()
  const twist = new T.Quaternion(), shade = new T.Color()
  const spot = new T.Vector3(), scale = new T.Vector3(), up = new T.Vector3(0, 1, 0), normal = new T.Vector3()

  function lay(scrap, age) {
    const { x, y, z, dx, dz, rise, land, time, spin, w, h, index } = scrap
    const t = min(age, time), out = 1 - exp(-3.4 * t)
    const settled = t >= time
    const flutter = settled ? 0 : 1
    spot.set(x + dx * out + flutter * .05 * sin(spin * 3 + t * 7) * out, settled ? land : max(land, y + rise * (1 - exp(-7 * t)) - scrap.fall * t),
      z + dz * out + flutter * .05 * cos(spin * 5 + t * 6) * out)
    euler.set(-PI / 2 + (settled ? .16 * sin(spin * 9) : spin + t * 11), settled ? .16 * cos(spin * 7) : t * 7, spin * 5)
    matrix.compose(spot, turn.setFromEuler(euler), scale.set(w, h, 1))
    scraps.setMatrixAt(index, matrix)
    return settled
  }
  // Keep the smudge on top of a narrow shelf.
  function fitted(b, r, base, height) {
    const level = r => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, k]) => Math.abs((height(b.x + .6 * i * r, b.z + .6 * k * r) ?? -99) - base) < .04)
    while (r > .07 && !level(r)) r *= .75
    return r
  }
  // Indoors the paper drops onto whatever is below it: a counter, the shelf
  // under that, or the floor.
  function settleInside(b, play) {
    const { size } = crackerKinds[b.kind], owl = b.kind === 'owls', rand = seeded(b.seed), base = b.mark ?? b.y - size
    const reach = owl ? 2.1 : .95, from = b.y + .06
    const drawn = play.below?.(b.x, from, b.z, reach + .1, from - b.floor + .3)
    const height = (x, z) => {
      const at = play.room(x, b.y, z)
      return at && (drawn?.(x, z) ?? at.floor)
    }
    if (!b.high) {
      const r = fitted(b, (owl ? .46 : .16) * (.85 + .3 * rand()), base, height)
      matrix.compose(spot.set(b.x, base + .006, b.z), turn.identity(), scale.set(r, 1, r))
      soot.setMatrixAt(marks++ % maxSoot, matrix)
      soot.count = min(marks, maxSoot)
      soot.instanceMatrix.needsUpdate = true
    }
    b.low = base - b.floor < .25
    scatter(b, rand, reach, height)
  }
  // What is left behind: paper on the snow around a dark smudge.
  function settle(b, ground, play) {
    if (b.room) return settleInside(b, play)
    const { size } = crackerKinds[b.kind], owl = b.kind === 'owls', rand = seeded(b.seed)
    const below = ground(b.x, b.z), base = b.mark ?? b.y - size, reach = owl ? 2.5 : .95
    // On a roof, a car or a bench the paper lies on top, and falls past the edge. From the air it
    // comes down on whatever you see below.
    const raised = !b.high && Math.abs(base - below) > .3
    const drawn = b.high || raised ? play.below?.(b.x, base + .06, b.z, reach + .4, max(0, base - below) + .4) : undefined
    const height = (x, z) => drawn ? drawn(x, z) ?? min(base, ground(x, z)) : raised ? base : ground(x, z) + (b.high ? 0 : base - below)
    if (!b.high) {
      const e = owl ? .22 : .1, sides = [[-e, 0], [e, 0], [0, -e], [0, e]].map(([i, k]) => height(b.x + i, b.z + k))
      normal.set(sides[0] - sides[1], 2 * e, sides[2] - sides[3]).normalize()
      let r = (owl ? .46 : .16) * (.85 + .3 * rand())
      // Across an edge there is no slope to follow.
      if (raised && sides.some(y => Math.abs(y - base) > .75 * e)) {
        normal.copy(up)
        r = fitted(b, r, base, height)
      }
      b.slope = normal.clone()
      turn.setFromUnitVectors(up, normal)
      matrix.compose(spot.set(b.x, base + .012, b.z), turn, scale.set(r, 1, r))
      soot.setMatrixAt(marks++ % maxSoot, matrix)
      soot.count = min(marks, maxSoot)
      soot.instanceMatrix.needsUpdate = true
    }
    scatter(b, rand, reach, height)
  }
  function scatter(b, rand, reach, height) {
    const owl = b.kind === 'owls', colour = new T.Color(), tones = papers[b.kind]
    for (let i = 0; i < (owl ? 58 : 18); i++) {
      const a = rand() * 2 * PI, r = reach * rand() ** .9
      let dx = cos(a) * r + (b.room ? 0 : (owl ? .3 : .12) * wind[0]), dz = sin(a) * r, below = height(b.x + dx, b.z + dz)
      // Walls keep it in the room.
      for (let j = 0; j < 3 && below === undefined; j++) below = height(b.x + (dx *= .5), b.z + (dz *= .5))
      const land = (below ?? b.floor) + .005 + .004 * rand()
      const rise = min((owl ? 1.7 : .62) * (.3 + rand()), b.room ? b.ceiling - b.y - .1 : Infinity), fall = .95 + .5 * rand()
      const long = (owl ? .021 : .014) * (1 + 1.5 * rand())
      const scrap = {
        x: b.x, y: b.y + .02, z: b.z, dx, dz, rise, land, fall, spin: rand() * 6.3,
        time: max(.12, (b.y + rise - land) / fall), w: long, h: long * (.4 + .5 * rand()), index: laid++ % maxScraps, born: b.born,
      }
      scraps.setColorAt(scrap.index, colour.setHex(tones[floor(rand() * tones.length)]))
      lay(scrap, reduced ? Infinity : 0)
      if (!reduced) falling.push(scrap)
    }
    scraps.count = min(laid, maxScraps)
    scraps.instanceMatrix.needsUpdate = scraps.instanceColor.needsUpdate = true
  }

  // A patch of light lying on the ground or the water.
  function patches(draw, count) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    // Painted by the page itself. The graphics card would first have to learn how, and the walk would wait.
    draw(c.getContext('2d', { willReadFrequently: true }))
    const shine = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    })
    // Drawn a little nearer than it lies, so kerbs and dips don't cut it off.
    shine.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 nearer = projectionMatrix * vec4(mvPosition.xy, min(-.13, mvPosition.z + .7), 1.);
        gl_Position.z = nearer.z / nearer.w * gl_Position.w;`)
    }
    const mesh = instanced(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), shine, count, true)
    return {
      mesh,
      add(b, reach, r, g, bl, angle = 0) {
        if (mesh.count >= count) return
        turn.setFromUnitVectors(up, b.slope ?? up).multiply(twist.setFromAxisAngle(up, angle))
        matrix.compose(spot.set(b.x, (b.mark ?? b.y) + .03, b.z), turn, scale.set(reach, 1, reach))
        mesh.setMatrixAt(mesh.count, matrix)
        mesh.setColorAt(mesh.count++, shade.setRGB(r, g, bl))
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
      },
    }
  }
  // Snow and asphalt light up for an instant around a bang.
  function pools() {
    glare ??= patches(g => {
      const pool = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (let i = 0; i <= 8; i++) pool.addColorStop(i / 8, `rgba(255,255,255,${((1 - i / 8) ** 2.2).toFixed(3)})`)
      g.fillStyle = pool
      g.fillRect(0, 0, 128, 128)
    }, 8)
  }
  function brighten(b, reach, light) {
    pools()
    glare.add(b, reach, light, light * .8, light * .5)
  }
  // Broken rings of foam that widen on the water.
  function rings() {
    foam ??= patches(g => {
      const rand = seeded(11)
      g.lineCap = 'round'
      for (let i = 0; i < 190; i++) {
        const a = rand() * 2 * PI, r = 60 * (i % 3 ? .82 + .14 * rand() : .3 + .55 * rand())
        g.strokeStyle = `rgba(255,255,255,${(.12 + .5 * rand()).toFixed(2)})`
        g.lineWidth = .6 + 1.7 * rand()
        g.beginPath()
        g.arc(64, 64, r, a, a + .08 + .42 * rand())
        g.stroke()
      }
    }, 16)
  }
  function froth(b, reach, light) {
    rings()
    foam.add(b, reach, light * .9, light, light, b.seed % 6)
  }

  function bang(b, t, dark) {
    const owl = b.kind === 'owls', rand = seeded(b.seed ^ 0x5bd1e995), { disc } = smoke, { disc: light } = glow
    if (b.wet) {
      // A thin column of drops, mist at its foot and foam spreading outwards.
      const life = owl ? 1.6 : .95, k = owl ? 1 : .46
      if (t < life) for (let i = 0; i < (owl ? 150 : 54); i++) {
        const a = rand() * 2 * PI, high = rand() ** .7, v = k * (1.2 + 5.4 * high), out = k * (.1 + (1.25 - high) * rand()), size = k * (.014 + .03 * rand() ** 3)
        for (let j = 0; j < 3; j++) {
          const u = t - j * .016, y = v * u - 4.9 * u * u
          if (u > 0 && y > -.02) disc(b.x + cos(a) * out * u, b.y + y, b.z + sin(a) * out * u, size * (1 + .3 * j), [.8, .87, .9], (.85 - .24 * j) * (1 - u / life), .2)
        }
      }
      if (t < .8) for (let i = 0; i < (owl ? 13 : 7); i++) {
        const a = rand() * 2 * PI, r = k * (.08 + .5 * t) * rand(), size = k * (.13 + .42 * t) * (.7 + .6 * rand())
        disc(b.x + cos(a) * r, b.y + k * (.1 + (.4 + rand()) * min(t, .42)), b.z + sin(a) * r, size, [.74, .8, .83], .5 * (1 - t / .8), rand())
      }
      const last = owl ? 3 : 1.9
      if (t < last) {
        froth(b, k * (.3 + 2.1 * (1 - exp(-1.5 * t))), (.8 - .68 * dark) * (1 - t / last) ** 1.4)
        if (t > .3) froth(b, k * (.2 + 1.1 * (1 - exp(-1.5 * (t - .3)))), (.6 - .5 * dark) * (1 - t / last) ** 1.4)
      }
      return
    }
    // One short flash, left out for anybody who asked for less motion.
    const flash = owl ? .15 : .085
    if (!reduced && t < flash) {
      const f = (1 - t / flash) ** 1.4
      light(b.x, b.y + .1, b.z, owl ? 1.9 : .62, gold, .85 * f * dark)
      light(b.x, b.y + .06, b.z, owl ? .72 : .26, hot, 1.5 * f)
      if (!b.high && (!b.room || b.low)) brighten(b, owl ? b.room ? 2.4 : 4.2 : 1.5, (owl ? .62 : .42) * f * dark)
    }
    const spark = owl ? .62 : .3
    if (t < spark) for (let i = 0; i < (reduced ? 8 : owl ? 72 : 24); i++) {
      const a = rand() * 2 * PI, e = rand() * 1.45, v = (owl ? 9.5 : 5) * (.35 + .65 * rand())
      const life = spark * (.45 + .55 * rand())
      for (let j = 0; j < 7; j++) {
        const u = t - j * .0055
        if (u < 0 || u > life) continue
        const d = v * (1 - exp(-6 * u)) / 6
        light(b.x + cos(a) * cos(e) * d, b.y + .03 + sin(e) * d - 3.5 * u * u, b.z + sin(a) * cos(e) * d,
          (owl ? .021 : .013) * (1 - j * .11), u < .07 ? hot : u < .2 ? gold : ember, 1.3 * (1 - u / life) * (1 - j * .13))
      }
    }
    // Thinner in a room, where it would fill the whole view.
    const life = smokeLife[b.kind], puffs = owl ? 34 : 13, k = owl ? .72 : .3, dense = b.room ? .42 : .74
    for (let i = 0; i < puffs; i++) {
      const a = rand() * 2 * PI, e = rand(), slow = .7 + .6 * rand(), grey = .34 + .2 * rand(), seed = rand(), last = life * (.62 + .38 * rand())
      if (t > last) continue
      const out = k * (.25 + .95 * rand()) * (1 - exp(-5.5 * t))
      const climb = k * (.2 + 1.35 * e) * (1 - exp(-4 * t)) + (owl ? .34 : .22) * slow * t
      const size = k * (.34 + (.62 + .5 * rand()) * (1 - exp(-1.7 * t)))
      const warm = max(0, 1 - t / (owl ? .2 : .1))
      // Under a ceiling it gathers instead of blowing away.
      const drift = b.room ? 0 : t * slow, top = b.room ? b.ceiling - .1 : Infinity
      disc(b.x + cos(a) * out + wind[0] * drift, min(top, b.y + .06 + climb), b.z + sin(a) * out + wind[1] * drift, size,
        [grey + warm * .6, grey * 1.02 + warm * .24, grey * 1.08], dense * (1 - t / last) ** 1.25 * min(1, t * 40 + .2), seed)
    }
    if (b.snow && !b.high) {
      const last = owl ? .95 : .5
      if (t < last) for (let i = 0; i < (reduced ? 10 : owl ? 60 : 18); i++) {
        if (powder.count >= 420) break
        const a = rand() * 2 * PI, v = (owl ? 1.7 : .8) * (.3 + rand()), r = v * t, y = (owl ? 4 : 2) * (.35 + .65 * rand()) * t - 4.9 * t * t
        if (y < -.03) continue
        const size = (owl ? .03 : .016) * (.5 + rand()) * (1 - .6 * t / last)
        matrix.makeScale(size, size, size).setPosition(b.x + cos(a) * r, b.y + y, b.z + sin(a) * r)
        powder.setMatrixAt(powder.count++, matrix)
      }
    }
  }

  function burning(p, model, time) {
    const { fuse } = crackerKinds[p.kind], burnt = fuse - p.left
    const owl = p.kind === 'owls'
    if (p.wet) {
      // Still alight: a string of bubbles comes up.
      for (let i = 0; i < 7; i++) {
        const f = (time * 1.9 + i / 7) % 1
        smoke.disc(p.x + .05 * sin(i * 9 + time * 3), p.level + .008, p.z + .05 * cos(i * 7 + time * 2), .012 + .035 * f, [.8, .87, .9], .5 * (1 - f))
      }
      return
    }
    model.updateMatrixWorld()
    const { x, y, z } = model.localToWorld(spot.copy(model.userData.burn(burnt / fuse)))
    const flicker = reduced ? 1 : .8 + .2 * sin(time * 61 + p.seed % 7)
    glow.disc(x, y, z, .13 * flicker, gold, .7)
    glow.disc(x, y, z, .034, hot, 1.5)
    for (let i = 0; i < (reduced ? 4 : 11); i++) {
      const cycle = time * (5 + i % 4) + i * .618, f = cycle % 1, a = i * 2.4 + floor(cycle) * 17.3
      const d = f * (.1 + .09 * sin(a * 5))
      glow.disc(x + cos(a) * d, y + sin(a) * d * .8 + .03 * f - .08 * f * f, z + sin(a * 3.2) * d, .007, f < .4 ? hot : gold, 1 - f * f)
    }
    // Smoke hangs along the path it has flown.
    const path = p.path ??= []
    if (!path.length || time - path.at(-1).t > .045) path.push({ x, y, z, t: time })
    while (path.length && time - path[0].t > 1.05) path.shift()
    for (const q of path) {
      const t = time - q.t
      smoke.disc(q.x + wind[0] * t, q.y + .02 + .42 * t, q.z + wind[1] * t, (owl ? .03 : .022) + .1 * t, [.5, .51, .55], (owl ? .34 : .28) * (1 - t / 1.05), q.t % 1)
    }
  }

  const furnish = stepwise(function* () {
    glow ??= discs(group, 2200, true)
    pools()
    yield
    rings()
    return group
  })
  function draw(play, state) {
    if (!play) return
    const dark = { night: 1, evening: .85, morning: .65 }[state.timeOfDay] ?? .4
    const { live, blasts, time, ground } = play
    const busy = live.length || blasts.length
    if (busy) glow ??= discs(group, 2200, true)
    const used = {}
    for (const p of live) {
      const i = used[p.kind] = (used[p.kind] ?? -1) + 1
      let model = flying[p.kind][i]
      if (!model) group.add(model = flying[p.kind][i] = crackerModel(p.kind))
      model.visible = p.age > (p.held ?? .03)
      model.position.set(p.x, p.y + p.lift, p.z)
      // Tumble in the air, then come to rest on its side.
      if (p.rest) model.rotation.set(PI / 2, 0, p.seed % 628 / 100)
      else model.rotation.set(p.turn * 1.13, p.seed % 7, p.turn * .71)
      model.scale.setScalar(p.kind === 'owls' ? 1.08 : 1.35)
      burning(p, model, time)
    }
    for (const id of crackerIds) for (let i = (used[id] ?? -1) + 1; i < flying[id].length; i++) flying[id][i].visible = false
    if (powder.count) powder.count = 0
    for (const lying of [glare, foam]) if (lying) lying.mesh.count = 0
    for (const b of blasts) {
      if (!seen.has(b)) {
        seen.add(b)
        if (!b.wet) settle(b, ground, play)
      }
      bang(b, time - b.born, dark)
    }
    if (powder.count) powder.instanceMatrix.needsUpdate = true
    if (falling.length) {
      for (let i = falling.length - 1; i >= 0; i--) if (lay(falling[i], time - falling[i].born)) falling.splice(i, 1)
      scraps.instanceMatrix.needsUpdate = true
    }
    smoke.finish()
    glow?.finish()
  }
  return Object.assign(draw, { furnish })
}
