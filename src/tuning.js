import { readPreference, savePreference } from './conditions.js'
import { tr } from './language.js'

// What a player sets to taste. Kept like the other preferences, as kuznechnoe.<name>.
const ranges = { look: [.3, 2.5, .1, 1], lens: [80, 115, 1, 96], volume: [0, 1, .05, 1] }
const flags = ['invert', 'swipe', 'stride', 'calm']
export const tuning = {}
for (const [key, [low, high, , usual]] of Object.entries(ranges)) {
  const saved = Number.parseFloat(readPreference(key) ?? '')
  tuning[key] = saved >= low && saved <= high ? saved : usual
}
for (const key of flags) tuning[key] = readPreference(key) === 'true'

export function tune(key, value) {
  tuning[key] = value
  savePreference(key, value)
}
export const shown = key => key === 'look' ? '×' + tuning.look.toFixed(1) : key === 'lens' ? tuning.lens + '°' : Math.round(tuning.volume * 100) + '%'

export function tuningSheet({ touch, sound }) {
  const names = {
    look: [tr('Скорость взгляда', 'Look speed')],
    invert: [tr('Обратный взгляд вверх и вниз', 'Invert up and down')],
    swipe: [tr('Палец поворачивает взгляд, а не вид', 'Swiping turns you, not the scenery')],
    stride: [tr('Shift включает и выключает бег', 'Shift switches running on and off')],
    lens: [tr('Поле зрения', 'Field of view')],
    calm: [tr('Меньше движения', 'Less motion'), tr('Без покачивания и тряски. После перезагрузки', 'No swaying or shaking. After a reload')],
    volume: [tr('Громкость', 'Volume')],
  }
  const row = key => {
    const [name, note] = names[key], words = `<span>${name}${note ? `<small>${note}</small>` : ''}</span>`
    if (!ranges[key]) return `<button role="switch" aria-checked="${tuning[key]}" data-tune="${key}">${words}<i class="switch"></i></button>`
    const [low, high, step] = ranges[key]
    return `<label>${words}<input type="range" min="${low}" max="${high}" step="${step}" value="${tuning[key]}" data-tune="${key}"><output>${shown(key)}</output></label>`
  }
  const list = ['look', 'invert', touch ? 'swipe' : 'stride', 'lens', 'calm', ...(sound ? ['volume'] : [])]
  return `<h2>${tr('Настройки', 'Settings')}</h2><div class="tuning">${list.map(row).join('')}</div>`
}
