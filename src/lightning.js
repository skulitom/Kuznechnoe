import * as T from 'three'

// Midpoint displacement in world space keeps the forks in the same place
// for people watching from opposite sides of town.
export function forks({ x, z, seed }) {
  const paths = []
  const jitter = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  function channel(a, b, width, depth) {
    const points = [a]
    function split(p, q, n) {
      if (!n) return points.push(q)
      const span = p.distanceTo(q) * .21
      const mid = p.clone().lerp(q, .5)
      mid.x += span * jitter()
      mid.z += span * jitter()
      mid.y += span * .45 * jitter()
      split(p, mid, n - 1)
      split(mid, q, n - 1)
    }
    split(a, b, depth)
    paths.push({ points, width })
    return points
  }
  const main = channel(new T.Vector3(x, 460, z), new T.Vector3(x + 95 * jitter(), 0, z + 95 * jitter()), 1, 7)
  for (let i = 0; i < 7; i++) {
    const p = main[13 + 13 * i + Math.round(jitter() * 6)]
    const a = i * 2.4 + jitter()
    const r = 72 + jitter() * 54
    const q = p.clone().add(new T.Vector3(Math.cos(a) * r, -r * (.9 + .58 * jitter()), Math.sin(a) * r))
    const fork = channel(p, q, .52, 5)
    const tip = fork[13].clone().add(new T.Vector3(jitter() * 50, -38, jitter() * 50))
    channel(fork[13], tip, .25, 3)
  }
  return paths
}

// One camera-facing ribbon batch, rebuilt only when a new bolt appears.
// The depth buffer occludes the light behind buildings and tree branches.
export function lightningView(scene, lightning) {
  let bolt, mesh
  function build() {
    const geo = new T.BufferGeometry()
    const mat = new T.ShaderMaterial({
      uniforms: { lightning },
      transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `
        attribute vec3 tangentDir;
        attribute vec2 edge;
        varying vec2 strip;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          vec2 axis=(mat3(viewMatrix)*tangentDir).xy;
          vec2 across=vec2(-axis.y,axis.x)/max(.001,length(axis));
          p.xy+=across*edge.x*max(6.,-p.z*.012)*(.56+.44*edge.y);
          strip=edge;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        uniform vec4 lightning;
        varying vec2 strip;
        void main(){
          float d=abs(strip.x);
          float core=1.-smoothstep(.04,.17,d);
          float halo=exp(-5.*d);
          vec3 colour=vec3(.74,.82,1.)*core+vec3(.42,.54,1.)*halo;
          gl_FragColor=vec4(colour,lightning.w*strip.y);
          #include <colorspace_fragment>
        }`,
    })
    mesh = new T.Mesh(geo, mat)
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  function trace(strike) {
    const positions = [], tangents = [], edges = [], indices = []
    for (const { points, width } of forks(strike)) {
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const tangent = (points[i + 1] ?? p).clone().sub(points[i - 1] ?? p)
        const w = width * (width === 1 ? 1 : 1 - i / (points.length - 1)) * T.MathUtils.smoothstep(460 - p.y, 0, 75)
        const k = positions.length / 3
        positions.push(...p, ...p)
        tangents.push(...tangent, ...tangent)
        edges.push(-1, w, 1, w)
        if (i) indices.push(k - 2, k, k - 1, k, k + 1, k - 1)
      }
    }
    const geometry = mesh.geometry
    for (const [name, values, size] of [['position', positions, 3], ['tangentDir', tangents, 3], ['edge', edges, 2]]) {
      const attr = geometry.getAttribute(name)
      if (!attr) geometry.setAttribute(name, new T.Float32BufferAttribute(values, size))
      else {
        attr.array.set(values)
        attr.needsUpdate = true
      }
    }
    if (!geometry.index) geometry.setIndex(indices)
  }
  // Every bolt uses the same ribbon layout. Give the loading pass a
  // hidden example without starting a storm or changing a live strike.
  function prepare() {
    if (!mesh) {
      build()
      trace({ x: 0, z: 0, seed: 0 })
      mesh.visible = false
    }
    return mesh
  }
  return Object.assign(strike => {
    if (strike === bolt) return
    bolt = strike
    if (strike) {
      if (!mesh) build()
      trace(strike)
    }
    if (mesh) mesh.visible = !!strike
  }, { prepare })
}
