// Measured at the foot of each tree in the 768 px summer cutouts. The
// winter silhouettes, unlike the leafy ones, are drawn on the centreline.
export const stemPixels = [347, 264, 387, 396]
const atlasStem = stemPixels.map(x => ((x / 768 - 0.5) * 492 / 512).toFixed(6))

// Leaf clusters must shed their leaves in winter, without growing a second
// bare trunk. Keep the seeded variation draw even for these attached leaves.
export function addCrown(plants, x, y, z, h, kind, hue, shade, variation) {
  plants.shrubs.push(x, y, z, h, kind, hue, shade, -1 - variation)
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
export const treeProjection = `
  vec3 treeVertex(vec4 base,vec4 species,vec2 corner,float bare,out vec2 uv) {
    float kind=species.x;
    float column=mod(kind,4.);
    bool bough=kind>11.5;
    bool spray=species.w<0. || bough;
    float width=.68+.04*float(kind>3.5&&!bough)+species.y*.16+.74*step(7.5,kind);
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
    if(species.w<0.)uv.y+=1.;
    if(bough)uv=(vec2(column,2.)+vec2(.5+side,.27+.725*corner.y))*vec2(.25,1./3.);
    return base.xyz+base.w*offset;
  }
`

