import * as T from 'three'
import { animals, coatOf, creatures, isAbout } from './animalPlan.js'
import { animalShapes, cowBell, restOf } from './animalModel.js'
import { animalRig, bodies } from './animalPose.js'
import { coats } from './animalCoats.js'
import { chains } from './chains.js'
import { collar, dogCoats, dogPose, dogRest, dogShape, foxPose, foxRest } from './dogModel.js'
import { henPose, henRest, henShape } from './henModel.js'
import { onHand } from './animals.js'
import { disc } from './birdView.js'
import { herdsman } from './herdsman.js'
import { outsideView, viewSlope } from './spatialBatches.js'

const { cos, hypot, max, min, sin, PI } = Math
const smooth = t => t * t * (3 - 2 * t)

// The coat of one animal. The hair is a fine grain that stays with the skin. White hide of a cow
// takes on patches, and an elk among far trees can fade out.
// [hairs in a metre, how much they show]
const hairs = { squirrel: [520, .34], hedgehog: [420, .22], hare: [330, .3], elk: [95, .3], cow: [120, .13], fox: [190, .26], dog: [150, .24], hen: [300, .12] }
const rests = { ...restOf, dog: dogRest, fox: foxRest, hen: henRest }, poses = { ...bodies, dog: dogPose, fox: foxPose, hen: henPose }, shapes = { ...animalShapes, dog: coat => dogShape(coat, firstDog), fox: () => dogShape('fox'), hen: henShape }
function skin(kind) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const uniforms = { hair: { value: new T.Vector2(...hairs[kind]) }, seen: { value: 1 }, dark: { value: new T.Color() }, light: { value: new T.Color() }, patches: { value: 0 } }
  material.userData.unpainted = true
  material.userData.look = uniforms
  material.customProgramCacheKey = () => 'animal'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 vRest;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest=position;')
    shader.fragmentShader = `varying vec3 vRest; uniform vec2 hair; uniform float seen,patches; uniform vec3 dark,light;
      float dots(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float cloud(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(dots(i),dots(i+vec3(1,0,0)),f.x),mix(dots(i+vec3(0,1,0)),dots(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(dots(i+vec3(0,0,1)),dots(i+vec3(1,0,1)),f.x),mix(dots(i+vec3(0,1,1)),dots(i+vec3(1,1,1)),f.x),f.y),f.z);}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        if(seen<1.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=seen)discard;
        if(patches>0.){
          float hide=smoothstep(.93,.99,min(vColor.r,min(vColor.g,vColor.b)));
          vec3 q=vRest*vec3(1.6,1.5,1.25)+patches*7.31+vec3(sign(vRest.x)*3.7*step(.05,abs(vRest.x)),0.,0.);
          float spot=cloud(q)*.72+cloud(q*2.7)*.21+cloud(q*9.)*.07;
          // White feet, a white belly and a blaze down the face.
          spot-=.5*smoothstep(.52,.2,vRest.y)*step(vRest.z,1.)+.22*smoothstep(.8,.55,vRest.y)+.4*smoothstep(.055,.02,abs(vRest.x))*smoothstep(1.12,1.2,vRest.z);
          spot+=.22*smoothstep(1.,1.15,vRest.z);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(light,dark,smoothstep(.455,.475,spot)),hide);
        }
        // Finer than a pixel, the hairs are left out.
        float fine=hair.x*max(fwidth(vRest.y),max(fwidth(vRest.x),fwidth(vRest.z)));
        float strand=cloud(vRest*hair.x*vec3(1.,.8,.28))*.6+cloud(vRest*hair.x*vec3(.37,.3,.1))*.4;
        diffuseColor.rgb*=1.+hair.y*(strand-.5)*2.*(1.-smoothstep(.5,1.6,fine));`)
  }
  return material
}

const geometries = new Map(), begun = new Map()
const shapeKey = (kind, variant) => kind + (variant || '')
let bellShape, firstDog
// Shaping one takes longer than a frame has. What is not ready at the time `until` is carried on
// with at the next call.
function body(kind, variant, until = Infinity) {
  const key = shapeKey(kind, variant)
  if (!geometries.has(key) && !begun.has(key)) begun.set(key, shapes[kind](variant || undefined))
  while (begun.has(key) && performance.now() < until) {
    const { done, value } = begun.get(key).next()
    if (done) {
      begun.delete(key)
      geometries.set(key, value)
      if (kind === 'dog') firstDog ??= value
    }
  }
  return geometries.get(key)
}

// A walk link can put several animals in sight with no approach. Spend
// only time left over from loading on the shapes for this time of year.
// A shape started here can be finished by the ordinary approach.
export function* animalShapesAhead(state) {
  function* shape(kind, variant) {
    while (!body(kind, variant, performance.now() + 2)) yield
    yield
  }
  for (const kind of Object.keys(animals)) {
    if (!isAbout(kind, state)) continue
    const variant = coatOf(kind, state)
    yield* shape(kind, variant)
    if (kind === 'elk' && variant) yield* shape(kind, false) // Only the bull wears antlers.
  }
  for (const coat of Object.keys(dogCoats)) yield* shape('dog', coat)
}

