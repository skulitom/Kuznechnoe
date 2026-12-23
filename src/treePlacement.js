// Measured at the foot of each tree in the 768 px summer cutouts. The
// winter silhouettes, unlike the leafy ones, are drawn on the centreline.
export const stemPixels = [347, 264, 387, 396]
const atlasStem = stemPixels.map(x => ((x / 768 - 0.5) * 492 / 512).toFixed(6))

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

// Same pivot and texture coordinates in the main pass and the shadow map.
// Tilt around the foot for rooted trees, around the branch for a spray.
// Trees that grow close together stay slim, as in the wood along the lake road.
export const slimStand = `
  float standWidth(vec4 base,vec4 species){
    if(base.x< -1012. || base.x> -272. || base.z< -1745. || base.z> -640. || species.x>7.5)return 1.;
    return species.x<.5 ? .6 : .74;
  }`
export const treeProjection = slimStand + `
  vec3 treeVertex(vec4 base,vec4 species,vec2 corner,float bare,out vec2 uv) {
    if(leavesOnly(species.w) && bare>.5){uv=vec2(0.);return base.xyz;}
    float kind=species.x;
    float column=mod(kind,4.);
    bool bough=kind>11.5;
    bool spray=species.w<0. || bough;
    float width=.68+.04*float(kind>3.5&&!bough)+species.y*.16+.74*step(7.5,kind);
    width*=standWidth(base,species)*slimSpray(species.w);
    float root=0.;
    if(kind>3.5 && kind<7.5 && bare<.5){
      const vec4 offsets=vec4(${atlasStem.join(',')});
      root=offsets[int(column)];
    }
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
    vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec3 dir=cameraPosition-base.xyz;
    float elevation=dir.y/max(.001,length(dir));
    float pitch=smoothstep(.3,1.,elevation);
    // Face the eye so turning in place leaves distant crowns still.
    // Above or directly beneath a branch, use the camera axis as the
    // horizontal direction becomes undefined. Keep parallel shadow rays.
    if(projectionMatrix[3][3]==0.){
      vec2 axis=vec2(dir.z,-dir.x);
      float align=1.-smoothstep(.3,.9,abs(elevation));
      right.xz=mix(right.xz,axis/max(.001,length(axis)),align);
    }
    float pivot=spray?.48:0.;
    vec3 offset=width*(corner.x-root)*right+vec3(0.,corner.y,0.);
    offset+=pitch*(corner.y-pivot)*vec3(up.x,0.,up.z)*.76;
    float side=bare>.5 && species.z>.5 ? -corner.x : corner.x;
    uv=(vec2(column,2.-floor(kind*.25))+vec2(.5+side,corner.y))*vec2(.25,1./3.);
    // Attached leaves have a row of their own. Their bare shoots are at the top of the winter sheet.
    if(species.w<0.)uv.y+=bare>.5?2./3.:1.;
    if(bough)uv=(vec2(column,2.)+vec2(.5+side,.27+.725*corner.y))*vec2(.25,1./3.);
    return base.xyz+base.w*offset;
  }
`

