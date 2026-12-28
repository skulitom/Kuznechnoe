import { tr } from './language.js'

// Small practice diagrams use invented traces and holes. They never move
// the real meter or place a player's rubbing on a die.
export function worksGesture(press) {
  const label = press ? tr('Совмести отверстия', 'Match the holes') : tr('Совмести сколы', 'Match the notches')
  const instruction = press
    ? tr('Выбери оттиск, затем штырьки.', 'Select a rubbing, then the pins.')
    : tr('Подведи нижний след под верхний.', 'Slide the lower trace under the upper one.')
  const diagram = press ? `<path d="M30 8h66v36H30z" fill="#c09355"/>
    <g fill="#fff4bf"><circle cx="44" cy="17" r="4"/><circle cx="82" cy="17" r="4"/></g>
    <g class="moveRubbing"><path d="M34 12h58v40H34z" fill="#e1edf0"/>
      <path d="M46 33h32m-32 7h18" stroke-width="3"/>
      <g fill="#425448"><circle cx="44" cy="17" r="3"/><circle cx="82" cy="17" r="3"/></g>
    </g><path d="M18 51V14m-6 7 6-7 6 7" fill="none"/>`
    : `<path d="M6 20H48l5-11 6 11h47" stroke="#a3442b"/>
    <path d="M53 2v50" stroke-dasharray="2 4" opacity=".65"/>
    <path class="moveTrace" d="M6 27H48l5 11 6-11h47" stroke="#2a6383"/>
    <path d="M28 48H81m-47-5-6 5 6 5m41-10 6 5-6 5"/>`
  return `<details class="worksGesture">
    <summary>${label}</summary>
    <div><svg aria-hidden="true" viewBox="0 0 112 60" fill="none" stroke="#3b514c" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      ${diagram}</svg>${instruction}</div>
  </details>`
}
