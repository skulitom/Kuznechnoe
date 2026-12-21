import * as T from 'three'
import { ridge, ridgePoint } from './forestPlan.js'
import { planCoordinates } from './plazas.js'

// The western, rounded end of the continuous granite shelf above the ruins.
const u0 = -9.4, v0 = 0.2
const [x, z] = ridgePoint(u0, v0)
const switchV = 2.16
const [bx, bz] = ridgePoint(u0, switchV)
const distance = (u, v) => Math.hypot((u - u0) / 3.87, (v - v0) / 2.49)
const smooth = T.MathUtils.smoothstep
const tau = Math.PI * 2

// Only the small stretch in front of the switch needs a break in the brush.
export function switchClearing(x, z) {
  const [u, v] = planCoordinates(ridge, x, z)
  return Math.abs(u - u0) < 3.45 && v > 2 && v < 10
}

export function canPress(s, eye, height) {
  if (s.mode !== 'walk' || s.seat || s.target || s.jump || s.swimming || s.binoculars) return false
  const dx = s.x - bx, dz = s.z - bz, d = Math.hypot(dx, dz)
  if (d > 2.35 || d < 0.35) return false
  const [, v] = planCoordinates(ridge, s.x, s.z)
  if (v < 2.98) return false
  const h = eye - height
  const aim = (dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) * Math.cos(s.pitch) + h * Math.sin(s.pitch)
  return aim > Math.hypot(d, h) * 0.82
}

function part(parent, geometry, material, x, y, z) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
const alloy = color => new T.MeshLambertMaterial({ color })
const lamp = color => new T.MeshBasicMaterial({ color })
const disc = (r, bottom, h, n = 48) => new T.CylinderGeometry(r, bottom, h, n)

function switchPlate(scene, height) {
  const plate = new T.Group()
  scene.add(plate)
  plate.position.set(bx, height, bz)
  plate.rotation.order = 'YXZ'
  plate.rotation.y = -ridge.angle
  plate.rotation.x = 0.72
  const brass = alloy(0xb3905f), iron = alloy(0x21292c)
  part(plate, disc(0.144, 0.155, 0.13), iron, 0, -0.049, 0)
  part(plate, disc(0.12, 0.126, 0.016), brass, 0, 0.023, 0)
  part(plate, disc(0.096, 0.097, 0.017), iron, 0, 0.032, 0)
  const rim = lamp(0xffac4f)
  part(plate, disc(0.075, 0.075, 0.011), rim, 0, 0.043, 0)
  const key = part(plate, disc(0.06, 0.066, 0.029), alloy(0x813323), 0, 0.051, 0)
  for (let j = 0; j < 3; j++) {
    const a = tau * j / 3
    part(plate, disc(0.008, 0.008, 0.005, 6), iron, Math.sin(a) * 0.109, 0.033, Math.cos(a) * 0.109)
    part(key, new T.BoxGeometry(0.007, 0.004, 0.034), brass,
      Math.sin(a) * 0.02, 0.015, Math.cos(a) * 0.02).rotation.y = a
  }
  return { plate, rim, key }
}

// Reuse the original vertices, UVs, normals and seasonal shader. Split on
// existing triangle edges. The cut rim tapers to the hidden metal underside.
function liftCap(rock, origin, ship, H) {
  const original = rock.geometry
  const bed = original.clone(), cap = original.clone()
  const { uv, position } = bed.attributes
  const inner = [], edges = new Map()
  const u = i => uv.getX(i) * 5, v = i => uv.getY(i) * 5
  for (let i = 0; i < position.count; i++) {
    const r = distance(u(i), v(i))
    if (r < 1) {
      const ground = H(position.getX(i), position.getZ(i))
      position.setY(i, T.MathUtils.lerp(ground - 0.08, position.getY(i), smooth(r, 0.67, 1)))
    }
  }
  bed.computeVertexNormals()
  const index = original.index.array
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (distance((u(a) + u(b) + u(c)) / 3, (v(a) + v(b) + v(c)) / 3) > 1) continue
    inner.push(a, b, c)
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      if (!edges.delete(q * position.count + p)) edges.set(p * position.count + q, [p, q])
    }
  }
  cap.setIndex(inner)
  cap.translate(-origin.x, -origin.y, -origin.z)
  const vertices = [], coords = []
  const p = new T.Vector3()
  function vertex(i, bottom) {
    p.fromBufferAttribute(cap.attributes.position, i)
    if (bottom) {
      p.x *= 0.86
      p.z *= 0.86
      p.y = -0.68
    }
    vertices.push(p.x, p.y, p.z)
    coords.push(u(i) / 5, (v(i) + (bottom ? 1.1 : 0)) / 5)
  }
  for (const [a, b] of edges.values()) {
    vertex(b, false)
    vertex(a, false)
    vertex(a, true)
    vertex(b, false)
    vertex(a, true)
    vertex(b, true)
  }
  const skirt = new T.BufferGeometry()
  skirt.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  skirt.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  skirt.computeVertexNormals()
  for (const geometry of [cap, skirt]) {
    const mesh = part(ship, geometry, rock.material, 0, 0, 0)
    mesh.receiveShadow = true
  }
  return bed
}

