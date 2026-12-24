// The old games on the computer in the study, and what its screen can show to a
// friend who stands in the room. The number travels, so new ones go at the end.
export const oldNames = ['half', 'half2', 'gta2', 'andreas', 'hammer']
export const screens = ['desk', ...oldNames]
export const readScreen = n => Number.isInteger(n) && n > 0 && n <= screens.length ? n : undefined
// The friend at the computer in this room, if there is one.
export const atComputer = (s, y, others) => others.find(p => p.pc && Math.hypot(p.x - s.x, p.z - s.z) < 5 && Math.abs(p.y - y) < 1.6)
