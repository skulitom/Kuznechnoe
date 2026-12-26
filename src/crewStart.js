// The host counts votes by seat. Only the host can release a waiting room.
// A guest waits for a first snapshot even when joining a walk in progress.
export function crewStart({ log, mask, self, present, leads, tell, ask, changed, begin }) {
  let waiting = 0, ready = 0, pending = false, unsent = false, retry = 0
  const row = () => 'state ' + waiting + ' ' + ready + ' ' + log.bits
  const voted = slot => !!(ready & (1 << slot))
  function publish(check = false) {
    const slots = [self(), ...present()]
    const start = check && waiting && slots.length >= waiting && slots.every(voted)
    if (start) waiting = ready = 0
    tell(row())
    if (start) begin()
    else changed()
  }
  function vote(slot, yes) {
    if (!waiting || voted(slot) === yes) return false
    ready ^= 1 << slot
    publish(yes)
    return true
  }
  // The walk can queue a message while the host is busy. A snapshot
  // containing our discoveries is the acknowledgement.
  function flush(dt = 0) {
    if (!unsent || pending || waiting || leads() || (retry -= dt) > 0) return
    retry = 2
    ask('find ' + log.bits)
  }
  return {
    get waiting() { return pending ? 1 : waiting },
    get ready() { return ready },
    row, voted, flush,
    reset() {
      waiting = ready = 0
      pending = unsent = false
    },
    host(size = 2) {
      waiting = size
      ready = 0
      pending = unsent = false
    },
    join() { pending = true },
    size(n) {
      if (!leads() || !waiting || ![2, 3, 4].includes(n) || n === waiting) return
      waiting = n
      // Changing the plan always needs a fresh confirmation from the host.
      ready &= ~(1 << self())
      publish()
    },
    toggle() {
      if (pending || !waiting) return
      const yes = !voted(self())
      if (leads()) vote(self(), yes)
      else ask('ready ' + Number(yes))
    },
    left(slot) {
      if (!leads() || !waiting) return
      ready &= ~(1 << slot)
      publish(true)
    },
    discover(bits) {
      if (pending || waiting || !log.add(bits)) return
      if (leads()) publish()
      else {
        unsent = true
        retry = 0
        flush()
      }
    },
    requested(text, slot) {
      if (!leads() || !present().includes(slot)) return false
      if (/^ready [01]$/.test(text)) return vote(slot, text === 'ready 1')
      if (waiting || !/^find \d{1,10}$/.test(text)) return false
      const bits = Number(text.slice(5))
      if (!log.validSnapshot(bits) || !log.add(bits)) return false
      publish()
      return true
    },
    match(text) {
      const state = /^state ([0234]) (\d{1,2}) (\d{1,10})$/.exec(text)
      if (leads() || !state) return false
      const [, size, votes, bits] = state.map(Number)
      if (votes > 15 || (!size && votes) || ((bits & mask) >>> 0) !== bits || !log.validSnapshot(bits)) return false
      const was = pending || waiting
      pending = false
      waiting = size
      ready = votes
      log.add(bits)
      unsent = log.bits !== bits
      if (was) retry = 0
      flush()
      if (was && !waiting) begin()
      else changed()
      return true
    },
  }
}
