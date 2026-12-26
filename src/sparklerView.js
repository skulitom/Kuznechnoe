import * as T from 'three'
import { markLife, maxMarks, sparkLife } from './snowPlay.js'

let halo
function glowMaterial() {
  if (halo) return halo
  const c = document.createElement('canvas')
  c.width = c.height = 128
  // Painted by the page itself. The graphics card would first have to learn how, and the walk would wait.
  const g = c.getContext('2d', { willReadFrequently: true })
  const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(.08, '#fffed9')
  gradient.addColorStop(.18, '#ffbf5ec2')
  gradient.addColorStop(.42, '#ff8e2750')
  gradient.addColorStop(1, '#ff770000')
  g.fillStyle = gradient
  g.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  halo = new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false })
  return halo
}

// A small pool of ballistic streaks. Stagger the emissions and vary their
// direction on each cycle so the star never appears to rotate as a unit.
export function embers() {
  const group = new T.Group()
  const glow = new T.Sprite(glowMaterial())
  const count = 64
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count * 6), 3)
  const colors = new T.BufferAttribute(new Float32Array(count * 6), 3)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  const lines = new T.LineSegments(geometry, new T.LineBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  }))
  lines.frustumCulled = false
  group.add(glow, lines)
  function update(time, reduced, jet = false) {
    glow.scale.setScalar(reduced ? .15 : .17 + .014 * Math.sin(time * 38))
    const n = reduced ? 16 : count
    geometry.setDrawRange(0, n * 2)
    for (let i = 0; i < n; i++) {
      const cycle = time * (reduced ? 2 : 5 + i % 4) + i * .618
      const f = cycle % 1, k = i * 2.4 + Math.floor(cycle) * 17.3
      const length = .055 + .083 * (.5 + .5 * Math.sin(k * 5))
      // At liftoff the same streaks stream down in a narrow cone.
      const spread = jet ? length * .46 : length
      const x = Math.cos(k) * spread, z = Math.sin(3.2 * k) * spread * .58
      const y = jet ? -.075 - length * 1.6 : Math.sin(k) * length
      const tail = Math.max(0, f - .08 - (i % 7) * .022)
      positions.setXYZ(i * 2, x * f, y * f - .053 * f * f, z * f)
      positions.setXYZ(i * 2 + 1, x * tail, y * tail - .053 * tail * tail, z * tail)
      const heat = 1 - f * f
      colors.setXYZ(i * 2, heat * 2, heat * heat * 1.25, heat ** 4 * .66)
      colors.setXYZ(i * 2 + 1, heat * .43, heat * .14, .012)
    }
    positions.needsUpdate = colors.needsUpdate = true
  }
  return { group, update }
}

// Turn a profile in millimetres, in order up the wire. The coating goes
// last so its grains stay put as the fire eats through them, row by row.
const sides = 10, rows = 72
function turned(...profiles) {
  const positions = [], colours = [], faces = [], tint = new T.Color()
  for (const profile of profiles) profile.forEach(([y, radius, paint, grit = 0], row) => {
    const base = positions.length / 3
    for (let i = 0; i < sides; i++) {
      const a = i * 2 * Math.PI / sides, seed = (base + i) * 137.23
      const grain = Math.sin(seed) * Math.cos(seed * .38)
      const r = radius + grit * grain
      positions.push(.001 * r * Math.sin(a), .001 * y, .001 * r * Math.cos(a))
      tint.set(paint).multiplyScalar(1 + grit * grain + .09 * Math.sin(3 * a))
      colours.push(tint.r, tint.g, tint.b)
      if (!row) continue
      const p = base + i, q = base + (i + 1) % sides
      faces.push(p - sides, q - sides, p, p, q - sides, q)
    }
  })
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return shape
}

