import { Coffee, Crown, Droplets, Eye, Grab, Hand, LogOut, NotebookPen, Pencil, RefreshCw, Unlink, BatteryLow, FlagTriangleRight } from 'lucide'
import { tr } from './language.js'
import { Plantain } from './plantainIcon.js'
import { Rope } from './ropeIcon.js'

// What friends are up to, as a small picture in the disc with their number: it turns over for a
// moment and shows the number again. What goes on for longer stands beside it. The words are for
// those who have the page read out to them.
const kinds = {
  wave: [Hand, 'машет рукой', 'waved'],
  found: [Eye, 'вас видит', 'found you'],
  left: [LogOut, 'уходит', 'left'],
  lead: [Crown, 'теперь ведёт', 'leads now'],
  leaf: [Plantain, 'подорожник', 'plantain leaf'],
  tea: [Coffee, 'угощает вас чаем', 'poured you some tea'],
  water: [Droplets, 'открывает воду', 'is using the water'],
  signed: [NotebookPen, 'пишет в тетради', 'signed the notebook'],
  pen: [Pencil, 'рисует на карте', 'is drawing on the map'],
  rope: [Rope, 'на верёвке с вами', 'is on the rope with you'],
  held: [Grab, 'верёвка держит', 'the rope holds'],
  slack: [Unlink, 'верёвку никто не держит', 'nobody holds the rope'],
  weak: [BatteryLow, 'еле держится', 'is barely holding on'],
  top: [FlagTriangleRight, 'наверху', 'is up'],
  old: [RefreshCw, 'старая версия, пусть обновит страницу', 'older version, ask them to reload'],
}
export const markKinds = Object.keys(kinds)
export const markWords = kind => tr(kinds[kind][1], kinds[kind][2])

// `number` is what is in the disc otherwise.
export function friendMark(badge, icon, number) {
  const disc = badge.querySelector('.playerNumber'), beside = badge.querySelector('.mark')
  let lasting = null, brief = null, until = 0, inDisc = null, atSide = null
  return {
    // For so many seconds, or until it is taken away again with null.
    put(kind, seconds, now = performance.now()) {
      if (kind === null || seconds === Infinity) lasting = kind
      else [brief, until] = [kind, now + 1000 * seconds]
    },
    clear() {
      lasting = brief = null
      this.show()
    },
    // `also` is what stands there when nothing else does.
    show(also = null, now = performance.now()) {
      if (now >= until) brief = null
      if (inDisc !== brief) {
        inDisc = brief
        disc.innerHTML = brief ? icon(kinds[brief][0], 17) : number
        badge.classList.toggle('marked', !!brief)
      }
      const side = lasting ?? also
      if (atSide !== side) {
        atSide = side
        beside.innerHTML = side ? icon(kinds[side][0], 17) : ''
      }
    },
    get kind() { return brief ?? lasting },
    get words() { return [brief, atSide].filter(Boolean).map(markWords).join(' · ') },
  }
}
