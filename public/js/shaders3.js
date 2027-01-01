// The 3D table's shaders (table3d.js): physically based light with soft shadows for cards, table, playmats and props,
// and the unlit ones for particles, energy trails, magic circles, broken cards and the finishing pass (glow, tone, grain).
// All of it is worked out in the table's own space: x and y as the page lays the boards out, z up off the table.

import { GROUND, VISTA } from './arenas3.js';

export const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.; a*=.5; } return s; }
`;
const LIGHT = `
uniform vec3 uEye,uKeyDir,uKeyCol,uSky,uGround,uEnvA,uEnvB;
uniform vec4 uLP[6]; uniform vec3 uLC[6];
uniform highp sampler2DShadow uShadow; uniform vec4 uShadowBox; uniform vec2 uShadowZ; uniform float uShadowOn;
float shadowAt(vec3 p){
  if(uShadowOn<.5) return 1.;
  vec2 q=(p.xy-uKeyDir.xy/uKeyDir.z*p.z-uShadowBox.xy)*uShadowBox.zw;
  if(q.x<.001||q.y<.001||q.x>.999||q.y>.999) return 1.;
  float d=1.-(p.z-uShadowZ.x)*uShadowZ.y-.0035, s=0.;
  float a=hash(gl_FragCoord.xy)*6.283; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec2 px=uShadowBox.zw*5.5;
  const vec2 o[8]=vec2[8](vec2(-.33,-.94),vec2(.72,-.51),vec2(.19,.36),vec2(-.81,.13),vec2(.93,.33),vec2(-.42,.88),vec2(.08,-.35),vec2(.5,.84));
  for(int i=0;i<8;i++) s+=texture(uShadow,vec3(q+r*o[i]*px,d));
  return s/8.;
}
// the room as a polished surface sees it: warm light from above, two lamps, a dim floor
vec3 env(vec3 r,float rough){
  float up=smoothstep(-.35,.9,r.z);
  vec3 c=mix(uGround,uSky,up)*.7;
  float k=mix(90.,5.,sqrt(rough)), g=mix(1.6,.35,sqrt(rough));
  c+=uEnvA*g*pow(max(dot(r,normalize(vec3(-.45,-.62,.64))),0.),k);
  c+=uEnvB*g*pow(max(dot(r,normalize(vec3(.62,-.38,.68))),0.),k);
  return c;
}
vec3 shade(vec3 base,float metal,float rough,vec3 n,vec3 p,float sh){
  vec3 v=normalize(uEye-p), f0=mix(vec3(.04),base,metal), dif=base*(1.-metal);
  float nv=max(dot(n,v),.02), a=rough*rough;
  vec3 c=dif*mix(uGround,uSky,n.z*.5+.5);
  vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  c+=env(reflect(-v,n),rough)*F*(.35+.65*sh);
  for(int i=-1;i<6;i++){
    vec3 l,col;
    if(i<0){ l=uKeyDir; col=uKeyCol*sh; }
    else { vec3 d=uLP[i].xyz-p; float r=uLP[i].w; if(r<=0.) continue; float q=dot(d,d)/(r*r); if(q>=1.) continue; col=uLC[i]*(1.-q)*(1.-q)/(1.+6.*q); l=normalize(d); }
    float nl=max(dot(n,l),0.); if(nl<=0.) continue;
    vec3 h=normalize(l+v); float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
    float d2=nh*nh*(a*a-1.)+1., D=a*a/(3.1416*d2*d2+1e-5), kk=(rough+1.)*(rough+1.)/8.;
    float G=1./((nv*(1.-kk)+kk)*(nl*(1.-kk)+kk)*4.);
    vec3 Fs=f0+(1.-f0)*pow(1.-vh,5.);
    c+=(dif+min(D*G,14.)*Fs)*col*nl;
  }
  return c;
}
`;
const MESH_IN = 'layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aE;';
// A card bends along its height (uBend) and twists (uTwist) while it flies; dz/dy tilts its normals to match
const BEND = `
uniform mat4 uM,uVP; uniform vec3 uDim; uniform float uBend,uTwist;
vec3 bent(vec3 q){ vec3 p=q*uDim; p.z+=uDim.y*(uBend*(q.y*q.y*2.-.17)+uTwist*q.x*q.y); return p; }
vec3 bentN(vec3 q,vec3 n){ float dy=uBend*4.*q.y+uTwist*q.x, dx=uTwist*q.y*uDim.y/uDim.x; if(abs(n.z)>.5) return normalize(vec3(-dx,-dy,1.))*sign(n.z); return n; }
`;

export const SHADERS = {
  // ---- cards, and piles of cards
  card: [`${MESH_IN}${BEND}
    out vec3 vP,vN,vQ; out vec2 vUv; flat out float vPart;
    void main(){ vec4 p=uM*vec4(bent(aP),1.); vP=p.xyz; vN=mat3(uM)*bentN(aP,aN); vQ=aP; vUv=aUv; vPart=aE.x; gl_Position=uVP*p; }`,
  `${NOISE}${LIGHT}
    in vec3 vP,vN,vQ; in vec2 vUv; flat in float vPart; out vec4 o;
    uniform sampler2D uFace,uBack; uniform vec3 uGlow,uFlash; uniform vec4 uClip;
    uniform float uHas,uDissolve,uGray,uFoil,uTime,uLayers,uAlpha,uDim2,uSelf,uLife,uPhase; uniform int uFin,uArt; uniform vec3 uDim,uEdge;
    // Light over the picture, one kind for each kind of creature. The picture itself is never moved, bent or stretched:
    // Scryfall, where card pictures come from, asks for that (tests/three.mjs checks it).
    vec3 stir(vec2 u){
      vec2 q=(u-vec2(.5,.333))/vec2(.425,.222); float m=smoothstep(1.,.72,max(abs(q.x),abs(q.y))); if(m<=0.||uLife<=0.) return vec3(0.);
      float t=uTime+uPhase*3., near=1.-smoothstep(.0,1.25,length(q*vec2(.9,1.))); vec3 l;
      if(uArt==1) l=vec3(1.,.5,.2)*near*(.5+.5*sin(t*1.9))*.09;
      else if(uArt==2) l=vec3(1.,.95,.8)*pow(.5+.5*sin((q.x+q.y*.5)*2.6-t*.9),5.)*.08;
      else if(uArt==3) l=vec3(1.,.8,.55)*noise(vec2(q.x*3.,q.y*2.5+t*1.6))*.09;
      else if(uArt==4) l=vec3(.55,.85,.9)*noise(vec2(q.x*2.+t*.35,q.y*2.-t*.2))*.08;
      else if(uArt==5) l=vec3(.8,.9,1.)*smoothstep(.05,0.,abs(fract(t*.16)*3.-1.5-q.y))*.1;
      else if(uArt==6) l=vec3(.7,1.,.9)*pow(noise(q*3.2+vec2(t*.3,-t*.22)),2.)*.13;
      else if(uArt==7) l=(.5+.5*cos(6.283*(length(q)*.5-t*.09+vec3(0.,.33,.67))))*.055;
      else l=vec3(1.,.95,.85)*near*(.5+.5*sin(t*1.35))*.045;
      vec2 g=u*vec2(34.,47.), id=floor(g); float s=hash(id+3.), tw=pow(max(sin(t*(.8+s)+s*40.),0.),18.)*step(.965,hash(id));
      return (l+vec3(1.,.95,.8)*tw*smoothstep(.32,.0,length(fract(g)-.5))*.5)*m*uLife;
    }
    void main(){
      if(vP.x<uClip.x||vP.y<uClip.y||vP.x>uClip.z||vP.y>uClip.w) discard;
      vec3 n=normalize(vN), base; float rough=.42;
      if(vPart<.5) base=uHas>.5?texture(uFace,vUv).rgb:vec3(.05,.045,.06);
      else if(vPart<1.5) base=texture(uBack,vUv).rgb;
      else { float l=fract((vQ.z+.5)*uLayers); base=mix(vec3(.62,.58,.5),vec3(.16,.14,.13),smoothstep(.62,.95,l)*step(1.5,uLayers)); rough=.8;
        if(uLayers<1.5){ base=mix(base*.5,vec3(.05,.045,.04),step(.12,abs(vQ.z))); rough=.2; } }
      float lum=dot(base,vec3(.3,.59,.11)); base=mix(base,vec3(lum)*.75,uGray);
      vec3 emi=vec3(0.);
      if(uDissolve>0.){
        float f=fbm(vUv*vec2(7.,10.)+3.)*.75+vUv.y*.25, e=uDissolve*1.12-f;
        if(e>0.) discard;
        emi+=uGlow*(smoothstep(-.09,0.,e)*5.+smoothstep(-.025,0.,e)*9.);
        base*=1.-smoothstep(-.2,-.03,e)*.9;
      }
      float sh=shadowAt(vP+n*1.5), metal=0.;
      vec2 bq=(abs(vUv-.5)-.5)*uDim.xy; float rim=max(bq.x,bq.y), in1=smoothstep(.72,.8,max(abs((vUv.x-.5)/.425),abs((vUv.y-.333)/.222)));
      if(vPart<1.5){ float bev=smoothstep(-uDim.x*.03,0.,rim); vec2 s=sign(vUv-.5)*(bq.x>bq.y?vec2(1.,0.):vec2(0.,1.)); n=normalize(n+vec3(s*bev*.55,0.)); rough=mix(rough,.16,bev*.8); }
      if(vPart<.5&&uFin==3){ float e=noise(vUv*vec2(9.,220.))-.5; n=normalize(n+vec3(e*.1,e*.2,0.)*in1); metal=.4*in1*smoothstep(.1,.5,lum); rough=mix(rough,.3,in1); }
      vec3 c=shade(base,metal,rough,n,vP,sh);
      // the printed face lights itself a little, so its words stay readable in the shade
      if(vPart<.5) c=mix(c,base*(.95+.12*sh),uSelf);
      if(vPart<.5) c+=stir(vUv)*uDim2*(1.-uGray*.7);
      if(uFin==2&&vPart<.5){ // a hologram: bars of color that slide as the card or the camera turns
        vec3 v=normalize(uEye-vP); float a=dot(v.xy,vec2(1.7,1.1))+dot(n.xy,vec2(2.4,1.8)); float k=pow(.5+.5*sin((vUv.x+vUv.y*.7)*19.+a*21.+uTime*.35),6.);
        vec2 g=fract(vUv*vec2(26.,36.))-.5; float dots=smoothstep(.34,.2,abs(g.x)+abs(g.y)); vec3 rb=.5+.5*cos(6.283*(vUv.y*1.3+a*1.6+vec3(0.,.33,.67)));
        c+=rb*(k*.17+dots*.035*(.5+.5*sin(a*30.+vUv.y*9.)))*(.35+.65*lum)*(1.-.45*in1)*uDim2; }
      if(uFoil>0.&&vPart<.5){
        vec3 v=normalize(uEye-vP); float a=dot(reflect(-v,n),normalize(vec3(.4,.5,.6)));
        float band=fract(a*1.6+vUv.x*.9+vUv.y*.6+uTime*.05);
        vec3 rb=.5+.5*cos(6.283*(band+vec3(0.,.33,.67)));
        float sheen=pow(max(sin((vUv.x*1.2+vUv.y*.8+a*2.2-uTime*.16)*6.283),0.),14.);
        float glit=step(.985,hash(floor(vUv*vec2(150.,210.))))*pow(max(sin(uTime*2.+hash(floor(vUv*vec2(150.,210.))+7.)*40.),0.),6.);
        c=c*(1.-.14*uFoil)+uFoil*(rb*(.03+.05*lum)+vec3(1.,.9,.7)*sheen*.13*(1.2-lum)+rb*glit*.8);
      }
      c=c*uDim2+uFlash*(.35+lum)+emi;
      if(vPart<.5&&dot(uEdge,vec3(1.))>0.){ // light running round the border
        float an=atan((vUv.y-.5)*1.4,vUv.x-.5), run=pow(.5+.5*sin(an*2.-uTime*1.5+uPhase),7.); c+=uEdge*(smoothstep(-uDim.x*.045,-uDim.x*.012,rim))*(.12+run*1.15)*uDim2; }
      o=vec4(c*uAlpha,uAlpha);
    }`],
  // ---- counters: dice (uKind 1) and pressed tokens (uKind 0) lying on a card (counters3.js)
  token: [`${MESH_IN}uniform mat4 uM,uVP; uniform vec3 uDim; out vec3 vP,vN; out vec2 vUv; out float vPart;
    void main(){ vec4 p=uM*vec4(aP*uDim,1.); vP=p.xyz; vN=mat3(uM)*aN; vUv=aUv; vPart=aE.x; gl_Position=uVP*p; }`,
  `${NOISE}${LIGHT}
    in vec3 vP,vN; in vec2 vUv; in float vPart; out vec4 o; uniform sampler2D uSign; uniform vec3 uTint,uRim,uInk; uniform vec4 uClip; uniform int uKind; uniform float uDim2,uSelf;
    void main(){
      if(vP.x<uClip.x||vP.y<uClip.y||vP.x>uClip.z||vP.y>uClip.w) discard;
      vec3 n=normalize(vN), base, c; float s=texture(uSign,vUv).r, sh=shadowAt(vP+n*1.5), hx=dFdx(s), hy=dFdy(s);
      if(uKind==1){ // a die: polished, with its corners worn light and its numbers sunk in
        float edge=smoothstep(.13,.0,vPart); s*=1.-edge; base=mix(uTint*(.8+.35*fbm(vP.xy*.09+vP.z*.13)),uInk,s); base=mix(base,uTint*1.5+.05,edge*.55);
        n=normalize(n+vec3(-hx,hy,0.)*.5); c=shade(base,0.,mix(.2,.55,s),n,vP,sh);
      } else { // a token: a metal rim round enamel
        float f=step(.5,vPart); s*=f; base=mix(uRim,mix(uTint,uInk,s),f); n=normalize(n+vec3(-hx,hy,0.)*.7*f); c=shade(base,.75*(1.-f),mix(.34,mix(.2,.5,s),f),n,vP,sh);
      }
      c=mix(c,base*(.92+.14*sh),uSelf); o=vec4(c*uDim2,1.);
    }`],
  // ---- the same shapes seen from the light
  depth: [`${MESH_IN}layout(location=4) in mat4 iM; layout(location=8) in vec4 iD; layout(location=9) in vec4 iB; uniform vec3 uKeyDir; uniform vec4 uShadowBox; uniform vec2 uShadowZ; out vec2 vUv; flat out float vCut;
    void main(){ vec3 b=aP*iD.xyz; b.z+=iD.y*(iD.w*(aP.y*aP.y*2.-.17)+iB.x*aP.x*aP.y); vCut=iB.y; vec3 p=(iM*vec4(b,1.)).xyz; vec2 q=(p.xy-uKeyDir.xy/uKeyDir.z*p.z-uShadowBox.xy)*uShadowBox.zw; vUv=aUv; gl_Position=vec4(q*2.-1.,(1.-(p.z-uShadowZ.x)*uShadowZ.y)*2.-1.,1.); }`,
  `${NOISE}in vec2 vUv; flat in float vCut; void main(){ if(vCut>0.&&fbm(vUv*vec2(7.,10.)+3.)*.75+vUv.y*.25<vCut*1.12) discard; }`],
  // ---- the table, the playmats, the candles and crystals, the portrait medals
  solid: [`${MESH_IN}uniform mat4 uM,uVP; uniform vec3 uDim; out vec3 vP,vN,vQ; out vec2 vUv; flat out float vPart;
    void main(){ vec4 p=uM*vec4(aP*uDim,1.); vP=p.xyz; vN=mat3(uM)*normalize(aN/uDim); vQ=aP; vUv=aUv; vPart=aE.x; gl_Position=uVP*p; }`,
  `${NOISE}${LIGHT}${GROUND}
    in vec3 vP,vN,vQ; in vec2 vUv; flat in float vPart; out vec4 o; uniform sampler2D uGlass; uniform vec3 uRes;
    vec3 mirror(vec3 n,float rough){ if(uRes.z<=0.) return vec3(0.); vec2 u=gl_FragCoord.xy/uRes.xy; return textureLod(uGlass,u+vec2(n.x*.06,-.045+n.y*.06),0.).rgb*uRes.z*mix(.55,.06,sqrt(rough)); }
    uniform sampler2D uTexA,uTexB,uArt; uniform int uKind; uniform vec3 uDim,uTint,uMetalCol,uSeat; uniform vec4 uCenter;
    uniform float uTime,uActive,uLost,uArtOn,uArtRatio,uRough,uMetal,uEmis;
    float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
    vec3 grain(sampler2D t,vec2 uv,vec3 n,float k){ // a surface normal from the picture's own light and dark
      float e=1./512.; vec3 w=vec3(.3,.6,.1); float h=dot(texture(t,uv).rgb,w);
      return normalize(n+vec3(h-dot(texture(t,uv+vec2(e*2.,0.)).rgb,w),h-dot(texture(t,uv+vec2(0.,e*2.)).rgb,w),0.)*k);
    }
    // photographed surfaces (surfaces3.js). uHave: ground, mat, trim, prop are there; uWide: their size; uDeep: their bumps; uMean: their usual light
    uniform sampler2D uMapA,uMapB,uTexT,uMapT,uTexP,uMapP; uniform vec4 uHave,uWide,uDeep,uMean; uniform vec3 uTintB,uTintT; uniform vec2 uOwn;
    vec3 bump(vec3 q,vec3 n,float k,inout float rough){ rough=mix(rough,clamp(q.b,.1,1.),.6); return normalize(n+vec3(q.r*2.-1.,1.-q.g*2.,0.)*k); }
    void ground(vec2 w,inout vec3 base,inout vec3 n,inout float rough){ if(uHave.x<.5) return; float k=smoothstep(.22,.6,rough); vec2 g=w/uWide.x; vec3 t=texture(uTexA,g).rgb;
      base*=mix(vec3(1.),min(t/uMean.x,vec3(3.)),.8*k); n=bump(texture(uMapA,g).rgb,n,uDeep.x*k,rough); }
    vec3 brushed(vec2 p,vec3 n){ float s=noise(vec2(p.x*.05,p.y*1.7))-.5; return normalize(n+vec3(s*.05,s*.12,0.)); }
    void main(){
      vec3 n=normalize(vN),c,emi=vec3(0.); vec2 p=vQ.xy*uDim.xy; float sh=shadowAt(vP+n*2.);
      if(uKind==0){ // the table top: wood, stone or marble with a metal rim and an inlaid ring
        float d=-box(p,uDim.xy*.5,uDim.x*.02); vec2 uv=p/430.;
        vec3 base=vec3(0.); float rough=uRough,metal=0.;
        if(uOwn.x>.5){ uv=p/uWide.x; base=texture(uTexA,uv).rgb*uTint*(.8+.4*fbm(p*.006)); n=bump(texture(uMapA,uv).rgb,n,uDeep.x,rough); }
        else { if(uHave.x<.5){ base=texture(uTexA,uv).rgb*uTint; base*=.75+.5*fbm(p*.006); n=grain(uTexA,uv,n,2.2); }
          if(uArena>0){ place(vP.xy,uTime,base,n,rough,metal,emi); ground(vP.xy,base,n,rough); } }
        vec2 r=(vP.xy-uCenter.xy)/uCenter.z; float R=length(r), an=atan(r.y,r.x);
        float ring=smoothstep(.012,.006,abs(R-1.))+smoothstep(.009,.004,abs(R-.86))+smoothstep(.007,.003,abs(R-.52));
        float tick=smoothstep(.35,.2,abs(fract(an*24./6.2832)-.5))*step(.9,R)*step(R,.96);
        float star=smoothstep(.012,.004,abs(R*cos(mod(an,1.0472)-.5236)-.45))*step(R,.86);
        float inl=clamp(ring+tick*.7+star,0.,1.)*smoothstep(1.3,1.,R);
        float rim=smoothstep(26.,24.,d);
        float m=max(inl*.85,rim);
        if(m>.01){
          vec2 e=uDim.xy*.5-abs(p), sg=sign(p), dir=e.x<e.y?vec2(sg.x,0.):vec2(0.,sg.y);
          float bev=smoothstep(12.,0.,d)-smoothstep(12.,25.,d)*rim;
          vec3 mc=uMetalCol*mix(1.,.6,rim), mn=brushed(p,vec3(0,0,1)); float mr=mix(.3,.46,rim), mm=.95;
          if(uHave.z>.5){ vec2 g=vP.xy/uWide.z; float r=mr; vec3 b=bump(texture(uMapT,g).rgb,vec3(0,0,1),uDeep.z,r); mc=mix(mc,texture(uTexT,g).rgb*uTintT,rim); mn=normalize(mix(mn,b,rim)); mr=mix(mr,r,rim); mm=mix(mm,uMean.z,rim); }
          base=mix(base,mc,m); metal=m*mm; rough=mix(rough,mr,m);
          n=normalize(mix(n,mn,m)+vec3(dir*bev*.8*rim,0.));
        }
        base*=1.-.55*smoothstep(28.,24.,d)*smoothstep(20.,25.,d);
        c=shade(base,metal,rough,n,vP,sh)+mirror(n,rough);
        emi+=uSeat*inl*(.25+.2*sin(uTime*.9+R*6.-an))*uEmis;
      } else if(uKind==1){ // a playmat: a raised metal frame around leather stamped with the commander's art
        float d=-box(p,uDim.xy*.5,14.); vec2 uv=p/260.;
        vec3 base=texture(uTexB,uv).rgb*uTint; float rough=.72,metal=0.; vec3 deep=vec3(0.);
        if(uHave.y>.5){ uv=p/uWide.y; base=texture(uTexB,uv).rgb*uTintB; n=bump(texture(uMapB,uv).rgb,n,uDeep.y,rough); rough=max(rough,.45); }
        else n=grain(uTexB,uv,n,1.6);
        if(uArena>0&&uHave.y<.5){ vec3 q=base; place(vP.xy,uTime,q,n,rough,metal,deep); ground(vP.xy,q,n,rough); float quiet=smoothstep(4.,60.,d); base=mix(q*mix(.7,.27,quiet),base,.14); metal*=.5; rough=max(rough,.3); deep*=mix(.75,.3,quiet); n=normalize(mix(n,vec3(0.,0.,1.),.35)); }
        if(uArtOn>.5){ // the art covers the mat, faded towards the edges so the cards and words stand out
          vec2 q=p/uDim.xy; float ra=uDim.x/uDim.y/uArtRatio; q=ra>1.?vec2(q.x,q.y/ra):vec2(q.x*ra,q.y); q.y=q.y-.04;
          vec3 art=texture(uArt,clamp(q+.5,0.,1.)).rgb; float v=smoothstep(0.,.35,d/uDim.y);
          base=mix(base,art*.34+base*.3,(uArena>0?.42:.5)*v); deep*=1.-.6*v;
        }
        vec2 e=uDim.xy*.5-abs(p); vec2 s=sign(p);
        vec2 dir=(e.x<14.&&e.y<14.)?normalize((14.-e)*s+1e-4):(e.x<e.y?vec2(s.x,0.):vec2(0.,s.y));
        float fr=smoothstep(9.,8.,d);
        float corner=smoothstep(1.,-1.,box(abs(p)-uDim.xy*.5+vec2(13.),vec2(17.),5.));
        float me=clamp(uArena>0?fr:max(fr,corner),0.,1.);
        vec3 mc=uMetalCol, mn=brushed(p,vec3(0,0,1)); float mr=.28, mm=1.;
        if(uHave.z>.5&&uOwn.y>.5){ vec2 g=vP.xy/uWide.z; mc=texture(uTexT,g).rgb*uTintT; mn=bump(texture(uMapT,g).rgb,vec3(0,0,1),uDeep.z,mr); mm=uMean.z; }
        base=mix(base,mc,me); metal=me*mm; rough=mix(rough,mr,me);
        float bev=smoothstep(4.5,0.,d)-smoothstep(4.5,9.,d)*fr;
        n=normalize(mix(n,mn,me)+vec3(dir*bev*1.1*me,0.));
        base*=1.-.6*smoothstep(15.,9.,d)*(1.-me);
        vec3 grey=vec3(dot(base,vec3(.3,.59,.11))); base=mix(base,grey*.35,uLost);
        c=shade(base,metal,rough,n,vP,sh)+mirror(n,rough)*.8+deep*(1.-me)*(1.-uLost);
        // the seat's light runs round the frame, faster and brighter on its turn
        float line=smoothstep(2.4,.6,abs(d-11.));
        float along=(abs(dir.x)>.5?p.y*s.x:-p.x*s.y)/260.;
        float flow=.35+.65*pow(.5+.5*sin(along*6.283-uTime*2.6),3.);
        emi=uSeat*line*(.3+uActive*(1.2+2.4*flow))*(1.-uLost);
        emi+=uSeat*uActive*.05*smoothstep(150.,10.,d);
        if(uLost>0.){ float k=abs(fbm(p*.011)-.5); emi+=vec3(1.,.22,.05)*smoothstep(.014,.0,k)*uLost*.8; }
      } else if(uKind==2){ // a medal: a turned metal rim around the seat's portrait
        float r=length(vQ.xy); vec3 base=uMetalCol; float metal=1.,rough=.26;
        if(vPart>3.5&&vPart<4.5&&r<.8){ base=uArtOn>.5?texture(uArt,(vQ.xy/.8*vec2(min(1.,1./uArtRatio),min(1.,uArtRatio)))*.5+.5).rgb:uSeat*.4; metal=0.; rough=.18; base=mix(base,vec3(dot(base,vec3(.3,.59,.11)))*.4,uLost); }
        c=shade(base,metal,rough,n,vP,sh); if(metal<.5) c=mix(c,base,.55);
        emi=uSeat*smoothstep(.055,.0,abs(r-.815))*(.7+uActive*(2.2+.8*sin(uTime*3.)))*(1.-uLost);
      } else if(uKind==3){ // wax: light soaks in near the flame
        float t=clamp(vQ.z,0.,1.); vec3 base=uTint; c=shade(base,0.,.5,n,vP,sh)*.45;
        emi=vec3(1.,.42,.12)*pow(t,9.)*smoothstep(1.02,.2,length(vQ.xy))*uEmis;
      } else if(uKind==4){ // crystal
        vec3 v=normalize(uEye-vP); float f=pow(1.-max(dot(n,v),0.),2.);
        c=shade(uTint*.35,.0,.08,n,vP,sh); vec3 rr=refract(-v,n,.72); c+=env(rr,.12)*uTint*.8;
        emi=uTint*(f*.7+.25+.25*sin(uTime*1.3+vP.x))*uEmis;
      } else if(uKind==6){ // stone, bark and coral: rough, darker in its hollows, with moss, frost or gold on its upper side
        vec3 q=vP*.045; float f=fbm(q.xy+q.z*1.7+uTime*0.), g=fbm(q.yx*2.7+q.z*3.1); vec3 base=uTint*(.45+1.1*f)*(.8+.4*g); float ro=uRough;
        if(uHave.w>.5){ // the same surface seen from three sides, so nothing needs unwrapping
          vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec3 u=vP/uWide.w; vec3 t=texture(uTexP,u.yz).rgb*w.x+texture(uTexP,u.xz).rgb*w.y+texture(uTexP,u.xy).rgb*w.z, m=texture(uMapP,u.yz).rgb*w.x+texture(uMapP,u.xz).rgb*w.y+texture(uMapP,u.xy).rgb*w.z;
          base=uTint*(.75+.5*f)*min(t/uMean.w,vec3(3.)); ro=mix(ro,m.b,.6); n=normalize(n+vec3((m.r*2.-1.)*(1.-w.x),(m.r*2.-1.)*w.x,m.g*2.-1.)*uDeep.w*.6); }
        else n=normalize(n+vec3(f-.5,g-.5,0.)*.7);
        base=mix(base,uMetalCol,smoothstep(.35,.8,n.z+g*.5-.25)*uMetal); c=shade(base,0.,ro,n,vP,sh); emi=uSeat*uEmis*smoothstep(.06,.0,abs(f-.5))*(.6+.4*sin(uTime*.9+vP.x)); }
      else { c=shade(uTint,uMetal,uRough,n,vP,sh); emi=uSeat*uEmis; }
      o=vec4(c+emi,1.);
    }`],
  // ---- the hall behind the table
  room: [`out vec2 vS; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vS=p*.5+.5; gl_Position=vec4(p,.99999,1.); }`,
  `${NOISE}uniform int uArena;${VISTA}in vec2 vS; out vec4 o; uniform float uTime,uAspect,uLow,uFade; uniform vec4 uMood; uniform vec3 uSky,uGround,uEnvA,uEnvB; uniform vec2 uDrift;
    void main(){
      if(uArena>0){ vec2 q=vec2(vS.x+uDrift.x*.12,(vS.y-uLow)/(1.-uLow)+uDrift.y*.1); q.y=clamp(q.y,-.2,1.2); o=vec4(max(vista(q,uAspect,uTime,uMood.rgb*uMood.a),0.)*uFade,1.); return; }
      vec2 p=vec2(vS.x*uAspect,vS.y)+uDrift; vec3 c=mix(uGround*.12,uSky*.16,smoothstep(.55,1.05,vS.y));
      // tall windows with light falling from them, far out of focus
      float x=p.x*1.15, w=abs(fract(x)-.5); float win=smoothstep(.2,.02,w)*smoothstep(.62,.86,vS.y);
      c+=mix(uEnvA,uEnvB,hash(vec2(floor(x),3.)))*win*.1;
      c+=uEnvA*.05*smoothstep(.3,.0,abs(fract(x+vS.y*.35)-.5))*smoothstep(.2,1.,vS.y)*(.6+.4*fbm(p*3.+uTime*.05));
      for(int i=0;i<26;i++){ float f=float(i); vec2 q=vec2(hash(vec2(f,1.))*uAspect,.35+.65*hash(vec2(f,2.))); float r=.008+.026*hash(vec2(f,3.));
        float d=length(p-q+uDrift*r*30.); float b=smoothstep(r,r*.78,d)*(.55+.45*smoothstep(r*.5,r,d));
        c+=mix(uEnvA,uEnvB,step(.7,hash(vec2(f,4.))))*b*(.05+.05*sin(uTime*(.4+hash(vec2(f,5.)))+f)); }
      c+=uSky*.1*fbm(p*2.2+vec2(uTime*.02,-uTime*.012))*smoothstep(.1,.9,vS.y);
      o=vec4(c*uFade,1.);
    }`],
  // ---- light lying on the table: rings, magic circles, halos under cards, ripples, scorch marks, portals
  decal: [`uniform mat4 uM,uVP; uniform vec2 uSize; out vec2 vU; const vec2 q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(-1,1),vec2(1,-1),vec2(1,1));
    void main(){ vU=q[gl_VertexID]; gl_Position=uVP*(uM*vec4(vU*uSize,0.,1.)); }`,
  `${NOISE}in vec2 vU; out vec4 o; uniform int uKind; uniform float uT,uTime,uSeed,uPower; uniform vec3 uColor; uniform vec2 uSize,uInner; uniform vec4 uClip;
    float ln(float d,float w){ return smoothstep(w,0.,abs(d)); }
    void main(){
      float r=length(vU),a=atan(vU.y,vU.x),k=0.; vec3 c=uColor; float dark=0.;
      if(uKind==0){ float R=.12+.86*(1.-pow(1.-uT,3.)); float w=.16*(1.-uT)+.015; k=(ln(r-R,w)*1.4+ln(r-R,w*.25)*2.)*(1.-uT); k*=.75+.5*noise(vec2(a*5.,uSeed*9.+uT*4.)); }
      else if(uKind==1){ // a turning circle of runes
        float g=smoothstep(0.,.18,uT)*smoothstep(1.,.72,uT); float t=uTime*.6, R=r/mix(.55,1.,smoothstep(0.,.3,uT));
        k=ln(R-.96,.014)+ln(R-.8,.01)+ln(R-.5,.012);
        float n=18., s=floor((a+t)*n/6.2832), f=fract((a+t)*n/6.2832)-.5; vec2 gl=vec2(f*1.6,(R-.88)*14.);
        float h=hash(vec2(s,uSeed)); float ru=ln(gl.x-(h-.5)*.4,.09)*step(abs(gl.y),.75)+ln(gl.y-(h-.5)+gl.x*(h*3.-1.5),.16)*step(abs(gl.x),.33); k+=ru*.9;
        for(int i=0;i<2;i++){ float b=a-t*(i==0?1.4:-1.1)+float(i)*.5236; float q=mod(b,2.0944)-1.0472; k+=ln(R*cos(q)-.4,.012)*step(R,.8); }
        k+=.22*smoothstep(1.,.0,R)*(.5+.5*fbm(vU*4.+uTime)); k*=g*step(R,1.02); }
      else if(uKind==2){ // a glow round a card (uInner: the card's half size)
        vec2 q=abs(vU*uSize)-uInner+4.; float d=min(max(q.x,q.y),0.)+length(max(q,0.))-4.; float m=uSize.x-uInner.x;
        k=smoothstep(m,0.,d)*smoothstep(m,0.,d)*step(-6.,d)*(.8+.35*sin(uTime*4.+uSeed)); k*=.75+.5*noise(vec2(a*6.+uTime,uTime*1.4)); }
      else if(uKind==3){ // ripples of water
        k=0.; for(int i=0;i<3;i++){ float q=uT*1.5-float(i)*.2; if(q>0.&&q<1.) k+=ln(r-q,.06)*(1.-q); } k+=.15*smoothstep(1.,0.,r)*(1.-uT)*fbm(vU*6.+uTime*2.); }
      else if(uKind==4){ // a scorched, glowing crack
        float f=abs(fbm(vU*3.2+uSeed*20.)-.5); float m=smoothstep(1.,.15,r); k=smoothstep(.05,.0,f)*m*(1.-uT)*2.2; dark=m*.75*(1.-smoothstep(.6,1.,uT)); }
      else if(uKind==5){ // a portal: arms of light turning into the middle
        float g=smoothstep(0.,.2,uT)*smoothstep(1.,.75,uT); float sw=a*3.+8.*log(r+.06)+uTime*5.; float f=fbm(vec2(cos(sw),sin(sw))*1.6+r*5.);
        k=(pow(f,2.)*3.2*smoothstep(1.,.35,r)+ln(r-.9*g,.05)*1.6)*g; c=mix(uColor,vec3(1.,.85,.5),smoothstep(.6,.0,r)); dark=.6*g*smoothstep(.95,.6,r); }
      else if(uKind==6){ k=pow(max(0.,1.-r),2.)*(1.-uT); }
      else if(uKind==7) { // roots and vines growing outwards
        float g=smoothstep(0.,.5,uT)*smoothstep(1.,.75,uT); float f=abs(sin(a*7.+3.*fbm(vec2(r*5.,a*2.)+uSeed))); k=smoothstep(.16,.02,f*r*1.4)*step(r,g)*smoothstep(1.,.6,r)*1.3; }
      else if(uKind==8){ // frost: feathers of ice growing from the middle
        float g=smoothstep(0.,.25,uT)*smoothstep(1.,.6,uT); float q=mod(a+uSeed,1.0472)-.5236; vec2 p=vec2(cos(q),sin(q))*r; float arm=ln(p.y,.02); float br=ln(fract(p.x*7.-abs(p.y)*7.)-.5,.16)*step(abs(p.y),p.x*.42)*.7; k=(arm+br+.35*smoothstep(.45,.75,fbm(vU*7.+uSeed*9.)))*step(r,g)*smoothstep(1.,.75,r)*g; }
      else if(uKind==9){ // a clock whose hands run back
        float g=smoothstep(0.,.12,uT)*smoothstep(1.,.75,uT); k=ln(r-.94,.012)+ln(r-.88,.006); float h=fract(a*12./6.2832+.5)-.5; k+=ln(h,.06)*step(.74,r)*step(r,.86); float m=fract(a*60./6.2832+.5)-.5; k+=ln(m,.12)*step(.81,r)*step(r,.86)*.6;
        for(int i=0;i<2;i++){ float t=-uTime*(i==0?6.5:.8)+uSeed*6.; vec2 d=vec2(cos(t),sin(t)); float al=dot(vU,d); k+=ln(vU.x*d.y-vU.y*d.x,.022)*step(0.,al)*step(al,i==0?.7:.45)*1.3; } k+=ln(r-.5-.08*sin(a*8.-uTime*2.),.01)*.6; k*=g; }
      else if(uKind==10){ // a ward: cells of light in a ring
        float g=smoothstep(0.,.12,uT)*smoothstep(1.,.6,uT); vec2 p=vU*6.; p.x*=1.1547; p.y+=.5*mod(floor(p.x),2.); p=abs(mod(p,1.)-.5); float h=abs(max(p.x*1.5+p.y,p.y*2.)-1.); k=smoothstep(.12,.0,h)*.55*smoothstep(.15,.9,r)*step(r,.95); k*=.5+.9*pow(.5+.5*sin(r*9.-uTime*7.),2.); k=(k+ln(r-.95,.02)*1.5)*g; }
      else if(uKind==11){ // the sun: rays from a shining ring
        float g=smoothstep(0.,.1,uT)*smoothstep(1.,.5,uT); float ray=pow(.5+.5*sin(a*16.+uTime*.7),3.)*.7+pow(.5+.5*sin(a*9.-uTime*.5+uSeed),4.)*.6; k=(ln(r-.36,.02)*1.4+ln(r-.42,.01)+ray*smoothstep(1.,.42,r)*step(.42,r)*.85+.5*smoothstep(.36,.0,r))*g; }
      else if(uKind==12){ // a curse: a thorned circle around a closing eye
        float g=smoothstep(0.,.15,uT)*smoothstep(1.,.65,uT); float th=.86+.08*abs(fract(a*2.0690+uTime*.1)-.5)*2.; k=ln(r-th,.018)+ln(r-.7,.012); vec2 e=vU/.62; float lid=abs(e.y)-.42*(1.-e.x*e.x)*smoothstep(1.,.5,uT); k+=ln(lid,.035)*step(abs(e.x),1.)+smoothstep(.2,.12,length(e))*1.1+ln(length(e)-.32,.03); k+=ln(sin(a*5.+uSeed),.05)*step(.72,r)*step(r,.84)*.6; k*=g; dark=.5*g*smoothstep(1.,.3,r); }
      else if(uKind==13){ float f=fbm(vU*4.+vec2(uTime*.3,uSeed*9.)); k=smoothstep(.4,.75,f)*smoothstep(1.,.4,r)*(1.-uT)*2.2; dark=smoothstep(1.,.5,r)*(1.-uT)*.6; }
      else if(uKind==14){ // meshed gears
        float g=smoothstep(0.,.12,uT)*smoothstep(1.,.7,uT); for(int i=0;i<3;i++){ float f=float(i); vec2 ce=i==0?vec2(0.):vec2(cos(f*2.6+uSeed*6.),sin(f*2.6+uSeed*6.))*.66; vec2 q=vU-ce; float R=i==0?.46:.24, rr=length(q), an=atan(q.y,q.x)+uTime*(i==0?1.1:-2.1); float n=i==0?14.:8.; float edge=R+.05*smoothstep(-.3,.3,sin(an*n)); k+=ln(rr-edge,.018)+ln(rr-R*.55,.014)*.7+ln(sin(an*2.5),.08)*step(R*.18,rr)*step(rr,R*.5)*.6; } k*=g; }
      else if(uKind==15){ // a pool of shadow with a violet edge
        float g=smoothstep(0.,.2,uT)*smoothstep(1.,.55,uT); float e=.72+.22*fbm(vec2(a*2.2,uTime*.9+uSeed*9.)); k=ln(r-e,.09)*.9*g; dark=smoothstep(e,e*.5,r)*.85*g; }
      else if(uKind==16){ // a target closing in
        float R=mix(1.,.62,smoothstep(0.,.25,uT)); float g=smoothstep(0.,.1,uT)*smoothstep(1.,.8,uT); k=ln(r-R,.025); float q=abs(mod(a+uTime*.8,1.5708)-.7854); k+=smoothstep(.3,.1,q)*step(R*.72,r)*step(r,R)*.8; k*=g*(.8+.3*sin(uTime*8.)); }
      else if(uKind==17){ // three claw marks
        for(int i=0;i<3;i++){ float x=vU.x-(float(i)-1.)*.42-.16*vU.y*vU.y+.2*vU.y; float w=.085*(1.-vU.y*vU.y); k+=smoothstep(w,.0,abs(x))*step(abs(vU.y),1.)*step(-1.+uT*9.,vU.y*-1.+2.*step(.22,uT)+1.); } k*=smoothstep(1.,.35,uT)*1.5; dark=min(k,.7); }
      o=vec4(c*k*uPower,dark*uPower);
    }`],
  // ---- particles, one quad each: glow, streak, smoke, flame, glint, leaf, drop, chip, rune
  spark: [`layout(location=0) in vec4 aPos; layout(location=1) in vec4 aCol; layout(location=2) in vec4 aMisc; layout(location=3) in vec4 aVel;
    uniform mat4 uVP; uniform vec3 uRight,uUp; out vec2 vU; out vec4 vC; flat out vec2 vM; out float vAdd;
    const vec2 q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(-1,1),vec2(1,-1),vec2(1,1));
    void main(){ vU=q[gl_VertexID]; vC=aCol; vM=aMisc.xz; vAdd=aMisc.w; float s=aPos.w; vec3 p=aPos.xyz; float cs=cos(aMisc.y),sn=sin(aMisc.y);
      if(aVel.w>0.){ vec2 v=vec2(dot(aVel.xyz,uRight),dot(aVel.xyz,uUp)); float l=length(v); vec2 d=l>.001?v/l:vec2(0,1); float st=s*(1.+l*aVel.w); p+=(uRight*d.x+uUp*d.y)*vU.y*st+(uRight*-d.y+uUp*d.x)*vU.x*s*.55; }
      else { vec2 u=vec2(vU.x*cs-vU.y*sn,vU.x*sn+vU.y*cs); if(aMisc.x>4.5&&aMisc.x<5.5||aMisc.x>6.5&&aMisc.x<7.5) u.x*=cos(aMisc.y*2.3+aMisc.z*6.); p+=(uRight*u.x+uUp*u.y)*s; }
      gl_Position=uVP*vec4(p,1.); }`,
  `${NOISE}in vec2 vU; in vec4 vC; flat in vec2 vM; in float vAdd; out vec4 o; uniform float uTime;
    void main(){ float r=length(vU),k=0.; vec3 c=vC.rgb; int s=int(vM.x+.5);
      if(s==0){ k=pow(max(0.,1.-r),2.2); c+=pow(max(0.,1.-r*2.2),2.); }
      else if(s==1){ k=smoothstep(1.,0.,abs(vU.x))*smoothstep(1.,.1,abs(vU.y)); k*=k; c+=k*.8; }
      else if(s==2){ float f=fbm(vU*1.7+vM.y*30.+uTime*.12); k=smoothstep(1.,.15,r+f*.55-.2)*.8; c*=.6+.8*f-.25*vU.y; }
      else if(s==3){ vec2 q=vec2(vU.x*(1.5+vU.y*.9),vU.y); q.x+=(noise(vec2(vU.y*2.5-uTime*5.,vM.y*50.))-.5)*.5*(vU.y+1.); float d=length(q*vec2(1.25,1.)); k=smoothstep(.95,.1,d); c=mix(c,vec3(1.8,1.35,.7),smoothstep(.55,.0,d)); }
      else if(s==4){ vec2 q=abs(vU); k=pow(max(0.,1.-q.x),1.5)*smoothstep(.12,.0,q.y)+pow(max(0.,1.-q.y),1.5)*smoothstep(.12,.0,q.x)+pow(max(0.,1.-r*2.),2.); }
      else if(s==5){ float w=.5*(1.-vU.y*vU.y); k=smoothstep(w,w-.12,abs(vU.x)); c*=.7+.5*smoothstep(.06,.0,abs(vU.x))+.3*vU.x; }
      else if(s==6){ k=smoothstep(1.,.85,r)*(.18+.9*pow(r,5.))+smoothstep(.22,.0,length(vU-vec2(-.35,-.38))); }
      else if(s==7){ k=step(max(abs(vU.x)*1.5,abs(vU.y)),.8); c*=.75+.5*abs(vU.x+vU.y); }
      else if(s==9){ vec2 q=abs(vU); float d=q.x*2.6+q.y; k=step(d,1.); c*=.55+.9*step(0.,vU.x)*(.5+.5*vU.y)+.8*smoothstep(.1,.0,abs(vU.x)); }
      else if(s==10){ vec2 q=vU; q.x+=.22*q.y*q.y-.1; float w=.36*sqrt(max(0.,1.-q.y*q.y))*(.75-.25*q.y); k=smoothstep(w,w-.08,abs(q.x))*(.75+.25*sin((q.y*1.2+abs(q.x))*38.)); k=max(k,smoothstep(.045,.0,abs(q.x))*step(abs(q.y),.98)); c*=.8+.3*q.y; }
      else if(s==11){ float an=atan(vU.y,vU.x), e=.72+.2*smoothstep(-.25,.25,sin(an*8.)); k=smoothstep(e,e-.06,r)*smoothstep(.24,.3,r); c*=.7+.6*smoothstep(.5,.75,r); }
      else if(s==12){ k=smoothstep(1.,.9,r)*smoothstep(.68,.95,r)*.9+smoothstep(.26,.0,length(vU-vec2(-.36,-.4)))*1.2+.07*step(r,.95); }
      else if(s==13){ vec2 q=abs(vU)-vec2(.55,.8); float d=max(q.x,q.y); k=step(d,0.)*(.35+.75*smoothstep(-.16,-.05,d)); c+=.25*smoothstep(.3,.0,length(vU)); }
      else if(s==14){ float an=atan(vU.y,vU.x), q=abs(mod(an,1.0472)-.5236); vec2 p=vec2(cos(q),sin(q))*r; k=smoothstep(.1,.02,p.y)*step(p.x,.95)+smoothstep(.09,.02,abs(p.y-(p.x-.45)*.8))*step(.45,p.x)*step(p.x,.75); k*=.9; }
      else if(s==15){ vec2 q=vU; q.x+=.22*sin(q.y*4.+uTime*5.+vM.y*20.)*(q.y+.4); float w=.5*(1.-smoothstep(-.7,1.,q.y)); float hd=length(q-vec2(0.,-.45)); k=smoothstep(.5,.15,hd)+smoothstep(w,.0,abs(q.x))*step(-.45,q.y)*smoothstep(1.,-.3,q.y)*.8; k*=1.-.85*smoothstep(.1,.05,length(vec2(abs(q.x)-.15,q.y+.48))); }
      else { vec2 q=vU; float h=hash(vec2(vM.y*77.,2.)); k=smoothstep(.14,.0,abs(q.x-(h-.5)*.5))*step(abs(q.y),.8)+smoothstep(.16,.0,abs(q.y-(h-.4)+q.x*(h*3.-1.5)))*step(abs(q.x),.55); k+=pow(max(0.,1.-r),2.)*.4; }
      k=clamp(k,0.,1.6)*vC.a; o=vec4(c*k,k*(1.-vAdd)); }`],
  // ---- ribbons of energy: attack arcs, blocks, targets, comet tails, lightning
  ribbon: [`layout(location=0) in vec3 aP; layout(location=1) in vec4 aE; uniform mat4 uVP; out vec4 vE; void main(){ vE=aE; gl_Position=uVP*vec4(aP,1.); }`,
  `${NOISE}in vec4 vE; out vec4 o; uniform int uKind; uniform float uTime,uPower,uGrow; uniform vec3 uColor;
    void main(){ float dark=0.; if(vE.x>vE.z*uGrow) discard; float s=vE.y,l=vE.x,L=vE.z,k=0.; float core=smoothstep(1.,0.,abs(s)); vec3 c=uColor;
      if(uKind==0){ float n=fbm(vec2(l*.02-uTime*2.4,s*1.6)); k=pow(core,1.6)*(.35+1.1*n)+smoothstep(.3,.0,abs(s+.4*(n-.5)))*1.3; k*=smoothstep(0.,.12,l/L); float pul=fract(l/L*1.5-uTime*.9); k+=core*smoothstep(.85,1.,pul)*1.6; }
      else if(uKind==1){ float seg=fract(l/22.); k=smoothstep(.5,.3,abs(seg-.5))*(smoothstep(.62,.45,abs(abs(s)-.35)*2.4))*1.2; }
      else if(uKind==2){ float d=length(vec2(fract(l/20.-uTime*1.8)-.5,s*.5)); k=smoothstep(.34,.1,d)*1.5+core*.14; }
      else if(uKind==3){ k=pow(core,1.4)*pow(l/L,1.8)*2.*(.7+.6*fbm(vec2(l*.05,s*2.+uTime*3.))); c=mix(c,vec3(1.),pow(l/L,6.)*.6); }
      else if(uKind==4){ k=smoothstep(.25,.0,abs(s))*2.2+pow(core,3.)*.9; c=mix(c,vec3(1.),smoothstep(.3,.0,abs(s))*.7); }
      else if(uKind==5){ float n=fbm(vec2(l*.012-uTime*3.,s*3.)); k=pow(core,2.)*(.5+.7*n)+smoothstep(.34,.0,abs(s))*1.1; k*=smoothstep(1.,.55,l/L); c=mix(c,vec3(2.),smoothstep(.3,.0,abs(s))*.35); }
      else if(uKind==6){ float w=(1.-.8*l/L)*(.72+.28*sin(l*.09-uTime*6.)); float e=abs(s)/max(w,.05); if(e>1.) discard; k=smoothstep(.55,1.,e)*.95; dark=.86*uPower; }
      else if(uKind==7){ float w=(1.-.6*l/L)*(.75+.25*sin(l*.21)); float e=abs(s)/max(w,.05); if(e>1.) discard; float li=sqrt(1.-e*e); k=.0; dark=1.; o=vec4(mix(vec3(.05,.03,.012),vec3(.1,.2,.03),noise(vec2(l*.09,s*2.)))*(.3+1.5*li)*uPower+c*.32*smoothstep(.75,1.,(l/L)/max(uGrow,.01))*uPower,uPower); return; }
      else if(uKind==8){ float h=l/L; k=pow(core,1.5)*sin(h*3.1416)*2.4; c=mix(c,vec3(2.),smoothstep(.4,.0,abs(s))*.6); }
      else { float p=fract(l*.018-uTime*2.2); k=pow(core,1.3)*(.3+1.4*pow(p,3.))+smoothstep(.2,.0,abs(s))*.5; k*=smoothstep(0.,.08,l/L)*smoothstep(1.,.92,l/L); }
      k*=uPower*vE.w; o=vec4(c*k*1.6,dark); }`],
  // ---- a card broken to pieces (uT 0 to 1), or drawn up in slivers of light (uMode 1)
  shard: [`${MESH_IN}uniform mat4 uM,uVP; uniform vec3 uDim; uniform float uT,uMode; uniform vec3 uPush; out vec2 vUv; out float vK; out vec3 vN;
    mat3 rot(vec3 a,float t){ a=normalize(a); float c=cos(t),s=sin(t),i=1.-c; return mat3(i*a.x*a.x+c,i*a.x*a.y+a.z*s,i*a.x*a.z-a.y*s,i*a.x*a.y-a.z*s,i*a.y*a.y+c,i*a.y*a.z+a.x*s,i*a.x*a.z+a.y*s,i*a.y*a.z-a.x*s,i*a.z*a.z+c); }
    void main(){ vec3 ce=vec3(aE.xy*uDim.xy,0.), lo=aP*uDim-ce; float r=aE.z,q=aE.w; vec3 ax=vec3(r-.5,q-.5,.3+r*.4); vec3 off; mat3 R; float k=uT;
      if(uMode<.5){ float d=smoothstep(0.,1.,clamp(k*1.35-.18*r,0.,1.)); vec2 dir=normalize(aE.xy+vec2(r-.5,q-.5)*.35+1e-3); float sp=uDim.x*(.7+1.7*q);
        off=vec3(dir*sp*(1.-pow(1.-d,2.2))+uPush.xy*d*(.5+r),uDim.x*(2.1*d*(.5+r)-3.1*d*d*(.55+.45*r))); off.z=max(off.z,-ce.z-2.); R=rot(ax,d*(5.+9.*q)); lo*=1.-.35*d; }
      else { float d=clamp(k*1.7-.7*(aE.y+.5)-.1*r,0.,1.); float an=d*(5.+3.*r); vec2 u=ce.xy*(1.-d*.8); u=mat2(cos(an),sin(an),-sin(an),cos(an))*u; off=vec3(u-ce.xy,uDim.y*2.1*d*d); R=rot(ax,d*7.); lo*=1.-d; }
      vec4 p=uM*vec4(ce+off+R*lo,1.); vUv=aUv; vK=k; vN=mat3(uM)*R*vec3(0,0,1); gl_Position=uVP*p; }`,
  `in vec2 vUv; in float vK; in vec3 vN; out vec4 o; uniform sampler2D uFace,uBack; uniform float uHas,uMode; uniform vec3 uGlow;
    void main(){ vec3 b=gl_FrontFacing==(uMode<-1.)?texture(uBack,vUv).rgb:(uHas>.5?texture(uFace,vUv).rgb:vec3(.08)); float l=.55+.6*abs(normalize(vN).z);
      float a=uMode<.5?1.-smoothstep(.62,1.,vK):1.-smoothstep(.75,1.,vK); vec3 c=b*l; c=mix(c,uGlow*1.6,uMode<.5?smoothstep(.0,.12,vK)*(1.-smoothstep(.12,.5,vK))*.6+.12:smoothstep(0.,.6,vK)*.85); o=vec4(c*a,a); }`],
  // ---- domes of light: wards and barriers
  dome: [`${MESH_IN}uniform mat4 uM,uVP; out vec3 vP,vN,vQ; void main(){ vec4 p=uM*vec4(aP,1.); vP=p.xyz; vN=normalize(aP); vQ=aP; gl_Position=uVP*p; }`,
  `${NOISE}in vec3 vP,vN,vQ; out vec4 o; uniform vec3 uEye,uColor; uniform float uT,uTime; uniform int uKind;
    void main(){ vec3 v=normalize(uEye-vP); float f=pow(1.-abs(dot(normalize(vN),v)),2.2); float g=smoothstep(0.,.12,uT)*smoothstep(1.,.6,uT), k=f*1.1+smoothstep(.09,.0,vQ.z)*.8;
      if(uKind==1){ vec2 p=vec2(atan(vQ.y,vQ.x)*3.2,vQ.z*4.5); p.x*=1.1547; p.y+=.5*mod(floor(p.x),2.); p=abs(mod(p,1.)-.5); float h=abs(max(p.x*1.5+p.y,p.y*2.)-1.); k+=smoothstep(.11,.0,h)*(.16+.5*pow(.5+.5*sin(vQ.z*7.-uTime*6.),4.)); }
      else k+=.25*fbm(vec2(atan(vQ.y,vQ.x)*3.,vQ.z*4.-uTime*1.5)); o=vec4(uColor*k*g,.06*g); }`],
  // ---- raised letters: the same picture stacked in thin layers
  text: [`uniform mat4 uM,uVP; uniform vec2 uSize; uniform float uZ; out vec2 vU; const vec2 q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(-1,1),vec2(1,-1),vec2(1,1));
    void main(){ vU=q[gl_VertexID]*.5+.5; gl_Position=uVP*(uM*vec4(q[gl_VertexID]*uSize,uZ,1.)); }`,
  `in vec2 vU; out vec4 o; uniform sampler2D uTex; uniform float uAlpha,uShade,uTime; uniform vec3 uColor;
    void main(){ float a=texture(uTex,vU).a; if(a<.02) discard; vec3 c=uShade<1.?uColor*(.1+.35*uShade):mix(uColor,vec3(1.),.35+.45*smoothstep(.75,.25,vU.y)); if(uShade>=1.){ float g=smoothstep(.07,0.,abs(vU.x-fract(uTime*.6)*1.6+.3-vU.y*.12)); c+=g*.9; c*=1.25; } a*=uAlpha; o=vec4(c*a,a); }`],
  // ---- finishing: spread the bright parts, then tone, vignette and grain
  down: ['out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,0.,1.); }',
    `in vec2 vU; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform float uCut;
    void main(){ vec4 c=vec4(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); vec4 s=texture(uTex,vU+d*uPx); if(uCut>0.){ float l=max(s.r,max(s.g,s.b)); s.rgb*=smoothstep(uCut,uCut*2.2,l); s.rgb=min(s.rgb,vec3(12.)); } c+=s; } o=c*.25; }`],
  up: ['out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,0.,1.); }',
    `in vec2 vU; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform float uK;
    void main(){ vec4 c=texture(uTex,vU)*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); c+=texture(uTex,vU+d*uPx)*1.; vec2 e=i<2?vec2(i==0?-1.4:1.4,0.):vec2(0.,i==2?-1.4:1.4); c+=texture(uTex,vU+e*uPx)*2.; } o=c/16.*uK; }`],
  finish: ['out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,0.,1.); }',
    `${NOISE}in vec2 vU; out vec4 o; uniform sampler2D uTex,uBloom; uniform float uGlowK,uTime,uFront,uVig,uAspect; uniform vec3 uGrade,uShaft,uHaze; uniform vec4 uWave[4];
    vec2 bend(vec2 u){ vec2 d=vec2(0.); for(int i=0;i<4;i++){ vec4 w=uWave[i]; if(w.w==0.) continue; vec2 q=(u-w.xy)*vec2(uAspect,1.); float r=length(q), k=(r-w.z)/.045; d+=q/max(r,1e-4)*exp(-k*k)*w.w; } return u-d/vec2(uAspect,1.); }
    vec3 tone(vec3 c){ float p=max(c.r,max(c.g,c.b)); if(p<.76) return c; float q=1.-.0576/(p-.52); c*=q/p; return mix(c,vec3(q),1.-1./(.12*(p-q)+1.)); }
    vec3 srgb(vec3 c){ return mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
    void main(){ vec2 u=bend(vU); vec4 s=texture(uTex,u); vec3 b=texture(uBloom,u).rgb*uGlowK;
      if(uFront>.5){ // over the page: solid parts keep their own cover, light covers as much as it is bright
        vec3 c=s.rgb+b; float m=max(c.r,max(c.g,c.b)), a=clamp(s.a,0.,1.), A=a+(1.-a)*srgb(vec3(clamp(m-a,0.,1.))).r;
        o=vec4(srgb(clamp(tone(c/max(max(a,min(m,1.)),1e-4)),0.,1.))*A,A); return; }
      vec3 c=s.rgb+b; vec2 q=vU-.5; float far=smoothstep(.1,1.,vU.y);
      float x=vU.x*uAspect+(1.-vU.y)*.42; float ray=smoothstep(.45,.85,noise(vec2(x*3.1+uTime*.03,uTime*.05)))*.65+smoothstep(.5,.9,noise(vec2(x*8.-uTime*.04,3.)))*.35; c+=uShaft*ray*far*far+uHaze*far*(.35+.5*fbm(vec2(vU.x*uAspect*2.+uTime*.03,vU.y*3.-uTime*.02))); c*=1.-uVig*smoothstep(.35,.95,length(q*vec2(1.05,1.)));
      c=mix(c,c*uGrade,.6); c=srgb(clamp(tone(c),0.,1.)); c+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)/110.; o=vec4(c,1.); }`],
};
