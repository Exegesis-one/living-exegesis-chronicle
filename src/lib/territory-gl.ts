import type { Territory } from './native-territory';
import { terrainCameraRig, tiledTerrainHeight, tileHeight, sceneryBlocksGround, type TerrainCamera } from './terrain-focus';
import { FULL_REVEAL, WALK, type Reveal } from './territory-motion';
// A territory drawn as a real 3D mesh on the graphics card (WebGL): one vertex per fine tile, smooth normals, the sun's shadows baked in, water as a plane, grain and haze in the shader.
// Pure drawing: it reads the territory (native-territory.ts) and adds no facts. Returns null where the browser has no WebGL, and the caller falls back to the CPU view.
export const ZV = 34; // height exaggeration: one unit of height is this many tiles
export interface Cam extends TerrainCamera {}
export interface View { project: (x: number, y: number, z: number) => [number, number, number] | null; visible: (x: number, z: number) => boolean; navigable:(x:number,z:number)=>boolean; eyeDist: number; eyeHeight:number; groundHeight:number }
type RGB = [number, number, number];

/** Base colour per tile (alpha = how much of the sun reaches it). Lighting from the slope is done on the card; shadow from higher ground toward the sun is found here, once. */
export function shadeTerritory(t: Territory, COL: Record<string, RGB>): Uint8Array {
  const n = t.n, h = t.height, out = new Uint8Array(n * n * 4), sh = new Float32Array(n * n);
  const sx = -0.62, sy = -0.5, sl = Math.hypot(sx, sy), dx = sx / sl, dy = sy / sl; // the sun is toward the north-west
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i; let s = 1; const rh = h[k]! * ZV;
    if (!t.sea[k]) for (let q = 1; q <= 56; q++) { const xx = Math.round(i + dx * q), yy = Math.round(j + dy * q); if (xx < 0 || yy < 0 || xx >= n || yy >= n) break; if (h[yy * n + xx]! * ZV > rh + q * 0.7) { s = 0; break; } }
    sh[k] = s;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { // a soft edge to the shadow
    const k = j * n + i; let a = 0, c = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const x = i + u, y = j + v; if (x < 0 || y < 0 || x >= n || y >= n) continue; a += sh[y * n + x]!; c++; }
    const base = t.covers[t.cover[k]!] ?? 'rock', col = COL[base] ?? [90, 90, 90];
    const x=t.x0+(i+.5)/t.S,y=t.y0+(j+.5)/t.S;
    const gr=.94+.045*Math.sin(x*7.1+y*2.3)+.035*Math.sin(y*11.3-x*3.7);
    // Blend only actual neighbouring cover; retain geological boundaries in
    // the data while removing grid-shaped colour steps in its illustration.
    const blended:RGB=[0,0,0];let weight=0;
    const r=Math.min(10,Math.max(1,Math.round(t.S*.15)));
    for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++) {
      const xx=Math.max(0,Math.min(n-1,i+u*r)),yy=Math.max(0,Math.min(n-1,j+v*r)),q=yy*n+xx;
      if(Boolean(t.sea[q])!==Boolean(t.sea[k]))continue;
      const c=COL[t.covers[t.cover[q]??0]??'rock']??col,w=u===0&&v===0?4:1;
      blended[0]+=c[0]*w;blended[1]+=c[1]*w;blended[2]+=c[2]*w;weight+=w;
    }
    let c3: RGB = [blended[0]/weight*gr,blended[1]/weight*gr,blended[2]/weight*gr];
    if (t.sea[k]) { const d = Math.max(0, Math.min(1, (t.seaLevel - h[k]!) * 5)); c3 = [168 - 90 * d, 150 - 60 * d, 112 - 24 * d]; } // the sea floor, seen through the water
    else if (t.river[k] || !Number.isNaN(t.water[k]!)) c3 = [112 * gr, 102 * gr, 84 * gr]; // the bed of a river or pool: gravel, seen through the water
    else if (t.cliff[k] || base==='rock') {
      const layer=t.layers?.[t.strata?.[k]??0]??'bedrock';
      const material=layer==='ash'?COL['barrens']:layer==='sand'?COL['desert']:layer==='clay'?COL['steppe']:COL['rock'];
      const rock=material??col,band=.84+.09*Math.sin((h[k]??0)*340+x*.4+y*.3);
      c3=[rock[0]*band*gr,rock[1]*band*gr,rock[2]*band*gr];
    }
    out[k * 4] = Math.min(255, c3[0]); out[k * 4 + 1] = Math.min(255, c3[1]); out[k * 4 + 2] = Math.min(255, c3[2]); out[k * 4 + 3] = Math.round(255 * (0.35 + 0.65 * a / c));
  }
  return out;
}