// One animal that can be put anywhere and in any pose.
export function creature(kind, { variant = false, coat = kind === 'cow' ? 'black' : '', seed = 0 } = {}) {
  const rest = rests[kind], rig = animalRig(rest), material = skin(kind), { look } = material.userData, mesh = new T.SkinnedMesh(body(kind, variant), material)
  // The bones are worked out in the animal's own space, not in the scene.
  mesh.bindMode = 'detached'
  mesh.bind(new T.Skeleton(rig.bones.map(matrixWorld => ({ matrixWorld })), rig.bones.map(() => new T.Matrix4())), new T.Matrix4())
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.receiveShadow = true
  // Any cow may lead the herd. The bell has to be there from the start, because only what a
  // body has on when it joins the scene is made ready for the screen.
  const bell = kind === 'cow' && new T.Mesh(bellShape ??= cowBell(), new T.MeshLambertMaterial({ vertexColors: true }))
  if (bell) {
    bell.matrixAutoUpdate = bell.frustumCulled = bell.visible = false
    mesh.add(bell)
  }
  function wear(other, coat = '', seed = 0) {
    mesh.geometry = body(kind, other)
    look.patches.value = coat ? 1 + seed : 0
    if (!coat) return
    look.dark.value.set(coats[coat][0])
    look.light.value.set(coats[coat][1])
  }
  wear(variant, coat, seed)
  return {
    mesh, kind, material, wear,
    seen(share) { look.seen.value = share },
    // The first cow of the herd has the bell.
    ring(has) { if (bell) bell.visible = has },
    // Where a point of the body at rest is now, in the animal's own space.
    point: (bone, [x, y, z], out) => out.set(x, y, z).applyMatrix4(rig.bones[bone]),
    pose(state) {
      rig.pose(poses[kind](state, rest))
      if (!bell) return
      bell.matrix.copy(rig.bones[3])
      bell.matrixWorldNeedsUpdate = true
    },
  }
}

