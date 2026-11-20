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