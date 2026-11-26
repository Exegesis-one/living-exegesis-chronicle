import type { Territory } from './native-territory';
import { terrainCameraRig, terrainHeight, sceneryBlocksGround, type TerrainCamera } from './terrain-focus';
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

const VS = `attribute vec3 p; attribute vec3 nr; attribute vec4 c; uniform mat4 vp; uniform vec3 eye; uniform float ol; varying vec3 vc; varying float vs; varying vec3 vn; varying vec3 vw; varying float vd;
void main(){ vc=c.rgb; vs=c.a; vn=nr; vw=p; vd=length(p-eye); gl_Position=vp*vec4(p+nr*ol,1.0); gl_Position.z+=ol*6.0; }`;
const FS = `precision mediump float; varying vec3 vc; varying float vs; varying vec3 vn; varying vec3 vw; varying float vd; uniform vec3 sun; uniform vec3 fogc; uniform float half_; uniform float mode; uniform vec3 eyef;
float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); }
float vn2(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec3 n=normalize(vn); float edge=smoothstep(half_*0.78, half_*1.0, max(abs(vw.x-half_), abs(vw.z-half_)));
  vec3 col;
  if(mode>1.5){ float fog=clamp((vd-half_*1.1)/(half_*2.4),0.0,1.0); gl_FragColor=vec4(mix(vec3(0.10,0.08,0.07),fogc,max(fog*0.9,edge)),1.0); return; }
  if(mode>0.5){ // water: deeper and darker looking straight down, paler and brighter at a glancing angle, with a moving-free ripple of light
    vec3 v=normalize(eyef-vw); float fr=pow(1.0-clamp(v.y,0.0,1.0),3.0); float rip=vn2(vw.xz*0.9)*0.5+vn2(vw.xz*3.1)*0.25;
    float dp=vs*7.08; float deep=smoothstep(0.0,2.2,dp); vec3 body=mix(vec3(0.40,0.66,0.64), vec3(0.05,0.19,0.36), deep); col=mix(body, vec3(0.66,0.79,0.90), fr*0.65)+rip*0.06; float foam=1.0-smoothstep(0.18,0.30,dp+rip*0.12); col=mix(col, vec3(0.95,0.98,0.98), foam*0.85); float a=clamp(0.18+0.85*smoothstep(0.0,0.9,dp),0.0,0.93);
    float fog=clamp((vd-half_*1.2)/(half_*2.2),0.0,1.0); col=mix(col,fogc,max(fog,edge)); gl_FragColor=vec4(col,a*(1.0-edge)); return; }
  float grain=0.88+0.24*(vn2(vw.xz*1.7)*0.6+vn2(vw.xz*5.3)*0.4); // fine ground texture finer than a tile
  float diff=max(dot(n,sun),0.0); float lit=0.34+0.92*diff*vs+0.12*(1.0-vs);
  // cel bands: three hard tones of light, the shadow one cool, with a narrow soft edge so it does not shimmer
  float b1=smoothstep(0.38,0.72,lit), b2=smoothstep(0.78,1.04,lit); float light=mix(mix(0.62,0.92,b1),1.12,b2);
  col=vc*grain*light; col*=mix(vec3(0.90,0.94,1.06),vec3(1.0),b1); col=mix(col,col*vec3(1.06,1.0,0.90),b2);
  // ink on the silhouette: surfaces turning edge-on to the eye (ridges, bluffs, bank lips) get a dark cool line, a little wider up close
  vec3 vv=normalize(eyef-vw); float ndv=dot(n,vv); float rim=1.0-smoothstep(0.07,0.20,ndv); col=mix(col,vec3(0.11,0.14,0.22),rim*0.62*(1.0-smoothstep(half_*0.9,half_*2.2,vd)));
  // aerial haze: a cool blue wash that steps in with distance, thicker over what lies lower than the eye
  float lowr=clamp((eyef.y-vw.y)/(half_*0.45)+0.25,0.0,1.0); float hz=smoothstep(half_*0.35,half_*1.9,vd)*lowr; hz=floor(hz*4.0+0.5)/4.0; col=mix(col,vec3(0.50,0.68,0.86),hz*0.34);
  float fog=clamp((vd-half_*1.1)/(half_*2.4),0.0,1.0); col=mix(col,fogc,max(fog*0.9,edge)); gl_FragColor=vec4(col,1.0); }`;

