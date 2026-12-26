// Times within the mono MP3s, in seconds. The end of each slot is silent
// so a pitch change or a decoder rounding error cannot start the next sound.
export const stepRows = ['asphalt', 'gravel', 'earth', 'grass', 'litter', 'wet']
export const contacts = 6, stride = .48, contactLength = .41
export const mealRows = ['crunch', 'fruit', 'munch', 'berries', 'sip']
export const mouthfuls = 3, mealStride = .80, mealLength = .74
const produce = new Set(['semerenko', 'aport', 'cucumber', 'carrot', 'onion', 'ogurtsy'])
const slots = {
  steps: [contacts * stepRows.length, stride, contactLength],
  underfoot: [contacts, stride, contactLength],
  meal: [mouthfuls * mealRows.length, mealStride, mealLength],
  fireworks: [1, 0, 34.36],
  cats: [1, 0, 77.885],
}

// Replace part of the patter with a heavier bed when a storm arrives.
export const stormRain = { rain: .62, downpour: .8 }

export function walkFoley(read, random = Math.random) {
  // An entry is pending (undefined), failed (null) or a decoded buffer.
  const previous = new Map(), buffers = new Map()
  function ask(name) {
    if (buffers.has(name)) return
    buffers.set(name, undefined)
    read(name).then(buffer => {
      if (slots[name]) {
        const [count, spacing, length] = slots[name]
        if (buffer.duration < (count - 1) * spacing + length) throw new Error('Incomplete ' + name)
      }
      buffers.set(name, buffer)
    }).catch(error => {
      buffers.set(name, null)
      console.warn('Using fallback sound for', name, error)
    })
  }
  // Keep a separate history per surface and per kind of food. Crossing a
  // verge or adding a splash must not reset the last step.
  function pick(name, kind, row, count) {
    const buffer = buffers.get(name)
    if (!buffer || row < 0) return
    const old = previous.get(kind)
    const take = old == null ? Math.floor(random() * count)
      : (old + 1 + Math.floor(random() * (count - 1))) % count
    previous.set(kind, take)
    const [, spacing, duration] = slots[name]
    return { buffer, offset: (row * count + take) * spacing, duration }
  }
  return {
    // A late download must never delay a footfall or replay an old strike.
    prepare({ season, weather }) {
      if (season !== 3) ask('steps')
      if (season === 2) ask('underfoot')
      if (weather === 'thunderstorm') {
        ask('thunder')
        ask('hills')
      }
    },
    prepareMeal() { ask('meal') },
    prepareCats() { ask('cats') },
    get cats() { return buffers.get('cats') },
    prepareFireworks() { ask('fireworks') },
    get fireworks() { return buffers.get('fireworks') },
    retryMissing() {
      for (const [name, buffer] of buffers) if (buffer === null) buffers.delete(name)
    },
    contact(surface) {
      if (surface === 'leaves' && buffers.get('underfoot')) return pick('underfoot', surface, 0, contacts)
      const kind = surface === 'leaves' ? 'litter' : surface
      return pick('steps', kind, stepRows.indexOf(kind), contacts)
    },
    meal(kind, food) {
      if (kind === 'crunch' && produce.has(food)) kind = 'fruit'
      if (kind === 'munch' && !food) kind = 'berries'
      return pick('meal', kind, mealRows.indexOf(kind), mouthfuls)
    },
    thunder(distance, seed) {
      // The same bolt can crack overhead for one walker and roll across
      // the lake for another. Vary the transition with the shared seed.
      return buffers.get(distance < 740 + seed % 360 ? 'thunder' : 'hills')
    },
  }
}
