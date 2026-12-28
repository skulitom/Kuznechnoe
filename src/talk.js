import { CornerDownLeft, MessageCircle, SendHorizontal } from 'lucide'
import { tr } from './language.js'
import { longestWords } from './names.js'
import { nudge } from './nudge.js'
import { eyeHeight } from './walk.js'
import { allowance, onScreen, ownWords, phrases, readingTime, readWords, wayName, whereabouts, writePhrase } from './words.js'
import './talk.css'

// Talking on a walk: a list of ready phrases, a field for one's own words, and what the others say.
const { abs, hypot, max, min } = Math
const patience = 9 // seconds until an unused list goes away
const pause = .7 // seconds between two letters, at the most
const most = 3 // lines at the top
const dark = () => document.body.classList.contains('clean')
const writing = place => /^(INPUT|TEXTAREA|SELECT)$/.test(place.tagName)
// What lies over the view. Nobody can read words behind it.
const panes = '#walkFriend, #talkPanel, #status, #grandmaCaption, nav, #tools, #controls, #joystick, #jump, #belt, #shopDoor, #bottom'

export function talking({ s, modal, hud, icon, sight, others, nameOf, number, tagOf, me, send, sound, letGo, lockMouse, invalidate, connected = () => true, subtitleScale = () => 1, chatCovered = () => false }) {
  const app = hud.parentNode, status = document.getElementById('status')
  // Either '', 'list' or 'field'.
  let open = '', unused = 0, locked = false, deaf = 0
  const allowed = allowance()
  // What each friend has said lately, and the lines at the top.
  const said = new Map()
  let lines = [], here = null

  const button = document.createElement('button')
  button.id = 'talk'
  button.setAttribute('aria-keyshortcuts', 'U')
  button.setAttribute('aria-controls', 'talkPanel')
  const panel = document.createElement('div')
  panel.id = 'talkPanel'
  panel.hidden = true
  panel.innerHTML = '<div></div><form><input enterkeyhint="send" autocomplete="off" spellcheck="false"><button></button></form>'
  const [list, form] = panel.children, [field, go] = form.children
  field.maxLength = longestWords
  hud.append(button, panel)
  const heard = document.createElement('div')
  heard.id = 'heard'
  heard.setAttribute('role', 'log')
  heard.setAttribute('aria-relevant', 'additions')
  app.append(heard)

  // Also when the language changes.
  function mount() {
    button.innerHTML = icon(MessageCircle, 19) + '<kbd aria-hidden="true">U</kbd>'
    button.title = button.ariaLabel = tr('Сказать друзьям', 'Say something')
    list.innerHTML = Array.from(phrases, ([key, words], i) => `<button data-say="${key}"><kbd aria-hidden="true">${i + 1}</kbd>${tr(...words)}</button>`).join('') +
      `<button data-say=""><kbd aria-hidden="true">${icon(CornerDownLeft, 12)}</kbd>${tr('Своими словами', 'My own words')}</button>`
    field.placeholder = field.ariaLabel = tr('Что сказать друзьям?', 'Say something to your friends')
    go.innerHTML = icon(SendHorizontal, 19)
    go.title = go.ariaLabel = tr('Отправить', 'Send')
    show(open)
  }
  function show(what) {
    // Nobody can choose or write in what they do not see.
    if (what && dark()) {
      document.body.classList.remove('clean')
      invalidate()
    }
    open = what
    unused = 0
    panel.hidden = !open
    list.hidden = open !== 'list'
    form.hidden = open !== 'field'
    button.setAttribute('aria-expanded', String(!!open))
    place()
  }
  function close() {
    if (!open) return
    show('')
    // Space jumps again, and does not press a button once more.
    if (hud.contains(document.activeElement)) document.activeElement.blur()
  }
  function type() {
    show('field')
    // Whoever was running stops, because the field takes the key that is let go.
    letGo()
    locked = !!document.pointerLockElement
    field.focus({ preventScroll: true })
  }
  function say(text) {
    // While everybody waits for the host, friends stand there but hear nothing.
    // Nor does anybody listen to more than they can take in. The words stay, and shake their head.
    if (!connected() || !allowed(performance.now())) {
      nudge(open === 'field' ? form : panel)
      return false
    }
    send(text)
    add({ slot: me(), words: readWords(text), left: 2.2 })
    return true
  }
  const phrase = key => say(writePhrase(key)) && close()

  button.onclick = () => {
    if (open) return close()
    show('list')
    button.blur()
  }
  list.onclick = e => {
    const chosen = e.target.closest('button')?.dataset.say
    if (chosen === '') type()
    else if (chosen) phrase(chosen)
  }
  // The send button does not take the focus, or the keyboard of a phone would go down first.
  go.onmousedown = e => e.preventDefault()
  form.onsubmit = e => {
    e.preventDefault()
    const words = ownWords(field.value)
    if (words && !say(words)) return
    field.value = ''
    close()
  }
  field.onkeydown = e => {
    // No key of the game works while somebody is writing.
    e.stopPropagation()
    if (e.isComposing) return
    if (e.key === 'Enter' && e.repeat) e.preventDefault()
    if (e.key !== 'Escape') return
    e.preventDefault()
    close()
  }
  // The keyboard of the phone was put away. What is written stays for the next time.
  field.onblur = () => setTimeout(() => open === 'field' && document.hasFocus() && document.activeElement !== field && close(), 250)
  // Escape also lets go of the mouse, and the page hears of nothing else.
  document.addEventListener('pointerlockchange', () => {
    if (open !== 'field' || !locked || document.pointerLockElement) return
    locked = false
    if (!document.hasFocus()) return
    close()
    lockMouse()
  })
  // Whoever is writing when the last friend leaves goes on for a moment, and that must not move the game.
  window.addEventListener('keydown', e => {
    if (deaf <= 0 || writing(e.target)) return
    if (!e.repeat) deaf = pause
    e.preventDefault()
    e.stopImmediatePropagation()
  }, true)
  // A press on the view only puts the field away.
  window.addEventListener('pointerdown', e => {
    if (open !== 'field' || e.target.tagName !== 'CANVAS') return
    close()
    if (e.pointerType === 'mouse' && !document.pointerLockElement) return
    e.preventDefault()
    e.stopPropagation()
  }, true)

  // The lines hang right below whatever the game itself says, and clear of the friends' numbers and the list.
  function place() {
    // On a phone a friend's call can fill the same space as a subtitle.
    // Give it priority there. Speech over a head already has a clear spot.
    const reading = s.mode === 'walk' && (!!open || lines.some(line => !line.over)) &&
      (innerHeight <= 640 || innerWidth <= 600 && innerHeight <= 820)
    app.classList.toggle('readingChat', reading)
    if (!lines.length) return
    const { left } = heard.getBoundingClientRect()
    const friends = hud.getBoundingClientRect()
    let y = reading ? friends.bottom + 6 : status.hidden ? parseFloat(getComputedStyle(status).top) || 0 : status.getBoundingClientRect().bottom + 6
    for (const { right, bottom } of [friends, panel.getBoundingClientRect()]) if (right > left && bottom > y) y = bottom + 6
    heard.style.setProperty('--under', y + 'px')
  }
  const moved = new MutationObserver(place)
  moved.observe(status, { attributes: true, childList: true })
  moved.observe(app, { attributes: true, attributeFilter: ['class', 'data-mode'] })
  window.addEventListener('resize', place)

  // Nobody learns where somebody hides, and who hides is not told where the others are.
  function wayTo(slot) {
    const p = others.find(o => o.slot === slot)
    return p && here && !p.hid && !s.hid ? whereabouts(here, s.yaw, p) : ''
  }
  function add({ slot, words, left }) {
    // Whoever calls the same thing again is not shown twice.
    lines = lines.filter(line => line.slot !== slot || line.words !== words || line.node.remove())
    const node = document.createElement('p'), [who, where, what] = ['b', 'span', 'q'].map(tag => document.createElement(tag)), way = wayTo(slot)
    node.innerHTML = number(slot)
    node.firstChild.ariaHidden = 'true'
    // Names and words of others only ever come in as text.
    who.textContent = slot === me() ? tr('Вы', 'You') : nameOf(slot)
    where.textContent = way && wayName(way)
    what.textContent = words
    node.append(who, ' ', where, ' ', what)
    lines.push({ slot, words, node, where, left, way, over: false })
    heard.append(node)
    // A page in the background clears nothing away.
    while (lines.length > 3 * most) lines.shift().node.remove()
    place()
  }
  function receive(text, slot) {
    const words = readWords(text), p = others.find(o => o.slot === slot)
    if (!p || !words) return
    const friend = said.get(slot) ?? { words: [], over: false, other: 0, clear: false, lift: 0 }
    friend.words = [...friend.words.filter(w => w.words !== words).slice(-1), { words, left: readingTime(words) }]
    // How much room new words take is known once they are drawn, so they are looked at twice.
    Object.assign(friend, { fresh: 2, asked: 0, aside: false })
    said.set(slot, friend)
    add({ slot, words, left: readingTime(words) })
    // From where they are, or from nowhere if they hide. Even far away it is heard.
    const near = p.hid ? 0 : min(1, 6 / max(.1, hypot(p.x - s.x, p.z - s.z)))
    sound({ x: s.x + (p.x - s.x) * near, z: s.z + (p.z - s.z) * near })
    invalidate()
  }
  // Whether the buttons, or what somebody else says, lie over the words of a friend.
  function covered(slot, x, y, { width, height }) {
    const hits = pane => {
      const { left, right, top, bottom } = pane.getBoundingClientRect()
      // The empty rim may go under.
      return right > left && left < x + width / 2 - 10 && right > x - width / 2 + 10 && top < y && bottom > y - height
    }
    return [...app.querySelectorAll(panes)].some(hits) || lines.some(line => line.slot !== slot && !line.over) && hits(heard)
  }
  // A depth check can take several frames. Keep the last answer while it
  // travels, and discard it if the friend has left or the words expired.
  function check(slot, friend, look, far) {
    const { distance } = sight(look)
    function finish(depth) {
      if (said.get(slot) !== friend) return
      friend.pending = false
      friend.asked = .6
      friend.clear = depth != null && depth > far - max(.6, .05 * far)
    }
    if (!distance?.then) return finish(distance)
    friend.pending = true
    distance.then(finish, () => finish(null))
  }
  // Whether the words can be read over the friend's own head.
  function overhead(p, friend, dt, feet) {
    if (!feet || p.hid || s.hid || friend.aside || dark()) return false
    const { at, face, size } = tagOf(p.slot), eye = { ...feet, y: feet.y + eyeHeight(s) }
    const far = hypot(face.x - eye.x, face.y - eye.y, face.z - eye.z), top = onScreen(eye, s, innerWidth, innerHeight, at), look = onScreen(eye, s, innerWidth, innerHeight, face)
    Object.assign(friend, { top, far })
    if (!top || !look || far > (s.weather === 'mist' ? 70 : 150)) return false
    if (top.x < size.width / 2 + 4 || top.x > innerWidth - size.width / 2 - 4 || top.y < size.height + 4) return false
    // The two layout checks for a new line share a single depth check.
    const due = !friend.pending && (friend.asked -= dt) < 0
    if (due) check(p.slot, friend, look, far)
    if (!friend.clear) return false
    if (friend.fresh || due) {
      if (friend.fresh) friend.fresh--
      // Once there was no room for them, words stay at the top, or one would have to look for them again.
      const y = top.y - friend.lift
      if (!friend.fresh) friend.aside ||= y < size.height + 4 || covered(p.slot, top.x, y, size)
    }
    return !friend.aside
  }

  // When friends stand together, the words of the nearest hang lowest and the others above them.
  function stack() {
    const taken = []
    for (const [slot, friend] of [...said].filter(([, f]) => f.over && f.top).sort((a, b) => a[1].far - b[1].far)) {
      const tag = tagOf(slot), { width, height } = tag.size, { top } = friend
      let y = top.y
      for (const other of taken) if (abs(other.x - top.x) < (other.width + width) / 2 + 5 && y > other.y - other.height - 5 && y - height < other.y + 5) y = other.y - other.height - 5
      tag.raise(friend.lift = top.y - y)
      taken.push({ x: top.x, y, width, height })
      taken.sort((a, b) => b.y - a.y)
    }
  }
  function step(dt, feet) {
    here = feet
    // A page in the background waits with everything that has been said.
    if (document.hidden) return
    deaf -= dt
    if (open && (s.mode !== 'walk' || !others.length || dark())) {
      if (open === 'field') deaf = pause
      close()
    }
    if (open === 'list' && (unused += dt) > patience) close()
    // Nothing is missed while a page covers the view.
    if (!lines.length && !said.size) return
    const age = modal.open || dark() || chatCovered() ? 0 : dt / subtitleScale()
    for (const [slot, friend] of said) {
      const p = others.find(o => o.slot === slot)
      for (const word of friend.words) word.left -= age
      if (friend.words.some(w => w.left <= 0)) friend.words = friend.words.filter(w => w.left > 0)
      if (p && friend.words.length) {
        // It takes a moment to change places, so nothing flickers while one looks around.
        const over = overhead(p, friend, dt, feet)
        friend.other = over === friend.over ? 0 : friend.other + dt
        if (friend.other > (friend.shown ? .3 : 0)) {
          friend.over = over
          friend.other = 0
        }
        friend.shown = !friend.fresh
      }
      tagOf(slot).say(p && friend.over ? friend.words.map(w => w.words) : [])
      if (!p || !friend.words.length) said.delete(slot)
    }
    if (said.size) stack()
    let news = false
    for (const line of lines) {
      line.left -= age
      const way = wayTo(line.slot), over = !!said.get(line.slot)?.over
      if (line.way !== way) line.where.textContent = (line.way = way) && wayName(way)
      if (line.over === over) continue
      line.node.classList.toggle('over', line.over = over)
      news = true
    }
    // Words that hang over a head take no room at the top.
    if (lines.length > most) for (const line of lines.filter(line => !line.over).slice(0, -most)) line.left = -1
    if (lines.some(line => line.left < 0)) {
      lines = lines.filter(line => line.left >= 0 || line.node.remove())
      news = true
    }
    if (news) place()
  }

  return {
    mount, receive, step,
    get typing() { return open === 'field' },
    // Returns whether the key was meant for this.
    key(e, k) {
      if (!others.length || e.ctrlKey || writing(e.target)) return false
      if (k === 'u') {
        if (!e.repeat) open ? close() : show('list')
        return true
      }
      if (k === 'enter') {
        // It presses the button that has the focus.
        if (e.target.closest?.('button, a, summary')) return false
        if (!e.repeat) type()
        return true
      }
      if (open !== 'list') return false
      if (k === 'escape' && !document.pointerLockElement) {
        close()
        return true
      }
      const i = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1], chosen = [...phrases.keys()][i - 1]
      if (!i) return false
      if (chosen && !e.repeat) phrase(chosen)
      return true
    },
    state: () => ({ open, lines: lines.map(({ node, slot, way }) => ({ slot, way, text: node.textContent, over: node.classList.contains('over') })) }),
  }
}
