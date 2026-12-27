import * as T from 'three'
import { dressSleeve } from './handWool.js'
import { fingers } from './handShape.js'
import { openHand, sleeveView } from './wave.js'
import { markerColor } from './partyPlayers.js'
import { circlePose, pointLife } from './pointing.js'
import { laserMount } from './laserMount.js'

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

// A bright centre and a soft red halo. The town's depth buffer clips both.
function glint() {
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    vertexShader: `varying vec2 at;
      void main() {
        at = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `varying vec2 at;
      void main() {
        float d = length(at);
        float hot = 1. - smoothstep(.04, .19, d);
        float core = 1. - smoothstep(.2, .32, d);
        float halo = .67 * (1. - smoothstep(.2, 1., d)) * smoothstep(-.5, -.24, at.y);
        gl_FragColor = vec4(1., .004 + .88 * hot, .002 + .67 * hot, mix(halo, 1., core));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthTest: true, depthWrite: false,
  }))
  mesh.renderOrder = 60
  return mesh
}

export function pointView(scene, camera, distance, reduced) {
  const circles = new Map(), dots = new Map(), group = new T.Group(), at = new T.Vector3()
  group.name = 'pointing'
  scene.add(group)
  function make(who) {
    const mesh = circle()
    group.add(mesh)
    circles.set(who, { mesh, clear: 1 })
    return circles.get(who)
  }
  make('me')
  const { showHand, sleeve } = handView(camera), spot = new T.Vector3()
  let last = 0
  function draw(marks, slot, height, mine, time, state) {
    const dt = Math.max(0, Math.min(.1, time - last))
    last = time
    if (marks.length || mine) camera.updateWorldMatrix(true, false)
    for (const { mesh } of circles.values()) mesh.visible = false
    for (const dot of dots.values()) dot.visible = false
    for (const m of marks) {
      at.set(m.x, m.y, m.z)
      const depth = -spot.copy(at).applyMatrix4(camera.matrixWorldInverse).z
      if (depth <= 0) continue
      const unit = depth * 2 / height / camera.projectionMatrix.elements[5]
      if (m.grade) {
        let dot = dots.get(m.who)
        if (!dot) {
          dots.set(m.who, dot = glint())
          group.add(dot)
        }
        // Foreshorten the glow near the horizon and keep the hot centre
        // above the ground even when the position was rounded down.
        const size = T.MathUtils.clamp(.065, 9 * unit, 20 * unit)
        const rise = size * Math.max(.52, Math.abs(camera.position.y - at.y) / camera.position.distanceTo(at))
        dot.position.copy(at).y += .008 + .4 * rise
        dot.quaternion.copy(camera.quaternion)
        dot.scale.set(size, rise, 1)
        dot.visible = true
        continue
      }
      const pose = circlePose(m.age, reduced)
      if (!pose) continue
      const view = circles.get(m.who) ?? make(m.who), { mesh } = view, { uniforms } = mesh.material
      // The same size on the screen from anywhere. Up close it lies on the
      // thing itself, but it never fills the view of somebody pointed at.
      const even = unit * pixels
      const size = Math.min(Math.max(.045, even), 1.45 * even)
      mesh.position.copy(at)
      mesh.quaternion.copy(camera.quaternion)
      mesh.scale.setScalar(size * reach)
      // Keep a hint through a wall or under the glove that took over.
      const clear = m.behind || m.who === 'me' && m.raised === null ? .38 : 1
      view.clear = m.age < .05 || reduced ? clear : view.clear + (clear - view.clear) * (1 - Math.exp(-dt * 9))
      uniforms.radius.value = pose.radius
      uniforms.opacity.value = pose.opacity * view.clear
      uniforms.color.value.set(markerColor(m.who === 'me' ? slot : m.who))
      mesh.visible = true
    }
    showHand(mine, slot, state)
  }
  // Each depth check draws the town again. Only check visible circles,
  // oldest request first, and let the card finish before asking again.
  let pending = false
  function look(marks) {
    if (pending) return
    const lens = camera.projectionMatrix.elements
    let next, longest = 0
    for (const m of marks) {
      if (m.grade) continue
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
  return { draw, look, group, sleeve }
}

// Pose the wrist in the view, then aim along the index finger rather than
// through the centre of the palm. The elbow stays low on the right.
function handView(camera) {
  const hand = openHand(true), { sleeve, jacket } = sleeveView(camera, hand, 1.1)
  const to = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3()
  const up = new T.Vector3(0, 1, 0), fore = new T.Vector3(), turn = new T.Matrix4()
  const roll = new T.Quaternion(), pose = new T.Quaternion()
  sleeve.visible = false
  function showHand(aim, slot, state) {
    sleeve.visible = false
    if (!aim) return
    laserMount(hand, aim.grade)
    to.set(aim.x, aim.y, aim.z).applyMatrix4(camera.matrixWorldInverse)
    if (to.z >= 0) return
    const lens = camera.projectionMatrix.elements
    const u = -to.x * lens[0] / to.z, v = -to.y * lens[5] / to.z
    // A tap near the edge of a wide view still raises the whole arm.
    const lift = aim.lift * (1 - T.MathUtils.smoothstep(Math.max(Math.abs(u), Math.abs(v)), 1, 1.36))
    if (lift <= 0) return
    sleeve.visible = true
    dressSleeve(jacket, slot, state)
    const depth = .36, height = depth / lens[5], width = depth / lens[0]
    const scale = Math.min(2.24 * height, 3.65 * width)
    sleeve.scale.setScalar(scale)
    const low = 1 - lift
    sleeve.position.set(width * (.31 + .52 * u + .12 * low),
      height * (Math.min(-.44 + .54 * v, v - .44) - 1.55 * low), -depth)
    // Aim through a point on the sightline a little past the fingertip.
    // A plane parallel to the screen keeps the reach stable even at zoom.
    const plane = depth + .68 * height
    y.copy(to).multiplyScalar(-plane / to.z).sub(sleeve.position).normalize()
    z.copy(up).addScaledVector(y, -y.y).normalize()
    roll.setFromAxisAngle(up, .48 + .24 * low)
    pose.setFromRotationMatrix(turn.makeBasis(x.crossVectors(y, z), y, z)).multiply(roll)
    sleeve.position.addScaledVector(x.set(1, 0, 0).applyQuaternion(pose), -fingers[0].at[0] * scale)
    // The cuff follows the forearm. A small bend at the wrist lets the
    // fingers line up with the spot without pivoting the whole sleeve.
    fore.set(-.55, .83, -.47).normalize().multiplyScalar(.47).add(y).normalize()
    sleeve.quaternion.setFromUnitVectors(up, fore)
    hand.quaternion.copy(sleeve.quaternion).invert().multiply(pose)
  }
  return { showHand, sleeve }
}
