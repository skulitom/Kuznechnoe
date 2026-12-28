import * as T from 'three'

// The pattern belongs to the chip's wearer, just within a few strides.
export const circuitReach = 5.5
export const signalStrength = distance => T.MathUtils.smoothstep(circuitReach - distance, 0, 3.1)

// Ink that lights up along a drawn path. One strip per straight run, with
// room for the faint pool of light around the copper. Units are millimetres.
export function circuitDrawing(length, thickness) {
  const position = [], edge = [], track = [], index = []
  function strip(x, y, dx, dy, start, hole = 0) {
    const span = Math.hypot(dx, dy), u = span ? dx / span : 1, v = span ? dy / span : 0
    const margin = hole + thickness * 6
    const first = position.length / 3
    for (const t of [-margin, span + margin]) for (const d of [-margin, margin]) {
      position.push((x + t * u - d * v) * .001, (y + t * v + d * u) * .001, 0)
      edge.push((t - span / 2) / thickness, d / thickness)
      track.push(span / (2 * thickness), hole / thickness, (start + t) / length)
    }
    index.push(first, first + 2, first + 1, first + 2, first + 3, first + 1)
    return span
  }
  function line(points, ring = 0, offset = 0) {
    let [x, y] = points
    for (let i = 2; i < points.length; i += 2) {
      const dx = points[i] - x, dy = points[i + 1] - y
      const size = Math.hypot(dx, dy)
      const stop = i === points.length - 2 ? ring / size : 0
      offset += strip(x, y, dx * (1 - stop), dy * (1 - stop), offset)
      x += dx
      y += dy
    }
    if (ring) strip(x, y, 0, 0, offset, ring)
  }
  function finish() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(edge, 2))
    geometry.setAttribute('track', new T.Float32BufferAttribute(track, 3))
    geometry.setIndex(index)
    return geometry
  }
  return { line, finish }
}

export function circuitLight() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { power: { value: 0 }, front: { value: 2 }, pulse: { value: 2 }, amber: { value: 0 } },
    vertexShader: `
      attribute vec3 track;
      varying vec2 edge;
      varying vec3 wire;
      void main() {
        edge = uv;
        wire = track;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 edge;
      varying vec3 wire;
      uniform float power, front, pulse, amber;
      void main() {
        float r = length(vec2(max(abs(edge.x) - wire.x, 0.), edge.y));
        float d = abs(r - wire.y);
        float width = clamp(fwidth(d), .15, 3.);
        float core = 1. - smoothstep(.64 - width, 1. + width, d);
        float glow = exp(-.16*d*d);
        float spark = 1. - smoothstep(.0, .16, abs(wire.z - pulse));
        float on = power * (1. - smoothstep(front - .12, front, wire.z));
        float pad = step(.1, wire.y);
        vec3 tint = mix(vec3(.04, .94, .73), vec3(1., .48, .08), max(amber, pad));
        vec3 ink = mix(tint, vec3(1., 1., .75), core * (.24 + .68 * spark));
        gl_FragColor = vec4(ink, on * (core * .67 + glow * .18 + .5 * spark * glow));
        #include <colorspace_fragment>
      }`,
  })
}

export function circuitMesh(name, geometry, material) {
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  mesh.raycast = () => {}
  return mesh
}
