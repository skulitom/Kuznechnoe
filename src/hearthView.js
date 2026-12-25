import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { stepwise } from './frameBudget.js'
import { late } from './liquid.js'
import { camps, glow, log, logsAt, most, ring } from './firePlan.js'
import { branchGeometry } from './stickModel.js'
import { boundFurniture } from './spatialBatches.js'

const { sin, cos, PI, min, max, hypot, abs, atan2, floor } = Math
const dice = n => {
  const v = sin(n * 91.7 + 1.3) * 43758.5453
  return v - floor(v)
}
const seenFrom = 130, drawn = 4
// Room for the tallest flames.
const box = { wide: 1, tall: 1.4 }

// Smooth noise that repeats, read by the flames, the embers and the smoke.
let clouds
function noise() {
  if (clouds) return clouds
  const n = 32, data = new Uint8Array(n ** 3)
  for (let i = 0; i < data.length; i++) data[i] = 255 * dice(i * .7317)
  clouds = new T.Data3DTexture(data, n, n, n)
  clouds.format = T.RedFormat
  clouds.minFilter = clouds.magFilter = T.LinearFilter
  clouds.wrapS = clouds.wrapT = clouds.wrapR = T.RepeatWrapping
  clouds.unpackAlignment = 1
  clouds.needsUpdate = true
  return clouds
}
const sampler = `
  precision highp sampler3D;
  uniform sampler3D clouds;
  float cloud(vec3 p) {
    vec3 q = p + .5, i = floor(q), f = q - i;
    return texture(clouds, (i + f * f * (3. - 2. * f) - .5) / 32.).r;
  }`

// Field stones in a ring, sooty where they face the fire.
function stoneRing() {
  const parts = [], count = 11, swatch = new T.Color(), soot = new T.Color(0x1d1a18), spot = new T.Vector3()
  for (let i = 0; i < count; i++) {
    const size = .1 + .045 * dice(i + 1), a = 2 * PI * (i + .3 * dice(i * 3)) / count, r = ring - .02 + .05 * dice(i * 5)
    const g = new T.IcosahedronGeometry(1, 2), { position } = g.attributes, colour = new Float32Array(position.count * 3)
    const base = [0x8d8480, 0x9a7f76, 0x75726f, 0x857a74][i % 4]
    for (let k = 0; k < position.count; k++) {
      spot.fromBufferAttribute(position, k)
      const bump = 1 + .13 * sin(spot.x * 3.1 + i) * cos(spot.y * 2.7 - i) + .07 * sin(spot.z * 6.3 + i * 2 + spot.x * 4)
      spot.multiplyScalar(bump).multiply({ x: size * (1 + .3 * dice(i * 7)), y: size * (.72 + .22 * dice(i * 11)), z: size })
      spot.applyAxisAngle({ x: 0, y: 1, z: 0 }, 6.28 * dice(i * 13))
      spot.set(spot.x + sin(a) * r, spot.y + size * .42, spot.z + cos(a) * r)
      position.setXYZ(k, spot.x, spot.y, spot.z)
      const grain = .8 + .35 * dice(floor(spot.x * 130) + 17 * floor(spot.y * 130) + 291 * floor(spot.z * 130))
      const inner = min(1, max(0, (r + .015 - hypot(spot.x, spot.z)) * 15)) * .8
      swatch.set(base).multiplyScalar(grain).lerp(soot, inner)
      colour.set([swatch.r, swatch.g, swatch.b], 3 * k)
    }
    g.setAttribute('color', new T.BufferAttribute(colour, 3))
    g.deleteAttribute('uv')
    g.computeVertexNormals()
    parts.push(g)
  }
  return mergeGeometries(parts)
}
// Ash heaped a little in the middle, with lumps of charcoal in it. The lumps
// are marked with one in `char`, and so are the parts that glow.
function ashBed() {
  const swatch = new T.Color(), dark = new T.Color(0x211d1b)
  const g = new T.RingGeometry(.001, ring - .015, 30, 9).rotateX(-PI / 2), { position } = g.attributes, colour = new Float32Array(position.count * 3), char = new Float32Array(position.count)
  for (let k = 0; k < position.count; k++) {
    const x = position.getX(k), z = position.getZ(k), r = hypot(x, z) / ring
    position.setY(k, .012 + .055 * max(0, 1 - r * r) + .012 * sin(x * 37) * cos(z * 41) * (1 - r))
    swatch.set(0x6f6a66).multiplyScalar(.62 + .5 * dice(k * 3.1)).lerp(dark, min(1, .35 + r * r * .7))
    colour.set([swatch.r, swatch.g, swatch.b], 3 * k)
    char[k] = max(0, 1 - r * 1.25)
  }
  g.setAttribute('color', new T.BufferAttribute(colour, 3))
  g.setAttribute('char', new T.BufferAttribute(char, 1))
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  const lumps = Array.from({ length: 26 }, (_, i) => {
    const size = .018 + .022 * dice(i + 40), a = i * 2.4, r = .3 * Math.sqrt((i + .5) / 26)
    const lump = new T.IcosahedronGeometry(size, 0).scale(1.5, .75, 1).rotateY(i * 1.7).translate(sin(a) * r, .045 + .05 * (1 - r / .3) + .01 * dice(i), cos(a) * r), n = lump.attributes.position.count
    lump.deleteAttribute('uv')
    lump.computeVertexNormals()
    lump.setAttribute('color', new T.BufferAttribute(new Float32Array(3 * n).fill(.012), 3))
    lump.setAttribute('char', new T.BufferAttribute(new Float32Array(n).fill(1), 1))
    return lump
  })
  return mergeGeometries([g.toNonIndexed(), ...lumps])
}

