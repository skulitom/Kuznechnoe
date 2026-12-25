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
  function update(time, reduced) {
    glow.scale.setScalar(reduced ? .15 : .17 + .014 * Math.sin(time * 38))
    const n = reduced ? 16 : count
    geometry.setDrawRange(0, n * 2)
    for (let i = 0; i < n; i++) {
      const cycle = time * (reduced ? 2 : 5 + i % 4) + i * .618
      const f = cycle % 1, k = i * 2.4 + Math.floor(cycle) * 17.3
      const length = .055 + .083 * (.5 + .5 * Math.sin(k * 5))
      const x = Math.cos(k) * length, y = Math.sin(k) * length, z = Math.sin(3.2 * k) * length * .58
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

export function sparklerModel() {
  const stick = new T.Group()
  function band(lo, hi, r, color) {
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, hi - lo, 10), new T.MeshLambertMaterial({ color }))
    mesh.position.y = (lo + hi) / 2
    stick.add(mesh)
    return mesh
  }
  band(-.105, .34, .003, 0xa7a7ac)
  band(-.09, .068, .008, 0x992d3c)
  band(.064, .08, .009, 0xffc653)
  const coating = band(.12, .34, .006, 0x746358)
  const sparks = embers()
  stick.add(sparks.group)
  function update(time, reduced) {
    sparks.group.visible = time > 0
    const fraction = time > 0 ? time / sparkLife : 1
    coating.scale.y = fraction
    coating.position.y = .12 + .11 * fraction
    sparks.group.position.y = .12 + .22 * fraction
    if (time) sparks.update(sparkLife - time, reduced)
    return sparks.group.position.y
  }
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
