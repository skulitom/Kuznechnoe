import { canvasTrim, gaiter, leather } from './fittingMaterials.js'
import { trimColor, woolColor } from './handWool.js'
import { canvasColor } from './partyPlayers.js'

const paint = n => '#' + n.toString(16).padStart(6, '0')

// These fittings have their own silhouettes, even on the prompt before
// the player has put them on.
const glove = `
  <path fill="${paint(leather)}" d="M-7 5V-6Q-7-9-4-8V-11Q-3-14-1-12Q1-17 3-12Q7-13 7-9V-3L9-5Q13-7 12-2L7 5Z"/>
  <path fill="none" stroke="#7e4625" stroke-width="1.1" d="M-4-8v5M-1-12v8M3-12v8M7-3L5 0"/>
  <path stroke="#ffe4ae" fill="none" stroke-width="1.2" d="M-4 1H2"/>
  <path fill="${paint(woolColor)}" d="M-7 4H7L8 12H-8Z"/>
  <path stroke="${paint(trimColor)}" d="M-6 7H6M-6 10H6"/>`

const wrap = `
  <path fill="${paint(gaiter.cloth)}" d="M-8-12H8Q6 0 8 12Q0 15-8 12Q-6 0-8-12Z"/>
  <ellipse fill="#263830" rx="8" ry="2.6" cy="-12"/>
  <path stroke="${paint(gaiter.seam)}" stroke-width="3" d="M0-9V10"/>
  <path stroke="${paint(gaiter.strap)}" stroke-width="3.8" d="M-7-6H7M-7 8H7"/>
  <path fill="${paint(gaiter.tongue)}" stroke="${paint(gaiter.buckle)}" d="M-3-8H3V-4H-3ZM-3 6H3V10H-3Z"/>`

const shapes = {
  hands: `<g transform="translate(11 17) rotate(-17)">${glove}</g>
    <g transform="translate(29 23) rotate(16) scale(-1 1)">${glove}</g>`,
  legs: `<g transform="translate(10 18) rotate(5)">${wrap}</g>
    <g transform="translate(30 22) rotate(5)">${wrap}</g>`,
  coat: `
    <path fill="${paint(canvasColor)}" d="M14 4L7 8Q5 10 4 15L1 31L8 32L10 22V36H30V22L32 32L39 31L35 11Q34 9 31 7L26 4Z"/>
    <path fill="${paint(canvasTrim.leather)}" stroke="#583722" d="M4 16L9 17L8 23L3 22ZM31 17L36 16L37 22L32 23Z"/>
    <path fill="#645132" d="M14 3H26L20 12Z"/>
    <path d="M20 11V36" stroke-width="2.4"/>
    <path stroke="${paint(canvasTrim.pull)}" d="M21 11V15"/>
    <path fill="${paint(canvasTrim.pocket)}" stroke="#57452b" d="M11 19H18V28H11ZM22 19H29V28H22Z"/>
    <path stroke="${paint(canvasTrim.flap)}" stroke-width="2.7" d="M12 20H17M23 20H28"/>
    <path stroke="${paint(canvasTrim.leather)}" stroke-width="2.3" d="M14 21h1M25 21h1"/>`,
}

export function fittingArt(id) {
  return Object.hasOwn(shapes, id) ? `<svg class="garmentArt" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
    <g stroke="#142535" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${shapes[id]}</g>
  </svg>` : ''
}
