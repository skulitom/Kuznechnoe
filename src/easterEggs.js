import * as T from 'three'
import { eggs } from './pocket.js'

function paintedShell(color) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const g = canvas.getContext('2d')
  g.fillStyle = color
  g.fillRect(0, 0, 512, 256)
  g.fillStyle = '#ffdc66'
  for (const y of [61, 180]) g.fillRect(0, y, 512, 10)
  g.fillStyle = g.strokeStyle = '#fff7dd'
  g.lineWidth = 8
  g.lineJoin = 'round'
  g.beginPath()
  for (let x = -32; x <= 544; x += 32) g.lineTo(x, x % 64 ? 145 : 105)
  g.stroke()
  for (let x = 0; x <= 512; x += 32) {
    g.beginPath()
    g.arc(x, x % 64 ? 104 : 147, 7, 0, 2 * Math.PI)
    g.fill()
  }
  for (const y of [75, 172]) g.fillRect(0, y, 512, 4)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function easterEggs(scene, H, found) {
  const shell = new T.SphereGeometry(1, 32, 24)
  const pos = shell.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const radius = 0.145 * (1 - y * 0.2)
    pos.setXYZ(i, pos.getX(i) * radius, (y + 1) * 0.2, pos.getZ(i) * radius)
  }
  shell.computeVertexNormals()
  const shade = new T.CircleGeometry(0.135, 24).rotateX(-Math.PI / 2)
  const shadow = new T.MeshBasicMaterial({
    color: 0x132330,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  })
  const models = eggs.map(({ id, color, point: [x, z], lift }) => {
    const map = paintedShell(color)
    const mesh = new T.Mesh(
      shell,
      new T.MeshStandardMaterial({
        map,
        roughness: 0.32,
        emissive: 0xffffff,
        emissiveMap: map,
        emissiveIntensity: 0.3,
      }),
    )
    mesh.add(new T.Mesh(shade, shadow))
    mesh.position.set(x, H(x, z) + lift + 0.006, z)
    scene.add(mesh)
    return { mesh, id }
  })
  return (s) => {
    for (const { mesh, id } of models) {
      mesh.visible =
        s.mode === 'walk' &&
        !s.target &&
        !found.has(id) &&
        Math.hypot(s.x - mesh.position.x, s.z - mesh.position.z) < 60
    }
  }
}