// Wood, stone and ash that char and glow. The glow is not dimmed at night.
function glowing(uniforms, wood) {
  const material = new T.MeshLambertMaterial({ userData: { ...late }, vertexColors: true })
  material.customProgramCacheKey = () => 'hearth-' + wood
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = `${wood ? 'varying float vUp;' : 'attribute float char; varying float vChar;'} varying vec3 vHere;\n` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec4 stood = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        stood = instanceMatrix * stood;
      #endif
      vHere = stood.xyz;
      ${wood ? 'vUp = stood.y;' : 'vChar = char;'}`)
    shader.fragmentShader = sampler + `
      uniform vec4 state;
      uniform float clock, snowy;
      varying vec3 vHere;
      ${wood ? 'varying float vUp;' : 'varying float vChar;'}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float grain = cloud(vHere * 34.) * .6 + cloud(vHere * 83. + 9.) * .4;
      ${wood ? `
      // Burnt from the middle outwards.
      float burnt = state.z * smoothstep(.62, .2, length(vHere.xz) + .25 * vUp + .3 * (grain - .5));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .016, .015) + .05 * step(.72, grain), burnt);` : `
      diffuseColor.rgb = mix(vec3(.052, .043, .034), diffuseColor.rgb, .25 + .75 * state.z);`}
    `).replace('#include <opaque_fragment>', `
      {
        float breath = .5 + .5 * cloud(vec3(vHere.x * 9., clock * .55, vHere.z * 9.)) + .22 * sin(clock * 1.3 + vHere.x * 14.);
        ${wood ? `
        float live = burnt * max(state.x, .8 * state.y) * smoothstep(.42, .74, grain + .22 * breath) * smoothstep(.5, .05, vUp);` : `
        float live = vChar * state.y * smoothstep(.3, .78, grain * .75 + .38 * breath) * (.35 + .65 * vChar);`}
        outgoingLight += live * mix(vec3(1.15, .13, .015), vec3(1.7, .62, .14), live * breath) / max(daylight, vec3(.12));
      }
      ${wood ? '' : 'outgoingLight = mix(outgoingLight, vec3(.86, .9, .96) * (.55 + .45 * grain), snowy * (1. - vChar * .3));'}
      #include <opaque_fragment>`)
  }
  return material
}

