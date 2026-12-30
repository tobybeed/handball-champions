// Neon: the arena of HANDBALL CHAMPIONS 26. The sky, the floor, the court, the scoreboard and the light. None of it is on the characters.
{
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), lin = (c) => new T.Color(c);
RL.FONT = 'Tektur'; RL.RING = '#ffffff';
// Shared by every glowing thing: the time, and where the ball is and what colour it shines.
const U = (RL.neon = { t: { value: 0 }, ball: { value: V(0, -50, 0) }, ballC: { value: lin('#000') }, a: { value: lin('#00e5ff') }, b: { value: lin('#1f6bff') }, foe: { value: lin('#1f6bff') }, calm: { value: 0 } }); // calm: 0 on the home screen, 1 in a match, when everything but the two players settles down
const NOISE = 'float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';

// ---------- materials ----------
const mats = {};
// Black glass that lights up at the edges, for the rocks, the pylons and the rim. The ball lights it as it flies past.
function skin(o) {
  return (mats[[o.glow, o.glow2, o.skin]] ||= new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { uT: U.t, uBall: U.ball, uBallC: U.ballC, c1: { value: lin(o.glow) }, c2: { value: lin(o.glow2) }, uP: { value: o.skin === 'circuit' ? 1 : 0 }, uK: U.calm },
    vertexShader: 'varying vec3 vN,vW;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uP,uK;uniform vec3 c1,c2,uBall,uBallC;varying vec3 vN,vW;varying vec2 vU;${NOISE}
      void main(){vec3 V=normalize(cameraPosition-vW),N=dot(vN,vN)>1e-8?normalize(vN):V;if(dot(N,V)<0.)N=-N;float f=clamp(1.-dot(N,V),0.,1.);
      vec3 g=mix(c1,c2,.5+.5*sin(vW.y*2.6-uT*1.3));float a=pow(f,3.6)*.55+pow(f,8.)*2.1;
      if(uP>.5){vec2 q=vU*vec2(12.,12.),i=floor(q),r=abs(fract(q)-.5);float h=h2(i);float l=h>.5?r.x:r.y;float w=fwidth(h>.5?q.x:q.y);a+=step(.35,h)*smoothstep(w+.05,.02,l)*(.12+1.1*pow(.5+.5*sin(uT*2.5+h*40.),8.));}
      vec3 L=uBall-vW;float d2=dot(L,L);vec3 c=vec3(.0035,.004,.008)+g*a*(1.-uK*.72);
      c+=vec3(.5,.6,.9)*(.1*pow(max(dot(N,normalize(vec3(.35,.9,.3)+V)),0.),26.)+.012*max(N.y,0.));
      c+=uBallC*(max(dot(N,normalize(L)),0.)*.3)/(1.+d2*2.6);
      gl_FragColor=vec4(clamp(c,0.,6.),1.);
      #include <colorspace_fragment>
      }`,
  }));
}
// Solid light. Values above 1 are what the glow pass picks up.
const quiet = []; // background lights, turned down during a match
const hot = (c, k = 2.1, white = 0.22, far = 0) => { const id = `h${c}${k}${white}${far}`; if (!mats[id]) { const m = (mats[id] = new T.MeshBasicMaterial({ color: lin(c).lerp(lin('#fff'), white).multiplyScalar(k), side: T.DoubleSide, toneMapped: false })); if (far) quiet.push({ m, c: m.color.clone() }); } return mats[id]; };
// ---------- shapes ----------
const geos = {}, keep = (k, f) => (geos[k] ||= f());
const G = { oct: (r) => keep(`o${r}`, () => new T.OctahedronGeometry(r)) };

// ---------- the arena: a black glass disc floating in front of an eclipse ----------
// Championship night. A cached arena panorama sits behind the 3D player in the editor only.
function buildArena() {
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  // Render the stadium at up to 4K width; keep the mobile texture budget small.
  const width=Math.min(RL.renderer.capabilities.maxTextureSize, Math.max(innerWidth,innerHeight)*devicePixelRatio>=1920 && !RL.phone ? 4096 : RL.phone ? 1600 : 2400);
  canvas.width=width;canvas.height=width/2;ctx.scale(width/2400,width/2400);
  let seed=26;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const fade=(y,end,...colors)=>{const g=ctx.createLinearGradient(0,y,0,end);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g};
  function glow(x,y,r,c,sy=1){
    ctx.save();ctx.translate(x,y);ctx.scale(1,sy);
    const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');rect(-r,-r,2*r,2*r,g);ctx.restore();
  }
  function poly(points,c){ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill()}
  rect(0,0,2400,1200,fade(0,810,'#020618','#09204c','#153469','#040f24'));
  glow(1200,550,860,'#277cf095',.68);
  // Cantilevered roof, ribs, upper and lower seating bowls.
  const bend=x=>((x-1200)/1200)**2;
  function band(y,h,slope,c){
    const p=[];for(let x=0;x<=2400;x+=10)p.push([x,y-slope*bend(x)]);
    poly([...p,...p.slice().reverse().map(([x,y])=>[x,y+h])],c)
  }
  band(-200,493,270,'#02081a');
  for(let x=-150;x<2650;x+=95)poly([[x,0],[x+22,0],[1190+(x-1200)*.74,290],[1180+(x-1200)*.74,290]],'#0e1b36');
  for(const y of [135,178,245,277,291])band(y,5,270,y===277?'#3ad8ff':'#243956');
  for(const [y,slope,rows] of [[414,215,12],[612,122,13]]){
    band(y,191,slope,fade(y-90,y+150,'#02091f','#102140','#040a1b'));
    for(let j=0;j<rows;j++)for(let x=0;x<2400;x+=7){
      const a=x+rand()*4,b=y+8+j*10-(slope-j*4)*bend(a);
      if((x%150)<12) {if(j%2===0)rect(a,b,4,1.5,'#57bdec');continue}
      const v=rand();rect(a,b,4,4,v<.02?'#defaff':v<.045?'#ffba41':v<.18?'#1e6aae':v<.5?'#163365':'#0d1d37');
      if(v<.007)glow(a,b,17,'#9bdfff');
    }
  }
  band(551,55,159,'#050a22');band(552,4,159,'#0cb9ed');band(601,3,159,'#b5f8ff');
  for(let x=0;x<2450;x+=290){
    ctx.save();ctx.translate(x,578-159*bend(x));ctx.rotate(-.00022*(x-1200));ctx.transform(1,0,-.17,1,0,0);
    ctx.font='900 22px Arial';ctx.fillStyle='#97c8ec';ctx.fillText('CHAMPIONS',0,8);ctx.fillStyle='#ffc146';ctx.fillText('26',ctx.measureText('CHAMPIONS').width+10,8);
    for(let i=0;i<4;i++)poly([[198+i*18,-11],[208+i*18,-11],[216+i*18,0],[208+i*18,11],[198+i*18,11],[206+i*18,0]],'#00badd');ctx.restore();
  }
  // Paired floodlight gantries and soft shafts of light.
  for(const side of [-1,1])for(const offset of [395,795]){
    const x=1200+side*offset,y=316-270*bend(x);
    ctx.save();ctx.translate(x,y);ctx.rotate(-side*.14);
    rect(-112,-25,224,54,'#051127');
    for(let j=0;j<3;j++)for(let i=0;i<13;i++)rect(-104+16*i,-18+j*15,12,9,'#edfeff');
    ctx.restore();ctx.globalCompositeOperation='lighter';
    glow(x,y,220,'#48bdffbb',.51);glow(x,y,126,'#82d9ff99',.28);
    for(let i=0;i<4;i++){
      const a=x-80+i*50,b=a-side*(175+i*42);
      poly([[a,y],[a+26,y],[b+107,837],[b-87,837]],fade(y,837,'#96dfff38','#4994ff0a','#339cff00'));
    }
    ctx.globalCompositeOperation='source-over';
  }
  band(750,63,66,'#081630');band(752,5,66,'#2cecfe');band(801,7,66,'#156cda');
  for(let x=0;x<2400;x+=120)rect(x,764-66*bend(x),86,3,'#24679f');
  // Reflected ribbon boards and a dark satin presentation deck.
  ctx.save();ctx.translate(0,1622);ctx.scale(1,-1);ctx.globalAlpha=.44;ctx.filter='blur(7px)';ctx.drawImage(canvas,0,0,2400,1200);ctx.restore();
  rect(0,809,2400,391,fade(809,1200,'#02132899','#031128be','#010616'));
  for(let i=-14;i<=14;i++)poly([[1200+i*57,810],[1202+i*57,810],[1202+i*215,1200],[1200+i*215,1200]],'#578ec437');
  for(const [y,r,h,c] of [[1027,870,154,'#011023'],[1017,870,154,'#08bed6'],[1009,871,154,'#031028'],[980,852,146,'#135798'],[978,848,145,'#020e23'],[976,760,130,'#ffc367'],[976,755,128,'#061837']]){
    ctx.beginPath();ctx.ellipse(1200,y,r,h,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
  }
  glow(1200,938,752,'#196cc4a8',.14);glow(1200,940,264,'#010615cd',.18);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const u={arena:{value:tex},aspect:{value:1},centre:{value:.5},clock:{value:0}};
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.999,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D arena;uniform float aspect,centre,clock;
    void main(){
      float x=(v.x-centre)*min(aspect*.50,.49/max(centre,1.-centre));
      vec2 p=vec2(.5+x,v.y);
      vec3 c=texture2D(arena,p).rgb;
      float halo=exp(-18.*x*x-8.*(v.y-.52)*(v.y-.52));
      c*=.53+.25*halo;
      c+=vec3(.003,.018,.046)*halo;
      float sweep=abs(x)-.19-.075*sin(clock*.36)-.15*(v.y-.65);
      c+=vec3(.025,.055,.095)*exp(-sweep*sweep*1700.)*smoothstep(.22,.68,v.y)*(1.-smoothstep(.69,.8,v.y));
      c*=.28+.72*smoothstep(0.,.31,v.y);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  mesh.frustumCulled=false;mesh.renderOrder=-999;mesh.visible=false;
  // Physical podium at the avatar's feet, so the ground tracks the camera at every zoom.
  const stage=new T.Mesh(new T.CircleGeometry(1.84,128),new T.ShaderMaterial({
    vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 q;
    void main(){
      float r=length(q),a=atan(q.y,q.x),w=max(.002,fwidth(r));
      vec3 col=mix(vec3(.012,.053,.118),vec3(.003,.008,.026),smoothstep(.04,1.76,r));
      col+=vec3(.009,.035,.058)*(.5+.5*cos(a*4.))*r;
      col+=vec3(.1,1.1,1.6)*(1.-smoothstep(.008,.008+w,abs(r-1.80)));
      col+=vec3(.88,.46,.09)*(1.-smoothstep(.003,.003+w,abs(r-1.52)));
      col+=vec3(.04,.24,.41)*step(.82,fract(a*15.27888))*(1.-smoothstep(.022,.022+w,abs(r-1.63)));
      vec2 foot=(vec2(abs(q.x),q.y)-vec2(.115,-.045))*vec2(10.,5.);
      col*=1.-.94*exp(-dot(foot,foot));
      col*=1.-.58*exp(-r*r*5.);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }));
  stage.rotation.x=-Math.PI/2;stage.position.set(RL.HUB.x,-.004,RL.HUB.z);stage.visible=false;
  return {mesh,u,stage};

}

RL.world = {
  R: 17.5,
  init(scene) {
    this.scene = scene; const C = RL.COURT; scene.background = lin('#020208'); RL.camera.layers.enable(1); RL.camera.layers.enable(2); // 1: far scenery, 2: fur, both left out of the mirror
    const far = (m) => { m.traverse((q) => q.layers.set(1)); return m; }, add = (g, m, x = 0, y = 0, z = 0, to = scene) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); to.add(q); return q; };
    this.lights(scene, C); const startScenery=scene.children.length;
    // sky, stars and the eclipse, tinted by whoever you picked
    this.sky = add(new T.SphereGeometry(150, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uT: U.t, uA: U.a, uB: U.b, uK: U.calm }, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uT,uK;uniform vec3 uA,uB;varying vec3 vP;${NOISE}
      void main(){vec3 d=normalize(vP);float hz=exp(-abs(d.y)*5.);vec3 c=mix(vec3(.002,.002,.008),vec3(.018,.008,.05),hz);vec2 q=vec2(atan(d.x,-d.z)*2.2,d.y*4.);
      float n=ns(q*1.6+uT*.012)*.55+ns(q*3.7-uT*.02)*.3+ns(q*8.)*.15;c+=mix(uA,uB,ns(q*.9+4.))*pow(n,3.4)*.22*(1.-uK*.6)*smoothstep(-.12,.25,d.y+.1);
      vec3 s=d*95.,i=floor(s);float h=h3(i);c+=step(.988,h)*smoothstep(.45,.0,length(fract(s)-.5))*(.4+.9*pow(.5+.5*sin(uT*1.6+h*4e3),2.))*vec3(.8,.9,1.);
      vec3 E=normalize(vec3(0.,.2,-1.)),X=vec3(1.,0.,0.),Y=normalize(cross(X,E)*-1.);vec2 e=vec2(dot(d,X),dot(d,Y));float r=length(e),R=.235,a=atan(e.y,e.x);
      if(d.z<0.){float ray=ns(vec2(a*5.,uT*.16))*.6+ns(vec2(a*13.,uT*.3+3.))*.4;float o=max(r-R,0.);vec3 g=mix(uA,uB,.5+.5*sin(a*2.+uT*.25));
        float in_=smoothstep(R+.0015,R-.0015,r);c=mix(c,vec3(0.),in_);c+=(1.-in_)*g*(exp(-o*85.)*2.6*(1.-uK)+exp(-o*(9.+ray*13.))*(.24+ray*.5)*(1.-uK*.75));c+=vec3(1.)*exp(-pow(abs(r-R)*260.,2.))*.8*(1.-uK);}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }), C.x, 0, C.z);
    // the floor: mirror, hexagons, each half of the court in its owner's colour, a dark pool round each player and a glow where the ball lands
    this.rip = Array.from({ length: 6 }, () => new T.Vector4(0, 0, -99, 0)); this.ripC = Array.from({ length: 6 }, () => lin('#fff')); this.ri = 0;
    this.floorU = { uT: U.t, uA: U.a, uB: U.foe, uBall: U.ball, uBallC: U.ballC, uC: { value: V(C.x, 0, C.z) }, uR: { value: this.rip }, uRC: { value: this.ripC }, uM: { value: null }, uOn: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uK: U.calm, uCourt: { value: new T.Vector2(C.w / 2, C.d) }, uWho: { value: [0, 1, 2, 3].map(() => new T.Vector2(0, 99)) } };
    this.floor = add(new T.CircleGeometry(this.R, 96), new T.ShaderMaterial({ uniforms: this.floorU, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float uT,uOn,uK;uniform vec2 uCourt,uWho[4];uniform vec3 uA,uB,uBall,uBallC,uC;uniform vec4 uR[6];uniform vec3 uRC[6];uniform sampler2D uM;uniform vec2 uRes;varying vec3 vW;${NOISE}
      vec4 hex(vec2 p){vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;vec2 q=abs(g);return vec4(.5-max(dot(q,normalize(r)),q.x),0.,p-g);}
      void main(){vec2 p=vW.xz-uC.xz;float r=length(p);vec3 V=normalize(cameraPosition-vW);vec4 h=hex(p*1.45);// Filter against both screen axes so distant hexes fade instead of flickering.
      vec2 footprint=fwidth(p)*1.45;
      float w=max(.004,.5*max(footprint.x,footprint.y));
      float line=(1.-smoothstep(.011-w,.011+w,h.x))*min(1.,.04/w),cell=h2(floor(h.zw*4.+.5));
      float inC=step(abs(p.x),uCourt.x)*step(abs(p.y),uCourt.y)*uK;vec3 side=mix(mix(uB,uA,smoothstep(-.6,.6,p.y)),p.y>0.?uA:uB,inC);vec3 c=vec3(.0025,.003,.007);float lit=.05+.05*sin(uT*.9+cell*6.3);lit*=smoothstep(17.,5.,r);
      c+=side*(line*(lit+.035)+step(.93,cell)*(1.-line)*.035*(1.+sin(uT*1.4+cell*90.)))*(1.-uK*(1.-inC)*.6);c+=side*inC*.03;
      float pool=0.;for(int i=0;i<4;i++){vec2 q=vW.xz-uWho[i];pool=max(pool,exp(-dot(q,q)*1.1));}pool*=uK;c*=1.-pool*.93;
      for(int i=0;i<6;i++){float a=uT-uR[i].z;if(a<2.2){vec2 q=vW.xz-uR[i].xy;float k=exp(-dot(q,q)*2.2)*exp(-a*4.5)*uR[i].w;c+=uRC[i]*k*(line*1.1+.12);}}
      float bd=length(vW.xz-uBall.xz);c+=uBallC*(.22*exp(-bd*bd*2.4)+line*.4*exp(-bd*1.5))/(1.+uBall.y*.6);
      if(uOn>.5){vec2 s=gl_FragCoord.xy/uRes;s.x=1.-s.x;float rough=smoothstep(.0,10.,r);
      vec2 o=vec2((ns(vW.xz*22.)-.5)*(.001+.0015*rough),.0);
      float b=.0008+.0016*rough;vec3 m=texture2D(uM,s+o).rgb*.34+texture2D(uM,s+o+vec2(b,b*1.6)).rgb*.22+texture2D(uM,s+o-vec2(b,b*1.6)).rgb*.22+texture2D(uM,s+o+vec2(-b,b*1.6)).rgb*.11+texture2D(uM,s+o+vec2(b,-b*1.6)).rgb*.11;float fr=.2+.8*pow(1.-max(V.y,0.),3.);c+=min(m,vec3(1.6))*fr*(1.-line*.4)*(1.-uK*.6);}
      c+=side*smoothstep(.09,.0,abs(r-17.25))*1.8*(1.-uK*.8);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }), C.x, 0, C.z); this.floor.rotation.x = -Math.PI / 2;
    const rim = add(new T.CylinderGeometry(this.R, this.R - 1.4, 1.6, 96, 1, true), skin({ glow: '#5a4bff', glow2: '#00c8ff', skin: 'circuit', far: 1 }), C.x, -0.82, C.z); far(rim);
    // the court: your half glows your colour, theirs glows theirs
    this.cm = ['#00e5ff', '#1f6bff', '#fff'].map(() => new T.MeshBasicMaterial({ toneMapped: false })); this.cm[2].color.set('#fff').multiplyScalar(1.5);
    const bar = (x, z, w, d, i) => { const m = add(new T.PlaneGeometry(w, d), this.cm[i], x, 0.018, z); m.rotation.x = -Math.PI / 2; return m; }, L = 0.075;
    const ends = [], sides = [], split = []; // painted for the 1v1 court, then moved by wide() for doubles
    [1, -1].forEach((s, i) => { ends.push(bar(C.x, C.z + s * C.d, 1, L, i)); [-1, 1].forEach((q) => sides.push([bar(C.x + (q * C.w) / 2, C.z + (s * C.d) / 2, L, C.d, i), q])); split.push(bar(C.x, C.z + (s * C.d) / 2, L * 0.6, C.d, i)); }); ends.push(bar(C.x, C.z, 1, L, 2));
    // How wide the court is. pairs: show the line between two teammates.
    this.wide = (w, pairs) => { ends.forEach((m) => (m.scale.x = w + L)); sides.forEach(([m, q]) => (m.position.x = C.x + (q * w) / 2)); split.forEach((m) => m.scale.x = pairs ? 1 : 0.0001); this.floorU.uCourt.value.x = w / 2; }; this.wide(C.w);
    // pylons round the edge
    this.strips = []; for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; if (Math.cos(a) > 0.6) continue; const x = C.x + Math.sin(a) * 15.6, z = C.z + Math.cos(a) * 15.6, H = 5 + (i % 3) * 1.6, g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = a + Math.PI; scene.add(g); const k = i % 2 ? ['#ff00c8', '#7a3dff'] : ['#00e0ff', '#2f6bff'];
      const m = add(new T.CylinderGeometry(0.16, 0.42, H, 4, 1), skin({ glow: k[0], glow2: k[1], skin: 'none', far: 1 }), 0, H / 2, 0, g); m.rotation.y = Math.PI / 4; const s = add(new T.BoxGeometry(0.07, H * 0.84, 0.05), new T.MeshBasicMaterial({ color: lin(k[0]), toneMapped: false }), 0, H * 0.48, 0.24, g); s.rotation.x = -0.05; this.strips.push({ s, c: lin(k[0]), o: i }); add(G.oct(0.24), hot(k[0], 1.8, 0.22, 1), 0, H + 0.45, 0, g); }
    // broken rock hanging in the void
    this.rocks = []; for (let i = 0; i < 26; i++) { const a = rand(2.1, 4.2) + (i % 2 ? 0 : 0.0), d = rand(24, 58), s = rand(0.5, 2.6), k = pick([['#7a3dff', '#ff3df2'], ['#00c8ff', '#2f6bff'], ['#ff00c8', '#7a3dff']]), m = far(add(G.oct(1), skin({ glow: k[0], glow2: k[1], skin: 'none', far: 1 }), C.x + Math.sin(a) * d, rand(-5, 15), C.z + Math.cos(a) * d)); m.scale.set(s * 0.8, s * rand(1, 2.6), s * 0.8); m.rotation.set(rand(3), rand(3), rand(-0.4, 0.4)); this.rocks.push({ m, y: m.position.y, o: rand(9) }); }
    // sparks drifting up
    const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rand(TAU), d = Math.sqrt(Math.random()) * 24; pos[i * 3] = Math.sin(a) * d; pos[i * 3 + 1] = rand(12); pos[i * 3 + 2] = Math.cos(a) * d; }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); const pts = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: U.t, uA: U.a, uB: U.foe, uK: U.calm }, vertexShader: 'uniform float uT;varying float vK;void main(){vec3 p=position;p.y=mod(p.y+uT*(.25+fract(p.x*7.)*.4),12.);p.x+=sin(uT*.5+p.z)*.4;vK=fract(position.z*5.);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=(1.+vK*2.)*26./-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float uK;uniform vec3 uA,uB;varying float vK;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(uA,uB,vK)*1.6,smoothstep(.5,.0,d)*.55*(1.-uK*.75));}' })); pts.position.set(C.x, 0, C.z); pts.frustumCulled = false; scene.add(far(pts));
    this.court('#00e5ff', '#1f6bff');
    this.matchSet=scene.children.slice(startScenery);
    this.studio=buildArena();scene.add(this.studio.mesh,this.studio.stage);
  },
  // Film-set lighting for the characters: a warm key from the front, a cool edge from behind, and big soft lamps all round reflected in eyes and hair.
  // The arena draws its own light, so none of this touches it.
  lights(scene, C) {
    const sun = (this.sun = new T.DirectionalLight('#ffe6c8', 2.1)); sun.position.set(C.x + 4.2, 7.4, C.z + 6.4); sun.target.position.set(C.x, 0, C.z); sun.castShadow = true; sun.shadow.mapSize.setScalar(RL.phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 5.2, bottom: -5.2, near: 1, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3; scene.add(sun, sun.target); Paint.U.sun.value.copy(sun.position).sub(sun.target.position).normalize();
    const back = new T.DirectionalLight('#a9c4ff', 1.5); back.position.set(C.x - 4, 5, C.z - 7); back.target.position.set(C.x, 1, C.z); scene.add(back, back.target);
    const room = new T.Scene(), lamp = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){float h=v.y*.5+.5;gl_FragColor=vec4(mix(vec3(.075,.07,.115),vec3(.3,.34,.46),smoothstep(.15,1.,h))+vec3(.16,.1,.07)*pow(max(v.z*.5+.5,0.),2.),1.);}' })));
    lamp('#fff0dc', 5, 7, 6, 6, 7, 9); lamp('#dfe8ff', 2.2, 6, 9, -11, 3, 5); lamp('#cfe0ff', 3, 9, 4, 2, 8, -10); lamp('#ffd9c0', 1, 12, 3, 0, -6, 7);
    // The lamps are baked into a picture on the graphics card. If the card is reset (phones do this when memory runs short) it has to be baked again, or everyone goes dark.
    this.relight = () => { const pm = new T.PMREMGenerator(RL.renderer); scene.environment = pm.fromScene(room, 0.02).texture; pm.dispose(); if (RL.editor?.sc) RL.editor.sc.environment = scene.environment; }; this.relight();
    RL.renderer.domElement.addEventListener('webglcontextrestored', () => { this.relight(); RL.kept = null; });
    this.glowBall = new T.PointLight('#fff', 0, 3.2, 1.6); scene.add(this.glowBall); // the ball lights whoever it passes, a little
  },
  court(me, foe) { this.cm[0].color.set(me).multiplyScalar(1.7); this.cm[1].color.set(foe).multiplyScalar(1.7); U.foe.value.set(foe); this.cols = [me, foe]; },
  // Everything around you takes on the colours of the one you picked, including the buttons.
  tint(k) { const o = k.o; U.a.value.set(o.glow); U.b.value.set(o.glow2); this.court(o.glow, o.glow2); const s = document.documentElement.style; s.setProperty('--acc', o.glow); s.setProperty('--acc2', o.glow2); },
  ripple(x, z, c, amp = 1) { const i = (this.ri = (this.ri + 1) % 6); this.rip[i].set(x, z, U.t.value, amp); this.ripC[i].set(c); },
  sign(text, x, y, z, ry, w, h, bg, fg, to = this.scene) {
    const c = document.createElement('canvas'); c.width = 768; c.height = Math.round((768 * h) / w); const g = c.getContext('2d'); g.font = `800 ${c.height * 0.66}px Tektur, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text.toUpperCase(), 384, c.height * 0.54, 740);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, color: lin(fg).multiplyScalar(1.15), transparent: true, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m;
  },
  // The scoreboard hanging behind the court. Each side is in that player's colour. It is only redrawn when something on it changes.
  board(left, right, [a, b], line, ca, cb) {
    const id = [left, right, a, b, line, ca, cb].join('|'); let P = this.panel;
    if (!P) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 384; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const g = new T.Group(), C = RL.COURT; g.position.set(C.x, 2.05, C.z - 11.5); g.scale.setScalar(0.62); this.scene.add(g);
      const back = new T.Mesh(new T.PlaneGeometry(8.4, 3.3), new T.MeshBasicMaterial({ color: lin('#05060f') })), face = new T.Mesh(new T.PlaneGeometry(8, 3), new T.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true })); face.position.z = 0.02; face.material.color.setScalar(1.05); g.add(back, face);
      const edge = [[0, 1.65, 8.4, 0.05], [0, -1.65, 8.4, 0.05], [-4.2, 0, 0.05, 3.35], [4.2, 0, 0.05, 3.35]].map(([x, y, w, h]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ toneMapped: false })); m.position.set(x, y, 0.03); g.add(m); return m; }); P = this.panel = { c, t, g, edge, id: '' };
    }
    if (P.id === id) return; P.id = id; const g = P.c.getContext('2d'); g.clearRect(0, 0, 1024, 384); g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (s, x, y, size, col, max) => { g.font = `800 ${size}px Tektur, sans-serif`; g.fillStyle = col; g.fillText(s, x, y, max); }; fit(left.toUpperCase(), 230, 62, 52, ca, 380); fit(right.toUpperCase(), 794, 62, 52, cb, 380); fit(a, 230, 196, 210, '#ffffff', 380); fit(b, 794, 196, 210, '#ffffff', 380); g.fillStyle = ca; g.fillRect(90, 304, 280, 8); g.fillStyle = cb; g.fillRect(654, 304, 280, 8); fit(':', 512, 180, 130, '#7f8ab4', 100); fit(line.toUpperCase(), 512, 346, 40, '#cfd8f6', 900); P.t.needsUpdate = true;
    P.edge.forEach((m, i) => m.material.color.set(i === 3 ? cb : ca).lerp(lin(cb), i < 2 ? 0.5 : 0).multiplyScalar(1.2));
  },
  update(dt, time) {
    const home=RL.mode==='title', studio=this.studio;
    if(studio.mesh.visible!==home){
      studio.stage.visible=studio.mesh.visible=home;
      this.matchSet.forEach(m=>m.visible=!home);
    }
    if(home){
      studio.u.aspect.value=RL.w/RL.h;
      studio.u.centre.value=RL.current?.arenaCentre??.5;
      if(!RL.reduced)studio.u.clock.value+=dt;
    }
    U.t.value += dt; if (this.panel) this.panel.g.visible = U.calm.value > 0.02 && RL.mode === 'game'; Paint.U.t.value = U.t.value; this.glowBall.position.copy(U.ball.value); this.glowBall.color.copy(U.ballC.value); this.glowBall.intensity = 0.35; const t = U.t.value, k = (U.calm.value = damp(U.calm.value, RL.mode === 'title' ? 0 : 1, 6, dt)), low = 1 - k * 0.72; quiet.forEach(({ m, c }) => m.color.copy(c).multiplyScalar(low)); this.strips.forEach(({ s, c, o }) => s.material.color.copy(c).multiplyScalar((0.7 + 1.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.8 - o * 0.9), 4)) * low)); this.rocks.forEach(({ m, y, o }) => { m.position.y = y + Math.sin(t * 0.35 + o) * 0.6; m.rotation.y += dt * 0.08; });
  },
};

