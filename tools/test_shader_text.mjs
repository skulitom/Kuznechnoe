import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ShaderChunk, ShaderLib } from 'three'
import { prune, settle, slimText, unlit, unused } from '../src/shaderText.js'

// The text a compiler would see: the lines left after every condition is worked out.
function active(text, defines) {
  const known = new Map(Object.entries(defines)), lines = [], open = []
  const holds = condition => {
    const code = condition.replace(/\/\/.*/, '').replace(/defined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a, b) => +known.has(a ?? b))
      .replace(/\b[A-Za-z_]\w*\b/g, word => +(known.get(word) || 0))
    return !!Function(`return ${code}`)()
  }
  for (const line of text.split('\n').map(line => line.trim())) {
    const [, word, rest] = /^#\s*(\w+)\s*(.*)$/.exec(line) ?? [], on = open.every(block => block.on)
    if (['if', 'ifdef', 'ifndef'].includes(word)) {
      const yes = on && (word === 'if' ? holds(rest) : known.has(rest) === (word === 'ifdef'))
      open.push({ on: yes, done: yes })
    } else if (word === 'elif' || word === 'else') {
      const block = open.at(-1), rested = open.slice(0, -1).every(block => block.on)
      block.on = rested && !block.done && (word === 'else' || holds(rest))
      block.done ||= block.on
    } else if (word === 'endif') open.pop()
    else if (on && line) {
      assert.notEqual(word, 'error', line)
      if (word === 'define') known.set(...rest.split(/\s+(.*)/).slice(0, 2))
      lines.push(line)
    }
  }
  assert.equal(open.length, 0)
  return lines.join('\n')
}
const whole = (text, chunks) => text.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, name) => whole(chunks[name], chunks))
const slim = { ...ShaderChunk }
slimText(slim)

test('a condition is settled only when the features the town never uses decide it', () => {
  const off = new Set(['A', 'B']), none = new Set(['LAMPS'])
  for (const [condition, answer] of [
    ['defined( A )', false], ['! defined( A )', true], ['!defined A', true], ['defined( X )', undefined],
    ['defined( A ) || defined( B )', false], ['defined( A ) || defined( X )', undefined], ['defined( X ) || ! defined( B )', true],
    ['defined( X ) && defined( A )', false], ['defined( X ) && ! defined( A )', undefined],
    ['( LAMPS > 0 ) && defined( X )', false], ['LAMPS > 0 || SUNS > 0', undefined], ['SUNS > 0', undefined], ['( INDEX < LAMPS )', undefined],
    ['defined( X ) && ( defined( A ) || defined( B ) )', false],
  ]) assert.equal(settle(condition, off, none), answer, condition)
})

test('only unreachable branches leave the shader text', () => {
  const off = new Set(['A'])
  assert.equal(prune('1\n#ifdef A\n2\n#else\n3\n#endif\n4', off, off), '1\n3\n4')
  assert.equal(prune('#ifndef A\n1\n#ifdef X\n2\n#endif\n#endif', off, off), '1\n#ifdef X\n2\n#endif')
  assert.equal(prune('#if defined( A )\n1\n#elif defined( X )\n2\n#else\n3\n#endif', off, off), '#if defined( X )\n2\n#else\n3\n#endif')
  assert.equal(prune('#ifdef X\n1\n#elif defined( A )\n2\n#else\n3\n#endif', off, off), '#ifdef X\n1\n#else\n3\n#endif')
  assert.equal(prune('#ifdef A\n#ifdef X\n1\n#else\n2\n#endif\n#endif\n3', off, off), '3')
})

// The compiler has to get the same program for every kind of material in the town.
test('shorter shader text compiles to the same programs', () => {
  const lights = { NUM_DIR_LIGHTS: 1, NUM_HEMI_LIGHTS: 1, NUM_DIR_LIGHT_SHADOWS: 1 }
  const shadows = { USE_SHADOWMAP: '', SHADOWMAP_TYPE_PCF: '' }, plain = { ...lights, ...shadows, USE_FOG: '', FOG_EXP2: '' }
  const kinds = [
    {}, lights, plain, { ...plain, USE_MAP: '', USE_COLOR: '' }, { ...plain, USE_MAP: '', USE_ALPHATEST: '', DOUBLE_SIDED: '' },
    { ...plain, USE_BUMPMAP: '', USE_MAP: '', USE_UV: '' }, { ...plain, USE_EMISSIVEMAP: '', FLIP_SIDED: '' }, { ...plain, USE_MAP: '', USE_COLOR: '', USE_ALPHATEST: '', USE_AOMAP: '' },
    { ...plain, USE_MAP: '', USE_MORPHTARGETS: '', MORPHTARGETS_COUNT: 1, MORPHTARGETS_TEXTURE_STRIDE: 1 },
    { ...plain, USE_INSTANCING: '', USE_INSTANCING_COLOR: '' }, { ...plain, FLAT_SHADED: '', USE_COLOR_ALPHA: '' },
    { ...plain, USE_ALPHAMAP: '', PREMULTIPLIED_ALPHA: '', DITHERING: '', TONE_MAPPING: '' }, { ...plain, STANDARD: '', IOR: '', USE_SPECULAR: '' },
    { DEPTH_PACKING: 3201 }, { USE_POINTS_UV: '', USE_SIZEATTENUATION: '', USE_MAP: '' }, { ...lights, USE_SHADOWMAP: '', SHADOWMAP_TYPE_BASIC: '' },
  ]
  let before = 0, after = 0
  for (const [name, { vertexShader, fragmentShader }] of Object.entries(ShaderLib)) for (const text of [vertexShader, fragmentShader]) {
    const full = whole(text, ShaderChunk), short = whole(text, slim)
    for (const defines of kinds) assert.equal(active(short, defines), active(full, defines), name + ' ' + Object.keys(defines))
    if (name === 'lambert') (before += full.length), (after += short.length)
  }
  assert.ok(after < before * 0.42, `${after} of ${before} characters`)
})

test('a feature that was taken out stops the program instead of going missing', () => {
  assert.equal(slim.clipping_planes_pars_vertex.trim().split('\n').length, 3)
  for (const { vertexShader, fragmentShader } of [ShaderLib.lambert, ShaderLib.physical, ShaderLib.basic]) {
    const check = defines => [vertexShader, fragmentShader].forEach(text => active(whole(text, slim), defines))
    check({})
    for (const name of Object.keys(unused)) assert.throws(() => check({ [name]: '' }), /shaderText\.js/, name)
    for (const name of Object.keys(unlit)) assert.throws(() => check({ [name]: 1 }), /shaderText\.js/, name)
  }
})
