import {describe,expect,it} from 'vitest';
import {terrainFocus,focusedDistance,standingCamera,terrainCameraRig,terrainHeight,STANDING_EYE_HEIGHT,sceneryBlocksGround,clearStandingCamera} from '../lib/terrain-focus';
describe('double click terrain focus',()=>{
  it('turns away from a near wall without moving or raising the standing eye',()=>{
    const wall=new Float32Array([-20,0,2,0,0,0,20,0,2,0,0,0,0,40,2,0,0,0]);
    const c=clearStandingCamera({yaw:0,tilt:.6,dist:34},0,0,()=>0,wall);
    expect(c.yaw).not.toBe(0);const rig=terrainCameraRig(c,10,()=>0);expect([rig.eyeX,rig.eyeY,rig.eyeZ]).toEqual([0,3,0]);
    expect(clearStandingCamera({yaw:.6,tilt:.6,dist:34},0,0,()=>0,new Float32Array()).yaw).toBe(.6);
  });
  it('rejects hidden ground behind a rock or wall instead of landing inside it',()=>{
    const mesh=new Float32Array([-2,0,5,0,0,0,2,0,5,0,0,0,0,5,5,0,0,0]);
    expect(sceneryBlocksGround(mesh,[0,3,0],[0,0,10])).toBe(true);
    expect(sceneryBlocksGround(mesh,[6,3,0],[6,0,10])).toBe(false);
    expect(sceneryBlocksGround(mesh,[0,3,0],[0,0,3])).toBe(false);
  });
  it('centres the clicked visible ground rather than the old camera centre',()=>{expect(terrainFocus(10,60,30,(x,z)=>[x*10,z*10,20],()=>true)).toMatchObject({gx:6,gz:3});});
  it('does not select hidden ground or empty sky',()=>{expect(terrainFocus(10,500,500,(x,z)=>[x*10,z*10,20],()=>true)).toBeUndefined();expect(terrainFocus(10,60,30,(x,z)=>[x*10,z*10,20],()=>false)).toBeUndefined();});
  it('moves closer on every double click without crossing the close limit',()=>{expect(focusedDistance(100)).toBeCloseTo(55);expect(focusedDistance(20)).toBe(12);});
  it('stands exactly at the selected spot rather than orbiting behind it',()=>{
    const cam=standingCamera({yaw:.6,tilt:.8,dist:210},6,3),rig=terrainCameraRig(cam,10,(x,z)=>x*2+z);
    expect([rig.eyeX,rig.eyeZ]).toEqual([6,3]);expect(rig.eyeY-rig.floor).toBe(STANDING_EYE_HEIGHT);
  });
  it('never raises the standing eye when turning, looking down or zooming',()=>{
    for(const yaw of [0,1,3])for(const tilt of [-1,.1,1.4])for(const dist of [12,34,420]){
      const rig=terrainCameraRig({...standingCamera({yaw,tilt,dist},6,3),yaw,tilt,dist},10,(x,z)=>x*2+z);
      expect(rig.eyeY).toBe(18);expect([rig.eyeX,rig.eyeZ]).toEqual([6,3]);
    }
  });
  it('grounds the eye on rendered slope triangles, not rounded samples or water',()=>{
    expect(terrainHeight(2,[0,10,20,40],.25,.25,1)).toBe(7.5);
    expect(terrainHeight(2,[0,10,20,40],.75,.75,1)).toBe(27.5);
  });
});