import * as T from 'three'
import { indoors } from './ambience.js'
import { walkers, partySize } from './partyPlayers.js'
import { maxPrints, stance, trail } from './snowPlay.js'
import { footsteps, pawSteps } from './snowView.js'
import { pawPrints } from './pawPrints.js'

// Dry sand slowly runs back into the hollow that a shoe leaves.
export const sandLife = 240

// `ground` tells what the soles meet at a place, see footing.js.
export function sandPrints(s, player, ground) {
  const prints = [], paws = pawPrints(s, player, sandLife, ground)
  let time = 0, revision = 0
  function press(x, z, yaw, side) {
    x += Math.cos(yaw) * side * .105
    z -= Math.sin(yaw) * side * .105
    if (indoors(x, z) || ground(x, z) !== 'sand' || player.waterAt(x, z) || Math.abs(player.surface(x, z) - player.snowGround(x, z)) > .1) return
    if (prints.length >= maxPrints) prints.shift()
    prints.push({ x, z, yaw: yaw - side * .13, side, born: time })
    revision++
  }
  const own = trail(press), theirs = Array.from({ length: partySize }, () => trail(press))
  function step(dt, others, cats) {
    time += dt
    const pawed = paws.step(dt, cats)
    const before = revision, summer = s.season !== 3, friends = walkers(others)
    if (!summer && prints.length) {
      prints.length = 0
      revision++
    }
    own(summer && s.mode === 'walk' ? stance(s, player) : null)
    theirs.forEach((follow, slot) => follow(summer ? friends.find(p => (p.slot ?? 0) === slot) : null))
    while (prints.length && time - prints[0].born >= sandLife) {
      prints.shift()
      revision++
    }
    const fading = prints.length && time - prints[0].born > sandLife - 7
    return pawed || before !== revision || !!fading && Math.floor(time * 6) !== Math.floor((time - dt) * 6)
  }
  return {
    prints, paws, step, ground: player.snowGround,
    replacePrints(rows) {
      prints.splice(0, prints.length, ...rows)
      own(null)
      for (const track of theirs) track(null)
      revision++
    },
    get time() { return time },
    get revision() { return revision },
  }
}

// Doubled and multiplied with the ground behind it, so half grey leaves the sand as it is
// at any hour. The slope of the hollow comes from its depth, the light from the sun.
export function sandPrintView(scene, roads) {
  const group = new T.Group(), light = { value: new T.Vector3() }
  const material = new T.ShaderMaterial({
    uniforms: { light }, transparent: true, depthWrite: false, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1,
    blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor,
    vertexShader: `
      attribute vec4 color;
      uniform vec3 light;
      varying vec2 sole, crumbs, lit; varying float shown;
      void main() {
        sole = (uv - .5) * vec2(.238, .4);
        crumbs = sole + 13. * color.xy;
        // Sunlight across and along the sole.
        lit = vec2(color.z * (color.x * light.x - color.y * light.z), -color.y * light.x - color.x * light.z);
        vec4 seen = modelViewMatrix * vec4(position, 1.);
        shown = color.w * (1. - smoothstep(14., 34., length(seen.xyz)));
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `
      varying vec2 sole, crumbs, lit; varying float shown;
      // Metres below the sand around it. The ball of the foot and the heel press deepest, and
      // what they push aside lies in a low rim.
      float depth(vec2 p) {
        float arch = (p.y + .028) / .036;
        float wide = mix(.035, .046, smoothstep(-.06, .05, p.y)) - .007 * exp(-arch * arch);
        float away = length(vec2((p.x - .1 * p.y * step(0., -p.y)) / wide, max(abs(p.y) - .092, 0.) / .046));
        away += .06 * sin(crumbs.x * 71. + 3. * sin(crumbs.y * 53.)) * sin(crumbs.y * 83.);
        float rim = (away - 1.2) / .19;
        return (.016 - .006 * exp(-arch * arch)) * (1. - smoothstep(.5, 1.12, away)) - .005 * exp(-rim * rim);
      }
      void main() {
        float here = depth(sole);
        vec2 fall = vec2(depth(sole + vec2(.004, 0.)), depth(sole + vec2(0., .004))) - here;
        vec2 slope = fall / .004;
        float shade = clamp(1. + dot(slope, lit), .5, 1.45) * (1. - 9. * max(0., here));
        gl_FragColor = vec4(vec3(.5 * pow(mix(1., shade, shown), .4545)), .5);
      }`,
  })
  const draw = footsteps(group, roads, { material, life: sandLife, turned: true })
  const drawPaws = pawSteps(group, roads, sandLife)
  scene.add(group)
  // The sun, and how strongly it shines compared with a clear day.
  return Object.assign((play, sun, power) => {
    light.value.copy(sun).multiplyScalar(power / Math.max(.35, sun.y))
    draw(play)
    drawPaws(play.paws)
  }, { group })
}
