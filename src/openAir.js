import { mast, mastHeight } from './mastPlan.js'

// How far a camera that looks down on the town sees nothing but air. The layers of a road lie
// only millimetres over one another, and the near plane has to be out there to keep them apart.
// Trees, houses and the water tower stay below `roof` metres above the ground.
export function openAir(eye, target, lens, height, roof = 38) {
  const along = Math.hypot(target.x - eye.x, target.z - eye.z), down = eye.y - target.y, far = Math.hypot(along, down)
  // How much the lowest line of sight falls for every metre in front of the camera.
  const fall = (down + lens * along) / far
  const clear = (x, z) => (eye.y - height(x, z) - (Math.hypot(x - mast.x, z - mast.z) < 30 ? mastHeight + 3 : roof)) / fall
  let near = clear(eye.x, eye.z)
  // Three metres to the side for every two ahead cover the widest screens.
  for (let i = 0; i < 200 && near > 4; i++) {
    const r = 1.5 * near * Math.sqrt(i / 200)
    near = Math.min(near, clear(eye.x + r * Math.cos(2.4 * i), eye.z + r * Math.sin(2.4 * i)))
  }
  return near
}
