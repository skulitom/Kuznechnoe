import { posters } from './posterPlan.js'

// The fax keeps its original shortcut. All other loose sheets share a
// numbered folder, including the actual strips torn from posters.
export const stripId = name => 'strip' + name
export const tracingIds = ['air', 'call', 'shift', 'ice'].map(id => 'tracing-' + id)
export const paperNames = {
  fax: ['Факс без подписи', 'Unsigned fax'],
  envelope: ['Конверт', 'Envelope'],
  duplicate: ['Копия', 'Duplicate'],
  reply: ['Ответ из принтера', 'Printer reply'],
  earnings: ['Ведомость', 'Earnings statement'],
  mail: ['Извещение', 'Collection notice'],
  receipt: ['Квитанция', 'Collection receipt'],
  postmarks: ['Штемпели', 'Postmarks'],
  freight: ['Обратная бирка', 'Freight tag'],
  railTicket: ['Билет', 'Rail ticket'],
  luggageTag: ['Багажная бирка', 'Luggage tag'],
  summitCopy: ['Вкладыш', 'Summit insert'],
  summitSketch: ['Зарисовки с вершин', 'Summit sketches'],
  summitPass: ['Горный проездной', 'Summit pass'],
  workOrder: ['Наряд', 'Work order'],
  rubbing: ['Оттиск с весов', 'Scale rubbing'],
  benchTicket: ['Обратный талон', 'Return ticket'],
  meterStrip: ['Ленты счётчика', 'Meter strips'],
  waybill: ['Накладная', 'Waybill'],
  counterfoil: ['Корешок накладной', 'Counterfoil'],
  carbonCopy: ['Копия остановки', 'Carbon stop'],
  coupons: ['Талоны из люков', 'Thermal coupons'],
  impressions: ['Копировальная петля', 'Carbon loop'],
  calendarLeaf: ['Листок календаря', 'Calendar leaf'],
  ownerNote: ['Записка хозяйки Тишки', 'Note from Tishka’s owner'],
  'tracing-air': ['Копия · Лестница', 'Tracing · Stairs'],
  'tracing-call': ['Копия · Почтовые ящики', 'Tracing · Mailboxes'],
  'tracing-shift': ['Копия · Дежурная', 'Tracing · Duty room'],
  'tracing-ice': ['Копия · Двор', 'Tracing · Yard'],
  ...Object.fromEntries(posters.map(p => [stripId(p.name), [`Корешок · ${p.called[0]}`, `Strip · ${p.name}`]])),
}
export const paperIds = Object.keys(paperNames)
export const isPaper = id => typeof id === 'string' && Object.hasOwn(paperNames, id)
export const paperSlot = id => id === 'fax' ? id : 'papers'

// Only loose pickups need their own save entry. Receipts, passes and other
// earned papers follow the original transaction, even for an older save.
export const looseIds = ['fax', 'envelope', 'duplicate', 'reply', 'earnings', 'mail', 'summitCopy',
  'workOrder', 'benchTicket', 'waybill', ...tracingIds, ...posters.map(p => stripId(p.name))]
export const dailyPapers = ['fax', 'earnings', 'mail']
