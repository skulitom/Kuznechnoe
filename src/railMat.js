// The railway lake is nearly closed. A pale mat of sedge and moss floats on it, with a few dark pools
// left open and a green film of water plants over the southern end. The outlines follow satellite
// views of high summer. How firm the mat is, its tussocks and the single plants are estimates.
import { edgeField, inRing } from './edgeField.js'
import { marshLevel } from './railMarsh.js'

const { sin, max, min, round } = Math
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

// An island inside the first pool comes as a ring of its own.
export const matPools = [
  [[217, -257], [222, -253], [227, -253], [229, -259], [234, -263], [241, -264], [244, -261], [243, -254], [249, -251], [247, -249],
    [243, -245], [240, -239], [242, -232], [239, -231], [238, -227], [241, -223], [238, -219], [234, -217], [230, -219], [229.5, -226],
    [234, -233], [231, -237], [226, -238], [221, -244], [218, -250]],
  [[228, -249], [231, -251], [232.5, -254.5], [236, -256], [239, -250], [237, -244], [232, -242.5], [228, -245]],
  [[232, -288], [235, -291], [236.5, -297], [240, -298.5], [240.5, -287], [242, -277], [239, -273], [236.5, -274], [237, -279], [232, -283]],
  [[243.5, -228], [247, -226], [249, -216], [248, -208.5], [245, -208], [246, -216]],
  [[190, -314], [196, -317], [202, -315.5], [204, -311], [200, -306.5], [194, -306.5]],
  [[252, -371], [256, -375.5], [263, -381], [275, -377], [283, -371], [281.5, -362], [284, -355], [279, -353.5], [272, -354], [267, -357.5],
    [265, -363], [259, -365], [254, -366]],
  // A narrow channel of dark water along the wooded eastern bank.
  [[264.6, -246], [270, -247], [270.5, -215], [265.2, -213], [263.8, -222], [265.6, -233]],
]
export const matBox = [184, -386, 300, -186], matStep = 2
const matReach = 6, southEnd = -197
let pools
function poolField() {
  // The first and the last ring of a pool with an island count twice, which leaves the island standing.
  pools ??= edgeField(matPools, matBox, matStep, matReach)
  return pools
}
// Metres in from the edge of the mat, below zero over open water. The shader adds the same small waves.
const ragged = (x, z) => .42 * sin(1.13 * x + .71 * z) + .3 * sin(2.3 * z - 1.7 * x) + .22 * sin(3.9 * x + 2.6 * z)
const smoothEdge = (x, z) => min(-poolField().at(x, z), southEnd + 2.6 * sin(.31 * x) + 1.3 * sin(.83 * x + 1.) - z)
export function matEdge(x, z) {
  return x < matBox[0] || x > matBox[2] || z < matBox[1] || z > matBox[3] ? -matReach : smoothEdge(x, z) + ragged(x, z)
}
export const onMat = (x, z, lake) => x > matBox[0] && x < matBox[2] && z > matBox[1] && z < matBox[3] && matEdge(x, z) > .1 && (!lake || inRing(lake, x, z))
export const matFloor = (x, z) => marshLevel + .045 + .05 * ease(matEdge(x, z) / 1.5) * (1 + .7 * sin(.9 * x + .4 * z) * sin(.7 * z - .5 * x))

// Red: metres to the open water. Green: the plants floating at the southern end. Blue: the reddest moss.
export function matPicture() {
  const { cols, rows } = poolField(), [x0, z0] = matBox, data = new Uint8Array(cols * rows * 4)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = x0 + i * matStep, z = z0 + j * matStep, at = 4 * (j * cols + i)
    data[at] = round(max(0, min(1, .5 + smoothEdge(x, z) / 2 / matReach)) * 255)
    data[at + 1] = round(255 * ease((z + 201) / 7))
    data[at + 2] = round(127 + 127 * sin(.071 * x + .5 * sin(.04 * z)) * sin(.052 * z + 1.1))
    data[at + 3] = 255
  }
  return { data, cols, rows }
}

