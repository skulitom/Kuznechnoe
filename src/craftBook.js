import { ArrowLeft, Check, Hammer, LockKeyhole } from 'lucide'
import { craftArt } from './craftArt.js'
import { canCraft, craftStep, matchesPart, projectIds, projects } from './craftPlan.js'
import { tr } from './language.js'

const materials = {
  sticks: [['Палка', 'Stick'], ['Ищите под деревьями в лесу.', 'Look under trees in the woods.']],
  wrapper: [['Обёртка', 'Wrapper'], ['Доешьте шоколадку «Алёнка».', 'Finish an Alyonka chocolate bar.']],
  carton: [['Пакет от молока', 'Empty carton'], ['Допейте молоко из пакета.', 'Finish a carton of milk.']],
  pack: [['Пустая пачка', 'Empty packet'], ['Доешьте пачку сухариков.', 'Finish a packet of croutons.']],
  bottle: [['Пустая бутылка', 'Empty bottle'], ['Допейте лимонад или воду.', 'Finish a bottle of water or soda.']],
  tin: [['Жестянка', 'Empty tin'], ['Доешьте горошек или сгущёнку.', 'Finish a tin of peas or condensed milk.']],
  cup: [['Пустой стаканчик', 'Empty cup'], ['Доешьте йогурт «Чудо» или сметану.', 'Finish a Chudo yogurt or sour cream.']],
}
const tools = {
  light: ['Фонарик', 'Flashlight'],
  pouch: ['Подсумок', 'Belt pouch'],
  pole: ['Посох', 'Walking pole'],
}

// One card per tool. The material is an exact inventory id by the time the
// button is drawn, so clicking it can never spend a replacement after a trade.
export function craftBook(s, bag, icon) {
  const empties = bag.rests().filter(id => !bag.lent.has(id))
  const walking = s.mode === 'walk'
  const card = id => {
    const grade = bag.craftGrade(id)
    const complete = grade === projects[id].length
    const next = craftStep(id, grade + 1)
    const find = kind => empties.find(p => matchesPart(p, kind))
    const part = next && find(next.material)
    const base = next?.base === 'carton' ? find('carton') : next?.base
    const ready = walking && part && canCraft(bag, id, grade + 1, part, base)
    const missing = []
    function row(step, index) {
      const made = index < grade, locked = index > grade
      const cost = kind => {
        const have = kind === 'sticks' ? bag.stackSize(kind) > 0 : !!find(kind)
        if (!have && !locked) missing.push(tr(...materials[kind][1]))
        return `<span class="${!locked && have ? 'supplied' : ''}">${!locked && have ? icon(Check, 13) : ''}1 × ${tr(...materials[kind][0])}</span>`
      }
      return `<li class="${made ? 'done' : locked ? 'later' : 'now'}">
        <i>${made ? icon(Check, 16) : locked ? icon(LockKeyhole, 13) : index + 1}</i>
        <div><b>${tr(...step.name)}</b><p>${tr(...step.effect)}</p>
        ${made ? '' : `<div class="craftCost">${materials[step.base] ? cost(step.base) : ''}${cost(step.material)}</div>`}</div>
      </li>`
    }
    const steps = projects[id].map(row).join('')
    const action = grade || id === 'light' ? tr('Улучшить', 'Upgrade') : tr('Собрать', 'Craft')
    const label = next ? tr(...next.name) : tr(...tools[id])
    return `<article data-project="${id}" tabindex="-1">
      <div class="craftTitle"><div><h3>${tr(...tools[id])}</h3><span>${grade} / ${projects[id].length}</span></div>
        ${craftArt(id, grade || 1)}</div>
      <ol>${steps}</ol>
      <div class="craftAction">
        ${complete ? `<strong>${icon(Check, 16)}${tr('Готово', 'Fully upgraded')}</strong>` :
          `<p>${walking ? missing.join(' ') : tr('Перейдите в прогулку.', 'Switch to Walk to craft.')}</p>
          <button data-make="${id}" data-grade="${grade + 1}" data-part="${part ?? ''}" data-base="${base ?? ''}" ${ready ? '' : 'disabled'}
            aria-label="${action} · ${label}">${icon(Hammer, 16)}${action}</button>`}
      </div>
    </article>`
  }
  return `<div class="craftHead">
    <button data-craft-back aria-label="${tr('К инвентарю', 'Back to inventory')}">${icon(ArrowLeft, 19)}</button>
    <h2>${tr('Мастерская', 'Crafting')}</h2>
  </div><section class="craftBody">
    <p role="status">${tr('Инструменты всегда с собой и не занимают ячеек. Фонарик включается клавишей F.',
      'Your tools work automatically and take no bag space. Press F to use the flashlight.')}</p>
    <div class="craftCards">${projectIds.map(card).join('')}</div>
  </section>`
}
