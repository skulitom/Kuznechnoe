import { readPreference, savePreference } from './conditions.js'
import { tr } from './language.js'
import { cleanName, longest } from './names.js'

// What a player sets to taste. Kept like the other preferences, as kuznechnoe.<name>.
const ranges = {
  look: [.3, 2.5, .1, 1], lens: [80, 115, 1, 96], resolution: [.6, 1, .05, 1],
  subtitles: [1, 3, .5, 1], volume: [0, 1, .05, 1], footsteps: [0, 1, .05, .8],
}
const flags = ['invert', 'swipe', 'stride', 'calm']
export const tuning = {}
for (const [key, [low, high, , usual]] of Object.entries(ranges)) {
  const saved = Number.parseFloat(readPreference(key) ?? '')
  tuning[key] = saved >= low && saved <= high ? saved : usual
}
for (const key of flags) tuning[key] = readPreference(key) === 'true'
tuning.compass = readPreference('compass') !== 'false'
// What friends call this player, and what goes into a notebook on a summit. Empty for no name.
tuning.name = cleanName(readPreference('name') ?? '')

export function tune(key, value) {
  tuning[key] = value = key === 'name' ? cleanName(value) : value
  savePreference(key, value)
}
export const shown = key => key === 'look' ? '×' + tuning.look.toFixed(1) : key === 'lens' ? tuning.lens + '°' : Math.round(tuning[key] * 100) + '%'

// Sliders share the readout and persistence. Only a lens change needs
// a live 3D preview. Resize the drawing buffer once on release.
function lensShape(degrees) {
  const angle = degrees * Math.PI / 360
  const dx = 21 * Math.sin(angle), y = 24 - 21 * Math.cos(angle)
  return `M21 24L${21 - dx} ${y}A21 21 0 0 1 ${21 + dx} ${y}Z`
}

export function tuningRange(input, { lens, sound, resize } = {}) {
  const key = input.dataset.tune
  input.oninput = () => {
    tune(key, +input.value)
    input.nextElementSibling.textContent = shown(key)
    input.ariaValueText = shown(key)
    if (key === 'lens') {
      input.previousElementSibling?.querySelector('.lensAngle path')?.setAttribute('d', lensShape(tuning.lens))
      lens(tuning.lens)
    }
    if (key === 'volume' || key === 'footsteps') sound(tuning.volume, tuning.footsteps)
  }
  if (key === 'resolution') input.onchange = () => resize(tuning.resolution)
}

function slider(key, words) {
  const [low, high, step] = ranges[key]
  return `<label>${words}<input type="range" min="${low}" max="${high}" step="${step}" value="${tuning[key]}" aria-valuetext="${shown(key)}" data-tune="${key}"><output>${shown(key)}</output></label>`
}

export function subtitleDuration() {
  return slider('subtitles', `<span>${tr('Длительность субтитров', 'Subtitle duration')}<small>${tr('Диалоги и чат', 'Conversations and chat')}</small></span>`)
}

export function freezeSummary(ms) {
  if (!ms) return tr('Пока нет записей', 'No pauses recorded yet')
  const duration = String(ms >= 1000 ? Math.round(ms) / 1000 : ms)
  return tr(
    `Самая долгая пауза ${duration.replace('.', ',')} ${ms >= 1000 ? 'с' : 'мс'}`,
    `Longest interval ${duration} ${ms >= 1000 ? 's' : 'ms'}`,
  )
}