// The flames fill a box above the wood, and are looked through step by step.
function flameMaterial(uniforms, steps) {
  return new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: T.FrontSide, defines: { STEPS: steps },
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      varying vec3 vAt;
      varying vec3 vFrom;
      void main() {
        vAt = position;
        vFrom = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: sampler + `
      uniform vec4 state, air;
      uniform float clock, bright;
      uniform vec2 lean;
      varying vec3 vAt, vFrom;
      const vec3 half_ = vec3(${(box.wide / 2).toFixed(3)}, ${(box.tall / 2).toFixed(3)}, ${(box.wide / 2).toFixed(3)});
      float heat(vec3 p, out float up) {
        float tall = .22 + .8 * state.x;
        up = p.y / tall;
        if (up < 0. || up > 1.25) return 0.;
        // The wind carries the tips along.
        p.xz -= lean * up * up;
        float t = clock;
        float wide = cloud(vec3(p.x * 4.3, p.y * 2.5 - t * 2.2, p.z * 4.3));
        float fine = cloud(vec3(p.x * 10.5 + 7., p.y * 5.2 - t * 4.4, p.z * 10.5));
        p.xz += (vec2(wide, cloud(vec3(p.z * 4.3, p.y * 2.5 - t * 2. + 11., p.x * 4.3))) - .5) * .27 * (.15 + up);
        float r = length(p.xz), body = mix(.3, .035, smoothstep(.02, 1.02, up)) * (.62 + .5 * state.x);
        // Tongues: where the noise is low the flame is cut away, more so higher up.
        float edge = 1. - r / body;
        return clamp(edge * 1.25 + (wide - .5) * 1.9 + (fine - .5) * (1.2 + 1.1 * up) - up * .62 + .04, 0., 1.) * smoothstep(1.16, .74, up) * smoothstep(-.02, .1, p.y) * smoothstep(.42, .29, r - .12 * up);
      }
      void main() {
        vec3 way = normalize(vAt - vFrom), centre = vec3(0., half_.y, 0.);
        // From the camera, or from the near side of the box, to the far side.
        vec3 inv = 1. / way, a = (centre - half_ - vFrom) * inv, b = (centre + half_ - vFrom) * inv;
        vec3 low = min(a, b), high = max(a, b);
        float near = max(0., max(low.x, max(low.y, low.z))), far = min(high.x, min(high.y, high.z));
        // Only as far to each side of the flame as it reaches at that height,
        // which keeps the steps short where the tongues are thin.
        float flat_ = max(length(way.xz), .02), tall = .22 + .8 * state.x;
        float beside = -dot(vFrom.xz, way.xz) / (flat_ * flat_), height = clamp((vFrom.y + way.y * beside) / tall, 0., 1.1);
        beside = -dot(vFrom.xz - lean * height * height, way.xz) / (flat_ * flat_);
        height = (vFrom.y + way.y * beside) / tall - .4 * abs(way.y) / (flat_ * tall);
        float reach = mix(.47, .25, smoothstep(.45, 1., height)) / flat_;
        near = max(near, beside - reach);
        far = min(far, beside + reach);
        if (far <= near) discard;
        float span = (far - near) / float(STEPS);
        float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        vec3 light = vec3(0.);
        float clear_ = 1.;
        for (int i = 0; i < STEPS; i++) {
          vec3 p = vFrom + way * (near + span * (float(i) + jitter));
          float up, h = heat(p, up);
          if (h <= 0.) continue;
          // Yellow and nearly white inside, orange around it, red at the tips.
          vec3 colour = mix(vec3(1., .1, .008), vec3(1., .34, .035), smoothstep(.04, .5, h));
          colour = mix(colour, vec3(1., .7, .26), smoothstep(.45, 1., h) * (1. - .5 * up));
          // Close to the wood it is thin and blue.
          colour = mix(colour, vec3(.3, .34, .8), .5 * smoothstep(.1, .0, up) * (1. - h));
          float cover = 1. - exp(-h * span * (7. + 9. * h));
          light += clear_ * cover * colour * (.8 + .75 * h);
          clear_ *= 1. - cover * .7;
        }
        float strength = smoothstep(.0, .12, state.x);
        float mist = exp(-air.x * length(vFrom - vAt));
        gl_FragColor = vec4(light * (1. + .25 * bright), 1. - clear_) * strength * mist;
        if (gl_FragColor.a < .003) discard;
        #include <colorspace_fragment>
      }`,
  })
}

