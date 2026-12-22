import * as T from 'three'
import { ascent, fuseTime, maxShells, rocketPath } from './fireworks.js'
import { rocketModel } from './rocketModel.js'
import { embers } from './sparklerView.js'

// Bright cores, coloured skirts and falling gold. The ring is tilted so
// two friends standing on different sides see the same shape in space.
const gold = [1, .64, .19], hot = [1, .94, .72]
const colours = [
  [[1, .085, .19], gold],
  [[.15, .78, 1], [.96, .25, .8]],
  [[.2, 1, .64], gold],
  [gold, [.47, .38, 1]],
]
const stars = 136, trail = 16
function pattern({ seed, yaw, angle }) {
  let n = seed
  const rand = () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
  const [outer, inner] = colours[seed % colours.length]
  const ring = seed % 4 === 1
  // Tilt the ring relative to the launch, so the shooter never sees it edge-on.
  const tilt = angle - .32
  const across = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  const up = new T.Vector3(Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), Math.cos(yaw) * Math.sin(tilt))
  return Array.from({ length: stars }, (_, i) => {
    const a = i * 2.39996 + rand() * .12
    const core = i >= 100
    const y = 1 - 2 * ((core ? i - 100 : i) + rand()) / (core ? stars - 100 : 100)
    const belt = ring && !core
    const r = belt ? 1 : Math.sqrt(1 - y * y)
    const v = (core ? 12 : 26) * (.84 + rand() * .31)
    const w = v * r * Math.sin(a)
    const u = v * r * Math.cos(a)
    return {
      vx: belt ? u * across.x + w * up.x : u, vy: belt ? w * up.y : v * y, vz: belt ? u * across.z + w * up.z : w,
      tint: core ? inner : i % 8 ? outer : hot, life: 1.45 + 1.34 * rand(), phase: 45 * rand(),
    }
  })
}

// Lazily allocate a single dynamic point cloud for all simultaneous displays.
// Only the populated part of the buffers moves to the GPU.
function cloud(scene) {
  const count = maxShells * (stars * (trail + 1) + 128)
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
function plantedRocket(scene) {
  const model = rocketModel()
  const curve = new T.QuadraticBezierCurve3(
    new T.Vector3(.13, .045, .04), new T.Vector3(.126, .15, .04), new T.Vector3(.02, .12, .02))
  const fuse = new T.Mesh(new T.TubeGeometry(curve, 20, .005, 6),
    new T.MeshLambertMaterial({ color: 0x544437 }))
  const sparks = embers()
  sparks.group.scale.setScalar(.72)
  model.add(fuse, sparks.group)
  scene.add(model)
  return { model, fuse, sparks, curve }
}

export function fireworkView(scene, reduced) {
  const planted = []
  let used = 0
  function place(point, age) {
    const { model, fuse, sparks, curve } = planted[used++] ??= plantedRocket(scene)
    model.visible = true
    model.position.set(point.x, point.y + .178, point.z)
    sparks.group.visible = age < 0
    const progress = age < 0 ? 1 + age / fuseTime : 0
    const start = Math.floor(progress * 20) * 36
    fuse.geometry.setDrawRange(start, 720 - start)
    if (age < 0) {
      curve.getPoint(progress, sparks.group.position)
      sparks.update(progress * fuseTime, reduced)
    }
  }
  let points
  const p = new T.Vector3()
  function furnish() {
    points ??= cloud(scene)
    points.mesh.visible = false
    planted[0] ??= plantedRocket(scene)
    planted[0].model.visible = false
    return [points.mesh, planted[0].model]
  }
  function draw(shells, local, others) {
    used = 0
    for (const p of local ?? []) place(p)
    for (const { planted } of others ?? []) for (const q of planted ?? []) {
      if (!shells?.some(h => h.fuse && Math.hypot(h.x - q.x, h.z - q.z) < .03)) place(q)
    }
    for (const shot of shells ?? []) if (shot.age < 0) place(shot, shot.age)
    for (let i = used; i < planted.length; i++) planted[i].model.visible = false
    if (!shells?.length) {
      if (points) points.mesh.visible = false
      return
    }
    points ??= cloud(scene)
    points.mesh.visible = true
    const { dot } = points
    for (const shot of shells) {
      if (shot.age < 0) continue
      const t = shot.age - ascent
      if (t < .63) {
        if (t < 0) {
          rocketPath(shot, shot.age, p)
          dot(p.x, p.y, p.z, hot, .64, 1.4)
          dot(p.x, p.y, p.z, gold, 2.1, .52)
        }
        for (let i = 1; i <= 114; i++) {
          const u = i * .0055, age = shot.age - u
          if (age < 0 || age > ascent) continue
          rocketPath(shot, age, p)
          const a = age * 241 + shot.seed % 31
          dot(p.x + u * Math.sin(a), p.y - 2 * u * u, p.z + u * Math.cos(a),
            i < 15 ? hot : gold, .24 + u * .34, (1 - u / .63) * .95)
        }
      }
      if (t < 0) continue
      const { x, y, z } = shot.peak
      shot.stars ??= pattern(shot)
      if (!reduced && t < .45) dot(x, y, z, hot, 24, .64 * (1 - t / .45) ** 2)
      for (const star of shot.stars) {
        if (t > star.life + .42) continue
        const { vx, vy, vz, tint, phase, life } = star
        // Drag slows the initial bloom. Each ember drops after it leaves the trail.
        const shimmer = reduced || t < .72 ? 1 : .76 + .24 * Math.cos(phase + t * 24)
        for (let i = 0; i <= trail; i++) {
          const u = i / trail, age = t - .42 * u
          if (age < 0 || age > life) continue
          const travel = -Math.expm1(-1.03 * age) / 1.03
          const fade = Math.min(1, (life - age) * 1.5) * (1 - u) * shimmer
          dot(x + vx * travel + .69 * age * age, y + vy * travel - 2.8 * age * age - u * u,
            z + vz * travel, i < 8 || phase < 22 ? tint : gold,
            i ? .76 : 1.43, fade * (i ? .88 : 1.42))
        }
      }
    }
    points.finish()
  }
  return Object.assign(draw, { furnish })
}
