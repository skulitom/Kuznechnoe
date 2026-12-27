// Exercise the same transitions as the walk before testing downstream tools.
export function deliver(bag) {
  bag.observeDate(1)
  bag.observeDate(2)
  if (bag.claimStage === 'sent') return true
  return bag.fileClaim('pine', '118541,11423') && bag.fileClaim('copy', '118830,11534') &&
    bag.fileClaim('tune', 5) && bag.liftSlip(2)
}

export function collectToken(bag) {
  return deliver(bag) && bag.takeToken() && (bag.tokenOpen || bag.studyToken())
}
