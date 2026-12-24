// The duty office and signal post by the southern end of the platform, OpenStreetMap way 138473110, as in
// photographs of the late 1970s and the 1980s. All places are in the frame of the platform, see stationPlan.js:
// u runs along it towards St Petersburg and w across it, away from the town. Heights are above the rails.
const clamp = t => Math.max(0, Math.min(1, t)), smooth = t => (t = clamp(t)) * t * (3 - 2 * t)

export const duty = { x: 877.225, z: 1174.83, u: 146.57, w: -19.13, turn: .0283, long: 23.35, deep: 12.84, floor: 3.05, wall: 3.52, high: 4.3 }

// Openings as [middle, width, bottom, top], measured from the north-western corner on the side of the tracks,
// from the corner by the tracks on both ends. The side of the yard is not in any photograph.
const tall = [.94, 3.05], small = [2.4, 3.05]
export const windows = {
  track: [[1.16, 1.1, ...small], [3.56, 1.1, ...small], ...[6.66, 9.75, 12.2, 14.64, 17.04, 19.83, 22.1].map(u => [u, 1.1, ...tall])],
  south: [[1.75, 1.15, ...tall], [4.6, 1.15, ...tall]],
  north: [[2.1, 1.9, ...small], [5.1, 1.2, ...small]],
  yard: [3.2, 7.1, 11.7, 16.2, 20.3].map(u => [u, 1.1, ...tall]),
}
export const door = [7.6, 1.3, 0, 2.25]
export const canopy = { from: 5.95, to: 9.15, out: 1.55 }

// The bank. The height survey puts the ground about three metres over the rails along the front of the office and
// nearly four in the yards behind it, from here to the end of the station. Beyond the steps it is less steep.
const line = (points, t) => {
  for (let i = 1; i < points.length; i++) {
    const [[a, y], [b, z]] = [points[i - 1], points[i]]
    if (t < b) return y + (z - y) * clamp((t - a) / (b - a))
  }
  return points.at(-1)[1]
}
const steep = [[2.6, 0], [4.2, .45], [10.8, 2.75], [12, 2.9], [17, 2.9], [30, 3.8], [40, 3.9]]
// The same with a shelf for the landing, fitted to the four-metre grid of the ground so that the steps lie on it.
const shelf = [[2.66, 0], [4.33, .5], [7.57, 1.83], [9.43, 1.87], [10, 2.36], [10.45, 2.9], [17, 2.9], [30, 3.8], [40, 3.9]]
const gentle = [[2.6, 0], [5, .8], [8, 1.6], [12, 2.3], [16, 2.9], [20, 3.4], [26, 4], [32, 4.2], [40, 4]]
export function bankRise(u, w) {
  const out = -w, start = 117 + 8.5 * smooth((out - 20) / 7)
  const along = smooth((u - start) / 15) * (1 - smooth((u - 206) / 24)), t = smooth((u - 166) / 9), near = smooth((9 - Math.abs(u - 160.5)) / 3)
  return along * ((line(steep, out) * (1 - near) + line(shelf, out) * near) * (1 - t) + line(gentle, out) * t)
}

// Steps from the platform to the door, where OpenStreetMap has them: nine, a landing, and seven more.
export const flight = { u: 160.5, half: .82, from: 4.3, rise: .149, tread: .33, lower: 9, upper: 7, landing: 1.1, foot: .52, reach: 12.9 }
const middle = flight.from + flight.lower * flight.tread, second = middle + flight.landing
export const flightEnd = second + flight.upper * flight.tread
export const flightTop = flight.foot + (flight.lower + flight.upper) * flight.rise
export const treads = [
  [2.06, flight.from, flight.foot],
  ...Array.from({ length: flight.lower }, (_, i) => [flight.from + i * flight.tread, flight.from + (i + 1) * flight.tread, flight.foot + (i + 1) * flight.rise]),
  [middle, second, flight.foot + flight.lower * flight.rise],
  ...Array.from({ length: flight.upper }, (_, i) => [second + i * flight.tread, second + (i + 1) * flight.tread, flight.foot + (flight.lower + i + 1) * flight.rise]),
  [flightEnd, flight.reach, flightTop],
]
export function flightRise(u, w) {
  if (Math.abs(u - flight.u) > flight.half || -w < 2.06 || -w > flight.reach) return
  return treads.find(([, to]) => -w <= to)[2]
}
// The slope that both flights follow, for the handrails.
export const flightLine = out => line([[flight.from, flight.foot], [middle, flight.foot + flight.lower * flight.rise], [second, flight.foot + flight.lower * flight.rise], [flightEnd, flightTop], [99, flightTop]], out)
export const handrail = { off: .86, posts: [flight.from - .1, (flight.from + middle) / 2, middle + .12, second, (second + flightEnd) / 2, flightEnd + .15] }

