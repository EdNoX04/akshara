import * as THREE from "three";

/*
 * The page itself. One full-screen shader draws the three worlds that
 * everything else stands in: red ochre, milk white and night black. Because the
 * models are drawn straight onto it, nothing ever sits in a box.
 */

const VERT = "varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }";

const NOISE = `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=0.5; } return s; }`;

const FRAG = `
precision highp float;
varying vec2 uv0;
uniform float uWorld;   /* 0 red, 1 white, 2 black */
uniform float uDawn;    /* black turning back to red */
uniform float uTime, uAspect, uMandala, uMoon, uHorizon;
uniform vec2 uCentre;   /* where the light sits */
uniform vec2 uPointer;
uniform float uDrawn;
uniform vec2 uQuiet;    /* how far the drawing is wiped back at the left, and below */
${NOISE}

/*
 * The first world is a wall washed with red ochre (geru in Hindi, kavi in Tamil),
 * drawn on with a finger dipped in rice paste, as thresholds and house walls still are.
 * Every line is a little uneven, and thins out where the finger ran dry.
 */
float gN, gG, gWash;   /* the grain at this point, worked out once for every line */
float paste(float d, float w){
  /* d: distance to the line. The paste is thicker here, thinner there */
  float aa = fwidth(d), k = w*(0.62+0.7*gN);
  return (1.0 - smoothstep(k-aa, k+aa*1.4, d)) * gG;
}
float petal(float r, float a, float n, float r0, float r1){
  float w = 6.2831853 / n;
  float f = abs(mod(a, w) - w*0.5) / (w*0.5);           /* 0 mid-petal, 1 between petals */
  float edge = r0 + (r1-r0) * pow(max(0.0, 1.0 - pow(f, 1.7)), 0.62);
  return r - edge;                                      /* below 0 inside the petal */
}
float petals(float r, float th, float n, float r0, float r1, float turn, float w, float wash){
  float a = th + turn;
  float in0 = smoothstep(r0-0.004, r0+0.004, r);
  float e = petal(r, a, n, r0, r1);
  float line = paste(abs(e), w);
  /* a thin wash inside each petal, wiped on with the side of the hand */
  float inside = smoothstep(0.004, -0.02, e) * wash * gWash;
  return max(line, inside) * in0;
}
float ring(float r, float r0, float w){ return paste(abs(r-r0), w); }
float dots(float r, float th, float n, float r0, float s, float turn){
  float w = 6.2831853/n, a = mod(th+turn, w) - w*0.5;
  return paste(max(0.0, length(vec2(cos(a)*r - r0, sin(a)*r)) - s*0.6), s*0.4);
}

uniform vec3 uDeep, uMid, uGlow;
uniform vec3 uLamp;         /* the visitor's lamp: where, and how bright */
uniform sampler2D uPlaster;
uniform float uRough;
/*
 * Niches cut into the wall for lamps. Each is an opening with a real inside:
 * the back wall is drawn smaller and nearer the middle of the picture, as the
 * eye would see it, and what lies between the two is its ledge and its sides.
 */
uniform int uNiches;
uniform float uDusk;
uniform vec4 uNiche[4];     /* centre, half-width, how brightly its lamp burns */
uniform vec3 uFlame[4];
uniform float uPx;
float arch(vec2 q){
  q.x = abs(q.x);
  float d = q.y > 0.0 ? length(vec2(q.x + 0.35, q.y)) - 1.35 : q.x - 1.0;
  return max(d, -1.05 - q.y);
}
float daub(float d, float w, float aa, float n){ float k = w*(0.62+0.7*n); return (1.0 - smoothstep(k-aa, k+aa*1.4, d)); }
vec3 niches(vec2 p, vec3 col, float grit){
  /* oil burns golden, not red: it lifts the green of the ochre more than its red */
  vec3 fire = vec3(1.08, 0.98, 0.56);
  for (int i = 0; i < 4; i++) {
    if (i >= uNiches) break;
    float hw = uNiche[i].z, lit = uNiche[i].w;
    vec2 q = (p - uNiche[i].xy)/hw, f = (uFlame[i].xy - uNiche[i].xy)/hw;
    vec2 to = q - f;
    float r2 = dot(to, to);
    /* its light on the wall outside */
    col += col * fire * lit * (0.62*exp(-r2*0.42) + 0.17*exp(-r2*0.05)) * (1.0 + grit*1.6) * mix(0.34, 1.0, smoothstep(-2.3, -0.9, q.y));   /* the ledge keeps it from the wall below */
    if (abs(q.x) > 1.8 || q.y > 1.9 || q.y < -1.6) continue;
    float aa = uPx/hw, d0 = arch(q);
    float n = noise(p*31.0);
    vec3 clay = uMid * (0.92 + 0.22*noise(p*64.0) + 0.16*fbm(p*9.0)) * (1.0 + grit);
    /* the back wall, as seen from here */
    vec2 eye = vec2(clamp(-uNiche[i].x*1.1, -0.8, 0.8) + uPointer.x*0.35, 1.15 + uPointer.y*0.3);
    vec2 b = (q - eye*0.22)/0.78;
    float d1 = arch(b);
    vec3 in0;
    if (d1 < 0.0) {
      vec2 t = b - f;
      float glow = lit*2.0/(1.0 + 1.9*dot(t,t));
      /* years of smoke have gone up the same way */
      float soot = exp(-pow((b.x - f.x*0.8)*1.9, 2.0)) * smoothstep(f.y + 0.1, 1.05, b.y) * (0.55 + 0.45*noise(b*vec2(5.0,2.2) + float(i)*7.0));
      float amb = mix(0.40, 0.16, smoothstep(-1.0, 1.1, b.y)) * mix(0.42, 1.0, smoothstep(0.0, -0.42, d1));
      in0 = clay*amb*(1.0 - 0.55*soot) + clay*fire*glow*(1.0 - 0.62*soot)*mix(0.72, 1.0, smoothstep(0.0, -0.3, d1));
    } else {
      float t = clamp(-d0/max(1e-3, -d0 + d1*0.78), 0.0, 1.0);    /* 0 at the front edge, 1 at the back */
      bool ledge = -1.05 - b.y > (b.y > 0.0 ? -1.0 : abs(b.x) - 1.0);
      if (ledge) {
        float under = exp(-pow((q.x + 0.16)/0.46, 2.0) - pow((q.y + 0.93)/0.085, 2.0));
        in0 = clay*mix(1.02, 0.46, t)*(1.0 - 0.72*under) + clay*fire*lit*0.92/(1.0 + 1.5*(q.x-f.x)*(q.x-f.x))*mix(0.55, 1.0, t)*(1.0 - 0.80*under);
      } else {
        vec2 m = b.y > 0.0 ? -normalize(vec2(b.x + sign(b.x)*0.35, b.y)) : vec2(-sign(b.x), 0.0);
        float facing = max(0.0, dot(m, -normalize(to)));
        float amb = mix(0.60, 0.20, t) * mix(1.0, 0.55, smoothstep(0.0, 1.2, b.y));
        in0 = clay*amb + clay*fire*lit*facing*1.30/(1.0 + 0.9*r2);
      }
    }
    in0 = in0/(1.0 + max(vec3(0.0), in0 - 0.62)*0.75);        /* bright plaster does not burn out */
    col = mix(col, in0, smoothstep(aa, -aa, d0));
    /* the lip is worn smooth, and catches the light */
    col *= 1.0 + (0.16 + 0.30*lit)*exp(-pow((d0 - 0.012)/0.022, 2.0));
    /* a line and dots of rice paste round the opening */
    float along = q.y < 0.0 ? q.y + 1.05 : 1.05 + 1.35*atan(q.y, abs(q.x) + 0.35);
    float sp = 0.2347, du = mod(along, sp) - sp*0.5;
    float m0 = daub(abs(d0 - 0.115), 0.020, aa, n) * step(-1.05, q.y);
    m0 = max(m0, daub(max(0.0, length(vec2(du, d0 - 0.245)) - 0.026), 0.020, aa, n) * step(-1.05, q.y));
    m0 = max(m0, daub(abs(q.y + 1.165), 0.020, aa, n) * step(abs(q.x), 1.32));
    vec3 rice = vec3(0.945,0.890,0.795) * (0.80 + grit) + fire*lit*0.10*exp(-r2*0.3);
    col = mix(col, rice, m0*(0.55 + 0.35*n)*0.86);
  }
  return col;
}
vec3 red(vec2 p, vec2 c){
  float d = length((p-c)*vec2(1.0,1.12));
  vec3 col = mix(uGlow, uMid, smoothstep(0.0, 0.70, d));
  col = mix(col, uDeep, smoothstep(0.50, 1.45, d));
  /* the wash: broad strokes of the cloth it was put on with, and pits in the plaster */
  float patch0 = fbm(p*2.1 + 31.0);
  float strokes = fbm(vec2(p.x*1.3 + 0.6*patch0, p.y*5.0) + 9.0);
  float pit = noise(p*190.0);
  col *= 0.86 + 0.20*strokes + 0.16*(patch0-0.35);
  col = mix(col, col*vec3(1.16,1.06,0.98)+0.012, smoothstep(0.52,0.72,patch0)*0.5);
  col *= 0.975 + 0.05*pit;
  /* the plaster stands up a little in the lamp's raking light */
  vec2 toLamp = uLamp.xy - p;
  float away = dot(toLamp, toLamp);
  vec2 slant = toLamp / sqrt(away + 0.10);
  vec2 g = p*1.45;
  float h0 = texture2D(uPlaster, g).r;
  vec2 rise = vec2(texture2D(uPlaster, g+vec2(0.0016,0.0)).r - h0, texture2D(uPlaster, g+vec2(0.0,0.0016)).r - h0);
  float raked = clamp(dot(-rise, slant)*3.0, -0.24, 0.24) * uRough;
  col *= 1.0 + raked*(0.55 + 0.6*uLamp.z*exp(-away*2.2));
  col *= 1.0 + uLamp.z*(0.34*exp(-away*3.4) - 0.17);
  /* the drawing */
  /* on a narrow screen it is drawn smaller, so that whole petals fit */
  vec2 q = (p - c) * mix(1.8, 1.0, smoothstep(0.55, 1.25, uAspect));
  float t = uTime;
  float r = length(q), th = atan(q.y, q.x), m = 0.0;
  if (r < 1.12 && uMandala > 0.01) {
    gN = noise(p*26.0);
    gG = (0.70 + 0.30*gN) * mix(0.55, 1.0, smoothstep(0.16, 0.5, noise(p*150.0) + gN*0.35));
    gWash = smoothstep(0.22, 0.95, noise(p*vec2(8.0,12.0)));
    if (r < 0.54) m = max(max(ring(r, 0.330, 0.0030), petals(r, th, 16.0, 0.345, 0.50, t*0.010, 0.0030, 0.30)),
                          max(petals(r, th, 16.0, 0.345, 0.455, t*0.010 + 0.19635, 0.0024, 0.0), dots(r, th, 32.0, 0.535, 0.0072, t*0.010)));
    else if (r < 0.74) m = max(max(ring(r, 0.566, 0.0022), petals(r, th, 32.0, 0.580, 0.70, -t*0.007, 0.0028, 0.22)),
                          max(dots(r, th, 32.0, 0.535, 0.0072, t*0.010), dots(r, th, 64.0, 0.726, 0.0056, -t*0.007)));
    else m = max(max(ring(r, 0.752, 0.0034), petals(r, th, 48.0, 0.770, 0.905, t*0.005, 0.0026, 0.16)),
                          max(ring(r, 0.935, 0.0022), petals(r, th, 64.0, 0.95, 1.08, -t*0.004, 0.0026, 0.0)));
  }
  /* it is drawn from the middle outward as the page opens */
  float drawn = smoothstep(uDrawn*1.5, uDrawn*1.5-0.16, r);
  float fade = mix(0.16, 1.0, smoothstep(1.10, 0.34, r));
  /* wiped back where the words stand */
  fade *= 1.0 - uQuiet.x*0.86*smoothstep(0.52, 0.30, uv0.x) - uQuiet.y*0.80*smoothstep(0.46, 0.28, uv0.y);
  /* the paste has body: a bright side to the lamp and a thin shadow on the other */
  float lip = dot(vec2(dFdx(m), dFdy(m)), slant);
  vec3 rice = vec3(0.945,0.890,0.795) * (0.90 + 0.34*uLamp.z*exp(-away*3.0) + raked*0.8 - clamp(lip, -0.5, 0.5)*0.30);
  fade *= 1.0 - 0.7*smoothstep(0.915, 0.955, uv0.y);      /* nor behind the menu */
  col = mix(col, rice, clamp(m,0.0,1.0) * 0.62 * fade * drawn * uMandala);
  /* the hall goes dim as the lamps come up, so they are what lights it, and the words beside them stay clear */
  col *= 1.0 - uDusk*vec3(0.32, 0.37, 0.40);
  if (uNiches > 0) col = niches(p, col, raked*0.8);
  return col;
}
vec3 white(vec2 uv){
  float h = smoothstep(uHorizon-0.02, 1.0, uv.y);
  vec3 col = mix(vec3(0.949,0.937,0.918), vec3(0.992,0.988,0.980), h);
  col += 0.012 * (1.0-smoothstep(0.0,0.5,abs(uv.y-uHorizon)));
  return col;
}
vec3 black(vec2 p, vec2 uv){
  vec3 col = mix(vec3(0.030,0.027,0.027), vec3(0.068,0.063,0.062), smoothstep(0.0,1.0,uv.y));
  /* Siva's moon: a thin crescent, with its light on the air around it */
  vec2 mc = vec2(uAspect*0.5 - min(0.15, uAspect*0.17), 0.31);
  float r = min(0.06, uAspect*0.065);
  float a = length(p-mc), b = length(p-mc-vec2(-0.36,0.30)*r);
  float aa = fwidth(a)*1.2;
  float cres = (1.0-smoothstep(r-aa,r+aa,a)) * smoothstep(r*0.93-aa*1.5, r*0.93+aa*1.5, b);
  float halo = exp(-a*a*14.0)*0.13 + exp(-a*4.2)*0.07;
  col += vec3(0.80,0.77,0.72)*halo*uMoon;
  /* its dark side just shows, and the lit side has seas */
  vec2 mq = (p-mc)/r;
  float disc = 1.0-smoothstep(r-aa,r+aa,a);
  float sea = fbm(mq*2.3+4.0);
  col += vec3(0.052,0.049,0.047) * disc * (0.6+0.8*sea) * uMoon;
  vec3 lit = mix(vec3(0.74,0.72,0.67), vec3(0.975,0.965,0.93), smoothstep(0.30,0.62,sea));
  lit *= mix(0.55, 1.0, smoothstep(r*0.93, r*1.22, b));
  col = mix(col, lit, cres*uMoon);
  /* ash on the air */
  float s = fbm(vec2(p.x*1.6+uTime*0.012, p.y*2.6-uTime*0.02));
  col += vec3(0.092,0.086,0.082) * smoothstep(0.42,0.85,s) * smoothstep(0.62,-0.1,uv.y);
  return col;
}
void main(){
  vec2 p = (uv0-0.5)*vec2(uAspect,1.0);
  vec2 c = (uCentre-0.5)*vec2(uAspect,1.0) + uPointer*vec2(0.012,0.010);
  vec3 col = uWorld < 0.5 ? red(p,c) : uWorld < 1.5 ? white(uv0) : black(p, uv0);
  if (uWorld > 1.5 && uDawn > 0.0) {
    /* first light comes up from below */
    float line = uDawn*1.9 - 0.45;
    float k = smoothstep(line+0.45, line-0.45, uv0.y + 0.10*(fbm(p*2.0+3.0)-0.5));
    vec3 ember = vec3(0.90,0.46,0.22);
    col = mix(col, red(p,c), k);
    col += ember * 0.35 * k*(1.0-k)*4.0*(1.0-uDawn*0.7);
  }
  col += (hash(gl_FragCoord.xy + fract(uTime)*61.0)-0.5) / 160.0;   /* no banding */
  gl_FragColor = vec4(col, 1.0);
}`;

