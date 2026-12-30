// The glass figure on the stage: a ray-marched body that fills with liquid in the verdict's colour.
// Plain WebGL 1, no libraries. It is a picture only; it never measures anything.

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime, uYaw, uLift, uLevel, uThick, uWave, uSpark, uScan, uScanY, uBreath, uDrift;
uniform vec3 uLiquid;

float hash1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
vec3 hash3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}

float body(vec3 p){
  float br=1.+uBreath*.014*sin(uTime*1.3);
  float s=p.x<0.?-1.:1.;
  vec3 q=vec3(abs(p.x),p.y,p.z);
  float sw=.035*sin(uTime*.9)*uBreath;
  float d=sdEll(p-vec3(0.,.80,.005),vec3(.128,.155,.14));
  d=smin(d,sdCap(p,vec3(0.,.57,0.),vec3(0.,.69,.01),.052),.045);
  float t=sdEll(p-vec3(0.,.37,0.),vec3(.205*br,.19,.118*br));
  t=smin(t,sdEll(p-vec3(0.,.14,0.),vec3(.152,.17,.10)),.09);
  d=smin(d,t,.06);
  d=smin(d,sdEll(p-vec3(0.,-.04,0.),vec3(.168,.12,.105)),.07);
  vec3 sh=vec3(.205,.47,0.),el=vec3(.285,.205,.015+sw*s),wr=vec3(.315,-.05,.055+sw*s*1.6);
  d=smin(d,sdCap(q,sh,el,.054),.05);
  d=smin(d,sdCap(q,el,wr,.044),.03);
  d=smin(d,sdEll(q-(wr+vec3(.006,-.055,.012)),vec3(.034,.058,.03)),.03);
  vec3 hip=vec3(.088,-.08,0.),kn=vec3(.104,-.5,.016),an=vec3(.108,-.9,0.);
  d=smin(d,sdCap(q,hip,kn,.079),.05);
  d=smin(d,sdCap(q,kn,an,.057),.03);
  d=smin(d,sdCap(q,an+vec3(0.,-.045,-.012),an+vec3(0.,-.062,.095),.038),.03);
  return d;
}
vec3 normal(vec3 p){
  vec2 e=vec2(.0016,-.0016);
  return normalize(e.xyy*body(p+e.xyy)+e.yyx*body(p+e.yyx)+e.yxy*body(p+e.yxy)+e.xxx*body(p+e.xxx));
}
float surf(vec3 q,float ys){
  return ys+uWave*(.03*sin(q.x*9.+uTime*2.2)+.02*sin(q.z*12.-uTime*1.6)+.012*sin((q.x+q.z)*21.+uTime*3.1));
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float dist=3.3;
  vec3 ta=vec3(0.,-.02-uLift,0.);
  vec3 ro=vec3(sin(uYaw)*dist,.32,cos(uYaw)*dist);
  vec3 ww=normalize(ta-ro),uu=normalize(cross(ww,vec3(0.,1.,0.))),vv=cross(uu,ww);
  vec3 rd=normalize(uv.x*uu+uv.y*vv+1.5*ww);
  vec4 col=vec4(0.);
  float ys=mix(-1.,.97,uLevel);

  float b=dot(ro,rd),c=dot(ro,ro)-1.2*1.2,h=b*b-c,t=0.;
  bool hit=false;
  if(h>0.){
    t=max(-b-sqrt(h),0.);float tmax=-b+sqrt(h);
    for(int i=0;i<80;i++){float d=body(ro+rd*t);if(d<.0015){hit=true;break;}t+=d;if(t>tmax)break;}
  }
  if(rd.y<0.){
    float tf=(-1.005-ro.y)/rd.y;
    if(!hit||tf<t){
      vec3 pf=ro+rd*tf;float r=length(pf.xz*vec2(1.,1.7));
      float a=.34*exp(-r*r*10.);
      float glow=uLevel*exp(-r*r*16.)*.35;
      col=vec4(uLiquid*glow,a+glow*.5);
    }
  }
  if(hit){
    vec3 p=ro+rd*t;vec3 n=normal(p);
    float fres=pow(1.-max(dot(n,-rd),0.),2.4);
    float spec=pow(max(dot(reflect(rd,n),normalize(vec3(-.55,.75,.6))),0.),56.);
    float spec2=pow(max(dot(reflect(rd,n),normalize(vec3(.8,.15,.4))),0.),18.);
    vec3 rr=refract(rd,n,.76);
    float liq=0.,gl=0.,men=0.,spk=0.,scan=0.;
    vec3 q=p+rr*.004;
    for(int i=0;i<26;i++){
      q+=rr*.026;
      if(body(q)>.004)break;
      gl+=1.;
      float s=surf(q,ys);
      if(q.y<s){
        liq+=1.;
        vec3 g=q*vec3(15.,10.,15.)+vec3(0.,-uTime*uDrift,0.);
        vec3 id=floor(g);vec3 f=fract(g)-.5;
        vec3 o=hash3(id)-.5;
        spk+=smoothstep(.13,0.,length(f-o*.55))*step(.6,hash1(id));
      }
      men+=exp(-abs(q.y-s)*150.);
      scan+=exp(-abs(q.y-uScanY)*80.);
    }
    liq*=.026;gl*=.026;
    float la=(1.-exp(-liq*uThick))*step(.001,uLevel);
    vec3 glass=vec3(.74,.88,1.);
    float ga=.09+.72*fres+.12*gl;
    vec3 col3=glass*ga*.5;
    vec3 lc=uLiquid*(.62+.3*fres+.18*n.y)+vec3(1.)*spk*uSpark*.5;
    col3=col3*(1.-la)+lc*la;
    float a=ga*(1.-la)+la;
    col3+=mix(vec3(1.),uLiquid,.3)*min(men*.3,1.)*.55*step(.01,uLevel)*step(uLevel,.995);
    col3+=vec3(.5,.95,1.)*min(scan*.22,1.)*uScan;
    col3+=glass*fres*.42+vec3(1.)*(spec*1.1+spec2*.3);
    col=vec4(col3,max(a,max(col3.r,max(col3.g,col3.b))));
  }
  if(uScan>0.){
    float sy=(uScanY+.02+uLift)*1.5/3.3;
    float l=exp(-abs(uv.y-sy)*260.)*uScan*.5*(1.-smoothstep(.15,.75,abs(uv.x)));
    col.rgb+=vec3(.5,.95,1.)*l;col.a=max(col.a,l);
  }
  gl_FragColor=vec4(min(col.rgb,vec3(1.)),clamp(col.a,0.,1.));
}`;

// Liquid looks for each verdict. Colours are linear-ish RGB for the shader.
const LOOKS = {
  idle: { level: 0.2, color: [0.55, 0.82, 0.98], thick: 2.2, wave: 1, spark: 0.35, scan: 0, drift: 0.8 },
  scan: { level: 0.2, color: [0.55, 0.82, 0.98], thick: 2.2, wave: 1, spark: 0.35, scan: 1, drift: 0.8 },
  matches: { level: 0.86, color: [0.17, 0.83, 0.65], thick: 5, wave: 0.7, spark: 1, scan: 0, drift: 0.8 },
  // Sugary drink: a thick syrup that stays low, with sugar specks sinking.
  does_not_match: { level: 0.4, color: [0.56, 0.33, 0.96], thick: 11, wave: 0.25, spark: 2, scan: 0, drift: -0.35 },
  // Unsure: half full and never quite still.
  cannot_tell: { level: 0.55, color: [1.0, 0.74, 0.2], thick: 10, wave: 1.7, spark: 0.2, scan: 0, drift: 0.3 },
};

export function createFigure(canvas, { manual = false, sharp = 1.25 } = {}) {
  const host = canvas.parentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
  const look = { ...LOOKS.idle, color: [...LOOKS.idle.color] };
  const cur = { ...look, color: [...look.color] };
  let mode = 'idle', lookName = 'idle';
  const top = Math.min(devicePixelRatio || 1, sharp);
  let time = 0, last = 0, raf = 0, visible = true, scale = top, slow = 0, frames = 0, quiet = 0;
  let yawTarget = 0, pointer = 0, settled = false, lift = 0.22;

  let draw = gl ? setupGL(gl) : setup2D(canvas.getContext('2d'));
  // A canvas that held WebGL cannot give a 2D context, so the fallback swaps in a fresh one.
  function flat() {
    const next = canvas.cloneNode();
    canvas.replaceWith(next);
    canvas = next;
    draw = setup2D(canvas.getContext('2d'));
    settled = false;
    kick();
  }
  if (gl && !draw) setTimeout(flat);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); flat(); });

  function setupGL(g) {
    const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; };
    const prog = g.createProgram();
    g.attachShader(prog, sh(g.VERTEX_SHADER, VS));
    g.attachShader(prog, sh(g.FRAGMENT_SHADER, FS));
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) { console.warn(g.getProgramInfoLog(prog)); return null; }
    g.useProgram(prog);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, 'p');
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const u = {};
    for (const n of ['uRes', 'uTime', 'uYaw', 'uLift', 'uLevel', 'uThick', 'uWave', 'uSpark', 'uScan', 'uScanY', 'uBreath', 'uDrift', 'uLiquid']) u[n] = g.getUniformLocation(prog, n);
    return (yaw, scanY, breath) => {
      g.viewport(0, 0, canvas.width, canvas.height);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      g.uniform2f(u.uRes, canvas.width, canvas.height);
      g.uniform1f(u.uTime, time);
      g.uniform1f(u.uYaw, yaw);
      g.uniform1f(u.uLift, lift);
      g.uniform1f(u.uLevel, cur.level);
      g.uniform1f(u.uThick, cur.thick);
      g.uniform1f(u.uWave, cur.wave);
      g.uniform1f(u.uSpark, cur.spark);
      g.uniform1f(u.uScan, cur.scan);
      g.uniform1f(u.uScanY, scanY);
      g.uniform1f(u.uBreath, breath);
      g.uniform1f(u.uDrift, cur.drift);
      g.uniform3fv(u.uLiquid, cur.color);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
  }

  // Flat fallback where WebGL is missing: the same silhouette, drawn front-on.
  function setup2D(c) {
    if (!c) return () => {};
    const parts = [[0, 0.8, 0.13, 0.155], [0, 0.37, 0.205, 0.19], [0, 0.14, 0.152, 0.17], [0, -0.04, 0.168, 0.12]];
    const limbs = [[0.205, 0.47, 0.285, 0.205, 0.054], [0.285, 0.205, 0.315, -0.05, 0.044], [0.088, -0.08, 0.104, -0.5, 0.079], [0.104, -0.5, 0.108, -0.95, 0.057], [0, 0.57, 0, 0.69, 0.052]];
    const mask = document.createElement('canvas');
    return () => {
      const w = canvas.width, h = canvas.height, k = h / 2.25, cx = w / 2, cy = h * 0.47;
      const X = (x) => cx + x * k, Y = (y) => cy - y * k;
      mask.width = w; mask.height = h;
      const m = mask.getContext('2d');
      m.fillStyle = m.strokeStyle = '#000';
      m.lineCap = 'round';
      for (const [x, y, rx, ry] of parts) { m.beginPath(); m.ellipse(X(x), Y(y), rx * k, ry * k, 0, 0, Math.PI * 2); m.fill(); }
      for (const sx of [1, -1]) for (const [x1, y1, x2, y2, r] of limbs) {
        m.lineWidth = r * 2 * k; m.beginPath(); m.moveTo(X(x1 * sx), Y(y1)); m.lineTo(X(x2 * sx), Y(y2)); m.stroke();
      }
      m.globalCompositeOperation = 'source-in';
      m.fillStyle = 'rgba(190,225,255,0.22)'; m.fillRect(0, 0, w, h);
      const [r, g, b] = cur.color.map((v) => Math.round(v * 255));
      m.fillStyle = `rgb(${r},${g},${b})`; m.fillRect(0, Y(-1 + 1.97 * cur.level), w, h);
      m.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, w, h);
      c.drawImage(mask, 0, 0);
    };
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * scale)), h = Math.max(1, Math.round(r.height * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function step(dt) {
    const still = reduce.matches;
    if (!still) time += dt;
    const ease = (k) => 1 - Math.exp(-dt * k);
    const kLevel = still ? 40 : mode === 'result' ? 1.7 : 3;
    cur.level += (look.level + (lookName === 'cannot_tell' && !still ? 0.05 * Math.sin(time * 1.1) : 0) - cur.level) * ease(kLevel);
    for (const key of ['thick', 'wave', 'spark', 'scan', 'drift']) cur[key] += (look[key] - cur[key]) * ease(still ? 40 : 3);
    for (let i = 0; i < 3; i++) cur.color[i] += (look.color[i] - cur.color[i]) * ease(still ? 40 : 2.6);
    yawTarget = still ? 0.32 : (mode === 'result' ? 0.3 + 0.12 * Math.sin(time * 0.25) : 0.5 * Math.sin(time * 0.33)) + pointer;
    const scanY = -1 + 1.97 * (0.5 + 0.5 * Math.sin(time * 1.7));
    draw?.(yawTarget, scanY, still ? 0 : 1);
    const moving = Math.abs(look.level + (lookName === 'cannot_tell' && !still ? 0.05 * Math.sin(time * 1.1) : 0) - cur.level) > 0.02;
    quiet = moving ? 0 : quiet + dt;
    // Rest after a while on screen; any change, touch or resize wakes it again.
    settled = (still && !moving) || quiet > 9;
  }

  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    if (last && now - last < 31) { raf = requestAnimationFrame(loop); return; } // about 30 fps is plenty for liquid
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 30;
    last = now;
    resize();
    step(dt);
    // Drop resolution on slow phones; the glass reads fine soft.
    // Adapt resolution to the phone: down when frames are slow, back up when they are quick.
    // Frames during a screen change don't count; the browser is busy with the transition.
    if (!document.documentElement.classList.contains('moving') && ++frames > 20) {
      if (dt > 0.05 && scale > 0.75) { if (++slow > 12) { scale = Math.max(0.75, scale * 0.85); slow = 0; frames = 0; } }
      else if (dt < 0.036 && scale < top) { if (--slow < -45) { scale = Math.min(top, scale * 1.15); slow = 0; frames = 0; } }
    }
    if (!settled) raf = requestAnimationFrame(loop);
  }
  const kick = () => { quiet = Math.min(quiet, 6); if (!raf && !manual) { last = 0; raf = requestAnimationFrame(loop); } };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  reduce.addEventListener?.('change', () => { settled = false; kick(); });
  const ro = new ResizeObserver(() => { settled = false; kick(); });
  ro.observe(host);
  ro.observe(canvas);
  host.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer = ((e.clientX - r.left) / r.width - 0.5) * 0.8;
    kick();
  });
  host.addEventListener('pointerleave', () => { pointer = 0; });

  const api = {
    // mode: 'idle' | 'scan' | 'result'; verdict when mode is 'result'.
    set(nextMode, verdict, opts = {}) {
      const name = nextMode === 'result' ? (LOOKS[verdict] ? verdict : 'cannot_tell') : (LOOKS[nextMode] ? nextMode : 'idle');
      const next = LOOKS[name];
      if (nextMode === 'result' && (mode !== 'result' || lookName !== name) && opts.refill !== false) cur.level = 0.02; // drain, then fill
      mode = nextMode;
      lookName = name;
      Object.assign(look, next);
      look.color = next.color;
      lift = opts.lift ?? lift;
      settled = false;
      quiet = 0;
      kick();
    },
    lift(v) { lift = v; settled = false; kick(); },
    // For frame-exact captures: advance the clock by hand.
    tick(dt = 1 / 30) { resize(); step(dt); },
    get webgl() { return Boolean(gl && draw); },
  };
  kick();
  return api;
}