// Smoke, sparks and the halo are all cards that move by themselves.
const card = `
  attribute float seed;
  uniform float clock, fresh, bright;
  uniform vec4 state, air;
  uniform vec2 lean;
  varying vec2 at;
  varying vec4 tone;
  float dice(float k) { return fract(sin(seed * 91.7 + k * 37.3) * 43758.5453); }`
function cards(count, material) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1))
  g.instanceCount = count
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  return mesh
}
const smokeMaterial = (uniforms, count) => new T.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: card + `
    varying float vSeed;
    void main() {
      float life = 8.5, age = fract(clock / life + (seed + .4 * dice(1.)) / ${count}.), t = age * life;
      float rise = .35 + .5 * state.x + t * (.66 + .1 * dice(2.)) - .012 * t * t;
      vec3 p = vec3((dice(3.) - .5) * .16, rise, (dice(4.) - .5) * .16);
      p.xz += lean * (1.4 + 1.3 * t) * (.5 + .12 * t) + .1 * t * vec2(sin(clock * .5 + seed * 2.), cos(clock * .43 + seed * 3.)) * .5;
      float size = .16 + .21 * t;
      vec4 eye = modelViewMatrix * vec4(p, 1.);
      eye.xy += position.xy * size;
      gl_Position = projectionMatrix * eye;
      at = position.xy;
      vSeed = seed + floor(clock / life + (seed + .4 * dice(1.)) / ${count}.) * 7.;
      // state.w is how much of it there is.
      float cover = state.w * smoothstep(0., .22, age) * pow(1. - age, 1.4) * smoothstep(.3, 1.2, -eye.z) * exp(-air.x * -eye.z);
      // Lit by the flames below, and by the sky higher up.
      tone = vec4(vec3(1., .5, .2) * state.x * .5 * exp(-t * 1.7), cover);
    }`,
  fragmentShader: sampler + `
    uniform vec3 daylight;
    uniform float clock;
    varying vec2 at;
    varying vec4 tone;
    varying float vSeed;
    void main() {
      float r = dot(at, at);
      if (r > 1. || tone.a < .002) discard;
      float curl = cloud(vec3(at * 2.3 + vSeed * 3.7, vSeed + clock * .22)) * .6 + cloud(vec3(at * 5.3 - vSeed, vSeed * 2. - clock * .3)) * .4;
      float cover = tone.a * (1. - r) * smoothstep(.18, .8, curl + .3 * (1. - r));
      gl_FragColor = vec4(vec3(.42, .44, .46) * (.7 + .6 * curl) * min(daylight, vec3(1.)) + tone.rgb, 1.);
      #include <colorspace_fragment>
      gl_FragColor *= cover;
    }`,
})
const sparkMaterial = (uniforms, count) => new T.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: card + `
    uniform vec2 pixel;
    void main() {
      float life = 1.1 + 1.5 * dice(1.), turn = clock / life + dice(2.), age = fract(turn), k = floor(turn) * 3.7;
      // A few at a time, and a whole swarm when wood falls on the fire.
      float busy = .1 + .16 * state.x + .9 * exp(-fresh * 1.7), here = step(fract(dice(3.) + k * .618), busy) * step(.05, state.x + state.y * .3);
      float t = age * life, a = 6.28 * fract(dice(4.) + k * .37), r = .1 + .16 * fract(dice(5.) + k * .71);
      vec3 p = vec3(cos(a) * r, .12 + t * (.95 + .7 * dice(6.)) + .05 * sin(t * 9.), sin(a) * r);
      p.xz += .09 * vec2(sin(t * 5. + seed), cos(t * 4.3 + seed * 2.)) * t + lean * (.3 + t) * t * .7;
      vec4 eye = modelViewMatrix * vec4(p, 1.);
      float size = max(.0055, .9 * pixel.x * -eye.z);
      eye.xy += position.xy * size;
      gl_Position = projectionMatrix * eye;
      at = position.xy;
      tone = vec4(mix(vec3(1.5, .95, .4), vec3(1., .2, .02), age), here * (1. - age * age) * min(1., .0055 / size * 1.6));
      if (here < .5) gl_Position = vec4(2., 2., 2., 1.);
    }`,
  fragmentShader: `
    varying vec2 at;
    varying vec4 tone;
    void main() {
      float r = dot(at, at);
      if (r > 1.) discard;
      gl_FragColor = vec4(tone.rgb * tone.a * (1. - r), 1.);
      #include <colorspace_fragment>
    }`,
})
const haloMaterial = uniforms => new T.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: card + `
    void main() {
      vec4 eye = modelViewMatrix * vec4(0., .4 + .2 * state.x, 0., 1.);
      float size = 1.1 + 1.5 * state.x;
      eye.xy += position.xy * size;
      gl_Position = projectionMatrix * eye;
      // In front of the ground around it, which would cut it off.
      vec4 q = projectionMatrix * vec4(eye.xy, min(-.13, eye.z + size * 1.15), 1.);
      gl_Position.z = q.z / q.w * gl_Position.w;
      at = position.xy;
      tone = vec4(vec3(1., .42, .12) * (.04 + .3 * bright) * (state.x + .16 * state.y), 1.) * smoothstep(.6, 2.2, -eye.z);
    }`,
  fragmentShader: `
    varying vec2 at;
    varying vec4 tone;
    void main() {
      float r = dot(at, at);
      if (r > 1.) discard;
      float f = 1. - r;
      gl_FragColor = vec4(1., .5, .2, 1.);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * tone.r * f * f * f, 1.);
    }`,
})