// On the walk, bodies are made one at a time and used again for others.
// A new kind or coat takes an eighth of the time on the way there.
// After a jump the shape is needed at once and several can share it.
export function animalView(scene, prepare, reduced) {
  const group = new T.Group(), worn = new Map(), spare = {}
  group.name = 'animals'
  group.userData.alive = true
  scene.add(group)
  const shadows = new T.InstancedMesh(disc(), new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, color: 0x000000, opacity: .46 }), 48)
  shadows.count = 0
  shadows.visible = shadows.frustumCulled = false
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(shadows)
  const drawChains = chains(group, prepare), tied = [], hook = new T.Vector3()
  const matrix = new T.Matrix4(), local = new T.Matrix4(), turn = new T.Quaternion(), way = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3(), forward = new T.Vector3()
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), from = new T.Vector3()
  let man
  function make(kind, variant) {
    const b = creature(kind, { variant })
    b.mesh.traverse(o => prepare(o.material))
    group.add(b.mesh)
    b.fresh = true
    return b
  }
  // A hare is quick to shape and has the same coat program as all the others.
  const first = make('hare')
  first.mesh.visible = first.fresh = false
  spare.hare = [first]
  const was = new T.Vector3(Infinity)
  let jumped, until, copiesLeft
  function bodyFor(c, mayMake) {
    let b = worn.get(c.id)
    if (!b) {
      const used = spare[c.kind]?.length
      // The first hedgehog after a jump may be behind the walker.
      // Fit a few more to existing shapes without starting a second
      // shape or fitting a whole herd in the same picture.
      if (!used && !mayMake) {
        if (!copiesLeft || !geometries.has(shapeKey(c.kind, c.variant))) return
        copiesLeft--
      }
      if (!body(c.kind, c.variant, until)) return
      b = used ? spare[c.kind].pop() : make(c.kind, c.variant)
      worn.set(c.id, b)
      b.wear(c.variant, c.coat, c.seed / 40)
      b.ring(c.order === 0)
    }
    return b
  }
  // On the hand it keeps to the arm, as the food does. `out` has where the feet are.
  function perch(camera) {
    const h = .43 / camera.projectionMatrix.elements[5], big = h * min(2.45, camera.aspect * 3.1), narrow = 1 - T.MathUtils.smoothstep(camera.aspect, .52, .94)
    local.compose(at.set(h * camera.aspect * (.5 - .08 * narrow), h * (-.3 + .17 * narrow), -.47), turn.setFromEuler(tilt.set(.12, -.95, 0)), size.setScalar(1.25 * big))
    return matrix.multiplyMatrices(camera.matrixWorld, local)
  }
  function stand(c, d) {
    // Small ones are drawn a little larger from afar, or they would vanish.
    const s = c.size * (c.kind === 'squirrel' || c.kind === 'hedgehog' ? 1.08 + min(.4, max(0, d - 8) * .014) : 1)
    if (c.up) {
      Y.set(...c.up)
      Z.set(...c.ahead).addScaledVector(Y, -Z.dot(Y)).normalize()
      X.crossVectors(Y, Z)
      return matrix.makeBasis(X, Y, Z).scale(size.setScalar(s)).setPosition(c.x, c.y, c.z)
    }
    return matrix.compose(at.set(c.x, c.y, c.z), turn.setFromEuler(tilt.set(-c.pitch, c.yaw, 0)), size.setScalar(s))
  }
  // Between the ground and the hand in one leap.
  function flight(camera, start, u) {
    perch(camera).decompose(at, turn, size)
    const y = at.y, small = size.x
    at.lerpVectors(from.set(...start), at.clone(), u)
    at.y = start[1] + (y - start[1]) * smooth(u) + .22 * sin(PI * u)
    way.setFromEuler(tilt.set(-.9 * cos(PI * u), Math.atan2(camera.position.x - start[0], camera.position.z - start[2]), 0))
    return matrix.compose(at, way.slerp(turn, u * u), size.setScalar(1.08 + (small - 1.08) * u))
  }
  let then
  function draw(wild, camera, time) {
    const dt = min(.1, max(0, time - (then ?? time))), opening = then === undefined
    then = time
    const list = wild?.list ?? [], eye = camera.position, slope = list.length ? viewSlope(camera, forward) : 0, ids = new Set()
    let mayMake = true, waiting = false
    if (!(was.distanceTo(eye) < 8)) jumped = true
    was.copy(eye)
    copiesLeft = jumped ? 3 : 0
    until = jumped ? Infinity : performance.now() + max(2, 120 * dt)
    shadows.count = 0
    tied.length = 0
    for (const c of list) {
      const { sight } = creatures[c.kind], d = hypot(c.x - eye.x, c.z - eye.z), held = c === wild.held
      if (d > sight + 20 && !held) continue
      const b = bodyFor(c, mayMake || opening)
      waiting ||= !b
      if (!b) continue
      if (b.fresh) mayMake = b.fresh = false
      ids.add(c.id)
      b.mesh.visible = held || !!c.fall || !outsideView(c.x - eye.x, c.z - eye.z, forward, slope, 3 * c.size)
      if (!b.mesh.visible) continue
      b.pose(c.pose)
      b.seen(c.seen)
      if (held && c.mode === 'leap') flight(camera, c.from, min(1, c.age / onHand.up))
      else if (held) perch(camera)
      else if (c.fall) flight(camera, [c.x, c.y, c.z], max(0, c.fall.left / onHand.down))
      else stand(c, d)
      b.mesh.matrix.copy(matrix)
      b.mesh.matrixWorldNeedsUpdate = true
      if (c.chain && d < 60) tied.push({ ...c, hook: b.point(3, collar, hook).applyMatrix4(matrix).toArray() })
      if (held || c.fall || c.up || d > 70 || c.seen < .5 || shadows.count === shadows.instanceMatrix.count) continue
      const [wide, long] = { squirrel: [.075, .13], hedgehog: [.1, .14], hare: [.15, .3], elk: [.62, 1.25], cow: [.62, 1.25], dog: [.24, .5], hen: [.13, .18] }[c.kind]
      // The paws can be buried while their shadow stays on the crust.
      const powder = wild.snowFloor && c.kind !== 'hen' && c.place?.kind !== 'hole' && !c.place?.kennel?.contains(c.x, c.z, .02)
      const y = powder ? max(c.y, wild.snowFloor(c.x, c.z, 'shadow')) : c.y
      matrix.compose(at.set(c.x, y + .014, c.z), turn.setFromEuler(tilt.set(-c.pitch, c.yaw, 0)), size.set(wide * c.size, 1, long * c.size))
      shadows.setMatrixAt(shadows.count++, matrix)
    }
    jumped &&= waiting
    drawChains(tied, wild?.ground, wild?.stand)
    shadows.visible = shadows.count > 0
    shadows.instanceMatrix.needsUpdate = shadows.visible
    for (const [id, b] of worn) if (!ids.has(id)) {
      worn.delete(id)
      b.mesh.visible = false
      ;(spare[b.kind] ??= []).push(b)
    }
    const herder = wild?.herder, d = herder ? hypot(herder.x - eye.x, herder.z - eye.z) : Infinity
    if (d < 260 && !man) {
      man = herdsman(reduced)
      man.root.traverse(o => { if (o.material) prepare(o.material) })
      group.add(man.root)
    }
    man?.update(d < 260 && list.length ? herder : null, dt)
  }
  // The loading pass on drivers without parallel compilation skips hidden
  // objects. Ask for these two even when no animal is out until dusk.
  return Object.assign(draw, { prepare: () => [first.mesh, shadows] })
}
