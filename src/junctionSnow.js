// Winter at the pine crossroads and below the garden steps, from the panoramas of
// January 2017. Distances are town metres. The code expects `town`.

export const snowNoise = `
  float snowHash(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float snowNoise(vec2 x) {
    vec2 p=floor(x),f=fract(x);
    f=f*f*(3.-2.*f);
    return mix(mix(snowHash(p),snowHash(p+vec2(1.,0.)),f.x),mix(snowHash(p+vec2(0.,1.)),snowHash(p+vec2(1.)),f.x),f.y);
  }
  // Tyres pack the snow into a hard grey-white crust and draw it out in long streaks.
  // Grit collects between them. No asphalt or cracks show through.
  vec3 snowCrust(vec2 town, float across, float along) {
    float broad=snowNoise(town*.23), clods=snowNoise(town*1.9), crumbs=snowNoise(town*8.7), specks=snowNoise(town*47.)*.6+snowNoise(town*113.)*.4;
    float wander=across+.6*snowNoise(vec2(along*.07,3.1))+.18*snowNoise(vec2(along*.31,9.));
    float streak=snowNoise(vec2(wander*5.3,along*.09)), scratch=snowNoise(vec2(wander*19.,along*.21+7.));
    float wheels=1.-smoothstep(.2,.75,abs(abs(wander-.38)-1.05));
    vec3 crust=vec3(.80,.806,.812)*(.80+.17*broad+.1*clods+.13*crumbs);
    crust*=1.-.17*smoothstep(.34,.8,streak)*(.45+.55*wheels)-.17*smoothstep(.44,.8,scratch)*(.35+.65*streak);
    float polish=smoothstep(.56,.86,streak*.6+scratch*.24+.2*wheels);
    crust=mix(crust,vec3(.45,.448,.445)*(.8+.4*crumbs),.3*polish);
    float grit=smoothstep(.6,.82,specks*.72+crumbs*.2+.14*streak);
    return mix(crust,vec3(.31,.27,.243),.36*grit);
  }`

export const packedStreet = `
  {
    // The patched old strips carry no size of their own.
    #if STATION_ROAD
      float wide=5.6;
    #else
      float wide=vRoadSize.x;
    #endif
    float here=1.-smoothstep(140.,205.,distance(town,vec2(-212.6,-334.5)));
    if(here>0.) diffuseColor.rgb=mix(diffuseColor.rgb,snowCrust(town,(vMapUv.x-.5)*wide,vMapUv.y),here*.97);
  }`

// The shoulders and yards beside it are the same white, without a blue edge.
export const plainShoulder = `
  {
    float here=1.-smoothstep(140.,205.,distance(town,vec2(-212.6,-334.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.34,.46,.2)))*vec3(.985,.985,.98),.85*here);
  }`

// Tracks run along the highway over the crossing itself, and turn off into the lane.
export const packedCorner = `
  {
    vec2 off=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY-vec2(-212.6,-334.5);
    float here=1.-smoothstep(140.,205.,length(off));
    if(here>0.) {
      vec2 town=off+vec2(-212.6,-334.5), road=mat2(.848048,-.529919,-.529919,-.848048)*off;
      vec2 turn=road-vec2(5.6,-4.4);
      float side=smoothstep(1.9,5.2,abs(road.x))*(1.-smoothstep(7.,13.,abs(road.y)));
      vec3 crust=snowCrust(town,road.x,road.y);
      crust=mix(crust,snowCrust(town,road.y-1.1,road.x),side);
      crust=mix(crust,snowCrust(town,length(turn)-5.4,atan(turn.y,turn.x)*5.4),(1.-smoothstep(1.,2.6,abs(length(turn)-5.4)))*.7*(1.-smoothstep(7.,11.,length(road))));
      diffuseColor.rgb=mix(diffuseColor.rgb,crust,here*.97);
    }
  }`

// Everybody walks up the road beside the steps. The snow is trodden, not ploughed.
export const troddenLane = `
  {
    float here=1.-smoothstep(46.,78.,distance(town,vec2(646.,-88.)));
    if(here>0.) {
      float broad=snowNoise(town*.31), clods=snowNoise(town*1.7), prints=snowNoise(town*5.1), crumbs=snowNoise(town*17.);
      vec3 trodden=vec3(.83,.836,.84)*(.80+.13*broad+.11*clods+.12*crumbs);
      trodden*=1.-.2*smoothstep(.56,.78,prints*.7+.3*crumbs);
      trodden=mix(trodden,vec3(.44,.40,.36),.24*smoothstep(.7,.88,crumbs*.6+prints*.42));
      diffuseColor.rgb=mix(diffuseColor.rgb,trodden,here*.96);
    }
  }`

