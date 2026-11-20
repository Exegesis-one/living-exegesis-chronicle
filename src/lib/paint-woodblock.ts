import type { PrintInk, WoodblockPlate } from './person-woodblock';

/** Only pigment registration/bleed; the planar cuts are shared with SVG prints. */
export function woodblockInks(plate: WoodblockPlate): Record<PrintInk,string> {
  const css=getComputedStyle(document.documentElement), token=(name:string)=>css.getPropertyValue(name).trim();
  const ink=token('--ink'), paper=token('--paper'), red=token('--vermilion'), blue=token('--indigo');
  // Resolve the same semantic pigment tokens as SVG, not a second raw palette.
  const probe=document.createElement('span');probe.className='person-woodblock';
  probe.style.setProperty('--print-hue',String(plate.hue));probe.style.setProperty('--print-chroma',`${35+plate.saturation*45}%`);probe.style.setProperty('--print-light',`${79-plate.pigment*28}%`);
  probe.style.setProperty('--print-tone',`${40+plate.tone*45}%`);document.body.append(probe);
  const resolved=(name:string)=>{probe.style.color=`var(--block-${name})`;return getComputedStyle(probe).color;};
  const flesh=resolved('flesh'),coat=resolved('coat'),tool=resolved('tool');probe.remove();
  return { ink,paper,flesh,coat,garment:plate.wear?.includes('woven')?blue:token('--illumination-gold'),tool,mark:plate.paint==='red clay'?red:plate.paint==='white ash'?paper:ink };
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