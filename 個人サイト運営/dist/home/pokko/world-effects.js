import {artSvg} from './art.js?v=8.1';
export const actionSnapshot=s=>({collected:s.collected,flowers:s.flowers.length,carrying:s.carrying});
export function actionChange(before,s){return !before.carrying&&s.carrying?'fruit':s.collected>before.collected?'star':s.flowers.length>before.flowers?'flower':null;}
// Effects are presentation only; they never change the lesson's state.
export function createActionEffects(){let layer=null,actor=null,timer=0;
 function clear(){clearTimeout(timer);layer?.remove();layer=null;if(actor)delete actor.dataset.action;actor=null;}
 function play(svg,project,state,kind){clear();if(!kind)return 0;
  const x=360+(state.x-state.y)*280/project.size,y=Math.max(122,88+(state.x+state.y)*140/project.size);
  layer=document.createElementNS('http://www.w3.org/2000/svg','g');layer.setAttribute('class','action-effect '+kind);layer.setAttribute('transform',`translate(${x} ${y})`);layer.setAttribute('aria-hidden','true');
  layer.innerHTML=`<ellipse class="effect-ring" rx="40" ry="19" fill="none" stroke="${kind==='star'?'#ffc84a':'#fa9abe'}" stroke-width="4"/><g class="effect-sparks">${[[-42,-48],[40,-69],[-28,-91],[29,-25]].map(([a,b])=>`<path transform="translate(${a} ${b})" d="M0-6 2-2 6 0 2 2 0 6-2 2-6 0-2-2Z" fill="${kind==='star'?'#ffce46':'#ffcce6'}" stroke="#fff"/>`).join('')}</g>${kind==='flower'?`<g class="effect-seed">${artSvg('seed',-22,-40,44)}</g>`:''}<g class="effect-picture">${artSvg(kind==='fruit'?(state.carrying==='red'?'fruitRed':'fruitBlue'):kind,-34,-94,68)}</g><text class="effect-caption" y="-110" text-anchor="middle">${kind==='star'?'+1  ゲット':kind==='fruit'?(state.carrying==='red'?'あか':'あお')+'を ひろったよ':'はなが さいたよ'}</text>`;
  svg.append(layer);actor=svg.querySelector('#world-actor');if(actor)actor.dataset.action=kind;
  timer=setTimeout(clear,1150);return 1150;
 }
 return {play,clear};
}
