// The roadside ditch and the short bank above the lake are narrower
// than the elevation grid. Use metres along and across the mapped road.
// Positive lateral distance is toward the lake, looking toward the beach.
const len = Math.hypot(0.662, 0.75)
const dx = 0.662 / len,
  dz = 0.75 / len
const origin = [-650, -1413.9]
export const shoreNodes = [
  [-626.8, -1386.5],
  [-636.2, -1399.8],
  origin,
  [-671.8, -1438.4],
  [-700.9, -1471.8],
  [-718.9, -1492.6],
]
const knots = shoreNodes.map(([x, z]) => {
  const a = x - origin[0],
    b = z - origin[1]
  return [-dx * a - dz * b, -dz * a + dx * b]
})
const clamp = (t) => Math.min(1, Math.max(0, t))
const fade = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const arc = (d, r) => 1 - fade(Math.abs(d) / r)
// On the lake side the packed shoulder breaks over into the hollow.
// Its lip wanders less than the ditch bottom and stays clear of the lane.
const bend = u => .17 * Math.sin(.48 * u) + .088 * Math.cos(1.16 * u)
export const shoulderLip = (u, edge = bend(u)) => 4.09 + .35 * edge
function centre(u) {
  let w = knots[0][1]
  for (let i = 1; i < knots.length; i++) {
    const [a, p] = knots[i - 1],
      [b, q] = knots[i]
    w += (q - p) * clamp((u - a) / (b - a))
    if (u < b) break
  }
  return w
}
export function vergePoint(u, w) {
  const v = w + centre(u)
  return [origin[0] - dx * u - dz * v, origin[1] - dz * u + dx * v]
}
export function vergeCoord(x, z) {
  const a = x - origin[0],
    b = z - origin[1],
    u = -a * dx - b * dz
  return [u, -a * dz + b * dx - centre(u)]
}
// Subdivide the drainage cells into 25 cm triangles. Interpolate the
// exact same diagonal for the camera, trunk roots and rendered mesh.
export const vergeSubdivisions = 16
export function vergeRise(x, z) {
  if (x < -720 || x > -615 || z < -1492 || z > -1374) return 0
  const step = 4 / vergeSubdivisions
  const a = Math.floor(x / step) * step,
    b = Math.floor(z / step) * step
  const u = (x - a) / step,
    v = (z - b) / step
  if (!u && !v) return heightOffset(a, b)
  const right = heightOffset(a + step, b),
    lower = heightOffset(a, b + step)
  return u + v <= 1
    ? heightOffset(a, b) * (1 - u - v) + right * u + lower * v
    : heightOffset(a + step, b + step) * (u + v - 1) + right * (1 - v) + lower * (1 - u)
}
function heightOffset(x, z) {
  if (x < -720 || x > -615 || z < -1492 || z > -1374) return 0
  const [u, w] = vergeCoord(x, z)
  if (u <= -35 || u >= 88 || Math.abs(w) < 3.55 || Math.abs(w) > 10.3) return 0
  const blend = fade((u + 35) / 11) * fade((88 - u) / 18)
  const edge = bend(u)
  const lip = shoulderLip(u, edge)
  const rough = 0.041 * Math.sin(2.61 * x + z) * Math.sin(3.7 * z - 0.89 * x)
  const margin = fade((Math.abs(w) - 3.82) / 0.36)
  // A shallow rounded crown beside the packed shoulder, a hollow at
  // about five metres and a raised root mat before the shore drops away.
  const profile =
    w > 0
      ? 0.078 * arc(w - lip, 0.47) -
        (0.365 + 0.03 * Math.sin(0.47 * u)) * arc(w - 4.97 - edge, 1.17) * fade((w - lip + .11) / .54) +
        (0.397 + 0.056 * Math.cos(u * 0.77)) * arc(w - 7.02 - edge, 3.16) * fade((w - 5.18 - edge) / 1.3)
      : 0.295 * arc(w + 4.47 + edge, 1.24) - 0.124 * arc(w + 6.14, 1.38)
  // At the winter viewpoints the near bank masks the bottom of the
  // ice. Lift the root shelf locally, leaving the ditch and culvert alone.
  const shelf = w > 0 ? arc(u - 2, 22) * fade((w - 5.08) / 2.36) * fade((10.3 - w) / 2.12) : 0
  const stony = fade((Math.abs(w) - 4.07) / .54) * fade((10.3 - Math.abs(w)) * 0.43)
  return blend * margin * (profile + .48 * shelf + rough * stony)
}

