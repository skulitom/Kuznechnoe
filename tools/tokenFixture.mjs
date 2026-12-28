import { readPaper } from '../src/paperReading.js'

export function addressPrinter(bag, day = 1) {
  return bag.fileClaim('pine', '118541,11423') && bag.takePaper('duplicate', '118830,11534') &&
    readPaper('duplicate', bag, day) && bag.fileClaim('tune', 5) && bag.fileClaim('feed')
}

export function acceptFax(bag, day = 1) {
  return bag.takePaper('fax') && readPaper('fax', bag, day)
}

// Exercise the same transitions as the walk before testing downstream tools.
export function deliver(bag) {
  bag.observeDate(1)
  bag.observeDate(2)
  if (bag.claimStage === 'sent') return true
  return addressPrinter(bag) && acceptFax(bag, 2) && bag.liftSlip(2)
}

export function collectToken(bag) {
  return deliver(bag) && bag.takeToken() && (bag.tokenOpen || bag.studyToken())
}
