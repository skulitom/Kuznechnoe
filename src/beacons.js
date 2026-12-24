import * as T from 'three'

const { sin, cos, hypot, min, max, atan2 } = Math
export const column = { near: 70, far: 1100, tall: 78 }, lampFar = 900

// The smoke of every burning fire that is too far away to see the fire itself.
// A log makes a thicker column than sticks do.
export function columns(fires, eye) {
  const list = []
  for (const f of fires ?? []) {
    const d = hypot(f.x - eye.x, f.z - eye.z)
    if (!f.lit || f.heat < .15 || d < column.near || d > column.far) continue
    list.push({ x: f.x, y: f.y, z: f.z, d, thick: min(1, (d - column.near) / 45) * min(1, .4 + f.wood / 14) * f.heat })
  }
  return list.sort((a, b) => a.d - b.d).slice(0, 4)
}
// A friend's flashlight is a bright point when they look this way and a dim one
// when they look elsewhere.
export function lamps(friends, eye) {
  const list = []
  for (const p of friends ?? []) {
    const dx = eye.x - p.x, dz = eye.z - p.z, d = hypot(dx, dz)
    if (!p.torch || p.swimming && p.depth > .9 || d > lampFar || d < 1.2) continue
    const ahead = max(0, (-sin(p.yaw) * dx - cos(p.yaw) * dz) / d) * cos(p.pitch)
    // Close by it is right on the lens in their hand.
    const at = d < 30 && p.lamp || { x: p.x - .34 * sin(p.yaw), y: p.y + (p.seatYaw == null ? 1.25 - .8 * p.crouch : .95), z: p.z - .34 * cos(p.yaw) }
    list.push({ x: at.x, y: at.y, z: at.z, d, strength: .3 + .7 * ahead ** 4 })
  }
  return list
}

// How friends who have lost each other are found again from far away.
export function beaconView(scene, climate) {
  const uniforms = { clock: { value: 0 }, dark: { value: 0 }, daylight: climate.daylight, air: climate.air }
  const plane = new T.PlaneGeometry(2, 1).translate(0, .5, 0), pool = []
  const material = (vertexShader, fragmentShader, more) => new T.ShaderMaterial({ uniforms: { ...uniforms, much: { value: 0 }, seed: { value: 0 } }, transparent: true, depthWrite: false, vertexShader, fragmentShader, ...more })
  const make = kind => {
    const mesh = new T.Mesh(plane, kind === 'smoke' ? material(`
      varying vec2 at;
      void main() {
        at = position.xy;
        vec4 p = modelMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * viewMatrix * p;
      }`, `
      uniform float clock, much, seed, dark;
      uniform vec3 daylight;
      varying vec2 at;
      float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
      float wave(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f *= f * (3. - 2. * f);
        return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y);
      }
      void main() {
        float h = at.y, up = clock * .07;
        // It leans and widens on the way up, and comes apart at the top.
        float x = at.x - .34 * h * h - .1 * h * sin(h * 7. - clock * .35 + seed);
        float wide = .08 + .4 * h, body = 1. - smoothstep(.3, 1., abs(x) / wide);
        float curl = wave(vec2(x * 9., h * 13. - up * 13.)) * .6 + wave(vec2(x * 21., h * 27. - up * 20.)) * .4;
        float cover = much * body * smoothstep(.1, .55, curl + .45 * (1. - h)) * smoothstep(0., .05, h) * pow(1. - h, .5);
        if (cover < .004) discard;
        vec3 tone = vec3(.2, .21, .225) * (.45 + 1.1 * curl) * min(daylight, vec3(1.)) + vec3(1., .42, .13) * dark * .8 * exp(-h * 5.);
        gl_FragColor = vec4(tone, cover * .92);
        #include <colorspace_fragment>
      }`) : material(`
      varying vec2 at;
      void main() {
        at = vec2(position.x, position.y * 2. - 1.);
        vec4 eye = modelViewMatrix * vec4(0., 0., 0., 1.);
        // Never smaller than a few dots of the screen.
        eye.xy += at * max(.42, -eye.z * .017);
        // In front of the hand that holds it, which would cut into the glow.
        eye.z += min(.14, -.2 * eye.z);
        gl_Position = projectionMatrix * eye;
      }`, `
      uniform float much, dark;
      varying vec2 at;
      void main() {
        float r = length(at);
        if (r > 1.) discard;
        float star = smoothstep(.16, .06, r) * 1.4 + .5 * pow(1. - r, 3.);
        gl_FragColor = vec4(vec3(1., .95, .82) * star * much * mix(.45, 1.25, dark), 1.);
        #include <colorspace_fragment>
      }`, { blending: T.AdditiveBlending }))
    mesh.kind = kind
    mesh.renderOrder = 4
    mesh.frustumCulled = false
    scene.add(mesh)
    pool.push(mesh)
    return mesh
  }
  function show(kind, list, place) {
    const meshes = pool.filter(m => m.kind === kind)
    for (const m of meshes) m.visible = false
    list.forEach((it, i) => {
      const mesh = meshes[i] ?? make(kind)
      mesh.visible = true
      mesh.material.uniforms.much.value = it.strength ?? it.thick * Math.exp(-.35 * climate.air.value.x * it.d)
      mesh.material.uniforms.seed.value = it.x % 17
      mesh.position.set(it.x, it.y, it.z)
      place?.(mesh, it)
    })
  }
  // Returns whether anything here moves.
  return (friends, fires, eye, time, still) => {
    const light = climate.daylight.value, smoke = eye ? columns(fires, eye) : []
    uniforms.clock.value = still ? 0 : time % 3600
    uniforms.dark.value = 1 - min(1, max(light.r, light.g))
    show('lamp', eye ? lamps(friends, eye) : [])
    show('smoke', smoke, (mesh, it) => {
      mesh.position.y += 1.5
      mesh.scale.set(column.tall * .42, column.tall, 1)
      mesh.rotation.y = atan2(eye.x - it.x, eye.z - it.z)
    })
    return !still && smoke.length > 0
  }
}
