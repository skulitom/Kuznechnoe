import * as T from 'three'
import { fixtures, scanPhase, shopCoords } from './marketPlan.js'

const uniforms = [
  { name: 'Ирина', skin: 0xffc29f, hair: 0x532d24, trim: 0x834b33 },
  { name: 'Максим', skin: 0xeca886, hair: 0x32262a, trim: 0x473332 },
  { name: 'Елена', skin: 0xffceb0, hair: 0xbd8551, trim: 0xe9b573 },
]

// Use the same fluorescent light as the checkout fixtures, with a softer
// finish on cloth and skin. Each moving part is one draw call.
function mannequin() {
  const geometry = new T.SphereGeometry(1, 16, 12)
  const normal = geometry.attributes.normal
  const colors = []
  for (let i = 0; i < normal.count; i++) {
    const light = 0.68 + 0.25 * normal.getY(i) + 0.12 * normal.getZ(i) + 0.09 * normal.getX(i)
    colors.push(light, light, light * 0.95)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const material = new T.MeshBasicMaterial({ vertexColors: true })
  const pose = new T.Object3D(), tint = new T.Color()
  return (parent, draw) => {
    const pieces = []
    draw((...args) => pieces.push(args))
    const mesh = new T.InstancedMesh(geometry, material, pieces.length)
    pieces.forEach(([color, x, y, z, w, h, l, tilt = 0, roll = 0], i) => {
      pose.position.set(x, y, z)
      pose.scale.set(w, h, l)
      pose.rotation.set(tilt, 0, roll)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, tint.set(color))
    })
    parent.add(mesh)
    return mesh
  }
}

