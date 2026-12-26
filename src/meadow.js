import * as T from 'three'
import { grassTrail, partGLSL } from './grassTrail.js'
import { breezeGLSL } from './treeDetail.js'
import { outsideView, viewSlope } from './spatialBatches.js'

// Short bent blades at walking distance. The shader hides them beyond 68 m,
// so keep the plots small enough that few hidden blades are ever submitted.
const plot = 32
const plotAt = (x, z) => Math.floor(x / plot) * 4096 + Math.floor(z / plot)
export function meadowPlots(points) {
  const groups = new Map()
  for (let i = 0; i < points.length; i += 4) {
    const group = plotAt(points[i], points[i + 2])
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(points[i], points[i + 1], points[i + 2], points[i + 3])
  }
  return [...groups.values()]
}
export function meadow(scene, points, season, overcast, small, breeze) {
  const bendRange = { value: 0 }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze, bendRange, ...grassTrail(scene).uniforms },
    vertexShader: `
      ${breezeGLSL}
      ${partGLSL}
      attribute vec4 root;
      attribute vec2 lateral;
      attribute float tone;
      attribute vec4 straighten;
      uniform float bendRange;
      uniform vec3 season;
      varying vec3 tint;
      void main() {
        float range=distance(root.xyz,cameraPosition);
        if(range>68.||season.z>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        float seed=fract(dot(root.xz,vec2(63.289,19.557)));
        float rot=seed*6.283;
        mat2 axis=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
        float t=position.y;
        float reach=1.-smoothstep(30.,68.,range);
        float scale=.68+.85*root.w;
        float swath=.5+.25*sin(dot(root.xz,vec2(.63,.47)))+.25*cos(dot(root.xz,vec2(.41,-.83)));
        float wind=gust(root.xz);
        float bladeWidth=1.+.86*smoothstep(5.,27.,range);
        vec3 p=root.xyz;
        // Bring the middle vertices onto the straight edges before the
        // CPU drops them. Match the tip's wind displacement as well.
        float blend=smoothstep(.73*bendRange,bendRange,range);
        p.xz+=axis*((position.xz+straighten.xy*blend)*scale+
                    lateral*(1.+straighten.z*blend)*bladeWidth);
        float height=reach*(root.w*(.93+.31*swath)+.045);
        vec3 way=parted(root.xz,height,range);
        p.y+=t*height*way.z-.044;
        p.xz+=way.xy*t*t;
        p.xz+=vec2(.23,.10)*wind*(t*t+straighten.w*blend)*height;
        vec3 green=mix(vec3(.054,.115,.026),vec3(.31,.33,.082),.44*tone+.18*seed+.38*swath);
        green=mix(green,vec3(.25,.2,.075),season.y*mix(.2,.75,step(.75,tone)));
        green=mix(green,vec3(.184,.312,.055),season.x*.48);
        green=mix(green,vec3(.34,.28,.15),season.x*step(.82,tone)*.6);
        tint=green*(.31+.89*t+.24*tone+.08*wind*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      uniform float overcast;
      void main(){
        gl_FragColor=vec4(tint*mix(vec3(1.),vec3(.75,.86,.89),overcast),1.);
        #include <colorspace_fragment>
      }`,
  })
  let seed = 188751
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pos = [],
    lateral = [],
    tone = [],
    straighten = [],
    simple = [],
    index = []
  for (let j = 0; j < (small ? 12 : 19); j++) {
    const k = pos.length / 3,
      a = random() * Math.PI * 2,
      b = random() * Math.PI * 2
    const r = Math.sqrt(random()) * 0.34,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const h = 0.4 + random() * 0.6,
      width = 0.007 + random() * 0.008
    const bend = 0.057 + random() * 0.126
    const color = random()
    for (const [t, side] of [
      [0, -1],
      [0, 1],
      [0.6, -0.69],
      [0.6, 0.69],
      [1, 0],
    ]) {
      pos.push(x + Math.cos(b) * bend * t * t, t * h, z + Math.sin(b) * bend * t * t)
      lateral.push(-Math.sin(b) * side * width, Math.cos(b) * side * width)
      // The bent blade is 0.6 + 0.69 times the area of a triangle.
      // Preserve that coverage when moving its edges to a straight line.
      const delta = (t - t * t) * bend
      straighten.push(Math.cos(b) * delta, Math.sin(b) * delta,
        side ? 1.29 * (1 - t) / Math.abs(side) - 1 : 0, (t - t * t) * h * h)
      tone.push(color)
    }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4)
    simple.push(k, k + 1, k + 4)
  }
  const blades = {
    position: new T.Float32BufferAttribute(pos, 3),
    lateral: new T.Float32BufferAttribute(lateral, 2),
    straighten: new T.Float32BufferAttribute(straighten, 4),
    tone: new T.Float32BufferAttribute(tone, 1),
  }
  const shape = new T.Uint16BufferAttribute(index, 1)
  const tips = new T.Uint16BufferAttribute(simple, 1)
  const plots = meadowPlots(points).map((roots) => {
    const root = new T.InstancedBufferAttribute(new Float32Array(roots), 4)
    const sphere = new T.Box3().setFromBufferAttribute(root).expandByScalar(1.3).getBoundingSphere(new T.Sphere())
    return { root, sphere, near: null, far: null }
  })
  function plant(item, index) {
    const geo = new T.InstancedBufferGeometry()
    for (const [name, attribute] of Object.entries(blades)) geo.setAttribute(name, attribute)
    const visible = new T.InstancedBufferAttribute(new Float32Array(item.root.array.length), 4)
    geo.setAttribute('root', visible.setUsage(T.DynamicDrawUsage))
    geo.setIndex(index)
    geo.boundingSphere = item.sphere
    const mesh = new T.Mesh(geo, mat)
    mesh.matrixAutoUpdate = false
    scene.add(mesh)
    return mesh
  }
  // The first plot registers the shared material with the lighting. The
  // others only take up graphics memory once somebody walks near them.
  if (plots.length) plots[0].near = plant(plots[0], shape)
  // Keeps the grass short round something small on the ground.
  const byPlace = new Map(plots.map(item => [plotAt(item.root.array[0], item.root.array[2]), item]))
  function part(x, z, r) {
    for (const key of new Set([plotAt(x - r, z - r), plotAt(x - r, z + r), plotAt(x + r, z - r), plotAt(x + r, z + r)])) {
      const roots = byPlace.get(key)?.root.array ?? []
      for (let i = 0; i < roots.length; i += 4) if (Math.hypot(roots[i] - x, roots[i + 2] - z) < r) roots[i + 3] = Math.min(roots[i + 3], .05)
    }
  }
  const forward = new T.Vector3(), lastEye = new T.Vector3(), lastDirection = new T.Vector3()
  const step = .5
  let lastSlope, lastGrowing
  return Object.assign((camera) => {
    const growing = season.value.z < 0.5
    const slope = viewSlope(camera, forward)
    const eye = camera.position
    // Keep the bend in close views and through binoculars. Compare the
    // horizontal distance so the same choice works in the lake reflection.
    const limit = camera.isPerspectiveCamera ? Math.max(32, 20 * camera.projectionMatrix.elements[5]) : 70
    // Going through all the roots takes longer than drawing a few beyond the edge of the view.
    if (lastGrowing === growing && (!growing ||
        (bendRange.value === limit && Math.abs(lastSlope - slope) < .02 && !lastSlope === !slope && lastEye.distanceToSquared(eye) < step * step && lastDirection.distanceToSquared(forward) < .035 ** 2))) return
    bendRange.value = limit
    lastGrowing = growing
    lastEye.copy(eye)
    lastDirection.copy(forward)
    lastSlope = slope
    const padding = Math.hypot(1, slope), room = step + 69 * .055
    for (const item of plots) {
      const { center, radius } = item.sphere
      const x = center.x - eye.x, z = center.z - eye.z
      if (!growing || center.distanceToSquared(eye) > (69 + step + radius) ** 2 || outsideView(x, z, forward, slope, (radius + room) * padding)) {
        if (item.near) item.near.visible = false
        if (item.far) item.far.visible = false
        continue
      }
      // A plot can straddle a view edge or the shader's fade limit. Pack
      // just the visible roots, allowing for the entire tuft in the wind.
      // Reusing the prefix avoids uploading a new buffer for small turns.
      const roots = item.root.array
      let near = 0, far = 0, nearChanged = false, farChanged = false
      for (let i = 0; i < roots.length; i += 4) {
        const dx = roots[i] - eye.x, dz = roots[i + 2] - eye.z
        const d2 = dx * dx + dz * dz
        if (d2 > (69 + step) ** 2 || outsideView(dx, dz, forward, slope, (1.3 + room) * padding)) continue
        // The shader straightens a full blade beyond the limit, but cannot bend a simple one.
        const close = d2 < (limit + step) ** 2
        const mesh = close ? item.near ??= plant(item, shape) : item.far ??= plant(item, tips)
        const visible = mesh.geometry.attributes.root, packed = visible.array
        const n = (close ? near++ : far++) * 4
        if (packed[n] !== roots[i] || packed[n + 1] !== roots[i + 1] ||
            packed[n + 2] !== roots[i + 2] || packed[n + 3] !== roots[i + 3]) {
          visible.setXYZW(n / 4, roots[i], roots[i + 1], roots[i + 2], roots[i + 3])
          if (close) nearChanged = true
          else farChanged = true
        }
      }
      show(item.near, near, nearChanged)
      show(item.far, far, farChanged)
    }
  }, { part })
  function show(mesh, count, changed) {
    if (!mesh) return
    if (changed) mesh.geometry.attributes.root.needsUpdate = true
    mesh.geometry.instanceCount = count
    mesh.visible = count > 0
  }
}