// Thin snow with last year's leaves on the verges of the crossroads, and moss, needles
// and stone showing on the bank across from the garden steps.
export const thinSnow = `
  {
    vec2 off=rockP.xz-vec2(-212.6,-334.5), g=rockP.xz-vec2(641.6,-87.95), b=rockP.xz-vec2(-829.,-1526.);
    // A closed winter sky leaves no blue in the snow of either picture.
    float plain=max(max(1.-smoothstep(70.,140.,length(off)),1.-smoothstep(45.,90.,length(g))),1.-smoothstep(35.,80.,length(b)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.34,.46,.2)))*vec3(.985,.985,.98),.8*plain);
    // The limits let the ground elsewhere do without these. See groundPlaces.js.
    if(dot(off,off)<3249. && rockP.x> -270. && rockP.x< -155. && rockP.z> -392. && rockP.z< -277.) {
      vec2 road=mat2(.848048,-.529919,-.529919,-.848048)*off;
      float bank=1.-smoothstep(1.2,4.4,min(abs(road.x+7.),abs(road.x-6.4)));
      bank*=smoothstep(2.55,6.1,abs(road.y-1.12))*(1.-smoothstep(38.,52.,abs(road.y)));
      // Needles and straw under the pine at the corner of the fence.
      float corner=1.-smoothstep(1.6,4.4,length((road-vec2(8.4,-5.6))*vec2(.7,1.)));
      // Leaves have filled the ditch that runs from the culvert to the hedge.
      float t=clamp((road.y+27.)/20.6,0.,1.);
      float ditch=(1.-smoothstep(.1,.62,abs(road.x+4.75+.7*t+2.15*pow(t,6.))))*step(-27.5,road.y)*(1.-smoothstep(-7.4,-5.8,road.y));
      float leaf=noise(rockP.xz*11.3), patchy=noise(rockP.xz*.83+3.), flecks=noise(rockP.xz*37.);
      float litter=smoothstep(.55,.77,leaf*.38+patchy*.36+flecks*.34+.1*corner+.17*ditch);
      vec3 earth=mix(vec3(.13,.098,.067),vec3(.21,.15,.10),leaf)*(.5+.9*flecks);
      diffuseColor.rgb=mix(diffuseColor.rgb,earth,close*max(max(bank,corner),ditch)*litter*.86);
    }
    if(dot(g,g)<2300. && rockP.x>593. && rockP.x<690. && rockP.z> -136. && rockP.z< -39.) {
      vec2 garden=vec2(g.x*.8628+g.y*.5055,g.y*.8628-g.x*.5055);
      float slope=smoothstep(-4.,-7.,garden.y)*(1.-smoothstep(20.,32.,-garden.y))*(1.-smoothstep(15.,28.,abs(garden.x+7.)));
      float plots=smoothstep(3.6,5.6,garden.y)*(1.-smoothstep(27.,36.,garden.y))*(1.-smoothstep(16.,27.,abs(garden.x)));
      float patchy=noise(garden*vec2(.42,.9)+5.), leaf=noise(rockP.xz*6.7), flecks=noise(rockP.xz*31.);
      float litter=smoothstep(.53-.045*slope,.65-.045*slope,patchy*.48+leaf*.3+flecks*.28);
      vec3 floorTone=mix(vec3(.082,.064,.046),vec3(.155,.13,.10),leaf)*(.4+1.1*flecks);
      diffuseColor.rgb=mix(diffuseColor.rgb,floorTone,close*litter*(.88*slope+.36*plots));
    }
    // On the beach every boot goes through to the orange sand.
    float sands=smoothstep(-24.,-14.,b.x)*(1.-smoothstep(20.,32.,b.x))*smoothstep(-19.,-13.,b.y)*(1.-smoothstep(9.,13.,b.y+.32*max(0.,-10.-b.x)));
    if(sands>0. && rockP.x> -854. && rockP.x< -796. && rockP.z> -1546. && rockP.z< -1512.) {
      float edge=noise(rockP.xz*13.), flecks=noise(rockP.xz*41.), walked=noise(rockP.xz*.37+11.), scuff=noise(mat2(2.9,1.1,-.7,1.6)*rockP.xz+4.);
      float show=smoothstep(.72,.86,scuff*.66+edge*.3+walked*.24);
      for(int i=0;i<3;i++) {
        vec2 q=rockP.xz*(1.42+.31*float(i))+float(i)*vec2(.37,.61), cell=floor(q), at=fract(q)-.5;
        float turn=6.283*noise(cell*.13+float(i)*5.)+.7*noise(cell*3.7), pick=noise(cell*7.31+2.);
        at-=.28*(vec2(noise(cell*5.3),noise(cell*4.1+8.))-.5);
        at=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*at;
        float boot=length(at/vec2(.25,.095))+1.1*(edge-.5);
        show=max(show,(1.-smoothstep(.6,1.05,boot))*smoothstep(.45,.56,pick*.5+walked*.5));
      }
      vec3 orange=vec3(.45,.262,.118)*(.55+.55*flecks+.35*edge);
      diffuseColor.rgb=mix(diffuseColor.rgb,orange,close*sands*show*(.66+.32*flecks));
    }
  }`