export function tuningSheet({ touch, sound, enabled = true, labels = true, fullscreen, playing, freezes, icons = {} }) {
  const state = { ...tuning, enabled, labels, fullscreen }
  const names = {
    look: [tr('Скорость взгляда', 'Look speed')],
    invert: [tr('Обратный взгляд вверх и вниз', 'Invert up and down')],
    swipe: [tr('Палец поворачивает взгляд, а не вид', 'Swiping turns you, not the scenery')],
    stride: [tr('Shift включает и выключает бег', 'Shift switches running on and off')],
    lens: [tr('Поле зрения', 'Field of view')],
    calm: [tr('Меньше движения', 'Less motion'), playing
      ? tr('Без покачивания и тряски после перезагрузки', 'Reload to apply changes to sway and camera shake')
      : tr('Без покачивания камеры и тряски', 'Reduce sway and camera shake')],
    resolution: [tr('Разрешение 3D', '3D resolution'), tr('Снизьте для более плавной игры', 'Lower this for smoother play')],
    fullscreen: [tr('Полный экран', 'Fullscreen')],
    labels: [tr('Названия мест', 'Place names'), tr('На карте и на виде сверху', 'On the map and in 3D view')],
    compass: [tr('Компас на прогулке', 'Walking compass')],
    enabled: [tr('Звуки игры', 'Game sounds')],
    volume: [tr('Общая громкость', 'Master volume')],
    footsteps: [tr('Шаги', 'Footsteps')],
  }
  const row = key => {
    if (key === 'subtitles') return subtitleDuration()
    const diagram = key === 'lens' ? `<svg aria-hidden="true" class="lensAngle" width="38" height="26" viewBox="0 0 42 28">
      <path d="${lensShape(tuning.lens)}" fill="#84e0d342" stroke="#87e4d3" stroke-width="1.5"/>
      <circle cx="21" cy="24" r="3" fill="#ffda94"/></svg>` : ''
    const [name, note] = names[key], words = `<span>${diagram}${name}${note ? `<small>${note}</small>` : ''}</span>`
    if (!ranges[key]) return `<button role="switch" aria-checked="${state[key]}" data-tune="${key}">${words}<i class="switch"></i></button>`
    return slider(key, words)
  }
  const called = `<label><span>${tr('Ваше имя', 'Your name')}<small>${tr('Его видят друзья на прогулке', 'Friends on a walk see it')}</small></span><input type="text" maxlength="${longest}" value="${tuning.name}" data-tune="name" autocomplete="nickname" spellcheck="false"></label>`
  const recording = freezes ? `
    <button id="recordFreezes" role="switch" aria-checked="${freezes.enabled}">
      <span>${tr('Запись зависаний', 'Record freezes')}<small>${tr('От 250 мс. До 100 событий за сеанс, только на устройстве.', '250 ms or longer. Up to 100 events, kept on this device for this session.')}</small></span>
      <i class="switch"></i>
    </button>
    <button id="saveFreezes"><span>${tr('Скачать отчёт (JSON)', 'Save freeze report (JSON)')}
      <small id="freezeLongest">${freezeSummary(freezes.longestMs)}</small></span>
      <output id="freezeCount">${freezes.count}</output>
    </button>` : ''
  const groups = [
    ['controls', tr('Управление', 'Controls'), called + ['look', 'invert', touch ? 'swipe' : 'stride', 'lens'].map(row).join('')],
    ['display', tr('Экран', 'Display'), ['resolution', 'subtitles', ...(fullscreen == null ? [] : ['fullscreen']), 'labels', 'compass', 'calm'].map(row).join('') + recording],
  ]
  if (sound) groups.push(['audio', tr('Звук', 'Sound'), ['enabled', 'volume', 'footsteps'].map(row).join('')])
  const tabs = groups.map(([key, name], i) =>
    `<button role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${icons[key] ?? ''}${name}</button>`)
  const panels = groups.map(([key, , rows], i) =>
    `<div role="tabpanel" class="tuning" id="panel-${key}" aria-labelledby="tab-${key}" ${i ? 'hidden' : ''}>${rows}</div>`)
  return `<h2 id="settingsHeading">${tr('Настройки', 'Settings')}</h2>
    <div class="tuningTabs" role="tablist" aria-labelledby="settingsHeading">${tabs.join('')}</div>${panels.join('')}`
}

export function tuningTabs(modal) {
  const tabs = [...modal.querySelectorAll('[role=tab]')]
  function show(next) {
    for (const tab of tabs) {
      tab.tabIndex = tab === next ? 0 : -1
      tab.setAttribute('aria-selected', String(tab === next))
      modal.querySelector('#' + tab.getAttribute('aria-controls')).hidden = tab !== next
    }
    next.focus({ preventScroll: true })
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => show(tab)
    tab.onkeydown = e => {
      const index = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[e.key]
      if (index == null) return
      e.preventDefault()
      show(tabs[(index + tabs.length) % tabs.length])
    }
  })
}
