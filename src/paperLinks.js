import { bagArt } from './bagArt.js'
import { tr } from './language.js'
import { paperNames } from './paperPlan.js'

const observations = {
  slip: 'fax', addressed: 'fax', tuned: 'duplicate', duplicate: 'duplicate', 'cat-sketch': 'duplicate', fold: 'reply',
  'post-night': 'postmarks', 'post-line': 'postmarks', 'post-express': 'postmarks', 'post-match': 'postmarks',
  luggage: 'luggageTag', 'bag-tag': 'luggageTag', 'tag-ring': 'luggageTag', freight: 'freight', receipt: 'receipt', 'class-list': 'receipt', 'class-seat': 'receipt', summit: 'summitPass', 'carbon-copy': 'carbonCopy',
  dispatch: 'workOrder', rock: 'rubbing', 'zero-load': 'rubbing', pulse: 'meterStrip', circuit: 'meterStrip', print: 'waybill', 'roll-back': 'waybill',
  'wagon-leaf': 'calendarLeaf', 'wagon-stamp': 'rubbing', 'granite-proof': 'calendarLeaf',
  counterfoil: 'counterfoil', outbound: 'railTicket', return: 'railTicket', rail: 'railTicket',
  'carbon-echo': 'impressions', 'carbon-station': 'impressions', 'carbon-scales': 'impressions',
  'carbon-fold': 'impressions', 'carbon-complete': 'impressions',
}

export function observationSheet(id) {
  return id.startsWith('compare-') ? 'impressions' : observations[id]
}

export function leadSheet(task, bag) {
  if (task === 'token' && !bag.hasToken && !bag.linked) {
    const stage = bag.claimStage
    if (!stage && bag.hasPaper?.('envelope')) return 'envelope'
    if (stage === 'slip' || bag.needsFax) return 'fax'
    if (stage === 'posted' || stage === 'copy' || stage === 'tuned') return 'duplicate'
    if (stage === 'pending' || stage === 'return') return bag.hasPaper?.('reply') ? 'reply' : bag.hasPaper?.('fax') ? 'fax' : 'duplicate'
  }
  if (task === 'quarry') return ['waybill', 'meterStrip', 'rubbing', 'workOrder', 'benchTicket', 'summitPass'].find(id => bag.hasPaper?.(id))
  if (task === 'imprint') return 'waybill'
  if (task === 'railway') return 'railTicket'
  if (task === 'post-line' || task === 'post') return 'postmarks'
}

// An archived observation can outlive the sheet. Never make a new copy
// from an entry in the notebook or a lead supplied by a crewmate.
export function paperLink(id, bag, icon) {
  if (!id || !bag.hasPaper?.(id)) return ''
  return `<button type="button" class="leadInspect" data-examine="${id}">${bagArt({ id }) || icon}${tr('Осмотреть', 'Inspect')} · ${tr(...paperNames[id])}</button>`
}
