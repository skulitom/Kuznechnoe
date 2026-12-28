import * as T from 'three'
import { sloshing, vessel } from './liquidPlan.js'

// Drinks that can be seen through their bottle. The liquid is a plain solid in
// the shape of the inside. Its shader cuts it off at a level plane, and what
// shows of the far wall through the cut is coloured as the surface.
// The world says what time it is, and `lively` asks for another picture while
// something is still sloshing.
export const flow = { time: 0, still: false, lively: false }

// Made after the town has loaded, so it still has to be given the light of the
// hour.
export const late = { late: true }

const inside = shader => {
  shader.vertexShader = 'varying vec3 vInside;\nvarying vec3 vRise;\nuniform vec4 level;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vInside = position;
    vRise = normalMatrix * level.xyz;`)
  shader.fragmentShader = `
    varying vec3 vInside;
    varying vec3 vRise;
    uniform vec4 level;
    uniform float foam;
    uniform float film;
    uniform float fizz;
    ` + shader.fragmentShader
}
const froth = `
    float speck = fract(sin(dot(floor(vInside * 900.), vec3(12.99, 78.23, 37.72))) * 43758.5);
    vec3 head = vec3(.9, .8, .58) * (.88 + .16 * speck);`

// Columns of gas rise towards the free surface. Work in a plane
// perpendicular to gravity, so tilting a bottle never tips the bubbles.
const bubbles = `
      if (fizz >= 0.) {
        vec3 up = level.xyz;
        vec3 across = normalize(cross(up, abs(up.x) > .9 ? vec3(0.,1.,0.) : vec3(1.,0.,0.)));
        vec2 ring = vec2(dot(vInside, across), dot(vInside, cross(across, up)));
        float lane = atan(ring.y, ring.x) * 5.093;
        float pace = fract(sin(floor(lane) * 47.43 + 2.) * 718.5);
        float tall = depth * 35. + fizz * (1.1 + 1.8 * pace) + 11. * pace;
        vec2 d = vec2(fract(lane) - .5 + .13 * sin(tall * 4.), (fract(tall) - .5) * 3.);
        float size = .06 + .073 * pace;
        float edge = max(.02, fwidth(tall) * 3.);
        float dotSize = 1. - smoothstep(size - edge, size + edge, length(d));
        float light = .5 + .5 * clamp((d.y - d.x) / size, -1., 1.);
        diffuseColor.rgb += dotSize * light * .39 * (1. - smoothstep(.09, .31, edge));
      }`

function liquidMaterial(color, opacity, uniforms, side) {
  // The flat surface would light up all at once under the sun.
  const top = side === T.BackSide
  const material = new T.MeshPhongMaterial({ userData: late, color, opacity, transparent: true, side, shininess: 70, specular: top ? 0x161817 : 0x6f7674 })
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    inside(shader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float depth = level.w - dot(vInside, level.xyz);
      if (depth < 0.) discard;
      ${froth}`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      ${top ? `
      normal = normalize(vRise);
      float cover = smoothstep(0., .002, foam);
      diffuseColor.rgb = mix(diffuseColor.rgb * 1.3 + .012, head, cover);
      diffuseColor.a = mix(min(1., diffuseColor.a * 1.05), 1., cover);` : `
      // Less of it to look through towards the sides, and a bright line where
      // it climbs the glass.
      float facing = abs(dot(normal, normalize(vViewPosition)));
      float line = 1. - smoothstep(.0005, .0017, depth);
      diffuseColor.rgb *= mix(1.5, 1.08, facing);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + .1, line);
      diffuseColor.a = clamp(diffuseColor.a * mix(.8, 1., facing) + .2 * line, 0., 1.);
      ${bubbles}
      if (foam > .0005 && depth < foam + .0014 * (speck - .5)) diffuseColor = vec4(head, 1.);`}`)
  }
  material.customProgramCacheKey = () => top ? 'liquid, top' : 'liquid'
  return material
}

// Clear in the middle and denser towards its outline. Milk leaves a film.
function glassMaterial(color, opacity, uniforms) {
  const material = new T.MeshPhongMaterial({ userData: late, color, opacity, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, shininess: 110, specular: 0x9aa5a3 })
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    inside(shader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      float edge = 1. - abs(dot(normal, normalize(vViewPosition)));
      float dry = step(level.w, dot(vInside, level.xyz));
      float wetted = film * dry * (.8 + .2 * sin(vInside.x * 310. + 5. * sin(vInside.y * 47.)) * sin(vInside.z * 270.));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .94, .9), wetted);
      // Next to the drink it is hardly to be seen.
      diffuseColor.a = max(mix(diffuseColor.a * mix(.25, 1., dry), mix(.6, .82, dry), pow(edge, 2.2)), .62 * wetted);`)
      .replace('#include <opaque_fragment>', `
      vec3 shine = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
      // Daylight down the side, as on the bottles in the shops.
      float strip = gl_FrontFacing ? .24 * (1. - smoothstep(0., .13, abs(normal.x + .6))) + .14 * (1. - smoothstep(0., .07, abs(normal.x - .74))) : 0.;
      outgoingLight *= 1. + strip;
      diffuseColor.a = min(1., diffuseColor.a + strip + max(shine.r, max(shine.g, shine.b)));
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'glass'
  return material
}

// A bottle that comes from a photograph has its lemonade painted on. Where
// there is none left the paint turns to clear plastic, and so does the air at
// the top. The label and the cap stay. All of them are given as heights.
function photographMaterial(map, uniforms, [labelLow, labelHigh, airLow, capLow]) {
  const material = new T.MeshLambertMaterial({ userData: late, map, transparent: true, side: T.DoubleSide, forceSinglePass: true })
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    inside(shader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      float edge = 1. - abs(dot(normal, normalize(vViewPosition)));
      float printed = max(step(${labelLow.toFixed(4)}, vInside.y) * step(vInside.y, ${labelHigh.toFixed(4)}), step(${capLow.toFixed(4)}, vInside.y));
      float above = smoothstep(-.0004, .0004, dot(vInside, level.xyz) - level.w);
      float dry = (1. - printed) * max(step(${airLow.toFixed(4)}, vInside.y), above);
      float grey = dot(diffuseColor.rgb, vec3(.3, .59, .11));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .87, .86) * (.5 + .75 * grey), dry);
      diffuseColor.a = mix(1., (mix(.26, .8, pow(edge, 2.)) + .3 * smoothstep(.35, 1., grey)) * mix(.22, 1., above), dry);`)
  }
  material.customProgramCacheKey = () => 'photograph'
  return material
}

