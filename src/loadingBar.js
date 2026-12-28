import { tr } from './language.js'

// Downloads fill the first part of the bar, one file at a time, and building
// the town fills the rest. Each stage starts at its share of the building work.
const downloads = 0.5
const stages = {
  terrain: [0, () => tr('Создаём рельеф…', 'Shaping the landscape…')],
  town: [0.08, () => tr('Строим посёлок…', 'Building the town…')],
  forest: [0.47, () => tr('Сажаем лес…', 'Planting the forest…')],
  lights: [0.74, () => tr('Настраиваем освещение…', 'Preparing the lighting…')],
}
const order = Object.keys(stages)

// A lobby shows the work that continues after the usual landscape bar
// fills. The final few percent belong to the actual first frame.
const preparation = {
  rooms: [.78, () => tr('Обставляем комнаты…', 'Furnishing the rooms…')],
  items: [.83, () => tr('Раскладываем вещи…', 'Placing items…')],
  surfaces: [.86, () => tr('Готовим материалы…', 'Preparing materials…')],
  textures: [.90, () => tr('Загружаем текстуры…', 'Loading textures…')],
  bedroom: [.93, () => tr('Готовим квартиру…', 'Preparing the flat…')],
}

export function loadingBar(root, { wait = painted, pass = turn, report } = {}) {
  const bar = root.querySelector('[role=progressbar]'), fill = bar.firstElementChild
  let files = 0, arrived = 0, built = 0, shown = 0, warming = false
  // The browser moves the bar by itself while the page is busy building, so
  // aim for the end of the stage and slow down on the way there.
  function draw(busy) {
    const share = files ? arrived / files : 0
    shown = Math.max(shown, share * downloads + built * (1 - downloads))
    bar.setAttribute('aria-valuenow', String(Math.round(shown * 100)))
    fill.style.transitionDuration = busy ? '8s' : ''
    fill.style.transform = `scaleX(${shown.toFixed(4)})`
    if (!warming) report?.(shown * .75, root.querySelector('span').textContent)
  }
  return {
    get value() { return shown },
    interactive: !!report,
    prepare: report && (stage => {
      warming = true
      const [part, label] = preparation[stage]
      report(part, label())
    }),
    async fetching(file) {
      files++
      const result = await file
      arrived++
      draw(built > 0)
      return result
    },
    stage(name) {
      performance.mark('loading-' + name)
      const [, label] = stages[name], next = stages[order[order.indexOf(name) + 1]]
      root.querySelector('span').textContent = label()
      built = next ? next[0] : 1
      draw(true)
      // By the planting the graphics card has a queue of programs and pictures, and a
      // new frame would only come after all of them. The bar is moving already, so go on.
      return name === 'forest' || name === 'lights' ? pass() : wait()
    },
  }
}

const turn = () => new Promise(resolve => setTimeout(resolve))

// Let the new text and the moving bar reach the screen before a long pass. A
// tab in the background never paints, so do not depend on it.
function painted() {
  return new Promise(resolve => {
    const late = setTimeout(resolve, 60)
    requestAnimationFrame(() => setTimeout(() => {
      clearTimeout(late)
      resolve()
    }))
  })
}