// Bowls of flowers along the top of the bank, the bench by the wall, and the bed edged with white bricks.
export const bowls = [[139.5, -11.2], [146.8, -11.2], [153.6, -11.2], [163.6, -13.4], [166.6, -13.6], [169.6, -13.8]]
export const bench = { at: 4.35, out: .7 }
export const bed = { u: [163.6, 167.2], w: [-22.4, -17.2] }
// Spruces and a birch stood right behind the office.
export const dutyTrees = [
  [137.5, -31.5, 15.4, -3], [142.4, -33.6, 17.1, -2], [148.6, -31.2, 13.6, 1], [150.6, -35.4, 18.4, -1], [130.4, -34, 14.2, -2],
  [128.6, -21.6, 11.6, 1], [160.6, -43.4, 15.8, -2], [161.9, -48.6, 17.2, -3],
]

// Mown grass on the bank and under the limes, where the view from above shows ballast and roofs. Between the
// tracks lies the pink grit of the quarry with grass creeping in, as in the views of 2008 and 2021.
export const bankGround = `
      if(rockP.x>640. && rockP.x<980. && rockP.z>910. && rockP.z<1370.){
        vec2 d=rockP.xz-vec2(777.1,1066.1);
        float s=dot(d,vec2(.5765,.8171)), off=dot(d,vec2(.8171,-.5765));
        float edge=smoothstep(-185.,-150.,s)*(1.-smoothstep(300.,340.,s))*smoothstep(-41.,-35.,off)*(1.-smoothstep(1.6,3.,off));
        if(edge>.0){
          float fleck=texture2D(grass,m/1.65).r, pebble=sandTone(m/7.).g, wide=texture2D(floorMap,rockP.xz*.061).g+.5*texture2D(floorMap,rockP.xz*.013+.21).g;
          float green=smoothstep(.71,.9,wide+.22*(fleck-.43));
          vec3 grit=mix(vec3(.205,.135,.108),vec3(.31,.225,.185),pebble)*(.55+.75*pebble);
          vec3 turf=vec3(.118,.165,.045)*clamp(.3+1.7*fleck,.4,1.6);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(grit,turf,.85*green),.95*edge);
          stony=max(stony,.55*edge*(1.-green));
        }
      }
      if(rockP.x>812. && rockP.x<940. && rockP.z>1088. && rockP.z<1242.){
        vec2 d=rockP.xz-vec2(777.1,1066.1);
        float s=dot(d,vec2(.5765,.8171)), off=dot(d,vec2(.8171,-.5765));
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(56.,70.,s)*(1.-smoothstep(204.,230.,s))*smoothstep(2.6,5.2,off+3.*(fleck-.43))*(1.-smoothstep(40.,52.,off));
        float lie=.5+5.5*(clump-.378)+4.*(fleck-.431)+6.*(texture2D(grass,m/9.4).g-.378);
        float worn=smoothstep(.5,.68,texture2D(floorMap,rockP.xz*.047+.37).g+.25*fleck);
        float tuft=clamp(.4+1.1*lie,.34,1.9);
        vec3 turf=mix(vec3(.112,.205,.038),vec3(.2,.215,.075),smoothstep(.3,.9,lie))*tuft;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.2,.165,.1)*(.41+fleck*1.28),worn*.36),.93*edge);
      }`
