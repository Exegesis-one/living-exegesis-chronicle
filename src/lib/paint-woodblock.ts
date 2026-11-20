import type { PrintInk, WoodblockPlate } from './person-woodblock';

/** Only pigment registration/bleed; the planar cuts are shared with SVG prints. */
export function woodblockInks(plate: WoodblockPlate): Record<PrintInk,string> {
  const css=getComputedStyle(document.documentElement), token=(name:string)=>css.getPropertyValue(name).trim();
  const ink=token('--ink'), paper=token('--paper'), red=token('--vermilion'), blue=token('--indigo');
  return { ink,paper,flesh:`color-mix(in srgb, ${ink} ${12+plate.pigment*40}%, ${paper})`,coat:`color-mix(in srgb, ${ink} ${40+plate.tone*45}%, ${paper})`,garment:plate.wear?.includes('woven')?blue:ink,tool:ink,mark:plate.paint==='red clay'?red:plate.paint==='white ash'?paper:ink };
}
export function paintWoodblock(ctx:CanvasRenderingContext2D,W:number,H:number,plate:WoodblockPlate) {
  const inks=woodblockInks(plate),s=Math.min(W/plate.width,H/plate.height);
  ctx.clearRect(0,0,W,H);ctx.save();ctx.translate((W-plate.width*s)/2,(H-plate.height*s)/2);ctx.scale(s,s);
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const b of plate.blocks) { ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.scale,b.scale);
    for(const c of b.cuts) { const path=new Path2D(c.d);ctx.fillStyle=inks[c.ink];ctx.strokeStyle=inks.ink;
      if(c.fill) {ctx.save();ctx.translate(.6,-.35);ctx.globalAlpha=c.opacity*.17;ctx.fill(path);ctx.restore();ctx.globalAlpha=c.opacity;ctx.fill(path);}
      if(c.line>0) {ctx.globalAlpha=c.opacity*.12;ctx.lineWidth=c.line+1.1;ctx.stroke(path);ctx.globalAlpha=c.opacity;ctx.lineWidth=c.line;ctx.strokeStyle=c.fill?inks.ink:inks[c.ink];ctx.stroke(path);}
    }ctx.restore();
  }ctx.restore();
}