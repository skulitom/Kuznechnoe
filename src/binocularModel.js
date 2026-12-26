import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const betweenBarrels = .10048, barrelRadius = .0445

// A little shared sheet for the coating on the glass, the stamped plates and
// the grain of the leatherette. Plain parts sample the white upper right.
function finish() {
  if (typeof document === 'undefined') return null
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 256
  const g = sheet.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 256, 256)
  const glass = g.createRadialGradient(59, 54, 4, 64, 64, 61)
  glass.addColorStop(0, '#0b101c')
  glass.addColorStop(.44, '#132338')
  glass.addColorStop(.8, '#3a6c80')
  glass.addColorStop(.94, '#475279')
  glass.addColorStop(1, '#101623')
  g.fillStyle = glass
  g.fillRect(0, 0, 128, 128)
  // A pale arc of sky in each recessed lens.
  for (const [x, y, w, h, colour] of [[49, 31, 31, 12, '#99d3ff84'], [37, 31, 13, 5, '#effaff'], [91, 95, 13, 4, '#edac7088']]) {
    g.fillStyle = colour
    g.beginPath()
    g.ellipse(x, y, w, h, -.53, 0, 2 * Math.PI)
    g.fill()
  }
  g.fillStyle = '#38413e'
  g.fillRect(0, 128, 256, 58)
  g.fillStyle = '#e5dfc5'
  g.textAlign = 'center'
  g.font = 'bold 24px Arial, sans-serif'
  g.fillText('БПЦ', 64, 153)
  g.fillText('7×50', 64, 176)
  g.font = 'bold 17px Arial, sans-serif'
  g.fillText('№ 84156', 192, 164)
  g.fillStyle = '#394340'
  g.fillRect(0, 190, 256, 66)
  let seed = 195
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 2400; i++) {
    const x = 256 * rand(), y = 190 + 66 * rand()
    g.fillStyle = i % 3 ? '#14191773' : '#95988341'
    g.fillRect(x, y, 1 + i % 3, 1.5)
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Millimetres, looking along -Z. Turn the profiles in one piece so there are
// no hidden caps between the rings. Both hands and loose pairs share one mesh.
function make() {
  const parts = [], map = finish(), tint = new T.Color()
  const black = 0x171b1d, rubber = 0x262c2d, enamel = 0x38413e, edge = 0x75807a, steel = 0xb3b3a3
  function add(geometry, paint, [x, y, w, h] = [192, 64, 0, 0]) {
    const { position, uv } = geometry.attributes
    const colours = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    for (let i = 0; i < position.count; i++) {
      tint.set(typeof paint === 'function' ? paint(i) : paint)
      colours.setXYZ(i, tint.r, tint.g, tint.b)
      uv.setXY(i, (x + w * uv.getX(i)) / 256, 1 - (y + h * (1 - uv.getY(i))) / 256)
    }
    parts.push(geometry.setAttribute('color', colours))
  }
  function turn(x, profile, sides = 24, region) {
    const g = new T.LatheGeometry(profile.map(([z, r]) => new T.Vector2(r, z)), sides).rotateX(Math.PI / 2)
    add(g.translate(x, 0, 0), i => profile[i % profile.length][2], region)
    return g
  }
  function lens(x, z, r, front) {
    const face = new T.CircleGeometry(r, 24)
    if (front) face.rotateY(Math.PI)
    add(face.translate(x, 0, z), map ? 0xffffff : 0x33526c, [4, 4, 120, 120])
  }
  function screw(x, y, z, r, angle) {
    add(new T.CylinderGeometry(r, r, 1, 10).rotateX(Math.PI / 2).translate(x, y, z), steel)
    add(new T.PlaneGeometry(1.65 * r, .43 * r).rotateZ(angle).translate(x, y, z + .6), black)
  }
  for (const side of [-1, 1]) {
    const x = side * betweenBarrels * 500, eye = side * 33
    // The objectives are further apart than the eyepieces. Their deep
    // black baffles sit inside the rolled front edges.
    lens(x, -74, 25, true)
    turn(x, [[-74, 25, black], [-81, 26, black], [-82, 28, edge], [-81, 31, rubber],
      [-74, 31, black], [-73, 31, edge], [-72, 29, black], [-69, 29, enamel], [-38, 34, enamel], [-33, 35, black]])
    // The prism housings narrow towards the hinge. Keep the round outside
    // under the fingers, and carry the leather up to the lip of the casting.
    function housing(profile, region) {
      const { position, normal } = turn(x, profile, 32, region).attributes
      for (let i = 0; i < position.count; i++) {
        const dx = position.getX(i) - x
        if (dx * side < 0) {
          position.setX(i, x + dx * .77)
          normal.setX(i, normal.getX(i) / .77)
        }
      }
    }
    const leather = map ? 0xffffff : enamel
    housing([[-34, 0, black], [-34, 44, rubber], [-32, 47.5, edge], [-29, 47.5, black], [-28, 44.5, rubber]])
    housing([[-28, 44.5, leather], [20, 44.5, leather]], [2, 194, 252, 58])
    housing([[20, 44.5, black], [21, 46, black], [25, 46, enamel], [27, 44, edge], [28, 41, enamel], [28, 0, enamel]])
    if (map) add(new T.PlaneGeometry(27, 14).translate(side * 75, 0, 28.15), 0xffffff, [side < 0 ? 8 : 136, 132, 112, 50])
    for (const y of [-26, 26]) screw(side * 72, y, 28.3, 2.5, side + .04 * y)
    // Rubber eyecups, recessed glass and the graduated right dioptre ring.
    turn(eye, [[27, 24, black], [31, 24, rubber], [32, 23, edge], [32, 18, black], [34, 17, rubber],
      [41, 17, black], [42, 19, edge], [43, 19, black], [53, 19, rubber], [54, 17, black],
      [55, 21, black], [64, 21, rubber], [67, 20, rubber], [68, 18, enamel], [68, 15, rubber], [66, 13, black], [62, 13, black]])
    lens(eye, 62, 13, false)
    if (side > 0) for (let i = -6; i <= 6; i++) {
      const tick = new T.PlaneGeometry(1.3, i % 3 ? 3 : 6).rotateX(-Math.PI / 2).translate(0, 19.1, 48)
      add(tick.rotateZ(i * .22).translate(eye, 0, 0), i ? steel : 0xe69552)
    }
  }
  // Split hinge and ribbed focus wheel between the eyepieces.
  for (const z of [-24, 11]) add(new T.BoxGeometry(57, 15, 12).translate(0, 0, z), enamel)
  turn(0, [[-43, 0, enamel], [-43, 10, enamel], [-42, 12, edge], [-41, 12, black], [21, 12, enamel],
    [23, 9, edge], [54, 9, black], [55, 10, black], [56, 9, edge], [56, 7, rubber], [56, 0, rubber]], 16)
  const wheel = turn(0, [[35, 9, black], [36, 13, edge], [52, 13, enamel], [53, 9, black]], 40)
  const { position, color } = wheel.attributes
  // Sink and darken both outer corners on alternate teeth.
  for (let i = 4; i < position.count; i += 8) for (const j of [i + 1, i + 2]) {
    position.setXY(j, position.getX(j) * .88, position.getY(j) * .88)
    color.setXYZ(j, .011, .012, .012)
  }
  wheel.computeVertexNormals()
  screw(0, 0, 56.5, 5, -.45)
  return new T.Mesh(mergeGeometries(parts).scale(.001, .001, .001),
    new T.MeshPhongMaterial({ userData: { held: true }, map, vertexColors: true, specular: 0x292927, shininess: 36 }))
}

let optics
export function binocularModel() {
  optics ??= make()
  return optics.clone()
}
