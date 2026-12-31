import * as T from 'three'
import { ascent, fuseTime, grip, liftOf, liftTime, maxShells, mouthOffset, rocketPath } from './fireworks.js'
import { flight, mostDots, palettes, paletteOf, starsOf, styleOf, turning } from './burstPlan.js'
import { plantedModel } from './rocketModel.js'
import { embers } from './sparklerView.js'
import { stepwise } from './frameBudget.js'

const gold = [1, .64, .19], hot = [1, .94, .72]
const smoke = [.16, .15, .14]
// A quick, steady answer between 0 and 1 for each spark at each moment.
const flicker = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }

// Lazily allocate a single dynamic point cloud for all simultaneous displays.
// Only the populated part of the buffers moves to the GPU.
function cloud(scene) {
  const count = maxShells * (mostDots + 128)
  const geometry = new T.BufferGeometry()
  function attribute(name, size) {
    const attr = new T.BufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, attr)
    return attr
  }
  const pos = attribute('position', 3), tint = attribute('tint', 4), width = attribute('width', 1)
  const pixels = { value: 1 }, viewport = new T.Vector4()
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { pixels },
    vertexShader: `
      uniform float pixels;
      attribute vec4 tint;
      attribute float width;
      varying vec4 colour;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * p;
        float size = width * pixels * projectionMatrix[1][1] / max(.6, -p.z);
        gl_PointSize = clamp(size, 1.5, 148.);
        colour = vec4(tint.rgb, tint.a * min(1., size*.72));
      }`,
    fragmentShader: `
      varying vec4 colour;
      void main(){
        vec2 uv = gl_PointCoord*2. - 1.;
        float r = dot(uv,uv);
        float glow = max(0., 1.-r);
        float light = exp(-15.*r) + .24*glow*glow*glow;
        gl_FragColor = vec4(colour.rgb, 1.);
        #include <colorspace_fragment>
        gl_FragColor *= colour.a * light;
        gl_FragColor.a *= .69;
      }`,
  })
  const mesh = new T.Points(geometry, material)
  mesh.frustumCulled = false
  mesh.name = 'Fireworks'
  mesh.onBeforeRender = renderer => { pixels.value = renderer.getCurrentViewport(viewport).w * .5 }
  scene.add(mesh)
  let used = 0
  return {
    mesh,
    dot(x, y, z, colour, size, opacity) {
      if (used >= count) return
      pos.setXYZ(used, x, y, z)
      tint.setXYZW(used, ...colour, opacity)
      width.setX(used++, size)
    },
    finish() {
      geometry.setDrawRange(0, used)
      for (const attr of [pos, tint, width]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, used * attr.itemSize)
        attr.needsUpdate = true
      }
      used = 0
    },
  }
}

// Planted rockets stand upright with a visible fuse. A lit fuse is timed
// by the same shared shot as the flight, independent of its owner's pose.
function plantedRocket(scene, rare) {
  const { model, burn } = plantedModel(rare)
  const sparks = embers()
  model.add(sparks.group)
  scene.add(model)
  return { model, burn, sparks }
}

// Ease the first few metres of the shared path out of the actual mouth
// of the tube. The case and every spark in its wake follow the same curve.
const mouth = new T.Vector3(...mouthOffset)
function exhaust(shot, age, out) {
  rocketPath(shot, age, out)
  return liftOf(shot, age)
}