const VS = `attribute vec3 p; attribute vec3 nr; attribute vec4 c; attribute vec4 mv; uniform mat4 vp; uniform vec3 eye; uniform float ol; uniform float tm; uniform vec4 rv; uniform float rs; uniform float seaY; varying vec3 vc; varying float vs; varying vec3 vn; varying vec3 vw; varying float vd;
vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
void main(){ vec3 q=p; vec3 nn=nr; float k=floor(mv.w+0.001), ph=fract(mv.w)*6.2832;
  // reveal: each kind of thing grows from its own anchor as the opening reaches it (1 = fully shown)
  float g=k>0.5&&k<1.5?rv.z:(k>1.5&&k<2.5?rv.w:(k>2.5&&k<5.5?rs:1.0)); if(g<0.999){ q=mv.xyz+(q-mv.xyz)*g; }
  if(k>0.5&&k<1.5){ float h=max(0.0,q.y-mv.y); float sw=(sin(tm*1.4+ph+mv.x*0.07)+0.4*sin(tm*3.1+ph*1.7))*0.018*h*h/(h+3.0); q.x+=sw; q.z+=sw*0.6; }
  else if(k>1.5&&k<4.5){ // walking things: legs stride in alternation along the way they are going, the body rises on each step, and the whole amble follows an arc beside where they stand
    float beast=k<2.5?1.0:0.0, R=beast>0.5?3.2:1.6, sp=beast>0.5?0.32:0.18, work=k>3.5?1.0:0.0; float sweep=sin(tm*sp+ph); float a=work>0.5?0.0:sweep*1.1; vec2 c0=mv.xz+rot(vec2(R,0.0),ph);
    float leg=beast>0.5?${WALK.beast.leg.toFixed(3)}:${WALK.person.leg.toFixed(3)}, stride=beast>0.5?${WALK.beast.stride.toFixed(3)}:${WALK.person.stride.toFixed(3)}, cad=beast>0.5?${WALK.beast.cadence.toFixed(3)}:${WALK.person.cadence.toFixed(3)};
    vec2 rad=mv.xz-c0; vec2 dir=normalize(vec2(-rad.y,rad.x)+vec2(1e-4,0.0))*(cos(tm*sp+ph)>=0.0?1.0:-1.0); vec2 side=vec2(-dir.y,dir.x);
    float h=max(0.0,q.y-mv.y), f=max(0.0,1.0-h/leg), sgn=dot(q.xz-mv.xz,side)>=0.0?1.0:-1.0; float moving=work>0.5?0.0:abs(cos(tm*sp+ph));
    q.xz+=dir*sin(tm*cad+ph+(sgn>0.0?0.0:3.14159))*stride*f*moving; q.y+=max(0.0,sin(tm*cad+ph+(sgn>0.0?0.0:3.14159)))*0.12*f*moving;
    q.xz=c0+rot(q.xz-c0,a); nn.xz=rot(nn.xz,a); float stp=work>0.5?abs(sin(tm*1.6+ph))*0.06:abs(sin(tm*cad*2.0+ph))*0.07*moving; q.y+=stp*min(1.0,h); }
  q.y=seaY+(q.y-seaY)*(0.12+0.88*rv.x);
  vc=c.rgb; vs=c.a; vn=nn; vw=q; vd=length(q-eye); gl_Position=vp*vec4(q+nn*ol,1.0); gl_Position.z+=ol*6.0; }`;
