import { lookOf } from './bodyShape.js'
import { fittingArt } from './fittingArt.js'
import { boot as boots, canvasTrim, gaiter, grip, leather as gloveLeather } from './fittingMaterials.js'
import { bagArt } from './bagArt.js'
import { allGarments, baseColors, baseLayers, garments, jacketIds, summerTee, trainers } from './garments.js'
import { trimColor, woolColor } from './handWool.js'
import { hatColor, isHat, wornHat } from './hats.js'
import { canvasColor, jacketColor } from './partyPlayers.js'
import { previewLayers } from './previewOutfit.js'

const paint = n => '#' + n.toString(16).padStart(6, '0')
const wool = paint(woolColor), trim = paint(trimColor)
const canvas = paint(canvasColor), leather = paint(gloveLeather), gaiters = paint(gaiter.cloth)
const handColor = layer => layer ? leather : wool
const navy = paint(summerTee.stripe), teal = paint(summerTee.trim)

// Each hat keeps its original dye when it changes hands.
const hats = {
  pompom: `
    <path fill="currentColor" d="M72 52Q74 23 98 19C119 13 143 23 146 47Z"/>
    <path fill="#132c49" opacity=".28" stroke="none" d="M119 19Q136 26 135 45L145 47Q141 24 119 19Z"/>
    <path fill="none" stroke="#fff8d5" opacity=".35" stroke-width="3" d="M80 38Q85 26 97 25M94 38L100 28"/>
    <path fill="#ffe9be" d="M88 15Q87 9 93 9Q95 4 101 7Q107 3 110 9Q117 10 114 17Q116 23 109 24Q105 30 100 26Q94 29 91 23Q85 22 88 15Z"/>
    <path fill="#fff9de" stroke="none" d="M91 16Q91 9 99 9L104 10Q97 11 94 18Z"/>
    <path fill="#f3dfb6" d="M69 46Q71 42 84 40Q118 34 144 41Q151 42 149 51L148 56Q147 59 141 57Q111 51 76 60Q69 62 69 55Z"/>
    <path stroke="#fff9d9" stroke-width="4" fill="none" d="M74 48Q95 41 133 43"/>
    <path stroke="#bd915c" stroke-width="1.7" fill="none" d="M78 51l1 5m6-7 1 5m6-6 1 5m6-6 1 5m6-5 1 4m6-5v5m7-5v5m7-5v5m7-4v5m7-4v5"/>`,
  ushanka: `
    <path fill="currentColor" d="M72 47L75 29Q76 16 99 16L127 15Q143 16 145 30L147 52Z"/>
    <path fill="#fff4cb" stroke="none" opacity=".5" d="M79 31Q80 21 91 21L119 20Q86 23 84 31Z"/>
    <path fill="#7a5638" d="M72 58Q63 50 68 37L76 21Q78 18 83 22L90 35L133 33L138 18Q141 14 148 22L154 44Q156 52 148 58Q121 48 72 58Z"/>
    <path fill="#a07a55" d="M85 52L86 33Q86 28 93 27Q113 24 130 26Q136 26 136 32L138 50Q116 48 85 52Z"/>
    <path fill="none" stroke="#edc998" d="M92 41l-1-5 4-3 5 1 3-3 6 1 4-2M72 40l5-12M143 23l4 11"/>
    <path fill="#d47438" d="M106 40l6-6 6 6-6 6z"/>`,
  cap: `
    <path fill="currentColor" d="M74 50Q61 46 67 35Q76 22 99 21Q123 17 148 36Q154 41 149 47L135 54L75 60Z"/>
    <ellipse cx="101" cy="21" fill="currentColor" rx="5" ry="3"/>
    <path stroke="none" fill="#132436" opacity=".26" d="M67 40Q85 53 123 40Q118 28 104 22Q122 26 132 39L149 42L146 47L76 57Z"/>
    <path stroke="#ffefda" opacity=".48" fill="none" d="M74 34Q83 26 95 26M108 26Q122 32 125 39"/>
    <path fill="currentColor" d="M84 53Q103 39 144 41Q168 44 159 51Q150 57 127 54Q101 50 84 53Z"/>
    <path fill="#172535" opacity=".42" stroke="none" d="M95 51Q133 45 157 50Q148 55 127 53Q104 50 95 51Z"/>`,
  brim: `
    <path fill="currentColor" d="M75 48L80 25Q81 15 96 18Q112 20 128 17Q138 17 141 27L144 47Z"/>
    <path fill="#f3dfb6" d="M77 34Q112 30 142 32L144 44L75 46Z"/>
    <path fill="currentColor" d="M59 51Q98 32 153 44Q169 46 165 54Q161 59 138 55Q109 50 71 58Q45 63 59 51Z"/>
    <path fill="#16293b" opacity=".39" stroke="none" d="M58 57Q114 38 163 53Q159 57 138 54Q110 49 68 57Z"/>
    <path stroke="#fff1c9" opacity=".47" fill="none" d="M87 25L85 30M64 52Q77 46 96 45"/>`,
}

