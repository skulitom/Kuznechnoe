import { Coffee, CupSoda, Hand, HandHelping, Leaf } from 'lucide'
import { tr } from './language.js'
import { choices } from './offers.js'
import { Plantain } from './plantainIcon.js'
import { askFor } from './tossPlan.js'

export function palOffer(list, visit, aim) {
  if (!list.length) return
  const { friend } = list[0], who = visit(friend.slot), off = aim(friend)
  return choices(list.map(what => ({ kind: 'pal', what, visit: who, off, intent: what.act, subject: who })))
}

export function palLabel({ what: pal }, nameOf) {
  const name = ' · ' + nameOf(pal.friend.slot)
  if (pal.act === 'found') return [tr('Нашёл!', 'Found you!'), Hand]
  if (pal.act === 'five') return [(pal.cancel ? tr('Опустить руку', 'Lower hand') : pal.back ?
    tr('Ответить на «дай пять»', 'High five back') : tr('Дать пять', 'High five')) + name, Hand]
  if (pal.act === 'clink') return [(pal.cancel ? tr('Опустить напиток', 'Lower drink') : pal.back ?
    tr('Чокнуться в ответ', 'Clink back') : tr('Чокнуться', 'Clink')) + name, CupSoda]
  if (pal.act === 'bur') return [tr('Снять репей', 'Pick off a bur') + name, Leaf]
  if (pal.act === 'leaf') return [tr('Приложить подорожник', 'Plantain leaf for') + name, Plantain, { item: 'leaves' }]
  if (pal.act === 'pour') return [tr('Налить чаю', 'Pour tea') + name, Coffee, { item: 'thermos' }]
  return [tr('Отдать ', 'Give ') + tr(...askFor(pal.k)) + name, HandHelping, { item: pal.k }]
}
