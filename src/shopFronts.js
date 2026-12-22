import { clothes } from './clothesPlan.js'
import { clothesShop } from './clothes.js'
import { pharmacy } from './pharmacyPlan.js'
import { pharmacyShop } from './pharmacy.js'
import { umka, windows } from './umkaPlan.js'
import { umkaShop } from './umka.js'
import { volcano } from './volcanoPlan.js'
import { volcanoShop } from './volcano.js'

// The open shops that sit inside a block of flats, with what draws them.
export const shopFronts = [
  { plan: clothes, draw: clothesShop },
  { plan: pharmacy, draw: pharmacyShop },
  { plan: umka, windows, draw: umkaShop },
  { plan: volcano, draw: volcanoShop },
]
