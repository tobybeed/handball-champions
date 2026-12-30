// Paint: what the characters are made of. Skin with light glowing through it, wet eyes, brushed hair, soft cloth and real fur.
// No neon in here on purpose: the arena glows, the characters don't.
const Paint = (() => {
  const T = THREE, mats = {}, keep = (k, f) => (mats[k] ||= f());
  const U = { sun: { value: new T.Vector3(0.45, 0.75, 0.6).normalize() }, sunC: { value: new T.Color('#fff1dc') }, rim: { value: new T.Color('#b9d2ff') }, t: { value: 0 } };
  const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  // Every surface starts as three.js's physical shading, then gets: a warm band where light turns to shade (sss), and a soft lit edge (fuzz).
  function toon(key, o, { sss = 0, warm = '#ff5a30', fuzz = 0.25, u = {}, vHead = '', vBody = '', fHead = '', fColor = '', fNormal = '', fEnd = '' } = {}) {
    const m = new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...o }); m.userData.u = u;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uSun: U.sun, uSunC: U.sunC, uRim: U.rim, uT: U.t, uSss: { value: sss }, uWarm: { value: new T.Color(warm) }, uFuzz: { value: fuzz } }, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT;varying vec3 vO;varying vec2 vQ;${vHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position;vQ=uv;${vBody}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uSun,uSunC,uRim,uWarm;uniform float uSss,uFuzz,uT;varying vec3 vO;varying vec2 vQ;${NOISE}${fHead}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${fColor}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${fNormal}`)
        .replace('#include <opaque_fragment>', `{vec3 E=normalize(vViewPosition),L=normalize((viewMatrix*vec4(uSun,0.)).xyz),Y=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float nl=dot(normal,L),fr=pow(1.-clamp(dot(normal,E),0.,1.),3.);
          outgoingLight+=diffuseColor.rgb*uWarm*uSss*exp(-pow(abs(nl-.05)/.32,2.));outgoingLight+=(diffuseColor.rgb*.75+uRim*.25)*uFuzz*fr*(.45+.55*dot(normal,Y));${fEnd}}\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => key; return m;
  }
  const plain = (c, rough = 0.55, o = {}) => keep(`p${c}${rough}${JSON.stringify(o)}`, () => toon('plain', { color: c, roughness: rough, ...o }, { fuzz: 0.12 }));
  const metal = (c) => keep(`m${c}`, () => toon('plain', { color: c, roughness: 0.28, metalness: 0.85 }, { fuzz: 0.1 }));
  const skin = (c) => keep(`k${c}`, () => toon('skin', { color: c, roughness: 0.52 }, { sss: 0.34, fuzz: 0.3 }));

  // The face: skin, blush, freckles and paint, plus a mouth that is drawn by the shader so it can take any shape and stay sharp.
  // A small sculpted jaw drop and cheek lift go with it.
  function face(c, u, map) {
    return toon('face', { color: c, roughness: 0.5, vertexColors: true }, {
      sss: 0.34, fuzz: 0.3, u: Object.assign(u, { uPaint: { value: map } }),
      vHead: 'uniform float uOpen,uSmile;uniform vec4 uMo;',
      vBody: `{float f=smoothstep(.02,.1,position.z),d=smoothstep(uMo.y+.012,uMo.y-.05,position.y);transformed.y-=uOpen*.03*d*f;transformed.z-=uOpen*.006*d*f;
        vec2 q=(vec2(abs(position.x),position.y)-vec2(.088,-.055))/vec2(.045,.04);float k=exp(-dot(q,q))*f*max(uSmile,0.);transformed.y+=.009*k;transformed+=objectNormal*.007*k;}`,
      fHead: `uniform sampler2D uPaint;uniform float uOpen,uSmile,uSkew,uBlush,uTeeth;uniform vec4 uMo;uniform vec3 uLip;float gb(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return exp(-dot(q,q));}float gShine;`,
      fColor: `{vec2 p=vO.xy;gShine=0.;float front=smoothstep(0.,.06,vO.z);vec2 m=vec2(abs(p.x),p.y);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.8,.76),uBlush*front*(gb(m,vec2(.098,-.052),vec2(.042,.03))*.95+gb(p,vec2(0.,-.045),vec2(.022,.018))*.5));
        {vec4 pt=texture2D(uPaint,vec2(p.x/.44+.5,p.y/.54+.5));diffuseColor.rgb=mix(diffuseColor.rgb,pt.rgb,pt.a*front);}
        // the mouth: uMo is (centre x, centre y, half width, extra fullness)
        float w=uMo.z*(1.+.12*uSmile-.1*uOpen),x=(p.x-uMo.x)/w,ax=min(abs(x),1.),in_=1.-smoothstep(.96,1.03,abs(x)),e=1.-ax*ax,bend=uSmile*.017*(x*x-.45)+uSkew*.011*x+uOpen*.004;
        float up=uMo.y+bend+uOpen*.010*sqrt(e),lo=uMo.y+bend-uOpen*.040*pow(e,.6)-.0006,aa=fwidth(p.y)*1.2+1e-5;
        float hole=smoothstep(-aa,aa,up-p.y)*smoothstep(-aa,aa,p.y-lo)*in_*front*step(.02,uOpen),line=exp(-pow((p.y-(up+lo)*.5)/(.0021+.0008*e),2.))*in_*front*(1.-smoothstep(.02,.1,uOpen));
        float lipU=smoothstep(.0105*(1.+uMo.w*.7)*sqrt(e)+.0005,.002,p.y-up)*step(up,p.y),lipL=smoothstep(.0125*(1.+uMo.w)*sqrt(e)+.0005,.002,lo-p.y)*step(p.y,lo);float lips=max(lipU,lipL)*in_*front*smoothstep(0.,.18,e);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uLip,lips*(.8+.2*min(uMo.w,1.)));gShine=lips*.5;
        diffuseColor.rgb*=1.-.42*gb(vec2(m.x-w,p.y-uMo.y-bend),vec2(.002,0.),vec2(.006,.007))*front; // corners
        diffuseColor.rgb*=1.-.16*gb(p,vec2(uMo.x,lo-.0165),vec2(.024,.006))*front; // under the lip
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.2,.2),line*.92);
        if(hole>0.){float dp=clamp((up-p.y)/max(up-lo,1e-4),0.,1.);vec3 in3=mix(vec3(.2,.03,.04),vec3(.075,.008,.012),smoothstep(0.,.6,dp));float tng=smoothstep(1.05,.9,length((p-vec2(uMo.x,lo-.002))/vec2(w*.62,uOpen*.019+.001)));in3=mix(in3,vec3(.72,.22,.22),tng);
          float th=.0032+uTeeth*.0075+uOpen*.002,te=smoothstep(aa,-aa,(up-th*(1.-.35*x*x))-p.y)*smoothstep(.98,.9,abs(x));in3=mix(in3,vec3(.93,.91,.87)*(1.-.22*x*x),te);diffuseColor.rgb=mix(diffuseColor.rgb,in3,hole);gShine=mix(gShine,te*.6+tng*.5,hole);}}`,
      fNormal: '', fEnd: `// Soft highlights on the forehead, nose and cheekbones, following the key light.
        vec2 cheek=vec2(abs(vO.x),vO.y);
        float sheen=.24*gb(cheek,vec2(.082,-.038),vec2(.052,.026))+.19*gb(cheek,vec2(.0,.066),vec2(.095,.055))+.22*gb(cheek,vec2(.0,-.018),vec2(.022,.044));
        outgoingLight+=uSunC*sheen*smoothstep(.04,.12,vO.z)*pow(max(dot(normal,normalize(L+E)),0.),16.);
        outgoingLight+=uSunC*gShine*pow(max(dot(normal,normalize(L+E)),0.),38.)*.55;`,
    });
  }
  // Eyes: the iris is painted wherever the character is looking, with a dark ring, light pooled at the bottom and a sparkle.
  function eye(u) {
    return toon('eye', { color: '#ffffff', roughness: 0.12, envMapIntensity: 0.8 }, {
      fuzz: 0, u, fHead: 'uniform vec3 uG,uIris;uniform float uLid,uI,uPup,uSlit;uniform vec3 uWhite;float gS;',
      fColor: `{vec3 p=normalize(vO),g=normalize(uG),X=normalize(cross(vec3(0.,1.,0.),g)),Y=cross(g,X);vec2 q=vec2(dot(p,X),dot(p,Y));float d=dot(p,g)>0.?length(q):2.,a=atan(q.y,q.x),aw=fwidth(d)*1.2+.001;
        vec3 c=mix(uWhite,uWhite*vec3(.93,.72,.7),smoothstep(.55,1.05,abs(p.x))*.6);float r=d/uI;
        vec3 ir=uIris*mix(1.75,.6,smoothstep(-.75,.7,q.y/uI))*(.82+.36*ns(vec2(a*9.,r*2.5)))*(.8+.35*smoothstep(1.,.35,r));// Fade radial iris fibres before they become smaller than a screen pixel.
        float fibres=(1.-smoothstep(.025,.11,aw/uI))*smoothstep(.25,.6,r);
        ir*=1.+fibres*(.11*sin(39.*a+3.*r)+.07*sin(67.*a-5.*r));
        ir=mix(ir,uIris*.16,smoothstep(.74,1.,r));
        c=mix(c,ir,smoothstep(aw,-aw,d-uI));vec2 pq=q*vec2(1.+uSlit*1.6,1.);c=mix(c,vec3(.012,.01,.014),smoothstep(aw,-aw,length(pq)-uPup*uI));
        c*=mix(1.,.42,smoothstep(uLid-.42,uLid+.02,p.y));c*=1.-.2*smoothstep(.75,1.,length(p.xy));
        vec2 s1=(q-vec2(.36,.42)*uI)/(uI*.26),s2=(q-vec2(-.34,-.4)*uI)/(uI*.12);float edge=clamp(.5*aw/uI,.025,.3);
        gS=(1.-smoothstep(.23-edge,.23+edge,length(s1)*.26))+.5*(1.-smoothstep(.095-edge,.095+edge,length(s2)*.12));diffuseColor.rgb=c;}`,
      fEnd: 'outgoingLight=mix(outgoingLight,vec3(1.05),clamp(gS,0.,1.)*.94);',
    });
  }
  // Hair: streaks along each lock, dark at the root, with two soft highlights that slide across it as the head turns.
  const hair = (c, tip) => keep(`h${c}${tip || ''}`, () => { const u = { uTip: { value: new T.Color(tip || c) }, uTipK: { value: tip ? 1 : 0 }, uLag: { value: new T.Vector3() } }; return hairMat(c, u); });
  const hairMat = (c, u) => toon('hair', { color: c, roughness: 0.5, side: T.DoubleSide, envMapIntensity: 0.7 }, {
    fuzz: 0.22, u, vHead: 'attribute vec4 aT;varying vec4 vT;uniform vec3 uLag;', vBody: 'vT=vec4(normalize(normalMatrix*aT.xyz),aT.w);{float k=clamp((-.03-position.y)*3.2,0.,1.5);transformed+=uLag*k*k;}',
    fHead: 'uniform vec3 uTip;uniform float uTipK;varying vec4 vT;float gK;', fColor: `{float along=1.-vQ.y;gK=ns(vec2(vQ.x*26.+vT.w*91.,along*2.2+vT.w*7.));float f2=ns(vec2(vQ.x*70.+vT.w*31.,along*3.));
      diffuseColor.rgb=mix(diffuseColor.rgb,uTip,uTipK*smoothstep(.38,.85,along));diffuseColor.rgb*=(.74+.38*gK+.14*f2)*(.9+.2*vT.w)*mix(.55,1.,smoothstep(0.,.3,along));}`,
    fNormal: 'normal=normalize(normal+cross(normalize(vT.xyz),normal)*(gK-.5)*.55);',
    fEnd: `{vec3 H=normalize(L+E),t=normalize(vT.xyz);float s1=dot(normalize(t+normal*(.12+(gK-.5)*.22)),H),s2=dot(normalize(t-normal*(.1-(gK-.5)*.2)),H),w=smoothstep(-.25,.5,nl);
      outgoingLight+=w*uSunC*(pow(max(1.-s1*s1,0.),70.)*.17+pow(max(1.-s2*s2,0.),22.)*.42*(diffuseColor.rgb+.02));}`,
  });
  // Cloth: a fine weave up close and a soft fuzzy edge.
  const cloth = (c, map, rough = 0.88) => keep(`c${c}${map ? map.uuid : ''}${rough}`, () => toon('cloth', { color: map ? '#ffffff' : c, map: map || null, roughness: rough, side: T.DoubleSide, envMapIntensity: 0.6 }, { fuzz: 0.42, fColor: '{vec2 q=vec2(vO.x+.42*vO.z,vO.y-.25*vO.z)*660.;float f=1.-smoothstep(.75,3.,length(fwidth(q)));float weave=sin(q.x+.55*sin(q.y))*sin(q.y);diffuseColor.rgb*=1.-f*(.046+.084*weave);}' }));
  // Fur: a solid coat underneath, then the same shape drawn again in thin shells, each keeping only the strands that reach that far.
  const SHELLS = 11, FC = `{vec3 q=vF;float cl=n3(q*.16);diffuseColor.rgb*=.86+.26*cl;}`;
  const under = (c, lips) => (lips ? (k, f) => f() : keep)(`u${c}`, () => toon(lips ? 'underL' : 'under', { color: c, roughness: 0.9, vertexColors: true, envMapIntensity: 0.5 }, { fuzz: 0.1, sss: 0.08, vHead: 'varying vec3 vF;attribute vec3 aF;', vBody: 'vF=aF;', u: lips ? { uLn: { value: new T.Vector4(...lips) }, uPart: { value: lips[4] } } : {}, fHead: 'varying vec3 vF;' + (lips ? 'uniform vec4 uLn;uniform float uPart;' : ''), fColor: FC + 'diffuseColor.rgb*=.72;' + (lips ? `{float X=abs(vO.x),k=clamp((uLn.w+.03-vO.z)/(uLn.w+.06-uLn.z),0.,1.3),g=(vO.y-(uLn.x-.001+uLn.y*.12*k*k-.002*pow(min(1.3,X/.05),2.4)+exp(-X*X/.000169)*.006))*uPart,w=fwidth(g)+.0004;
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.03,.012,.014),vec3(.1,.02,.026),step(g,.0012)),smoothstep(w,-w,g+.0006)*step(-.042,g)*smoothstep(uLn.z-.026,uLn.z-.014,vO.z)*smoothstep(.057,.051,X));}` : '') }));
  const fur = (c, len, n = SHELLS, u) => keep(`f${c}|${len}|${n}`, () => toon('fur', { color: c, roughness: 0.85, vertexColors: true, envMapIntensity: 0.55 }, {
    fuzz: 0.5, sss: 0.08, u: { uLen: { value: len }, uN: { value: n }, ...u }, vHead: 'varying vec3 vF;varying float vK;attribute vec3 aF;attribute float aL;uniform float uLen,uN;', // the comb: strands lie down and back, more so towards the tip
    vBody: `{vF=aF;vK=float(gl_InstanceID+1)/uN;transformed+=(objectNormal*vK+vec3(0.,-.55,-.1)*vK*vK)*uLen*aL;}`,
    fHead: 'varying vec3 vF;varying float vK;', fColor: `{vec3 q=vF,i=floor(q);float best=0.;vec3 f=fract(q);for(int z=0;z<2;z++)for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 o=vec3(x,y,z)-step(f,vec3(.5));vec3 c=i+o;float h=h3(c+.5);vec3 j=vec3(h,h3(c+7.3),h3(c+3.1))*.7+.15;float d=length((o+j-f)*vec3(1.));best=max(best,(1.-d*1.25)*(.45+.55*h));}
      if(best<vK*.62+.06)discard;}` + FC + 'diffuseColor.rgb*=.62+.5*vK;',
  }));
  return { U, toon, plain, metal, skin, face, eye, hair, hairMat, cloth, under, fur, SHELLS, NOISE, keep, mats };
})();
