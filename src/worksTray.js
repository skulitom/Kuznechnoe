// An unread sheet in hand no longer occupies the tray. The press stays
// accessible after the last delivery, even on later mornings.
export function nextSheet(s) {
  if (s.neural && s.weighbill === 2 && !s.hasWaybill) return 'printer'
  if (s.neural && s.benchFare === 'tray' && !s.hasBenchTicket) return 'ticket'
  if (s.hasEarnings) return 'earnings'
  if (s.neural && s.hasMail && !s.hasNotice) return 'mail'
  if (s.neural && s.weighbill === 3) return 'printer'
}
