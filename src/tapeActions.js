import { BoomBox, CassetteTape, CircuitBoard, Play, Square } from 'lucide'
import { fitIds, fitting, toolOf } from './fitPlan.js'
import { food } from './foodPlan.js'
import { tr } from './language.js'
import { choices } from './offers.js'
import { cassettes, deckId } from './tapeList.js'

export function tapeOffer(list, deck) {
  if (!list.length) return
  // Matching the location and contents prevents a guest's old choice
  // replacing a different part after someone else has used the deck.
  const subject = list[0].act === 'tape' ? 'case' :
    [deck.by, deck.x, deck.y, deck.z, deck.fit, deck.tape].join('/')
  return choices(list.map(what => {
    const { act, piece, tape, off } = what
    return { kind: 'tape', what, subject, intent: piece ? act + '-' + piece : tape != null ? act + '-' + tape : act, off }
  }))
}

export function tapeLabel({ act, tape, piece }, fit, menu) {
  const title = cassettes[tape]?.title, called = title && tr(`«${title[0]}»`, `“${title[1]}”`)
  if (act === 'fit' || act === 'unfit') {
    const old = fitIds[fit]
    const name = act === 'unfit' ? tr('Вынуть ', 'Take out the ') + tr(...food(piece).ask)
      : fitting(deckId, piece) === undefined ? tr('Попробовать ', 'Try the ') + tr(...food(piece).ask)
      : menu && old ? tr(...food(old).name) + ' → ' + tr(...food(piece).name)
        : tr('Вставить ', 'Put in the ') + tr(...food(piece).ask)
    return [name, CircuitBoard, { item: piece }]
  }
  if (act === 'take') return [tr('Взять ', 'Take the ') + tr(...(toolOf(deckId, fit) ?? food(deckId)).ask), BoomBox]
  if (act === 'stop') return [tr('Остановить кассету', 'Stop the tape'), Square]
  if (act === 'play') return [tr('Включить кассету', 'Play the tape'), Play]
  if (act === 'tape') return [tr('Взять кассету ', 'Take ') + called, CassetteTape]
  if (act === 'chosen' || act === 'insert') return [tr('Вставить ', 'Put in ') + called, CassetteTape]
  return [tr('Выбрать кассету', 'Choose a cassette'), CassetteTape]
}
