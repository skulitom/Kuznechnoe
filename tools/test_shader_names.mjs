// The published page says nothing about a shader that does not compile: the thing is just not drawn.
// It takes only a name that one file gives a value in and another file has already used there, as the
// weather does in every outdoor material. No graphics card is needed to find those.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { fieldView } from '../src/fieldView.js'
import { graniteField } from '../src/granite.js'
import { findPlaces } from '../src/groundPlaces.js'
import { turf } from '../src/landscape.js'
import { snowDrifts } from '../src/snowDrifts.js'
import { outcrop } from '../src/outcrop.js'
import { wildPlants } from '../src/wildPlants.js'

// Nothing is painted here.
const paint = new Proxy({}, { get: (_, name) => (...size) => name === 'getImageData' || name === 'createImageData' ? { data: new Uint8ClampedArray(4 * size.at(-1) * size.at(-2)) } : paint, set: () => true })
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }

// Three's own pieces put in, without remarks, and only the first way at every #if.
function whole(glsl) {
  while (glsl.includes('#include')) glsl = glsl.replace(/#include <(\w+)>/g, (_, name) => T.ShaderChunk[name])
  const open = []
  return glsl.replace(/\/\/.*|\/\*[^]*?\*\//g, '').split('\n').filter(line => {
    const word = line.match(/^\s*#\s*(\w+)/)?.[1]
    if (word?.startsWith('if')) open.push(true)
    else if (word?.startsWith('el')) open[open.length - 1] = false
    else if (word === 'endif') open.pop()
    return !word && open.every(Boolean)
  }).join('\n')
}

// The names that are given twice in one block, where the inner blocks may use a name again.
export function namedTwice(glsl) {
  const words = whole(glsl).match(/[A-Za-z_]\w*|[\d.][\w.]*|\S/g), found = []
  const types = new Set('void float int uint bool vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D sampler3D samplerCube sampler2DShadow samplerCubeShadow sampler2DArrayShadow sampler2DArray'.split(' '))
  const extra = new Set('const uniform varying attribute in out inout highp mediump lowp flat centroid'.split(' '))
  let i = 0
  const declare = (names, name) => names.has(name) ? found.push(name) : names.add(name)
  // Up to `end` outside all brackets. Names after a type, and after the commas that follow, are new.
  function row(names, end) {
    while (extra.has(words[i])) i++
    let fresh = types.has(words[i]) && /^[A-Za-z_]/.test(words[i + 1] ?? '')
    if (fresh) i++
    for (let deep = 0; i < words.length; i++) {
      const word = words[i]
      if (!deep && word === end) return i++
      if (fresh && !deep) declare(names, word), fresh = false
      else if (word === ',' && !deep && names.listing) fresh = true
      if ('([{'.includes(word)) deep++
      if (')]}'.includes(word)) deep--
    }
  }
  const line = names => {
    names.listing = false
    let k = i
    while (extra.has(words[k])) k++
    names.listing = types.has(words[k]) && words[k + 1] !== '('
    row(names, ';')
  }
  const aside = () => {
    let deep = 0
    do { deep += (words[i] === '(') - (words[i] === ')'); i++ } while (deep)
  }
  function statement(names) {
    const word = words[i]
    if (word === '{') {
      i++
      block(new Set())
    } else if (word === 'for') {
      const inner = new Set()
      i += 2
      line(inner)
      for (let deep = 1; deep; i++) deep += (words[i] === '(') - (words[i] === ')')
      statement(inner)
    } else if (word === 'if' || word === 'while') {
      i++
      aside()
      statement(new Set())
      if (words[i] === 'else') i++, statement(new Set())
    } else line(names)
  }
  function block(names) {
    while (words[i] !== '}') {
      if (i >= words.length) throw Error('a block does not end')
      statement(names)
    }
    i++
  }
  const all = new Set(), functions = new Set()
  while (i < words.length) {
    let k = i
    while (extra.has(words[k])) k++
    if (words[k] === 'struct') {
      types.add(words[k + 1])
      i = k + 3
      block(new Set())
      i++
    } else if (words[k] === 'precision') while (words[i++] !== ';');
    else if (types.has(words[k]) && words[k + 2] === '(') {
      const inside = new Set(), from = k + 1
      i = k + 3
      while (words[i] !== ')') {
        while (extra.has(words[i])) i++
        if (words[i] === 'void' && words[i + 1] === ')') { i++; break }
        declare(inside, words[i + 1])
        for (i += 2; words[i] !== ',' && words[i] !== ')'; i++);
        if (words[i] === ',') i++
      }
      i++
      if (words[i] === ';') i++
      else {
        // The same name with other values to take is another function.
        declare(functions, words.slice(from, i).join(' '))
        assert.equal(words[i++], '{')
        block(inside)
      }
    } else line(all)
  }
  return found
}

test('a name given twice in one block is found, and in blocks of their own it may be', () => {
  assert.deepEqual(namedTwice('void main(){ float a=1., b=max(a,2.); { float a=b; } for(int i=0;i<3;i++){ float b=a; } if(a>b) a=b; else { vec2 b; } }'), [])
  assert.deepEqual(namedTwice('uniform float x; void main(){ float film=x; if(film>0.){ film=0.; } vec3 stone=vec3(film,1.,2.), film=stone; }'), ['film'])
  assert.deepEqual(namedTwice('float f(vec2 p, float q){ float q=p.x; return q; } float f(vec2 p){ return p.x; }\nuniform vec3 season;\nvarying vec3 season;'), ['q', 'season'])
  assert.deepEqual(namedTwice('#ifdef A\nfloat a;\n#else\nvec2 a;\n#endif\nvoid main(){ /* float a; */ }'), [])
  for (const name of ['lambert', 'basic', 'standard', 'phong']) for (const part of ['vertexShader', 'fragmentShader']) assert.deepEqual(namedTwice(T.ShaderLib[name][part]), [], `${name} ${part}`)
})

test('the rock, the ground and the plants use no name twice, with the weather and the mist in them', () => {
  const scene = new T.Scene(), season = { value: new T.Vector3() }, zero = { value: 0 }, map = new T.DataTexture(new Uint8Array(4), 1, 1)
  const assets = new Proxy({}, { get: () => map })
  outcrop(scene, { box: [0, 0, 4, 4], step: .5, top: (x, z, y) => y + .5 }, () => 0, season, assets)
  graniteField(scene, { outcrops: [] }, () => 0, season, assets, { blocked: () => true }, [.2, 3].map(size => [new T.Matrix4().makeScale(size, size, size)]))
  wildPlants(scene, new Map(), season, zero, zero, false, null)
  fieldView(scene, { tufts: [], flowers: new Map() }, season, zero, zero, false)
  const { samples } = turf(scene, new Int16Array(57 * 57), map, season, assets, map, map, map)
  scene.add(...samples)
  snowDrifts(scene, null, map, { map, centre: new T.Vector2() })
  const { prepare } = outdoorMaterials(atmosphere()), seen = new Set()
  scene.traverse(({ material }) => { for (const mat of [material ?? []].flat()) seen.add(mat) })
  assert.ok(seen.size > 9 && samples.length > 1, `${seen.size} materials, ${samples.length} of them for the ground`)
  for (const mat of seen) {
    prepare(mat)
    const { vertexShader, fragmentShader } = mat.isShaderMaterial ? mat : T.ShaderLib.lambert, shader = { vertexShader, fragmentShader, uniforms: {} }
    mat.onBeforeCompile(shader, {})
    assert.match(shader.fragmentShader, /daylight/)
    for (const part of ['vertexShader', 'fragmentShader']) assert.deepEqual(namedTwice(shader[part]), [], `${mat.name} ${part} ${shader[part].slice(-200)}`)
  }
})

test('terrain specializations match fresh assembly and preserve custom Lambert source', () => {
  const map = new T.Texture(), season = { value: new T.Vector3() }
  const assets = new Proxy({}, { get: () => map })
  const { samples } = turf(new T.Scene(), new Int16Array(57 ** 2), map, season, assets, map, map, { map })
  const helpers = ['thaw', 'creekGrove', 'imprints'], used = new Set()
  for (const { material } of samples) {
    function compile(prefix = '') {
      const { vertexShader, fragmentShader } = T.ShaderLib.lambert
      const shader = { vertexShader, fragmentShader: prefix + fragmentShader, uniforms: { base: { value: 2 } } }
      material.onBeforeCompile(shader)
      return shader
    }
    const original = compile(), comment = '// extra Lambert input\n', changed = compile(comment)
    assert.ok(changed.fragmentShader.includes(comment))
    assert.equal(changed.fragmentShader.replace(comment, ''), original.fragmentShader)
    assert.equal(changed.vertexShader, original.vertexShader)
    assert.deepEqual(changed.uniforms, original.uniforms)
    assert.equal(original.uniforms.season, season)
    assert.equal(original.uniforms.base.value, 2)
    assert.equal(original.uniforms.grits.value, map)
    assert.deepEqual(compile(), original)
    for (const name of helpers) {
      const calls = original.fragmentShader.match(new RegExp(`\\b${name}\\s*\\(`, 'g')) ?? []
      if (calls.length) {
        assert.ok(calls.length > 1, `${name} needs both a definition and a caller`)
        used.add(name)
      }
    }
  }
  assert.deepEqual(used, new Set(helpers))
})

test('the two software ground programs retain every local detail used by hardware tiles', () => {
  const map = new T.Texture(), assets = new Proxy({}, { get: () => map })
  function details(software) {
    const { samples } = turf(new T.Scene(), new Int16Array(57 ** 2), map, {}, assets, map, map, { map }, software)
    assert.equal(samples.length, software ? 2 : 4)
    return new Set(samples.flatMap(({ material }) => {
      const shader = { ...T.ShaderLib.lambert, uniforms: {} }
      material.onBeforeCompile(shader)
      const code = shader.fragmentShader
      return findPlaces(code).map(({ from, to }) => code.slice(from, to))
    }))
  }
  const expected = details(false)
  assert.ok(expected.size > 0)
  assert.deepEqual(details(true), expected)
})
