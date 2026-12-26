// Keep one seasonal batch for the low yellow flowers around town.
export function dandelion(petals, x, h, z, j, scale = 1, tilt = 1) {
  const y = h + 0.19 + Math.sin(j * 4.26) * 0.059
  const r = (0.038 + 0.009 * Math.sin(j * 10)) * scale
  const at = (u, v) => [x + u * r, y - (0.48 + 0.31 * Math.cos(j)) * v * r * tilt, z + v * r]
  petals.face([[x - 0.005, h, z], [x + 0.005, h, z], at(0, 0)], 0x667230, null, [0, 1, 2])
  petals.face(
    [at(-1, -0.36), at(-0.38, 1), at(0.8, 0.8), at(1, -0.47), at(0, -1)],
    j % 3 ? 0xecc636 : 0xf8d955,
    null,
    [0, 1, 2, 0, 2, 3, 0, 3, 4],
  )
}

// Foliage that hangs on a modelled branch has a negative last number. Below minus one it
// says where in the cluster the branch ends, so that the shoots grow out of the wood.
export const heldAt = (share) => -1 - Math.max(0, Math.min(0.98, share))

// The old trees have every twig modelled. Their leaves fall and leave nothing behind, which
// is two below that. The leaves of a young tree also keep close to its stem, two lower still.
export const leavesAt = (share, slim = false) => heldAt(share) - (slim ? 4 : 2)
export const leavesOnly = (number) => number < -2.5

// A tree top that stands on a modelled trunk has two added to its variation. It needs no roots.
export const raised = (variation) => 2 + variation
export const variationOf = (number) => number < 1.5 ? number : number - 2
export const variationGLSL = `float variationOf(float w){return w<1.5?max(0.,w):w-2.;}
  float branchEnd(float w){return w<-1.?mod(-1.-w,2.):0.;}
  bool leavesOnly(float w){return w<-2.5;}
  float slimSpray(float w){return w<-4.5?.52:1.;}
`

// Plans of streets and yards give a tree by the height of its crown and by how far that is above the ground.
// It comes whole from the forest, trunk, roots and branches in one. Needles that begin high up are those of a pine.
export const wholeTree = (x, z, h, k, lift) => [x, z, h + lift, k < 0 && lift > .5 ? -4 : k]

// Leaf clusters shed their leaves in winter and keep their twigs, without growing
// a second bare trunk. `hold` is the height of the branch end above y, in cluster heights.
// Callers still draw a variation, so that everything planted after them stays where it was.
export function addCrown(plants, x, y, z, h, kind, hue, shade, variation, hold = 0.3) {
  plants.shrubs.push(x, y, z, h, kind, hue, shade, heldAt((hold + 0.17) / 1.24))
}

// A little overlap covers the transparent margin and the downhill side of
// the trunk. Extend the base only, keeping the original canopy elevation.
export function plantTree(positions, x, ground, z, height, broad) {
  const burial = 0.08 + height * (broad ? 0.041 : 0.032)
  positions.push(x, ground - burial, z, height + burial)
}

// A bush is much wider at the base than a tree. Sample the downhill edge
// as well as the centre so the exposed stems still meet a steep bank.
export function plantShrub(positions, x, y, z, h, kind, ground) {
  const r = h * (kind === 6 ? 0.26 : 0.17)
  const edge = Math.min(ground(x - r, z), ground(x + r, z), ground(x, z - r), ground(x, z + r))
  const foot = Math.min(y, ground(x, z))
  const drop = Math.min(h * 0.48, Math.max(0, foot - edge))
  const burial = h * (kind === 6 ? 0.2 : 0.279) + 1.18 * drop
  positions.push(x, foot - burial, z, h * 1.07 + burial)
}

// Trees that grow close together stay slim, as in the wood along the lake road.
export const slimStand = `
  float standWidth(vec4 base,vec4 species){
    if(base.x< -1012. || base.x> -272. || base.z< -1745. || base.z> -640. || species.x>7.5)return 1.;
    return .75;
  }`
// Where a tree of unit shape goes: its height, width, turn and foot. A trunk is buried a
// little, a bough hangs and the shoots of a crown start at the end of their branch.
export const treePose = slimStand + `
  void treePose(vec4 base,vec4 species,out float h,out float wide,out float a,out vec3 foot){
    bool sprig=species.x>7.5, bough=species.x>11.5;
    h=sprig?base.w:(base.w-.08)/(1.+mix(.032,.041,step(3.5,species.x)));
    a=(sprig?fract(species.y*7.31+species.z*3.7+base.x*.37):species.w)*6.2831853;
    wide=sprig?(.92+.24*species.y)*slimSpray(species.w):mix(.82,1.18,species.y)*standWidth(base,species);
    #ifdef SHEET
      a=0.;wide=1.;
    #endif
    foot=base.xyz+vec3(0.,bough?h*.4:sprig?h*branchEnd(species.w):base.w-h,0.);
  }`
