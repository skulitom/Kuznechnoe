import { story } from './gameMode.js'

// Reading either face is independent of taking the paper. Never repeat
// a delivery, a payment or a punch when paging through the folder.
export function readPaper(id, bag, day, reverse = false, readOrder) {
  if (!story() || !bag.hasPaper(id)) return false
  if (reverse) {
    if (id === 'waybill' && bag.weighbill === 3) bag.learn('roll-back')
    if (id === 'postmarks' && bag.postmarks.night) bag.learn('post-line')
    return true
  }
  if (id === 'fax') return bag.readFax(day)
  if (id === 'duplicate' && bag.claimStage === 'posted') {
    if (!bag.fileClaim('copy', bag.paperData(id))) return false
    bag.observeDate(day)
  }
  if (id === 'workOrder') readOrder?.()
  if (id === 'waybill' && bag.weighbill === 2) return bag.fileWeighing(3)
  return true
}
