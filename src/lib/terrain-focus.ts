/** Pick the visible projected heightfield sample under a double click. Frontmost
 * samples win screen-space ties; no world coordinates or history are changed. */
export function terrainFocus(n:number,x:number,y:number,project:(gx:number,gz:number)=>[number,number,number]|null,visible:(gx:number,gz:number)=>boolean) {
  let best:{gx:number;gz:number;distance:number;depth:number}|undefined;
  for(let gz=0;gz<n;gz++)for(let gx=0;gx<n;gx++) {
    const p=project(gx,gz);if(!p)continue;const distance=Math.hypot(p[0]-x,p[1]-y);
    if(distance>24||best&&distance>best.distance+.5)continue;
    if(!visible(gx,gz))continue;
    if(!best||distance<best.distance-.5||p[2]<best.depth)best={gx,gz,distance,depth:p[2]};
  }
  return best;
}
export const focusedDistance=(distance:number)=>Math.max(12,distance*.55);

export interface TerrainCamera { yaw:number; tilt:number; dist:number; fx?:number; fz?:number; standing?:boolean }
/** Match the two triangles in the rendered heightfield, not a rounded tile or
 * a water plane. This is navigation only; no world coordinates are saved. */
export function terrainHeight(n:number,heights:ArrayLike<number>,x:number,z:number,scale=34) {
  const gx=Math.max(0,Math.min(n-1.001,x)),gz=Math.max(0,Math.min(n-1.001,z));
  const i=Math.floor(gx),j=Math.floor(gz),a=gx-i,b=gz-j,k=j*n+i;
  const h00=heights[k]??0,h10=heights[k+1]??h00,h01=heights[k+n]??h00,h11=heights[k+n+1]??h00;
  return (a+b<=1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b))*scale;
}
/** Tile-work display: land settles onto flat terraces with short steep risers (display only; saved heights never change). Never raises ground, so nothing under water surfaces. */
export const TILE_STEP=1.1;
export function tileHeight(y:number){ const k=Math.floor(y/TILE_STEP),f=y/TILE_STEP-k,r=Math.min(1,Math.max(0,(f-0.78)/0.22)); return Math.min(y,(k+r*r*(3-2*r))*TILE_STEP); }
/** terrainHeight over tiled corners, matching the tiled mesh triangle for triangle. */
export function tiledTerrainHeight(n:number,heights:ArrayLike<number>,x:number,z:number,scale=34) {
  const gx=Math.max(0,Math.min(n-1.001,x)),gz=Math.max(0,Math.min(n-1.001,z));
  const i=Math.floor(gx),j=Math.floor(gz),a=gx-i,b=gz-j,k=j*n+i,T=(v:number)=>tileHeight(v*scale);
  const h00=T(heights[k]??0),h10=T(heights[k+1]??heights[k]??0),h01=T(heights[k+n]??heights[k]??0),h11=T(heights[k+n+1]??heights[k]??0);
  return a+b<=1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b);
}
export const STANDING_EYE_HEIGHT=3;
export function standingCamera(c:TerrainCamera,x:number,z:number):TerrainCamera {
  return {...c,fx:x,fz:z,dist:34,tilt:.08,standing:true};
}
export function terrainCameraRig(c:TerrainCamera,n:number,ground:(x:number,z:number)=>number) {
  const x=c.fx??(n-1)/2,z=c.fz??(n-1)/2;
  const eyeX=c.standing?x:x-Math.sin(c.yaw)*Math.cos(c.tilt)*c.dist;
  const eyeZ=c.standing?z:z-Math.cos(c.yaw)*Math.cos(c.tilt)*c.dist;
  const floor=ground(eyeX,eyeZ);
  const eyeY=c.standing?floor+STANDING_EYE_HEIGHT:Math.max(ground(x,z)+Math.sin(c.tilt)*c.dist,floor+5);
  const target=c.standing?[eyeX+Math.sin(c.yaw)*Math.cos(c.tilt),eyeY-Math.sin(c.tilt),eyeZ+Math.cos(c.yaw)*Math.cos(c.tilt)] as const:[x,ground(x,z),z] as const;
  return {eyeX,eyeY,eyeZ,floor,target};
}

/** Möller–Trumbore segment intersection against the existing interleaved mesh.
 * Scenery hiding the ground is not a navigable ground hit (no landing in rocks). */
export function sceneryBlocksGround(mesh:Float32Array,from:readonly number[],to:readonly number[]) {
  const ox=from[0]??0,oy=from[1]??0,oz=from[2]??0,dx=(to[0]??0)-ox,dy=(to[1]??0)-oy,dz=(to[2]??0)-oz;
  for(let i=0;i+14<mesh.length;i+=18) {
    const ax=mesh[i]??0,ay=mesh[i+1]??0,az=mesh[i+2]??0,bx=mesh[i+6]??0,by=mesh[i+7]??0,bz=mesh[i+8]??0,cx=mesh[i+12]??0,cy=mesh[i+13]??0,cz=mesh[i+14]??0;
    if(Math.max(ax,bx,cx)<Math.min(ox,ox+dx)||Math.min(ax,bx,cx)>Math.max(ox,ox+dx)||Math.max(az,bz,cz)<Math.min(oz,oz+dz)||Math.min(az,bz,cz)>Math.max(oz,oz+dz))continue;
    const e1x=bx-ax,e1y=by-ay,e1z=bz-az,e2x=cx-ax,e2y=cy-ay,e2z=cz-az;
    const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-8)continue;
    const tx=ox-ax,ty=oy-ay,tz=oz-az,u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;
    const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)/det;if(v<0||u+v>1)continue;
    const t=(e2x*qx+e2y*qy+e2z*qz)/det;if(t>.001&&t<.999)return true;
  }
  return false;
}

/** Preserve arrival heading when clear; turn toward the closest open direction
 * when a near wall would otherwise fill the entire standing view. Eye stays put. */
export function clearStandingCamera(c:TerrainCamera,x:number,z:number,ground:(x:number,z:number)=>number,mesh:Float32Array) {
  const camera=standingCamera(c,x,z),y=ground(x,z)+STANDING_EYE_HEIGHT;
  for(const turn of [0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI]) {
    const yaw=c.yaw+turn;
    if(!sceneryBlocksGround(mesh,[x,y,z],[x+Math.sin(yaw)*12,y-.5,z+Math.cos(yaw)*12]))return {...camera,yaw};
  }
  return camera;
}