const FS = `precision mediump float; varying vec3 vc; varying float vs; varying vec3 vn; varying vec3 vw; varying float vd; uniform vec3 sun; uniform vec3 fogc; uniform float half_; uniform float mode; uniform vec3 eyef; uniform float tmf; uniform float wrv;
#define tm tmf
float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); }
float vn2(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec3 n=normalize(vn); float edge=smoothstep(half_*0.78, half_*1.0, max(abs(vw.x-half_), abs(vw.z-half_)));
  vec3 col;
  if(mode>1.5){ float fog=clamp((vd-half_*1.1)/(half_*2.4),0.0,1.0); gl_FragColor=vec4(mix(vec3(0.10,0.08,0.07),fogc,max(fog*0.9,edge)),1.0); return; }
  if(mode>0.5){ // water: deeper and darker looking straight down, paler and brighter at a glancing angle, with a moving-free ripple of light
    vec3 v=normalize(eyef-vw); float fr=pow(1.0-clamp(v.y,0.0,1.0),3.0); vec2 fl=vn.xz; // the way the water runs here (downhill on its own surface)
    float p0=fract(tm*0.35), p1=fract(tm*0.35+0.5), wgt=abs(1.0-2.0*p0); vec2 dr=vec2(0.13,0.07)*tm*0.2;
    float r0=vn2(vw.xz*0.9-fl*p0*2.4+dr)*0.5+vn2(vw.xz*3.1-fl*p0*6.0-dr)*0.25, r1=vn2(vw.xz*0.9-fl*p1*2.4+dr+3.7)*0.5+vn2(vw.xz*3.1-fl*p1*6.0-dr+5.1)*0.25;
    float rip=mix(r0,r1,wgt)+length(fl)*0.12*(vn2(vw.xz*6.0-fl*tm*3.0)-0.5);
    float dp=vs*7.08; float deep=smoothstep(0.0,2.2,dp); vec3 body=mix(vec3(0.40,0.66,0.64), vec3(0.05,0.19,0.36), deep); col=mix(body, vec3(0.66,0.79,0.90), fr*0.65)+rip*0.06; float foam=1.0-smoothstep(0.18,0.30+0.06*sin(tm*1.3-dp*9.0+vw.x*0.2),dp+rip*0.12); float cur=smoothstep(0.62,0.70,vn2(vw.xz*1.4-fl*tm*1.8))*length(fl)*0.35; col=mix(col, vec3(0.95,0.98,0.98), max(step(0.5,foam)*0.9,cur)); float a=clamp(0.18+0.85*smoothstep(0.0,0.9,dp),0.0,0.93)*wrv;
    float fog=clamp((vd-half_*1.2)/(half_*2.2),0.0,1.0); col=mix(col,fogc,max(fog,edge)); gl_FragColor=vec4(col,a*(1.0-edge)); return; }
  float grain=0.985+0.03*(vn2(vw.xz*1.7)*0.6+vn2(vw.xz*5.3)*0.4); // fine ground texture finer than a tile
  float diff=max(dot(n,sun),0.0); float lit=0.34+0.92*diff*vs+0.12*(1.0-vs);
  // cel bands: three hard tones of light, the shadow one cool, with a narrow soft edge so it does not shimmer
  float b1=smoothstep(0.52,0.56,lit), b2=smoothstep(0.98,1.02,lit); float light=mix(mix(0.62,1.0,b1),1.06,b2);
  col=vc*grain*light; col*=mix(vec3(0.90,0.94,1.06),vec3(1.0),b1); col=mix(col,col*vec3(1.06,1.0,0.90),b2);
  // ink on the silhouette: surfaces turning edge-on to the eye (ridges, bluffs, bank lips) get a dark cool line, a little wider up close
  vec3 vv=normalize(eyef-vw); float ndv=dot(n,vv); float rim=1.0-smoothstep(0.16,0.26,ndv); col=mix(col,vec3(0.09,0.10,0.16),rim*0.85*(1.0-smoothstep(half_*0.9,half_*2.2,vd)));
  // aerial haze: a cool blue wash that steps in with distance, thicker over what lies lower than the eye
  float lowr=clamp((eyef.y-vw.y)/(half_*0.45)+0.25,0.0,1.0); float hz=smoothstep(half_*0.35,half_*1.9,vd)*lowr; hz=floor(hz*4.0+0.5)/4.0; col=mix(col,vec3(0.50,0.68,0.86),hz*0.16);
  float fog=clamp((vd-half_*1.5)/(half_*2.6),0.0,1.0); col=mix(col,fogc,max(fog*0.75,edge)); gl_FragColor=vec4(col,1.0); }`;

