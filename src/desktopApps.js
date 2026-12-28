import { tidyName } from './desktopFiles.js'
import { printWindow } from './notepadPrint.js'
import { calculator, levels, minefield } from './desktopGames.js'
import { image, make } from './desktopIcons.js'
import { tr } from './language.js'
import { pointerDrag } from './pointerDrag.js'
import { oldNames } from './screenPlan.js'

const yesNo = () => [['yes', tr('Да', 'Yes')], ['no', tr('Нет', 'No')], [null, tr('Отмена', 'Cancel')]]

export function software(os) {
  const { files } = os
  // Save under a name of its own, asking for one the first time.
  async function keep(file, kind, data, rename) {
    let name = file?.name
    if (!name || rename) {
      name = await os.ask({ title: tr('Сохранить', 'Save'), text: tr('Имя файла:', 'File name:'), icon: kind, quiet: true,
        input: name ?? (kind === 'text' ? tr('Записка', 'Note') : tr('Рисунок', 'Drawing')), buttons: [['ok', tr('Сохранить', 'Save')], [null, tr('Отмена', 'Cancel')]] })
      name = name && tidyName(name)
      if (!name) return
    }
    const saved = files.save({ id: rename ? undefined : file?.id, kind, name, data, original: file?.data })
    if (saved.unavailable) {
      os.ask({ title: tr('Сохранить', 'Save'), icon: 'warn', text: tr('Не удаётся прочитать файлы. Попробуйте сохранить ещё раз.', 'Couldn’t read your files. Try saving again.') })
      return
    }
    if (saved.full) {
      os.ask({ title: tr('Сохранить', 'Save'), icon: 'warn', text: tr('Не хватает места. Удалите старые файлы и очистите корзину.', 'There isn’t enough space. Delete old files and empty the bin.') })
      return
    }
    os.refresh()
    return saved.file
  }

  function notepad(file) {
    const w = os.open({ id: file && 'file' + file.id, name: '', icon: 'notepad', width: 430, height: 320 })
    if (w.old) return
    const paper = make('textarea')
    let saved = file?.data ?? ''
    const name = () => file?.name ?? tr('Без имени', 'Untitled')
    const label = () => w.rename(name() + ' — ' + tr('Блокнот', 'Notepad'))
    const print = () => printWindow(os, name(), paper)
    async function save(rename) {
      const data = paper.value, done = await keep(file, 'text', data, rename)
      if (!done) return false
      file = done
      w.id = 'file' + file.id
      saved = data
      label()
      return true
    }
    os.menubar(w, [
      [tr('Файл', 'File'), () => [
        [tr('Создать', 'New'), () => notepad()],
        [tr('Открыть…', 'Open…'), () => explorer('docs')],
        [tr('Сохранить', 'Save'), () => save()],
        [tr('Сохранить как…', 'Save as…'), () => save(true)],
        ...(os.printPage ? [null, [tr('Печать…', 'Print…'), print]] : []),
        null,
        [tr('Выход', 'Exit'), () => w.close()],
      ]],
      [tr('Правка', 'Edit'), () => [
        [tr('Время и дата', 'Time and date'), () => {
          paper.setRangeText(os.dateStamp(), paper.selectionStart, paper.selectionEnd, 'end')
          paper.focus()
        }],
        [tr('Выделить всё', 'Select all'), () => {
          paper.focus()
          paper.select()
        }],
      ]],
    ])
    paper.value = saved
    paper.maxLength = 60000
    paper.spellcheck = false
    paper.setAttribute('aria-label', tr('Текст', 'Text'))
    paper.onkeydown = e => {
      if (!(e.ctrlKey || e.metaKey)) return
      if (os.printPage && e.code === 'KeyP') {
        e.preventDefault()
        if (!e.repeat) print()
      } else if (e.code === 'KeyS') {
        e.preventDefault()
        save()
      }
    }
    w.body.append(paper)
    w.leaving = async () => {
      if (paper.value === saved) return true
      const answer = await os.ask({ title: tr('Блокнот', 'Notepad'), icon: 'warn', text: tr('Сохранить изменения в записке?', 'Save the changes to this note?'), buttons: yesNo() })
      return answer === 'no' || (answer === 'yes' && save())
    }
    w.sketch = (g, x, y, a, b, rect) => {
      rect('#fff', x, y + 20, a, b - 20)
      paper.value.split('\n').slice(0, Math.floor((b - 26) / 16)).forEach((line, i) => rect('#5b6470', x + 5, y + 28 + 16 * i, Math.min(a - 12, line.length * 6), 2.5))
    }
    label()
    w.editor = paper
    paper.focus({ preventScroll: true })
  }

  const colours = ['#000000', '#7f7f7f', '#ffffff', '#c8372d', '#ee7f2e', '#f7d13d', '#4f9d45', '#1f6b52', '#5bb7e4', '#2a5fc4', '#6b48a8', '#e38bb0', '#8a5a35', '#f0d9b0']
  function paint(file) {
    const w = os.open({ id: file && 'file' + file.id, name: '', icon: 'paint', width: 560, height: 430 })
    if (w.old) return
    const canvas = make('canvas'), g = canvas.getContext('2d', { willReadFrequently: true })
    const studio = make('div', 'pcStudio'), tools = make('div', 'pcTools'), sizes = make('div', 'pcSizes'), easel = make('div', 'pcEasel'), palette = make('div', 'pcPalette')
    const past = []
    let tool = 'brush', size = 4, colour = colours[0]
    // Undo can move away from the saved drawing as well as back to it.
    // Drawing again after undo must get a fresh revision, even at the same depth.
    let revision = 0, current = 0, saved = 0
    canvas.width = 480
    canvas.height = 320
    g.fillStyle = '#fff'
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.lineCap = g.lineJoin = 'round'
    if (file) {
      // Until the PNG is decoded, the white canvas is only a placeholder.
      w.body.inert = true
      const old = new Image()
      old.onload = () => {
        g.drawImage(old, 0, 0)
        w.body.inert = false
        if (w.frame.classList.contains('front')) canvas.focus({ preventScroll: true })
      }
      old.onerror = () => {
        const visible = w.frame.isConnected && w.frame.classList.contains('front')
        w.close(true)
        if (visible) os.ask({ title: tr('Рисование', 'Paint'), icon: 'warn', text: tr('Не удалось открыть рисунок.', 'Couldn’t open the drawing.') })
      }
      old.src = file.data
    }
    const label = () => w.rename((file?.name ?? tr('Без имени', 'Untitled')) + ' — ' + tr('Рисование', 'Paint'))
    async function save(rename) {
      if (w.body.inert) return false
      const writing = current
      const done = await keep(file, 'picture', canvas.toDataURL('image/png'), rename)
      if (!done) return false
      file = done
      w.id = 'file' + file.id
      saved = writing
      label()
      return true
    }
    const remember = () => {
      past.push({ pixels: g.getImageData(0, 0, canvas.width, canvas.height), revision: current })
      if (past.length > 14) past.shift()
      current = ++revision
    }
    function undo() {
      const previous = past.pop()
      if (!previous) return
      g.putImageData(previous.pixels, 0, 0)
      current = previous.revision
    }
    os.menubar(w, [
      [tr('Файл', 'File'), () => [
        [tr('Создать', 'New'), () => paint()],
        [tr('Открыть…', 'Open…'), () => explorer('docs')],
        [tr('Сохранить', 'Save'), () => save()],
        [tr('Сохранить как…', 'Save as…'), () => save(true)],
        [tr('Сделать фоном рабочего стола', 'Set as desktop background'), async () => {
          if ((!file || current !== saved) && !(await save())) return
          files.background = file.id
          os.backdrop()
        }],
        null,
        [tr('Выход', 'Exit'), () => w.close()],
      ]],
      [tr('Правка', 'Edit'), () => [
        [tr('Отменить', 'Undo'), undo, { off: !past.length }],
        [tr('Очистить', 'Clear'), () => {
          remember()
          g.fillStyle = '#fff'
          g.fillRect(0, 0, canvas.width, canvas.height)
        }],
      ]],
    ])
    function choice(row, list, get, set, look) {
      for (const [value, title] of list) {
        const button = make('button')
        button.title = title
        button.setAttribute('aria-label', title)
        look(button, value)
        const sync = () => button.setAttribute('aria-pressed', get() === value)
        button.onclick = () => {
          set(value)
          for (const other of row.children) other.sync()
        }
        button.sync = sync
        sync()
        row.append(button)
      }
    }
    const drawn = {
      brush: 'M3 17c3 0 5-1 5-4l3 2c-1 3-4 4-8 2zM9 12L16 3l1.500 1.300L12 14z',
      line: 'M3.500 15.500l12-12 1 1-12 12z', rect: 'M3 5h14v10H3zM4.500 6.500v7h11v-7z', oval: 'M10 4.500c4 0 7 2.500 7 5.500s-3 5.500-7 5.500-7-2.500-7-5.500 3-5.500 7-5.500zm0 1.500c-3 0-5.500 1.800-5.500 4s2.500 4 5.500 4 5.500-1.800 5.500-4-2.500-4-5.500-4z',
      fill: 'M4 10l6-6 6 6-6 6zM17 12c1.500 2 1.500 4 0 4s-1.500-2 0-4z', rubber: 'M3 13l7-8 7 4-6 8H7z',
    }
    choice(tools, [['brush', tr('Кисть', 'Brush')], ['rubber', tr('Ластик', 'Eraser')], ['fill', tr('Заливка', 'Fill')], ['line', tr('Линия', 'Line')], ['rect', tr('Прямоугольник', 'Rectangle')], ['oval', tr('Овал', 'Oval')]],
      () => tool, v => { tool = v }, (button, v) => { button.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="#27384f" fill-rule="evenodd"><path d="${drawn[v]}"/></svg>` })
    choice(sizes, [1.5, 4, 9, 18].map((v, i) => [v, [tr('Тонкая линия', 'Thin'), tr('Средняя линия', 'Medium'), tr('Толстая линия', 'Thick'), tr('Очень толстая линия', 'Very thick')][i]]),
      () => size, v => { size = v }, (button, v) => {
        const dot = make('i')
        dot.style.width = dot.style.height = Math.max(3, v) + 'px'
        button.append(dot)
      })
    choice(palette, colours.map((c, i) => [c, [tr('Чёрный', 'Black'), tr('Серый', 'Grey'), tr('Белый', 'White'), tr('Красный', 'Red'), tr('Оранжевый', 'Orange'), tr('Жёлтый', 'Yellow'), tr('Зелёный', 'Green'), tr('Хвойный', 'Pine'), tr('Голубой', 'Sky blue'), tr('Синий', 'Blue'), tr('Сиреневый', 'Purple'), tr('Розовый', 'Pink'), tr('Коричневый', 'Brown'), tr('Бежевый', 'Beige')][i]]),
      () => colour, v => { colour = v }, (button, v) => { button.style.background = v })
    function flood(x, y) {
      const { width, height } = canvas, sheet = g.getImageData(0, 0, width, height), d = new Uint32Array(sheet.data.buffer), px = sheet.data
      const at = 4 * (y * width + x), was = [px[at], px[at + 1], px[at + 2]]
      g.fillStyle = colour
      g.fillRect(x, y, 1, 1)
      const ink = new Uint32Array(g.getImageData(x, y, 1, 1).data.buffer)[0], seen = new Uint8Array(width * height), stack = [y * width + x]
      const same = i => Math.abs(px[4 * i] - was[0]) + Math.abs(px[4 * i + 1] - was[1]) + Math.abs(px[4 * i + 2] - was[2]) < 90
      while (stack.length) {
        const i = stack.pop()
        if (seen[i] || !same(i)) continue
        seen[i] = 1
        const u = i % width
        if (u) stack.push(i - 1)
        if (u < width - 1) stack.push(i + 1)
        if (i >= width) stack.push(i - width)
        if (i < width * (height - 1)) stack.push(i + width)
      }
      for (let i = 0; i < seen.length; i++) if (seen[i]) d[i] = ink
      g.putImageData(sheet, 0, 0)
    }
    pointerDrag(canvas, e => {
      e.preventDefault()
      canvas.focus({ preventScroll: true })
      const point = e => {
        const b = canvas.getBoundingClientRect()
        return [(e.clientX - b.left) * canvas.width / b.width, (e.clientY - b.top) * canvas.height / b.height]
      }
      const from = point(e)
      remember()
      if (tool === 'fill') return flood(...from.map((v, i) => Math.max(0, Math.min(i ? canvas.height - 1 : canvas.width - 1, Math.floor(v)))))
      const before = past.at(-1).pixels
      let last = from
      function stroke(e) {
        if (current === saved) current = ++revision // Ctrl+S during a stroke
        const to = point(e)
        g.strokeStyle = tool === 'rubber' ? '#fff' : colour
        g.lineWidth = tool === 'rubber' ? size * 2.4 : size
        const free = tool === 'brush' || tool === 'rubber'
        if (!free) g.putImageData(before, 0, 0)
        const [a, b] = free ? last : from
        g.beginPath()
        if (tool === 'rect') g.rect(a, b, to[0] - a, to[1] - b)
        else if (tool === 'oval') g.ellipse((a + to[0]) / 2, (b + to[1]) / 2, Math.abs(to[0] - a) / 2, Math.abs(to[1] - b) / 2, 0, 0, 7)
        else {
          g.moveTo(a, b)
          g.lineTo(to[0] + 0.01, to[1])
        }
        g.stroke()
        last = to
      }
      stroke(e)
      return e => {
        const steps = e.getCoalescedEvents?.()
        for (const step of steps?.length ? steps : [e]) stroke(step)
      }
    })
    w.frame.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || (e.code !== 'KeyZ' && e.code !== 'KeyS')) return
      e.preventDefault()
      if (e.code === 'KeyZ') undo()
      else save()
    })
    canvas.setAttribute('aria-label', tr('Лист для рисования', 'Drawing'))
    canvas.tabIndex = 0
    const side = make('div', 'pcSide')
    side.append(tools, sizes)
    easel.append(canvas)
    studio.append(side, easel)
    w.body.append(studio, palette)
    w.leaving = async () => {
      if (current === saved) return true
      const answer = await os.ask({ title: tr('Рисование', 'Paint'), icon: 'warn', text: tr('Сохранить изменения в рисунке?', 'Save the changes to this drawing?'), buttons: yesNo() })
      return answer === 'no' || (answer === 'yes' && save())
    }
    w.sketch = (g, x, y, a, b, rect) => {
      rect('#8b9099', x + 58, y + 20, a - 58, b - 56)
      const wide = Math.min(a - 66, 480)
      g.drawImage(canvas, 0, 0, wide, Math.min(b - 64, 320), x + 62, y + 24, wide, Math.min(b - 64, 320))
    }
    label()
    w.editor = canvas
    canvas.focus({ preventScroll: true })
  }

  function mines() {
    const w = os.open({ id: 'mines', name: tr('Сапёр', 'Minesweeper'), icon: 'mines', width: 220, height: 300, fixed: true })
    if (w.old) return
    const panel = make('div', 'pcMines'), top = make('div', 'pcScore'), left = make('output'), face = make('button'), time = make('output'), grid = make('div', 'pcField')
    let field, level = 'easy', began, timer, cells
    left.title = tr('Осталось мин', 'Mines left')
    time.title = tr('Секунды', 'Seconds')
    face.title = tr('Новая игра', 'New game')
    face.setAttribute('aria-label', face.title)
    const pad = n => (n < 0 ? '-' + String(-n).padStart(2, '0') : String(Math.min(999, n)).padStart(3, '0'))
    const seconds = () => (began ? Math.floor((performance.now() - began) / 1000) : 0)
    function show() {
      const { state } = field, over = state === 'won' || state === 'lost'
      left.textContent = pad(state === 'won' ? 0 : field.unmarked)
      face.textContent = state === 'won' ? '😎' : state === 'lost' ? '😵' : '🙂'
      cells.forEach((cell, i) => {
        const { mine, open, flag, near } = field.cell(i), bomb = mine && over
        cell.className = open ? mine ? 'open hit' : 'open n' + near : bomb && state === 'lost' && !flag ? 'open' : ''
        cell.textContent = flag || (bomb && state === 'won') ? (over && !mine ? '✕' : '⚑') : bomb ? '✹' : near || ''
        cell.classList.toggle('flag', cell.textContent === '⚑')
      })
      if (state === 'playing' && !began) {
        began = performance.now()
        timer = setInterval(() => { time.textContent = pad(seconds()) }, 250)
      }
      if (!over || !timer) return
      clearInterval(timer)
      timer = null
      const spent = Math.max(1, seconds())
      time.textContent = pad(spent)
      if (state === 'won' && files.record(level, spent)) os.ask({ title: tr('Сапёр', 'Minesweeper'), icon: 'mines',
        text: tr('Поле разминировано! Лучшее время, секунд: ', 'The field is clear! Best time in seconds: ') + spent })
    }
    function deal(next = level) {
      level = next
      clearInterval(timer)
      timer = began = null
      time.textContent = '000'
      field = minefield(levels[level])
      cells = Array.from({ length: field.size }, (_, i) => {
        const cell = make('button')
        cell.dataset.i = i
        cell.tabIndex = i ? -1 : 0
        return cell
      })
      grid.style.setProperty('--wide', field.wide)
      grid.replaceChildren(...cells)
      // Smaller cells on a small screen, but never too small for a finger.
      const [wide, tall] = os.size, size = Math.max(17, Math.min(20, Math.floor((wide - 34) / field.wide), Math.floor((tall - 116) / field.tall)))
      grid.style.setProperty('--cell', size + 'px')
      w.resize(field.wide * size + 30, field.tall * size + 112)
      show()
    }
    // Hold a finger on a cell to mark it. A mouse uses its right button.
    let press, held
    const over = e => e.target.closest('[data-i]')
    grid.onpointerdown = e => {
      const cell = over(e)
      held = false
      clearTimeout(press)
      if (cell && e.pointerType !== 'mouse') press = setTimeout(() => {
        held = true
        field.mark(+cell.dataset.i)
        show()
      }, 380)
      if (cell && !e.button && field.state !== 'won' && field.state !== 'lost') face.textContent = '😮'
    }
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) grid.addEventListener(type, () => {
      clearTimeout(press)
      show()
    })
    grid.onclick = e => {
      const cell = over(e)
      if (!cell || held) return
      const i = +cell.dataset.i
      if (field.cell(i).open) field.chord(i)
      else field.dig(i)
      show()
    }
    grid.oncontextmenu = e => {
      e.preventDefault()
      e.stopPropagation()
      const cell = over(e)
      if (!cell || held || e.pointerType === 'touch') return
      field.mark(+cell.dataset.i)
      show()
    }
    grid.onkeydown = e => {
      const at = cells.indexOf(document.activeElement), step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -field.wide, ArrowDown: field.wide }[e.key]
      if (at < 0) return
      if (step) {
        e.preventDefault()
        cells[at + step]?.focus()
      } else if (e.code === 'KeyF') {
        field.mark(at)
        show()
      }
    }
    face.onclick = () => deal()
    os.menubar(w, [[tr('Игра', 'Game'), () => [
      [tr('Новая игра', 'New game'), () => deal()],
      null,
      ...Object.entries({ easy: tr('Новичок', 'Beginner'), medium: tr('Любитель', 'Intermediate') }).map(([key, label]) =>
        [label + (files.best(key) ? ' · ' + files.best(key) + tr(' с', ' s') : ''), () => deal(key), { on: key === level }]),
      null,
      [tr('Как играть', 'How to play'), () => os.ask({ title: tr('Сапёр', 'Minesweeper'), icon: 'mines',
        text: tr('Число показывает, сколько мин рядом. Отмечайте мины правой кнопкой или долгим нажатием. Откройте все пустые клетки.', 'A number tells how many mines are next to it. Mark mines with the right button or a long press. Open every empty cell.') })],
    ]]])
    top.append(left, face, time)
    panel.append(top, grid)
    w.body.append(panel)
    w.closed = () => clearInterval(timer)
    w.sketch = (g, x, y, a, b, rect) => {
      const size = (a - 24) / field.wide
      cells.forEach((_, i) => rect(field.cell(i).open ? '#d2d4d6' : '#98a3b3', x + 12 + (i % field.wide) * size, y + 70 + Math.floor(i / field.wide) * size, size - 1.5, size - 1.5))
    }
    deal()
  }

  function calc() {
    const w = os.open({ id: 'calc', name: tr('Калькулятор', 'Calculator'), icon: 'calc', width: 236, height: 238, fixed: true })
    if (w.old) return
    const sums = calculator(), display = make('output', 'pcSum'), keys = make('div', 'pcSums')
    const show = () => {
      display.textContent = sums.failed ? tr('Ошибка', 'Error') : sums.shown.replace('.', tr(',', '.'))
    }
    const rows = [['back', '←'], ['CE', 'CE'], ['C', 'C'], ['root', '√'], ['7'], ['8'], ['9'], ['/', '÷'], ['4'], ['5'], ['6'], ['*', '×'], ['1'], ['2'], ['3'], ['-', '−'], ['0'], ['minus', '±'], ['.', tr(',', '.')], ['+'], ['%'], ['over', '1/x'], ['=', '=', 'wide']]
    for (const [key, label = key, more = ''] of rows) {
      const button = make('button', (/^\d$/.test(key) ? 'digit' : 'sign') + ' ' + more, label)
      button.onclick = () => {
        sums.press(key)
        show()
      }
      keys.append(button)
    }
    w.frame.tabIndex = -1
    w.frame.addEventListener('keydown', e => {
      const key = { Enter: '=', Backspace: 'back', Delete: 'CE', ',': '.' }[e.key] ?? e.key
      if (e.ctrlKey || !rows.some(([k]) => k === key)) return
      e.preventDefault()
      sums.press(key)
      show()
    })
    w.body.append(display, keys)
    w.sketch = (g, x, y, a, b, rect) => {
      rect('#fff', x + 8, y + 8, a - 16, 26)
      for (let i = 0; i < 24; i++) rect('#fafafa', x + 8 + (i % 4) * (a - 12) / 4, y + 42 + Math.floor(i / 4) * (b - 46) / 6, (a - 30) / 4, (b - 70) / 6)
    }
    show()
    w.frame.focus({ preventScroll: true })
  }

  // One window for the folders, with the usual list of things to do beside it.
  function explorer(first = 'computer') {
    const places = {
      computer: { name: tr('Мой компьютер', 'My Computer'), icon: 'computer' },
      docs: { name: tr('Мои документы', 'My Documents'), icon: 'docs', up: 'computer' },
      disk: { name: tr('Диск (C:)', 'Local Disk (C:)'), icon: 'disk', up: 'computer' },
      games: { name: tr('Программы', 'Programs'), icon: 'folder', up: 'disk' },
      bin: { name: tr('Корзина', 'Recycle Bin'), icon: 'bin' },
    }
    const w = os.open({ id: 'explorer', name: '', icon: 'computer', width: 540, height: 350 })
    if (w.old) return w.go(first)
    const row = make('div', 'pcRow'), back = make('button', 'pcBack', tr('Назад', 'Back')), up = make('button', 'pcUp', tr('Вверх', 'Up')), address = make('div', 'pcAddress')
    const split = make('div', 'pcSplit'), side = make('div', 'pcAside'), grid = make('div', 'pcGrid')
    const trail = []
    let at
    const link = (icon, label, act) => {
      const button = make('button')
      button.append(image(icon, 16), make('span', '', label))
      button.onclick = act
      return button
    }
    const group = (title, ...links) => {
      const box = make('section')
      box.append(make('b', '', title), ...links)
      return box
    }
    const empty = (kind) => os.ask({ title: places.computer.name, icon: 'warn', text: kind === 'a' ? tr('Вставьте дискету в дисковод A:', 'Insert a floppy disk into drive A:') : tr('Вставьте диск в дисковод D:', 'Insert a disc into drive D:') })
    async function drop(file) {
      const sure = await os.ask({ title: tr('Удаление', 'Delete'), icon: 'ask', text: tr('Отправить «' + file.name + '» в корзину?', 'Send “' + file.name + '” to the Recycle Bin?'), buttons: [['yes', tr('Да', 'Yes')], [null, tr('Нет', 'No')]] })
      if (sure !== 'yes') return
      const old = file.id === files.pictured
      files.bin(file.id)
      if (old) os.backdrop()
      os.refresh()
    }
    async function clean(binned) {
      const sure = await os.ask({ title: places.bin.name, icon: 'warn', text: tr('Удалить всё из корзины насовсем?', 'Permanently delete everything in the bin?'), buttons: [['yes', tr('Да', 'Yes')], [null, tr('Нет', 'No')]] })
      if (sure !== 'yes') return
      files.empty(binned)
      os.refresh()
    }
    const restore = file => {
      files.restore(file.id)
      os.refresh()
    }
    function fileTile(file, open, actions) {
      const tile = os.tile(file.kind, file.name, open, actions)
      if (file.kind === 'picture') {
        const thumbnail = tile.querySelector('img')
        const fallback = thumbnail.src
        thumbnail.onerror = () => {
          thumbnail.onerror = null
          thumbnail.classList.remove('pcThumbnail')
          thumbnail.src = fallback
        }
        thumbnail.classList.add('pcThumbnail')
        thumbnail.src = file.data
      }
      return tile
    }
    function show() {
      const { name, icon } = places[at], binned = files.list(true)
      const documents = at === 'docs' ? files.list() : []
      w.rename(name)
      address.replaceChildren(image(icon, 16), make('span', '', name))
      back.disabled = !trail.length
      up.disabled = !places[at].up
      const folder = to => os.tile(places[to].icon, places[to].name, () => move(to))
      const list = {
        computer: () => [folder('docs'), folder('disk'), os.tile('floppy', tr('Дискета 3,5 (A:)', '3½ Floppy (A:)'), () => empty('a')), os.tile('disc', tr('Дисковод (D:)', 'CD Drive (D:)'), () => empty('d'))],
        disk: () => [folder('docs'), folder('games'), os.tile('folder', tr('Система', 'System'), () => os.ask({ title: tr('Система', 'System'), icon: 'warn', text: tr('Эти файлы нужны компьютеру. Лучше их не трогать.', 'The computer needs these files. Better leave them alone.') }))],
        games: () => ['notepad', 'paint', 'calc', 'mines', ...oldNames].map(key => os.tile(key, programs[key].name, programs[key].start)),
        docs: () => documents.map(file => fileTile(file, () => os.openFile(file), [
          [tr('Открыть', 'Open'), () => os.openFile(file)], null, [tr('Удалить', 'Delete'), () => drop(file)]])),
        bin: () => binned.map(file => fileTile(file, () => restore(file), [[tr('Восстановить', 'Restore'), () => restore(file)]])),
      }
      const tiles = list[at]()
      grid.replaceChildren(...tiles)
      if (!tiles.length) grid.append(make('p', '', at === 'bin' ? tr('Корзина пуста.', 'The bin is empty.') : tr('Здесь пока ничего нет.', 'Nothing here yet.')))
      const chosen = () => documents.find((_, i) => grid.children[i]?.classList.contains('picked'))
      grid.onkeydown = e => {
        const file = e.key === 'Delete' && documents[[...grid.children].indexOf(document.activeElement)]
        if (file) drop(file)
      }
      const jobs = at === 'bin'
        ? [link('binFull', tr('Очистить корзину', 'Empty the bin'), () => clean(binned)), link('restart', tr('Восстановить всё', 'Restore everything'), () => {
          for (const file of binned) files.restore(file.id)
          os.refresh()
        })]
        : [link('notepad', tr('Новая записка', 'New note'), () => notepad()), link('paint', tr('Новый рисунок', 'New drawing'), () => paint()),
          ...(at === 'docs' ? [link('bin', tr('Удалить файл', 'Delete file'), () => {
            const file = chosen()
            if (file) drop(file)
            else os.ask({ title: tr('Удаление', 'Delete'), text: tr('Сначала выберите файл.', 'Choose a file first.') })
          })] : [])]
      if (at === 'bin' && !binned.length) for (const job of jobs) job.disabled = true
      side.replaceChildren(group(tr('Задачи', 'Tasks'), ...jobs),
        group(tr('Другие места', 'Other places'), ...['computer', 'docs', 'bin'].filter(to => to !== at).map(to => link(places[to].icon, places[to].name, () => move(to)))))
    }
    function move(to) {
      if (to === at) return
      if (at) trail.push(at)
      at = to
      show()
    }
    back.onclick = () => {
      at = trail.pop() ?? at
      show()
    }
    up.onclick = () => move(places[at].up)
    grid.onclick = e => e.target === grid && grid.querySelector('.picked')?.classList.remove('picked')
    row.append(back, up, address)
    split.append(side, grid)
    w.body.append(row, split)
    w.go = move
    w.refresh = show
    w.sketch = (g, x, y, a, b, rect) => {
      rect('#fff', x, y + 30, a, b - 30)
      if (a > 400) rect('#7a98e0', x, y + 30, 150, b - 30)
      for (let i = 0; i < grid.children.length; i++) rect('#f0c04c', x + (a > 400 ? 172 : 20) + (i % 4) * 80, y + 46 + Math.floor(i / 4) * 70, 32, 26)
    }
    move(first)
  }

  // The games come when they are first wanted. Their names are the same in every language.
  const old = (id, name) => ({ name, start: () => import('./oldGames.js').then(m => m.play(os, id, name),
    () => os.ask({ title: name, icon: 'warn', text: tr('Игра не загрузилась. Проверьте связь и попробуйте ещё раз.', 'The game did not load. Check the connection and try again.') })) })
  const programs = {
    computer: { name: tr('Мой компьютер', 'My Computer'), start: () => explorer('computer') },
    docs: { name: tr('Мои документы', 'My Documents'), start: () => explorer('docs') },
    bin: { name: tr('Корзина', 'Recycle Bin'), start: () => explorer('bin') },
    disk: { name: tr('Диск (C:)', 'Local Disk (C:)'), start: explorer },
    notepad: { name: tr('Блокнот', 'Notepad'), start: notepad },
    paint: { name: tr('Рисование', 'Paint'), start: paint },
    mines: { name: tr('Сапёр', 'Minesweeper'), start: mines },
    calc: { name: tr('Калькулятор', 'Calculator'), start: calc },
    half: old('half', 'Half-Life'),
    half2: old('half2', 'Half-Life 2'),
    gta2: old('gta2', 'GTA 2'),
    andreas: old('andreas', 'GTA: San Andreas'),
    hammer: old('hammer', 'Warhammer 40,000'),
  }
  return programs
}
