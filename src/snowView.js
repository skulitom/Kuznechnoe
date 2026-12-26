import * as T from 'three'
import { gravity, maxPrints, printLife, radius } from './snowPlay.js'
import { maxPaws } from './pawPrints.js'
import { carryView } from './carryHand.js'
import { snowWriting } from './sparklerView.js'
import { smooth } from './throwPose.js'

// One sole, mirrored for the other boot. The bright lip is displaced powder,
// with a darker toe and heel where the lugs compressed the snow.
function bootTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 224
  const g = c.getContext('2d')
  const sole = new Path2D('M 61 19 C 99 15 110 56 97 97 Q 84 135 94 157 Q 104 204 64 204 Q 27 204 34 160 Q 39 143 28 101 C 15 51 30 23 61 19')
  g.lineJoin = g.lineCap = 'round'
  g.shadowBlur = 6
  g.shadowColor = '#29436288'
  g.strokeStyle = '#fff9'
  g.lineWidth = 8
  g.stroke(sole)
  g.shadowBlur = 0
  const hollow = g.createLinearGradient(36, 55, 94, 70)
  hollow.addColorStop(0, '#37547677')
  hollow.addColorStop(0.6, '#4f739744')
  hollow.addColorStop(1, '#88a7c22b')
  g.fillStyle = hollow
  g.fill(sole)
  g.clip(sole)
  g.strokeStyle = '#23405e65'
  g.lineWidth = 5
  g.stroke(sole)
  for (let i = 0; i < 10; i++) {
    const y = 24 + i * 19
    if (i === 6) continue
    g.beginPath()
    g.moveTo(26, y)
    g.lineTo(48, y + 6)
    g.lineTo(60, y + 1)
    g.lineTo(80, y + 9)
    g.lineTo(105, y)
    g.strokeStyle = '#223b5c69'
    g.lineWidth = 8
    g.stroke()
  }
  for (let i = 1; i < 900; i++) {
    g.fillStyle = i % 3 ? '#fff4' : '#283f6133'
    g.fillRect(64 + 43 * Math.sin(i * 15.64), 20 + (i * 53.7) % 182, 2, 2)
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Batch the whole trail. Only resample slopes when prints are added or retired.
// `turned` hands the direction of each print to the shader in place of its colour.
export function footsteps(scene, roads, { material, life = printLife, turned = false, paws = false } = {}) {
  const capacity = paws ? maxPaws : maxPrints, width = paws ? .052 : .119, length = paws ? .056 : .2
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(capacity * 12), 3)
  const colors = new T.BufferAttribute(new Float32Array(capacity * 16).fill(1), 4)
  const uv = [], indices = []
  for (let i = 0; i < capacity; i++) {
    const j = 4 * i
    uv.push(0, 1, 1, 1, 0, 0, 1, 0)
    indices.push(j, j + 2, j + 1, j + 2, j + 3, j + 1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', colors)
  material ??= new T.MeshBasicMaterial({
    map: bootTexture(), vertexColors: true, transparent: true, depthWrite: false,
    side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  let revision = -1
  return (play) => {
    const { prints, time } = play
    mesh.visible = prints.length > 0
    if (!mesh.visible) return
    const changed = revision !== play.revision
    for (let i = 0; i < prints.length; i++) {
      const { x, z, yaw, side, born } = prints[i]
      const fade = T.MathUtils.smoothstep(life - time + born, 0, 7)
      for (let j = 0; j < 4; j++) colors.setW(i * 4 + j, fade)
      if (!changed) continue
      const c = Math.cos(yaw), s = Math.sin(yaw)
      const lift = roads.blocked(x, z, null, 0) ? 0.104 : 0.014
      for (let j = 0; j < 4; j++) {
        const u = (j % 2 ? width : -width) * side, v = j < 2 ? -length : length
        const a = x + c * u + s * v, b = z - s * u + c * v
        positions.setXYZ(i * 4 + j, a, play.ground(a, b) + lift, b)
        if (turned) colors.setXYZ(i * 4 + j, c, s, side)
      }
    }
    if (changed) positions.needsUpdate = true
    colors.needsUpdate = true
    geometry.setDrawRange(0, prints.length * 6)
    revision = play.revision
  }
}

// Four toe pads around a soft, lobed heel. Multiply the compressed patch
// and its raised edge into the colour of the ground, including at night.
export function pawSteps(scene, roads, life = printLife) {
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
    polygonOffset: true, polygonOffsetFactor: -1,
    blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor,
    vertexShader: `
      attribute vec4 color;
      varying vec2 paw;
      varying float shown;
      void main() {
        paw = (uv - .5) * 10.;
        vec4 seen = modelViewMatrix * vec4(position, 1.);
        shown = color.w * (1. - smoothstep(8., 21., length(seen.xyz)));
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `
      varying vec2 paw;
      varying float shown;
      void main() {
        vec2 p = vec2(abs(paw.x), paw.y + .06 * paw.x);
        vec2 toe = p - vec2(2.58, 1.03);
        toe.x += .32 * toe.y;
        float outer = length(toe * vec2(1.4, 1.03));
        float inner = length((p - vec2(.92, 2.47)) * vec2(1.36, .96));
        float heel = length((p - vec2(0., -1.4)) * vec2(.53, .61));
        float lobe = length((p - vec2(1.22, -2.25)) * vec2(.91, 1.02));
        float d = min(min(outer, inner), min(heel, lobe));
        float hollow = 1. - smoothstep(.58, 1.08, d);
        float rim = smoothstep(.9, 1.12, d) * (1. - smoothstep(1.12, 1.46, d));
        gl_FragColor = vec4(vec3(.5 + shown * (.075 * rim - .185 * hollow)), .5);
      }`,
  })
  return footsteps(scene, roads, { material, life, paws: true })
}

let packed
export function snowballModel() {
  packed ??= { geometry: packedSnow(), material: snowPaint() }
  return new T.Mesh(packed.geometry, packed.material)
}

// Powder clinging to a compressed surface. Work in the ball's own space
// so the little pits and crystals stay put when the hand turns.
function snowPaint() {
  const paint = new T.MeshLambertMaterial({ vertexColors: true })
  paint.customProgramCacheKey = () => 'packed-snow'
  paint.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vPowder;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPowder = position * 1000.;')
    shader.fragmentShader = 'varying vec3 vPowder;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p = vPowder;
      float close = 1. - smoothstep(.65, 3., length(fwidth(p)));
      vec3 ice = fract(floor(p * .96) * vec3(.1031, .103, .0973));
      ice += dot(ice, ice.yzx + 33.33);
      float speck = fract((ice.x + ice.y) * ice.z);
      float pit = sin(dot(p, vec3(.62, .97, .31))) * cos(dot(p, vec3(.91, -.39, .67)));
      float powder = .16 * (speck - .5) - .15 * smoothstep(.55, .93, pit) + .27 * smoothstep(.94, 1., speck);
      diffuseColor.rgb *= 1. + close * powder;`)
  }
  return paint
}

function packedSnow() {
  const geometry = new T.IcosahedronGeometry(radius, 10)
  const { position: p, normal } = geometry.attributes
  const n = new T.Vector3()
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const grain = Math.sin(215 * x + 327 * y) * Math.cos(237 * z - 61 * y)
    const r = 1 + 0.026 * grain + 0.037 * Math.sin(59 * y + 23 * x) * Math.cos(66 * z)
    p.setXYZ(i, x * r, y * r * 0.97, z * r)
    const press = Math.sin(138 * y - 79 * x + 50 * z) * Math.cos(181 * z + 112 * x)
    n.set(x + .005 * press, y - .004 * grain, z + .004 * grain).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    const shade = 0.9 + 0.07 * grain + 0.064 * press
    colors.push(shade * .89, shade * .95, shade)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geometry
}

// The simulation is already moving while the hand swings. Start the
// visible ball at the glove and let it catch up in world space, so looking
// around after release never steers it. No changes to hits or range.
export function snowFlight(camera, releasePose) {
  const starts = new WeakMap(), position = new T.Vector3(), size = new T.Vector3()
  const spin = new T.Quaternion(), axis = new T.Vector3(1, 0, 0)
  return (matrix, b) => {
    const t = b.age - b.held, f = 1 - smooth(t, 0, .1)
    let start = starts.get(b)
    if (!start && !f) return matrix.makeRotationX(b.age * 8).setPosition(b.x, b.y, b.z)
    if (!start) {
      start = new T.Object3D()
      releasePose(start, b.held)
      camera.updateWorldMatrix(true, false)
      start.applyMatrix4(camera.matrixWorld)
      // Roll back just the fraction of the frame since the ball left.
      start.position.sub(position.set(b.x - b.vx * t, b.y - b.vy * t - gravity * t * t / 2, b.z - b.vz * t))
      starts.set(b, start)
    }
    position.set(b.x, b.y, b.z).addScaledVector(start.position, f)
    // Spin from the grip orientation so the snow texture never snaps back.
    spin.setFromAxisAngle(axis, t * 8).multiply(start.quaternion)
    size.setScalar(1 + (start.scale.x - 1) * f)
    return matrix.compose(position, spin, size)
  }
}

export function snowView(scene, camera, roads, reduced) {
  const group = new T.Group()
  scene.add(group, camera)
  const trail = footsteps(group, roads), pawTrail = pawSteps(group, roads)
  let writing
  const ball = snowballModel(), { geometry, material } = ball
  const hold = carryView(camera, ball), flight = snowFlight(camera, hold.releasePose)
  const balls = new T.InstancedMesh(geometry, material, 10)
  const powder = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xe3efff }), 240)
  for (const mesh of [balls, powder]) {
    mesh.frustumCulled = false
    mesh.count = 0
    group.add(mesh)
  }
  const matrix = new T.Matrix4()
  function* furnish() {
    yield* hold.furnish()
    writing ??= snowWriting(group, roads)
    return group
  }
  function draw(s, play, visible, slot, pointing) {
    group.visible = !!play && s.mode === 'walk' && s.season === 3
    hold(s, play, visible && !!play && s.mode === 'walk' && !s.swimming && !play.climbing &&
      (s.season === 3 || play.pickup === 'stow' || !!s.rocket || !!s.sparkler || !!s.lens || !!s.can || !!s.cracker || !!s.finds || !!s.food), slot, reduced, pointing)
    if (!group.visible) return
    trail(play)
    pawTrail(play.paws)
    if (play.marks.length) writing ??= snowWriting(group, roads)
    writing?.(play)
    balls.count = powder.count = 0
    for (const b of play.balls) {
      if (b.age < b.held) continue
      if (b.remote || reduced) {
        const [x, y, z] = b.aside, f = 1 - smooth(b.age, b.held, .4)
        matrix.makeRotationX(b.age * 8).setPosition(b.x + f * x, b.y + f * y, b.z + f * z)
      } else flight(matrix, b)
      balls.setMatrixAt(balls.count++, matrix)
    }
    for (const burst of play.bursts) {
      const t = play.time - burst.born
      for (let i = 0; i < (reduced ? 8 : 24); i++) {
        // Snow hitting a coat fans back towards the thrower. Ground
        // impacts keep their low, upward spray.
        const a = i * 2.4, speed = .6 + (i % 6) * .28
        const size = (.027 + .008 * (i % 4)) * (burst.fine ? .3 : 1) * (1 - t / .43)
        const r = burst.hit ? .035 + speed * t : speed * t
        const recoil = burst.hit ? (.65 + i % 4 * .38) * t : 0
        const y = burst.hit ? Math.sin(a) * r + t * (.8 - 4.9 * t)
          : Math.max(-.04, (.7 + i % 5 * .48) * t - 5 * t * t)
        const dx = burst.hit ? burst.outX * recoil + burst.outZ * r * Math.cos(a) : r * Math.cos(a)
        const dz = burst.hit ? burst.outZ * recoil - burst.outX * r * Math.cos(a) : r * Math.sin(a)
        matrix.makeScale(size, size, size).setPosition(burst.x + dx, burst.y + y, burst.z + dz)
        powder.setMatrixAt(powder.count++, matrix)
      }
    }
    if (balls.count) balls.instanceMatrix.needsUpdate = true
    if (powder.count) powder.instanceMatrix.needsUpdate = true
  }
  return Object.assign(draw, { furnish, occupied: hold.occupied, tackle: hold.tackle, prepareBall: hold.prepareBall })
}
