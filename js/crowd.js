{
  const T = THREE;
  let uniforms;
  RL.crowd = {
    build({ x, z, phone }) {
      let seed = 73401;
      const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const group = new T.Group(), geo = new T.PlaneGeometry(1, 1);
      group.position.set(x, 0, z);
      group.layers.set(1);

      // Same angular divisions as the amber stair lights in stadium.js.
      const seats = [], traits = [], arc = Math.PI / 9;
      for (let i = 0; i < 22; i++) {
        const upper = i >= 8;
        const r = (upper ? 24.5 + (i - 8) * .75 : 17 + i * .8) + .39;
        const y = upper ? 6.8 + (i - 8) * .62 : 1.4 + i * .5;
        const n = Math.floor(.9 * arc * r / (phone ? .59 : .54));
        for (let section = 0; section < 18; section++) {
          const offset = (rand() - .5) * .32;
          for (let j = 0; j < n; j++) {
            if (rand() < .055) continue;
            const a = arc * (section + .05 + .9 * (j + .5 + offset + .15 * (rand() - .5)) / n);
            const d = r + .13 * (rand() - .5);
            const m = new T.Matrix4().makeRotationY(Math.PI + Math.atan2(.9 * Math.sin(a), Math.cos(a)));
            m.scale(new T.Vector3(.65 + rand() * .09, 1.19 + rand() * .25, 1));
            seats.push(m.setPosition(d * Math.sin(a), y + .04, .9 * d * Math.cos(a)));
            traits.push(rand(), rand(), rand(), rand());
          }
        }
      }
      geo.setAttribute('traits', new T.InstancedBufferAttribute(new Float32Array(traits), 4));
      uniforms = {
        clockTime: { value: 0 }, excitement: { value: 0 },
        nearCol: { value: new T.Color(0x00e5ff) }, farCol: { value: new T.Color(0x1f6bff) }
      };
      const mat = new T.ShaderMaterial({
        uniforms, alphaToCoverage: true,
        vertexShader: `
          attribute vec4 traits;
          uniform float clockTime, excitement;
          uniform vec3 nearCol, farCol;
          varying float lit, snap;
          varying vec4 fan;
          varying vec3 shirt;
          varying vec2 p;
          varying float dim;
          void main(){
            dim=instanceMatrix[3].y>6.?0.39:0.54; // the house lights are down: the top tier is darker
            float hy=instanceMatrix[3].y; lit=exp(-(hy>6.?hy-6.8:hy-1.4)*.9); // the front rows catch light from the boards below them
            snap=step(.994,fract(sin(dot(traits.xy,vec2(127.1,311.7))+floor(clockTime*7.+traits.z*7.)*1.37)*43758.5453))*smoothstep(.55,.9,excitement); // cameras go off when a point is won
            float phase=traits.x*6.28318;
            float wave=sin(clockTime*5.6+instanceMatrix[3].x*.32+phase*.6);
            float lift=excitement*(.5+.5*wave)*(.045+.12*traits.y);
            vec3 q=vec3(position.x,uv.y,0.);
            q.x+=uv.y*(.024+.038*excitement)*sin(clockTime*(1.3+traits.z)+phase);
            q.y*=1.+lift+.009*sin(clockTime*2.+phase);
            gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(q,1.);
            p=vec2(position.x*.7,uv.y*1.34);
            fan=vec4(traits.xyz,smoothstep(.73,1.,traits.w+.21*excitement));
            // mostly blues, some white and gold, and a few in each side's colour
            float h=fract(traits.x*7.31+traits.z*3.7);
            shirt=h<.30?vec3(.020,.045,.11):h<.50?vec3(.012,.022,.05):h<.64?vec3(.035,.085,.17):h<.74?vec3(.10,.11,.13):h<.82?vec3(.13,.075,.02):h<.91?nearCol*.13:farCol*.13;
            shirt*=.85+.3*traits.z;
          }`,
        fragmentShader: `
          varying vec4 fan;
          varying vec3 shirt;
          varying vec2 p;
          varying float dim, lit, snap;
          void main(){
            float x=abs(p.x);
            float shoulder=length(vec2(max(x-.094,0.),max(p.y-.65,0.)))-.124;
            vec2 h=(p-vec2(.026*(fan.x-.5),.91))*vec2(1.1,.93);
            float head=length(h)-(.119+.018*fan.z);
            float arm=length(vec2(x-.209-.068*(p.y-.64),max(p.y-.63-.59*fan.w,0.)))-.047;
            float edge=min(head,min(shoulder,arm));
            float aa=max(.002,fwidth(edge)*.65);
            float coverage=1.-smoothstep(-aa,aa,edge);
            if(coverage<.23) discard;
            vec3 skin=mix(vec3(.050,.026,.018),vec3(.17,.095,.062),fan.y);
            vec3 c=shirt*(.55+.55*smoothstep(.15,.85,p.y));
            if(fan.x<.26 && abs(p.y-.68)<.033) c+=vec3(.015,.022,.028);
            if(arm<shoulder && p.y>.75) c=skin*.78;
            if(head<min(arm,shoulder)){
              float hair=smoothstep(.014,.052,h.y+.55*abs(h.x)+.034*sin(fan.z*31.));
              c=mix(skin*(1.-2.3*abs(h.x)),fan.z>.84?shirt:vec3(.012,.010,.012),hair);
            }
            c+=vec3(.004,.010,.017)*smoothstep(-.058,0.,edge);
            c=mix(vec3(dot(c,vec3(.3,.5,.2)))*vec3(.55,.85,1.45),c,.62)*dim; // the same blue house light as the hall
            c+=vec3(.0,.016,.031)*lit*(.35+.65*smoothstep(.95,.2,p.y))*(.4+.6*smoothstep(-.07,0.,edge));
            c+=vec3(1.3,1.45,1.6)*snap*smoothstep(.11,.0,length(p-vec2(.0,.78)));
            if(fan.z<.018) c=mix(c,vec3(.64,.82,.94),1.-smoothstep(.015,.057,length(p-vec2(.098,.625))));
            gl_FragColor=vec4(c,coverage);
          }`
      });
      const mesh = new T.InstancedMesh(geo, mat, seats.length);
      seats.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.layers.set(1);
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      group.add(mesh);
      return group;
    },
    update(dt, time, { energy, cols }) {
      if (!uniforms) return;
      uniforms.clockTime.value = time;
      uniforms.excitement.value = energy;
      if (cols) {
        uniforms.nearCol.value.set(cols[0]);
        uniforms.farCol.value.set(cols[1]);
      }
    }
  };
}
