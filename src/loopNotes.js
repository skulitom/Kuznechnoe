import { fullLoop, loopBits, registeredSplit } from './loopIds.js'

export const impressions = {
  echo: {
    name: ['Отпечаток', 'Afterimage'],
    detail: ['На пальцах синяя краска. На просвет читаю три слова — перрон, весовая, мастерская. Вблизи узнаю след и без резонанса.',
      'Blue ink on my fingers. Three stops show through the paper. The platform, the quarry scales, the Fold workshop. Up close I can spot the traces even after Attuned fades.'],
  },
  station: {
    name: ['Перрон', 'Platform'],
    detail: ['В каждом окне по проколу. Интересно, совпадут ли они с дырочками на билете из кассы?',
      'A pinhole in each window. I wonder if they line up with the punches on a ticket from the station.'],
  },
  scales: {
    name: ['Весовая', 'Quarry scales'],
    detail: ['На ленте весов вместо «кг» напечатано «часов». Сгиб как раз по ширине бумаги в моём принтере.',
      'The scale roll says “hours” where the kilos should be. The fold is exactly the width of the paper in my printer.'],
  },
  fold: {
    name: ['Мастерская', 'Fold workshop'],
    detail: ['Под пустым стулом медная нить сшила оба листка. На одном конце иней, другой обжигает пальцы.',
      'Below the empty chair, a copper thread stitches both sheets together. One end is frosty. The other stings my fingers.'],
  },
  complete: {
    name: ['Один пассажир', 'One passenger'],
    detail: [`Сложил по проколам. Два отпечатка пальца стали одним. Теперь после сбоя копия догоняет меня за ${registeredSplit} с.`,
      `I folded the slip along the holes. Two thumbprints became one. After a bad jump my double catches up in ${registeredSplit} seconds.`],
  },
}

export const traced = (mask, id) => id === 'complete' ? mask === fullLoop : !!(mask & loopBits[id])

// The two pieces of evidence can be found in either order. A companion's
// progress or the current position of a shared switch is never enough.
export const comparisons = {
  station: {
    ready: bag => bag.railway >= 2,
    action: ['Сверить билет', 'Compare ticket'],
    name: ['То же место', 'Same seat'],
    stamps: [['23:59', '23:59'], ['06:00', '06:00']],
    detail: ['Приложил билет к окнам. В одном вторник, 23:59. В другом вторник, 06:00. Номер места у них общий.',
      'I held my ticket up to the windows. Tuesday 23:59 in one, Tuesday 06:00 in the other. Same seat number.'],
  },
  scales: {
    ready: bag => bag.weighbill === 3,
    action: ['Сверить накладную', 'Compare waybill'],
    name: ['Вес нетто', 'Net weight'],
    stamps: [['−18 ч', '−18 h'], ['+1 ВТ', '+1 TUE']],
    detail: ['Через проколы читаю накладную. Списано 18 часов. Выдан один вторник. Внизу мелко — «Тару вернуть до завтра».',
      'Through the holes I can read the waybill. Minus 18 hours. Plus one Tuesday. In small print, “Return packaging by tomorrow.”'],
  },
  fold: {
    ready: bag => bag.hatchMask === 3,
    action: ['Сверить талоны', 'Compare coupons'],
    name: ['По шву', 'Along the seam'],
    stamps: [['ХОЛОД', 'COLD'], ['ЖАРА', 'HEAT']],
    detail: ['Наложил талоны на шов. Стежок с синего талона выходит на красном. Между листками виден свет.',
      'I laid the coupons on the seam. A stitch from the blue one comes out on the red one. I can see daylight between the sheets.'],
  },
}

export function comparisonFor(id, bag) {
  const pair = comparisons[id]
  if (traced(bag.loopMask, id) && pair?.ready(bag)) return pair
}