export function checkoutStaff(parent, surface, parts) {
  const sculpt = mannequin()
  const badges = surface(384, 480, (c) => {
    uniforms.forEach(({ name }, lane) => {
      const y = lane * 160
      c.fillStyle = '#fffbee'
      c.fillRect(0, y, 384, 160)
      c.fillStyle = '#39863b'
      c.fillRect(0, y + 139, 384, 21)
      c.fillStyle = '#c9152b'
      c.beginPath()
      c.arc(63, y + 70, 52, 0, 2 * Math.PI)
      c.fill()
      c.fillStyle = 'white'
      c.font = 'italic bold 100px Georgia'
      c.fillText('5', 33, y + 99)
      c.fillStyle = '#383233'
      c.font = 'bold 58px Arial'
      c.fillText(name, 130, y + 92)
    })
  })

  const staff = fixtures.filter((f) => f.kind === 'chair').map(({ x, d }, lane) => {
    const { skin, hair, trim } = uniforms[lane]
    const polo = 0xdb182e, green = 0x399949, trousers = 0x292935, shoe = 0x1f1a20
    const body = sculpt(parent, (oval) => {
      oval(trousers, 0, 0.81, 0, 0.197, 0.105, 0.14)
      oval(polo, 0, 1.06, 0.017, 0.174, 0.256, 0.13, 0.09)
      oval(polo, 0, 1.239, 0.033, lane === 1 ? 0.228 : 0.205, 0.14, 0.136)
      oval(skin, 0, 1.382, 0.056, 0.063, 0.113, 0.063)
      oval(green, 0, 1.342, 0.044, 0.101, 0.053, 0.101)
      for (const side of [-1, 1]) {
        oval(trousers, side * 0.099, 0.79, 0.143, 0.091, 0.09, 0.212)
        oval(trousers, side * 0.106, 0.525, 0.249, 0.078, 0.296, 0.081, 0.14)
        oval(shoe, side * 0.106, 0.236, 0.237, 0.079, 0.056, 0.113)
        oval(polo, side * 0.043, 1.31, 0.136, 0.032, 0.075, 0.018, -0.36, -side * 0.62)
        oval(0xfff9e4, side * 0.033, 1.298, 0.166, 0.006, 0.058, 0.006, -0.31, -side * 0.62)
        oval(polo, side * 0.202, 1.217, 0.106, 0.079, 0.149, 0.089, -0.64, side * 0.19)
        oval(green, side * 0.215, 1.16, 0.156, 0.078, 0.035, 0.083, -0.69)
        oval(skin, side * 0.22, 1.134, 0.193, 0.061, 0.064, 0.101, 0.35)
      }
      oval(skin, -0.211, 1.164, 0.355, 0.049, 0.046, 0.194, -0.14)
      oval(0x353438, -0.209, 1.18, 0.447, 0.048, 0.046, 0.021)
      oval(0xe7d5b3, -0.209, 1.225, 0.447, 0.02, 0.006, 0.02)
      oval(skin, -0.194, 1.176, 0.511, 0.049, 0.031, 0.065)
      oval(skin, -0.15, 1.169, 0.515, 0.022, 0.022, 0.042)
      for (let j = 0; j < 4; j++)
        oval(skin, -0.221 + j * 0.02, 1.164, 0.562, 0.011, 0.015, 0.045 - Math.abs(j - 1) * 0.005, 0.25)
    })
    body.position.set(x, 0, -d)
    parts.label(badges, x + 0.091, 1.231, d - 0.166, 0.105, 0.044, 0, -1, [0, lane / 3, 1, 1 / 3])
    const arm = sculpt(body, (oval) => {
      oval(skin, 0, 0.04, 0.146, 0.051, 0.048, 0.188, -0.19)
      oval(skin, 0, 0.064, 0.327, 0.048, 0.031, 0.068)
      oval(skin, -0.04, 0.056, 0.33, 0.023, 0.025, 0.049)
      for (let j = 0; j < 4; j++)
        oval(skin, -0.03 + j * 0.02, 0.057, 0.39, 0.011, 0.016, 0.057 - Math.abs(j - 1) * 0.006, 0.19)
    })
    arm.position.set(0.22, 1.131, 0.205)

    const head = sculpt(body, (oval) => {
      oval(skin, 0, 0.129, 0, 0.108, 0.141, 0.112)
      oval(skin, 0, 0.084, 0.031, 0.096, 0.102, 0.092)
      oval(skin, 0, 0.096, 0.12, 0.015, 0.019, 0.015)
      for (let j = -3; j <= 3; j++)
        oval(0x963e39, j * 0.008, 0.048 + 0.0007 * j * j, 0.117 - 0.00032 * j * j, 0.006, 0.003, 0.003)
      oval(hair, 0, 0.157, -0.031, 0.122, 0.142, 0.116)
      oval(hair, 0, 0.234, 0.016, 0.116, 0.073, 0.099, 0.12)
      for (const side of [-1, 1]) {
        oval(skin, side * 0.104, 0.109, 0, 0.019, 0.032, 0.019)
        oval(hair, side * 0.044, 0.157, 0.102, 0.025, 0.005, 0.006, 0, -side * 0.14)
        oval(hair, side * 0.098, 0.183, 0.011, 0.021, 0.061, 0.054)
        if (lane === 2) {
          oval(hair, side * 0.102, 0.103, -0.028, 0.046, 0.142, 0.091, 0.25)
          oval(trim, side * 0.112, 0.136, 0.03, 0.026, 0.103, 0.036, 0.35)
          for (let k = 0; k < 20; k++) {
            const a = Math.PI * k / 10
            oval(0x512c28, side * (0.047 + 0.037 * Math.cos(a)), 0.124 + 0.027 * Math.sin(a), 0.126 - 0.01 * Math.cos(a), 0.007, 0.005, 0.004)
          }
        }
      }
      if (lane === 2) oval(0x512c28, 0, 0.13, 0.136, 0.017, 0.004, 0.004)
      if (lane === 0) oval(hair, 0, 0.278, -0.078, 0.074, 0.076, 0.074)
      oval(hair, -0.048, 0.23, 0.068, 0.082, 0.039, 0.054, 0, 0.51)
      oval(trim, -0.054, 0.237, 0.108, 0.059, 0.012, 0.012, 0, 0.49)
      oval(hair, 0.073, 0.222, 0.064, 0.054, 0.032, 0.045, 0, -0.69)
    })
    head.position.set(0, lane === 1 ? 1.439 : 1.405, 0.061)
    const eyes = sculpt(head, (oval) => {
      for (const side of [-1, 1]) {
        oval(0x382623, side * 0.042, 0, 0.107, 0.011, 0.014, 0.009)
        oval(0xfffaf4, side * 0.042 - 0.003, 0.005, 0.115, 0.003, 0.003, 0.002)
      }
    })
    eyes.position.y = 0.124
    return { x, d, head, eyes, arm }
  })

  return (eye, time) => {
    const at = shopCoords(eye.x, eye.z)
    if (!at) return
    staff.forEach(({ x, d, head, arm, eyes }, lane) => {
      const t = time ?? 0
      const phase = scanPhase(t, lane)
      const reach = 1 - T.MathUtils.smoothstep(Math.abs(phase), 0.06, 0.86)
      const idle = Math.sin(t * 1.67 + lane * 4)
      const u = at[0] - x, forward = d - at[1]
      const attention = time == null || forward <= 0 ? 0 :
        T.MathUtils.smoothstep(forward, 0, 0.8) * (1 - T.MathUtils.smoothstep(Math.hypot(u, forward), 2, 3.8))
      const look = T.MathUtils.clamp(Math.atan2(u, forward), -0.7, 0.7)
      const yaw = T.MathUtils.lerp(-0.34 + 0.13 * idle, look, attention)
      head.rotation.set(0.22 - 0.32 * attention + 0.034 * idle + 0.47 * reach, yaw * (1 - reach), 0.028 * idle, 'YXZ')
      arm.rotation.set(0.012 - 0.11 * reach, -0.69 + 0.72 * reach + 0.029 * idle, 0)
      eyes.scale.y = 1 - 0.97 * Math.max(0, 1 - Math.abs((t + lane) % (3.8 + lane * 0.41) - 2) * 11)
    })
  }
}
