import { MathUtils, Vector2 } from 'three'
import { ridge, ridgePoint } from './forestPlan.js'
import { planCoordinates } from './plazas.js'

// A flush carving on the trail-facing slope. Use the same local coordinates
// for the engraving, the interaction target and the start of the light.
const mark = new Vector2(-9.4, 2.16)
const [bx, bz] = ridgePoint(mark.x, mark.y)
export const markAt = { x: bx, z: bz }
const reach = 2.05
const duration = 19

export function switchClearing(x, z) {
  const [u, v] = planCoordinates(ridge, x, z)
  return Math.abs(u - mark.x) < 3.45 && v > 2 && v < 10
}

export function canPress(s, eye, height) {
  if (s.mode !== 'walk' || s.seat || s.target || s.jump || s.swimming || s.binoculars) return false
  const dx = s.x - bx, dz = s.z - bz, d = Math.hypot(dx, dz)
  if (d > reach || d < 0.35) return false
  const [, v] = planCoordinates(ridge, s.x, s.z)
  if (v < 2.98) return false
  const h = eye - height
  const aim = (dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) * Math.cos(s.pitch) + h * Math.sin(s.pitch)
  return aim > Math.hypot(d, h) * 0.966
}

// The mark only shades the granite beneath it. It inherits the lichen,
// normal map, flashlight and snow, with no separate disk or idle light.
const signal = `
  vec2 offset = vMapUv * 5. - switchUV;
  vec2 p = offset * vec2(1., 1.35);
  float radius = length(p);
  float pixel = max(.001, fwidth(radius));
  float ring = abs(radius - .094);
  vec2 ray = vec2(abs(p.x), p.y);
  if (ray.y < ray.x * .57735)
    ray = vec2(.866025 * ray.y + .5 * ray.x, .866025 * ray.x - .5 * ray.y);
  float slot = length(vec2(ray.x, ray.y - clamp(ray.y, .014, .056)));
  float cut = min(ring, slot);
  float groove = (1. - smoothstep(.002, .005 + pixel, cut)) * (1. - smoothstep(.006, .022, pixel));
  diffuseColor.rgb *= 1. - .49 * groove;

  if (signalLight.x > 0.) {
    // Follow the actual outcrop's relief across all six lobes. Filter the
    // light seams at distance and pick up the skyline at grazing angles.
    float relief = vRelief;
    float edge = abs(relief - .20);
    float seam = abs(relief - .60);
    float aa = min(.10, fwidth(relief));
    float line = 1. - smoothstep(.011, .026 + aa, edge);
    float trace = 1. - smoothstep(.004, .012 + aa, seam);
    float rim = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 4.);
    float core = max(max(line, .67 * trace), max(.84 * rim, groove));
    float halo = .66 * exp(-edge * 12.) + .36 * exp(-seam * 14.) + .56 * rim + .46 * exp(-cut * 52.);
    float lit = signalLight.x * (1. - smoothstep(signalLight.y, signalLight.y + 2., length(offset)));
    vec3 blue = vec3(.012, .54, .83);
    vec3 ice = vec3(.55, 1.5, 1.68);
    totalEmissiveRadiance += lit * (ice * core + blue * (halo + .155));
  }
`

export function rockShip(H, rise, reduced) {
  const height = H(bx, bz) + rise(mark.x, mark.y)
  // Intensity and distance from the switch in metres.
  const light = new Vector2(0, 0)
  let elapsed = null
  function shade(shader) {
    shader.uniforms.switchUV = { value: mark }
    shader.uniforms.signalLight = { value: light }
    shader.vertexShader = 'attribute float relief; varying float vRelief;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRelief = relief;')
    shader.fragmentShader = 'uniform vec2 switchUV, signalLight; varying float vRelief;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', signal + '\n#include <color_fragment>')
  }
  const action = (s, eye) => elapsed === null && Math.abs(s.x - bx) <= reach && Math.abs(s.z - bz) <= reach &&
    canPress(s, eye(), height)
  function activate(s, eye) {
    if (!action(s, eye)) return false
    elapsed = 0
    return true
  }
  function step(s, dt) {
    if (elapsed === null) return false
    elapsed += dt
    if (s.mode !== 'walk' || Math.hypot(s.x - ridge.x, s.z - ridge.z) > 60 || elapsed >= duration) {
      elapsed = null
      light.set(0, 0)
    } else {
      const fade = MathUtils.smoothstep(elapsed, 0, .45) * (1 - MathUtils.smoothstep(elapsed, duration - 2, duration))
      light.set(fade, reduced ? 30 : Math.min(30, elapsed * 12))
    }
    return true
  }
  return {
    action, activate, step, shade,
    status: () => elapsed === null ? null : { phase: 'glow', intensity: light.x, radius: light.y },
  }
}
