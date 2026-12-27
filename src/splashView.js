import * as T from 'three'

// Rings that spread over a lake, and the drops thrown up from it. Both move in
// the shader, so an effect writes its numbers once and costs nothing later.
const maxRings = 48, maxDrops = 640
const looks = {
  splash: { rings: [[3.4, 2.3, 0.9, 0], [2.3, 1.9, 0.75, 0.22]], drops: 130, up: 5.4, out: 1.7 },
  rise: { rings: [[1.9, 1.5, 0.6, 0]], drops: 34, up: 2.5, out: 1.2 },
  dip: { rings: [[1.8, 1.5, 0.6, 0]], drops: 14, up: 1.7, out: 1 },
  // The float comes down, or something touches it.
  plip: { rings: [[.85, 1.7, .5, 0], [.5, 1.3, .4, .3]], drops: 3, up: 1, out: .5 },
  bubble: { rings: [[2.6, 1, 0.75, 0]], drops: 3, up: 3.6, out: 1.4 },
}

export function splashView(scene, reduced) {
  const group = new T.Group()
  group.name = 'splashes'
  scene.add(group)
  const shared = { time: { value: 0 }, light: { value: new T.Color() }, pixels: { value: 1 } }
  const attribute = (geometry, name, count, size, Kind) => {
    const a = new Kind(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, a)
    return a
  }

  const sheet = new T.InstancedBufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3))
  sheet.setIndex([0, 1, 2, 0, 2, 3])
  sheet.instanceCount = maxRings
  const spot = attribute(sheet, 'spot', maxRings, 4, T.InstancedBufferAttribute)
  const ring = attribute(sheet, 'ring', maxRings, 3, T.InstancedBufferAttribute)
  const rings = new T.Mesh(sheet, new T.ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false,
    vertexShader: `uniform float time;
      attribute vec4 spot; attribute vec3 ring;
      varying vec2 at; varying float age, strength, away;
      void main() {
        away = distance(cameraPosition, spot.xyz + position * ring.x);
        age = (time - spot.w) / max(ring.y, .001);
        strength = ring.z;
        at = position.xz;
        gl_Position = age > 0. && age < 1.
          ? projectionMatrix * modelViewMatrix * vec4(spot.xyz + position * ring.x, 1.) : vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `uniform vec3 light;
      varying vec2 at; varying float age, strength, away;
      void main() {
        // The front slows down as it spreads and leaves lower waves behind it.
        float d = length(at), behind = .92 * pow(age, .62) - d;
        float wave = cos(behind * 34.) * exp(-behind * behind * 34.) * smoothstep(1., .9, d);
        float foam = (1. - smoothstep(.02, .3, age)) * (1. - smoothstep(.1, .34, d));
        // Right at the eyes of a swimmer a crest would fill the view.
        float alpha = strength * (.12 + .88 * smoothstep(.5, 2.4, away)) * pow(1. - age, 1.4) * max(.62 * abs(wave), .5 * foam);
        if (alpha < .004) discard;
        gl_FragColor = vec4(light * (wave > 0. || foam > .3 ? vec3(.74, .84, .86) : vec3(.02, .05, .055)), alpha);
        #include <colorspace_fragment>
      }`,
  }))
  rings.renderOrder = 91

  const spray = new T.BufferGeometry()
  attribute(spray, 'position', maxDrops, 3, T.BufferAttribute)
  const from = attribute(spray, 'from', maxDrops, 4, T.BufferAttribute)
  const push = attribute(spray, 'push', maxDrops, 4, T.BufferAttribute)
  const drops = new T.Points(spray, new T.ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false,
    vertexShader: `uniform float time, pixels;
      attribute vec4 from, push;
      void main() {
        float t = time - from.w;
        vec3 p = from.xyz + push.xyz * t - vec3(0., 4.9 * t * t, 0.);
        vec4 seen = modelViewMatrix * vec4(p, 1.);
        gl_Position = t > 0. && p.y >= from.y - .01 ? projectionMatrix * seen : vec4(2., 2., 2., 1.);
        gl_PointSize = clamp(push.w * pixels / max(.1, -seen.z), 1., 26.);
      }`,
    fragmentShader: `uniform vec3 light;
      void main() {
        vec2 c = gl_PointCoord - .5;
        float d = length(c);
        if (d > .5) discard;
        gl_FragColor = vec4(light * mix(vec3(.5, .62, .65), vec3(.95), smoothstep(.3, 0., length(c + .13))), .8 * smoothstep(.5, .32, d));
        #include <colorspace_fragment>
      }`,
  }))
  drops.renderOrder = 92
  for (const mesh of [rings, drops]) {
    mesh.frustumCulled = false
    group.add(mesh)
  }
  group.visible = false

  let nextRing = 0, nextDrop = 0, until = -Infinity
  const waiting = []
  function start({ kind, size, x, y, z }, time) {
    const look = looks[kind]
    for (const [wide, life, strength, delay] of look.rings) {
      const i = nextRing++ % maxRings
      spot.setXYZW(i, x, y + 0.012 + 0.002 * (i % 4), z, time + delay)
      ring.setXYZ(i, wide * size, life, strength)
      until = Math.max(until, time + delay + life)
    }
    spot.needsUpdate = ring.needsUpdate = true
    if (reduced) return
    const count = Math.ceil(look.drops * size)
    for (let n = 0; n < count; n++) {
      const i = nextDrop++ % maxDrops, a = Math.random() * 2 * Math.PI, lift = 0.25 + 0.75 * Math.random() ** 1.6
      const out = look.out * size * (0.25 + 0.75 * Math.random()), wide = 0.22 * size * Math.random()
      from.setXYZW(i, x + Math.cos(a) * wide, y, z + Math.sin(a) * wide, time)
      push.setXYZW(i, Math.cos(a) * out, look.up * size ** 0.6 * lift, Math.sin(a) * out, 0.012 + 0.03 * Math.random() ** 3)
    }
    from.needsUpdate = push.needsUpdate = true
  }
  return {
    group,
    add: event => waiting.push(event),
    draw(time, light, height) {
      if (!waiting.length && !group.visible) return
      for (const event of waiting) start(event, time)
      waiting.length = 0
      group.visible = time < until
      shared.time.value = time
      shared.light.value.copy(light)
      shared.pixels.value = height
    },
    moving: time => waiting.length > 0 || time < until,
  }
}