function hardHat(helmet) {
  return `<g fill="${paint(helmet.color)}">
    <path d="M69 51C68 6 144 3 148 44L148 52Z"/>
    <path stroke="none" fill="#602d20" opacity=".25" d="M121 18Q138 26 135 45L147 45Q145 22 121 18Z"/>
    <path d="M101 43L98 19Q98 15 104 15L114 14Q118 15 119 19L122 42"/>
    <path d="M68 46Q104 38 148 43L157 47Q161 52 149 53Q114 49 71 56Q62 55 68 46Z"/>
    <path stroke="#fff7cc" stroke-width="4" opacity=".7" fill="none" d="M79 39Q81 32 90 27M104 21L106 36M74 49L106 45"/>
    <path stroke-width="3" d="M130 40L129 32M137 40L135 33"/>
  </g>`
}

function face(slot, hat, helmet, hurt, resting) {
  const { skin, hair } = lookOf(slot)
  return `<g transform="rotate(-4 110 74)">
    <path fill="${paint(hair)}" d="M76 77Q65 61 76 40Q85 23 114 27Q151 26 145 72L132 93L89 98Z"/>
    <path fill="${paint(skin)}" d="M81 68C69 62 65 78 75 83Q79 86 84 84Q87 106 115 106Q141 105 144 84C154 84 155 65 145 68L140 50L91 44Z"/>
    <path fill="#ffedc1" stroke="none" opacity=".27" d="M100 62Q113 53 133 60L139 70Q144 84 136 91Q124 103 108 96Q88 88 100 62Z"/>
    <path fill="${paint(hair)}" stroke="none" d="M76 60L90 43L138 46L145 69L141 67L135 55Q127 61 110 62L116 56Q106 64 92 64L96 59Q88 63 86 75L81 68Z"/>
    <path stroke="#93472d" fill="none" stroke-width="2" d="M79 78L77 74M116 79Q122 82 116 84"/>
    <path fill="#fb795b" opacity=".45" stroke="none" d="M90 82a8 4 0 1 0 16 0a8 4 0 1 0-16 0M128 81a7 4 0 1 0 14 0a7 4 0 1 0-14 0"/>
    <path fill="none" stroke="${paint(hair)}" stroke-width="3.3" d="${hurt ? 'M97 69l9-4m18 0 9 4' : 'M96 67q4-4 10-2m18-1q4-3 9 0'}"/>
    ${resting ? '<path stroke="#282535" fill="none" d="M98 75q4 3 8 0m19-1q4 3 8 0"/>' :
      `<g stroke="none" fill="#282535">
        <ellipse cx="104" cy="75" rx="4" ry="5.8"/><ellipse cx="130" cy="74" rx="4" ry="5.8"/>
        <g fill="#fff8da"><circle cx="103" cy="73" r="1.6"/><circle cx="129" cy="72" r="1.6"/></g>
      </g>`}
    <path stroke="#753928" fill="none" d="${hurt ? 'M110 93q5-6 13-3' : 'M108 90q8 7 17-2'}"/>
    ${helmet ? hardHat(helmet) : hat ? `<g color="${paint(hatColor(hat))}">${hats[hat]}</g>` : ''}
  </g>`
}

// The lobby knows only the seat. On the walk the same face wears the
// player's actual hat, helmet and coat.
export function seatPortrait(slot, outfit = {}, helmet) {
  return `<svg viewBox="47 -3 126 126" aria-hidden="true" stroke="#142535" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <path fill="${paint(jacketColor(slot, outfit))}" d="M59 130Q61 99 107 99Q156 97 162 130Z"/>
    <path fill="#fff3d4" d="M86 98L111 119L134 98Z"/>
    ${face(slot, wornHat(outfit, slot), helmet)}
  </svg>`
}

