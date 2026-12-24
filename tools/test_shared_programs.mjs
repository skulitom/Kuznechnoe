// Every program of the graphics card takes a fifth of a second of work before the walk can begin.
// What is drawn alike shares one, however many files it comes from.
import assert from 'node:assert/strict'
import test from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import { MeshLambertMaterial, Scene } from 'three'
import { roofSnow } from '../src/roofSnow.js'
import { fineTwigs } from '../src/squareTrees.js'
import { saplings } from '../src/saplings.js'

const shader = () => ({ uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <color_fragment>\n#include <map_fragment>' })
const compiled = material => {
  const s = shader()
  material.onBeforeCompile(s)
  return s
}

test('all snowy roofs share one program', () => {
  const season = { value: 0 }, [a, b] = [1, 2].map(() => new MeshLambertMaterial())
  for (const material of [a, b]) roofSnow(material, season)
  assert.equal(a.customProgramCacheKey(), b.customProgramCacheKey())
  assert.deepEqual(compiled(a), compiled(b))
  assert.equal(compiled(a).uniforms.season, season)
  // Nobody writes the same snow out again, which would make a program of its own.
  const own = readdirSync('src').filter(f => f.endsWith('.js') && f !== 'roofSnow.js' && readFileSync('src/' + f, 'utf8').includes("'#include <color_fragment>\\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.77,.79),season.z*.93);'"))
  assert.deepEqual(own, [])
})

test('the last shoots of all crowns share one program, and each fades at its own distance', () => {
  const scene = new Scene(), shoots = [0, 0, 0, 0, 1, 0]
  const [plain, thin, far] = [[68], [80, .72, .0125], [110, .72, .0125]].map(more => fineTwigs(scene, shoots, 0x443322, ...more).material)
  assert.equal(new Set([plain, thin, far].map(m => m.customProgramCacheKey())).size, 1)
  const [a, b, c] = [plain, thin, far].map(compiled)
  assert.equal(a.vertexShader, b.vertexShader)
  assert.equal(b.vertexShader, c.vertexShader)
  // The same numbers as when they stood in the shader.
  const smooth = (from, to, v) => { const t = Math.min(1, Math.max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t) }
  const fade = ({ value: { x, y, z, w } }, d) => Math.min(x, y * 1.4 / Math.max(.1, d)) * (1 - smooth(z, w, d))
  for (const d of [.05, 3, 20, 50, 75, 100, 200]) {
    assert.ok(Math.abs(fade(a.uniforms.fading, d) - .63 * (1 - smooth(12, 68, d))) < 1e-9, `plain at ${d} m`)
    assert.ok(Math.abs(fade(b.uniforms.fading, d) - Math.min(.72, 6.25 * 1.4 / Math.max(.1, d)) * (1 - smooth(48, 80, d))) < 1e-9, `thin at ${d} m`)
    assert.ok(Math.abs(fade(c.uniforms.fading, d) - Math.min(.72, 6.25 * 1.4 / Math.max(.1, d)) * (1 - smooth(66, 110, d))) < 1e-9, `far at ${d} m`)
  }
})

test('two kinds of leafy saplings share their programs, and the fir has its own', () => {
  const scene = new Scene(), kinds = [0, 1, 2].map(() => [[10, 10, 2, .4], [12, 11, 2, .6]]), found = new Map()
  saplings(scene, kinds, () => 3, { value: {} }, () => .5, false, {})
  scene.traverse(({ material, customDepthMaterial }) => {
    for (const m of [material, customDepthMaterial]) if (m && /^young/.test(m.customProgramCacheKey())) {
      const key = m.customProgramCacheKey(), text = compiled(m).vertexShader + compiled(m).fragmentShader
      assert.equal(found.get(key) ?? text, text, key)
      found.set(key, text)
    }
  })
  assert.equal(found.size, 4, [...found.keys()].join())
})