// ---------- light: draw the scene, the mirror, then let the bright parts bleed ----------
RL.post = {
  mirror: true, flashC: lin('#000'), flashV: 0,
  init(r) {
    this.r = r; this.size = new T.Vector2(); const gl = r.getContext(); this.ok = r.capabilities.isWebGL2 && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); if (!this.ok) return;
    const rt = (s = 0) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: s }); this.main = rt(4); this.ref = rt(); this.ref.texture.minFilter = T.LinearFilter; this.lv = [0, 1, 2].map(() => [rt(), rt()]);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.mc = new T.PerspectiveCamera(); this.flip = new T.Matrix4().makeScale(1, -1, 1); this.turn = new T.Matrix4().makeScale(-1, 1, 1); this.mm = new T.Matrix4();
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
    this.pick = mk({ t: { value: null }, p: { value: new T.Vector2() }, k: { value: 0 } }, 'uniform sampler2D t;uniform vec2 p;uniform float k;varying vec2 v;void main(){vec3 c=(texture2D(t,v+p*vec2(-1,-1)).rgb+texture2D(t,v+p*vec2(1,-1)).rgb+texture2D(t,v+p*vec2(-1,1)).rgb+texture2D(t,v+p).rgb)*.25;c=min(c,vec3(5.));if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.02,1.9,l);}gl_FragColor=vec4(c,1.);}');
    this.blur = mk({ t: { value: null }, p: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+p*1.385).rgb+texture2D(t,v-p*1.385).rgb)*.316;c+=(texture2D(t,v+p*3.231).rgb+texture2D(t,v-p*3.231).rgb)*.0702;gl_FragColor=vec4(c,1.);}');
    this.mix = mk({ pixel: { value: new T.Vector2() }, t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null }, s: { value: 0 }, f: { value: V(0, 0, 0) }, k: U.calm }, `uniform vec2 pixel;uniform sampler2D t,a,b,c;uniform float s,k;uniform vec3 f;varying vec2 v;void main(){vec2 d=v-.5;vec2 o=d*s;vec3 m=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);
      // Local contrast in linear light. Limit detail to the neighbourhood and leave HDR lights alone.
      vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
      vec3 l=texture2D(t,v-dx).rgb,r=texture2D(t,v+dx).rgb;
      vec3 top=texture2D(t,v+dy).rgb,bot=texture2D(t,v-dy).rgb;
      vec3 lo=min(min(l,r),min(top,bot)),hi=max(max(l,r),max(top,bot));
      vec3 detail=m-.25*(l+r+top+bot);
      vec3 gain=${RL.phone ? '.5/(1.+3.*(hi-lo))' : '.24/(1.+4.*(hi-lo))'}; // phones draw fewer dots, so they get more sharpening
      m=clamp(m+gain*detail,min(m,lo),max(m,hi));
      m+=texture2D(a,v).rgb*(.4-.1*k)+texture2D(b,v).rgb*(.32-.16*k)+texture2D(c,v).rgb*(.26-.18*k);m+=f*(.25+dot(d,d));m*=1.-dot(d,d)*.75;m*=.92;m=clamp((m*(2.51*m+.03))/(m*(2.43*m+.59)+.14),0.,1.);gl_FragColor=vec4(m,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/${RL.phone ? '400.' : '200.'}; // a touch of grain, so soft light never steps into rings
      }`);
  },
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); },
  flash(c, v) { if (!RL.reduced) { this.flashC.set(c); this.flashV = v; } },
  render(scene, cam) {
    const r = this.r, W = RL.world, z = r.getDrawingBufferSize(this._z ||= new T.Vector2()); if (!this.ok) return r.render(scene, cam);
    if (!z.equals(this.size)) { this.size.copy(z); this.main.setSize(z.x, z.y); this.ref.setSize(Math.max(2, z.x >> 1), Math.max(2, z.y >> 1)); this.lv.forEach((l, i) => l.forEach((q) => q.setSize(Math.max(2, z.x >> (i + 2)), Math.max(2, z.y >> (i + 2))))); W.floorU.uRes.value.copy(z); }
    const mirror = !RL.phone && RL.mode !== "title" && this.mirror && RL.quality > 0.8;
    if (mirror) { const m = this.mc; cam.updateMatrixWorld(); this.mm.multiplyMatrices(this.flip, cam.matrixWorld).multiply(this.turn); this.mm.decompose(m.position, m.quaternion, m.scale); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse); W.floor.visible = W.sky.visible = false; r.setRenderTarget(this.ref); r.render(scene, m); W.floor.visible = W.sky.visible = true; W.floorU.uM.value = this.ref.texture; }
    W.floorU.uOn.value = mirror ? 1 : 0; r.setRenderTarget(this.main); r.render(scene, cam);
    let src = this.main.texture; this.lv.forEach(([a, b], i) => { const p = this.pick.uniforms; p.t.value = src; p.p.value.set(.25 / a.width, .25 / a.height); p.k.value = i ? 0 : 1; this.pass(this.pick, a); const q = this.blur.uniforms; q.t.value = a.texture; q.p.value.set(1 / a.width, 0); this.pass(this.blur, b); q.t.value = b.texture; q.p.value.set(0, 1 / a.height); this.pass(this.blur, a); src = a.texture; });
    const u = this.mix.uniforms; u.t.value = this.main.texture; u.a.value = this.lv[0][0].texture; u.b.value = this.lv[1][0].texture; u.c.value = this.lv[2][0].texture; u.pixel.value.set(1 / z.x, 1 / z.y); u.s.value = 0.00018 + RL.cam.trauma * 0.012; this.flashV *= 0.86; u.f.value.set(this.flashC.r, this.flashC.g, this.flashC.b).multiplyScalar(this.flashV); this.pass(this.mix, null);
  },
};

