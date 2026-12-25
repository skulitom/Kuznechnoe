import * as T from 'three'

// No more than three sides of a box can face the eye, and no more than three sides and one end of
// a six-sided rod. What lies across from them faces away. So one shape is enough for both of a
// pair: where the far one of the two faces the eye, the graphics card gives this one half a turn.
// That keeps the order of the corners, the light and the seam between the two triangles, and so
// the picture is the same with half the corners and half the triangles.
const halfTurn = `
  attribute vec3 facing;
  vec3 turnedPosition, turnedNormal;
  void faceTheEye() {
    mat4 place = modelMatrix * instanceMatrix;
    vec3 x = place[0].xyz, y = place[1].xyz, z = place[2].xyz;
    vec3 ahead = mat3(cross(y, z), cross(z, x), cross(x, y)) * facing;
    vec3 turn = dot(ahead, cameraPosition - place[3].xyz) >= 0. ? vec3(1.) : facing.y > .5 ? vec3(1., -1., -1.) : vec3(-1., 1., -1.);
    turnedPosition = position * turn;
    turnedNormal = normal * turn;
  }
  #define position turnedPosition
  #define normal turnedNormal
`
function faceEye(shader) {
  shader.vertexShader = halfTurn + shader.vertexShader.replace('void main() {', 'void main() {\nfaceTheEye();')
}

const known = new WeakMap(), list = numbers => new T.Uint16BufferAttribute(numbers, 1)
const numbersOf = ({ index, attributes }) => [index, ...Object.values(attributes)].map(part => part?.array).join(';')
const unitBox = numbersOf(new T.BoxGeometry()), unitRod = numbersOf(new T.CylinderGeometry(1, 1, 1, 6))
// A material that leaves out the sides that face away, and whose program can be told to turn one. That is
// done once: between two batches of one material the scene may have added its own part to the program.
const turning = new WeakSet()
const usual = material => material.side === T.FrontSide && !material.isShaderMaterial &&
  (turning.has(material) || material.onBeforeCompile === T.Material.prototype.onBeforeCompile)

// The faces of a unit box or rod: all of them for the sun, one of each pair for the eye, and
// those without the ends of the rod, which are too small to see from afar. Only these two shapes
// come in such pairs. Any other is drawn whole, and so is one of an unusual material.
export function nearSides(geo, material) {
  if (!known.has(geo)) {
    const numbers = numbersOf(geo)
    known.set(geo, numbers === unitBox ? box(geo) : numbers === unitRod ? rod(geo) : { whole: geo.index })
  }
  const sides = known.get(geo), { whole, near } = sides
  if (!near || !usual(material)) return { whole, near: whole, open: whole }
  if (!turning.has(material)) material.onBeforeCompile = faceEye
  turning.add(material)
  return sides
}

// Three makes the sides in pairs: right and left, top and bottom, front and back.
function box(geo) {
  const near = list(Array.from(geo.index.array).filter((_, i) => i % 12 < 6))
  geo.setAttribute('facing', geo.attributes.normal)
  return { whole: geo.index, near, open: near }
}

// Two sides of a rod share the corners between them. A side that turns by itself needs its own.
function rod(geo) {
  const { index: whole, attributes, groups: [, top] } = geo, all = Array.from(whole.array), sides = []
  const { position, normal, uv } = Object.fromEntries(Object.entries(attributes).map(([name, { array }]) => [name, Array.from(array)]))
  const facing = normal.map((v, i) => i % 3 === 1 ? v : 0)
  for (let side = 0; side < 3; side++) {
    const middle = (side + .5) * Math.PI / 3, corners = new Map()
    for (const i of all.slice(6 * side, 6 * side + 6)) {
      if (!corners.has(i)) {
        corners.set(i, position.length / 3)
        position.push(...position.slice(3 * i, 3 * i + 3))
        normal.push(...normal.slice(3 * i, 3 * i + 3))
        uv.push(...uv.slice(2 * i, 2 * i + 2))
        facing.push(Math.sin(middle), 0, Math.cos(middle))
      }
      sides.push(corners.get(i))
    }
  }
  for (const [name, numbers] of Object.entries({ position, normal, facing })) geo.setAttribute(name, new T.Float32BufferAttribute(numbers, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return { whole, near: list([...sides, ...all.slice(top.start, top.start + top.count)]), open: list(sides) }
}
