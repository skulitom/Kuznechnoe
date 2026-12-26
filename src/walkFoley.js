// One mono file, six contacts per row. The last 70 ms in every slot
// is a guard against codec padding and a neighbouring shoe attack.
export const stepRows = ['asphalt', 'gravel', 'earth', 'grass', 'litter', 'wet']
export const contacts = 6, stride = .48, contactLength = .41

// Replace part of the patter with a heavier bed when a storm arrives.
export const stormRain = { rain: .62, downpour: .8 }

// Each surface remembers its last take even when crossing a verge and
// coming straight back. Splash selection is independent of the dry foot.
export function walkFoley(read, random = Math.random) {
  // An entry is pending (undefined), failed (null) or a decoded buffer.
  const previous = new Map(), buffers = new Map()
  function ask(name) {
    if (buffers.has(name)) return
    buffers.set(name, undefined)
    read(name).then(buffer => {
      if (name === 'steps' && buffer.duration < (stepRows.length * contacts - 1) * stride + contactLength)
        throw new Error('Incomplete footsteps')
      buffers.set(name, buffer)
    }).catch(error => {
      buffers.set(name, null)
      console.warn('Using synthesized sound for', name, error)
    })
  }
  return {
    // A late download must never delay a footfall or replay an old strike.
    prepare({ season, weather }) {
      if (season !== 3) ask('steps')
      if (weather === 'thunderstorm') {
        ask('thunder')
        ask('hills')
      }
    },
    retryMissing() {
      for (const [name, buffer] of buffers) if (buffer === null) buffers.delete(name)
    },
    contact(surface) {
      const buffer = buffers.get('steps')
      if (!buffer) return
      const name = surface === 'leaves' ? 'litter' : surface
      const row = stepRows.indexOf(name)
      if (row < 0) return
      const old = previous.get(row)
      const take = old == null ? Math.floor(random() * contacts)
        : (old + 1 + Math.floor(random() * (contacts - 1))) % contacts
      previous.set(row, take)
      return { buffer, offset: (row * contacts + take) * stride, duration: contactLength }
    },
    thunder(distance, seed) {
      // The same bolt can crack overhead for one walker and roll across
      // the lake for another. Vary the transition with the shared seed.
      return buffers.get(distance < 740 + seed % 360 ? 'thunder' : 'hills')
    },
  }
}
