// Roubles per whole, raw fish at the station grocery. The larger lake
// fish take more work to land. Small pond fish count towards a mixed order too.
export const fishPrices = Object.freeze({
  shchuryonok: 60,
  shchuka: 100,
  okun: 40,
  plotva: 30,
  lesch: 80,
  yorsh: 20,
})
export const mixedBonus = 50

export function catchPrice(grade, ids) {
  if (!Array.isArray(ids) || (grade !== 1 && grade !== 2)) return 0
  const mixed = grade === 2 && ids.length === 3
  if (ids.length !== 1 && !mixed || new Set(ids).size !== ids.length) return 0
  let amount = mixed ? mixedBonus : 0
  for (const id of ids) {
    if (typeof id !== 'string' || !Object.hasOwn(fishPrices, id)) return 0
    amount += fishPrices[id]
  }
  return amount
}