// ---------- particles and sound ----------
const fx = RL.fx, fi = fx.init, fd = fx.dust, fs = fx.spark; fx.init = function (s) { fi.call(this, s); this.mesh.material = new T.MeshBasicMaterial({ toneMapped: false }); };
fx.dust = function (x, z, n, p) { const c = RL.world.cols; fd.call(this, x, z, n, p * 0.8, c[z < RL.COURT.z ? 1 : 0]); }; fx.spark = function (x, y, z, n, c) { fs.call(this, x, y, z, n, c === '#fff' || !c ? this.tone || '#fff' : c); };
fx.confetti = function (x, y, z, n = 40) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(1, 4.5); this.add(x, y, z, Math.cos(a) * s, rand(3, 8), Math.sin(a) * s, rand(0.04, 0.075), rand(0.9, 1.7), pick([...RL.world.cols, '#fff']), 9, 1.5); } };
const A = RL.audio;
// The same little music player as the other game, with a darker tune written for this one.
A.tune = { beat: 60 / 84, chords: [[-7, 5, 8, 12], [-7, 5, 8, 15], [-11, 1, 5, 8], [-11, 1, 5, 12], [-4, 3, 8, 12], [-4, 3, 8, 15], [-9, 3, 7, 10], [-12, 4, 7, 10]], notes: ['17 . 20 . 24 . 20 .', '19 . 17 . . . 12 .', '13 . 17 . 20 . 17 .', '24 . . 22 . 20 . .', '20 . 24 . 27 . 24 .', '22 . 20 . . . 15 .', '19 . 22 . 27 . 22 .', '24 . . . 22 . 19 .'].map((b) => b.split(' ').map((n) => (n === '.' ? null : +n))) };
}
