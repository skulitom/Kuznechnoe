import { food, isRest } from './foodPlan.js'

// The second operation keeps everything made in the first. Only the stick
// and the selected empty container are used up. Never open a full package.
export const projects = {
  light: [
    { base: 'light', material: 'wrapper',
      name: ['Фонарик с отражателем', 'Reflector flashlight'],
      effect: ['Обёртка отражает свет. Дальность луча растёт с 34 до 50 м.', 'The foil extends the beam from 34 to 50 m.'] },
    { base: 'light', material: 'bottle',
      name: ['Фонарик с рассеивателем', 'Trail flashlight'],
      effect: ['Широкий свет под ногами до 8 м. Дальний луч по-прежнему бьёт на 50 м.', 'Light the ground in a wide arc up to 8 m away and keep the 50 m beam.'] },
  ],
  picker: [
    { base: 'sticks', material: 'bottle',
      name: ['Плодосъёмник', 'Fruit picker'],
      effect: ['Дотягивайтесь до яблок и ягод на 1 м дальше.', 'Reach apples and berries 1 m farther away.'] },
    { base: 'picker', material: 'tin',
      name: ['Плодосъёмник с гребёнкой', 'Berry comb picker'],
      effect: ['Собирайте до двух пучков ягод за раз. Дальность сбора по-прежнему +1 м.', 'Pick up to 2 bunches at once from a berry bush. Keep the extra 1 m of reach.'] },
  ],
  pole: [
    { base: 'sticks', material: 'tin',
      name: ['Посох с наконечником', 'Walking pole'],
      effect: ['На скользкой тропе нога больше не срывается при ходьбе и беге.', 'Catch your footing on slick paths while walking or running.'] },
    { base: 'pole', material: 'cup',
      name: ['Посох с опорным кольцом', 'Pole with snow basket'],
      effect: ['Сохраняйте равновесие на тропе и не соскальзывайте при подъёме по песку и снегу.', 'Keep your footing on slick paths and stop sliding back uphill on sand and snow.'] },
  ],
}

export const projectIds = Object.keys(projects)
export const craftStep = (id, grade) => Object.hasOwn(projects, id) && projects[id][grade - 1]

export function matchesPart(part, material) {
  return typeof part === 'string' && isRest(part) && food(part)?.kind === material
}

// Both the recipe book and Inspect → Combine validate the exact pairing again
// before spending anything. A swap, a new morning or another click can stale it.
export function canCraft(bag, id, grade, part) {
  const step = craftStep(id, grade)
  return !!step && grade === bag.craftGrade(id) + 1 && matchesPart(part, step.material) &&
    bag.portions(part) > 0 && !bag.lent.has(part) && (step.base !== 'sticks' || bag.stackSize('sticks') > 0)
}