const turns = new Map()
const lathe = (key, outline, sides = 36) => {
  if (!turns.has(key)) turns.set(key, new T.LatheGeometry(outline.map(([y, r]) => new T.Vector2(Math.max(r, 1e-5), y)), sides))
  return turns.get(key)
}

const world = new T.Vector3(), rise = new T.Vector3(), turn = new T.Matrix3(), still = { x: 0, z: 0 }
// `outline` is the outside as [height, radius] from the bottom up, in metres,
// `brim` the height of its mouth and `full` that of an untouched drink. `set`
// takes the share left.
export function drinkIn(key, { outline, wall = .0022, brim = outline.at(-1)[0], full, color, opacity = 1, foam = 0, film = 0, fizzy = false }) {
  const [low] = outline[0]
  const cavity = outline.filter(([y, r]) => r > .002 && y <= brim).map(([y, r]) => [Math.min(brim - .0005, Math.max(low + wall, y)), r - wall])
  const { surface } = vessel(cavity, full), slosh = sloshing()
  const uniforms = { level: { value: new T.Vector4(0, 1, 0, full) }, foam: { value: foam }, film: { value: 0 }, fizz: { value: -1 } }
  const geometry = lathe(key + ' inside', [[cavity[0][0], 0], ...cavity, [cavity.at(-1)[0], 0]])
  const group = new T.Group(), { value: level } = uniforms.level
  const top = new T.Mesh(geometry, liquidMaterial(color, opacity, uniforms, T.BackSide)), body = new T.Mesh(geometry, liquidMaterial(color, opacity, uniforms, T.FrontSide))
  top.renderOrder = 1
  body.renderOrder = 2
  group.add(top, body)
  let share = 1, known, swell = 0
  top.onBeforeRender = () => {
    if (fizzy) uniforms.fizz.value = flow.still ? 0 : flow.time
    world.setFromMatrixPosition(top.matrixWorld)
    if (flow.still) slosh.settle()
    else if (slosh.step(flow.time, world)) flow.lively = true
    const { x, z } = flow.still ? still : slosh.lean
    // Up as the vessel sees it.
    rise.set(x, 1, z).applyMatrix3(turn.setFromMatrix4(top.matrixWorld).transpose()).normalize()
    if (known === share && rise.distanceToSquared(level) < 1e-8) return
    known = share
    level.set(rise.x, rise.y, rise.z, surface(share, rise.y) + swell * Math.max(0, rise.y))
  }
  function set(left, froth = 0) {
    share = left
    top.visible = body.visible = left > .002
    // As pressure escapes, a light head forms in the neck and subsides.
    // Move the visible surface without changing how much is in the vessel.
    const head = fizzy && left === 1 && !flow.still ? froth * Math.min(.008, .4 * (brim - full)) : 0
    if (swell !== head * .55) known = null
    swell = head * .55
    uniforms.foam.value = foam * (.25 + .75 * left) + head
    uniforms.film.value = left < 1 ? film : 0
    if (!top.visible) {
      level.set(0, 1, 0, -1)
      known = null
    }
  }
  return {
    group, set,
    glass(tint, clearness = .2, shape = lathe(key, outline)) {
      const mesh = new T.Mesh(shape, glassMaterial(tint, clearness, uniforms))
      mesh.renderOrder = 3
      return mesh
    },
    photograph: (map, heights) => photographMaterial(map, uniforms, heights),
  }
}
