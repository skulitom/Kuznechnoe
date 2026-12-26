// Times within the mono MP3s, in seconds. The end of each slot is silent
// so a pitch change or a decoder rounding error cannot start the next sound.
export const stepRows = ['asphalt', 'gravel', 'earth', 'grass', 'litter', 'wet']
export const floorRows = ['boards', 'tile', 'concrete', 'wood']
export const trackRows = ['sand', 'stone', 'bog', 'ballast', 'metal', 'carriage']
export const contacts = 6, stride = .48, contactLength = .41
export const brushes = 5, brushStride = .56, brushLength = .49
// Leave matching audio either side of the loop for resampling.
export const iceLoop = { offset: .1, duration: 2.4 }
export const hearthLoop = { offset: .08, duration: 14 }
export const mealRows = ['crunch', 'fruit', 'munch', 'berries', 'sip']
export const mouthfuls = 3, mealStride = .80, mealLength = .74
export const handlingRows = ['drawItem', 'stowItem', 'wrapper', 'uncap', 'fizz', 'coins']
export const handlingTakes = 3, handlingStride = .8, handlingLength = .73
export const doorRows = [
  ...['timber', 'flat', 'steel', 'gate', 'shop', 'slider', 'flap', 'window', 'switch']
    .flatMap(kind => ['open', 'close', 'shut'].map(move => kind + move)),
  'lightOn', 'lightOff', 'bench', 'couch', 'bed', 'bar',
]
export const doorTakes = 2, doorStride = .72, doorLength = .665
export const deckRows = {
  key: [0, .48, 2], releaseKey: [.96, .48, 2], lid: [1.92, .48, 2],
  closeLid: [2.88, .48, 2], shuffle: [3.84, .48, 3],
}
export function deckTake(kind, take) {
  const [first, spacing] = deckRows[kind]
  return { offset: first + take * spacing, duration: .41 }
}
// The chain and freewheel have 60 ms of matching audio either side.
export const cycleRows = {
  mount: [0, .52, 1], park: [.52, .44, 1], ring: [.96, 2.52, 1],
  chain: [3.48, 1.74, 1], coast: [5.22, 1.05, 1],
}
export function cycleTake(kind) {
  const [first, length] = cycleRows[kind], loop = kind === 'chain' || kind === 'coast'
  return { offset: first + (loop ? .06 : 0), duration: length - (loop ? .12 : .06), loop }
}
// The three stove sounds overlap by .12 s. Each pour follows its own spout.
export const kitchenRows = {
  simmer: [0, 2.08, 2], fry: [4.16, 2.08, 2], kettle: [8.32, 2.08, 2],
  pour: [12.48, 1.36, 2], fillCup: [15.2, .92, 2], dish: [17.04, .64, 3],
}
export function kitchenTake(kind, take) {
  const [first, spacing] = kitchenRows[kind]
  return { offset: first + take * spacing, duration: spacing - .06 }
}
// Size each action for its animation and leave 60 ms of silence between takes.
// Store slot lengths as whole milliseconds so offsets don't drift down a row.
export const actions = {
  angling: {
    reel: [440, 5], cast: [880, 3], run: [960, 3], plip: [440, 4],
    bite: [520, 3], strike: [520, 3], slip: [880, 3],
  },
  objects: {
    grasp: [440, 5], glassTap: [480, 4], tinTap: [480, 4], plasticTap: [360, 4],
    bounce: [360, 5], shatter: [1040, 3],
  },
  toys: { soapPop: [200, 4], squirt: [300, 3], spatter: [180, 5] },
  woodland: { hoof: [280, 7], bound: [720, 3], grazing: [620, 3], pluck: [420, 4], stick: [400, 5] },
  roast: { light: [1980, 3], catch: [1320, 3], sizzle: [1790, 4], toast: [1610, 4], ash: [780, 4] },
  lifting: { stoneSlide: [980, 4], stoneDrop: [590, 3], logDrop: [570, 4], squelch: [850, 4] },
}
const byAction = new Map()
export function actionTake(kind, take) {
  const { start, width } = byAction.get(kind)
  return { offset: (start + width * take) / 1000, duration: (width - 60) / 1000 }
}
// First offset, slot length and number of variations.
export const waterRows = {
  wade: [0, .72, 5], stroke: [3.6, 1.32, 5], splash: [10.2, 1.92, 2],
  dip: [14.04, 1.32, 2], drain: [16.68, 1.08, 3], bubble: [19.92, .48, 3],
}
export function waterTake(kind, take) {
  const [first, spacing] = waterRows[kind]
  return { offset: first + take * spacing, duration: spacing - .055 }
}
// Sled loops have 60 ms of matching audio on either side of the seam.
export const winterRows = {
  scoop: [0, .84, 3], throw: [2.52, .48, 3], powder: [3.96, .72, 3],
  coat: [6.12, .72, 3], wall: [8.28, .84, 3], boot: [10.8, .48, 8],
  sledSnow: [14.64, 4.8, 1], sledIce: [19.44, 4.8, 1], sledHard: [24.24, 4.8, 1],
}
export function winterTake(kind, take) {
  const [first, spacing] = winterRows[kind]
  if (kind.startsWith('sled')) return { offset: first + .06, duration: spacing - .12, loop: true }
  return { offset: first + take * spacing, duration: spacing - .055 }
}
const produce = new Set(['semerenko', 'aport', 'cucumber', 'carrot', 'onion', 'ogurtsy'])
const slots = {
  steps: [contacts * stepRows.length, stride, contactLength],
  floors: [contacts * floorRows.length, stride, contactLength],
  tracks: [contacts * trackRows.length, stride, contactLength],
  underfoot: [contacts, stride, contactLength],
  brush: [brushes, brushStride, brushLength],
  puddle: [contacts, stride, contactLength],
  glide: [1, 0, iceLoop.offset + iceLoop.duration],
  hearth: [1, 0, hearthLoop.offset + hearthLoop.duration],
  meal: [mouthfuls * mealRows.length, mealStride, mealLength],
  handling: [handlingTakes * handlingRows.length, handlingStride, handlingLength],
  kitchen: [1, 0, 18.9],
  doors: [doorTakes * doorRows.length, doorStride, doorLength],
  deck: [11, .48, .41],
  cycle: [1, 0, 6.21],
  water: [1, 0, 21.305],
  winter: [1, 0, 28.98],
  fireworks: [1, 0, 34.36],
  cats: [1, 0, 77.885],
}
for (const [file, rows] of Object.entries(actions)) {
  let start = 0
  for (const [kind, [width, count]] of Object.entries(rows)) {
    byAction.set(kind, { file, start, width, count })
    start += width * count
  }
  slots[file] = [1, 0, (start - 60) / 1000]
}

