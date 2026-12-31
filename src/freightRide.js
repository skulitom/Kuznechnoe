import { binKey } from './claimPlan.js'
import { freightLabel } from './freightLabel.js'
import { freightLanding, freightRadius } from './freightLanding.js'
import { story } from './gameMode.js'
import { titleOf } from './items.js'
import { tr } from './language.js'

// A removed opening strands its tag. Reissue it only with a new night
// delivery between two known openings, in the same save as the parcel.
export function collectParcel(bag, source, id, gear, bins) {
  const live = key => bins?.some(b => binKey(b) === key)
  return bag.collect(source, id, gear, (sender, held) => live(source) && live(sender) && (!held || !live(held)))
}

// Look up the original opening again on each visit. The number on a bin
// can change when new buildings are added. Never travel to saved coordinates.
export function freightStop(s, bag, bins) {
  if (!story() || !s.neural || !s.overnight?.gear || !bag.bay) return
  const address = bag.freight
  if (!address) return
  return bins?.find(b => binKey(b) === address.source)
}

export function freightPaper(s, bag, bins, bearingTo) {
  const bin = freightStop(s, bag, bins)
  if (!bin) return ''
  const bearing = bearingTo ? bearingTo(bin) : Math.round(Math.hypot(bin.x - s.x, bin.z - s.z)) + tr(' м', ' m')
  return freightLabel(String(bin.i + 1).padStart(3, '0'), titleOf(bag.freight.id), bearing)
}

export function boardFreight(s, bag, bins, player, others, blocked, slot) {
  const bin = freightStop(s, bag, bins)
  if (!bin || s.mode !== 'walk') return { error: tr('Посадка только на прогулке.', 'Board while out walking.') }
  if (blocked) return { error: blocked }
  if (Math.hypot(s.x - bin.x, s.z - bin.z) <= freightRadius) return { error: tr('Ты уже у этого бака. Поездка сохранена.',
    'Already at this bin. The ride is still yours.') }
  const at = freightLanding(bin, player, others, slot, s)
  if (!at) return { error: tr('Крышка занята. Бирка остаётся у тебя.', 'The lid is busy. Keep your tag and try again.') }
  const source = binKey(bin)
  if (!bag.useFreight(source, s.overnight.gear)) return { error: tr('Не удалось сохранить поездку. Бирка цела.',
    'Couldn’t save the trip. Your tag is intact.') }
  return { at, source }
}