// Only refine the terrain cells that intersect the two banks.
export function vergeCells(register) {
  for (let u = -36; u <= 90; u += 2) {
    for (const side of [-1, 1])
      for (let w = 2; w <= 12; w += 2) {
        const [x, z] = vergePoint(u, w * side)
        register(x, z)
      }
  }
}

// Use the same mapped bends for the ground material. The dark patches
// are leaf litter, spruce roots and gravel showing through shallow snow.
const offset = knots
  .slice(1)
  .map(([u, w], i) => {
    const [a, p] = knots[i]
    return `centreline+=(${(w - p).toFixed(6)})*clamp((along-(${a.toFixed(5)}))/${(u - a).toFixed(5)},0.,1.);`
  })
  .join('\n')
export const vergeSurface = `
  if(rockP.x> -732. && rockP.x< -599. && rockP.z> -1499. && rockP.z< -1360.){
    vec2 q=rockP.xz-vec2(-650.,-1413.9);
    vec2 axis=normalize(vec2(.662,.75));
    float along=-dot(q,axis);
    float centreline=${knots[0][1].toFixed(6)};
    ${offset}
    float lateral=dot(q,vec2(-axis.y,axis.x))-centreline;
    float d=abs(lateral);
    float band=smoothstep(-36.,-23.,along)*(1.-smoothstep(70.,90.,along));
    band*=smoothstep(2.99,3.62,d)*(1.-smoothstep(10.,17.,d));
    if(band>.001){
      float grit=texture2D(fragments,q*.58).g;
      vec3 moss=texture2D(floorMap,q*.32).rgb;
      float bark=texture2D(floorMap,q*.89).r;
      float duff=texture2D(floorMap,q*.107).g;
      float snowdrift=smoothstep(.58,.81,duff*.84+bark*.43+grit*.35);
      float bend=.17*sin(along*.48)+.088*cos(along*1.16);
      float lip=lateral>0. ? 4.09+.35*bend : 4.47+bend;
      float rim=1.-smoothstep(.0,.61,abs(d-lip+.21)+.24*(bark-.42));
      float channel=1.-smoothstep(.18,.94,abs(lateral-4.97-bend));
      // Grader spoil lies just outside the compacted strip. The fines
      // wash down to the darker bottom where the snow breaks up.
      float coarse=1.-smoothstep(-.24,.48,d-lip+.43*(bark-.38)+.52*(duff-.37));
      vec3 roots=moss*vec3(.374,.346,.192)*(.33+1.71*bark);
      vec3 gravel=vec3(.28,.225,.174)*(.38+grit*2.);
      vec3 earth=mix(roots,gravel,coarse)*mix(vec3(1.),vec3(1.04,.92,.84),season.y);
      earth=mix(earth,vec3(.23,.179,.137)*(.37+1.28*grit),.59*channel);
      earth*=.76+duff*.76-.41*channel;
      float debris=.59*noise(q*1.53)+.27*noise(q*4.91)+.14*noise(q*16.);
      float drift=.76*noise(vec2(along*.31,lateral*1.79))+.24*noise(q*6.24);
      float spill=smoothstep(.48,.69,drift+.52*(grit-.28))*rim;
      earth=mix(earth,gravel*1.2,.41*spill);
      float scour=(debris-.5)*.346+(drift-.5)*.173;
      float rootsEdge=smoothstep(5.28,7.42,d);
      // Break through the snow in patches of litter, with speckled edges
      // that soften outside walking distance.
      float needles=texture2D(floorMap,q*2.68).g;
      float trace=noise(vec2(along*3.6,lateral*6.2)+debris);
      float bare=smoothstep(.592,.722,bark*.34+duff*.39+grit*.41+.145*needles-.054*rim-.056*channel+scour
        +.027*rootsEdge+.17*(trace-.5));
      vec3 crust=mix(vec3(.24,.25,.264),vec3(.77,.806,.845),snowdrift+channel*.12);
      crust*=.74+.49*grit;
      // January views show broken litter along the bottom of the hollow
      // and beneath the trees, separated by a clean lip of ploughed snow.
      float thaw=smoothstep(.533,.638,.56*debris+.44*trace+.48*(needles-.31)+.38*(bark-.34));
      thaw*=smoothstep(.14,.39,grit+.21*needles);
      float litter=thaw*max(rootsEdge,channel)*(1.-rim);
      vec3 winter=mix(crust,earth*.115,max(bare*.99,litter*.99));
      winter*=.87-.19*rootsEdge+.26*drift;
      winter*=vec3(1.04,1.,.957)*(1.-.29*channel);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(earth,winter,season.z),band*.96);
    }
  }
`
