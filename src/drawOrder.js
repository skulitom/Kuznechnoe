import { hush, wakeAll } from './quietShapes.js'

// Three draws solid things in the order their materials were made. The town makes them one
// place at a time, so the graphics card went back and forth between the same few programs.
// Draw everything that shares a program together, then what shares a material, near to far.
// Three.js sends the shadow matrix of the sun again for each material. Send it when it changes.
// Within one drawing it stays the same, so it is compared only once.
export function settle(uniform, info) {
  if (!uniform) return
  const send = uniform.setValue, sent = []
  let seen
  uniform.setValue = function (gl, matrices) {
    const frame = info?.render.frame
    if (frame !== undefined && frame === seen) return
    seen = frame
    let same = sent.length > 0, n = 0
    for (const { elements } of matrices) for (let i = 0; i < 16; i++, n++) if (sent[n] !== elements[i]) {
      sent[n] = elements[i]
      same = false
    }
    if (!same) send.call(this, gl, matrices)
  }
}

// Every program is told the same about the sun and the sky, one after the other, and compares it with
// what it was told before. Look at the numbers once in each drawing and note when they last changed.
// A program that has heard since then needs nothing.
const lights = ['ambientLightColor', 'lightProbe', 'hemisphereLights', 'directionalLights', 'directionalLightShadows'], news = new WeakMap()
let latest = 0
function read(value, numbers) {
  if (typeof value === 'number') numbers.push(value)
  else for (const part of Object.values(value)) read(part, numbers)
}
function look(state, value, frame) {
  if (state.frame === frame) return
  state.frame = frame
  const numbers = []
  read(value, numbers)
  if (numbers.length !== state.numbers.length || numbers.some((v, i) => v !== state.numbers[i])) state.change = ++latest
  state.numbers = numbers
}
export function shareLights(uniforms, info) {
  for (const name of lights) if (uniforms[name]) {
    const uniform = uniforms[name], send = uniform.setValue
    let known, state, heard
    uniform.setValue = function (gl, value, textures) {
      // A mirror has numbers of its own, seen from where it looks.
      if (value !== known) {
        known = value
        state = news.get(value)
        if (!state) news.set(value, state = { numbers: [] })
      }
      look(state, value, info.render.frame)
      if (state.change === heard) return
      heard = state.change
      send.call(this, gl, value, textures)
    }
  }
}

// Sorting compares each thing with about ten others, and following each of them to its material
// takes far longer than comparing two numbers. So everything that matters goes into one number:
// 5 bits for the order that was asked for, 13 for the place of the material, 2 for its variant,
// 21 for the distance in steps of four millimetres and 12 for where the thing stood in the list.
const most = 4096, layersMost = 32, placesMost = 8192, stepsMost = 2 ** 21
const placeOf = ({ drawPlace = 0 }) => drawPlace
export function drawOrder({ properties, info }) {
  const ranks = new Map(), known = [], layers = [0], keys = new Float64Array(most), sorted = []
  // A material has no program until it is first drawn, or one that is still being made. Settle its place after that.
  // Asking the program itself might stop the page, but Three lists what it needs when it first draws with it.
  function place(material) {
    const { currentProgram: program, uniformsList } = properties.get(material)
    if (!uniformsList) return 0
    if (!ranks.has(program.id)) {
      ranks.set(program.id, material.id)
      const { map } = program.getUniforms()
      settle(map.directionalShadowMatrix, info)
      shareLights(map, info)
    }
    const rank = material.drawRank = ranks.get(program.id)
    let low = 0, high = known.length
    while (low < high) {
      const middle = (low + high) >> 1, { drawRank, id } = known[middle]
      if (drawRank < rank || (drawRank === rank && id < material.id)) low = middle + 1
      else high = middle
    }
    known.splice(low, 0, material)
    for (let i = low; i < known.length; i++) known[i].drawPlace = i + 1
    material.addEventListener('dispose', leave)
    return -1
  }
  function leave({ target }) {
    target.removeEventListener('dispose', leave)
    known.splice(known.indexOf(target), 1)
    target.drawRank = target.drawPlace = undefined
  }
  // Below zero if everything has to be numbered again.
  function layer(order) {
    const at = layers.indexOf(order)
    if (at < 0) {
      layers.push(order)
      layers.sort((a, b) => a - b)
    }
    return at
  }
  function number(items) {
    let again = false
    for (let i = 0; i < items.length; i++) {
      const { material, groupOrder, renderOrder, materialVariant, z } = items[i]
      if (groupOrder !== 0) return false
      const level = layer(renderOrder), kind = material.drawPlace ?? place(material)
      if (level < 0 || kind < 0) again = true
      const step = z > -512 ? Math.min((z + 512) * 256 | 0, stepsMost - 1) : 0
      keys[i] = (((level * placesMost + kind) * 4 + materialVariant) * stepsMost + step) * most + i
    }
    return again ? layers.length <= layersMost && known.length < placesMost && number(items) : true
  }
  const compare = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder ||
    placeOf(a.material) - placeOf(b.material) || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id
  function arrange(items) {
    const { length } = items
    if (length > most || !number(items)) return Array.prototype.sort.call(items, compare)
    keys.subarray(0, length).sort()
    for (let i = 0; i < length; i++) sorted[i] = items[keys[i] - Math.floor(keys[i] / most) * most]
    for (let i = 0; i < length; i++) items[i] = sorted[i]
    return items
  }
  return { arrange, compare }
}

export function orderDrawing(renderer) {
  const { renderLists, domElement } = renderer, { get } = renderLists, { arrange, compare } = drawOrder(renderer)
  let next = 0
  renderLists.get = (scene, depth) => {
    const list = get(scene, depth), { opaque } = list
    if (!Object.hasOwn(opaque, 'sort')) opaque.sort = function () {
      // What is in the list has been sent to the graphics card by now. Take a few of them at a time.
      for (let i = Math.min(8, this.length); i > 0; i--) hush(this[next++ % this.length].geometry)
      return arrange(this)
    }
    return list
  }
  renderer.setOpaqueSort(compare)
  domElement?.addEventListener('webglcontextrestored', wakeAll)
}
