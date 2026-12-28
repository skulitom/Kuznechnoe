import { story } from './gameMode.js'

// A read and its discovery share one write. Turning a page never repeats
// a delivery, a payment or a punch.
export function readPaper(id, bag, day, reverse = false, readOrder) {
  if (!story() || !bag.hasPaper(id)) return false
  if (reverse) {
    const note = id === 'waybill' && bag.weighbill === 3 ? 'roll-back'
      : id === 'postmarks' && bag.postmarks.night ? 'post-line' : null
    const learn = note && !bag.knows(note) ? () => bag.learn(note, true) : undefined
    return bag.markPaperSeen(id, true, learn)
  }
  if (id === 'printout') return bag.readPrintout(day)
  if (id === 'fax') return bag.readFax(day)
  if (id === 'duplicate' && bag.claimStage === 'posted')
    return bag.markPaperSeen(id, false, () => bag.fileClaim('copy', bag.paperData(id), undefined, day))
  if (id === 'waybill' && bag.weighbill === 2)
    return bag.markPaperSeen(id, false, () => bag.fileWeighing(3))
  if (!bag.markPaperSeen(id)) return false
  if (id === 'workOrder') readOrder?.()
  return true
}
