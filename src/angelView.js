import * as T from 'three'
import { across, armAngle, legAngle, most, steps } from './angelPlan.js'
import { printFade, printHeight } from './snowImprint.js'
import { wornHat } from './hats.js'
import { trailWalker } from './trailWalker.js'

// A patch of snow around each angel, from above the hands to beyond the heels.
const wide = 2.3, top = -.66, long = 2.5, cells = 12, side = cells + 1, points = side * side

// The hollow is worked out from the same joints as the figure that made it. On
// a lake the sleeves and the heels scrape a thin cover off the dark ice, on
// land they press into deep snow.
const material = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1,
  vertexShader: `
    attribute vec2 spot;
    attribute vec4 made;
    attribute vec4 way;
    varying vec2 at;
    varying vec4 vMade, vWay;
    void main() {
      at = spot;
      vMade = made;
      vWay = vec4(way.xyz, 1. - way.w * ${printFade});
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: `
    varying vec2 at;
    varying vec4 vMade, vWay;
    float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float grain(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f *= f * (3. - 2. * f);
      return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y);
    }
    // How deep the snow is pressed, how much of it is scraped off, and what was
    // pushed up along the edge.
    vec3 hollow(vec2 p) {
      float seed = vWay.z, rub = vMade.z;
      float lumps = grain(p * 7. + seed), crumbs = grain(p * 38. + seed);
      float wavy = grain(p * 3.1 - seed) - .5, rough = (lumps - .5) * .05 + (crumbs - .5) * .018 + wavy * .05;
      // A thick coat, wider at the shoulders than at the waist, then the collar
      // and the hat.
      vec2 b = abs(p - vec2(0., .26)) - vec2(.1 - .05 * p.y + .07 * smoothstep(.3, .56, p.y), .19);
      float body = 1. - smoothstep(-.055, .035, length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .125 + rough);
      float collar = 1. - smoothstep(-.02, .045, max(abs(p.x) - .062, abs(p.y + .13) - .1) + rough);
      float head = 1. - smoothstep(.085, .15, length((p - vec2(0., -.27)) * vec2(1., .84)) + rough);
      head = max(head, .8 * collar);
      // Around the shoulder, from the hip outwards and up past the ears.
      float hand = p.x < 0. ? 0. : 9.;
      vec2 q = vec2(abs(p.x) - .235, p.y);
      float r = length(q), a = atan(q.x, q.y), far = vMade.x;
      float fan = smoothstep(-.02, .16, a) * (1. - smoothstep(far - .02, far + .11, a + rough));
      float reach = 1. - smoothstep(.685, .725, r + rough * .5);
      // Folds of the sleeve and the cuff draw rings that hold for most of the way.
      float rings = .62 * grain(vec2(r * 21. + hand, a * .9 + seed)) + .38 * grain(vec2(r * 47. + hand, a * 1.7 - seed));
      float glove = smoothstep(.575, .62, r);
      float sleeve = fan * reach * smoothstep(.03, .15, r);
      float armOff = sleeve * smoothstep(.62 - .055 * rub, .78 - .045 * rub, rings + .3 * glove + .12 * (crumbs - .5));
      float armIn = sleeve * (.42 + .4 * rings + .24 * glove);
      // Around the hip. The heels dig in, the calves only brush the top.
      q = vec2(abs(p.x) - .105, p.y - .5);
      r = length(q);
      a = atan(q.x, q.y);
      far = vMade.y;
      fan = smoothstep(-.17, -.05, a) * (1. - smoothstep(far - .01, far + .07, a + rough));
      float heel = fan * smoothstep(.868, .885, r + rough * .3) * (1. - smoothstep(.915, .932, r + rough * .3));
      float calf = fan * smoothstep(.1, .3, r) * (1. - smoothstep(.86, .9, r));
      // Trousers drag only in places, in arcs like the sleeves.
      float patches = .5 * grain(vec2(r * 17. + hand, a * 2.1 + seed)) + .22 * grain(vec2(r * 44. - hand, a * 3. + seed)) + .28 * lumps;
      float legOff = max(heel * (.78 + .22 * crumbs), calf * smoothstep(.62 - .022 * rub, .74 - .02 * rub, patches + .1 * (crumbs - .5)));
      float legIn = max(heel, calf * (.3 + .4 * patches));
      // Loose snow lies where the hands and the heels turned back.
      q = vec2(abs(p.x) - .235, p.y);
      float d = length(q), e = atan(q.x, q.y);
      float swept = smoothstep(-.02, .2, e) * (1. - smoothstep(vMade.x + .06, vMade.x + .2, e));
      float bank = swept * smoothstep(.69, .75, d) * (1. - smoothstep(.76, .85, d + .05 * lumps));
      bank = max(bank, reach * smoothstep(.12, .3, d) * smoothstep(vMade.x, vMade.x + .09, e) * (1. - smoothstep(vMade.x + .1, vMade.x + .24, e + .1 * lumps)));
      bank = max(bank, .8 * fan * smoothstep(.925, .96, r) * (1. - smoothstep(.965, 1.03, r)));
      float deep = max(max(body, .9 * head), max(armIn, .85 * legIn));
      float off = max(max(armOff, legOff), body * .8 * smoothstep(.6, .85, lumps * .55 + crumbs * .45));
      return vec3(deep, off, bank * (1. - deep) * (.55 + .45 * crumbs));
    }
    void main() {
      float step = max(.008, fwidth(at.x) + fwidth(at.y));
      vec3 here = hollow(at), beside = hollow(at + vec2(step, 0.)), ahead = hollow(at + vec2(0., step));
      float ice = vMade.w;
      float height = here.z * .45 - here.x;
      vec2 slope = (vec2(beside.z * .45 - beside.x, ahead.z * .45 - ahead.x) - height) / step;
      // The low sun across the edges, in the angel's own directions.
      vec2 sun = vec2(dot(sunRay.xz, vWay.xy), dot(sunRay.xz, vec2(-vWay.y, vWay.x) * -1.));
      sun /= max(length(sun), .001);
      float lit = -dot(slope, sun) * mix(.042, .02, ice);
      float shade = clamp(max(-lit, 0.) + here.x * mix(.2, .07, ice), 0., .62);
      float shine = clamp(max(lit, 0.) * .8 + here.z * mix(.3, .42, ice), 0., .6);
      vec3 color = mix(vec3(.235, .335, .5), vec3(.9, .945, 1.), shine / (shade + shine + .001));
      float cover = max(shade, shine);
      // Clear ice under thin snow looks grey, with scratches and dust left on it.
      float bare = ice * here.y * .8;
      vec3 glass = mix(vec3(.17, .24, .275), vec3(.31, .395, .435), grain(at * 23. + vWay.z) * .7 + grain(at * 90.) * .3);
      float alpha = bare + cover * (1. - bare);
      gl_FragColor = vec4((glass * bare + color * cover * (1. - bare)) / max(alpha, .001), alpha * vWay.w);
      #include <colorspace_fragment>
    }`,
})

export function angelView(scene, { ready = () => {}, reduced, snowDepth }) {
  const geometry = new T.BufferGeometry(), mesh = new T.Mesh(geometry, material())
  mesh.frustumCulled = mesh.visible = false
  // Footprints go on top.
  mesh.renderOrder = -1
  scene.add(mesh)
  const attribute = (name, size) => geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(most * points * size), size).setUsage(T.DynamicDrawUsage)).attributes[name]
  let position, spot, made, way, me, base
  function furnish() {
    if (position) return mesh
    position = attribute('position', 3)
    if (snowDepth) base = new Float32Array(most * points)
    spot = attribute('spot', 2)
    made = attribute('made', 4)
    way = attribute('way', 4)
    const index = []
    for (let k = 0; k < most; k++) for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
      const a = k * points + i * side + j
      index.push(a, a + side, a + 1, a + 1, a + side, a + side + 1)
    }
    geometry.setIndex(index)
    geometry.setDrawRange(0, 0)
    return mesh
  }
  const laid = []
  function lay(k, angel, player) {
    const c = Math.cos(angel.yaw), n = Math.sin(angel.yaw), seed = 1 + Math.abs(angel.x * 7.13 + angel.z * 3.7) % 40
    for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
      const u = (j / cells - .5) * wide, v = top + i / cells * long, at = across(angel, u, v), p = k * points + i * side + j
      const y = player.snowGround(at.x, at.z)
      if (base) base[p] = y
      position.setXYZ(p, at.x, y + .014, at.z)
      spot.setXY(p, u, v)
      way.setXYZW(p, c, -n, seed, 0)
    }
    laid[k] = { angel, arm: 0, leg: 0, rub: 0, ice: player.waterAt(angel.x, angel.z) ? 1 : 0, shown: '' }
  }
  let drawnAt = 0
  // Your own sleeves and boots, too. Only the head is where the view is.
  function body(s, slot, dt) {
    if (!me) return
    if (!s.seat?.snow || s.mode !== 'walk') return me.update(null)
    me.update({ x: s.x, y: s.seat.y, z: s.z, yaw: s.yaw, pitch: s.pitch, crouch: 0, depth: 0, seatYaw: s.seat.yaw, lying: true, sweep: s.sweep, pack: s.pack, hat: wornHat(s, slot), top: s.top, bottom: s.bottom, canvas: s.canvas }, dt, slot, null)
  }
  return Object.assign(function draw(s, angels, player, slot, time) {
    const dt = Math.min(.1, Math.max(0, time - drawnAt))
    drawnAt = time
    if (angels?.ready && !me) {
      me = trailWalker(reduced, true)
      ready(me.root)
    }
    body(s, slot, dt)
    const list = angels?.list ?? []
    mesh.visible = list.length > 0 && s.season === 3 && (s.mode === 'walk' || s.mode === 'aerial')
    if (!mesh.visible) return
    furnish()
    const cover = s.mode === 'walk' ? Math.round((s.freshSnow || 0) * 255) : -1
    let moved = false, settled = false
    list.forEach((angel, k) => {
      if (laid[k]?.angel !== angel) {
        lay(k, angel, player)
        moved = true
        // One that has been here for a while is not swept again.
        if (!angels.busy || angel.rub) Object.assign(laid[k], { arm: angel.arm, leg: angel.leg, rub: angel.rub })
      }
      const was = laid[k], f = reduced ? 1 : 1 - Math.exp(-9 * dt)
      // A thaw moves the surface without restarting a sweep.
      if (snowDepth && was.cover !== cover) {
        for (let p = k * points; p < (k + 1) * points; p++) {
          const x = position.getX(p), z = position.getZ(p)
          const depth = cover < 0 ? 0 : snowDepth(x, z)
          position.setY(p, printHeight(base[p], x, z, snowDepth, depth))
          way.setW(p, depth > 0 ? 1 : 0)
        }
        was.cover = cover
        settled = true
      }
      for (const key of ['arm', 'leg', 'rub']) was[key] = Math.abs(angel[key] - was[key]) < .02 ? angel[key] : was[key] + (angel[key] - was[key]) * f
      const now = [was.arm, was.leg, was.rub].join()
      if (now === was.shown) return
      was.shown = now
      for (let p = k * points; p < (k + 1) * points; p++) made.setXYZW(p, armAngle(was.arm / steps), legAngle(was.leg / steps), Math.min(1, was.rub / 5) * 5, was.ice)
      made.needsUpdate = true
    })
    if (moved) spot.needsUpdate = true
    if (moved || settled) position.needsUpdate = way.needsUpdate = true
    geometry.setDrawRange(0, list.length * cells * cells * 6)
  }, { furnish })
}
