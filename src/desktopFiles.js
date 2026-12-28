import { ownKey } from './gameMode.js'
import { tr } from './language.js'

// Notes and drawings from the study computer stay in this browser.
const longest = 60000, most = 60

const starters = () => [
  { id: 1, kind: 'text', name: tr('Прочти меня', 'Read me'), data: tr(
    'Добро пожаловать!\n\nЭтот компьютер стоит у окна в комнате с телевизором.\nТелевизор можно оставить включённым, он не мешает.\n\nЗаписки и рисунки сохраняются в папке «Мои документы».\nОни остаются только на этом устройстве.',
    'Welcome!\n\nThis computer stands by the window in the room with the TV.\nYou can leave the TV on while you use it.\n\nNotes and drawings are kept in My Documents.\nThey stay on this device only.') },
  { id: 2, kind: 'text', name: tr('Пирог с черникой', 'Blueberry pie'), data: tr(
    'Мука — 2 стакана\nМасло — 150 г\nСахар — полстакана\nЯйцо — 1\nЧерника — сколько принесли из леса\n\nТесто убрать в холод на полчаса. Печь 40 минут.\n\nМасло, сахар и яйца у меня есть. Мука кончилась. В маленькую сковородку идут две горсти черники. Делим на четыре. Мне с краешку!\nБабушка',
    'Flour, 2 cups\nButter, 150 g\nSugar, half a cup\nEgg, 1\nBlueberries, as many as came back from the woods\n\nChill the dough for half an hour. Bake for 40 minutes.\n\nI’ve got butter, sugar and eggs. We’re out of flour. Two handfuls of berries fit my little pan. Cut it in four. I get a corner!\nGrandma.') },
]
const sound = file => file && Number.isSafeInteger(file.id) && file.id > 0 && typeof file.name === 'string' && typeof file.data === 'string' &&
  (file.kind === 'text' || (file.kind === 'picture' && file.data.startsWith('data:image/png;base64,')))

export const tidyName = name => name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 40)

export function fileStore(storage = () => localStorage) {
  const key = ownKey('computer.v1').replace('tuesday.v2.', 'tuesday.')
  let files = starters(), best = {}, background = null, issued = 2, stored = null
  // The computer also writes when a game finishes. A second tab may have
  // saved a drawing since we booted, or the first read may have failed.
  function read() {
    let raw
    try {
      raw = storage().getItem(key)
    } catch {
      return false
    }
    if (raw === stored) return true
    let saved
    try { saved = JSON.parse(raw) } catch { /* a broken save starts fresh */ }
    files = Array.isArray(saved?.files) ? saved.files.filter(sound).slice(0, most) : starters()
    issued = Math.max(issued, Number.isSafeInteger(saved?.issued) ? saved.issued : 0, ...files.map(f => f.id))
    best = Object.fromEntries(Object.entries(saved?.best ?? {}).filter(([, v]) => Number.isInteger(v) && v > 0))
    background = Number.isInteger(saved?.background) ? saved.background : null
    stored = raw
    return true
  }
  read()
  function keep() {
    try {
      const raw = JSON.stringify({ files, best, background, issued })
      storage().setItem(key, raw)
      stored = raw
      return true
    } catch {
      return false // Full, or not allowed. The files last until the page closes.
    }
  }
  const find = id => files.find(f => f.id === id)
  // A deleted file can still be open in Notepad or Paint, even in another tab.
  function nextId() {
    do {
      issued = issued === Number.MAX_SAFE_INTEGER ? 1 : issued + 1
    } while (find(issued))
    return issued
  }
  return {
    find,
    list: (binned = false) => files.filter(f => !!f.binned === binned).sort((a, b) => a.name.localeCompare(b.name)),
    // Returns the file, or a reason why it could not be saved.
    save({ id, kind, name, data, original }) {
      if (kind === 'text' && data.length > longest) return { full: true }
      if (!read()) return { unavailable: true }
      const candidate = find(id)
      // Don't overwrite an edit made in a different window since opening.
      const conflict = candidate && original !== undefined && candidate.data !== original && candidate.data !== data
      if (conflict) {
        const suffix = tr(' (копия)', ' (copy)')
        name = name.slice(0, 40 - suffix.length).trimEnd() + suffix
      }
      const old = !conflict && candidate?.kind === kind ? candidate : null
      const before = old && { ...old }
      if (!old && files.length >= most) return { full: true }
      const file = old ?? { id: nextId(), kind }
      Object.assign(file, { name, data })
      delete file.binned
      if (!old) files.push(file)
      if (keep()) return { file }
      if (old) Object.assign(old, before)
      else files.pop()
      return { full: true }
    },
    bin(id) {
      if (!read()) return
      const file = find(id)
      if (file) file.binned = true
      if (background === id) background = null
      keep()
    },
    restore(id) {
      if (!read()) return
      delete find(id)?.binned
      keep()
    },
    empty(binned = files.filter(f => f.binned)) {
      if (!read()) return
      const remove = new Set(binned.map(f => f.id))
      files = files.filter(f => !f.binned || !remove.has(f.id))
      keep()
    },
    get background() { return find(background)?.data ?? null },
    get pictured() { return background },
    set background(id) {
      if (!read()) return
      background = id
      keep()
    },
    best: level => best[level],
    record(level, seconds) {
      if (!read() || best[level] <= seconds) return false
      best[level] = seconds
      keep()
      return true
    },
  }
}
