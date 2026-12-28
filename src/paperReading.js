import { story } from './gameMode.js'
import { doubleSided } from './paperIndex.js'

// A read and its discovery share one write. Turning a page never repeats
// a delivery, a payment or a punch.
export function readPaper(id, bag, day, reverse = false, readOrder) {
  if (!story() || !bag.hasPaper(id)) return false
  if (reverse) {
    if (id === 'calendarLeaf' && !doubleSided(id, bag)) return false
    const note = id === 'waybill' && bag.weighbill === 3 ? 'roll-back'
      : id === 'postmarks' && bag.postmarks.night ? 'post-line'
      : id === 'calendarLeaf' ? 'wagon-leaf' : null
    const learn = note && !bag.knows(note) ? () => bag.learn(note, true) : undefined
    return bag.markPaperSeen(id, true, learn)
  }
  if (id === 'railTicket' && (bag.railway === 1 || bag.railway === 2)) {
    // A stamp or a second service may change the face. Keep the time that
    // was actually read even when this ticket becomes a different one.
    const note = bag.railway === 1 ? 'outbound' : 'return'
    return bag.markPaperSeen(id, false, bag.knows(note) ? undefined : () => bag.learn(note, true))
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
