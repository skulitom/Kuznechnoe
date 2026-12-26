import * as T from 'three'

// Profiles in lamplight. Each row has eight positions of the arms in a
// stride, then eight of a gesture at the window. One sheet for the town.
export function shadowSheet() {
  const sheet = document.createElement('canvas')
  sheet.width = 16 * 80
  sheet.height = 4 * 112
  const g = sheet.getContext('2d')
  const shape = path => g.fill(new Path2D(path))
  const limb = (x, y, a, b, width) => {
    g.lineWidth = width
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(a, b)
    g.stroke()
  }
  g.lineCap = 'round'
  for (let row = 0; row < 4; row++) for (let i = 0; i < 16; i++) {
    const tea = row < 2, slim = row % 2, gesture = Math.max(0, (i - 8) / 7)
    const stride = i < 8 ? i / 3.5 - 1 : 0
    g.save()
    g.translate(i * 80 + 40, row * 112 + 73)
    // Bend from the waist to look down at the sill.
    g.rotate(gesture * (tea ? .035 : .37))
    if (slim) shape('M-12 34 Q-17 11 -12 -4 C-9 -17 -18 -35 -6 -40 L3 -40 Q17 -26 11 -16 L15 34 Z')
    else shape('M-17 34 L-15 -24 Q-16 -40 -6 -41 L5 -41 Q15 -37 14 -18 L18 34 Z')
    // Collar, neck, nose, lips and chin seen through a net curtain.
    g.save()
    g.translate(0, -39)
    g.rotate((tea ? -.12 : .35) * gesture + .06)
    shape('M-7 4 L-6 -6 C-16 -18 -6 -29 5 -23 Q11 -21 10 -14 L13 -10 L10 -9 L10 -7 L9 -6 Q10 -2 4 -3 L5 4 Z')
    if (row === 0) shape('M-7 -4 Q-15 -16 -9 -22 Q-4 -28 6 -25 L12 -23 Q12 -19 7 -19 L1 -19 L-1 -12 Z')
    if (row === 1) shape('M10 -19 Q8 -27 -4 -25 Q-11 -24 -11 -19 C-21 -21 -21 -8 -12 -10 Q-11 -6 -6 -3 L0 -16 Z')
    if (row === 2) shape('M-8 -3 Q-14 -9 -11 -17 L-5 -15 L-4 -9 L2 -6 L10 -8 Q10 2 3 1 Z')
    if (row === 3) shape('M-14 2 C-10 -7 -18 -22 -6 -25 Q9 -30 11 -16 L7 -17 L5 -10 Q6 0 2 2 Z')
    g.restore()
    // Far sleeve swings the other way. One hand is carrying a cup.
    limb(-4, -32, -4 - stride * 10, -8, 10)
    limb(-4 - stride * 10, -8, 2 - stride * 19, 16, 8)
    if (tea) {
      const x = 26 - gesture * 10, y = -18 - gesture * 32
      const elbow = 4 + 10 * gesture
      limb(0, -33, elbow, -9 - gesture * 6, 12)
      limb(elbow, -9 - gesture * 6, x - 3, y + 6, 9)
      g.translate(x, y)
      g.rotate(-gesture * .52)
      shape('M-6 0 L7 0 L5 10 Q1 12 -5 10 Z')
      g.lineWidth = 2
      g.beginPath()
      g.arc(6, 5, 3.5, -1.6, 1.6)
      g.stroke()
    } else {
      const x = stride * 10 + gesture * 6, y = -9 - gesture * 4
      limb(0, -32, x, y, 12)
      limb(x, y, 8 + 19 * stride + gesture * 23, 13 - gesture * 19, 9)
    }
    g.restore()
  }
  const texture = new T.CanvasTexture(sheet)
  texture.flipY = false
  return texture
}

// Measured across the glass. Zero keeps landings, shop fronts and little
// air vents out of the animation even when they have a lamp of their own.
export function windowAspect(width, height) {
  return width >= .85 && width <= 2.7 && height >= 1.05 && height <= 1.95 ? width / height : 0
}