// Both feet point a little outwards. The toe is at the right in these local coordinates.
function boot(pair, padded) {
  if (pair === trainers.id) return `
    <path fill="${paint(trainers.color)}" d="M-15 5L-14-11Q-5-7 6-13L16-6Q25-5 24 4Z"/>
    <path stroke="#6995af" stroke-width="2" fill="none" d="M-11-6L-9 0L-2-2"/>
    <path fill="${paint(trainers.sole)}" d="M-15 3Q6 5 24 2Q28 10 6 10L-15 9Z"/>
    <path stroke="${paint(trainers.sole)}" stroke-width="2" fill="none" d="M2-6L7-10M6-4L11-8M11-2L15-5"/>`
  const sole = '<path fill="#262735" d="M-15 0L23-1L24 5Q24 10 4 10L-14 9Q-17 8-15 0Z"/>'
  if (pair === 'felt') return sole + `
    <path fill="${paint(boots.felt.upper)}" d="M-14 4L-16-11Q-12-20 11-14L20-7Q27-5 24 3Q7 6-14 4Z"/>
    <path fill="${paint(boots.felt.rim)}" d="M-15-6Q-20-9-17-14Q-18-19-11-18Q-7-22-1-19Q4-22 8-18Q16-21 16-13Q18-6 9-8Q2-4-4-7Q-9-4-15-6Z"/>
    <path fill="none" stroke="#fff7dc" d="M8-2l3 3 4-3"/>
    ${padded ? '<path fill="#d8fff6" stroke="#438b90" d="M-17 4L24 3L24 8L-17 9Z"/>' : ''}`
  if (pair === 'rubber') return sole + `
    <path fill="${paint(boots.rubber.upper)}" d="M-15 4L-14-19L-19-37Q-5-40 14-38L11-13L22-7Q27-4 24 3Q6 6-15 4Z"/>
    <path fill="${paint(boots.rubber.rim)}" d="M-20-39Q-3-43 15-41L15-35L-19-33Z"/>
    <path fill="#263d3c" stroke="none" d="M-17-32L-6-32L-11-8L-1-4L-13-3Z"/>
    <path stroke="#d2deb7" fill="none" d="M7-29L6-17M14-6l5 3"/>`
  const studs = pair === 'studs'
  return sole + `
    <path fill="${studs ? paint(boots.studs.upper) : '#865842'}" d="M-14 4L-16-20L11-23L14-12Q27-6 24 3Q9 6-14 4Z"/>
    <path fill="${studs ? paint(boots.studs.rim) : '#614134'}" d="M-16-16L-18-23Q-8-27 11-26L13-20Z"/>
    <path stroke="#ecc490" fill="none" d="M2-15l9-1M3-10l9-1M17-6l3 2"/>
    <path fill="#3f322e" stroke="none" d="M-13-13L-6-14L-7 0L-13 1Z"/>
    ${studs ? `<path fill="${paint(grip)}" stroke-width="1.1" d="M-6-9L0-10L5 6L0 6ZM9-11L15-10L20 6L14 6ZM-4 5H23V9H-4Z"/>
      <path fill="#d6e8df" stroke-width="1.5" d="M-3 9h8l-4 6ZM13 9h8l-4 6Z"/>` : ''}`
}

const spat = `
  <path fill="${gaiters}" d="M-15-17L-12-43L15-43L16-19Z"/>
  <path fill="${paint(gaiter.seam)}" stroke="none" d="M-11-37L-12-20L-7-21L-4-37Z"/>
  <path fill="${paint(gaiter.strap)}" stroke-width="2" d="M-13-43H16V-37H-13Z"/>
  <path fill="none" stroke="#efe0a6" stroke-width="2" d="M9-33L10-26"/>
  <path fill="${paint(gaiter.strap)}" stroke-width="2" d="M-14-24H16V-18H-14Z"/>
  <path fill="${paint(gaiter.tongue)}" stroke="${paint(gaiter.buckle)}" stroke-width="1.8" d="M1-43H9V-37H1ZM1-24H9V-18H1Z"/>`

const sock = `
  <path fill="${paint(baseColors.socks)}" d="M-9-23H8L9-8Q10-4 18-2C24 0 23 7 16 8Q7 10-5 8Q-12 7-11 0Z"/>
  <path fill="none" stroke="#fff" stroke-width="2" opacity=".7" d="M5-11Q5-3 15 1"/>`

function legs(s, { pair, gaiters }) {
  const socks = pair === 'socks'
  const rise = pair === 'rubber' ? 15 : pair === 'studs' ? 7 : 4
  const shoe = (gaiters ? `<g transform="translate(0 -${rise})">${spat}</g>` : '') + (socks ? '' : boot(pair, s.padded))
  const feet = art => `<g transform="translate(133 304)">${art}</g>
    <g transform="translate(81 310) scale(-1 1)">${art}</g>`
  const cloth = garments[s.bottom]
  const print = s.bottom === 'jeans' ? `
    <path stroke="#e9bf82" stroke-width="1.8" stroke-dasharray="3 3" fill="none" d="M78 213L73 253L69 262L72 267L71 281M141 212V249L145 262L141 268L142 278M77 224Q90 221 93 211M127 211Q131 219 141 222"/>
    <path fill="#87a1bd" d="M66 279L99 277L98 287L66 289ZM115 271L148 270L149 279L116 281Z"/>`
    : s.bottom === 'trousers' ? flowers([[82,216],[97,224],[77,231],[90,238],[79,248],[94,254],[74,263],[88,269],[78,277],
      [119,216],[135,222],[119,233],[136,239],[122,248],[138,254],[125,264],[141,268],[130,275]], 1.12) : ''
  const pants = s.bottom === baseLayers.bottom ? `<path fill="${paint(baseColors.bottom)}" d="M73 196H147L141 252L144 287L119 289L108 228L94 291L70 293L73 251Z"/>
    <path fill="none" stroke="#ffffff" opacity=".15" d="M78 224L76 253M137 220L137 249"/>` : `<path fill="${cloth?.slot === 'bottom' ? paint(cloth.color) : '#2b3947'}" d="M73 196H147L145 249L149 263L145 268L147 287L117 289L112 254L107 231L102 266L97 291L67 293L68 266L65 262L69 254Z"/>
    <path stroke="none" fill="#47596a" d="M78 212L91 215L82 244L70 253L77 242ZM73 259L88 255L78 264L76 280L71 281ZM115 219L126 219L124 245L118 248ZM120 254L133 251L125 260L124 278L119 275Z"/>
    <path fill="#172633" stroke="none" d="M74 218L76 208L143 204L143 246L137 226L109 225L100 251L90 259L97 224Z"/>
    <path stroke="#89a4ac" stroke-width="1.8" opacity=".56" fill="none" d="M75 220L72 251M71 270L70 280M143 251L146 262M143 270L144 281"/>${print}`
  // Socks tuck under the hem. Boots and gaiters sit over it.
  return (socks || pair === trainers.id ? feet(sock) : '') + pants + (shoe ? feet(shoe) : '')
}

