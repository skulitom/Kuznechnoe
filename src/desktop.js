import './desktop.css'
import { software } from './desktopApps.js'
import { fileStore } from './desktopFiles.js'
import { image, make, picture } from './desktopIcons.js'
import { cover, meadow, within } from './desktopView.js'
import { english, tr } from './language.js'
import { pointerDrag } from './pointerDrag.js'
import { oldNames, screens } from './screenPlan.js'
import { storyDate } from './storyClock.js'

// The computer in the study. A small system of its own in the manner of the
// early 2000s: windows, a start menu, a few programs. It lives in one element
// that moves in and out of the dialog, so everything stays open in between.
const { max, min, round } = Math
const bar = 30

export function desktop({ sound, hearing, toggleSound, leave, changed, reduced, powered = () => true, watch: townClock, printPage }) {
  const root = make('div', 'pc'), desk = make('div', 'pcDesk'), sky = make('canvas', 'pcSky'), icons = make('div', 'pcIcons')
  const taskbar = make('div', 'pcBar'), start = make('button', 'pcStart'), tasks = make('div', 'pcTasks'), tray = make('div', 'pcTray')
  const clock = make('time'), speaker = make('button', 'pcSpeaker'), curtain = make('div', 'pcCurtain')
  const files = fileStore(), windows = [], images = new Map(), timers = new Set()
  let state = 'off', scale = 1, wide = 800, tall = 640, order = 10, launcher, popup, asking, question, pointer = 'mouse', used = false
  root.lang = english ? 'en' : 'ru'
  sky.width = 1280
  sky.height = 1024
  start.append(image('logo', 20), make('span', '', tr('пуск', 'start')))
  start.setAttribute('aria-haspopup', 'menu')
  tray.append(speaker, clock)
  taskbar.append(start, tasks, tray)
  desk.append(sky, icons)
  root.append(desk, taskbar, curtain)

  const later = (ms, act) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      act()
    }, reduced ? min(ms, 300) : ms)
    timers.add(timer)
  }
  function tell() {
    if (!root.isConnected) changed()
  }
  // Pixels of the page to pixels of this screen.
  function spot({ clientX, clientY }) {
    const { left, top } = root.getBoundingClientRect()
    return [(clientX - left) / scale, (clientY - top) / scale]
  }
  function under(node) {
    const { left, bottom } = node.getBoundingClientRect()
    return spot({ clientX: left, clientY: bottom })
  }

  // Windows.
  const shown = () => windows.filter(w => !w.small)
  const front = () => shown().reduce((a, b) => (a && a.order > b.order ? a : b), null)
  function place(w) {
    if (w.full) return
    w.wide = min(w.wide, wide)
    w.tall = min(w.tall, tall - bar);
    [w.x, w.y] = within(w.x, w.y, w.wide, wide, tall - bar)
    Object.assign(w.frame.style, { left: round(w.x) + 'px', top: round(w.y) + 'px', width: round(w.wide) + 'px', height: round(w.tall) + 'px' })
  }
  function arrange() {
    const top = front()
    const returning = top?.editor && !top.frame.classList.contains('front')
    for (const w of windows) {
      w.frame.hidden = !!w.small
      w.frame.classList.toggle('front', w === top)
      w.frame.classList.toggle('full', !!w.full)
      w.frame.style.zIndex = w.order
      if (w.grow) w.grow.title = w.full ? tr('Свернуть в окно', 'Restore') : tr('Развернуть', 'Maximize')
      if (w.task) {
        w.task.classList.toggle('front', w === top)
        w.task.lastChild.textContent = w.name
      }
      w.wake?.()
    }
    if (returning) top.editor.focus({ preventScroll: true })
  }
  function raise(w) {
    if ((question && question !== w) || (front() === w && !w.small)) return
    w.small = false
    w.order = ++order
    arrange()
  }
  function drag(handle, w, act) {
    pointerDrag(handle, e => {
      if (w.full || e.target.closest('button')) return
      e.preventDefault()
      raise(w)
      const from = spot(e), was = { ...w }
      return e => {
        const [x, y] = spot(e)
        act(was, x - from[0], y - from[1])
        place(w)
      }
    })
  }
  function open({ id, name, icon, width, height, fixed, plain }) {
    const old = id && windows.find(w => w.id === id)
    if (old) {
      raise(old)
      return { ...old, old: true }
    }
    const frame = make('section', 'pcWindow'), head = make('header'), title = make('b'), keys = make('span', 'pcKeys'), body = make('div', 'pcBody')
    const n = windows.length
    const w = { id, icon, frame, body, order: ++order, wide: min(width, wide - 6), tall: min(height, tall - bar - 4) }
    w.x = plain ? (wide - w.wide) / 2 : max(3, min(wide - w.wide - 6, 92 + (n % 6) * 26 + max(0, (wide - 800) / 4)))
    w.y = plain ? max(0, (tall - bar - w.tall) * 0.4) : max(2, min(tall - bar - w.tall - 6, 34 + (n % 6) * 24))
    const key = (kind, label, act) => {
      const button = make('button', kind)
      button.title = label
      button.setAttribute('aria-label', label)
      button.onclick = act
      keys.append(button)
      return button
    }
    const shrink = () => {
      w.small = true
      arrange()
    }
    const grow = () => {
      w.full = !w.full
      if (!w.full) place(w)
      arrange()
    }
    if (!plain) {
      key('less', tr('Свернуть', 'Minimize'), shrink)
      if (!fixed) w.grow = key('more', '', grow)
      w.task = make('button', 'pcTask')
      w.task.append(image(icon, 16), make('span'))
      w.task.onclick = () => (front() === w ? shrink() : raise(w))
      tasks.append(w.task)
    }
    key('shut', tr('Закрыть', 'Close'), () => w.close())
    head.append(image(icon, 16), title, keys)
    if (!fixed && !plain) head.ondblclick = e => e.target.closest('button') || grow()
    frame.append(head, body)
    frame.setAttribute('role', 'dialog')
    drag(head, w, (was, dx, dy) => Object.assign(w, { x: was.x + dx, y: was.y + dy }))
    if (!fixed && !plain) {
      const grip = make('i', 'pcGrip')
      frame.append(grip)
      drag(grip, w, (was, dx, dy) =>
        Object.assign(w, { wide: max(230, min(wide - w.x, was.wide + dx)), tall: max(150, min(tall - bar - w.y, was.tall + dy)) }))
    }
    frame.addEventListener('pointerdown', () => raise(w), true)
    w.rename = text => {
      w.name = text
      title.textContent = text
      frame.setAttribute('aria-label', text)
      if (w.task) w.task.lastChild.textContent = text
    }
    w.resize = (a, b) => {
      Object.assign(w, { wide: a, tall: b, x: max(0, min(w.x, wide - a - 4)), y: max(0, min(w.y, tall - bar - b - 4)) })
      place(w)
    }
    // A program can ask to keep its window, for example to save a note first.
    w.close = async force => {
      if (!force && w.leaving && !(await w.leaving())) return false
      const at = windows.indexOf(w)
      if (at < 0) return true
      windows.splice(at, 1)
      frame.remove()
      w.task?.remove()
      w.closed?.()
      arrange()
      return true
    }
    w.rename(name)
    windows.push(w)
    desk.append(frame)
    if (!fixed && !plain && wide < 560) w.full = true
    place(w)
    arrange()
    return w
  }

  // A question in the middle of the screen. Resolves to the chosen answer.
  function ask({ title, text, diagram, icon = 'info', input, buttons = [['ok', 'OK']], quiet }) {
    return new Promise(done => {
      closeMenus()
      if (!quiet) sound('notice')
      const block = make('div', 'pcBlock'), w = open({ name: title, icon, width: 330, height: 128 + (diagram ? 60 : 0) + 15 * Math.ceil(text.length / 44) + (input === undefined ? 0 : 26), plain: true, fixed: true })
      const row = make('div', 'pcAsk'), words = make('p', '', text), answers = make('div', 'pcAnswers')
      let field
      const finish = value => {
        asking = question = null
        block.remove()
        w.closed = null
        w.close(true)
        done(input === undefined ? value : value === 'ok' ? field.value : null)
      }
      if (diagram) {
        row.classList.add('illustrated')
        row.append(diagram, words)
      } else row.append(image(icon, 32), words)
      w.body.append(row)
      if (input !== undefined) {
        field = make('input')
        field.value = input
        field.maxLength = 40
        field.setAttribute('aria-label', text)
        field.onkeydown = e => e.key === 'Enter' && finish('ok')
        w.body.append(field)
      }
      for (const [value, label] of buttons) {
        const button = make('button', 'pcButton', label)
        button.onclick = () => finish(value)
        answers.append(button)
      }
      w.body.append(answers)
      w.closed = () => finish(null)
      question = w
      w.order = order = max(order, 9000) + 2
      block.style.zIndex = order - 1
      desk.append(block)
      arrange()
      asking = () => finish(null);
      (field ?? answers.firstChild).focus({ preventScroll: true })
      field?.select()
    })
  }

  // Menus.
  function closeMenus() {
    const open = popup || launcher
    popup?.remove()
    launcher?.remove()
    popup = launcher = null
    start.classList.remove('down')
    start.setAttribute('aria-expanded', 'false')
    return !!open
  }
  function menu(x, y, items) {
    closeMenus()
    popup = make('div', 'pcMenu')
    popup.setAttribute('role', 'menu')
    for (const item of items) {
      if (!item) {
        popup.append(make('hr'))
        continue
      }
      const [label, act, { off, on } = {}] = item, button = make('button', on ? 'on' : '', label)
      button.disabled = !!off
      button.setAttribute('role', 'menuitem')
      button.onclick = () => {
        closeMenus()
        act()
      }
      popup.append(button)
    }
    root.append(popup)
    popup.style.left = max(0, min(x, wide - popup.offsetWidth - 2)) + 'px'
    popup.style.top = max(0, min(y, tall - popup.offsetHeight - 2)) + 'px'
  }
  // A row of menus under the title. Each one lists its commands when opened.
  function menubar(w, menus) {
    const row = make('div', 'pcMenubar')
    for (const [label, items] of menus) {
      const button = make('button', '', label)
      button.onclick = () => menu(...under(button), items())
      row.append(button)
    }
    w.body.append(row)
  }
  // A picture with a name. A double click opens it, or one tap.
  function tile(icon, name, act, items) {
    const button = make('button', 'pcTile')
    button.append(image(icon, 32), make('span', '', name))
    const pick = () => {
      button.parentNode.querySelector('.picked')?.classList.remove('picked')
      button.classList.add('picked')
    }
    button.onclick = e => {
      pick()
      if (!e.detail || pointer !== 'mouse') act()
    }
    button.ondblclick = () => pointer === 'mouse' && act()
    button.oncontextmenu = e => {
      e.preventDefault()
      e.stopPropagation()
      pick()
      menu(...spot(e), items ?? [[tr('Открыть', 'Open'), act]])
    }
    return button
  }

  function backdrop() {
    const g = sky.getContext('2d'), own = files.background
    meadow(g, sky.width, sky.height)
    if (!own) return tell()
    const drawing = new Image()
    drawing.onload = () => {
      cover(g, drawing, sky.width, sky.height)
      tell()
    }
    drawing.src = own
  }
  const system = {
    open, ask, menu, menubar, tile, files, sound, printPage,
    dateStamp() {
      if (townClock) return storyDate() + ' ' + townClock.time
      return new Date().toLocaleString(tr('ru-RU', 'en-GB'), { dateStyle: 'short', timeStyle: 'short' })
    },
    run: (name, ...more) => apps[name].start(...more),
    // Files changed: redraw the folders that show them.
    refresh() {
      for (const w of windows) w.refresh?.()
      furnish()
    },
    backdrop,
    openFile(file) {
      apps[file.kind === 'text' ? 'notepad' : 'paint'].start(file)
    },
    get size() { return [wide, tall - bar] },
  }
  const apps = software(system)
  const listed = ['computer', 'docs', 'notepad', 'paint', 'mines', 'calc', 'bin', ...oldNames]
  const iconOf = name => (name === 'bin' && files.list(true).length ? 'binFull' : name)
  function furnish() {
    icons.replaceChildren(...listed.map(name => tile(iconOf(name), apps[name].name, () => apps[name].start())))
  }

  function openLauncher() {
    if (launcher) return closeMenus()
    if (question) return
    closeMenus()
    launcher = make('div', 'pcLauncher')
    launcher.setAttribute('role', 'menu')
    const head = make('header'), left = make('div'), right = make('div'), foot = make('footer')
    head.append(image('user', 40), make('b', '', tr('Гость', 'Guest')))
    const item = (icon, label, act, size = 28) => {
      const button = make('button')
      button.setAttribute('role', 'menuitem')
      button.append(image(icon, size), make('span', '', label))
      button.onclick = () => {
        closeMenus()
        act()
      }
      return button
    }
    for (const name of ['notepad', 'paint', 'mines', 'calc']) left.append(item(name, apps[name].name, apps[name].start))
    left.append(item('folder', tr('Игры', 'Games'), () => apps.disk.start('games')))
    for (const name of ['docs', 'computer', 'bin']) right.append(item(iconOf(name), apps[name].name, apps[name].start, 22))
    foot.append(item('away', tr('Отойти', 'Step away'), leave, 20), item('power', tr('Выключить', 'Turn off'), turnOff, 20))
    launcher.append(head, left, right, foot)
    root.append(launcher)
    start.classList.add('down')
    start.setAttribute('aria-expanded', 'true')
  }
  start.onclick = openLauncher

  // Power. The screen fades to grey while it asks, as it used to.
  function turnOff() {
    closeMenus()
    root.classList.add('grey')
    const box = make('div', 'pcOff'), row = make('div')
    const close = () => {
      box.remove()
      asking = null
      root.classList.remove('grey')
    }
    const choice = (icon, label, act) => {
      const button = make('button')
      button.append(image(icon, 34), make('span', '', label))
      button.onclick = () => {
        close()
        act()
      }
      row.append(button)
    }
    choice('away', tr('Отойти', 'Step away'), leave)
    choice('power', tr('Выключить', 'Turn off'), () => shutDown(false))
    choice('restart', tr('Перезагрузка', 'Restart'), () => shutDown(true))
    const no = make('button', 'pcButton', tr('Отмена', 'Cancel'))
    no.onclick = close
    box.append(make('b', '', tr('Выключить компьютер', 'Turn off computer')), row, no)
    root.append(box)
    asking = close
    row.children[1].focus({ preventScroll: true })
  }
  async function shutDown(again) {
    if (state !== 'on') return
    for (const w of [...windows].reverse()) if (!(await w.close())) return
    closeMenus()
    state = 'bye'
    draw(tr('Завершение работы…', 'Shutting down…'))
    sound('goodbye')
    later(1700, () => {
      if (again) return boot()
      cut()
      later(500, () => state === 'off' && leave())
    })
  }
  // A note or a drawing that was not saved is still open when the computer starts again
  // after the power has failed.
  function cut(kept) {
    state = 'off'
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
    asking?.()
    for (const w of [...windows]) if (!kept || !w.leaving) w.close(true)
    closeMenus()
    draw()
    tell()
  }
  // The curtain covers the desktop while the computer starts and stops.
  function draw(message) {
    root.dataset.state = state
    curtain.replaceChildren()
    if (state === 'boot') {
      const name = make('b', '', tr('Окна', 'Okna')), track = make('div', 'pcTrack')
      name.append(make('i', '', '2003'))
      track.append(make('i'))
      curtain.append(image('logo', 92), name, make('small', '', tr('Кузнечное', 'Kuznechnoe')), track)
    } else if (message) curtain.append(image('logo', 56), make('p', '', message))
  }
  function boot() {
    if (!powered()) return
    state = 'boot'
    if (!used) {
      used = true
      backdrop()
      furnish()
    }
    draw()
    tell()
    later(2900, () => {
      state = 'hello'
      draw(tr('Приветствие', 'Welcome'))
      sound('welcome')
      later(1500, () => {
        state = 'on'
        draw()
        tick()
        tell()
      })
    })
  }
  function tick() {
    if (townClock) {
      const time = townClock.time, date = storyDate()
      if (clock.textContent !== time) clock.textContent = time
      if (clock.title !== date) clock.title = date
      return
    }
    const now = new Date()
    clock.textContent = now.toLocaleTimeString(english ? 'en-GB' : 'ru-RU', { hour: '2-digit', minute: '2-digit' })
    clock.title = now.toLocaleDateString(english ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  function heard() {
    speaker.replaceChildren(image(hearing() ? 'sound' : 'mute', 15))
    speaker.title = hearing() ? tr('Выключить звук', 'Mute') : tr('Включить звук', 'Unmute')
    speaker.setAttribute('aria-label', speaker.title)
  }
  speaker.onclick = () => {
    toggleSound()
    heard()
  }
  root.addEventListener('pointerdown', e => {
    pointer = e.pointerType
    if (popup && !popup.contains(e.target)) closeMenus()
    else if (launcher && !launcher.contains(e.target) && !start.contains(e.target)) closeMenus()
    if (e.target === sky || e.target === icons) icons.querySelector('.picked')?.classList.remove('picked')
  }, true)
  root.oncontextmenu = e => {
    if (e.target.closest('textarea, input')) return
    e.preventDefault()
    if (e.target !== sky && e.target !== icons) return
    menu(...spot(e), [
      [tr('Мои документы', 'My Documents'), apps.docs.start],
      [tr('Новая записка', 'New note'), () => apps.notepad.start()],
      [tr('Новый рисунок', 'New drawing'), () => apps.paint.start()],
      null,
      [tr('Вернуть обычный фон', 'Restore the background'), () => {
        files.background = null
        backdrop()
      }, { off: !files.background }],
    ])
  }

  let holder
  const watch = new ResizeObserver(fit)
  function fit() {
    if (!holder?.clientWidth) return
    const W = holder.clientWidth, H = holder.clientHeight, touch = matchMedia('(pointer: coarse)').matches
    scale = max(touch ? 1 : 0.86, min(1.75, W / 800, H / 620))
    wide = W / scale
    tall = H / scale
    Object.assign(root.style, { width: wide + 'px', height: tall + 'px', transform: 'scale(' + scale + ')' })
    root.classList.toggle('narrow', wide < 560)
    root.classList.toggle('low', tall < 400)
    windows.forEach(place)
  }

  // The same screen seen from across the room.
  function sketch(g, w, h) {
    g.save()
    g.scale(w / wide, h / tall)
    const art = (name, x, y, size) => {
      if (!images.has(name)) {
        const icon = new Image()
        images.set(name, icon)
        icon.onload = tell
        icon.src = picture(name)
      }
      const icon = images.get(name)
      if (icon.complete && icon.naturalWidth) g.drawImage(icon, x, y, size, size)
    }
    const rect = (c, ...at) => {
      g.fillStyle = c
      g.fillRect(...at)
    }
    if (state !== 'on') {
      rect(state === 'boot' ? '#000' : '#2f5fb8', 0, 0, wide, tall)
      art('logo', wide / 2 - 46, tall / 2 - 80, 92)
    } else {
      cover(g, sky, wide, tall)
      const rows = max(1, Math.floor((tall - bar - 8) / 70))
      listed.forEach((name, i) => art(iconOf(name), 28 + 78 * Math.floor(i / rows), 12 + 70 * (i % rows), 32))
      for (const v of shown().sort((a, b) => a.order - b.order)) {
        const [x, y, a, b] = v.full ? [0, 0, wide, tall - bar] : [v.x, v.y, v.wide, v.tall]
        rect(v === front() ? '#0a50d8' : '#7b99e0', x, y, a, b)
        rect('#ece9d8', x + 3, y + 27, a - 6, b - 30)
        art(v.icon, x + 6, y + 6, 16)
        v.sketch?.(g, x + 3, y + 27, a - 6, b - 30, rect)
      }
      rect('#2459d3', 0, tall - bar, wide, bar)
      rect('#3c9a3c', 0, tall - bar, 92, bar)
      art('logo', 8, tall - 25, 20)
    }
    g.restore()
  }

  draw()
  return {
    sketch,
    get on() { return state !== 'off' },
    get state() { return state },
    get programs() { return windows.map(w => w.name) },
    // What a friend in the room sees on it: the desktop or one of the games.
    get screen() { return state === 'off' ? 0 : 1 + max(0, screens.indexOf(shown().filter(w => w.play).sort((a, b) => b.order - a.order)[0]?.id)) },
    get playing() { return windows.find(w => w.play && w === front())?.play },
    power() {
      if (state === 'off') boot()
      else if (state === 'on') asking || turnOff()
      else if (state === 'boot') cut()
    },
    fail: () => cut(true),
    // Put away a menu or a question first. False when there is nothing open.
    back() {
      if (closeMenus()) return true
      if (front()?.id === 'print') {
        front().close()
        return true
      }
      if (!asking) return false
      asking()
      return true
    },
    enter(into) {
      // A second visit can arrive before the dialog's first close event.
      if (holder) this.exit()
      holder = into
      holder.append(root)
      heard()
      tick()
      // A minute in a shared story can pass in under a second.
      this.minute = setInterval(tick, townClock ? 200 : 5000)
      watch.observe(holder)
      fit()
      if (state === 'off') boot()
      for (const w of windows) w.wake?.()
    },
    exit() {
      if (!holder) return false
      clearInterval(this.minute)
      watch.disconnect()
      closeMenus()
      root.remove()
      holder = null
      return true
    },
  }
}
