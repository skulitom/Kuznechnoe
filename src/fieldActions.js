import { Bandage, Footprints } from 'lucide'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { choices } from './offers.js'
import { canChangeShoes, shoeNames } from './shoes.js'

// Aimed objects take priority. Sinking is obvious, otherwise the player
// looks down at their feet to tend a cut or change traction.
export function fieldOffer(s, bag, player, aid, available) {
  const down = s.pitch >= 1.05
  if (!(down || s.stuck) || s.seat || s.seatMotion || !canChangeShoes(s) || !available()) return
  const list = []
  function shoes(what, subject) {
    if (story() && s.shoes !== what && bag.hasPair(what))
      list.push({ kind: 'footwear', what, intent: what, subject, off: Infinity })
  }
  if (s.stuck === 'bog') shoes('rubber', 'bog')
  if (s.stuck === 'snow') shoes('felt', 'snow')
  if (down && aid?.canBandage())
    list.push({ kind: 'bandage', what: true, intent: 'bandage', subject: 'self', off: Infinity })
  // onIce covers lake water. The rink and frozen streams also have an
  // ice surface, except when a bridge or roof supports the player.
  if (down && s.season === 3 && !s.stuck && !player.onRoof && (s.onIce || player.sled.ice(s.x, s.z))) {
    const v = player.velocity()
    if (Math.hypot(v.x, v.z) < .3) {
      if (bag.craftGrade('cleats') && (s.cleatsGrade || s.shoes !== 'studs')) {
        const what = s.cleatsGrade ? 'unclip' : 'fit'
        list.push({ kind: 'cleats', what, intent: what, subject: 'ice', off: Infinity })
      }
      shoes('studs', 'ice')
    }
  }
  return choices(list)
}

export function fieldLabel({ kind, what }) {
  if (kind === 'bandage') return [tr('Перевязать порез', 'Bandage cut'), Bandage]
  if (kind === 'cleats') return [what === 'fit' ? tr('Пристегнуть шипы', 'Fit cleats') : tr('Снять шипы', 'Remove cleats'), Footprints]
  return [tr('Надеть', 'Put on') + ' · ' + tr(...shoeNames[what]), Footprints, { garment: what }]
}