const pack = `
  <path fill="#304949" d="M45 182L44 121Q46 94 73 95L130 94Q161 93 165 118L165 173Q163 195 135 195L57 195Q45 194 45 182Z"/>
  <path fill="#416262" d="M43 166L43 117Q43 102 63 100L81 103L78 167Z"/>
  <path fill="none" stroke="#e8c292" stroke-dasharray="2 4" stroke-width="1.6" d="M48 145L48 118Q48 103 68 105"/>
  <path fill="#874a2c" d="M42 121L65 123L64 132L42 130Z"/>
  <path fill="#d4aa66" d="M46 120L54 121V132H46Z"/>`
const receiver = `
  <g data-receiver="" stroke-width="2">
    <path d="M31 148L17 66" stroke-width="5"/>
    <path d="M31 148L17 66" stroke-width="2" stroke="#c3cfd2"/>
    <circle cx="17" cy="65" r="3.2" fill="#c25639"/>
    <path fill="#33343d" d="M25 151L26 139Q26 134 30 134L51 133L51 139L32 139V151Z"/>
    <rect x="18" y="145" width="45" height="36" rx="4" fill="#b7b8b0"/>
    <circle cx="32" cy="162" r="10" fill="#303840"/>
    <path d="M28 157h8M26 162h12M28 167h8" fill="none" stroke="#93999a"/>
    <path fill="#874a2c" d="M41 142H47V185H41Z"/>
    <path fill="#d4aa66" d="M39 151H49V158H39Z"/>
  </g>`
const straps = `
  <path fill="#304949" d="M73 109L83 104Q78 122 92 155L80 162Q63 125 73 109ZM134 101L145 105Q151 120 147 145L137 146Q139 119 134 101Z"/>
  <path fill="none" stroke="#ceaf7e" stroke-width="2" d="M77 113Q75 126 82 141M141 110Q144 119 143 136"/>
  <path fill="#d4aa66" stroke-width="2" d="M72 134l13-4 2 7-13 4zM137 131l11-1v7l-11 1z"/>`

// Knitted bands and quilting follow the folds on both sleeves and the torso.
function bands(top, lines) {
  if (top === 'stripeKnit') return `<path fill="none" stroke="#6d7078" stroke-width="7" stroke-linecap="butt" d="${lines}"/>`
  if (top === 'puffer') return `<path fill="none" stroke="#ee5a55" stroke-width="4" transform="translate(0 2)" d="${lines}"/>
    <path fill="none" stroke="#6f0b12" stroke-width="2.4" d="${lines}"/>`
  return ''
}

function front(top) {
  if (top === summerTee.id) return `
    <path fill="${navy}" d="M86 97Q111 114 136 96L140 102Q112 125 82 104Z"/>
    <path fill="none" stroke="${navy}" stroke-width="6" d="M67 122Q111 133 151 120"/>
    <path fill="none" stroke="${teal}" stroke-width="3.5" d="M68 130Q111 141 150 128"/>`
  if (top === baseLayers.top || top === 'teal' || top === 'stripeKnit') return `
    <path fill="currentColor" d="M85 97Q112 113 136 96L139 104Q114 128 83 105Z"/>
    <path fill="none" stroke="#142535" stroke-width="1.8" stroke-dasharray="2 4" opacity=".5" d="M91 104Q112 119 133 103M71 202Q112 211 148 198"/>
    ${top === 'teal' ? `<path fill="none" stroke="#c2d6cf" stroke-width="5" d="M94 149L112 131L130 149"/>
      <path fill="none" stroke="#254d59" stroke-width="4" d="M102 155L112 145L122 155"/>` : ''}`
  const hoodie = top === 'hoodieOrange'
  return `
    <path fill="${hoodie ? '#42434b' : '#a9171e'}" d="M86 95Q110 109 138 94L144 110L116 124L79 109Z"/>
    <path fill="none" stroke="#141f2c" stroke-width="6" d="M116 111V208M78 183L91 164M142 181L131 163"/>
    <path fill="none" stroke="#a6a8ae" stroke-width="2" d="M116 113V208"/>
    <path stroke="${hoodie ? '#ef7d23' : '#ffdf9e'}" stroke-width="4" d="M116 113V124"/>
    ${hoodie ? `<path fill="none" stroke="#d3c8ae" stroke-width="2" d="M105 114L103 142M126 113L128 137"/>
      <path stroke="#ef7d23" stroke-width="4" d="M103 141V145M128 136V140"/><path fill="#ef7d23" stroke="none" d="M131 131H139V148H131Z"/>` : ''}`
}

