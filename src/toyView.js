import * as T from 'three'
import { slowing } from './toyPlan.js'

// Soap bubbles and drops of water. Each writes its numbers once, and the
// graphics card moves them from there.
const maxBubbles = 256, maxDrops = 640

export function toyView(scene) {
  const group = new T.Group()
  group.name = 'soap and water'
  scene.add(group)
  const shared = { time: { value: 0 }, light: { value: new T.Color() }, pixels: { value: 1 } }
  function pool(count, names, material) {
    const geometry = new T.BufferGeometry(), sets = {}
    for (const name of ['position', ...names]) {
      const size = name === 'position' ? 3 : 4
      sets[name] = new T.BufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage)
      geometry.setAttribute(name, sets[name])
    }
    const points = new T.Points(geometry, new T.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, ...material }))
    points.frustumCulled = false
    points.renderOrder = 92
    group.add(points)
    let next = 0
    return { points, put(...rows) {
      names.forEach((name, k) => {
        sets[name].setXYZW(next, ...rows[k])
        sets[name].needsUpdate = true
      })
      next = (next + 1) % count
    } }
  }
  const bubbles = pool(maxBubbles, ['from', 'push', 'fate'], {
    vertexShader: `uniform float time, pixels;
      attribute vec4 from, push, fate;
      varying float seed, thin, far;
      void main() {
        float t = time - from.w, life = fate.x;
        seed = fate.y;
        float d = (1. - exp(-${slowing} * t)) / ${slowing}, loose = min(1., t);
        vec3 p = from.xyz + push.xyz * d + vec3(.09 * loose * sin(1.1 * t + seed), .07 * sin(7.3 * seed) * t + .035 * loose * sin(1.9 * t + 2. * seed), .09 * loose * cos(.9 * t + 1.7 * seed));
        vec4 seen = modelViewMatrix * vec4(p, 1.);
        // It swells as it leaves the ring, and is gone in a blink.
        float burst = smoothstep(life - .07, life, t);
        thin = (1. - burst) * smoothstep(0., .1, t);
        far = -seen.z;
        gl_Position = life > 0. && t > 0. && t < life ? projectionMatrix * seen : vec4(2., 2., 2., 1.);
        gl_PointSize = clamp(2. * push.w * (.35 + .65 * smoothstep(0., .3, t)) * (1. + .5 * burst) * pixels / max(.1, -seen.z), 1.5, 220.);
      }`,
    fragmentShader: `uniform vec3 light;
      varying float seed, thin, far;
      void main() {
        vec2 at = gl_PointCoord * 2. - 1.;
        float r = length(at);
        if (r > 1.) discard;
        float edge = smoothstep(1., .93, r), rim = pow(r, 5.);
        // Colours slide round the skin like oil on water.
        float a = atan(at.y, at.x), film = 3.1 * r * r + 1.2 * sin(a + seed) + seed;
        vec3 tint = .62 + .38 * cos(vec3(0., 2.1, 4.2) + film * 2.);
        float window = smoothstep(.2, .08, length((at - vec2(-.4, -.46)) * vec2(1., .72))) + .45 * smoothstep(.13, .04, length((at - vec2(.42, .46)) * vec2(.8, 1.)));
        float alpha = edge * thin * (.07 + .62 * rim + .85 * window);
        gl_FragColor = vec4(light * mix(tint * 1.05, vec3(1.25), min(1., window)), alpha);
        #include <colorspace_fragment>
      }`,
  })
  const drops = pool(maxDrops, ['from', 'push', 'fate'], {
    vertexShader: `uniform float time, pixels;
      attribute vec4 from, push, fate;
      varying float near;
      void main() {
        float t = time - from.w;
        vec4 seen = modelViewMatrix * vec4(from.xyz + push.xyz * t - vec3(0., 4.905 * t * t, 0.), 1.);
        near = smoothstep(.2, .7, -seen.z);
        gl_Position = fate.x > 0. && t > 0. && t < fate.x ? projectionMatrix * seen : vec4(2., 2., 2., 1.);
        gl_PointSize = clamp(2. * push.w * pixels / max(.1, -seen.z), 1.5, 40.);
      }`,
    fragmentShader: `uniform vec3 light;
      varying float near;
      void main() {
        vec2 at = gl_PointCoord * 2. - 1.;
        float r = length(at);
        if (r > 1.) discard;
        float shine = smoothstep(.55, .1, length(at - vec2(-.25, -.3)));
        gl_FragColor = vec4(light * mix(vec3(.5, .68, .78), vec3(1.1), .25 + .75 * shine), near * smoothstep(1., .7, r) * (.5 + .45 * shine));
        #include <colorspace_fragment>
      }`,
  })
  let quiet = true
  group.visible = false
  return {
    group,
    draw(toys, daylight, pixels) {
      const { fresh, now } = toys, any = toys.bubbles.length || toys.drops.length
      if (!any && quiet) return
      for (const b of fresh.bubbles.splice(0)) bubbles.put([b.x, b.y, b.z, b.born], [b.vx, b.vy, b.vz, b.size], [b.life, b.seed, 0, 0])
      for (const d of fresh.drops.splice(0)) drops.put([d.x, d.y, d.z, d.born], [d.vx, d.vy, d.vz, d.size], [d.life, 0, 0, 0])
      quiet = !any
      group.visible = !!any
      bubbles.points.visible = toys.bubbles.length > 0
      drops.points.visible = toys.drops.length > 0
      shared.time.value = now
      shared.light.value.copy(daylight).multiplyScalar(.86).addScalar(.14)
      shared.pixels.value = pixels
    },
  }
}
