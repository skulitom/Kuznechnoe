import * as T from 'three'
import { chalkLines } from './chalkHolds.js'
import { raining } from './conditions.js'
import { laterShape } from './warmUp.js'

const { hypot, abs, max, sin } = Math
// Half a smudge, and how far off it can still be made out, in metres.
const hand = .17, far = 42

// What is left of a polygon inside of a small box: one side after another is cut off.
function clip(ring, centre, r) {
  for (let axis = 0; axis < 3; axis++) for (const way of [-1, 1]) {
    const inside = p => r - way * (p[axis] - centre[axis]), rest = []
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], a = inside(p), b = inside(q)
      if (a >= 0) rest.push(p)
      if (a * b < 0) rest.push(p.map((v, k) => v + (q[k] - v) * a / (a - b)))
    })
    if (rest.length < 3) return []
    ring = rest
  }
  return ring
}
// The pieces of rock round every hold, cut out of the faces that are drawn there. So the chalk lies on the
// rock as it is and goes over its edges, as from a hand.
export function smudges(holds, faces) {
  const position = [], normal = [], rubbed = []
  holds.forEach((hold, n) => {
    const r = hand * (.85 + .35 * abs(sin(7.3 * n + hold[0])))
    faces(...hold.map(v => v - r), ...hold.map(v => v + r), (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const ring = clip([[ax, ay, az], [bx, by, bz], [cx, cy, cz]], hold, r)
      if (!ring.length) return
      const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az]
      const across = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], long = hypot(...across)
      if (long < 1e-6) return
      for (let i = 2; i < ring.length; i++) for (const p of [ring[0], ring[i - 1], ring[i]]) {
        position.push(...p.map((v, k) => v + .003 * across[k] / long))
        normal.push(...across.map(v => v / long))
        rubbed.push(...p.map((v, k) => (v - hold[k]) / r), n)
      }
    })
  })
  const geometry = new T.BufferGeometry()
  for (const [name, list, size] of [['position', position, 3], ['normal', normal, 3], ['rubbed', rubbed, 4]]) geometry.setAttribute(name, new T.Float32BufferAttribute(list, size))
  geometry.computeBoundingSphere()
  return geometry
}

function chalkMaterial(assets) {
  const mat = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  mat.onBeforeCompile = s => {
    s.uniforms.patches = { value: assets.lichen_rock }
    s.vertexShader = 'attribute vec4 rubbed; varying vec4 vRubbed; varying vec3 vChalk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRubbed=rubbed; vChalk=position;')
    s.fragmentShader = 'varying vec4 vRubbed; varying vec3 vChalk; uniform sampler2D patches;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      // Thick where the fingers were, thin at the rim, and never in the pits of the grain.
      float much=texture2D(patches,vChalk.xz*1.3+vec2(vChalk.y*1.1,vChalk.y*.7)+vRubbed.w*.37).g;
      float grit=texture2D(patches,vChalk.xz*7.+vChalk.y*5.3).g;
      float edge=length(vRubbed.xyz*vec3(1.,1.15,1.))+1.7*(much-.42);
      float a=.74*smoothstep(1.,.15,edge)*smoothstep(.14,.46,grit+.25*(1.-edge));
      a*=1.-smoothstep(${(far - 16).toFixed(1)},${far.toFixed(1)},vViewPosition.z);
      if(a<.01)discard;
      diffuseColor=vec4(vec3(.94,.94,.92),a);`)
  }
  mat.customProgramCacheKey = () => 'chalk'
  return mat
}

// Chalk on the good holds of a few walls: the sign that people climb here, and where to start. The lines
// were climbed once by the climber of the game, see tools/chalk.mjs. Rain washes them off, and nobody
// climbs in winter. Every wall is one small mesh, and its shape is made when somebody first comes near.
export function chalk(scene, faces, assets) {
  // The meshes are there from the start. So their program is made while the town loads, and the hour, the
  // torch and the mist reach the chalk as they reach the rock under it.
  const material = chalkMaterial(assets), later = laterShape()
  for (const [name, size] of [['normal', 3], ['rubbed', 4]]) later.setAttribute(name, new T.BufferAttribute(new Float32Array(3 * size), size))
  const walls = chalkLines.map(({ holds }) => {
    const mesh = new T.Mesh(later, material), middle = holds.reduce((sum, p) => sum.map((v, i) => v + p[i] / holds.length), [0, 0, 0])
    mesh.name = 'chalk'
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = mesh.visible = false
    scene.add(mesh)
    return { mesh, holds, middle, reach: far + max(...holds.map(p => hypot(...p.map((v, i) => v - middle[i])))) }
  })
  return (eye, state) => {
    const dry = state.season !== 3 && !raining(state.weather)
    for (const { mesh, holds, middle: [x, y, z], reach } of walls) {
      mesh.visible = dry && hypot(eye.x - x, eye.y - y, eye.z - z) < reach
      if (mesh.visible && mesh.geometry === later) mesh.geometry = smudges(holds, faces)
    }
  }
}
