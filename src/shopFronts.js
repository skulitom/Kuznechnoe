import { apteka, pane as aptekaPane } from './aptekaPlan.js'
import { aptekaShop } from './apteka.js'
import { clothes } from './clothesPlan.js'
import { clothesShop } from './clothes.js'
import { krasnoe, pane as krasnoePane } from './krasnoePlan.js'
import { krasnoeShop } from './krasnoe.js'
import { pharmacy } from './pharmacyPlan.js'
import { pharmacyShop } from './pharmacy.js'
import { panes as sweetPanes, sweetShop } from './sweetShopPlan.js'
import { sweetShopFront } from './sweetShop.js'
import { umka, windows } from './umkaPlan.js'
import { umkaShop } from './umka.js'
import { volcano } from './volcanoPlan.js'
import { volcanoShop } from './volcano.js'

// The open shops that sit inside a block of flats, with what draws them.
// `windows` are left out of the wall. `glazed` ones are cut through it, so the
// room can be seen from the street.
export const shopFronts = [
  { plan: clothes, draw: clothesShop },
  { plan: pharmacy, draw: pharmacyShop },
  { plan: umka, windows, draw: umkaShop },
  { plan: volcano, draw: volcanoShop },
  { plan: apteka, glazed: [aptekaPane], draw: aptekaShop },
  { plan: krasnoe, glazed: [krasnoePane], draw: krasnoeShop },
  { plan: sweetShop, glazed: sweetPanes, draw: sweetShopFront },
]