export function fireworkView(scene, reduced) {
  // The ordinary ones, then those of each rare kind.
  const planted = [], used = []
  const up = new T.Vector3(0, 1, 0), direction = new T.Vector3(), offset = new T.Vector3()
  function place(point, age) {
    const kind = point.rare ?? 0, nth = used[kind] ?? 0
    const { model, burn, sparks } = (planted[kind] ??= [])[nth] ??= plantedRocket(scene, kind)
    used[kind] = nth + 1
    model.visible = true
    model.quaternion.identity()
    if (age >= 0) {
      burn(1)
      sparks.group.visible = !reduced
      if (!reduced) {
        sparks.group.position.copy(mouth)
        sparks.group.scale.setScalar(1)
        sparks.update(age, false, true)
      }
      exhaust(point, age, model.position)
      exhaust(point, age + .005, direction)
      direction.sub(model.position).normalize()
      // As the stick clears the ground, the nose turns into the flight.
      model.quaternion.setFromUnitVectors(up, direction).slerp(identity, 1 - T.MathUtils.smoothstep(age, 0, .09))
      model.position.sub(offset.copy(mouth).applyQuaternion(model.quaternion))
      return
    }
    model.position.set(point.x, point.y + grip, point.z)
    sparks.group.visible = age < 0
    const progress = age < 0 ? 1 + age / fuseTime : 0
    burn(progress, age < 0 ? sparks.group.position : null)
    if (age < 0) {
      sparks.group.scale.setScalar(reduced ? .6 : .54 + .38 * T.MathUtils.smoothstep(progress, .9, 1))
      sparks.update(progress * fuseTime, reduced)
    }
  }
  let points
  const p = new T.Vector3(), identity = new T.Quaternion(), now = [0, 0, 0]
  const furnish = stepwise(function* () {
    points ??= cloud(scene)
    points.mesh.visible = false
    yield
    const [first] = planted[0] ??= [plantedRocket(scene)]
    first.model.visible = false
    return [points.mesh, first.model]
  })
  function draw(shells, local, others) {
    used.length = 0
    for (const p of local ?? []) place(p)
    for (const { planted, slot } of others ?? []) for (const q of planted ?? []) {
      // A launch can reach us before its owner's shorter row. Only the
      // burning fuse replaces that model. The spot is free at lift-off.
      if (!shells?.some(h => h.fuse && h.age < 0 && h.slot === slot && h.rare === q.rare &&
          Math.hypot(h.x - q.x, h.y - q.y, h.z - q.z) < .03)) place(q)
    }
    for (const shot of shells ?? []) if (shot.fuse && shot.age < liftTime && shot.age < (shot.peakAt ?? ascent)) place(shot, shot.age)
    planted.forEach((all, kind) => { for (let i = used[kind] ?? 0; i < all.length; i++) all[i].model.visible = false })
    if (!shells?.length) {
      if (points) points.mesh.visible = false
      return
    }
    points ??= cloud(scene)
    points.mesh.visible = true
    const { dot } = points
    for (const shot of shells) {
      if (shot.age < 0) continue
      if (shot.fuse && !reduced && shot.age < .9) {
        // A little smoke billows out below the stick and lingers in the air.
        for (let i = 0; i < 8; i++) {
          const age = shot.age - i * .009
          if (age <= 0) break
          const a = shot.seed % 31 + i * 2.4, radius = (1 - Math.exp(-5 * age)) * (.09 + i * .022)
          const fade = T.MathUtils.smoothstep(age, 0, .06) * (1 - shot.age / .9) ** 2
          dot(shot.x + mouth.x + radius * Math.cos(a) + age * .19, shot.y + .16 + age * (.23 + i * .054),
            shot.z + radius * Math.sin(a), smoke, .16 + .55 * age, .32 * fade)
        }
      }
      const peakAt = shot.peakAt ?? ascent, t = shot.age - peakAt
      if (t < .63) {
        if (t < 0) {
          const size = .14 + .86 * exhaust(shot, shot.age, p)
          dot(p.x, p.y, p.z, hot, .64 * size, 1.4)
          dot(p.x, p.y, p.z, gold, 2.1 * size, .52)
        }
        for (let i = 1; i <= 114; i++) {
          const u = i * .0055, age = shot.age - u
          if (age < 0 || age > peakAt) continue
          const lift = exhaust(shot, age, p), a = age * 241 + shot.seed % 31
          const size = .04 + .96 * lift
          dot(p.x + u * Math.sin(a), p.y - 2 * u * u, p.z + u * Math.cos(a),
            i < 15 ? hot : gold, (.24 + u * .34) * size, (1 - u / .63) * .95)
        }
      }
      if (t < 0) continue
      const { x, y, z } = shot.peak, style = styleOf(shot), { trail, tail, head, width, flash, glitter, crackle } = style, long = tail(t)
      // On contact, the outer half of the bloom spreads flat against the surface.
      const spark = !shot.edge ? dot : (a, b, c, tint, size, opacity) => {
        const { nx, nz } = shot.edge, past = Math.max(0, (a - x) * nx + (c - z) * nz)
        dot(a - past * nx, b, c - past * nz, tint, size, opacity)
      }
      shot.stars ??= starsOf(shot)
      if (!reduced && t < .45) dot(x, y, z, shot.rare ? hot : palettes[paletteOf(shot.seed)].heart, flash, .64 * (1 - t / .45) ** 2)
      for (const star of shot.stars) {
        const since = t - (star.at ?? 0), { tint, turn, phase, life } = star
        if (since < 0) continue
        if (crackle && since > life) for (let i = 0; i < crackle; i++) {
          // It breaks into sparks that come and go around the place where it went out.
          const gone = since - life - .3 * flicker(phase + i), a = phase + i * 2.39996, b = 1 - 2 * (i + .5) / crackle, r = 2.7 * -Math.expm1(-6 * gone), flat = r * Math.sqrt(1 - b * b)
          if (gone < 0 || gone > .42 || !reduced && flicker(phase + i * 7 + Math.floor(t * 24)) < .42) continue
          flight(style, star, life, p)
          spark(x + p.x + flat * Math.cos(a), y + p.y + r * b - 2 * gone * gone, z + p.z + flat * Math.sin(a), hot, 1.15, 1.9 * (1 - gone / .42))
        }
        if (since > life + long) continue
        const f = turning(since / life), g = 1 - f, end = star.tail
        for (let c = 0; c < 3; c++) now[c] = tint[c] * g + turn[c] * f
        // Drag slows the initial bloom. Each ember drops after it leaves the trail.
        const shimmer = reduced || t < .72 ? 1 : .76 + .24 * Math.cos(phase + t * 24)
        for (let i = 0; i <= trail; i++) {
          const u = i / trail, age = since - long * u
          if (age < 0 || age > life) continue
          flight(style, star, age, p)
          let fade = Math.min(1, (life - age) * 1.5) * (1 - u) * shimmer
          // Long tails and flat shapes glitter along their whole length.
          if (glitter && !reduced && since > .8) fade *= 1 - glitter + glitter * Math.cos(phase + i * 2.3 + t * 11)
          spark(x + p.x, y + p.y - (shot.rare ? 0 : u * u), z + p.z, u < .5 ? now : end, i ? width : head, fade * (i ? .88 : 1.42))
        }
      }
    }
    points.finish()
  }
  return Object.assign(draw, { furnish })
}