function jacket(bag, top, coat) {
  const body = `<path fill="currentColor" d="M89 97Q62 104 62 126L69 158L64 202Q67 212 106 212Q143 212 153 200L149 151L156 118Q155 103 130 96Z"/>${bands(top, 'M66 118Q106 130 154 115M66 135Q111 146 152 132M70 152Q113 161 148 149M69 169Q113 180 148 166M68 186Q108 197 150 183')}
    <path fill="#122c44" opacity=".33" stroke="none" d="M70 126L86 139L89 166L81 187Q107 202 147 183L150 199Q113 214 66 201L72 158Z"/>
    <path stroke="none" fill="#fff6d9" opacity=".21" d="M91 116Q94 143 91 161L108 160L108 141L102 144L105 123ZM123 119L126 143L134 142L136 114Z"/>
    <path fill="none" stroke="#213546" opacity=".5" d="M97 161L112 162M126 134L141 132M125 190L138 189L146 186"/>
    <path fill="currentColor" d="M65 196Q114 206 151 192L154 202Q119 218 65 207Z"/>
    <path fill="#122c44" stroke="none" opacity=".4" d="M66 198Q115 209 150 194L152 201Q119 216 66 206Z"/>`
  if (top) return body + front(top) + (bag.pack ? straps : '')
  return body + `
    <path fill="#2b3947" d="M85 92Q99 85 133 90L140 106L115 126L86 114Z"/>
    <path fill="none" stroke="#141f2c" stroke-width="6" d="M85 107L116 123L137 106M116 121L116 209"/>
    <path fill="none" stroke="#ffe5ab" stroke-width="2.5" d="M85 107L116 123L137 106M116 124L116 210"/>
    <path fill="${coat ? paint(canvasTrim.pull) : '#ffba56'}" d="M112 122L117 122L116 135L110 133Z"/>
    ${bag.pack ? straps : ''}
    <path fill="${coat ? paint(canvasTrim.pocket) : 'currentColor'}" d="M125 159L148 155L150 182Q138 190 126 186ZM75 161L104 165L102 189Q82 190 73 183Z"/>
    <path fill="${coat ? paint(canvasTrim.flap) : '#13283d'}" opacity="${coat ? 1 : .28}" stroke="none" d="M127 160L147 156L147 166L127 171ZM76 163L103 167L103 176L76 173Z"/>
    <path fill="none" d="M126 168L138 169L148 164M75 170L90 176L103 174"/>
    <g fill="${coat ? paint(canvasTrim.leather) : '#ffe7a3'}" stroke-width="1.5"><circle cx="138" cy="164" r="2.4"/><circle cx="91" cy="171" r="2.4"/></g>
    <path fill="none" stroke="#ffedbf" stroke-width="1.7" opacity=".7" d="M126 161L145 158M80 164L101 167"/>`
}

const bareHand = skin => `
  <path fill="${skin}" d="M-7 2L-9-10Q-10-19-6-19Q-4-24 0-22Q3-25 6-21Q11-21 9-13C15-20 19-14 13-9L7-3L7 2Z"/>
  <path fill="none" stroke="#823e2d" stroke-width="1.5" opacity=".7" d="M-6-19L-5-14M0-22V-15M6-21L5-14M9-13L7-10"/>`

// The nearer arm turns in towards the strap.
const sleeve = (layer, top, skin, forearm) => `
  <path fill="${forearm || 'currentColor'}" d="M73 108Q59 105 51 124L35 163Q30 180 47 186Q62 190 78 166L68 149L75 127"/>${bands(top, 'M54 120L72 128M47 136L67 144M41 152L59 160')}
  ${forearm ? `<path fill="currentColor" d="M73 108Q59 105 51 124L44 137L69 146L75 127"/>
    <path fill="${navy}" stroke="none" d="M47 133L69 141L68 145L46 137Z"/>` : ''}
  <path fill="#162b42" stroke="none" opacity=".34" d="M47 176L58 158L64 133L73 126L66 151L73 166L57 182L46 182Z"/>
  <path stroke="#fffbda" opacity=".4" stroke-width="4" d="M45 151L55 125Q59 116 65 115" fill="none"/>
  <path fill="${forearm || 'currentColor'}" d="M42 165L59 144L79 162L60 183Q44 193 37 176"/>${bands(top, 'M46 162L63 177')}
  <path stroke="none" fill="#192b43" opacity=".27" d="M42 180Q54 184 68 160L77 162L59 182Q50 189 42 180Z"/>
  <g transform="translate(68 155) rotate(39)">
    ${skin ? bareHand(skin) : `<path fill="${handColor(layer)}" d="M-11-8Q-14-23-5-26Q8-29 10-19Q19-25 17-14L10-3L-8-1Z"/>
    <path stroke="${layer ? '#ffdb8a' : '#93b2c7'}" stroke-width="2.5" d="M-7-16Q-8-22-3-22" fill="none"/>
    <rect fill="${wool}" x="-14" y="-9" width="28" height="15" rx="3"/>
    <path stroke="${trim}" d="M-11-5H11M-11 1H11"/>`}
  </g>`

