// A connection to a friend that outlives the road it takes. Every message has
// a number, and the other side says how far it has got. When play moves from a
// direct link to a server, or back, whatever was still on its way is sent
// again and anything that arrives twice is dropped, so nothing is lost or
// doubled.
//
// It has the few parts of a PeerJS connection that the walk uses.
export class Emitter {
  #heard = new Map()
  on(name, then) {
    this.#heard.set(name, [...this.#heard.get(name) ?? [], then])
    return this
  }
  emit(name, ...news) {
    for (const then of this.#heard.get(name) ?? []) then(...news)
  }
}

const most = 4000
// Your own feet, or a friend's that the host passes on. Only the newest matters.
const feet = text => text[0] === '{' ? 'own' : /^from \d \{/.test(text) && text.slice(0, 6)
const whole = n => Number.isInteger(n) && n >= 0

export class LastingLink extends Emitter {
  serialization = 'raw'
  lasting = true
  // How long a silent friend keeps their place.
  patience = 75000
  open = false
  closed = false
  road = null
  stalled = false
  heard = Date.now()
  // How many times the guest has changed roads.
  turn = 0
  // Which build of the page the friend has open.
  page = ''
  #waiting = []
  #quickSince = new Map()
  #bytes = 0
  #sent = []
  #last = 0
  #again = 0
  #got = 0
  #early = new Map()
  #owes = 0
  #way
  constructor(id, metadata, speed = 1) {
    super()
    Object.assign(this, { id, metadata, speed })
    const link = this
    this.dataChannel = {
      get bufferedAmount() { return link.plain ? link.plain.dataChannel?.bufferedAmount ?? 0 : link.silent ? Infinity : link.#bytes + (link.road.backlog ?? 0) },
    }
  }
  get got() { return this.#got }
  get silent() { return !this.plain && (!this.road || (Date.now() - this.heard) * this.speed > 4500) }
  get way() { return this.silent ? 'searching' : this.plain ? 'direct' : this.road.kind }
  // Older pages send bare messages over a direct link and know nothing else.
  speakPlainly(conn) {
    Object.assign(this, { plain: conn, old: true, lasting: false, patience: 35000 })
  }
  send(text) {
    if (this.closed) return
    if (this.plain) return void (this.plain.open && this.plain.send(text))
    // A newer step replaces one that has not left yet, unless something that
    // was done in between depends on it.
    const whose = feet(text)
    if (whose) this.#quickSince.delete(whose)
    for (let i = this.#waiting.length - 1; whose && i >= 0; i--) {
      const other = feet(this.#waiting[i])
      if (!other) break
      if (other === whose) {
        this.#bytes -= this.#waiting.splice(i, 1)[0].length
        break
      }
    }
    this.#waiting.push(text)
    this.#bytes += text.length
    if (this.#waiting.length + this.#sent.length > most) return this.close()
    this.road?.wake(this)
  }
  // A step that may get lost, past everything else. Says whether this road can do that.
  hurry(text) {
    if (this.closed || !this.road?.hurry) return false
    // One channel can go quiet while the other is fine. On long runs,
    // route one current pose per walker through the ordered channel.
    // Returning false lets the caller send the full step in its place.
    const whose = feet(text), now = Date.now()
    const since = this.#quickSince.get(whose)
    if (since !== undefined && now - since >= 600) return false
    if (!this.road.hurry(text, this.stalled)) return false
    if (whose && since === undefined) this.#quickSince.set(whose, now)
    return true
  }
  // What should travel next, or nothing.
  take(limit = 6000) {
    const now = Date.now(), m = []
    let s, size = 0
    for (; this.#again < this.#sent.length && size < limit; this.#again++) {
      const old = this.#sent[this.#again]
      s ??= old.s
      old.at = now
      m.push(old.text)
      size += old.text.length
    }
    while (this.#again === this.#sent.length && this.#waiting.length && size < limit) {
      const text = this.#waiting.shift()
      this.#bytes -= text.length
      this.#sent.push({ s: ++this.#last, text, at: now })
      this.#again++
      s ??= this.#last
      m.push(text)
      size += text.length
    }
    if (!m.length && !this.#owes) return null
    this.#owes = 0
    const again = this.#gap(now) ? 1 : undefined
    if (again) this.missed = now
    return { a: this.#got, n: this.turn, s: s ?? 0, m, again }
  }
  // Every road keeps the order, so a gap means that something was lost.
  #gap(now) { return this.#early.size && (now - (this.missed ?? 0)) * this.speed > 500 }
  // What a guest has to say before anybody has answered. It goes along with every greeting.
  ahead() {
    this.#again = 0
    const { s, m } = this.take() ?? {}
    return { s, m }
  }
  get more() { return this.#waiting.length > 0 || this.#again < this.#sent.length }
  // `here` unless it came by another road, which says nothing about this one.
  hear({ a, s, m, again }, here = true) {
    if (this.closed) return
    if (here) this.heard = Date.now()
    if (whole(a)) while (this.#sent.length && this.#sent[0].s <= a) {
      this.stalled = false
      this.#sent.shift()
      this.#again = Math.max(0, this.#again - 1)
    }
    if (again) this.resend()
    if (Array.isArray(m) && m.length && whole(s)) {
      this.#owes ||= Date.now()
      m.forEach((text, i) => {
        if (typeof text === 'string' && s + i > this.#got && s + i <= this.#got + most) this.#early.set(s + i, text)
      })
      while (this.#early.has(this.#got + 1)) {
        const text = this.#early.get(++this.#got)
        this.#early.delete(this.#got)
        this.emit('data', text)
        if (this.closed) return
      }
      const now = Date.now()
      // The next parcel says what is missing. A call of its own could be one
      // too many for the server, which would then lose more. And the timer of a
      // hidden page may be too late to confirm it.
      if (this.#gap(now) || (this.#owes && (now - this.#owes) * this.speed > 1000)) this.road?.wake(this)
    }
    this.noticed()
  }
  // Reply at once to somebody who asks whether anyone is there.
  answer() {
    this.#owes ||= 1
    this.road?.wake(this, true)
  }
  travel(road) {
    if (this.closed || this.road === road) return
    const old = this.road
    this.road = road
    this.#quickSince.clear()
    this.stalled = false
    this.#rewind()
    old?.left?.(this)
    // Say so even if there is nothing to say.
    if (road) this.answer()
    this.noticed()
  }
  // Everything unconfirmed goes out again, but a step that a newer one has
  // overtaken only as an empty word, which keeps the count.
  #rewind() {
    this.#again = 0
    const newer = new Set()
    for (const old of [...this.#sent].reverse()) {
      const whose = feet(old.text)
      if (newer.has(whose)) old.text = ''
      else if (whose) newer.add(whose)
      else if (old.text) newer.clear()
    }
  }
  resend() {
    this.#rewind()
    this.answer()
  }
  tick(now) {
    if (this.closed || this.plain) return
    const { road, speed } = this
    if (road) {
      if (this.#owes && (now - this.#owes) * speed > (road.kind === 'direct' ? 700 : 350)) road.wake(this)
      // A direct link should bring everything, but does not after some cuts.
      if (!this.silent && this.#again === this.#sent.length && this.#sent.length && (now - this.#sent[0].at) * speed > (road.kind === 'direct' ? 3000 : 1500)) {
        if (road.kind === 'direct') this.stalled = true
        this.resend()
      }
      if ((now - Math.max(this.heard, this.asked ?? 0)) * speed > 2300) {
        this.asked = now
        road.ask(this)
      }
    }
    this.noticed()
  }
  noticed() {
    const { way } = this
    if (way === this.#way) return
    this.#way = way
    this.emit('way', way)
  }
  begin() {
    if (this.open || this.closed) return
    this.open = true
    this.emit('open')
  }
  // `told` when the other side already knows.
  close(told = false) {
    if (this.closed) return
    const { road } = this
    if (!told) road?.end?.(this)
    this.closed = true
    this.open = false
    this.road = null
    road?.left?.(this)
    this.plain?.close()
    this.emit('ended')
    this.emit('close')
  }
}