function engines(ship) {
  const hull = new T.Group()
  hull.rotation.y = -ridge.angle
  ship.add(hull)
  const metal = alloy(0x414b53), black = alloy(0x121920), gold = alloy(0xba8448)
  const cyan = lamp(0x53edff), white = lamp(0xe1ffff), amber = lamp(0xffad42)
  const belt = new T.Group()
  hull.add(belt)
  belt.scale.set(3.32, 1, 2.14)
  for (const [r, bottom, y, h, material] of [
    [0.79, 1.04, -0.55, 0.33, metal], [1.04, 1.04, -0.725, 0.045, gold],
    [1, 0.98, -0.83, 0.17, black], [0.985, 0.985, -0.935, 0.055, cyan],
    [1, 0.8, -1.07, 0.22, metal], [0.81, 0.74, -1.2, 0.09, black],
  ]) part(belt, disc(r, bottom, h), material, 0, y, 0)
  for (let j = 0; j < 36; j++) {
    const a = tau * j / 36
    const window = new T.CylinderGeometry(1.005, 0.993, 0.095, 4, 1, true, a, 0.117)
    part(belt, window, j % 6 ? white : amber, 0, -0.829, 0)
  }
  const shafts = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { power: { value: 0 } },
    vertexShader: `varying vec2 st;
      void main() {
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 st; uniform float power;
      void main(){
        float glow=pow(st.y,2.6)*(.78+.22*cos(st.x*62.832));
        gl_FragColor=vec4(.11,.81,1.,glow*power);
      }`,
  })
  for (let j = 0; j < 4; j++) {
    const hub = new T.Group()
    hull.add(hub)
    if (j) {
      const a = tau * j / 3
      hub.position.set(1.86 * Math.sin(a), -1.19, 1.13 * Math.cos(a))
      hub.scale.setScalar(0.52)
    } else hub.position.y = -1.2
    part(hub, disc(0.83, 0.68, 0.21), black, 0, -0.05, 0)
    part(hub, disc(0.69, 0.68, 0.044), gold, 0, -0.16, 0)
    part(hub, disc(0.57, 0.6, 0.08), cyan, 0, -0.208, 0)
    part(hub, disc(0.43, 0.42, 0.062), white, 0, -0.22, 0)
    part(hub, new T.CylinderGeometry(0.57, 1.33, 3.8, 32, 1, true), shafts, 0, -2.14, 0)
  }
  return shafts.uniforms.power
}

export function rockShip(scene, H, rock, rise, reduced) {
  const y = H(x, z), height = H(bx, bz) + rise(u0, switchV)
  const origin = new T.Vector3(x, y, z)
  const { plate, key, rim } = switchPlate(scene, height)
  const original = rock.geometry
  const ship = new T.Group()
  scene.add(ship)
  ship.visible = false
  let bed, power, elapsed = 0, focus, active = false
  const action = (s, eye) => !active && Math.abs(s.x - bx) < 2.36 && Math.abs(s.z - bz) < 2.36 &&
    canPress(s, eye(), height)
  function launch(s, eye) {
    if (!action(s, eye)) return false
    if (!bed) {
      bed = liftCap(rock, origin, ship, H)
      power = engines(ship)
    }
    active = true
    focus = { x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch }
    key.position.y = 0.037
    rim.color.setHex(0x72f9ff)
    return true
  }
  function step(s, dt) {
    if (!active) return false
    const [u, v] = planCoordinates(ridge, s.x, s.z)
    const near = distance(u, v)
    // Never lower the hull onto a walker. Leave room to retreat from below.
    elapsed += dt
    if (near < 1.15) {
      // Raise the hull if someone walks in mid-launch or mid-descent.
      const clearance = smooth(1.15 - near, 0, 0.28)
      elapsed = Math.max(elapsed, 2.8 * clearance)
      if (elapsed >= 16) elapsed = Math.max(16, elapsed - dt * 3)
      elapsed = Math.min(elapsed, 19 - 2.8 * clearance)
    }
    if (s.mode !== 'walk' || near > 19 || elapsed >= 19) {
      elapsed = 0
      active = false
      ship.visible = false
      plate.visible = true
      key.position.y = 0.051
      rim.color.setHex(0xffac4f)
      rock.geometry = original
      return true
    }
    if (s.jump || s.binoculars || Math.hypot(s.x - focus.x, s.z - focus.z) > 0.14 ||
        Math.abs(s.yaw - focus.yaw) + Math.abs(s.pitch - focus.pitch) > 0.08) focus.off = true
    const lift = smooth(elapsed, 0.65, 3.6) * (1 - smooth(elapsed, 16, 18.95))
    ship.visible = lift > 0
    plate.visible = !ship.visible
    rock.geometry = ship.visible ? bed : original
    const sway = reduced ? 0 : lift
    ship.position.set(x, y + 5.68 * lift + 0.13 * sway * Math.sin(elapsed * 1.77), z)
    ship.rotation.set(0.037 * sway * Math.sin(elapsed), 0.31 * sway * Math.sin(elapsed * 0.43), 0)
    power.value = lift * 0.72 + sway * 0.09 * Math.sin(elapsed * 3)
    return true
  }
  // Frame the reveal through the gap in the trees. Release immediately
  // on player input without changing the walker's actual position or look.
  function draw(s, camera, view, fov, aspect) {
    if (!active || focus.off || elapsed > 7 || s.mode !== 'walk') return fov
    const t = reduced ? Number(elapsed < 6) : smooth(elapsed, 0, 1.8) * (1 - smooth(elapsed, 5.25, 7))
    const [a, b] = ridgePoint(u0, 8.72)
    camera.lerp(new T.Vector3(a, y + 2.42, b), t)
    view.lerp(new T.Vector3(x, y + 0.84 + (ship.position.y - y) * 0.86, z), t)
    return T.MathUtils.lerp(fov, Math.max(53, 2 * T.MathUtils.radToDeg(Math.atan(0.57 / aspect))), t)
  }
  return {
    action, launch, step, draw,
    surface: (u, v, h) => ship.visible ? h * smooth(distance(u, v), 0.67, 1) : h,
    status: () => !active ? null : { phase: elapsed < 3.6 ? 'launch' : elapsed <= 16 ? 'hover' : 'landing',
      lift: +Math.max(0, ship.position.y - y).toFixed(2) },
  }
}
