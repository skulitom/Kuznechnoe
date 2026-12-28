import * as T from 'three'
import { glowReach } from './glowworms.js'

const most = 160, near = 26, nearby = 9
// Yellowish green, close to the light of the real insect.
const green = 'vec3(.50,1.,.20)'

// A blade of grass with the beetle head up on it. She is flat, brown and wingless, and the
// last rings of her body shine through on the underside, which she turns outwards.
export function wormGeometry() {
  const position = [], normal = [], color = [], index = []
  const blade = t => [.004 + .075 * t * t, .36 * t, .006 * Math.sin(5 * t)], paint = new T.Color()
  for (let k = 0; k <= 9; k++) {
    const t = k / 9, [x, y, z] = blade(t), w = .0032 * (1 - t * t) + .0003
    paint.setHex(0x5d7f34).lerp(new T.Color(0x8fa85a), t)
    for (const side of [-1, 1]) {
      position.push(x, y, z + side * w)
      normal.push(-.6, .4, .69 * side)
      color.push(paint.r, paint.g, paint.b)
    }
    if (k) index.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1)
  }
  // Twelve rings from the tail to the shield over the head.
  const ball = new T.IcosahedronGeometry(1, 1), at = ball.attributes.position, up = new T.Vector3(), across = new T.Vector3(), out = new T.Vector3(), v = new T.Vector3(), n = new T.Vector3()
  for (let k = 0; k < 12; k++) {
    const f = k / 11, t = .565 + .062 * f, [x, y, z] = blade(t), [x1, y1, z1] = blade(t + .01)
    up.set(x1 - x, y1 - y, z1 - z).normalize()
    across.set(0, 0, 1)
    out.crossVectors(across, up).normalize().negate()
    const lift = .0026 + .006 * Math.max(0, .3 - f) / .3, wide = .0034 * Math.sin(Math.PI * (.2 + .62 * f)) + .0006, shines = k < 3
    paint.setHex(shines ? 0xe9ffa0 : k === 11 ? 0x6e5136 : k % 2 ? 0x3b2a1c : 0x4a3524)
    const first = position.length / 3
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i)
      n.copy(v)
      position.push(...[0, 1, 2].map(c => [x, y, z][c] + out.getComponent(c) * (lift + v.x * .0014) + up.getComponent(c) * v.y * .0016 + across.getComponent(c) * v.z * wide))
      normal.push(...[0, 1, 2].map(c => out.getComponent(c) * n.x + up.getComponent(c) * n.y + across.getComponent(c) * n.z))
      color.push(paint.r, paint.g, paint.b)
      index.push(first + i)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(index)
  return g
}

export function glowwormView(scene, prepare) {
  let bodies, halos, pools
  const uniforms = { tall: { value: 720 } }, matrix = new T.Matrix4(), turn = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), size = new T.Vector3(), at = new T.Vector3(), buffer = new T.Vector4()
  function make() {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    prepare(material)
    bodies = new T.InstancedMesh(wormGeometry(), material, near)
    // Light on the grass and the ground below it.
    pools = new T.InstancedMesh(new T.CircleGeometry(.62, 20).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v; varying float lit;
        void main(){v=position.xz/.62;lit=instanceMatrix[1][1];vec4 p=instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec2 v; varying float lit;
        void main(){float r=dot(v,v);gl_FragColor=vec4(${green}*.038*lit*exp(-6.5*r)*(1.-r),1.);
        #include <colorspace_fragment>
        }`,
    }), near)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * most), 3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('lit', new T.BufferAttribute(new Float32Array(most), 1).setUsage(T.DynamicDrawUsage))
    halos = new T.Points(g, new T.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `uniform float tall; attribute float lit; varying float power,share;
        void main(){
          vec4 v=viewMatrix*vec4(position,1.);
          float d=max(length(v.xyz),.1);
          // Blades of grass in front of it hardly dim the glow.
          v.xyz*=1.-min(.3,.22/d);
          gl_Position=projectionMatrix*v;
          float size=tall*.5*projectionMatrix[1][1]*.46/d;
          gl_PointSize=clamp(size,7.,260.);
          share=gl_PointSize/max(size,.01);
          power=lit*(1.-smoothstep(${glowReach - 12}.,${glowReach}.,d))/(1.+.35*(share-1.));
        }`,
      fragmentShader: `varying float power,share;
        void main(){
          float r=2.*length(gl_PointCoord-.5);
          float core=exp(-pow(r*13./min(share,3.),2.)),halo=max(0.,exp(-5.2*r)-.0055);
          gl_FragColor=vec4((mix(${green},vec3(.93,1.,.72),core)*core*1.15+${green}*halo*.5)*power,1.);
          #include <colorspace_fragment>
        }`,
    }))
    for (const o of [bodies, pools, halos]) {
      o.frustumCulled = false
      o.visible = false
      scene.add(o)
    }
  }
  function draw(list, camera, renderer, flying = []) {
    if (!list.length && !flying.length) {
      if (bodies) bodies.visible = pools.visible = halos.visible = false
      return
    }
    if (!bodies) make()
    uniforms.tall.value = renderer.getCurrentViewport(buffer).w
    const spots = halos.geometry.attributes.position, lit = halos.geometry.attributes.lit
    let n = 0, m = 0
    for (const f of flying) {
      spots.setXYZ(n, ...f.at)
      lit.setX(n++, f.lit)
    }
    for (const w of list) {
      if (n < most) {
        spots.setXYZ(n, ...w.at)
        lit.setX(n++, w.lit)
      }
      if (m === near || Math.hypot(w.x - camera.position.x, w.z - camera.position.z) > nearby) continue
      turn.setFromAxisAngle(Y, w.yaw)
      bodies.setMatrixAt(m, matrix.compose(at.set(w.x, w.y, w.z), turn, size.setScalar(w.size)))
      pools.setMatrixAt(m++, matrix.compose(at.set(w.at[0], w.y + .035, w.at[2]), turn.identity(), size.set(1, w.lit, 1)))
    }
    halos.geometry.setDrawRange(0, n)
    spots.needsUpdate = lit.needsUpdate = true
    halos.visible = n > 0
    for (const o of [bodies, pools]) {
      o.count = m
      o.visible = m > 0
      o.instanceMatrix.needsUpdate = true
    }
  }
  // The halo reaches the walker before the light on the ground.
  // Ask for both programs before either comes into view.
  return Object.assign(draw, {
    prepare() {
      if (!bodies) make()
      return [bodies, pools, halos]
    },
  })
}