// Replace part of the patter with a heavier bed when a storm arrives.
export const stormRain = { rain: .62, downpour: .8 }

export function walkFoley(read, random = Math.random) {
  // An entry is pending (undefined), failed (null) or a decoded buffer.
  const previous = new Map(), buffers = new Map()
  const recentMusic = new Set()
  function ask(name, recording) {
    if (buffers.has(name)) return
    buffers.set(name, undefined)
    read(name).then(buffer => {
      // A slow download can finish after its cassette has been put away.
      if (recording && !recentMusic.has(name)) {
        buffers.delete(name)
        return
      }
      let minimum = recording ? recording.seconds - .01 : 0
      if (slots[name]) {
        const [count, spacing, length] = slots[name]
        minimum = (count - 1) * spacing + length
      }
      if (buffer.duration < minimum) throw new Error('Incomplete ' + name)
      buffers.set(name, buffer)
    }).catch(error => {
      buffers.set(name, null)
      console.warn('Using fallback sound for', name, error)
    })
  }
  // Keep a short history per sound. Avoid the same crunch on alternate
  // footsteps while still leaving at least half the row to choose from.
  function next(kind, count) {
    const recent = previous.get(kind) ?? []
    let skip = Math.floor(random() * (count - recent.length))
    let take = ((recent.at(-1) ?? -1) + 1) % count
    while (recent.includes(take) || skip-- > 0) take = (take + 1) % count
    recent.push(take)
    if (recent.length > Math.min(3, Math.floor(count / 2))) recent.shift()
    previous.set(kind, recent)
    return take
  }
  function pick(name, kind, row, count) {
    const buffer = buffers.get(name)
    if (!buffer || row < 0) return
    const take = next(kind, count)
    const [, spacing, duration] = slots[name]
    return { buffer, offset: (row * count + take) * spacing, duration }
  }
  return {
    // A late download must never delay a footfall or replay an old strike.
    prepare({ season, weather }) {
      ask(season === 3 ? 'winter' : 'steps')
      if (season === 2) ask('underfoot')
      if (weather === 'thunderstorm') {
        ask('thunder')
        ask('hills')
      }
    },
    prepareFloors() { ask('floors') },
    snow(count) { return next('snow', count) },
    brush() {
      ask('brush')
      return pick('brush', 'brush', 0, brushes)
    },
    puddle() {
      ask('puddle')
      return pick('puddle', 'puddle', 0, contacts) ?? this.contact('wet')
    },
    glide() {
      ask('glide')
      const buffer = buffers.get('glide')
      if (buffer === null) return this.winter('sledIce')
      if (buffer) return { buffer, ...iceLoop }
    },
    hearth() {
      ask('hearth')
      return buffers.get('hearth')
    },
    cycle() {
      ask('cycle')
      return buffers.get('cycle')
    },
    prepareDeck() { ask('deck') },
    prepareMusic(recording) {
      // Each decoded mono recording costs about 9 MiB. Keep the current
      // cassette and the last one, so a swap back is still immediate.
      const { file } = recording
      recentMusic.delete(file)
      recentMusic.add(file)
      if (recentMusic.size > 2) {
        const oldest = recentMusic.values().next().value
        recentMusic.delete(oldest)
        if (buffers.get(oldest)) buffers.delete(oldest)
      }
      ask(file, recording)
    },
    music({ file }) { return buffers.get(file) },
    deck(kind) {
      if (!Object.hasOwn(deckRows, kind)) return
      ask('deck')
      const buffer = buffers.get('deck')
      if (buffer) return { buffer, ...deckTake(kind, next(kind, deckRows[kind][2])) }
    },
    prepareDoors() { ask('doors') },
    prepareWater() { ask('water') },
    door(kind, move = '') {
      const key = kind + move
      return pick('doors', key, doorRows.indexOf(key), doorTakes)
    },
    winter(kind) {
      const buffer = buffers.get('winter')
      if (!buffer || !Object.hasOwn(winterRows, kind)) return
      const count = winterRows[kind][2]
      return { buffer, ...winterTake(kind, count === 1 ? 0 : next(kind, count)) }
    },
    water(kind) {
      if (!waterRows[kind]) return
      ask('water')
      const buffer = buffers.get('water')
      if (buffer) return { buffer, ...waterTake(kind, next(kind, waterRows[kind][2])) }
    },
    prepareMeal() { ask('meal') },
    prepareAngling() { ask('angling') },
    prepareObjects() { ask('objects') },
    prepareToys() { ask('toys') },
    prepareWoodland() { ask('woodland') },
    prepareRoast() { ask('roast') },
    prepareLifting() { ask('lifting') },
    action(kind) {
      const row = byAction.get(kind)
      if (!row) return
      ask(row.file)
      const buffer = buffers.get(row.file)
      if (buffer) return { buffer, ...actionTake(kind, next(kind, row.count)) }
    },
    prepareKitchen() { ask('kitchen') },
    kitchen(kind) {
      if (!Object.hasOwn(kitchenRows, kind)) return
      ask('kitchen')
      const buffer = buffers.get('kitchen')
      if (buffer) return { buffer, ...kitchenTake(kind, next(kind, kitchenRows[kind][2])) }
    },
    prepareHandling() { ask('handling') },
    handling(kind) {
      const row = handlingRows.indexOf(kind)
      if (row < 0) return
      ask('handling')
      return pick('handling', kind, row, handlingTakes)
    },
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
      const row = stepRows.indexOf(kind)
      if (row >= 0) return pick('steps', kind, row, contacts)
      // A footbridge, a train or a friend's step can be the first use of these sounds.
      const floor = floorRows.indexOf(kind)
      const file = floor >= 0 ? 'floors' : 'tracks'
      const slot = floor >= 0 ? floor : trackRows.indexOf(kind)
      if (slot < 0) return
      ask(file)
      return pick(file, kind, slot, contacts)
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
