import * as T from 'three'
import { openHand, sleeveView } from './wave.js'
import { jacketColor, markerColor } from './partyPlayers.js'
import { circlePose, pointLife } from './pointing.js'

// A thin circle in the player's colour, with a soft dark edge to keep it
// readable on snow and sky. It always faces whoever looks at it.
const reach = 4.6 // half the width of the sheet, in final radii
const pixels = 13 // final radius on the screen
function circle() {
  const material = new T.ShaderMaterial({
    uniforms: { color: { value: new T.Color() }, radius: { value: 1 }, opacity: { value: 1 } },
    vertexShader: `varying vec2 at;
      void main() {
        at = position.xy * ${reach.toFixed(1)};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `uniform vec3 color;
      uniform float radius, opacity;
      varying vec2 at;
      void main() {
        float d = length(at), px = fwidth(d);
        float gap = min(abs(d - radius) - .085, d - .16);
        float line = 1. - smoothstep(-px, px, gap);
        float edge = .42 * (1. - smoothstep(0., .3, gap));
        float alpha = line + edge * (1. - line);
        if (alpha * opacity < .004) discard;
        gl_FragColor = vec4(mix(vec3(.004, .012, .01), color, line / alpha), alpha * opacity);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthTest: false, depthWrite: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.renderOrder = 60
  mesh.frustumCulled = false
  mesh.visible = false
  return mesh
}

export function pointView(scene, camera, distance, reduced) {
  const circles = new Map(), group = new T.Group(), at = new T.Vector3()
  group.name = 'pointing'
  scene.add(group)
  function make(who) {
    const mesh = circle()
    group.add(mesh)
    circles.set(who, { mesh, clear: 1 })
    return circles.get(who)
  }
  make('me')
  const showHand = handView(camera)
  let last = 0
  function draw(marks, slot, height, mine, time) {
    const dt = Math.max(0, Math.min(.1, time - last))
    last = time
    for (const { mesh } of circles.values()) mesh.visible = false
    for (const m of marks) {
      const pose = circlePose(m.age, reduced)
      if (!pose) continue
      const view = circles.get(m.who) ?? make(m.who), { mesh } = view, { uniforms } = mesh.material
      const metres = at.set(m.x, m.y, m.z).distanceTo(camera.position)
      // The same size on the screen from anywhere. Up close it lies on the
      // thing itself, but it never fills the view of somebody pointed at.
      const even = metres * pixels * 2 / height / camera.projectionMatrix.elements[5]
      const size = Math.min(Math.max(.045, even), 2 * even)
      mesh.position.copy(at)
      mesh.quaternion.copy(camera.quaternion)
      mesh.scale.setScalar(size * reach)
      // Through a wall it is only a hint.
      const clear = m.behind ? .38 : 1
      view.clear = m.age < .05 || reduced ? clear : view.clear + (clear - view.clear) * (1 - Math.exp(-dt * 9))
      uniforms.radius.value = pose.radius
      uniforms.opacity.value = pose.opacity * view.clear
      uniforms.color.value.set(markerColor(m.who === 'me' ? slot : m.who))
      mesh.visible = true
    }
    showHand(mine, jacketColor(slot))
  }
  // Each depth check draws the town again. Only check visible circles,
  // oldest request first, and let the card finish before asking again.
  let pending = false
  function look(marks) {
    if (pending) return
    const lens = camera.projectionMatrix.elements
    let next, longest = 0
    for (const m of marks) {
      const wait = m.age - m.checked
      if (m.age >= pointLife || wait < .4 || wait <= longest || m.seen && camera.position.distanceTo(m.seen) < .25) continue
      at.set(m.x, m.y, m.z).applyMatrix4(camera.matrixWorldInverse)
      const edge = circles.get(m.who)?.mesh.scale.x ?? 0
      if (at.z >= 0 || (Math.abs(at.x) - edge) * lens[0] > -at.z || (Math.abs(at.y) - edge) * lens[5] > -at.z) continue
      next = m
      longest = wait
    }
    if (!next) return
    next.checked = next.age
    const from = camera.position.clone()
    const metres = at.set(next.x, next.y, next.z).distanceTo(from)
    function finish(depth) {
      pending = false
      if (depth == null || next.age >= pointLife || camera.position.distanceTo(from) >= .25) return
      next.seen = from
      next.behind = depth < metres - Math.max(.4, metres * .04)
    }
    if (metres <= .5) return finish(Infinity)
    pending = true
    distance(from, at).then(finish, () => finish(null))
  }
  return { draw, look, group }
}

// Your own arm. The finger runs towards the spot, wherever you look next.
function handView(camera) {
  const { sleeve, jacket } = sleeveView(camera, openHand(true, true))
  const to = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), turn = new T.Matrix4(), roll = new T.Quaternion()
  roll.setFromAxisAngle(y.set(0, 1, 0), .62)
  sleeve.visible = false
  return (aim, colour) => {
    sleeve.visible = false
    if (!aim) return
    camera.worldToLocal(to.set(aim.x, aim.y, aim.z)).normalize()
    // Looking away lets the arm drop.
    const lift = aim.lift * (1 - T.MathUtils.smoothstep(Math.acos(T.MathUtils.clamp(-to.z, -1, 1)), .5, 1))
    if (lift <= 0) return
    sleeve.visible = true
    jacket.color.setHex(colour)
    const height = .25 / camera.projectionMatrix.elements[5]
    const scale = height * Math.min(1.7, camera.aspect * 2.3)
    sleeve.scale.setScalar(scale)
    sleeve.position.set(height * camera.aspect * .34, height * (-.42 - 1.1 * (1 - lift)), -.25)
    // Turned in a little, so that the finger can be seen from the side.
    y.copy(to).multiplyScalar(.32).sub(sleeve.position).normalize()
    z.set(0, 1, 0).addScaledVector(y, -y.y).normalize()
    sleeve.quaternion.setFromRotationMatrix(turn.makeBasis(x.crossVectors(y, z), y, z)).multiply(roll)
  }
}