const mul = (a: number[], b: number[]) => { const o = new Array<number>(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!; return o; };

export function createTerritoryGL(canvas: HTMLCanvasElement) {
  const gl = (canvas.getContext('webgl', { antialias: true, alpha: false }) ?? null) as WebGLRenderingContext | null; if (!gl) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
  const prog = gl.createProgram()!; try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null; } catch { return null; }
  gl.useProgram(prog);
  const loc = (n: string) => gl.getAttribLocation(prog, n), U = (n: string) => gl.getUniformLocation(prog, n);
  const fogc: RGB = [0.84, 0.89, 0.94];
  let models: { pos: WebGLBuffer; col: WebGLBuffer; count: number } | null = null;
  let modelMesh=new Float32Array();
  let geo: { pos: WebGLBuffer; col: WebGLBuffer; idx: WebGLBuffer; count: number; water: WebGLBuffer; wcol: WebGLBuffer; n: number; sea: number; h: Float32Array } | null = null;

  const load = (t: Territory, colours: Uint8Array) => {
    const n = t.n, h = t.height, pos = new Float32Array(n * n * 6), idx = new Uint16Array((n - 1) * (n - 1) * 6), g = (x: number, y: number) => h[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))]! * ZV;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 6, nx = -(g(i + 1, j) - g(i - 1, j)) / 2, nz = -(g(i, j + 1) - g(i, j - 1)) / 2, nl = Math.hypot(nx, 1, nz);
      pos[k] = i; pos[k + 1] = g(i, j); pos[k + 2] = j; pos[k + 3] = nx / nl; pos[k + 4] = 1 / nl; pos[k + 5] = nz / nl;
    }
    let q = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    const mk = (target: number, data: ArrayBufferView) => { const b = gl.createBuffer()!; gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
    // The water is a surface over the same grid: where there is water it stands at its own height (sea level, or the level of the river or pool), and its depth over the ground is carried to the shader; where there is none it lies below the ground, out of sight.
    const sea = t.seaLevel * ZV, wp = new Float32Array(n * n * 6), wc = new Uint8Array(n * n * 4);
    for (let k = 0; k < n * n; k++) { const w = t.water[k]!, wet = !Number.isNaN(w), d = wet ? Math.max(0, (w - h[k]!) * ZV) : 0; wp[k * 6] = k % n; wp[k * 6 + 1] = wet ? w * ZV : h[k]! * ZV - 3; wp[k * 6 + 2] = Math.floor(k / n); wp[k * 6 + 4] = 1; wc[k * 4 + 3] = Math.min(255, Math.round(d * 36)); }
    if (geo) { gl.deleteBuffer(geo.pos); gl.deleteBuffer(geo.col); gl.deleteBuffer(geo.idx); gl.deleteBuffer(geo.water); gl.deleteBuffer(geo.wcol); }
    geo = { pos: mk(gl.ARRAY_BUFFER, pos), col: mk(gl.ARRAY_BUFFER, colours), idx: mk(gl.ELEMENT_ARRAY_BUFFER, idx), count: idx.length, water: mk(gl.ARRAY_BUFFER, wp), wcol: mk(gl.ARRAY_BUFFER, wc), n, sea, h: Float32Array.from(h) };
  };

  const setModels = (pos: Float32Array, col: Uint8Array, count: number) => {
    modelMesh=Float32Array.from(pos);
    if (models) { gl.deleteBuffer(models.pos); gl.deleteBuffer(models.col); models = null; } if (!count) return;
    const a = gl.createBuffer()!, b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, col, gl.STATIC_DRAW); models = { pos: a, col: b, count };
  };
  const draw = (cam: Cam, cssW: number, cssH: number): View | null => {
    if (!geo) return null; const n = geo.n, half = (n - 1) / 2, W = canvas.width, H = canvas.height;
    const heights=geo.h, groundAt = (x:number,z:number)=>terrainHeight(n,heights,x,z,ZV);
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
    gl.uniformMatrix4fv(U('vp'), false, new Float32Array(vp)); gl.uniform3f(U('eye'), eyeX, eyeY, eyeZ); gl.uniform3f(U('eyef'), eyeX, eyeY, eyeZ); gl.uniform3f(U('sun'), ...(() => { const s = [0.62, 0.78, 0.5], l = Math.hypot(...s); return [s[0]! / l, s[1]! / l, s[2]! / l] as RGB; })()); gl.uniform3f(U('fogc'), ...fogc); gl.uniform1f(U('half_'), half);
    const p = loc('p'), nr = loc('nr'), c = loc('c'); gl.enableVertexAttribArray(p); gl.enableVertexAttribArray(nr); gl.enableVertexAttribArray(c);
    gl.uniform1f(U('ol'), 0); gl.uniform1f(U('mode'), 0); gl.bindBuffer(gl.ARRAY_BUFFER, geo.pos); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(nr, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, geo.col); gl.vertexAttribPointer(c, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, geo.idx); gl.drawElements(gl.TRIANGLES, geo.count, gl.UNSIGNED_SHORT, 0);
    if (models) { gl.uniform1f(U('mode'), 2); gl.uniform1f(U('ol'), 0.05); gl.bindBuffer(gl.ARRAY_BUFFER, models.pos); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(nr, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, models.col); gl.vertexAttribPointer(c, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, models.count); gl.uniform1f(U('ol'), 0); }
    if (models) { gl.uniform1f(U('mode'), 0); gl.bindBuffer(gl.ARRAY_BUFFER, models.pos); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(nr, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, models.col); gl.vertexAttribPointer(c, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, models.count); }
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
