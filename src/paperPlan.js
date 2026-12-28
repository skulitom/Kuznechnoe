import { posters } from './posterPlan.js'

// The fax keeps its original shortcut. All other loose sheets share a
// numbered folder, including the actual strips torn from posters.
export const stripId = name => 'strip' + name
export const doorPapers = ['duplicate', 'tracing-call']
export const folderName = ['Бумаги', 'Papers']
export const tracingIds = ['air', 'call', 'shift', 'ice'].map(id => 'tracing-' + id)

// One order for the folder, quick keys and page counter.
const sections = [
  [['Почта', 'Post'], {
    envelope: ['Конверт', 'Envelope'],
    duplicate: ['Копия', 'Duplicate'],
    reply: ['Ответ из принтера', 'Printer reply'],
    mail: ['Извещение', 'Collection notice'],
    receipt: ['Квитанция', 'Collection receipt'],
    postmarks: ['Штемпели', 'Postmarks'],
  }],
  [['Билеты и маршруты', 'Travel'], {
    freight: ['Обратная бирка', 'Freight tag'],
    railTicket: ['Билет', 'Rail ticket'],
    luggageTag: ['Багажная бирка', 'Luggage tag'],
    summitCopy: ['Вкладыш', 'Summit insert'],
    summitSketch: ['Зарисовки с вершин', 'Summit sketches'],
    summitPass: ['Горный проездной', 'Summit pass'],
  }],
  [['Смена', 'Shift'], {
    earnings: ['Ведомость', 'Earnings statement'],
    workOrder: ['Наряд', 'Work order'],
    rubbing: ['Оттиск с весов', 'Scale rubbing'],
    benchTicket: ['Обратный талон', 'Return ticket'],
    meterStrip: ['Ленты счётчика', 'Meter strips'],
    waybill: ['Накладная', 'Waybill'],
    counterfoil: ['Корешок накладной', 'Counterfoil'],
    carbonCopy: ['Копия остановки', 'Carbon stop'],
  }],
  [['Оттиски', 'Prints'], {
    coupons: ['Талоны из люков', 'Thermal coupons'],
    impressions: ['Копировальная петля', 'Carbon loop'],
  }],
  [['Коты', 'Cats'], {
    ownerNote: ['Записка хозяйки Тишки', 'Note from Tishka’s owner'],
    ...Object.fromEntries(posters.map(p => [stripId(p.name), [`Корешок · ${p.called[0]}`, `Strip · ${p.name}`]])),
  }],
  [['В городе', 'Around town'], {
    printout: ['Распечатка', 'Printout'],
    calendarLeaf: ['Листок календаря', 'Calendar leaf'],
    'tracing-air': ['Копия · Лестница', 'Tracing · Stairs'],
    'tracing-call': ['Копия · Почтовые ящики', 'Tracing · Mailboxes'],
    'tracing-shift': ['Копия · Дежурная', 'Tracing · Duty room'],
    'tracing-ice': ['Копия · Двор', 'Tracing · Yard'],
  }],
]
export const paperNames = Object.assign({ fax: ['Факс · Вывоз', 'Collection fax'] }, ...sections.map(([, names]) => names))
export const paperIds = Object.keys(paperNames)
export const isPaper = id => typeof id === 'string' && Object.hasOwn(paperNames, id)
export const paperSlot = id => id === 'fax' ? id : 'papers'

export function paperGroups(ids) {
  const owned = new Set(ids)
  return sections.map(([label, names]) => [label, Object.keys(names).filter(id => owned.has(id))])
    .filter(([, members]) => members.length)
}

// Only loose pickups need their own save entry. Receipts, passes and other
// earned papers follow the original transaction, even for an older save.
export const looseIds = ['fax', 'envelope', 'duplicate', 'reply', 'earnings', 'mail', 'summitCopy',
  'workOrder', 'benchTicket', 'waybill', ...tracingIds, ...posters.map(p => stripId(p.name))]
export const dailyPapers = ['fax', 'earnings', 'mail', 'printout']
