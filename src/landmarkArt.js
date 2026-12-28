// Tiny postcards use the public landmark's silhouette only.
export function landmarkArt(id) {
  const water = ['lake', 'beach', 'reed-lake', 'marsh-bridge'].includes(id)
  const quarry = ['quarry', 'granite-field'].includes(id)
  const crag = ['stone', 'school-rock', 'lovers-rock', 'town-stone'].includes(id)
  const rail = ['station', 'rail', 'crossing'].includes(id)
  const path = ['hike', 'ruins', 'volkovskoye', 'almaz'].includes(id)
  const scene = water ? '<path fill="#3982a1" d="M0 25H64V44H0Z"/><path stroke="#b3e7e7" stroke-width="2" d="M13 29H30M25 34H52M6 40H25"/>' :
    quarry ? '<path fill="#5b6673" d="M0 14L22 24L40 22L64 14V44H0Z"/><path fill="#364354" d="M0 19L20 30L46 28L64 22V44H0Z"/><path fill="#639594" d="M7 38L44 33L64 32V44H14Z"/>' :
    crag ? '<path fill="#627581" d="M8 42L22 12L42 8L59 42Z"/><path fill="#314855" d="M24 42L42 8L59 42Z"/><path fill="#3b775a" d="M0 35L16 39L59 35L64 44H0Z"/>' :
    id === 'stadium' ? '<path fill="#af6548" d="M5 34L22 20H44L61 34Z"/><path fill="#70b26f" d="M11 32L22 22H44L55 32Z"/><path fill="none" stroke="#fef8d9" stroke-width="2" d="M17 31V17H43V31"/>' :
    rail ? '<path fill="#263745" d="M8 44L31 20H35L56 44Z"/><path fill="#e1714d" d="M19 11H45V34H19Z"/><path fill="#294b53" d="M22 14H31V22H22ZM33 14H42V22H33Z"/><path stroke="#ffe8a3" stroke-width="3" d="M22 29H27M37 29H42"/>' :
    path ? '<path fill="#f5cb75" d="M12 44Q15 30 38 27L30 21Q58 27 42 31L34 44Z"/>' :
    '<path fill="#e6c991" d="M15 14H46V34H15Z"/><path fill="#b25b41" d="M11 16L30 5L50 16Z"/><path stroke="#34596c" stroke-width="5" d="M21 19V25M30 19V25M39 19V25M30 28V34"/>'
  return `<svg viewBox="0 0 64 44" width="64" height="44" aria-hidden="true" class="guidePostcard">
    <path fill="${quarry || rail ? '#ffbc8b' : '#88cdda'}" d="M0 0H64V44H0Z"/>
    <circle cx="49" cy="10" r="6" fill="#fff1b2"/>
    <path fill="#448976" d="M0 14L15 20L41 17L64 22V44H0Z"/>
    ${scene}
    <path fill="#173f43" d="M0 43V30L6 18L14 40L0 44ZM53 44L59 22L64 32V44Z"/>
  </svg>`
}
