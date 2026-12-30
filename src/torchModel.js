import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// The torch with its foil and cap, and the turned parts it shares with the phone.
// Millimetres. The casing and its fittings share one draw, the lit part another.
export function painted(parts, textured = false) {
  const tint = new T.Color()
  return mergeGeometries(parts.map(([geometry, colour]) => {
    const n = geometry.attributes.position.count, colours = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) tint.set(typeof colour === 'function' ? colour(i) : colour).toArray(colours, 3 * i)
    if (!textured) geometry.deleteAttribute('uv')
    geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
    return geometry.index ? geometry : mergeVertices(geometry)
  })).scale(.001, .001, .001)
}
export const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z)
export const casing = () => new T.MeshPhongMaterial({ userData: { held: true }, vertexColors: true, specular: 0x36393a, shininess: 35 })

// Turn the lens rims and the torch from a list of heights, radii and finishes.
export function turn(profile, sides, reflect = false) {
  const g = new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), sides)
  return [g, i => {
    const colour = profile[i % profile.length][2]
    if (!reflect || colour === 0xfffce1) return colour
    const angle = 2 * Math.PI * Math.floor(i / profile.length) / sides
    const glow = .72 + .22 * Math.sin(3 * angle) + .2 * Math.cos(6 * angle)
    return new T.Color(colour).multiplyScalar(glow)
  }]
}

// A single wrap for all the lathed parts. The pattern on the grip is cut
// in two directions, with much finer straight fluting on the focus ring.
function knurling() {
  const pixels = new Uint8Array(128 * 256 * 4).fill(255)
  for (let y = 0; y < 256; y++) {
    const height = y * 165 / 256 - 74.5
    const grip = height > -59 && height < 21, ring = height > 76 && height < 84
    if (!grip && !ring && Math.abs(height + 69) > 2) continue
    for (let x = 0; x < 128; x++) {
      const a = (x + y) % 8, b = (256 + x - y) % 8
      const shade = grip ? (a < 2 || b < 2 ? 105 : a === 2 || b === 2 ? 255 : 186) : x % 4 < 2 ? 120 : 255
      pixels.fill(shade, (128 * y + x) * 4, (128 * y + x) * 4 + 3)
    }
  }
  const map = new T.DataTexture(pixels, 128, 256)
  map.wrapS = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// The reflector and bulb share the bright material. The beam on the other
// walker's screen starts at the tip of the lens, 90.5 mm along +Y.
function flashlight() {
  const dark = 0x15191b, metal = 0x3d464b, enamel = 0x293036, brass = 0xc9a24a
  // Screw-off tail cap, grip and a brass collar below the ridged slide switch.
  const parts = [
    turn([[-74.5, 0, dark], [-74.5, 13.8, dark], [-72, 16, metal], [-65, 16, enamel],
      [-64, 15, dark], [-63, 15.5, 0x495158], [25, 15.5, metal], [27, 17, dark], [27.5, 17, brass],
      [32.5, 17, brass], [33, 16, dark], [50, 16, enamel], [54, 17.4, metal]], 14),
    [box(11, 17, 3.5, 0, 41.5, 15.2), dark],
    [box(9, 10, 2.6, 0, 44, 17.3), 0x596166],
  ]
  for (let i = 0; i < 3; i++) parts.push([box(8, 1, 1, 0, 41.5 + i * 2.5, 18.7), 0x282e30])
  const head = turn([[53, 17, metal], [68, 23.5, enamel], [71, 24.5, metal], [73, 24, dark],
    [74, 25.5, metal], [85.5, 25.5, metal], [86.5, 25, dark], [88.5, 25.5, metal], [90, 24.5, 0x899091],
    [90, 22.2, dark], [88.5, 22, dark]], 20)
  const mirror = turn([[89, 22.3, 0xb6c4c7], [89, 21, 0xfff9de], [87, 18, 0xd7d8cc], [81, 10, 0xffe399],
    [79, 6, 0x9c7547], [81, 4.8, 0xffc455], [88, 4, 0xfffce1], [90.5, 1.6, 0xfffce1], [90.5, 0, 0xfffce1]], 20, true)
  // Keep the original fourteen-sided head's width as well as its depth.
  for (const [geometry] of [head, mirror]) geometry.scale(Math.cos(Math.PI / 14), 1, 1)
  const body = painted([...parts, head], true), { position, uv } = body.attributes, finish = casing()
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) + .0745) / .165)
  finish.map = knurling()
  return [new T.Mesh(body, finish),
    new T.Mesh(painted([mirror]), new T.MeshBasicMaterial({ vertexColors: true }))]
}

// Fold the printed edge of the wrapper over the outside of the rim. Its
// pleats catch a different strip of light as the player turns the torch.
export function reflector() {
  const profile = [
    [83, 25.7, 0x722c28], [84, 26.7, 0xe7b14a], [86, 26.9, 0xca4841], [90, 26.9, 0xba352c],
    [92, 27, 0xffcf69], [94, 27.5, 0xbac2c3], [104, 31.3, 0x7f8c99], [105, 31.5, 0xf9f6dc],
    [105, 30.1, 0xabb5bd], [96, 25, 0xfffff8], [90.2, 22, 0xc1c9ce],
  ]
  const foil = turn(profile, 40, true), g = foil[0], p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 94 || Math.floor(i / profile.length) % 2) continue
    p.setXYZ(i, p.getX(i) * .964, p.getY(i), p.getZ(i) * .964)
  }
  g.computeVertexNormals()
  const mesh = new T.Mesh(painted([foil]), casing())
  mesh.name = 'reflector'
  return mesh
}

// The shoulder of a cut bottle clips over the foil. An open mouth leaves
// the long beam intact while the ridges scatter light to the sides.
export function diffuser() {
  const sleeve = turn([
    [101, 32, 0x216985], [102, 33, 0x3e99aa], [106, 33, 0x54b4b7], [107, 32, 0xacdedb],
    [109, 32, 0xd6f3ef], [111, 30.5, 0x90cfdb], [113, 32, 0xecfff7], [115, 32, 0xc4e6e6],
    [119, 31, 0xb2e5e5], [126, 25, 0xe2fff9], [129, 21, 0x79bfc7], [130, 21, 0x75b8c4],
    [130, 19, 0xe3fffe],
  ], 32)
  const mesh = new T.Mesh(painted([sleeve]), new T.MeshPhongMaterial({
    vertexColors: true, transparent: true, opacity: .7, side: T.DoubleSide, specular: 0xb8dfeb, shininess: 60,
  }))
  mesh.name = 'diffuser'
  return mesh
}

let parts
export const torchParts = () => parts ??= flashlight()
// The torch as one plain shape, with the lens along +Y.
export function torchShape() {
  return mergeGeometries(torchParts().map(({ geometry }) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(), { count } = g.attributes.position
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(2 * count), 2))
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
    return g
  }))
}
