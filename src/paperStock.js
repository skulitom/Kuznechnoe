// Papers of the same cut share a fitted glove, even when their writing differs.
const cuts = {
  printout: 'page', fax: 'slip', envelope: 'envelope', duplicate: 'carbon', reply: 'return',
  earnings: 'receipt', mail: 'envelope', receipt: 'receipt', postmarks: 'stamps',
  freight: 'tag', railTicket: 'ticket', luggageTag: 'tag', summitCopy: 'carbon',
  summitPass: 'stamps', workOrder: 'order', rubbing: 'strip', benchTicket: 'ticket',
  meterStrip: 'strip', waybill: 'printer', counterfoil: 'ticket', carbonCopy: 'carbon',
  coupons: 'tag', impressions: 'stamps', calendarLeaf: 'calendar',
}
export const paperCut = id => cuts[id] ?? (id.startsWith('strip') ? 'strip' : 'note')

// Width and height in millimetres, followed by the stock colour.
const stock = {
  page: [168, 188, 0xfffdf6], slip: [168, 188, 0xf8eed3], printer: [168, 188, 0xc8e4df], return: [168, 188, 0xf3dda9],
  envelope: [156, 96, 0xefd7ad], ticket: [144, 80, 0xf4cd89],
  strip: [114, 48, 0xf8ebc4], tag: [76, 126, 0xeabc62],
  calendar: [127, 154, 0xfff2dc], receipt: [100, 168, 0xffefcb],
  carbon: [148, 103, 0xbcdeda], stamps: [132, 155, 0xd8e8df],
  note: [132, 138, 0xf5ebc7], order: [143, 165, 0xd2dfb4],
}
export const paperStock = id => stock[paperCut(id)]

const tray = { slip: 'fax', return: 'reply', printer: 'waybill', ticket: 'benchTicket' }
export const printerSheet = page => tray[page] ?? page