function arm(on, layer, top, skin, forearm) {
  return `
    <path fill="${forearm || 'currentColor'}" d="M139 107Q158 99 166 126L174 154L180 166L177 173L181 187L159 193L145 164L141 139Z"/>${bands(top, 'M144 121L161 119M146 138L167 135M149 154L171 150M154 171L176 165')}
    ${forearm ? `<path fill="currentColor" d="M139 107Q158 99 166 126L171 137L141 143Z"/>
      <path fill="${navy}" stroke="none" d="M142 138L168 132L169 136L142 142Z"/>` : ''}
    <path fill="#152c48" opacity=".34" stroke="none" d="M143 124L153 155L166 164L157 164L169 190L159 189L145 162Z"/>
    ${forearm ? '' : '<path fill="none" d="M158 153L173 157M168 161L177 170"/>'}
    ${on ? `<g transform="translate(173 196) rotate(23)">
      <rect x="-7" y="-18" width="14" height="44" rx="4" fill="#465061"/>
      <path d="M-7-9L-13-20V-24H13V-20L7-9Z" fill="#c48a45"/>
      <ellipse cx="0" cy="-24" rx="13" ry="5" fill="#fff8bc"/>
      <path fill="#fff5b2" stroke="none" opacity=".34" d="M-10-24L-23-62H23L10-24Z"/>
      <path d="M-10-37l-3-9M0-38V-54M10-37l3-9" stroke="#fff8c9" fill="none"/>
    </g>` : ''}
    <g transform="translate(170 190) rotate(-17)">
      ${skin ? `<g transform="rotate(180)">${bareHand(skin)}</g>` : `<path fill="${handColor(layer)}" d="M-9 0Q-21 10-13 15L-10 13Q-9 28 4 23Q14 20 10 1Z"/>
      <path fill="${layer ? '#ffdb8a' : '#70889e'}" stroke="none" d="M-6 12Q-4 22 2 20Q-1 18-2 9Z"/>
      <rect fill="${wool}" x="-12" y="-8" width="24" height="15" rx="3"/>
      <path stroke="${trim}" d="M-9-4H9M-9 2H9"/>`}
    </g>`
}

export function equipmentPortrait({ s, bag, slot = 0, helmet, hurt, resting, gear = {} }) {
  const layers = previewLayers(s, bag), { coat, gloves, bareHands } = layers
  const skin = paint(lookOf(slot).skin)
  const top = !coat && (s.top === baseLayers.top || s.top === summerTee.id || garments[s.top]?.slot === 'top') ? s.top : undefined
  const dye = !coat && jacketIds.includes(s.top) ? s.top : top
  const forearm = top === summerTee.id && skin
  return `<svg class="equipmentPortrait" viewBox="0 0 220 340" aria-hidden="true">
    <ellipse cx="109" cy="316" rx="78" ry="12" fill="#06131e" opacity=".38"/>
    <g stroke="#142535" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" color="${paint(jacketColor(slot, { top: dye }))}">
      ${bag.pack ? pack : ''}
      ${bag.pack && s.pack && bag.receiver ? receiver : ''}
      ${legs(s, layers)}
      <g color="${coat ? canvas : 'inherit'}">
        ${arm(s.flashlight, gloves, top, bareHands && skin, forearm)}
        ${jacket(bag, top, coat)}
        ${sleeve(gloves, top, bareHands && skin, forearm)}
        ${coat ? patches : ''}
      </g>
      ${kit(gear, s.flashlight)}
      ${face(slot, wornHat(s, slot), helmet, hurt, resting)}
    </g>
  </svg>`
}

// The paper doll and the three fixed wardrobe slots share their dyes.
const mitten = `
  <path fill="currentColor" d="M-7 5V-6Q-7-13 0-13T7-6V-2Q12-7 12-2Q12 1 6 6Z"/>
  <path fill="none" stroke="#ffe7bc" d="M-4-5Q-4-10 0-10"/>
  <rect fill="${wool}" x="-8" y="5" width="16" height="8" rx="2"/>
  <path stroke="${trim}" d="M-6 7h12M-6 10h12"/>`

const watch = `
  <path fill="#9b573a" d="M14 2H26L28 34L25 38H15L12 34Z"/>
  <circle cx="20" cy="20" r="13" fill="#d8a65b"/>
  <circle cx="20" cy="20" r="10" fill="#faf1ce"/>
  <path d="M20 12V13M20 27V28M12 20H13M27 20H28M15 16L20 20L25 14" fill="none" stroke-width="2"/>
  <circle cx="20" cy="20" r="2.2" fill="#e26143" stroke="none"/>`
const lamp = `
  <rect x="14" y="16" width="12" height="22" rx="3" fill="#465061"/>
  <path fill="#c48a45" d="M14 19L9 11V6H31V11L26 19Z"/>
  <ellipse cx="20" cy="7" rx="11" ry="4" fill="#b3c3c6"/>
  <path fill="none" stroke="#fff7d1" d="M13 12L16 16M17 23V33"/>
  <rect x="20" y="23" width="4" height="6" rx="2" fill="#e17137"/>`

