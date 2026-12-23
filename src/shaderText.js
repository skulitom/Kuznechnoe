// Three.js builds every program from the same pieces of text, and two thirds of that is
// for features this town never switches on. The page scans and copies all of it for each
// of some two hundred programs while the town loads. Take those branches out once.

// The switches that are never on, each with those that only ever come with it. A material
// that needs one has to take it off this list. Until then its program stops with an error
// that names this file.
export const unused = {
  USE_ENVMAP: ['ENVMAP_TYPE_PMREM'],
  USE_NORMALMAP: ['USE_NORMALMAP_OBJECTSPACE', 'USE_NORMALMAP_TANGENTSPACE', 'USE_PACKED_NORMALMAP'],
  USE_TRANSMISSION: ['USE_TRANSMISSIONMAP', 'USE_THICKNESSMAP'],
  USE_CLEARCOAT: ['USE_CLEARCOATMAP', 'USE_CLEARCOAT_NORMALMAP', 'USE_CLEARCOAT_ROUGHNESSMAP'],
  USE_SHEEN: ['USE_SHEEN_COLORMAP', 'USE_SHEEN_ROUGHNESSMAP'],
  USE_IRIDESCENCE: ['USE_IRIDESCENCEMAP', 'USE_IRIDESCENCE_THICKNESSMAP'],
  USE_ANISOTROPY: ['USE_ANISOTROPYMAP'],
  USE_BATCHING: ['USE_BATCHING_COLOR'],
  USE_MORPHTARGETS: ['USE_MORPHNORMALS', 'USE_MORPHCOLORS'],
  USE_DIFFUSE_ROUGHNESS: ['USE_DIFFUSE_ROUGHNESSMAP'],
  USE_INSTANCING_MORPH: [], USE_DISPERSION: [], USE_SKINNING: [], USE_TANGENT: [], USE_DISPLACEMENTMAP: [], USE_RETROREFLECTION: [], USE_LIGHT_PROBES: [],
  USE_LIGHTMAP: [], USE_AOMAP: [], USE_GRADIENTMAP: [], USE_MATCAP: [], USE_ALPHAHASH: [], ALPHA_TO_COVERAGE: [],
  USE_METALNESSMAP: [], USE_ROUGHNESSMAP: [],
  USE_SPECULARMAP: [], USE_SPECULAR_COLORMAP: [], USE_SPECULAR_INTENSITYMAP: [],
  USE_LOGARITHMIC_DEPTH_BUFFER: [], USE_REVERSED_DEPTH_BUFFER: [], SHADOWMAP_TYPE_VSM: [],
}
// The town has one sun and one sky. Lamps are drawn by streetLighting.js and torch.js.
export const unlit = {
  NUM_SUN_LIGHTS: ['NUM_SUN_LIGHT_SHADOWS'],
  NUM_POINT_LIGHTS: ['NUM_POINT_LIGHT_SHADOWS'],
  NUM_SPOT_LIGHTS: ['NUM_SPOT_LIGHT_SHADOWS', 'NUM_SPOT_LIGHT_MAPS', 'NUM_SPOT_LIGHT_COORDS'],
  NUM_RECT_AREA_LIGHTS: [], NUM_LIGHT_PROBE_GRIDS: [], NUM_CLIPPING_PLANES: [],
}
const all = list => new Set([...Object.keys(list), ...Object.values(list).flat()])

// Three.js tells only the vertex program about these.
const shape = ['USE_SKINNING', 'USE_MORPHTARGETS', 'USE_INSTANCING_MORPH', 'USE_BATCHING', 'USE_DISPLACEMENTMAP']
const guard = (names, more = '') => `#if ${names.map(name => `defined(${name})`).join('||')}${more}
#error src/shaderText.js has removed this feature from the shader text
#endif
`

// What a condition comes to once the `off` names are known to be undefined and the
// `none` names to be 0: true, false, or undefined when it depends on something else.
export function settle(condition, off, none = new Set()) {
  const words = condition.match(/\w+|&&|\|\||[!()]|[^\s\w!()&|]+/g) ?? []
  let at = 0
  const take = word => words[at] === word && ++at
  function either() {
    let known = both()
    while (take('||')) {
      const next = both()
      known = known || next ? true : known === false && next === false ? false : undefined
    }
    return known
  }
  function both() {
    let known = one()
    while (take('&&')) {
      const next = one()
      known = known === false || next === false ? false : known && next ? true : undefined
    }
    return known
  }
  function one() {
    if (take('!')) {
      const known = one()
      return known === undefined ? undefined : !known
    }
    if (take('(')) {
      const known = either()
      if (!take(')')) throw new Error('Unread condition: ' + condition)
      return known
    }
    if (take('defined')) {
      const bracket = take('('), name = words[at++]
      if (bracket) take(')')
      return off.has(name) ? false : undefined
    }
    // A comparison. Only a count of nothing is settled.
    const first = at
    while (at < words.length && !['&&', '||', ')', '('].includes(words[at])) at++
    if (at === first) throw new Error('Unread condition: ' + condition)
    return at - first === 3 && none.has(words[first]) && words[first + 1] === '>' && words[first + 2] === '0' ? false : undefined
  }
  const known = either()
  if (at < words.length) throw new Error('Unread condition: ' + condition)
  return known
}

// Drop the branches that can never be reached, and the lines around a branch that
// always is. Every other line stays exactly as it was.
export function prune(text, off, none) {
  const kept = [], open = []
  for (const line of text.split('\n')) {
    const [, word, rest = ''] = /^\s*#\s*(ifdef|ifndef|if|elif|else|endif)\b\s*(.*?)\s*(?:\/\/.*)?$/.exec(line) ?? []
    const hidden = open.some(({ off }) => off)
    if (!word) {
      if (!hidden) kept.push(line)
      continue
    }
    if (word === 'endif') {
      const { inside, plain } = open.pop()
      if (!inside && !plain) kept.push(line)
      continue
    }
    if (word === 'elif' || word === 'else') {
      const block = open.at(-1)
      if (block.inside) continue
      if (block.done) {
        block.off = true
        continue
      }
      const known = word === 'else' ? true : settle(rest, off, none)
      block.off = known === false
      if (known === false) continue
      if (block.plain) {
        // Every branch so far has gone, so this one opens the block, or needs none.
        if (known) block.done = true
        else {
          block.plain = false
          kept.push(line.replace('elif', 'if'))
        }
        continue
      }
      block.done = known === true
      kept.push(word === 'elif' && known ? line.replace(/elif.*/, 'else') : line)
      continue
    }
    if (hidden) {
      open.push({ inside: true })
      continue
    }
    const known = word === 'if' ? settle(rest, off, none) : off.has(rest) ? word === 'ifndef' : undefined
    open.push({ plain: known !== undefined, off: known === false, done: known === true })
    if (known === undefined) kept.push(line)
  }
  return kept.join('\n')
}

export function slimText(chunks) {
  const off = all(unused), none = all(unlit)
  for (const [name, text] of Object.entries(chunks)) chunks[name] = prune(text, off, none)
  // Clipping has gone altogether, so its two pieces are free to carry the guards.
  chunks.clipping_planes_pars_vertex = guard(shape)
  chunks.clipping_planes_pars_fragment = guard(Object.keys(unused).filter(name => !shape.includes(name)), `||${Object.keys(unlit).join('+')}>0`)
}