const mul = (a: number[], b: number[]) => { const o = new Array<number>(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!; return o; };

export function createTerritoryGL(canvas: HTMLCanvasElement) {
  const gl = (canvas.getContext('webgl', { antialias: true, alpha: false }) ?? null) as WebGLRenderingContext | null; if (!gl) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
  const prog = gl.createProgram()!; try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error('Territory shader link failed:', gl.getProgramInfoLog(prog)); return null; } } catch (e) { console.error('Territory shader failed:', e); return null; }
  gl.useProgram(prog);
  const loc = (n: string) => gl.getAttribLocation(prog, n), U = (n: string) => gl.getUniformLocation(prog, n);
  const fogc: RGB = [0.84, 0.89, 0.94];
  let models: { pos: WebGLBuffer; col: WebGLBuffer; mv: WebGLBuffer; count: number } | null = null;
  let modelMesh=new Float32Array();
  let geo: { pos: WebGLBuffer; col: WebGLBuffer; idx: WebGLBuffer; count: number; water: WebGLBuffer; wcol: WebGLBuffer; n: number; sea: number; h: Float32Array } | null = null;

  const load = (t: Territory, colours: Uint8Array) => {
    const n = t.n, h = t.height, pos = new Float32Array(n * n * 6), idx = new Uint16Array((n - 1) * (n - 1) * 6), g = (x: number, y: number) => tileHeight(h[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))]! * ZV);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 6, nx = -(g(i + 1, j) - g(i - 1, j)) / 2, nz = -(g(i, j + 1) - g(i, j - 1)) / 2, nl = Math.hypot(nx, 1, nz);
      pos[k] = i; pos[k + 1] = g(i, j); pos[k + 2] = j; pos[k + 3] = nx / nl; pos[k + 4] = 1 / nl; pos[k + 5] = nz / nl;
    }
    let q = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    const mk = (target: number, data: ArrayBufferView) => { const b = gl.createBuffer()!; gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
    // The water is a surface over the same grid: where there is water it stands at its own height (sea level, or the level of the river or pool), and its depth over the ground is carried to the shader; where there is none it lies below the ground, out of sight.
    const sea = t.seaLevel * ZV, wp = new Float32Array(n * n * 6), wc = new Uint8Array(n * n * 4);
    for (let k = 0; k < n * n; k++) { const w = t.water[k]!, wet = !Number.isNaN(w), d = wet ? Math.max(0, (w - h[k]!) * ZV) : 0; wp[k * 6] = k % n; wp[k * 6 + 1] = wet ? w * ZV : h[k]! * ZV - 3; wp[k * 6 + 2] = Math.floor(k / n); wp[k * 6 + 4] = 1; wc[k * 4 + 3] = Math.min(255, Math.round(d * 36)); }
    // Which way the water runs: down the slope of its own surface, so rivers carry their ripples downstream and still water barely drifts.
    const fx0 = new Float32Array(n * n), fz0 = new Float32Array(n * n), W = (i: number, j: number, k0: number) => { const kk = Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i)), w = t.water[kk]!; return Number.isNaN(w) ? t.water[k0]! : w; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (Number.isNaN(t.water[k]!) || t.sea[k]) continue; const gx = W(i - 1, j, k) - W(i + 1, j, k), gz = W(i, j - 1, k) - W(i, j + 1, k), l = Math.hypot(gx, gz); if (l < 1e-7) continue; const sp = t.river[k] ? 1 : 0.25; fx0[k] = gx / l * sp; fz0[k] = gz / l * sp; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; let ax = 0, az = 0, c = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const x = i + u, y = j + v; if (x < 0 || y < 0 || x >= n || y >= n) continue; const kk = y * n + x; ax += fx0[kk]!; az += fz0[kk]!; c++; } wp[k * 6 + 3] = ax / c; wp[k * 6 + 5] = az / c; }
    if (geo) { gl.deleteBuffer(geo.pos); gl.deleteBuffer(geo.col); gl.deleteBuffer(geo.idx); gl.deleteBuffer(geo.water); gl.deleteBuffer(geo.wcol); }
    geo = { pos: mk(gl.ARRAY_BUFFER, pos), col: mk(gl.ARRAY_BUFFER, colours), idx: mk(gl.ELEMENT_ARRAY_BUFFER, idx), count: idx.length, water: mk(gl.ARRAY_BUFFER, wp), wcol: mk(gl.ARRAY_BUFFER, wc), n, sea, h: Float32Array.from(h) };
  };

  const setModels = (pos: Float32Array, col: Uint8Array, count: number, mv?: Float32Array) => {
    modelMesh=Float32Array.from(pos);
    if (models) { gl.deleteBuffer(models.pos); gl.deleteBuffer(models.col); gl.deleteBuffer(models.mv); models = null; } if (!count) return;
    const a = gl.createBuffer()!, b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, col, gl.STATIC_DRAW); const mb = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, mb); gl.bufferData(gl.ARRAY_BUFFER, mv && mv.length === count * 4 ? mv : new Float32Array(count * 4), gl.STATIC_DRAW); models = { pos: a, col: b, mv: mb, count };
  };
  const draw = (cam: Cam, cssW: number, cssH: number, time = 0, reveal: Reveal = FULL_REVEAL): View | null => {
    if (!geo) return null; const n = geo.n, half = (n - 1) / 2, W = canvas.width, H = canvas.height;
    const heights=geo.h, groundAt = (x:number,z:number)=>tiledTerrainHeight(n,heights,x,z,ZV);
    const rig=terrainCameraRig(cam,n,groundAt),{eyeX,eyeY,eyeZ}=rig;
    const [tx0,cy,tz0]=rig.target;
    // look-at
    let fx = tx0 - eyeX, fy = cy - eyeY, fz = tz0 - eyeZ; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz; const ry = 0; let rz = fx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;
    const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    const view = [rx, ux, -fx, 0, ry, uy, -fy, 0, rz, uz, -fz, 0, -(rx * eyeX + ry * eyeY + rz * eyeZ), -(ux * eyeX + uy * eyeY + uz * eyeZ), (fx * eyeX + fy * eyeY + fz * eyeZ), 1];
    const aspect = W / H, f = 1 / Math.tan(0.5 * 0.95)*(cam.standing?Math.max(.65,Math.min(2.3,34/cam.dist)):1), near = .15, far = 900, proj = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const vp = mul(proj, view);
    gl.viewport(0, 0, W, H); gl.clearColor(fogc[0], fogc[1], fogc[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.uniformMatrix4fv(U('vp'), false, new Float32Array(vp)); gl.uniform3f(U('eye'), eyeX, eyeY, eyeZ); gl.uniform3f(U('eyef'), eyeX, eyeY, eyeZ); gl.uniform3f(U('sun'), ...(() => { const s = [0.62, 0.78, 0.5], l = Math.hypot(...s); return [s[0]! / l, s[1]! / l, s[2]! / l] as RGB; })()); gl.uniform3f(U('fogc'), ...fogc); gl.uniform1f(U('half_'), half); gl.uniform1f(U('tm'), time % 3600); gl.uniform1f(U('tmf'), time % 600); gl.uniform4f(U('rv'), reveal.land, reveal.water, reveal.plants, reveal.animals); gl.uniform1f(U('rs'), reveal.settle); gl.uniform1f(U('wrv'), reveal.water); gl.uniform1f(U('seaY'), geo.sea);
    const p = loc('p'), nr = loc('nr'), c = loc('c'), mvl = loc('mv'); if (mvl >= 0) { gl.disableVertexAttribArray(mvl); gl.vertexAttrib4f(mvl, 0, 0, 0, 0); } gl.enableVertexAttribArray(p); gl.enableVertexAttribArray(nr); gl.enableVertexAttribArray(c);
    gl.uniform1f(U('ol'), 0); gl.uniform1f(U('mode'), 0); gl.bindBuffer(gl.ARRAY_BUFFER, geo.pos); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(nr, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, geo.col); gl.vertexAttribPointer(c, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, geo.idx); gl.drawElements(gl.TRIANGLES, geo.count, gl.UNSIGNED_SHORT, 0);
    if (models) { gl.uniform1f(U('mode'), 2); gl.uniform1f(U('ol'), 0.05); gl.bindBuffer(gl.ARRAY_BUFFER, models.pos); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(nr, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, models.col); gl.vertexAttribPointer(c, 4, gl.UNSIGNED_BYTE, true, 0, 0); if (mvl >= 0) { gl.enableVertexAttribArray(mvl); gl.bindBuffer(gl.ARRAY_BUFFER, models.mv); gl.vertexAttribPointer(mvl, 4, gl.FLOAT, false, 0, 0); } gl.drawArrays(gl.TRIANGLES, 0, models.count); if (mvl >= 0) { gl.disableVertexAttribArray(mvl); gl.vertexAttrib4f(mvl, 0, 0, 0, 0); } gl.uniform1f(U('ol'), 0); }
    if (models) { gl.uniform1f(U('mode'), 0); gl.bindBuffer(gl.ARRAY_BUFFER, models.pos); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(nr, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, models.col); gl.vertexAttribPointer(c, 4, gl.UNSIGNED_BYTE, true, 0, 0); if (mvl >= 0) { gl.enableVertexAttribArray(mvl); gl.bindBuffer(gl.ARRAY_BUFFER, models.mv); gl.vertexAttribPointer(mvl, 4, gl.FLOAT, false, 0, 0); } gl.drawArrays(gl.TRIANGLES, 0, models.count); if (mvl >= 0) { gl.disableVertexAttribArray(mvl); gl.vertexAttrib4f(mvl, 0, 0, 0, 0); } }
    // the water, over it
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(U('mode'), 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, geo.water); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(nr, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, geo.wcol); gl.vertexAttribPointer(c, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, geo.idx); gl.drawElements(gl.TRIANGLES, geo.count, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(true);
    const eye: RGB = [eyeX, eyeY, eyeZ];
    const project = (x: number, y: number, z: number): [number, number, number] | null => { const w = vp[3]! * x + vp[7]! * y + vp[11]! * z + vp[15]!; if (w <= 0.1) return null; const X = (vp[0]! * x + vp[4]! * y + vp[8]! * z + vp[12]!) / w, Y = (vp[1]! * x + vp[5]! * y + vp[9]! * z + vp[13]!) / w; return [(X * 0.5 + 0.5) * cssW, (1 - (Y * 0.5 + 0.5)) * cssH, w]; };
    const visible = (x: number, z: number) => { const y = groundAt(x, z) + 1.5; for (let s = 1; s < 28; s++) { const u = s / 28, px = eye[0] + (x - eye[0]) * u, pz = eye[2] + (z - eye[2]) * u, py = eye[1] + (y - eye[1]) * u; if (u > 0.04 && u < 0.97 && groundAt(px, pz) > py + 0.4) return false; } return true; };
    const navigable=(x:number,z:number)=>{
      const floor=groundAt(x,z);
      return visible(x,z)&&!sceneryBlocksGround(modelMesh,eye,[x,floor+.02,z])&&!sceneryBlocksGround(modelMesh,[x,floor+.3,z],[x,floor+1000,z]);
    };
    return { project, visible, navigable, eyeDist:cam.standing?cam.dist:Math.hypot(eyeX - tx0, eyeY - cy, eyeZ - tz0),eyeHeight:eyeY,groundHeight:rig.floor };
  };
  return { load, draw, setModels, dispose: () => { geo = null; } };
}
