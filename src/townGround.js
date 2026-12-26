import { bankGround } from './dutyPlan.js'

// Local corrections to the aerial image before the colour changes with the season.
// groundPlaces.js uses the outer bounds of each patch to select it for a tile.
export const townGround = `
      // The pair of mown tracks below the bus stop near St George's.
      vec2 stopBank=vec2(town.x,-town.y)-vec2(1041.4,380.7);
      if(town.x>1025.4 && town.x<1096.4 && town.y> -419.7 && town.y< -374.7){
        float d=min(abs(stopBank.y-stopBank.x*.58-sin(stopBank.x*.18)*.6),abs(stopBank.x-stopBank.y*.326+sin(stopBank.y*.21)));
        float field=smoothstep(-6.,4.,stopBank.y+3.*(grassGrain.r-.57))*smoothstep(-5.,2.,dot(stopBank,vec2(.76,.64)))*(1.-smoothstep(23.,38.,stopBank.y))*
          (1.-smoothstep(33.,53.,stopBank.x))*smoothstep(-16.,-7.,stopBank.x);
        float cut=1.-smoothstep(.55,1.45,d+.44*(grassGrain.r-.57));
        vec3 tint=mix(vec3(.33,.307,.085),vec3(.105,.235,.041),cut);
        diffuseColor.rgb=mix(diffuseColor.rgb,tint*clamp(grassGrain*1.55,.39,1.44),field*(.6+.27*cut));
      }
      // Damp grass on the banks below the transmission lines.
      if(town.x>329. && town.x<440. && town.y> -123. && town.y<64.){
        float east=town.x+.34*town.y;
        float bank=smoothstep(325.,349.,east)*(1.-smoothstep(390.,417.,east));
        bank*=smoothstep(-123.,-74.,town.y)*(1.-smoothstep(38.,64.,town.y));
        float clump=texture2D(grass,town*.338).r;
        float silt=texture2D(floorMap,town*.147).g;
        vec3 herbs=mix(vec3(.106,.086,.036),vec3(.134,.207,.049),smoothstep(.24,.56,silt+.34*clump));
        herbs*=clamp(.08+1.92*clump+.51*silt,.38,1.44);
        diffuseColor.rgb=mix(diffuseColor.rgb,herbs,.67*bank*close);
      }
      // Broken ground on the exposed bend, then moss among the
      // boulders at the wooded turnoff farther south.
      if (town.x>1820. && town.x<2120. && town.y<8. && town.y> -328.) {
        vec2 q=town*vec2(1.,-1.);
        float blend=(1.-smoothstep(.77,1.,max(abs(q.x-1970.)/150.,abs(q.y-160.)/168.)))*close;
        float moss=texture2D(grass,q*.21).g;
        float gravel=texture2D(fragments,q*.37).g;
        float litter=texture2D(floorMap,q*.45).g;
        float clearing=1.-smoothstep(22.,48.,distance(q,vec2(1938.,51.))+18.*(moss-.36));
        float green=smoothstep(.28,.54,moss+.24*litter-.055*clearing);
        vec3 earth=mix(vec3(.092,.077,.042),vec3(.278,.218,.162),clearing);
        vec3 ground=mix(earth,vec3(.091,.142,.035),green);
        ground*=clamp(.38+1.21*moss+.95*(gravel-.23)+1.09*(litter-.29),.29,1.58);
        diffuseColor.rgb=mix(diffuseColor.rgb,ground,.78*blend);
      }
      float woods=weights.x;
      // The dirt track beyond the courtyard crosses a mixed stand.
      // Blend the leaf litter out before reaching the paved lane.
      if (town.x>1042. && town.x<1199. && town.y< -109. && town.y> -239.){
        float edge=smoothstep(110.,126.,-town.y)*(1.-smoothstep(208.,239.,-town.y));
        edge*=smoothstep(1042.,1065.,town.x)*(1.-smoothstep(1179.,1199.,town.x));
        woods=max(woods,edge);
        vec3 peat=texture2D(floorMap,town*.249).rgb;
        float fleck=texture2D(fragments,town*.643).g;
        float clump=texture2D(grass,town*.144).g;
        float needles=smoothstep(.46,.71,clump+.37*fleck+peat.r*.33);
        vec3 carpet=mix(vec3(.086,.065,.045),vec3(.074,.098,.031),needles);
        carpet*=max(.26,.21+fleck*1.68+2.19*(peat.g-.36));
        diffuseColor.rgb=mix(diffuseColor.rgb,carpet,.87*edge*close);
      }
      // Ratnoye's north beach. Break up the sand with a damp strip at
      // the edge of the lake and grass beneath the first row of pines.
      if(town.x> -860. && town.x< -746. && town.y>1502. && town.y<1575.){
        float patches=texture2D(grass,m/8.83).g;
        vec2 broken=vec2(.84*town.x+.54*town.y,.84*town.y-.54*town.x);
        float grain=1.09*dot(sandTone(m/17.),vec3(.51,1.04,.43));
        float bank=mix(1511.5,1515.3,clamp((town.x+828.)/9.4,0.,1.));
        bank+=1.8*clamp((town.x+819.)/16.,0.,1.)-3.2*clamp((town.x+795.)/20.,0.,1.);
        bank+=3.2*clamp((-839.-town.x)/10.,0.,1.);
        float dry=smoothstep(.015,1.05,town.y-bank+1.1*(patches-.4));
        float green=smoothstep(.0,1.,.26*(town.y-1529.)+.07*(town.x+804.)+patches*5.6-1.89);
        green*=smoothstep(-817.,-801.,town.x);
        float sandPatch=smoothstep(-851.,-844.,town.x)*(1.-smoothstep(-786.,-767.,town.x));
        sandPatch*=1.-smoothstep(1542.,1553.,town.y+patches*6.);
        float ripple=sandTone(town.yx/43.).g;
        vec3 tint=mix(vec3(.167,.097,.058),vec3(.48,.343,.219),dry)*(.33+.67*grain)*(.4+ripple);
        tint=mix(tint,vec3(.145,.154,.045)*patches*2.22,green*.93);
        float groundBlend=smoothstep(-860.,-849.,town.x)*(1.-smoothstep(-759.,-746.,town.x));
        groundBlend*=1.-smoothstep(1561.,1575.,town.y);
        float flecks=texture2D(fragments,broken*.76).g;
        tint*=.89+.07*flecks+.12*ripple;
        float moss=smoothstep(1538.,1554.,town.y-.12*(town.x+814.)+patches*8.-2.);
        float mottling=texture2D(grass,broken*.31).r;
        vec3 root=vec3(.099,.119,.051)*(.18+.72*patches+.39*flecks+.74*mottling);
        float clearing=smoothstep(-855.,-840.,town.x)*(1.-smoothstep(-784.,-758.,town.x));
        float bankTurf=1.-smoothstep(1513.,1532.,town.y+patches*6.);
        float open=max(sandPatch,bankTurf*clearing)*(.99-.92*moss);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(root,tint,open),groundBlend);
        // The lake keeps smoothing the sand that it reaches.
        sandy=mix(sandy,open*(1.-.8*green)*mix(.12,1.,smoothstep(.2,.9,dry)),groundBlend);
      }
      // The depot coordinates also place the gravel apron below.
      vec2 depotDelta=town-vec2(777.1,-1066.1);
      vec2 depot=vec2(dot(depotDelta,vec2(.5765,-.8171)),dot(depotDelta,vec2(-.8171,-.5765)));
      // All the lawn and garden masks below fade to zero inside this box.
      // Keep the outer test in town metres so groundPlaces can omit the whole block.
      if(town.x> -395. && town.x<1598. && town.y> -1300. && town.y<544.){
        float lawn=1.-smoothstep(14.,42.,abs(town.y-159.+(town.x-1143.)*.369));
        lawn*=smoothstep(933.,1020.,town.x)*(1.-smoothstep(1380.,1490.,town.x));
        // Mown island flanking the bus bay, between the uphill lane and 41К-160.
        float island=smoothstep(1493.,1508.,town.x)*(1.-smoothstep(1577.,1586.,town.x));
        island*=smoothstep(60.,66.,town.y)*(1.-smoothstep(72.,80.,town.y+.36*(town.x-1575.)));
        // The lawns along Pionerskaya, from the school to the bend.
        vec2 along=mat2(.9371,-.3491,-.3491,-.9371)*(town-vec2(1047.4,395.3));
        lawn=max(lawn,smoothstep(2.,14.,along.x)*(1.-smoothstep(246.,268.,along.x))*smoothstep(-22.,-13.,along.y)*(1.-smoothstep(17.,31.,along.y)));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.51,1.08,.87),max(lawn,island));
        // The school court and east edge of Gagarina include patches of
        // lawn within the coarse tree-cover raster.
        vec2 around=abs(town-vec2(1021.,403.))/vec2(48.,45.);
        float yard=1.-smoothstep(.69,1.15,max(around.x,around.y));
        float verge=1.-smoothstep(6.,16.,abs(town.x-1052.-(town.y-119.)*.38));
        yard=max(yard,verge*(1.-smoothstep(19.,49.,abs(town.y-119.))));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.235,.073)*texture2D(grass,m/5.).rgb*2.04,yard*.76);
        // Recover grass and bare earth below the old roofs. The July
        // underlay is too coarse to resolve the lawns and unpaved yards.
        vec2 pStreet = town - vec2(1047.4,395.3);
        vec2 slope = vec2(dot(pStreet,vec2(.936,-.353)),dot(pStreet,vec2(-.353,-.936)));
        float bank = (1.-smoothstep(54.,68.,abs(slope.x-60.)))*(1.-smoothstep(29.,39.,abs(slope.y-16.)));
        vec2 lot = town - vec2(655.3,-827.85);
        vec2 rail=vec2(dot(lot,vec2(-.484,.875)),dot(lot,vec2(.875,.484)));
        float garden=(1.-smoothstep(21.,30.,abs(rail.x)))*(1.-smoothstep(19.,31.,abs(rail.y+3.)));
        float depotVerge=(1.-smoothstep(85.,100.,abs(depot.x+7.)))*(1.-smoothstep(34.,49.,abs(depot.y+52.)));
        // Lawns around the silicate-brick courts beside Priozerskoye.
        float west=(1.-smoothstep(51.,86.,abs(town.x+42.+.52*town.y-47.)))*
          smoothstep(118.,175.,town.y)*(1.-smoothstep(438.,520.,town.y));
        west=max(west,1.-smoothstep(.71,1.,length((town-vec2(-132.,372.))/vec2(145.,157.))));
        west=max(west,1.-smoothstep(.72,1.,length((town-vec2(94.,95.))/vec2(63.,72.))));
        // Replace the baked-in roof colour beneath the roadside gardens.
        west=max(west,1.-smoothstep(.73,1.,length((town-vec2(178.,-55.))/vec2(77.,112.))));
        west=max(west,1.-smoothstep(.73,1.,length((town-vec2(-315.,381.))/vec2(72.,113.))));
        west=max(west,1.-smoothstep(.69,1.,length((town-vec2(46.,178.))/vec2(66.,50.))));
        // The verges of the highway from the bus stop to the southern hill.
        vec2 shosse=vec2(dot(town-vec2(66.,-30.),vec2(.62,-.78)),dot(town-vec2(66.,-30.),vec2(.78,.62))-7.);
        west=max(west,(1.-smoothstep(24.,40.,abs(shosse.y-5.)))*(1.-smoothstep(215.,245.,abs(shosse.x-10.))));
        west=max(west,1.-smoothstep(.67,1.,length((town-vec2(1258.,242.))/vec2(47.,48.))));
        west=max(west,1.-smoothstep(.73,1.,length((town-vec2(950.,73.))/vec2(141.,125.))));
        west=max(west,1.-smoothstep(.71,1.,length((town-vec2(1135.,6.))/vec2(130.,181.))));
        west=max(west,1.-smoothstep(.74,1.,length((town-vec2(936.,-1094.))/vec2(86.,108.))));
        west=max(west,1.-smoothstep(.75,1.,length((town-vec2(1308.,164.))/vec2(116.,82.))));
        west=max(west,1.-smoothstep(.79,1.,length((town-vec2(1004.,260.))/vec2(93.,142.))));
        west=max(west,1.-smoothstep(.76,1.,length((town-vec2(1194.,419.))/vec2(62.,75.))));
        west=max(west,1.-smoothstep(.77,1.,length((town-vec2(1311.,-257.))/vec2(47.,56.))));
        garden=max(garden,max(depotVerge,west));
        if(max(garden,bank)>.0){
          float clump=texture2D(grass,m.yx/3.87).g;
          float fleck=texture2D(grass,m/1.65).r;
          vec3 turf=vec3(.146,.224,.062)*pow(max(.24,clump*1.71+fleck*.68),1.65);
          vec3 dry=vec3(.23,.19,.106)*(.41+fleck*1.28);
          float edge=smoothstep(.33,.59,fleck+.19*clump);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,dry,edge*(.59-.4*max(depotVerge,west))),(.79+.176*west)*max(garden,bank));
        }
      }
      // Grass round the post office and the old shop, worn to soil under the poplars.
      if(rockP.x>1096. && rockP.x<1262. && rockP.z> -262. && rockP.z< -158.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(1096.,1110.,rockP.x)*(1.-smoothstep(1250.,1262.,rockP.x))*smoothstep(-262.,-246.,rockP.z)*(1.-smoothstep(-172.,-158.,rockP.z));
        float worn=smoothstep(.42,.62,texture2D(floorMap,rockP.xz*.043).g+.3*fleck);
        vec3 turf=vec3(.15,.225,.062)*pow(max(.24,clump*1.71+fleck*.68),1.65);
        vec3 soil=vec3(.17,.14,.095)*(.41+fleck*1.28);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf*1.12,soil,worn*.36),.9*edge);
      }
      // Grass of the yards and verges on Shkolnaya and Kooperatsii, where the view from above is dry and brown.
      if(rockP.x>90. && rockP.x<360. && rockP.z>2590. && rockP.z<2801.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(90.,118.,rockP.x)*(1.-smoothstep(330.,360.,rockP.x))*smoothstep(2590.,2625.,rockP.z);
        float worn=smoothstep(.42,.6,texture2D(floorMap,rockP.xz*.041).g+.3*fleck);
        vec3 turf=vec3(.142,.222,.058)*pow(max(.24,clump*1.71+fleck*.68),1.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.185,.15,.1)*(.41+fleck*1.28),worn*.42),.88*edge*(1.-.6*weights.x));
      }
      if(rockP.x> -950. && rockP.x< -715. && rockP.z>2595. && rockP.z<2801.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(-950.,-915.,rockP.x)*(1.-smoothstep(-745.,-715.,rockP.x))*smoothstep(2595.,2625.,rockP.z);
        float worn=smoothstep(.46,.66,texture2D(floorMap,rockP.xz*.037).g+.3*fleck);
        vec3 turf=vec3(.148,.236,.056)*pow(max(.24,clump*1.71+fleck*.68),1.55);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.19,.165,.09)*(.41+fleck*1.28),worn*.3),.9*edge*(1.-.6*weights.x));
      }
      // Almaz: meadow that nobody cuts, straw-coloured in patches, with greener grass near the houses.
      if(rockP.x> -1062. && rockP.x< -690. && rockP.z> -2801. && rockP.z< -2400.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(-1062.,-1030.,rockP.x)*(1.-smoothstep(-740.,-690.,rockP.x))*(1.-smoothstep(-2470.,-2400.,rockP.z));
        // Blades lie in all directions, so three scales of the grass picture are set against each other.
        float lie=.5+5.5*(clump-.378)+4.*(fleck-.431)+6.*(texture2D(grass,m/9.4).g-.378);
        float straw=smoothstep(.05,1.,.2+5.*(texture2D(floorMap,rockP.xz*.027).g-.53)+.6*lie);
        float tuft=clamp(.32+1.1*lie,.28,1.9);
        vec3 turf=vec3(.112,.168,.04)*tuft;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.268,.226,.098)*tuft,straw*.72),.92*edge*(1.-.6*weights.x));
      }
      // The garden streets in the south-east: green grass between the plots, worn to earth here and there.
      ${[[1936, 2392, 2556], [2506, 2764, 2684]].map(([west, east, north]) => `if(rockP.x>${west}. && rockP.x<${east}. && rockP.z>${north}. && rockP.z<2801.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(${west}.,${west + 28}.,rockP.x)*(1.-smoothstep(${east - 28}.,${east}.,rockP.x))*smoothstep(${north}.,${north + 28}.,rockP.z);
        // As in Almaz, three scales of the grass picture keep the lawn from looking combed. Paths between the beds are worn.
        float lie=.5+5.5*(clump-.378)+4.*(fleck-.431)+6.*(texture2D(grass,m/9.4).g-.378);
        float straw=smoothstep(.2,1.1,.1+5.*(texture2D(floorMap,rockP.xz*.031).g-.53)+.6*lie);
        float worn=smoothstep(.5,.68,texture2D(floorMap,rockP.xz*.047+.37).g+.25*fleck);
        float tuft=clamp(.4+1.1*lie,.34,1.9);
        vec3 turf=mix(vec3(.112,.232,.036)*tuft,vec3(.215,.25,.075)*tuft,straw*.42);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.2,.165,.1)*(.41+fleck*1.28),worn*.34),.9*edge*(1.-.6*weights.x));
      }`).join('\n      ')}
      // Tsentralnaya from the shops to the garages: lush verges and gardens beside the narrow road.
      if(rockP.x> -185. && rockP.x<50. && rockP.z> -440. && rockP.z< -185.){
        vec2 d=rockP.xz-vec2(15.7,-215.1);
        float s=dot(d,vec2(-.5906,-.807)), off=dot(d,vec2(.807,-.5906));
        float edge=(1.-smoothstep(26.,44.,abs(off)))*smoothstep(-14.,8.,s)*(1.-smoothstep(214.,250.,s));
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float lie=.5+5.5*(clump-.378)+4.*(fleck-.431)+6.*(texture2D(grass,m/9.4).g-.378);
        float worn=smoothstep(.52,.68,texture2D(floorMap,rockP.xz*.047+.37).g+.25*fleck);
        float tuft=clamp(.4+1.1*lie,.34,1.9);
        vec3 turf=vec3(.108,.212,.036)*tuft;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.2,.165,.1)*(.41+fleck*1.28),worn*.3),.9*edge*(1.-.6*weights.x));
      }
      // The bank by the southern half of the station platform.${bankGround}
      // The narrow island in front of No. 9 is mostly trodden earth.
      if(rockP.x>1018. && rockP.x<1084. && rockP.z> -206. && rockP.z< -170.){
        vec2 d=rockP.xz-vec2(1055.6,-191.43);
        float s=dot(d,vec2(.938,.346)), off=dot(d,vec2(-.346,.938));
        float fleck=texture2D(grass,m/1.65).r, clump=texture2D(grass,m.yx/3.87).g;
        float on=smoothstep(3.,3.4,off)*(1.-smoothstep(6.7,7.1,off))*smoothstep(-35.,-34.,s)*(1.-smoothstep(25.,28.,s));
        vec3 soil=mix(vec3(.22,.18,.125)*(.45+fleck*1.2),vec3(.12,.165,.05)*pow(max(.24,clump*1.71+fleck*.68),1.4),smoothstep(.5,.68,clump+.35*fleck));
        diffuseColor.rgb=mix(diffuseColor.rgb,soil,.88*on);
      }
      if(depot.x > -42. && depot.x < 183. && abs(depot.y-5.) < 11.) {
        vec3 gravel=texture2D(fragments,m/2.14).rgb;
        float end=(1.-smoothstep(105.,112.,abs(depot.x-70.)))*(1.-smoothstep(6.2,10.9,abs(depot.y-5.)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.23,.19)*pow(dot(gravel,vec3(.61,1.22,.7)),1.62),end);
        stony=max(stony,.75*end);
      }
      // Compacted sand in the hollow beside Priozerskoye. Keep the
      // edges broken up where the bank and the footpath meet the yard.
      if (town.x > -301. && town.x < -248. && town.y > 373. && town.y < 430.) {
        vec2 d=town-vec2(-274.,400.);
        vec2 court=vec2(dot(d,vec2(.895,.446)),dot(d,vec2(.446,-.895)));
        vec2 edge=abs(court)-vec2(7.1,13.35);
        float rim=length(max(edge,vec2(0.)))+min(max(edge.x,edge.y),0.);
        vec3 grit=texture2D(fragments,m*.29).rgb;
        float rough=texture2D(grass,m*.169).g;
        float wear=smoothstep(1.24,5.79,rim+3.15*(rough-.25)+2.3*(grit.r-.27));
        float grain=dot(grit,vec3(.86,1.56,.83));
        vec3 sand=vec3(.50,.368,.195)*(.63+.28*grain)*(.88+.44*rough);
        diffuseColor.rgb=mix(sand,diffuseColor.rgb,wear);
        sandy=mix(.55,sandy,wear);
        stony=mix(.14,stony,wear);
      }
      // Finer fill between and below the ballast shoulders.
      if(town.x>232.&&town.x<313.&&town.y>66.&&town.y<165.){
        float side=town.x-284.-(.096*(113.-town.y)+.0023*pow(abs(town.y-114.),2.));
        float edge=texture2D(fragments,m/4.).r;
        float apron=(1.-smoothstep(6.,8.,abs(side-3.)+2.*edge))*(1.-smoothstep(31.,42.,abs(town.y-114.)));
        vec3 bed=texture2D(fragments,m/2.8).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.38,.36)*pow(dot(bed,vec3(.63,1.3,.66)),2.),apron);
        stony=max(stony,.8*apron);
      }
      if(town.x>288. && town.x<358. && town.y> -76. && town.y<19.){
        float side=town.x-319.+.36*(town.y+29.);
        vec3 stones=texture2D(fragments,m/2.21).rgb;
        float rim=abs(side)+1.73*(stones.g-.26);
        float spread=(1.-smoothstep(5.23,7.52,rim))*(1.-smoothstep(31.,45.,abs(town.y+29.)));
        float trackbed=pow(dot(stones,vec3(.57,1.34,.64)),1.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.308,.251,.191)*trackbed,.94*spread);
        stony=max(stony,.6*spread);
      }
      // The aerial image bleeds the bright car park into the narrow lawns.
      // Keep the turf under the supermarket kerbs green through the summer.
      if (rockP.x > 1290. && rockP.x < 1326. && rockP.z > 0. && rockP.z < 42.) {
        vec2 q = rockP.xz - vec2(1316.6,16.8);
        vec2 shop = vec2(dot(q,vec2(.664,-.748)),dot(q,vec2(.748,.664)));
        float edge = max(abs(shop.x+6.8)-7.3,abs(shop.y+4.8)-12.6);
        float tuft = texture2D(grass,m*.41).g;
        float soil = texture2D(floorMap,m*.229).g;
        vec3 lawnSoil = mix(vec3(.123,.091,.041),vec3(.088,.136,.032),smoothstep(.26,.61,tuft+.31*soil));
        lawnSoil *= clamp(.12+1.41*tuft+.74*soil,.48,1.42);
        diffuseColor.rgb = mix(diffuseColor.rgb,lawnSoil,.96*(1.-smoothstep(0.,3.5,edge)));
      }`