// The four-petal print is also woven into the legs of the character model.
const flowers = (points, size) => points.map(([x, y], i) =>
  `<path fill="${i % 2 ? '#d8d6cf' : '#8f919d'}" stroke="none" transform="translate(${x} ${y}) scale(${size})" d="M-1-1C-4-5 4-5 1-1C5-4 5 4 1 1C4 5-4 5-1 1C-5 4-5-4-1-1Z"/>`).join('')
const jumper = `<path fill="currentColor" d="M14 5Q20 8 26 5L33 8L38 28L31 30L29 18V35Q20 38 11 35V18L9 30L2 28L7 8Z"/>
  <path stroke="none" fill="#071a30" opacity=".3" d="M29 14V35L21 36L25 31L26 18ZM11 29V16L7 28L9 29Z"/>
  <path fill="none" d="M14 6Q20 15 26 6M11 32Q20 35 29 32M4 25L9 26M31 26L36 25"/>
  <path stroke="#fff6d9" opacity=".48" fill="none" d="M7 16L9 10L12 9"/>`
const denim = `<path fill="currentColor" d="M11 4H29L34 36L24 37L20 16L16 37L6 36Z"/>
  <path stroke="none" fill="#121828" opacity=".4" d="M11 6H29V9H11ZM20 13L26 33L24 35L20 18L16 36L13 35Z"/>
  <path fill="none" d="M10 8H30M10 14L15 10M30 14L25 10"/>
  <circle cx="20" cy="6" r="1.1" stroke="none" fill="#eed08a"/>`

const clothes = {
  watch, light: lamp,
  summerTee: `<path fill="currentColor" d="M14 5Q20 9 26 5L33 8L39 17L31 21L29 17V35Q20 38 11 35V17L9 21L1 17L7 8Z"/>
    <path stroke="${navy}" stroke-width="3" fill="none" d="M14 6Q20 15 26 6M12 15H28"/>
    <path stroke="${navy}" fill="none" d="M3 16L9 19M31 19L37 16"/>
    <path stroke="${teal}" stroke-width="2" d="M12 19H28"/>
    <path stroke="none" fill="#071a30" opacity=".23" d="M29 15V35L21 36L25 31L26 18Z"/>`,
  trainers: `<g stroke-width="2.8" transform="translate(13 14) scale(.65)">${boot(trainers.id)}</g>
    <g stroke-width="2.8" transform="translate(22 26) scale(.65)">${boot(trainers.id)}</g>`,
  starterBoots: `<g stroke-width="2.8" transform="translate(13 20) scale(.57)">${boot('street')}</g>
    <g stroke-width="2.8" transform="translate(23 29) scale(.58)">${boot('street')}</g>`,
  teal: jumper + `<path fill="none" stroke="#c2d6cf" stroke-width="2.4" d="M14 21L20 15L26 21"/>
    <path fill="none" stroke="#254d59" d="M16 24L20 20L24 24"/>`,
  stripeKnit: jumper + `<path fill="none" stroke="#6d7078" stroke-width="3" d="M13 14H27M13 21H27M13 28H27M8 13L10 14M6.5 20L9 21M30 14L32 13M31 21L33.5 20"/>`,
  puffer: jumper + `<path fill="none" stroke="#6f0b12" d="M12 14H28M12 20H28M12 26H28M7 14H10M6 20H9M30 14H33M31 20H34"/>
    <path fill="#a9171e" d="M14 4Q20 1 26 4L27 10Q20 13 13 10Z"/>
    <path d="M20 6V36M13 28L16 24M27 28L24 24"/><path stroke="#ffdf9e" d="M21 7V11"/>`,
  hoodieOrange: jumper + `<path fill="#42434b" d="M12 9Q9 1 20 2Q31 1 28 9L20 13Z"/>
    <path stroke="#a6a8ae" d="M20 13V35M13 28L16 24M27 28L24 24"/>
    <path stroke="#ef7d23" stroke-width="2.5" d="M25 15V19M16 12L15 17"/>`,
  jeans: denim + `<path stroke="#e9bf82" stroke-dasharray="2 2" d="M12 12L9 33M28 12L31 33"/>
    <path fill="#87a1bd" d="M6 32L16 33V37L5 36ZM24 33L34 32L35 36L24 37Z"/>`,
  trousers: denim + flowers([[17,12],[24,14],[13,18],[27,20],[15,24],[25,25],[11,30],[29,31]], .65),
  hands: `<g transform="translate(11 17) rotate(-18)">${mitten}</g>
    <g transform="translate(29 23) rotate(17) scale(-1 1)">${mitten}</g>`,
  coat: `<path fill="currentColor" d="M14 5L8 8Q6 9 5 14L2 27L8 29L11 20L10 35Q20 38 30 35L29 20L32 29L38 27L35 13Q34 9 31 8L26 5Z"/>
    <path stroke="none" fill="#071a30" opacity=".33" d="M10 31L18 32L19 36L11 34ZM23 11L27 7L29 34L21 36ZM33 11L37 26L34 27Z"/>
    <path fill="#2b3947" d="M14 4Q20 2 26 4V9L20 13L14 9Z"/>
    <path fill="none" stroke="#fff2c9" d="M20 13V35M11 9Q8 11 7 17M12 24L16 25M24 25L28 24"/>
    <path fill="${wool}" d="M2 26L9 28L8 32L1 30ZM31 28L38 26L39 30L32 32Z"/>
    <path stroke="${trim}" d="M3 28L7 29M33 29L37 28"/>`,
  legs: `<path fill="#44586d" d="M11 3H30L34 36L23 37L20 17L17 37L6 36Z"/>
    <path stroke="none" fill="#2b3947" d="M12 10H28L33 35H25L22 13L19 16L12 35H8L14 22L9 24Z"/>
    <path fill="#79553a" d="M10 3H30V8H10Z"/><rect x="17" y="3" width="6" height="5" rx="1" fill="#ffe2a1"/>
    <path stroke="#a4baca" fill="none" d="M11 13L15 10M25 10L29 13M9 33H15M25 33H31M29 20L30 25"/>`,
}

