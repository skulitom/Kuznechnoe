import { Box2, Vector3, Vector4 } from 'three'
import { flooring } from './footing.js'
import { pathGLSL, wornPaths } from './wornPaths.js'

export const mostWalkers = 6
const steps = 12
const pressRadius = .78
const byScene = new WeakMap()
// Pressure uses only the two map coordinates. A walk upstairs or
// across a shop floor must not bend the grass below the building.
const grounded = p => p && !p.jump && !p.jumping && !p.roof && !p.swimming && !p.climbing &&
  !p.seat && p.seatYaw == null && !p.onShoulders && p.busy !== 'away' && !flooring(p)

// All the grasses in the scene share a few temporary bends. Leave the
// planted roots alone so nothing gets baked into a plot as it is loaded.
export function grassTrail(scene) {
  if (byScene.has(scene)) return byScene.get(scene)
  const row = count => ({ value: Array.from({ length: count }, () => new Vector3()) })
  const walkers = row(mostWalkers), bends = row(steps)
  const bounds = new Box2(), pressBounds = { value: new Vector4(1, 1, -1, -1) }
  const previous = new WeakMap(), paths = wornPaths(scene)
  let count = 0, elapsed = 0, eye

  function draw(people, position) {
    eye = position
    bounds.makeEmpty()
    let n = 0
    for (const p of people) {
      if (grounded(p)) bounds.expandByPoint(walkers.value[n++].set(p.x, p.z, 1))
      if (n === mostWalkers) break
    }
    if (n < mostWalkers) walkers.value[n].z = 0
    // Most roots can skip both loops. Include fading bends after a walker
    // leaves and allow a centimetre for rounding world coordinates to floats.
    for (let i = 0; i < count; i++) bounds.expandByPoint(bends.value[i])
    if (bounds.isEmpty()) pressBounds.value.set(1, 1, -1, -1)
    else {
      const { min, max } = bounds.expandByScalar(pressRadius + .01)
      pressBounds.value.set(min.x, min.y, max.x, max.y)
    }
  }

  function follow(p, near, reduced) {
    if (!near || !grounded(p)) return previous.delete(p)
    const last = previous.get(p)
    if (!last) return previous.set(p, { x: p.x, z: p.z })
    const gap = Math.hypot(p.x - last.x, p.z - last.z)
    if (gap < .44) return
    // Start fresh after a warp, never trace a line between distant places.
    if (gap < 1.8) paths.pass(last.x, last.z, last)
    else last.recent = []
    if (!reduced && gap < 1.8) {
      if (count === steps) bends.value.push(bends.value.shift())
      else count++
      bends.value[count - 1].set(last.x, last.z, 1)
    }
    last.x = p.x
    last.z = p.z
  }

  function step(dt, s, player, others, reduced) {
    const active = s.mode === 'walk' && s.season !== 3
    // A link can move the camera to a different hillside before the
    // grass has sprung back. Keep ageing every bend, but only request
    // pictures within reach of parted() (18 m + .78 m around a stem).
    let changed = false, settling = false
    for (let i = 0; i < count; i++) {
      const bend = bends.value[i]
      bend.z -= dt / 1.35
      if (eye && (eye.x - bend.x) ** 2 + (eye.z - bend.y) ** 2 > 19 ** 2) continue
      changed = true
      if (bend.z > 0) settling = true
    }
    while (count && (!active || reduced || bends.value[0].z <= 0)) {
      const done = bends.value.shift()
      done.z = 0
      bends.value.push(done)
      count--
    }
    follow(s, active && !player.onRoof && !player.climbing, reduced)
    for (const p of others) follow(p, active && Math.hypot(p.x - s.x, p.z - s.z) < 16, reduced)
    // A short repaint after stopping lets the last stems spring back.
    if (paths.step(s, active && !(s.freshSnow > .55))) return true
    elapsed += dt
    if (!changed || settling && count && elapsed < 1 / 24) return false
    elapsed = 0
    return true
  }

  const trail = { step, draw, paths, uniforms: { walkers, bends, pressBounds, ...paths.uniforms } }
  byScene.set(scene, trail)
  return trail
}

// A clump under two feet still has only one stem length. Average the
// direction and take the strongest pressure to avoid stretching the tips.
export const partGLSL = `
  ${pathGLSL}
  uniform vec3 walkers[${mostWalkers}], bends[${steps}];
  uniform vec4 pressBounds;
  void pressStem(vec2 foot, vec3 at, inout vec2 push, inout float down){
    vec2 d=foot-at.xy;
    float r2=dot(d,d);
    const float radius=${pressRadius};
    if(r2>=radius*radius)return;
    float weight=(1.-smoothstep(.1,radius,sqrt(r2)))*smoothstep(0.,1.,at.z);
    push+=d*inversesqrt(max(.0001,r2))*weight;
    down=max(down,weight);
  }
  vec3 parted(vec2 foot,float high,float range){
    if(range>=18.)return vec3(0.,0.,1.);
    vec2 push=vec2(0.); float down=0.;
    if(all(greaterThanEqual(foot,pressBounds.xy))&&all(lessThanEqual(foot,pressBounds.zw))){
      for(int i=0;i<${mostWalkers};i++){
        if(walkers[i].z==0.)break;
        pressStem(foot,walkers[i],push,down);
      }
      for(int i=0;i<${steps};i++){
        if(bends[i].z==0.)break;
        pressStem(foot,bends[i],push,down);
      }
    }
    down=max(down,1.47*wornPath(foot));
    if(down==0.)return vec3(0.,0.,1.);
    down*=1.-smoothstep(15.,18.,range);
    return vec3(push*(.57*high*down/max(.7,length(push))),1.-.62*down);
  }`
