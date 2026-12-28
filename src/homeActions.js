import { Coffee, CookingPot, Droplets } from 'lucide'
import { recipes } from './cookPlan.js'
import { flaskOptions, needsTea } from './flask.js'
import { food } from './foodPlan.js'
import { tr } from './language.js'
import { choices } from './offers.js'
import { cookingPrompt } from './walkPrompt.js'

// A tap still works when there's no flask. With the water running, the
// player can either fill the flask or shut off the shared tap.
export function sinkOffer(s, bag, tap, free) {
  const turn = { kind: 'water', what: tap, off: tap.off, intent: tap.act, subject: 'sink' }
  if (tap.act !== 'off' || !free() || !flaskOptions(s, bag).fill) return turn
  return choices([{ kind: 'flask', what: 'fill', intent: 'fill', subject: 'sink', off: tap.off }, turn])
}

export function teaOffer(s, bag, tea, free) {
  const what = tea.target()
  const ordinary = what && { kind: 'tea', what, off: what.off }
  if (what && what.act !== 'boil' && what.act !== 'brew' || !tea.atKettle() || !free()) return ordinary
  const list = []
  const add = (kind, intent) => list.push({ kind, intent, what: intent, subject: 'kettle', off: 0 })
  const heat = what?.act === 'brew' && flaskOptions(s, bag).heat
  if (heat && s.food !== 'thermos') add('flask', 'heat')
  if (needsTea(s, bag) && !s.pot) add('refill', 'thermos')
  if (heat && s.food === 'thermos') add('flask', 'heat')
  if (ordinary) list.push({ ...ordinary, intent: what.act, subject: 'kettle' })
  return choices(list)
}

export function stoveOffer(kitchen, free) {
  if (!free()) return
  return choices(kitchen.options().map(what => ({
    kind: 'dish', what, off: what.bowl ? .05 : 0,
    intent: what.missing ? 'missing' : what.ready ? 'serve' : what.from ?? 'thermos',
    subject: what.bowl ? 'bowl' : what.dish,
  })))
}

export function homeLabel({ kind, what, more }, menu) {
  if (kind === 'water') return [what.act === 'off' ? tr('Закрыть кран', 'Turn off the tap') : tr('Открыть кран', 'Turn on the tap'), Droplets]
  if (kind === 'flask') return [what === 'fill' ? tr('Набрать воду во флягу', 'Fill flask') :
    tr('Нагреть воду во фляге', 'Heat flask water'), Droplets, { item: 'flask' }]
  if (kind === 'refill' || what.flask) return [tr('Налить чай в термос', 'Refill thermos with tea'), Coffee, { item: 'thermos' }]
  if (kind === 'tea') return [what.act === 'boil' ? tr('Поставить чайник', 'Put the kettle on') : tr('Заварить чай', 'Brew the tea'), Coffee]
  const name = what.missing ? tr('Нужны продукты · Открыть рецепты', 'Missing ingredients · Open recipes') :
    what.ready ? tr('Взять ', 'Take ') + tr(...food(what.dish).ask) : tr(...recipes.get(what.dish).ask)
  // Several brands of tea or species of mushrooms can make the same dish.
  const detail = (menu || more) && food(what.from) ? ' · ' + tr(...food(what.from).name) : ''
  return [name + detail, CookingPot, cookingPrompt(what)]
}
