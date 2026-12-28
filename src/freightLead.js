import { sampleWagon } from './wagonNumbers.js'

// This trail can start at the scales, at a calendar, on the platform or
// out at the bend. A sighting in a friend's save isn't one of those starts.
export function freightLead(bag) {
  if (!bag?.neural || bag.roomPrint || bag.roomOrder) return
  const knows = id => bag.knows?.(id)
  const press = knows('day-press') || knows('blank-press')
  if (!press && knows('granite-run')) return {
    task: 'siding',
    text: ['Осмотреть станок у путей', 'Examine the machine by the tracks'],
    detail: ['У поворота, где я сошёл, на чугунной станине выбито 7–20.',
      'There’s a cast-iron frame at the bend where I got off. Stamped 7–20.'],
  }
  if (!press && knows('spill')) return {
    task: 'spill',
    text: ['Пойти по следу щебня', 'Follow the spilled granite'],
    detail: ['На втором срезе у рельсов обронена жёлтая рукавица. Под вагоном такой же полосатый щебень, как на срезе.',
      'In the second layer there’s a yellow glove beside the track. The same striped chips lie under the wagon.'],
  }
  if (knows('sample') || knows('granite') || knows('blank-granite') || bag.loadInk || bag.loadPending) return
  const stamp = bag.paperSeen?.('rubbing', true)
  const train = knows('wagon-leaf') || bag.paperSeen?.('calendarLeaf', true)
  if (!stamp && !train) return
  return {
    task: 'sample',
    paper: stamp ? 'rubbing' : 'calendarLeaf',
    text: ['Найти вагон № ' + sampleWagon, 'Find wagon ' + sampleWagon],
    detail: stamp && train
      ? ['На оттиске с весов и на обороте календаря один и тот же номер. На листке что-то обведено красным.',
        'The scale rubbing and the calendar show the same wagon number. Somebody circled something in red on the leaf.']
      : stamp ? ['На обороте оттиска под ботинками — рыжий товарный вагон. Номер читается целиком.',
        'Below the boots on the scale rubbing there’s a rust-red wagon. I can read every digit.']
        : ['На календарном листке у рыжего товарного вагона обведена одна секция. На борту номер.',
          'On the calendar leaf, one bay of a rust-red wagon is circled. There’s a number on the side.'],
  }
}
