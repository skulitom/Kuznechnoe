import { strandKind } from './strandTools.js'

export const pickerLines = {
  pickerCap: ['Покажите гриб. Шляпкой к уху.', 'Show me a mushroom. Cap to your ear.'],
  pickerDevice: ['Грибы не отвечают. Покажите прибор.', 'No answer from the ceps. Show me your device.'],
  pickerIce: ['Слышите? Подо льдом звонят.', 'Hear that? Ringing under the ice.'],
  pickerCopper: ['Медь в ивняке. Опять подслушивают.', 'Copper in the willows. Someone’s listening in.'],
  pickerStem: ['Не шевелитесь. У вас ножка растёт.', 'Hold still. You’re growing a stem.'],
  pickerRing: ['Видите синее кольцо? Это он вас соберёт.', 'See the blue ring? It picks you.'],
  pickerPair: ['Две красные шляпки. Дёрнете одну — встанут обе.', 'Two red caps. Pull one. Both stand up.'],
}

export function pickerLine(season, item, seated) {
  if (!item) return season === 1 || season === 2 ? 'pickerCap' : 'pickerDevice'
  const kind = strandKind(item)
  if (kind) return seated ? 'pickerStem' : kind === 'hook' ? 'pickerRing' : 'pickerPair'
  return season === 3 ? 'pickerIce' : 'pickerCopper'
}