// For the water of this lake, after its own colour `c` and the ice of winter.
export const matWater = `
  if(p.x>${matBox[0]}.&&p.x<${matBox[2]}.&&p.y>${matBox[1]}.&&p.y<-110.){
    vec4 mat=texture2D(floatingMat,(p-vec2(${matBox[0] - matStep / 2}.,${matBox[1] - matStep / 2}.))/vec2(matSize));
    float edge=(mat.r-.5)*${2 * matReach}.+.42*sin(1.13*p.x+.71*p.y)+.3*sin(2.3*p.y-1.7*p.x)+.22*sin(3.9*p.x+2.6*p.y);
    if(p.y>${matBox[3]}.) edge=-6.;
    float soft=.06+dist*.004;
    float firm=smoothstep(-soft,soft,edge);
    // Frogbit, duckweed and young lily leaves drift between the reeds and the mat.
    float film=(p.y>${matBox[3]}.?1.:mat.g)*(1.-smoothstep(-150.,-128.,p.y))*(1.-firm)*(1.-season.z)*(1.-.72*season.x-.35*season.y);
    if(film>.01){
      float drift=noise(p*.21)*.6+noise(p*.83+5.)*.4;
      float close=smoothstep(.23,.44,drift+.24*(film-.5));
      float leaf=mix(.62,smoothstep(.3,.52,noise(p*9.)*.6+noise(p*21.)*.4),1.-smoothstep(12.,46.,dist));
      vec3 green=mix(vec3(.082,.128,.034),vec3(.142,.186,.055),noise(p*.5+3.));
      c=mix(c,green*(.72+.5*leaf),film*close*(.42+.5*leaf));
    }
    // Snow blown over the ice of the pools, deepest in the shelter of the mat.
    if(season.z>.5&&p.y<${matBox[3]}.) c=mix(c,vec3(.72,.765,.81),(.25+.6*smoothstep(.4,.66,noise(p*vec2(.23,.4))*.65+noise(p*1.3)*.35))*mix(1.,.6,smoothstep(-.8,-3.5,edge)));
    // The mat shades the water beside it.
    c*=1.-.45*(1.-firm)*smoothstep(-.9,0.,edge)*(1.-season.z);
    if(firm>0.){
      float moss=noise(p*.19)*.55+noise(p*.61+9.)*.45;
      float strands=noise(p*vec2(3.3,2.6))*.5+noise(p*11.3)*.5;
      strands=mix(.5,strands,1.-smoothstep(20.,90.,dist)*.8);
      vec3 pale=mix(vec3(.118,.142,.052),vec3(.232,.215,.106),smoothstep(.28,.66,moss));
      pale=mix(pale,vec3(.205,.118,.066),smoothstep(.62,.86,mat.b)*smoothstep(.42,.7,noise(p*.43+17.))*.6);
      pale=mix(pale,vec3(.088,.142,.04),(1.-smoothstep(.2,2.2,edge))*.55);
      vec3 rust=mix(vec3(.235,.135,.048),vec3(.33,.225,.098),moss);
      vec3 bleached=mix(vec3(.215,.178,.096),vec3(.315,.268,.158),moss);
      pale=mix(pale,rust,.86*season.y);
      pale=mix(pale,bleached,.8*season.x);
      // Cushions of peat moss close by.
      float close=1.-smoothstep(5.,24.,dist);
      if(close>0.) strands=mix(strands,smoothstep(.26,.76,noise(p*6.1)*.34+noise(p*19.)*.36+noise(p*57.)*.3),.85*close);
      pale*=.5+.95*strands;
      vec3 snow=vec3(.72,.765,.81)*(.92+.11*noise(p*.7));
      float stems=smoothstep(.6,.88,noise(p*4.1)*.55+noise(p*13.)*.45)*.6;
      pale=mix(pale,mix(snow,vec3(.36,.285,.165),stems),season.z);
      pale*=mix(vec3(1.),vec3(.78,.87,.9),cloudLevel*(1.-season.z));
      c=mix(c,pale,firm);
      straw=0.;
    }
  }
`