let shared
function sparklerParts() {
  // A folded paper grip with cut edges, then bare steel. Small beads of
  // grey ash cling to the blackened wire under the unburnt coating.
  const wire = [
    [-105, 0, 0x545453], [-105, 1.7, 0x97918a], [-91, 1.7, 0x77746b],
    [-90, 7.6, 0x836044], [-89, 8, 0xcaad7e], [-87, 8, 0x82382c],
    [62, 8, 0x963529], [63, 8, 0xe7d1a1], [65, 8, 0xe7d1a1], [66, 8, 0x813026],
    [73, 8, 0xaa4430], [74, 9, 0xc69f6a], [77, 9, 0xe1cc9f], [79, 7.4, 0x937255],
    [80, 1.6, 0x565452], [83, 1.6, 0xb4b3ab], [120, 1.6, 0x888681],
  ]
  for (let i = 0; i < 32; i++) {
    const bead = i % 5 === 2 || i % 7 === 1
    wire.push([121 + i * 7, bead ? 2.7 : 1.6, bead ? 0x716961 : 0x373433, .62])
  }
  wire.push([340, 0, 0x39342f])
  const crust = Array.from({ length: rows + 1 }, (_, i) =>
    [120 + 220 * i / rows, i === rows ? 0 : i ? 4.8 + .25 * Math.sin(i) : 1.6, 0x80776b, i === rows ? 0 : .85])
  const shape = turned(wire, crust)
  // White at the burning edge, cooling through orange to charcoal above it.
  const coal = new T.Mesh(turned([
    [-4, 0, 0x822514], [-2, 5.8, 0xff851f, .35], [1, 6.1, 0xfff5b2, .5],
    [5, 4.5, 0xfe6515, .65], [9, 3.3, 0xb63210, .5], [15, 1.6, 0x43312b],
  ]), new T.MeshBasicMaterial({ vertexColors: true }))
  return { shape, coal, material: new T.MeshLambertMaterial({ vertexColors: true }) }
}

export function sparklerModel() {
  const { shape, coal, material } = shared ??= sparklerParts()
  // Share the buffers but let every walker burn down at their own pace.
  const body = new T.BufferGeometry().setIndex(shape.index)
  for (const key in shape.attributes) body.setAttribute(key, shape.attributes[key])
  const stick = new T.Group(), sparks = embers(), ember = coal.clone()
  sparks.group.add(ember)
  stick.add(new T.Mesh(body, material), sparks.group)
  function update(time, reduced) {
    sparks.group.visible = time > 0
    const fraction = time > 0 ? Math.min(1, time / sparkLife) : 1
    body.setDrawRange(0, shape.index.count - Math.round((1 - fraction) * rows) * sides * 6)
    sparks.group.position.y = .12 + .22 * fraction
    if (time > 0) {
      const age = sparkLife * (1 - fraction)
      sparks.update(age, reduced)
      sparks.group.scale.setScalar(.42 + .58 * T.MathUtils.smoothstep(Math.min(age, time), 0, .45))
      ember.scale.y = reduced ? 1 : 1 + .12 * Math.sin(age * 19)
    }
    return sparks.group.position.y
  }
  update(0)
  return { stick, update }
}

// Each mark is a small patch of melted snow. Share a single draw call
// and let the shader cool the fresh orange centres and fade old strokes.
export function snowWriting(group, roads) {
  const geometry = new T.PlaneGeometry(.103, .103).rotateX(-Math.PI / 2)
  const born = new T.InstancedBufferAttribute(new Float32Array(maxMarks), 1)
  geometry.setAttribute('born', born)
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { clock, life: { value: markLife } },
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    vertexShader: `
      attribute float born;
      uniform float clock;
      varying float age;
      varying vec2 coord;
      void main() {
        age = clock - born;
        coord = 2. * uv - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float life;
      varying float age;
      varying vec2 coord;
      void main() {
        float d = length(coord);
        float heat = 1. - smoothstep(0., 1.35, age);
        vec3 cold = mix(vec3(.036,.075,.135), vec3(.28,.42,.56), smoothstep(.24,.85,d));
        vec3 hot = mix(vec3(1.,.78,.21), vec3(.97,.14,.012), smoothstep(.08,.66,d));
        float alpha = (1. - smoothstep(.48,1.,d)) * smoothstep(0.,10.,life-age);
        gl_FragColor = vec4(mix(cold,hot,heat), alpha * .87);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.InstancedMesh(geometry, material, maxMarks)
  mesh.frustumCulled = false
  group.add(mesh)
  let revision = -1
  const matrix = new T.Matrix4()
  return play => {
    mesh.visible = !!play.marks.length
    clock.value = play.time
    if (!mesh.visible || revision === play.markRevision) return
    revision = play.markRevision
    mesh.count = play.marks.length
    for (let i = 0; i < mesh.count; i++) {
      const mark = play.marks[i]
      const { x, y, z } = mark
      mark.lift ??= roads.blocked(x, z, null, 0) ? .104 : .014
      mesh.setMatrixAt(i, matrix.makeTranslation(x, y + mark.lift, z))
      born.setX(i, mark.born)
    }
    born.needsUpdate = mesh.instanceMatrix.needsUpdate = true
  }
}
