import { townGround } from './townGround.js'
import { rockAndShore } from './rockAndShore.js'
import { vergeSurface } from './okunovkaVerge.js'
import { lakeFloor } from './lakeWoods.js'
import { meadowShader } from './railMarsh.js'
import { thinSnow } from './junctionSnow.js'

// Every ground vertex, including a carved bank, is in town coordinates.
// Derive its map lookup before interpolation and keep Three's map transform.
// The worker and graphics card can both skip the second copy of the grid.
export const groundUV = `
#undef MAP_UV
#define MAP_UV ((vec2(position.x, -position.z) + 2800.) / 5600.)
`

// The order matters. Local lawns set the mown fraction before autumn and snow.
// Exposed rock and sand then limit how far grass and leaf litter can spread.
export const terrainSurface = `
      #include <map_fragment>
      vec2 m=vMapUv*5600.;
      vec3 grassGrain=texture2D(grass,m/6.).rgb*vec3(2.12,2.03,2.8);
      // The map of the ground cover has square cells. Its borders wander a metre or so to either side.
      vec2 stray=sin(m.yx*.43+2.1*sin(m*.17))+.55*sin(m.yx*1.37+1.7*sin(m*.61));
      vec4 covered=groundWeights(vMapUv+(clamp(grassGrain.rb-.75,-.6,.6)*.36+stray*.85)/5600.);
      vec3 weights=covered.xyz;
      float mown=covered.w;
      // The aerial view under the trees round the quarry bleeds in from the white stone.
      // At the head of the hiking trail the wood also takes in the rim of the stone floor.
      if(rockP.x< -700. && rockP.z> -1450. && rockP.z<640.){
        float wooded=weights.x+(rockP.x< -2560.?weights.z:0.);
        float pale=smoothstep(.13,.3,dot(diffuseColor.rgb,vec3(.3,.6,.1)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.1,.043),pale*smoothstep(0.,.6,wooded));
      }
      // Red roofs in the aerial view must not stain the gravel beside them.
      diffuseColor.r=min(diffuseColor.r,mix(1.,1.27*diffuseColor.g,weights.z));
      vec3 grain=grassGrain*max(0.,1.-dot(weights,vec3(1.)));
      if(weights.x>0.)grain+=weights.x*texture2D(floorMap,m/7.).rgb*vec3(2.3,2.72,3.8);
      if(weights.y>0.)grain+=weights.y*sandTone(m/11.)*1.83;
      if(weights.z>0.)grain+=weights.z*vec3(dot(texture2D(fragments,m/7.).rgb,vec3(.96,1.73,.86)));
      float close=1.-smoothstep(55.,360.,vViewPosition.z);
      diffuseColor.rgb*=mix(vec3(1.),pow(grain,vec3(1.83)),.54+.46*close);
      vec2 town=m-vec2(2800.);
      sandy=.5*weights.y;${townGround}
      vec2 speck=floor(vMapUv*189000.);
      float detail=fract(52.982*fract(dot(speck,vec2(.06711056,.00583715))));
      // On plain white snow the squares of this pattern show, like cloth.
      if(season.z>.5 && close>.5)detail=.5+2.6*(texture(grits,vec3(m*.83,1.)).b-.486);
      // In October satellites see hardly any difference between rich and poor turf: the green one has
      // turned the most, and thin turf was brown already. Mown turf between houses stays much greener.
      // Late in May last year's straw still shows.
      float mask=1.-smoothstep(.5,.75,diffuseColor.b/max(.001,diffuseColor.g));
      float fall=clamp(.9-.78*diffuseColor.r/max(.001,diffuseColor.g),-.05,.35)*(1.-.65*mown);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.+.4*fall,1.-.55*fall,.9-.4*fall),mask*season.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,1.08,1.05),mask*season.x);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.63,.74)*(.56+diffuseColor.g*1.5),season.z*.96);
      if(season.z>.5 && close>.0){
        float rough=texture2D(floorMap,m*.51).g;
        float flakes=texture2D(fragments,m*.31).r;
        float cover=smoothstep(.202,.41,rough*.37+flakes*.74);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.845,.888,.944)*(.71+.61*rough),close*(.11+.85*cover));
        ${thinSnow}
      }
      ${meadowShader}
      ${lakeFloor}
      ${vergeSurface}${rockAndShore}
      // Leaf mould and nettles in the wet wood along the creek.
      if(town.x>296. && town.x<376. && town.y<130. && town.y>5.){
        float wood=creekGrove(vec2(town.x,-town.y));
        float mould=texture2D(floorMap,town*.21).g*.6+texture2D(grass,town*.093).g*.7;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.052,.043,.022),vec3(.05,.074,.022),smoothstep(.3,.62,mould))*(.45+1.3*mould)*(1.+vec3(.9,.45,.1)*season.y),.82*wood*(1.-season.z));
        woods=max(woods,.93*wood);
      }
      woods=max(max(woods,stand.x*(1.-max(weights.y,weights.z))),.9*knolls)*(1.-.95*rocky);
      // The photograph under the grass is of a dry lawn and turns everything a third redder. That is right for
      // thin turf. How closed it really is, stand.y, was read from clear days of July (tools/greens.py), and no
      // open ground is browner than photographs of such places. In October rich and poor turf look much alike.
      float open=(1.-woods)*(1.-max(weights.y,weights.z))*(1.-min(1.,3.*max(stony,sandy))), ratio=diffuseColor.r/max(.001,diffuseColor.g);
      float most=mix(mix(1.25-.52*stand.y,1.14-.26*stand.y,season.x),mix(1.06,1.1-.2*stand.y,mown),season.y);
      float less=mix(1.,min(1.,most/ratio),open*smoothstep(.08,.3,stand.y)*(1.-season.z)), redder=mix(1.,less,.75);
      diffuseColor.rg*=vec2(redder,redder/less);
      // The big meadows are green down to the soil, in the same swathes as their grass. In late May
      // last year's straw shows there, and early in October they are olive, as satellites see them.
      float turfy=open*smoothstep(.5,.8,stand.y)*smoothstep(.62,.7,ratio);
      if(turfy>0.&&season.z<1.){
        float swath=.5+.25*sin(dot(rockP.xz,vec2(.23,.17)))+.25*cos(dot(rockP.xz,vec2(.13,-.31)));
        vec3 sward=mix(mix(vec3(.072,.1,.021),mix(vec3(.078,.076,.019),vec3(.074,.081,.02),mown),season.y),vec3(.098,.11,.027),season.x);
        sward*=(.78+.5*swath)*clamp(.3+1.25*grassGrain.g,.5,1.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,sward,.8*turfy*(1.-season.z));
      }
      turfy=max(turfy,(1.-woods)*smoothstep(.006,.034,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)));
      float shade=0.;
      if(vViewPosition.z<90.){
        if(vViewPosition.z<33.)shade=texture2D(rootShade,(rockP.xz-shadeCentre)/80.+.5).r;
        // Grass grows up to every other plant. Only close to a trunk does litter keep it down.
        woods=max(woods,.89*smoothstep(.57,.85,shade));
        // The map calls strips of ground under these crowns grass. The ground picture is
        // dark there, so lay needles and leaves over it as in the woods on either side.
        if(vViewPosition.z<32. && town.x>1540. && town.x<1940. && town.y< -150. && town.y> -560.){
          float tone=dot(texture2D(map,vMapUv).rgb,vec3(.33));
          float canopy=(1.-smoothstep(.026,.07,tone))*(1.-sandFill)*(1.-max(weights.y,weights.z));
          woods=max(woods,.9*canopy);
          diffuseColor.rgb=max(diffuseColor.rgb,vec3(.03,.026,.014)*canopy*(1.-season.z));
        }
      }
      woods*=1.-smoothstep(.04,.62,abs(bankWet));
      if(woods>.01 && season.z<.5){
        float away=length(vViewPosition);
        diffuseColor.rgb=forestBed(diffuseColor.rgb,town,woods,shade,away,stand.zw);
        // The plants themselves are drawn within some 27 m (wildPlants.js). Farther off the floor takes on their
        // colour, the more the lower one looks across it, or the woods would seem to stand on bare earth.
        float beyond=woods*smoothstep(13.,27.,away);
        if(beyond>.01){
          float drifts=.6*noise(town*.19)+.4*noise(town*.053+5.);
          float cover=mix(mix(.42,.12,1.-stand.w),.6,stand.z)*(.2+2.4*drifts*drifts)*(1.-.35*season.x);
          float hides=1.-exp(-cover*(.6+.22/max(.03,abs(dot(cameraPosition-rockP,rockN))/away)));
          vec3 leaves=mix(mix(vec3(.071,.096,.039),vec3(.085,.11,.045),stand.z),mix(vec3(.088,.08,.034),vec3(.125,.096,.035),stand.z),season.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,leaves*(.72+.88*mix(.5,noise(town*1.3),1.-smoothstep(20.,45.,away))),beyond*hides);
        }
      }
      diffuseColor.rgb*=1.-.56*shade*(1.-smoothstep(21.,32.,length(vViewPosition)));
      // Close by, the ground shows the blades of its grass (blades() in gritLayers.js), and between
      // them last year's straw and the soil. How much of each is told by the colour: satellites see
      // hay meadows twice as green as red in July, and as much red as green where half is bare.
      float nearby=(1.-smoothstep(9.,32.,length(vViewPosition)))*(1.-season.z)*(1.-min(1.,woods))*(1.-max(weights.y,weights.z))*(1.-min(1.,3.*max(stony,sandy)));
      if(nearby>.01){
        float tone=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        nearby*=max(turfy,1.-smoothstep(.2,.34,tone));
        ratio=diffuseColor.r/max(.001,diffuseColor.g);
        float closed=clamp(mix(1.9-1.41*ratio,3.-2.22*ratio,season.y)+.9*(grassGrain.g-.767),0.,1.);
        vec4 blade=texture(grits,vec3(mat2(.8,.6,-.6,.8)*rockP.xz*.417,2.));
        vec3 leaf=mix(tone*mix(vec3(.74,1.16,.26),vec3(.98,1.08,.28),season.y),diffuseColor.rgb,turfy)*(.28+1.34*blade.a)*(.45+1.3*min(blade.b,.72));
        leaf=mix(leaf,tone*vec3(2.,1.62,.95),smoothstep(.76,.86,blade.b));
        vec3 straw=tone*mix(vec3(1.36,.93,.58),vec3(1.42,1.12,.64),smoothstep(.2,.6,blade.a))*(.35+1.3*blade.a);
        // Farther off the picture shows the mean of many blades, and a sharp limit would make them all green or all straw.
        float soft=mix(.05,.45,smoothstep(2.,14.,length(vViewPosition)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(straw,leaf,smoothstep(-soft,soft,blade.a-.86+.62*max(closed,turfy))),nearby);
      }
      // Nothing lies loose where grass has grown over it or needles have fallen. Snow fills
      // the gaps between stones and softens the hollows in the sand.
      float hidden=(1.-min(1.,woods))*(1.-smoothstep(.0,.045,min(diffuseColor.g-diffuseColor.r,diffuseColor.g-diffuseColor.b)));
      stony*=hidden*(1.-.92*season.z);
      sandy*=hidden*(1.-.4*season.z);
      diffuseColor.rgb*=1.+(detail-.5)*.129*(1.-smoothstep(15.,120.,vViewPosition.z))*(1.-min(1.,2.*(stony+sandy)));
    `