// Work out the pose only at the corners. Keep a household's profile and
// pace, but vary the time spent at the sill on successive crossings.
export const residentVertex = `
  attribute float roomAspect;
  uniform float windowTime;
  uniform float windowFrost;
  flat varying float vIce;
  flat varying vec4 vResident;
  flat varying vec3 vHousehold;
  vec4 resident(float seed) {
    vIce = roomAspect > 0. && seed > 0. ? windowFrost * (.64 + .36 * fract(seed * 73.)) : 0.;
    vHousehold = vec3(0.);
    if (windowTime < 0. || seed == 0. || roomAspect == 0.) return vec4(0.);
    // Most rooms stay as they were. Elsewhere somebody turns on a lamp
    // for a while or leaves the room. Each has its own interval and offset.
    if (fract(seed * 241.) < .28) {
      float span = 88. + 144. * fract(seed * 137.);
      float age = mod(windowTime + span * fract(seed * 173.), span);
      float end = span * (.28 + .33 * fract(seed * 97.));
      vHousehold.x = smoothstep(0., .58, age) - smoothstep(end, end + .36, age);
    }
    if (seed <= .5 && vHousehold.x == 0.) return vec4(0.);
    // A curtain slides along its rail. A little of it hangs in the
    // opening even when drawn back. Only the hem stirs in the draught.
    if (fract(seed * 67.) < .54) {
      float span = 54. + 73. * fract(seed * 109.);
      float age = mod(windowTime + span * fract(seed * 149.), span);
      float end = span * (.18 + .41 * fract(seed * 83.));
      float draw = smoothstep(0., 2.1, age) - smoothstep(end, end + 1.6, age);
      float side = fract(seed * 79.) < .5 ? -1. : 1.;
      vHousehold.y = side * (.15 + draw * (.29 + .31 * fract(seed * 89.)));
      vHousehold.z = .022 * sin(1.31 * windowTime + 57. * seed) + .015 * sin(2.23 * windowTime + 92. * seed);
    }
    // Keep the shape of the window for the lamplight even in an empty room.
    vec4 emptyRoom = vec4(0., 0., -1., roomAspect);
    if (fract(seed * 71.) > .72) return emptyRoom;
    float period = 18. + 15. * fract(seed * 127.);
    float clock = windowTime + period * fract(seed * 391.);
    float trip = floor(clock / period);
    float t = mod(clock, period) * (.84 + .34 * fract(seed * 223.));
    float pause = max(0., 11. * fract(seed * 51. + trip * .618) - 3.);
    if (t > 5. + pause) return emptyRoom;
    float side = mod(trip + step(.5, fract(seed * 113.)), 2.) * 2. - 1.;
    float stop = -.22 + .38 * fract(seed * 97.);
    // Even the tip of the cup is behind the wall when a trip starts.
    float edge = .5 + .5 / roomAspect;
    float x = mix(-edge, stop, smoothstep(0., 2.5, t)) + (edge - stop) * smoothstep(2.5 + pause, 5. + pause, t);
    float still = smoothstep(1.65, 2.5, t) - smoothstep(2.5 + pause, 3.35 + pause, t);
    float walk = 5.4 * (t - clamp(t - 2.5, 0., pause));
    float bob = mix(.013 * cos(2. * walk), .004 * sin(3. * t), still);
    float pose = 3.5 + 3.5 * sin(walk) * (1. - still);
    if (pause > 2. && t > 2.5 && t < 2.5 + pause) {
      float reach = (t - 2.5) / pause;
      pose = 8. + 7. * (smoothstep(.13, .43, reach) - smoothstep(.61, .91, reach));
    }
    float row = floor(fract(seed * 157.) * 4.);
    return vec4(x * side, bob - .11 - .13 * fract(seed * 73.), row * 16. + pose, side * roomAspect);
  }
`

