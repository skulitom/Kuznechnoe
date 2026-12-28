import { pieId, pieNeeds, squares } from './berryPie.js'
import { food } from './foodPlan.js'
import { goodMushrooms } from './mushroomPlan.js'

// What the kitchen at 4 Novostroyek makes of the shopping: the dish, whether
// it takes the kettle, a pot or the frying pan, what goes in, and the words on
// the button.
const list = [
  ['home-tea', 'kettle', 'slon tea36 krasnodar nuri beseda ivan maisky romashka', 'Заварить чай', 'Brew tea'],
  ['home-coffee', 'kettle', 'indian pele nescafe jockey', 'Сделать кофе', 'Make coffee'],
  ['home-barley', 'kettle', 'tsikory yachmen', 'Сделать кофейный напиток', 'Make canteen coffee'],
  ['home-cocoa', 'pot', 'yarlyk', 'Сварить какао', 'Make cocoa'],
  ['home-kisel', 'pot', 'kisel', 'Сварить кисель', 'Make kisel'],
  ['home-noodles', 'kettle', 'doshirak kurochka rollton bigbon', 'Залить лапшу кипятком', 'Pour boiling water on the noodles'],
  ['home-pelmeni', 'pot', 'russkie sibirskie', 'Сварить пельмени', 'Boil pelmeni'],
  ['home-vareniki', 'pot', 'vareniki', 'Сварить вареники', 'Boil vareniki'],
  ['home-oats', 'pot', 'gerkules', 'Сварить овсянку', 'Make porridge'],
  ['home-buckwheat', 'pot', 'grechka', 'Сварить гречку', 'Boil buckwheat'],
  ['home-rice', 'pot', 'ris', 'Сварить рисовую кашу', 'Make rice porridge'],
  ['home-semolina', 'pot', 'manka', 'Сварить манную кашу', 'Make semolina'],
  ['home-pasta', 'pot', 'makfa perya shebek', 'Сварить макароны', 'Boil pasta'],
  ['home-pancakes', 'pan', 'muka', 'Испечь блины', 'Make blini'],
  ['home-potatoes', 'pan', 'potato', 'Пожарить картошку', 'Fry potatoes'],
  ['home-borsch', 'pot', 'beet', 'Сварить борщ', 'Make borscht'],
  ['home-shchi', 'pot', 'cabbage', 'Сварить щи', 'Make cabbage soup'],
  ['home-peppers', 'pot', 'pepper', 'Потушить перец с рисом', 'Stew stuffed peppers'],
  ['home-olivier', 'pot', 'goroshek', 'Сделать оливье', 'Make Olivier salad'],
  ['home-mushrooms', 'pan', goodMushrooms.join(' '), 'Пожарить грибы', 'Fry mushrooms'],
]
export const recipes = new Map(list.map(([dish, on, goods, ...ask]) => [dish, { dish, on, goods: goods.split(' '), ask }]))
const uses = new Map(list.flatMap(([dish, , goods]) => goods.split(' ').map(id => [id, dish])))
// Flour alone still makes pancakes. Bringing the fruit to the pan is
// how you ask for the other recipe without a menu or a bookmark.
recipes.set(pieId, { dish: pieId, on: 'pan', goods: Object.keys(pieNeeds), needs: pieNeeds,
  makes: squares, ask: ['Испечь черничный пирог', 'Bake a blueberry pie'] })
uses.set('blueberries', pieId)
export const dishOf = id => uses.get(id)

// Seconds on the cooker. Nobody wants to wait for a real pot of borscht.
export const cookTime = { kettle: 5, pot: 6, pan: 6 }

// A box of tea makes many glasses. Something that can also be eaten as it is
// goes in with whatever is left of it.
export const takes = (id, left) => food(id).way === 'cook' ? 1 : left

// What a cat won't turn down.
export const treats = new Set('sosiski doktor lyubit molochnaya vetchina kilka shproty saira tresk seld skumbria krab tushonka shchuryonok shchuka okun plotva lesch yorsh'.split(' '))