// Where each stick stands in the pile: leaning in from all sides, then a few
// more laid on.
const pile = Array.from({ length: most }, (_, i) => {
  const a = i * 2.4 + .3 * dice(i), up = i < 8
  return { a, foot: up ? .2 + .05 * dice(i + 3) : .1, tilt: up ? .86 + .16 * dice(i + 6) : .16 + .1 * dice(i), y: up ? .02 : .13 + .03 * (i - 8), long: up ? .5 + .13 * dice(i + 9) : .52 }
})

// Rings of stones and the fires in them, for the nearest few. `fires` in
// `climate` is the light they give to everything around.
export function hearthView(scene, climate, ground, season, { reduced, small, software }) {
  const group = new T.Group()
  group.name = 'campfires'
  scene.add(group)
  const pool = [], shapes = {}
  const stonePaint = new T.MeshLambertMaterial({ userData: late, vertexColors: true })
  stonePaint.customProgramCacheKey = () => 'hearthstones'
  stonePaint.onBeforeCompile = shader => {
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      {
        vec3 way = (vec4(normal, 0.) * viewMatrix).xyz;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .94), season.z * .92 * smoothstep(.62, .86, way.y));
      }`)
  }
  const twoSticks = () => [1, 4].map(seed => branchGeometry(seed, { twigs: 1, thick: .019, thin: .011, length: 1, sides: 7 }))
  function build() {
    shapes.stones ??= stoneRing()
    shapes.ash ??= ashBed()
    shapes.sticks ??= twoSticks()
    shapes.flames ??= new T.BoxGeometry(box.wide, box.tall, box.wide).translate(0, box.tall / 2, 0)
    const own = {
      // Height of the flames, glow of the coals, how burnt it is, and smoke.
      state: { value: new T.Vector4() }, clock: { value: 0 }, fresh: { value: 9 }, lean: { value: new T.Vector2() }, bright: { value: 1 }, snowy: { value: 0 }, pixel: { value: new T.Vector2(.001, 0) },
      clouds: { value: noise() }, air: climate.air, daylight: climate.daylight,
    }
    const hearth = new T.Group(), stones = new T.Mesh(shapes.stones, stonePaint), ash = new T.Mesh(shapes.ash, glowing(own, false)), paint = glowing(own, true)
    const sticks = pile.map((p, i) => {
      const stick = new T.Mesh(shapes.sticks[i % 2], paint)
      hearth.add(stick)
      return stick
    })
    const steps = software ? 5 : small ? 16 : 24
    const flames = new T.Mesh(shapes.flames, flameMaterial(own, steps)), smokes = small ? 14 : 26, embers = small ? 26 : 60
    const smoke = cards(smokes, smokeMaterial(own, smokes)), sparks = cards(embers, sparkMaterial(own, embers)), halo = cards(1, haloMaterial(own))
    flames.renderOrder = 3
    smoke.renderOrder = 4
    sparks.renderOrder = 5
    halo.renderOrder = 2
    hearth.add(stones, ash, flames, smoke, sparks, halo)
    hearth.visible = false
    group.add(hearth)
    return { hearth, stones, ash, sticks, flames, smoke, sparks, halo, own, fire: null, wood: 0, since: 9 }
  }

  const slope = new T.Euler(), at = new T.Vector3(), foot = new T.Vector3(), head = new T.Vector3(), axis = new T.Vector3(), x = new T.Vector3(1, 0, 0)
  function settle(model, f) {
    const lift = f.seen ?? 0
    model.hearth.position.set(f.x, f.y + lift, f.z)
    const r = ring * .9
    slope.z = atan2(ground(f.x + r, f.z) - ground(f.x - r, f.z), 2 * r)
    slope.x = -atan2(ground(f.x, f.z + r) - ground(f.x, f.z - r), 2 * r)
    for (const part of [model.stones, model.ash]) part.rotation.set(max(-.3, min(.3, slope.x)), 0, max(-.3, min(.3, slope.z)))
    model.stones.rotateY(f.a)
    model.settled = f.seen
  }
  function stack(model, f) {
    const { wood, burnt } = f, ember = f.heat > .05 || f.coal > .1
    pile.forEach((p, i) => {
      const stick = model.sticks[i], left = min(1, max(0, wood - i))
      stick.visible = left > 0
      if (!left) return
      // The last one burns down, and the whole pile settles as it does.
      const sunk = ember && burnt ? .82 : 1, long = p.long * (.45 + .55 * left), a = p.a + f.a
      foot.set(sin(a) * p.foot, p.y + .03, cos(a) * p.foot)
      const rise = p.tilt * sunk * (.7 + .3 * left)
      axis.set(-sin(a) * cos(rise), sin(rise), -cos(a) * cos(rise))
      if (i >= 8) axis.set(cos(a * 1.7), sin(rise) * .4, sin(a * 1.7)).normalize()
      head.copy(foot).addScaledVector(axis, i >= 8 ? 0 : long / 2)
      if (i >= 8) head.set(0, p.y, 0)
      stick.position.copy(head)
      stick.quaternion.setFromUnitVectors(x, axis)
      stick.rotateX(i * 1.9)
      stick.scale.set(long, .9 + .25 * left, .9 + .25 * left)
    })
  }

  const eye = new T.Vector3(), near = [], light = climate.fires.value.elements, sight = new T.Matrix4()
  function draw(fires, camera, time, dt, height, wind = .5) {
    light[3] = light[7] = 0
    if (!fires) {
      group.visible = false
      return
    }
    group.visible = true
    eye.copy(camera.position)
    camera.updateMatrix()
    sight.copy(camera.matrix).invert()
    near.length = 0
    for (const f of fires.values()) {
      const d = hypot(f.x - eye.x, f.z - eye.z)
      if (d < seenFrom && (f.burnt || f.wood)) near.push([d, f])
    }
    near.sort((a, b) => a[0] - b[0])
    near.length = min(near.length, drawn)
    for (const model of pool) if (model.fire && !near.some(([, f]) => f === model.fire)) {
      model.fire = null
      model.hearth.visible = false
    }
    const now = reduced ? time * .25 : time, dark = 1 - min(1, max(climate.daylight.value.r, climate.daylight.value.g)), breeze = reduced ? .3 : wind
    near.forEach(([d, f]) => {
      let model = pool.find(m => m.fire === f)
      if (!model) {
        model = pool.find(m => !m.fire)
        if (!model) pool.push(model = build())
        model.fire = f
        model.wood = f.wood
        model.since = 9
        settle(model, f)
      }
      const { hearth, own, flames, smoke, sparks, halo } = model
      if (model.settled !== f.seen) settle(model, f)
      if (f.wood > model.wood + .5) model.since = 0
      model.wood = f.wood
      model.since += dt
      hearth.visible = true
      // No two breaths of a fire are alike.
      const t = now + f.id * 7.3, flicker = reduced ? 1 : 1 + .1 * sin(t * 9.1) * sin(t * 3.7) + .07 * sin(t * 17.3 + 2 * sin(t * 2.1)) + .06 * sin(t * 1.9)
      const heat = min(1, f.heat * (.94 + .06 * flicker) + (f.heat > .1 ? .16 * Math.exp(-model.since * 1.3) : 0))
      own.state.value.set(heat, f.coal, f.burnt || f.coal ? 1 : 0, reduced ? .2 * f.heat : min(.7, (.27 + .2 * (f.damp ?? 0)) * f.heat + (f.heat < .3 && f.coal > .1 ? .16 : 0) + .16 * (f.lit && f.heat < .4)))
      own.clock.value = t % 3600
      own.fresh.value = f.heat > .05 ? model.since : 9
      own.lean.value.set(.09 * breeze + .05 * sin(t * .7), .045 * breeze + .05 * cos(t * .53))
      own.bright.value = dark
      own.snowy.value = season.value.z * max(0, 1 - 4 * (f.heat + f.coal)) * (f.cold > 40 || f.old && !f.wood && f.cold > 0 ? 1 : 0)
      own.pixel.value.x = 2 / (height * camera.projectionMatrix.elements[5])
      stack(model, f)
      flames.visible = f.heat > .02
      // Someone jumping over it looks out from inside the flames.
      const inside = abs(eye.x - f.x) < box.wide / 2 + .12 && abs(eye.z - f.z) < box.wide / 2 + .12 && eye.y < hearth.position.y + box.tall + .1
      flames.material.side = inside ? T.BackSide : T.FrontSide
      flames.material.depthTest = !inside
      smoke.visible = own.state.value.w > .01 && d < 110
      sparks.visible = !reduced && (f.heat > .05 || f.coal > .25) && d < 60
      halo.visible = f.heat > .02 || f.coal > .05
      const lamp = light[3] ? light[7] ? -1 : 4 : 0
      if (lamp >= 0 && glow(f) > .02 && d < 60) {
        at.set(f.x, hearth.position.y + .5 + .25 * heat, f.z).applyMatrix4(sight)
        light[lamp] = at.x + (reduced ? 0 : .05 * sin(t * 11))
        light[lamp + 1] = at.y + (reduced ? 0 : .06 * sin(t * 7.7))
        light[lamp + 2] = at.z
        light[lamp + 3] = (heat * flicker + .16 * f.coal) * (.1 + 1.02 * dark ** 1.4) * min(1, (60 - d) / 12)
      }
    })
  }
  // One of everything, so that nothing has to be prepared beside the fire.
  const furnish = stepwise(function* () {
    shapes.stones ??= stoneRing()
    yield
    shapes.ash ??= ashBed()
    yield
    shapes.sticks ??= twoSticks()
    yield
    noise()
    yield
    if (!pool.length) pool.push(build())
    return pool[0].hearth
  })
  return Object.assign(draw, { furnish })
}

// A piece of pine with furrowed bark, a little moss on top and rings at the
// sawn ends. It lies along X.
export function trunk(length, thick) {
  const steps = 46, sides = 48, place = [], colour = [], index = [], swatch = new T.Color(), moss = new T.Color(0x5f6b38), pale = new T.Color(0xc2a273), core = new T.Color(0x8f6b43)
  const wave = (x, a) => sin(a * 5 + 3 * sin(x * 2.3 + a) + x * 1.5), put = (x, y, z) => {
    place.push(x, y, z)
    colour.push(swatch.r, swatch.g, swatch.b)
    return place.length / 3 - 1
  }
  const radius = (x, a) => {
    // Plates of bark with long cracks between them.
    const crack = Math.pow(abs(sin(a * 8 + 1.3 * wave(x * 3, a) + 2 * sin(x * 7))), .45) * (.75 + .25 * Math.pow(abs(sin(x * 17 + 3 * sin(a * 4))), .4))
    return [thick * (.955 - .03 * x / length + .018 * wave(x, a)) + .011 * crack, crack]
  }
  for (let i = 0; i <= steps; i++) for (let k = 0; k <= sides; k++) {
    const x = length * (i / steps - .5), a = 2 * PI * k / sides, [r, crack] = radius(x, a % (2 * PI))
    swatch.set(0x7a6656).multiplyScalar(.36 + .74 * crack * (.8 + .4 * dice(i * 3.1 + k * 7.7)))
    swatch.lerp(moss, max(0, cos(a)) ** 2 * max(0, wave(x * 2.4, 1) * .5 + .28))
    put(x, cos(a) * r, sin(a) * r)
    if (i && k) {
      const q = i * (sides + 1) + k, p = q - sides - 1
      index.push(p - 1, q, q - 1, p - 1, p, q)
    }
  }
  for (const end of [0, 1]) {
    const x = length * (end - .5), rings = 9
    let before
    for (let j = 0; j <= rings; j++) {
      const row = []
      for (let k = 0; k <= sides; k++) {
        const a = 2 * PI * k / sides, r = radius(x, a % (2 * PI))[0] * j / rings
        swatch.copy(j % 2 ? pale : core).lerp(pale, .35 + .5 * dice(j * 5.1))
        if (j === rings) swatch.set(0x4d4036)
        row.push(put(x, cos(a) * r, sin(a) * r))
        if (j && k) {
          const quad = end ? [before[k - 1], row[k - 1], row[k], before[k - 1], row[k], before[k]] : [before[k - 1], row[k], row[k - 1], before[k - 1], before[k], row[k]]
          index.push(...quad)
        }
      }
      before = row
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// The logs that somebody rolled up to the old fire rings.
export function campLogs(scene, ground, season) {
  const { length, thick } = log, bark = trunk(length, thick)
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.customProgramCacheKey = () => 'camp-logs'
  material.onBeforeCompile = shader => {
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .94), season.z * .55 * smoothstep(.3, .75, (vec4(normal, 0.) * viewMatrix).y));`)
  }
  let made = 0
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), size = new T.Vector3(1, 1, 1), at = new T.Vector3()
  // Each camp has its own, so that it is drawn only for whoever is near enough to make out a log.
  return camps.map(logsAt).filter(rows => rows.length).map(rows => {
    const mesh = new T.InstancedMesh(bark, material, rows.length)
    rows.forEach((row, i) => mesh.setMatrixAt(i, lay(row, made++)))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = 'camp logs'
    boundFurniture(mesh, thick)
    scene.add(mesh)
    return mesh
  })
  function lay({ x, z, a }, i) {
    const dx = cos(a) * length * .42, dz = sin(a) * length * .42, low = ground(x - dx, z - dz), high = ground(x + dx, z + dz)
    // It lies on the higher of its two ends and the middle.
    tilt.set(0, -a, atan2(high - low, length * .84))
    return matrix.compose(at.set(x, max((low + high) / 2, ground(x, z)) + thick - .02, z), turn.setFromEuler(tilt), size.set(i % 2 ? 1 : -1, 1, i % 2 ? 1 : -1))
  }
}