export const residentFragment = `
  uniform sampler2D profiles;
  uniform float windowTime;
  flat varying float vIce;
  flat varying vec4 vResident;
  flat varying vec3 vHousehold;
  // Frost creeps in from the edges of a pane. Draw the finer branches
  // only at arm's length, with the pattern fixed to the glass.
  float rime(vec2 p, float seed, float depth) {
    vec2 edges = .435 - abs(p);
    float margin = min(edges.x, edges.y);
    float along = (edges.x < edges.y ? p.y : p.x) + seed;
    float curl = sin(39. * along + sin(67. * along) + 16. * margin);
    float crystals = .76 + .24 * curl;
    if (depth < 16.) {
      float stem = abs(fract(13. * along + .36 * curl) - .5);
      float leaves = cos(328. * margin - 17. * stem);
      float branch = max(1. - smoothstep(.02, .08, stem), smoothstep(.18, 1., leaves));
      crystals *= mix(.64 + .36 * branch, 1., smoothstep(5., 16., depth));
    }
    float cover = vIce * (.17 + .055 * curl + .06 * abs(p.x * p.y));
    return vIce * crystals * (1. - smoothstep(.01, .03 + cover, margin));
  }
  float curtain(vec2 paneAt) {
    if (vHousehold.y == 0.) return 1.;
    float down = paneAt.y + .5;
    float across = .5 - sign(vHousehold.y) * paneAt.x;
    float edge = abs(vHousehold.y) - .045 * sin(3.5 * down) + vHousehold.z * down * down;
    float pleat = (across - edge) / max(edge, .1);
    float folds = cos(33. * pleat) * .09 + cos(56. * pleat) * .04;
    return mix(.54 + folds, 1., smoothstep(edge - .018, edge + .018, across));
  }
  // A pool of light from above, or from a reading lamp to one side.
  // In a few rooms the lower half catches the changing light of a TV.
  vec3 lamplight(vec2 paneAt, vec3 bulb, float seed) {
    float side = fract(seed * 47.) - .5;
    bool reading = fract(seed * 89.) < .38;
    vec2 centre = reading ? vec2(sign(side) * .32, .23) : vec2(side * .6, -.36);
    vec2 d = (paneAt - centre) * vec2(abs(vResident.w), 1.);
    float pool = 1. / (1. + dot(d, d) * (reading ? 7. : 4.));
    vec3 glow = bulb * (vec3(.54, .49, .47) + vec3(1., 1.06, 1.13) * pool);
    if (fract(seed * 43.) < .13) {
      float t = windowTime + 115. * seed;
      float screen = .5 + .10 * sin(1.7 * t) + .08 * sin(4.6 * t);
      glow = mix(glow, vec3(.31, .52, .91), screen * smoothstep(-.56, .32, paneAt.y));
    }
    return glow;
  }
  float passingShadow(vec2 paneAt, float depth, float seed) {
    if (vResident.z < 0.) return 0.;
    float scale = 1.09 + .22 * fract(seed * 83.);
    vec2 uv = (paneAt - vResident.xy) * vec2(vResident.w, 80./112.) * scale + vec2(.5, .08);
    if (abs(uv.x - .5) > .49 || uv.y <= 0.) return 0.;
    // Blur the outline as it falls on the curtain. Stay inside one cell
    // even at a distance, when the whole figure is just a few pixels tall.
    float fade = 1. - smoothstep(.4, .49, abs(uv.x - .5));
    uv = clamp(uv, vec2(.05), vec2(.95, .81));
    float frame = floor(vResident.z);
    vec2 at = (uv + vec2(mod(frame, 16.), floor(frame / 16.))) / vec2(16., 4.);
    float blur = 1.25 + 1.25 * smoothstep(7., 62., depth);
    float a = textureLod(profiles, at, blur).a;
    float b = textureLod(profiles, at + vec2(1./16., 0.), blur).a;
    return fade * mix(a, b, fract(vResident.z));
  }
`
