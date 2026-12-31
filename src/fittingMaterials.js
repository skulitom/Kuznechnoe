// The pairs on the fitting shelves and in the player's hands use the same
// finishes. Height is measured in millimetres to the middle of the cuff.
export const boot = {
  studs: { upper: 0x6a4a35, rim: 0x503425, height: 147 },
  rubber: { upper: 0x51654d, rim: 0xffca64, height: 219 },
  felt: { upper: 0xc7a078, rim: 0xffedcd, height: 122 },
}
export const sole = 0x2a2522, grip = 0xde7339, leather = 0xdb8840
export const gaiter = { cloth: 0x738665, seam: 0x3b5147, strap: 0xe3b269, buckle: 0xb9cccd, tongue: 0x624731 }
export const canvasTrim = { pocket: 0xa98649, flap: 0xc5a971, leather: 0x924e30, pull: 0xe9bf82 }

// The relaxed pose used both on the shelf stands and in inspection.
export const glovePose = {
  fingers: [[.12, .18, .07, -.06], [.17, .19, .08, .01], [.20, .21, .07, .02], [.23, .24, .10, .06]],
  thumb: [.15, .15, .3, .16, .14],
}
