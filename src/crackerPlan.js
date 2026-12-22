// Two packs of firecrackers from the upstairs till at Solnishko. The small
// ones light on the side of their own box, the big one has a green fuse.
// The names and the boxes belong to this town, not to a real brand.
export const crackerKinds = {
  petards: {
    name: ['Петарды «Дятел»', 'Woodpecker firecrackers'],
    pack: 20, fuse: 4.2, hold: 2.5, speed: 10.4, size: .012, tall: .068, reach: 320,
  },
  owls: {
    name: ['Петарды «Филин»', 'Eagle Owl bangers'],
    pack: 4, fuse: 5.2, hold: 3.2, speed: 8.4, size: .022, tall: .118, reach: 900,
  },
}
export const crackerIds = Object.keys(crackerKinds)
export const isCracker = id => crackerIds.includes(id)
// Seconds to bring the box over and strike, and to swing the arm.
export const strikeTime = .34
export const throwTime = .5