const VEIL = `
precision highp float;
varying vec2 uv0;
uniform float uAspect, uCover, uInk, uDrop;
uniform vec3 uColor;
${NOISE}
void main(){
  float a = uCover;
  if (uInk > 0.5) {
    /* night soaks up through the white, the way ink climbs paper */
    vec2 p = (uv0-vec2(0.5,0.0))*vec2(uAspect,1.0);
    float n = fbm(p*3.2)*0.55 + fbm(p*11.0)*0.20;
    float front = uCover*2.35 - 0.45;
    float d = length(p*vec2(0.62,1.0)) + (n-0.38)*0.75;
    a = smoothstep(front+0.10, front-0.16, d);
  }
  vec3 c = uColor;
  if (uInk < 0.5) {
    /* the phone's cream page becomes milk: a drop falls in it, and the rings go out */
    vec2 p = (uv0-vec2(0.5,0.46))*vec2(uAspect,1.0);
    float d = length(p*vec2(1.0,1.55)), run = uDrop*1.9;
    float ring = sin((d - run)*34.0) * smoothstep(run + 0.05, run - 0.10, d) * smoothstep(run - 0.95, run - 0.12, d);
    float slope = ring * clamp(p.y/max(d,0.05)*0.8 - p.x/max(d,0.05)*0.5, -1.0, 1.0) * exp(-d*0.9);
    c = mix(c, vec3(0.972,0.962,0.944), smoothstep(0.0, 0.6, uDrop));
    c += slope*vec3(0.060,0.066,0.074) - abs(ring)*vec3(0.012,0.016,0.022);
    c += 0.05*exp(-d*d*160.0)*(1.0-uDrop)*vec3(-0.6,-0.8,-1.0);
  }
  gl_FragColor = vec4(c, a);
}`;

