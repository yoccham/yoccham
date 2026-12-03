import {artSvg} from './art.js?v=8.1';
// Visual motion stays separate from the lesson runtime and its direction.
export const islandPoint=(x,y)=>({x:360+(x-y)*35,y:100+(x+y)*17.5});
export function movementDirection(from,to,fallback=0){
 const dx=to.x-from.x,dy=to.y-from.y;
 return dx>0?0:dy>0?1:dx<0?2:dy<0?3:fallback;
}
export function walkerSvg(character,dir=0,carrying=null){
 const col=Math.max(0,['pokko','cat','bunny'].indexOf(character))*2;
 const frame=i=>`<svg class="walk-frame-${i}" x="-39" y="-66" width="78" height="78" viewBox="${(col+i)*100} ${dir*100} 100 100" overflow="hidden"><image href="./assets/generated/walkers.webp" width="600" height="400"/></svg>`;
 return `<ellipse rx="17" ry="6" fill="#263f3833"/><g class="actor-body">${frame(0)}${frame(1)}${carrying?`<g class="carried-fruit">${artSvg(carrying==='red'?'fruitRed':'fruitBlue',-5,-35,31)}</g>`:''}</g>`;
}
export function createWorldMotion(){
 let actor=null,previous=null,position=null,raf=0,celebrating=false;
 function update(svg,project,runtime,{duration=300,painting=false,celebrate=false}={}){
  cancelAnimationFrame(raf);
  const fresh=svg.querySelector('#world-actor'),same=previous?.runtime===runtime&&previous?.character===project.character;
  const moved=same&&(previous.x!==runtime.x||previous.y!==runtime.y);
  const dir=moved?movementDirection(previous,runtime,runtime.dir):runtime.dir;
  if(same&&actor){fresh.replaceWith(actor);}else{actor=fresh;position=islandPoint(runtime.x,runtime.y);celebrating=false;}
  celebrating=celebrate||(same&&celebrating&&!moved);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mode=celebrating?'joy':moved&&!painting&&!reduced?'walking':'idle';
  actor.dataset.motion=mode;actor.dataset.direction=String(dir);
  actor.innerHTML=walkerSvg(project.character,dir,runtime.carrying);
  const target=islandPoint(runtime.x,runtime.y),start={...position};
  const place=p=>{position=p;actor.setAttribute('transform',`translate(${p.x} ${p.y})`);};
  if(mode==='walking'){
   const began=performance.now();
   function frame(now){const t=Math.min(1,(now-began)/Math.max(70,duration));place({x:start.x+(target.x-start.x)*t,y:start.y+(target.y-start.y)*t});if(t<1)raf=requestAnimationFrame(frame);else actor.dataset.motion='idle';}
   place(start);raf=requestAnimationFrame(frame);
  }else place(target);
  previous={runtime,character:project.character,x:runtime.x,y:runtime.y};
 }
 function stop(){cancelAnimationFrame(raf);if(actor){actor.dataset.motion='idle';if(previous){position=islandPoint(previous.x,previous.y);actor.setAttribute('transform',`translate(${position.x} ${position.y})`);}}celebrating=false;}
 return {update,stop};
}
