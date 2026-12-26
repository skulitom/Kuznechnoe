import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { food } from './foodPlan.js'
import { late } from './liquid.js'
import { barkPaint, branchGeometry } from './stickModel.js'
import { bareOf, centres, most, spots, tall, thing, worn } from './snowmanPlan.js'
import { mostMarks } from './snowmen.js'
import { model } from './thingView.js'

// Balls of snow, what the snowmen are dressed in, and the way that the balls have come.
const { sin, cos, hypot, abs, min, max, exp, PI } = Math
const farDress = 70, neckTurn = new T.Quaternion()

// One lumpy ball for all of them, with a bit of straw here and there as it comes off a lawn.
function ballGeometry() {
  const geometry = mergeVertices(new T.IcosahedronGeometry(1, 15).deleteAttribute('uv').deleteAttribute('normal')), p = geometry.attributes.position, colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const lumps = sin(3.1 * x + 1.3) * cos(2.7 * y - .6) + .8 * sin(4.3 * z + 2.1 * x) * cos(3.9 * y + .4), dents = sin(11 * x + 5 * y) * cos(13 * z - 7 * y) + .7 * sin(19 * y + 9 * z) * cos(17 * x)
    const crumbs = sin(43 * x + 29 * y) * cos(47 * z - 31 * x)
    const r = 1 + .022 * lumps + .013 * dents + .006 * crumbs
    p.setXYZ(i, x * r, y * r, z * r)
    const shade = .965 + .02 * lumps + .025 * dents + .02 * crumbs
    colors.push(.905 * shade, .95 * shade, .995 * shade)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

// Close by it is as grainy as the snow on the ground, with a stalk or two rolled into it.
function ballMaterial() {
  const material = new T.MeshLambertMaterial({ userData: { ...late }, vertexColors: true })
  material.customProgramCacheKey = () => 'rolled-snow'
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vLump;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLump = position * length(instanceMatrix[0].xyz);')
    shader.fragmentShader = `varying vec3 vLump;
      float flake(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float crumb(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f *= f * (3. - 2. * f);
        vec2 o = vec2(0., 1.);
        return mix(mix(mix(flake(i), flake(i + o.yxx), f.x), mix(flake(i + o.xyx), flake(i + o.yyx), f.x), f.y),
          mix(mix(flake(i + o.xxy), flake(i + o.yxy), f.x), mix(flake(i + o.xyy), flake(i + o.yyy), f.x), f.y), f.z);
      }
      ` + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      float fine = 1. - smoothstep(2.5, 9., length(vViewPosition));
      float lumps = crumb(vLump * 26.);
      if (fine > 0.) {
        vec3 rough = vec3(crumb(vLump * 95.), crumb(vLump * 95. + 31.), crumb(vLump * 95. + 67.)) - .5;
        normal = normalize(normal + fine * (.24 * rough + .24 * (vec3(crumb(vLump * 38. + 5.), crumb(vLump * 38. + 19.), lumps) - .5)));
        diffuseColor.rgb *= 1. + fine * .06 * (crumb(vLump * 190.) - .5);
      }
      float stalk = smoothstep(.8, .86, crumb(vLump * vec3(70., 9., 62.) + 11.)) * smoothstep(.55, .75, crumb(vLump * 7. + 3.));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .23, .12), .55 * stalk * (1. - smoothstep(6., 16., length(vViewPosition))));`)
  }
  return material
}

// Darkens or lightens what is behind it, as footprints in the sand do, so that it is right at
// any hour. Loose snow lies along the edges, and between them last year's grass shows in places.
const trackMaterial = light => new T.ShaderMaterial({
  uniforms: { light }, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1,
  blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor,
  vertexShader: `
    attribute vec4 way;
    attribute vec3 kind;
    uniform vec3 light;
    varying vec2 at, lit, wide; varying vec3 vKind;
    void main() {
      // Across and along, in metres, and half the width.
      at = way.xy;
      wide = vec2(way.z, way.w);
      vKind = kind;
      // The sun across the track.
      lit = vec2(kind.x * light.x + kind.y * light.z, kind.y * light.x - kind.x * light.z);
      vec4 seen = modelViewMatrix * vec4(position, 1.);
      vKind.x = 1. - smoothstep(21., 28., length(seen.xyz));
      gl_Position = projectionMatrix * seen;
    }`,
  fragmentShader: `
    varying vec2 at, lit, wide; varying vec3 vKind;
    float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float grain(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f *= f * (3. - 2. * f);
      return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y);
    }
    // Height against the snow around it.
    float level(vec2 p) {
      float rough = (grain(p * 9.) - .5) * .07 + (grain(p * 31.) - .5) * .03;
      float edge = abs(p.x) - wide.x * .84 + rough;
      float bank = edge / .045;
      return -.05 * (1. - smoothstep(-.05, .015, edge)) * (.8 + .2 * grain(p * 17.)) + .02 * exp(-bank * bank) * (.5 + grain(p * 13. + 4.));
    }
    void main() {
      float here = level(at), step = .012;
      vec2 slope = (vec2(level(at + vec2(step, 0.)), level(at + vec2(0., step))) - here) / step;
      float shade = clamp(1. - dot(slope, lit) * .55, .62, 1.3);
      float deep = smoothstep(.012, .045, -here);
      // The bottom is pressed snow. Stalks and soil come through where it was thin.
      float thin = deep * smoothstep(.52, .74, .62 * grain(at * vec2(8., 5.) + 9.) + .38 * grain(at * 37.)) * wide.y;
      float straw = grain(at * vec2(90., 26.));
      vec3 color = mix(vec3(1.), vec3(.86, .9, .955), deep);
      color = mix(color, mix(vec3(.36, .33, .2), vec3(.68, .6, .38), straw), .72 * thin);
      color *= shade;
      gl_FragColor = vec4(.5 * pow(mix(vec3(1.), color, vKind.x), vec3(.4545)), .5);
    }`,
})

// The map of the sun's shadows is only drawn now and then, so a ball that rolls brings its own:
// dark where it touches the snow, and longer on the side away from the sun.
const shadeMaterial = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor,
  vertexShader: `
    varying vec2 at;
    void main() {
      at = position.xz;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
    }`,
  fragmentShader: `
    varying vec2 at;
    void main() {
      // The ball stands at the narrow end.
      vec2 p = at - vec2(0., -.38);
      p.y *= p.y > 0. ? .46 : 1.;
      float far = length(p) / .56, dark = .52 * pow(max(0., 1. - far * far), 1.6);
      gl_FragColor = vec4(.5 * pow(vec3(1. - dark) + dark * vec3(.02, .05, .12), vec3(.4545)), .5);
    }`,
})

export function snowmanView(scene, { reduced = false } = {}) {
  const group = new T.Group(), light = { value: new T.Vector3() }
  group.name = 'snowmen'
  // Taken apart and rolled away at any time, so nothing of it may count as a wall of the town.
  group.userData.loose = true
  group.visible = false
  scene.add(group)
  let balls, shades, track, position, way, kind, armShapes
  function furnish() {
    if (balls) return group
    balls = new T.InstancedMesh(ballGeometry(), ballMaterial(), most * tall)
    balls.receiveShadow = true
    balls.frustumCulled = false
    balls.count = 0
    balls.instanceMatrix.setUsage(T.DynamicDrawUsage)
    shades = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), shadeMaterial(), most)
    shades.frustumCulled = false
    shades.count = 0
    shades.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const geometry = new T.BufferGeometry(), index = [], attribute = (name, size) => {
      const a = new T.BufferAttribute(new Float32Array(mostMarks * 4 * size), size)
      geometry.setAttribute(name, a)
      return a
    }
    position = attribute('position', 3)
    way = attribute('way', 4)
    kind = attribute('kind', 3)
    for (let i = 0; i < mostMarks; i++) index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 1, 4 * i + 3, 4 * i + 2)
    geometry.setIndex(index)
    geometry.setDrawRange(0, 0)
    track = new T.Mesh(geometry, trackMaterial(light))
    track.frustumCulled = track.visible = false
    // Footprints go on top of it.
    track.renderOrder = -1
    group.add(balls, shades, track)
    return group
  }

  // ---- The way they came ----
  let base = 0, drawn = 0, seen = -1, cover
  const side = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz) || 1
    return [-dz / d, dx / d]
  }
  function lay(men, ground, fresh) {
    track.visible = men.marks.length > 1
    if (seen === men.revision && cover === fresh) return
    // During a thaw the old track would hang in the air. Refit it only
    // when the loose layer has changed by about half a centimetre.
    if (cover !== fresh) drawn = 0
    cover = fresh
    seen = men.revision
    if (!men.marks.length) {
      drawn = 0
      return
    }
    if (!drawn) base = drawn = men.marks[0].n
    for (let i = men.marks.length - 1; i >= 0 && men.marks[i].n >= drawn; i--) {
      const to = men.marks[i], { from } = to, k = (to.n - base) % mostMarks
      if (from) {
        // Bends join smoothly. After a sharp turn the next piece starts straight, or it would cross itself.
        const across = to.across = side(from, to), was = from.across, before = was && was[0] * across[0] + was[1] * across[1] > .4 ? was : across
        for (const [e, p, [sx, sz]] of [[0, from, before], [1, to, across]]) for (const u of [0, 1]) {
          const w = p.w * 1.18, off = (u ? 1 : -1) * w, x = p.x + sx * off, z = p.z + sz * off, n = 4 * k + 2 * e + u
          position.setXYZ(n, x, ground(x, z) + .012, z)
          way.setXYZW(n, off, p.along, p.w, p.bare ? 1 : 0)
          kind.setXYZ(n, sx, sz, 0)
        }
      } else for (let n = 4 * k; n < 4 * k + 4; n++) position.setXYZ(n, to.x, 0, to.z)
      position.addUpdateRange(12 * k, 12)
      way.addUpdateRange(16 * k, 16)
      kind.addUpdateRange(12 * k, 12)
    }
    drawn = men.marks.at(-1).n + 1
    position.needsUpdate = way.needsUpdate = kind.needsUpdate = true
    track.geometry.setDrawRange(0, 6 * min(mostMarks, drawn - base))
  }

  // ---- The balls ----
  const known = new Map(), at = new T.Vector3(), axis = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(), matrix = new T.Matrix4(), tilt = new T.Quaternion(), neck = new T.Vector3()
  // The same ball, once it lies on another one or is taken off again.
  function settle(list) {
    const spare = []
    for (const [id, was] of known) {
      const now = list.find(h => h.id === id)
      spare.push(...was.balls.splice(now ? now.balls.length : 0))
      if (now) continue
      was.dress?.removeFromParent()
      known.delete(id)
    }
    for (const h of list) {
      let is = known.get(h.id)
      if (!is) known.set(h.id, is = { balls: [], look: '' })
      while (is.balls.length < h.balls.length) {
        const r = h.balls[is.balls.length], k = spare.findIndex(b => abs(b.r - r) < .03 && hypot(b.p.x - h.x, b.p.z - h.z) < 3), [old] = k < 0 ? [] : spare.splice(k, 1)
        is.balls.push(old ? Object.assign(old, { from: old.p.clone(), t: reduced ? 1 : 0 }) : { r, p: new T.Vector3(NaN), q: new T.Quaternion().setFromEuler(new T.Euler(h.id * 1.7 + is.balls.length, h.id * 2.9, is.balls.length * 2.1)), t: 1 })
      }
    }
  }

  // ---- What it wears ----
  const outwards = (from, to) => new T.Quaternion().setFromUnitVectors(from, to.normalize()), x1 = new T.Vector3(1, 0, 0), y1 = new T.Vector3(0, 1, 0)
  function piece(id, scale = 1) {
    const one = model({ k: id, n: 1, r: id === 'burs' ? 1 : food(id)?.portions, t: 0 }), holder = new T.Group()
    // Whatever is held by its edge sits in its own middle here.
    const box = new T.Box3().setFromObject(one)
    one.position.sub(box.getCenter(at))
    holder.add(one)
    holder.scale.setScalar(scale)
    holder.traverse(o => { if (o.isMesh) o.receiveShadow = true })
    return { holder, size: box.getSize(new T.Vector3()) }
  }
  function dress(h) {
    const all = new T.Group(), head = new T.Group(), where = spots(h), low = centres(h.balls), top = h.balls.length - 1, under = h.balls[top] * .84
    head.position.y = low[top] - under
    // Its own left is where its right hand points for us, and it looks along -Z.
    const put = (parent, node, [u, v, w], y = 0) => {
      node.position.set(-u, v - y, -w)
      parent.add(node)
    }
    armShapes ??= [3, 8].map(seed => branchGeometry(seed, { length: .62, twigs: 3, thick: .0125, thin: .0055, sides: 6 }).translate(.27, 0, 0))
    for (let i = 0; i < h.arms; i++) {
      const arm = new T.Mesh(armShapes[i], barkPaint())
      arm.scale.setScalar(.75 + .8 * where.R)
      arm.quaternion.copy(outwards(x1, at.set(i ? -1 : 1, .52 + .14 * i, -.18)))
      put(all, arm, where.arms[i])
    }
    if (h.nose) {
      const { holder, size } = piece('carrot', 1.15 + 1.1 * where.r)
      // The thick end goes in, the tip looks a little up.
      holder.quaternion.copy(outwards(at.set(-1, 0, 0), axis.set(.06, .08, -1)))
      const [u, v, w] = where.nose[0]
      put(head, holder, [u, v, w + size.x * .4 * holder.scale.x], head.position.y)
    }
    for (const [part, parent, wide] of [['eyes', head, .17], ['buttons', all, .13]]) if (h[part]) where[part].forEach((spot, i) => {
      const id = thing(part, h[part]), made = piece(id), long = max(made.size.x, made.size.y, made.size.z)
      made.holder.scale.setScalar(max(1, wide * (part === 'eyes' ? where.r : where.R) / long))
      made.holder.rotation.set(1.3 * i, 2.1 * i + h.id, .7 * i)
      put(parent, made.holder, spot, parent === head ? head.position.y : 0)
    })
    if (h.hat) {
      const { holder, size } = piece(thing('hat', h.hat))
      // Flat things lie a little askew.
      const long = max(size.x, size.z)
      holder.scale.setScalar(long > .3 ? min(1, 2.7 * where.r / long) : 1.25)
      holder.rotation.set(-.12, .5 + h.id, .15)
      const [u, v, w] = where.hat[0]
      put(head, holder, [u, v + size.y * .35, w], head.position.y)
    }
    all.add(head)
    all.userData.head = head
    return all
  }

  let last = 0
  return Object.assign(function draw(s, men, ground, eye, time, sun, power) {
    const dt = min(.1, max(0, time - last)), list = men?.list ?? []
    last = time
    group.visible = s.season === 3 && (s.mode === 'walk' || s.mode === 'aerial') && (list.length > 0 || men?.marks.length > 0)
    if (!group.visible) {
      if (known.size && !list.length) settle(list)
      return
    }
    furnish()
    light.value.copy(sun).multiplyScalar(power / max(.35, sun.y))
    lay(men, ground, eye ? Math.round((s.freshSnow || 0) * 24) : -1)
    settle(list)
    const away = Math.atan2(-sun.x, -sun.z), slant = min(1.5, .35 + .55 * power * hypot(sun.x, sun.z) / max(.25, sun.y))
    let n = 0
    list.forEach((h, k) => {
      const { x, z } = men.centre(h), y = ground(x, z), up = centres(h.balls), is = known.get(h.id), top = up.length - 1
      const look = worn.map(part => h[part]).join() + h.balls.join()
      if (look !== is.look) {
        is.look = look
        is.dress?.removeFromParent()
        is.dress = bareOf(h) ? null : dress(h)
        if (is.dress) group.add(is.dress)
      }
      is.tip = (is.tip ?? h.tip) + (h.tip - (is.tip ?? h.tip)) * (reduced ? 1 : 1 - exp(-9 * dt))
      // The head leans to one side and a little back.
      tilt.setFromAxisAngle(axis.set(cos(h.yaw) * .35 + sin(h.yaw), 0, cos(h.yaw) - sin(h.yaw) * .35).normalize(), (h.id % 2 ? 1 : -1) * .15 * is.tip)
      is.balls.forEach((ball, i) => {
        const r = ball.r += (h.balls[i] - ball.r) * (abs(h.balls[i] - ball.r) < .001 ? 1 : 1 - exp(-8 * dt))
        at.set(x, y + up[i], z)
        if (i === top && i && is.tip) at.add(neck.set(0, .84 * r, 0).applyQuaternion(tilt)).y -= .84 * r
        if (ball.t < 1) {
          // Up in both arms, and down onto the other one.
          ball.t = min(1, ball.t + dt / .55)
          const k = ball.t * ball.t * (3 - 2 * ball.t), from = ball.from
          at.set(from.x + (at.x - from.x) * k, from.y + (at.y - from.y) * k + .16 * sin(PI * ball.t), from.z + (at.z - from.z) * k)
        }
        const dx = at.x - ball.p.x, dz = at.z - ball.p.z, d = hypot(dx, dz)
        if (d > .0001 && d < 1 && top === 0 && ball.t === 1) ball.q.premultiply(turn.setFromAxisAngle(axis.set(dz / d, 0, -dx / d), d / r))
        ball.p.copy(at)
        turn.copy(ball.q)
        if (i === top && i) turn.premultiply(tilt)
        // From this far it is smaller than a dot.
        if (!eye || hypot(x - eye.x, z - eye.z) < 220) balls.setMatrixAt(n++, matrix.compose(at, turn, size.setScalar(r)))
      })
      // Under the lowest one, along the slope.
      const wide = 1.75 * is.balls[0].r, long = wide * (1 + .5 * slant), low = is.balls[0].p, sx = low.x + sin(away) * .38 * long, sz = low.z + cos(away) * .38 * long
      const rise = (a, b) => (ground(sx + a, sz + b) - ground(sx - a, sz - b)) / hypot(2 * a, 2 * b)
      const v = axis.set(sin(away), rise(.4 * sin(away), .4 * cos(away)), cos(away)).normalize().clone(), u = at.set(cos(away), rise(.4 * cos(away), -.4 * sin(away)), -sin(away)).normalize()
      matrix.makeBasis(u, neck.crossVectors(v, u), v).scale(size.set(wide, 1, long)).setPosition(sx, ground(sx, sz) + .016, sz)
      shades.setMatrixAt(k, matrix)
      if (!is.dress) return
      is.dress.visible = !eye || hypot(eye.x - x, eye.z - z) < farDress
      is.dress.position.set(x, y, z)
      is.dress.rotation.y = h.yaw
      const { head } = is.dress.userData
      head.quaternion.copy(turn.setFromAxisAngle(y1, -h.yaw).multiply(tilt).multiply(neckTurn.setFromAxisAngle(y1, h.yaw)))
    })
    shades.count = list.length
    shades.visible = list.length > 0
    if (list.length) shades.instanceMatrix.needsUpdate = true
    balls.count = n
    balls.visible = n > 0
    if (n) balls.instanceMatrix.needsUpdate = true
  }, { furnish, group })
}
