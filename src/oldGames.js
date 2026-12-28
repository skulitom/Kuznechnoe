import { longRoad, roofTops } from './gameRoads.js'
import { rooms, screen } from './gameRooms.js'
import { squads, tile, across, down } from './gameSquads.js'
import { make } from './desktopIcons.js'
import { gameGuide } from './gameGuide.js'
import { tr } from './language.js'

// The games that everybody had on such a computer. The names are those of the
// real ones; what plays here is drawn and written for this town. The module
// runs soon after the walk has begun (pageVersion.js), and the language of the
// page can change after that, so a game looks up its words when it starts.
export const games = (arrows = tr('Стрелки или WASD', 'Arrows or WASD')) => ({
  half: { make: () => rooms('lab'), act: tr('Удар', 'Swing'), help: tr(`${arrows}: идти и поворачиваться. Пробел или щелчок: ударить монтировкой. Разбивайте ящики, соберите 4 батареи и дойдите до лифта с полосатым верхом.`, `${arrows}: walk and turn. Space or a click: swing the crowbar. Break the crates, collect 4 batteries and reach the lift with the striped top.`) },
  half2: { make: () => rooms('town'), act: tr('Бросить', 'Throw'), second: tr('Взять', 'Pull in'), help: tr(`${arrows}: идти и поворачиваться. E или правая кнопка: притянуть бочку. Пробел или щелчок: бросить её. Уберите с улиц всех прыгунов и выходите через ворота.`, `${arrows}: walk and turn. E or the right button: pull a barrel in. Space or a click: throw it. Clear the streets of hoppers and leave by the gate.`) },
  gta2: { make: roofTops, act: tr('Сесть / выйти', 'Get in / out'), help: tr(`${arrows}: идти или ехать. Пробел или E: сесть в машину или выйти. Зелёный круг: звонит телефон. Жёлтый: туда нужно успеть. Выполните 5 поручений.`, `${arrows}: walk or drive. Space or E: get in or out of a car. The green ring: a phone is ringing. The yellow one: be there in time. Do 5 errands.`) },
  andreas: { make: longRoad, act: tr('Прыжок', 'Hop'), help: tr(`${arrows}: крутить педали, тормозить и поворачивать. Пробел: прыжок. Проедьте через город, лес и пустыню к берегу, пока не село солнце.`, `${arrows}: pedal, brake and steer. Space: hop. Ride through the city, the woods and the desert to the shore before the sun goes down.`) },
  hammer: { make: squads, field: [across * tile, down * tile], act: tr('Сюда', 'Go'), second: tr('Другой отряд', 'Next squad'), help: tr('Щёлкните отряд, потом место, куда ему идти. Без мыши: стрелки, пробел и E, отряды 1–4. Стойте у маяков: они приносят очки. Раненый отряд лечится у своей базы.', 'Click a squad, then the place where it should go. Without a mouse: arrows, space and E, squads 1–4. Stand by the beacons: they bring points. A hurt squad heals at its base.') },
})

const keys = {
  ArrowLeft: ['x', -1], KeyA: ['x', -1], ArrowRight: ['x', 1], KeyD: ['x', 1], ArrowUp: ['y', 1], KeyW: ['y', 1], ArrowDown: ['y', -1], KeyS: ['y', -1],
}
// Which way the held keys and the finger point, and what has been pressed since the last look.
export function controls() {
  const down = new Set(), stick = { x: 0, y: 0 }
  const travel = 45, tapRadius = travel / 4
  let act = false, second = false, choose, finger
  function releaseStick() {
    finger = undefined
    stick.x = stick.y = 0
  }
  function captured() {
    if (finger && !finger.canvas.hasPointerCapture(finger.id)) releaseStick()
    return finger
  }
  return {
    down, stick,
    press(code) {
      if (keys[code]) return !!down.add(code)
      if (code === 'Space' || code === 'Enter') act = true
      else if (code === 'KeyE' || code === 'ShiftLeft') second = true
      else if (/^Digit[1-4]$/.test(code)) choose = +code[5] - 1
      else return false
      return true
    },
    act() { act = true },
    second() { second = true },
    release: code => down.delete(code),
    // A finger that slides is a stick. A short, completed tap presses.
    touch(e) {
      if (captured()) return
      const canvas = e.currentTarget
      canvas.setPointerCapture(e.pointerId)
      finger = { canvas, id: e.pointerId, x: e.clientX, y: e.clientY, began: e.timeStamp, slid: false }
    },
    slide(e) {
      if (captured()?.id !== e.pointerId) return
      const dx = e.clientX - finger.x, dy = finger.y - e.clientY
      finger.slid ||= Math.hypot(dx, dy) > tapRadius
      if (finger.slid) {
        stick.x = Math.max(-1, Math.min(1, dx / travel))
        stick.y = Math.max(-1, Math.min(1, dy / travel))
      }
    },
    lift(e) {
      if (captured()?.id !== e.pointerId) return
      if (e.type === 'pointerup' && !finger.slid && e.timeStamp - finger.began < 350 &&
          Math.hypot(e.clientX - finger.x, e.clientY - finger.y) <= tapRadius) act = true
      releaseStick()
    },
    clear() {
      down.clear()
      releaseStick()
      act = second = false
      choose = undefined
    },
    read() {
      captured()
      const sum = axis => Math.max(-1, Math.min(1, stick[axis] + [...down].reduce((n, code) => n + (keys[code][0] === axis ? keys[code][1] : 0), 0)))
      const now = { x: sum('x'), y: sum('y'), act, second, choose }
      act = second = false
      choose = undefined
      return now
    },
  }
}

