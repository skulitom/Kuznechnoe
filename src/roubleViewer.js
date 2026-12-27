import * as T from 'three'

const cone = [0, Math.cos(Math.PI / 12), Math.cos(Math.PI / 6)]

export function viewerGrade(s) {
  if (s?.mode !== 'walk' || s.target || s.seat || s.ride || s.swimming) return 0
  const grade = s.viewerGrade
  if (grade !== 1 && grade !== 2) return 0
  // Even the ordinary flashlight covers the 20 m cone with its spill.
  if (s.timeOfDay === 'night' && !(grade === 2 && s.flashlight)) return 0
  return grade
}

export function catchesLight(grade, note, eye, aim, wallAt) {
  const dx = note.x - eye.x, dy = note.y - eye.y, dz = note.z - eye.z
  const far = Math.hypot(dx, dy, dz)
  if (far > grade * 10 || dx * aim.x + dy * aim.y + dz * aim.z < cone[grade] * far) return false
  // Keep the whole glint behind walls, including at corners. The depth
  // buffer handles finer cover such as grass and slats in a fence.
  if (wallAt) for (let d = .2; d < far; d += .2) {
    const t = d / far
    if (wallAt(eye.x + dx * t, eye.y + dy * t, eye.z + dz * t)) return false
  }
  return true
}

// The strip is nearly edge-on at 20 m. Keep a small flare in screen
// pixels, at the depth of the fold, only in the walker's own lens.
export function securityGlint(eye) {
  const dot = new T.Points(new T.BufferGeometry().setFromPoints([new T.Vector3(0, .012, 0)]),
    new T.ShaderMaterial({
      uniforms: { eye: { value: eye }, size: { value: 32 } },
      transparent: true, depthWrite: false, depthTest: true,
      vertexShader: `uniform vec3 eye;
        uniform float size;
        void main() {
          gl_Position = distance(cameraPosition, eye) < .01
            ? projectionMatrix * modelViewMatrix * vec4(position, 1.) : vec4(2.,2.,2.,1.);
          gl_PointSize = size;
        }`,
      fragmentShader: `void main() {
          vec2 at = gl_PointCoord * 2. - vec2(1., .90);
          float d = length(at);
          float core = 1. - smoothstep(.04, .17, d);
          float streak = min(length(at * vec2(1., 4.)), length(at * vec2(5., 1.25)));
          float gold = 1. - smoothstep(.18, .94, streak);
          float halo = .78 * (1. - smoothstep(.18, .9, d));
          vec3 tint = mix(vec3(.008, .14, .10), vec3(1., .62, .06), gold);
          gl_FragColor = vec4(mix(tint, vec3(1., 1., .87), core), max(halo, max(gold, core)));
          #include <colorspace_fragment>
        }`,
    }))
  dot.name = 'securityGlint'
  return dot
}