/** Red ochre: a pigment, not a signal colour. Also used by the page's own styles. */
export const EARTH = { deep: [0.182, 0.100, 0.064], mid: [0.424, 0.224, 0.141], glow: [0.635, 0.380, 0.243] } as const;

export class Backdrop {
  scene = new THREE.Scene();
  veilScene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  u = {
    uWorld: { value: 0 },
    uDawn: { value: 0 },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uMandala: { value: 1 },
    uMoon: { value: 0 },
    uDrawn: { value: 1 },
    uQuiet: { value: new THREE.Vector2() },
    uDeep: { value: new THREE.Vector3(...EARTH.deep) },
    uMid: { value: new THREE.Vector3(...EARTH.mid) },
    uGlow: { value: new THREE.Vector3(...EARTH.glow) },
    uHorizon: { value: 0.5 },
    uCentre: { value: new THREE.Vector2(0.5, 0.6) },
    uPointer: { value: new THREE.Vector2() },
    uLamp: { value: new THREE.Vector3(-0.4, 0.45, 0) },
    uPlaster: { value: null as THREE.Texture | null },
    uRough: { value: 0 },
    uNiches: { value: 0 },
    uDusk: { value: 0 },
    uNiche: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    uFlame: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uPx: { value: 0.001 },
  };
  veil = {
    uAspect: this.u.uAspect,
    uCover: { value: 0 },
    uInk: { value: 0 },
    uDrop: { value: 0 },
    uColor: { value: new THREE.Vector3(1, 1, 1) },
  };
  constructor() {
    new THREE.TextureLoader().load("/textures/wall.webp", (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.NoColorSpace;
      this.u.uPlaster.value = t;
      this.u.uRough.value = 1;
    });
    const tri = new THREE.BufferGeometry();
    tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    tri.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    const m = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false }));
    m.frustumCulled = false;
    this.scene.add(m);
    const v = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: this.veil, vertexShader: VERT, fragmentShader: VEIL, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
    v.frustumCulled = false;
    this.veilScene.add(v);
  }
}