const slice = 1 / 60
export function play(os, id, name) {
  const { make: begin, field = [screen.wide, screen.tall], act, second, help } = games()[id], [wide, tall] = field
  const w = os.open({ id, name, icon: id, width: 494, height: 392 })
  if (w.old) return
  const canvas = make('canvas', 'pcScreen'), row = make('div', 'pcPlay'), line = make('output'), hold = make('div', 'pcHold'), g = canvas.getContext('2d'), input = controls()
  let game = begin(), last = 0, spare = 0, frame, told, over = false
  canvas.width = wide
  canvas.height = tall
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', name)
  const again = () => {
    game = begin()
    over = false
    input.clear()
    wake()
    canvas.focus({ preventScroll: true })
  }
  const explain = () => {
    const diagram = make('div', 'pcGameGuide')
    diagram.innerHTML = gameGuide(id)
    return os.ask({ title: name, icon: id, text: help, diagram, quiet: true }).then(() => canvas.focus({ preventScroll: true }))
  }
  os.menubar(w, [[tr('Игра', 'Game'), () => [
    [tr('Новая игра', 'New game'), again],
    [tr('Как играть', 'How to play'), explain],
    null,
    [tr('О программе', 'About'), () => os.ask({ title: name, icon: id, quiet: true,
      text: tr('Маленькая игра на память о настоящей. Всё в ней нарисовано заново для этого городка, а название принадлежит создателям настоящей игры.', 'A small game in memory of the real one. Everything in it was drawn anew for this town, and the name belongs to the makers of the real game.') })],
    null,
    [tr('Выход', 'Exit'), () => w.close()],
  ]]])
  function button(label, press) {
    const b = make('button', 'pcButton', label)
    function push(e) {
      e.preventDefault()
      press()
      canvas.focus({ preventScroll: true })
    }
    b.onpointerdown = push
    b.onclick = e => { if (!e.detail) push(e) }
    row.append(b)
  }
  row.append(line)
  if (second) button(second, input.second)
  button(act, input.act)
  hold.append(canvas)
  w.body.append(hold, row)

  // It runs while its window can be seen and is in front, and waits otherwise.
  const seen = () => canvas.isConnected && !w.small && w.frame.classList.contains('front')
  async function finish() {
    over = true
    const { state, score } = game, won = state === 'won', best = won && files(id, score)
    const text = !won ? tr('Не вышло. Ещё раз?', 'No luck. Once more?') : id === 'gta2' ? tr('Все поручения выполнены: $ ', 'All the errands are done: $ ') + score + tr('. Ещё раз?', '. Once more?')
      : tr('Получилось! Секунд: ', 'You made it! Seconds: ') + score + (best ? tr(', это лучшее время', ', the best time yet') : '') + tr('. Ещё раз?', '. Once more?')
    const answer = await os.ask({ title: name, icon: id, text, buttons: [['yes', tr('Да', 'Yes')], ['no', tr('Нет', 'No')]], quiet: !won })
    if (answer === 'yes') again()
  }
  const files = (level, score) => level !== 'gta2' && score > 0 && os.files.record(level, score)
  function run(now) {
    frame = 0
    if (!seen()) return input.clear()
    // A slow or sleeping page never plays more than a tenth of a second at once.
    spare += Math.min(0.1, last ? (now - last) / 1000 : 0)
    last = now
    while (spare >= slice) {
      spare -= slice
      if (game.state === 'play') game.step(slice, input.read())
    }
    game.draw(g)
    const words = game.status()
    if (words !== told) line.textContent = told = words
    if (game.state === 'play') frame = requestAnimationFrame(run)
    else if (!over) finish()
  }
  function wake() {
    if (frame || !seen()) return
    last = 0
    frame = requestAnimationFrame(run)
  }
  w.wake = wake
  w.closed = () => cancelAnimationFrame(frame)

  canvas.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.repeat ? keys[e.code] || e.code === 'Space' : input.press(e.code)) e.preventDefault()
  }
  canvas.onkeyup = e => input.release(e.code)
  canvas.onblur = input.clear
  canvas.oncontextmenu = e => {
    e.preventDefault()
    e.stopPropagation()
  }
  canvas.onpointerdown = e => {
    canvas.focus({ preventScroll: true })
    e.preventDefault()
    if (game.press) {
      // The picture stands in the middle of its place, with black on two sides.
      const box = canvas.getBoundingClientRect(), k = Math.min(box.width / wide, box.height / tall)
      return e.button ? input.second() : game.press((e.clientX - box.left - (box.width - wide * k) / 2) / k, (e.clientY - box.top - (box.height - tall * k) / 2) / k)
    }
    if (e.pointerType === 'mouse') return e.button ? input.second() : input.act()
    input.touch(e)
  }
  canvas.onpointermove = input.slide
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = input.lift
  w.sketch = (to, x, y, a, b, rect) => {
    rect('#000', x, y + 20, a, b - 52)
    const high = Math.min(b - 56, (a - 8) * tall / wide), wide2 = high * wide / tall
    to.drawImage(canvas, x + (a - wide2) / 2, y + 22 + (b - 56 - high) / 2, wide2, high)
  }
  w.play = { get state() { return game.state }, get status() { return game.status() } }
  game.draw(g)
  canvas.focus({ preventScroll: true })
  wake()
  if (!os.files.best('seen ' + id)) {
    os.files.record('seen ' + id, 1)
    explain()
  }
}
