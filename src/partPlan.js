// Parts of old radios and televisions that people have thrown out. They lie in the rubbish
// containers and round them, most of all in the row across the square from 4 Novostroyek.
export const parts = {
  plata: ['плата/плату', 'circuit board'],
  lampa: ['радиолампа/радиолампу', 'radio valve'],
  kondensator: ['конденсатор', 'capacitor'],
  rezistory: ['резисторы', 'resistors'],
  tranzistor: ['транзистор', 'transistor'],
  transformator: ['трансформатор', 'transformer'],
  dinamik: ['динамик', 'loudspeaker'],
  katushka: ['моток медной проволоки', 'coil of copper wire'],
  ferrit: ['ферритовая антенна/ферритовую антенну', 'ferrite aerial'],
}
export const partIds = Object.keys(parts)
export const isPart = id => Object.hasOwn(parts, id ?? '')
