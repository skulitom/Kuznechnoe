import * as T from 'three'
import { marshBed, marshLevel } from './railMarsh.js'

// A few close alder shoots on either side of the first steps. The small
// folded leaves and bare winter stems share one mesh and move together.
export function landingAlders(scene, season, breeze, H) {
  const positions = [],
    colors = [],
    flex = [],
    faces = []
  const up = new T.Vector3(0, 1, 0)
  const direction = (angle) => new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
  let state = 46738
  const random = () => (state = Math.imul(state, 16807) >>> 0) / 4294967296
  function vertex(p, color, gain, move) {
    positions.push(p.x, p.y, p.z)
    colors.push(color.r * gain, color.g * gain, color.b * gain)
    flex.push(move)
  }
  const bark = new T.Color(0x5b4c38)
  const greens = [0x4f7541, 0x547859, 0x506d3d, 0x436842, 0x698143, 0x617647].map((v) => new T.Color(v))
  function twig(p, q, r, base) {
    const offset = q.clone().sub(p).cross(up).normalize().multiplyScalar(r)
    for (const a of [offset, up.clone().multiplyScalar(r)]) {
      const k = flex.length
      for (const t of [-1, 1]) {
        vertex(p.clone().addScaledVector(a, t), bark, t < 0 ? 0.51 : 0.94, base - p.y)
        vertex(q.clone().addScaledVector(a, t * 0.59), bark, t < 0 ? 0.75 : 1.21, base - q.y)
      }
      faces.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  function shoot(root, angle, length, gain) {
    const axis = direction(angle)
    const tip = root.clone().addScaledVector(axis, length)
    tip.y += length * (random() - 0.22)
    const across = axis
      .clone()
      .cross(up)
      .multiplyScalar(length * (0.24 + 0.124 * random()))
    across.y = (random() - 0.5) * length * 0.28
    const colour = greens[Math.floor(random() * greens.length)]
    const k = flex.length
    vertex(root, colour, 0.38 * gain, 1)
    for (const t of [0.32, 0.65]) {
      const p = root.clone().lerp(tip, t)
      p.y += length * 0.089
      for (const side of [-1, 0, 1]) {
        const q = p.clone().addScaledVector(across, side * (t < 0.4 ? 1 : 0.91))
        q.y += Math.abs(side) * 0.034 * length
        vertex(q, colour, gain * (side === 0 ? 1.43 : side < 0 ? 0.64 : 1.15), 1 + t * 0.19)
      }
    }
    vertex(tip, colour, gain * 1.39, 1.29)
    for (const i of [1, 2]) {
      const a = k + i,
        b = k + i + 3
      faces.push(k, a, a + 1, a, b, b + 1, a, b + 1, a + 1, b, k + 7, b + 1)
    }
  }
  function clump(u, w, height, radius, count) {
    const x = 278.8 - (10 * u + 2.1 * w) / Math.hypot(10, 2.1)
    const z = -105.2 + (2.1 * u - 10 * w) / Math.hypot(10, 2.1)
    const y = Math.max(marshLevel, marshBed(x, z, H(x, z))?.y ?? H(x, z)) - 0.09
    const base = new T.Vector3(x, y, z)
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + random() * 0.75
      const heightGain = 0.51 + 0.59 * random(),
        reach = radius * (0.48 + 0.52 * random())
      const at = (t) =>
        base
          .clone()
          .addScaledVector(direction(angle), reach * Math.pow(t, 1.74))
          .addScaledVector(up, height * heightGain * t)
      let stem = base
      for (let j = 1; j <= 6; j++) {
        const tip = at(j / 6)
        twig(stem, tip, 0.014 - j * 0.0017, y)
        stem = tip
        if (j < 2) continue
        const a = angle + j * 2.4
        const end = stem.clone().addScaledVector(direction(a), 0.105 + random() * 0.16)
        end.y += 0.09 + random() * 0.103
        twig(stem, end, 0.004, y)
        for (let n = 0; n < 6; n++) {
          const p = stem.clone().lerp(end, 0.16 + n * 0.162)
          shoot(
            p,
            a + (n % 2 ? 1 : -1) * (1.42 - n * 0.19),
            (0.063 + random() * 0.083) * Math.min(1, height + 0.23),
            (0.58 + random() * 0.68) * (0.34 + j * 0.134),
          )
        }
      }
    }
  }
  for (const args of [
    [-0.28, -1.07, 1.52, 0.45, 22],
    [0.48, -1.4, 1.68, 0.54, 18],
    [-0.26, 1.43, 0.48, 0.32, 13],
    [0.04, 1.89, 0.63, 0.53, 14],
    [0.77, 1.6, 0.61, 0.37, 9],
    [9.32, -1.64, 2.51, 1.12, 18],
    [10.21, -1.86, 2.74, 1.19, 17],
    [10.14, 2.11, 2.84, 1.21, 18],
    [9.71, 4.66, 2.72, 1.14, 29],
    [9.59, 6.17, 2.14, 1.25, 21],
    [9.89, 7.25, 2.46, 1.48, 28],
    [11.89, 8.39, 3.26, 1.74, 28],
    [1.39, 6.86, 2.76, 1.36, 26],
    [1.81, 8.28, 2.57, 0.87, 21],
    // Coppice at the foot of the birch, back from the turn into the cutting.
    [-0.51, 3.27, 1.76, 0.68, 13],
    [-1.15, 3.46, 0.91, 0.55, 11],
    [-1.58, 4.23, 1.32, 0.72, 12],
    [-1.64, -1.62, 1.17, 0.57, 14],
  ])
    clump(...args)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('flex', new T.Float32BufferAttribute(flex, 1))
  geo.setIndex(faces)
  // The material below lives on, and these would with it.
  positions.length = colors.length = flex.length = faces.length = 0
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  mat.onBeforeCompile = (s) => {
    s.uniforms.weather = season
    s.uniforms.breeze = breeze
    s.vertexShader =
      'uniform float breeze; uniform vec3 weather; attribute float flex;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        if(flex>0.){
          if(weather.z>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
          float glow=dot(vColor.rgb,vec3(.31,.61,.08));
          vColor.rgb=mix(vColor.rgb,vec3(1.94,1.16,.35)*glow,weather.y);
          vColor.rgb*=vec3(1.,1.25,1.)*weather.x+vec3(1.-weather.x);
        }
        float gust=sin(position.x*.91+position.z*.37+1.4*breeze);
        transformed.xz+=vec2(.011,.006)*gust*min(1.,abs(flex));
      `,
      )
  }
  const alder = new T.Mesh(geo, mat)
  scene.add(alder)
  return alder
}