const beam = '<ellipse cx="20" cy="7" rx="11" ry="4" fill="#fff6b8"/><path fill="none" stroke="#ffdd71" stroke-width="2" d="M6 6L2 4M7 10L3 13M34 6L38 4M33 10L37 13"/>'

const bootView = { felt: '-21 -30 50 50', rubber: '-31 -46 61 61', studs: '-24 -30 54 52' }

export function garmentArt(id, slot = 0, layer = false) {
  if (Object.hasOwn(bootView, id)) return `<svg class="garmentArt" width="40" height="40" viewBox="${bootView[id]}" aria-hidden="true">
    <g stroke="#142535" stroke-width="1.5" stroke-linejoin="round" transform="rotate(-9)">${boot(id, layer)}</g>
  </svg>`
  if (isHat(id)) return `<svg class="garmentArt" width="40" height="40" viewBox="49 -26 122 122" aria-hidden="true">
    <g stroke="#142535" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" color="${paint(hatColor(id))}">${hats[id]}</g>
  </svg>`
  const fitting = fittingArt(id)
  if (fitting) return fitting
  if (id === 'starterGloves') id = 'hands'
  const { art = id, color } = allGarments[id] ?? {}
  id = art
  if (!Object.hasOwn(clothes, id)) return ''
  const colour = color != null ? paint(color) : id === 'hands' ? wool : paint(jacketColor(slot))
  return `<svg class="garmentArt" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
    <g stroke="#142535" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" color="${colour}">${clothes[id]}${layer && id === 'light' ? beam : ''}</g>
  </svg>`
}

const patches = `
  <path fill="${paint(canvasTrim.leather)}" d="M36 161L48 165Q44 174 52 185Q31 187 36 161ZM158 147L171 147L178 161L171 165Z"/>
  <path fill="none" stroke-width="1.5" stroke="#ffd58e" stroke-dasharray="2 4" d="M39 166Q37 180 46 181M166 150L173 161"/>`

const tools = {
  watch, light: lamp,
  lens: `<rect x="11" y="16" width="18" height="8" rx="3" fill="#76827f"/>
    ${[11,29].map(x => `<g transform="translate(${x} 0)">
      <path fill="#57686a" d="M-8 27L-4 6H5L8 27Z"/>
      <path stroke="#c4cebf" d="M-3 11H4"/>
      <circle cy="26" r="8.5" fill="#4192aa"/><circle cy="26" r="5.5" fill="#244359"/>
      <path stroke="#c7fdfe" fill="none" stroke-width="3" d="M-4 25Q-3 22 0 22"/>
    </g>`).join('')}`,
  whistle: `<circle cx="19" cy="5" r="4" fill="none" stroke="#f5d19e" stroke-width="3"/>
    <path fill="#db5136" d="M14 8H25L26 21Q35 34 21 37Q10 38 10 28Q10 24 14 21Z"/>
    <path stroke="#ffc265" stroke-width="3" d="M17 11V19M14 29Q14 25 18 25" fill="none"/>
    <path d="M20 16H24V20H20Z"/>`,
}

function kit({ neck, light, watch, map }, on) {
  const clip = (item, x, y, scale, angle) => {
    if (!item) return ''
    const art = Object.hasOwn(tools, item) ? tools[item] : `<g transform="translate(-4 -4)">${bagArt({ id: item })}</g>`
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale}) translate(-20 -20)">${art}</g>`
  }
  return `
    ${neck ? '<path fill="none" stroke="#433638" stroke-width="3.5" d="M90 109L106 143H118L131 111"/>' : ''}
    ${clip(neck, 112, 149, .81, -4)}
    ${!on ? clip(light, 142, 128, .61, 4) : ''}
    ${clip(watch, 62, 158, .69, 38)}
    ${clip(map, 91, 174, .67, 9)}`
}

// An installed pad belongs to the pair even after the player takes it off.
export function carriedGarmentArt(id, bag, slot = bag?.jacketSlot) {
  return garmentArt(id, slot, id === 'felt' && bag?.fitted?.(id))
}
