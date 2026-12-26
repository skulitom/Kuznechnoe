import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { atmosphere, lightScene, outdoorMaterials } from '../src/atmosphere.js'
import { residentVertex } from '../src/windowShadows.js'

test('one sheet of shadows after dusk, none in a power cut, no movement with motion reduced', () => {
  const scene = new T.Scene(), sun = new T.DirectionalLight(), sky = new T.HemisphereLight()
  scene.fog = new T.FogExp2()
  const camera = { position: new T.Vector3(0, 1.8, 0) }
  for (const still of [true, false]) {
    let paintings = 0
    const climate = atmosphere(() => ++paintings, still)
    function visit(timeOfDay, seconds, mains = 1) {
      const state = { timeOfDay, season: 2, weather: 'clear', mains, candles: 1 - mains }
      lightScene(climate, scene, sun, sky, {}, state, camera, () => 0, seconds)
      return climate.windowTime.value
    }
    assert.equal(visit('daytime', 1), -1)
    assert.equal(visit('morning', 2), -1)
    assert.equal(paintings, 0)
    assert.equal(visit('evening', 3), still ? 0 : 3)
    assert.equal(visit('night', 4), still ? 0 : 4)
    assert.equal(visit('night', 5, 0), -1)
    assert.equal(visit('night', 6), still ? 0 : 6)
    assert.equal(paintings, still ? 0 : 1)
  }
})

test('crossings are minutes apart in a minority of rooms and a stopped clock leaves the glass empty', () => {
  const [, share] = residentVertex.match(/windowTime == 0\. \|\| fract\(seed \* 71\.\) >= ([\d.]+)\) return emptyRoom/)
  const [, minimum, spread] = residentVertex.match(/float period = ([\d.]+) \+ ([\d.]+) \* fract/)
  assert.ok(+share > 0 && +share <= .33)
  assert.ok(+minimum >= 300 && +spread > 0)
  assert.match(residentVertex, /windowTime \+ period \* fract\(seed/)
})

test('the two types of residential glass share the clock, other lit buildings keep their own lighting', () => {
  const climate = atmosphere(), materials = outdoorMaterials(climate, false), keys = new Set()
  for (const kind of ['photo', 'house', 'atlas']) {
    const material = new T.MeshLambertMaterial(), shader = { ...T.ShaderLib.lambert, uniforms: {} }
    material.userData.homeWindows = kind
    materials.prepare(material)
    keys.add(material.customProgramCacheKey())
    material.onBeforeCompile(shader, {})
    assert.equal(shader.vertexShader.includes('vResident = resident(vRoom.z)'), kind !== 'photo')
    assert.equal(shader.vertexShader.includes('vHousehold.x = smoothstep'), kind !== 'photo')
    assert.equal(shader.fragmentShader.includes('mix(lit, other, vHousehold.x)'), kind !== 'photo')
    assert.equal(shader.fragmentShader.includes('curtain(paneAt)'), kind !== 'photo')
    assert.equal(shader.fragmentShader.includes('passingShadow(paneAt'), kind !== 'photo')
    assert.equal(shader.fragmentShader.includes('if (desk)'), kind !== 'photo')
    assert.doesNotMatch(shader.vertexShader + shader.fragmentShader, /windowFrost|vIce|\brime\(/)
    assert.equal(shader.uniforms.windowTime, climate.windowTime)
  }
  assert.equal(keys.size, 3)
})
