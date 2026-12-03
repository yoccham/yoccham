import {createDeliveryRun} from './delivery-run.js?v=8.1';
import {BLOCKS,executeBlocks,applyCommand,englishFromBlocks} from './engine.js?v=8.1';
import {COMMAND_PRACTICE,firstUnpracticed,makeCommandPractice} from './command-practice-data.js?v=8.1';
import {worldSvg} from './world-art.js?v=8.1';
import {createWorldMotion} from './world-motion.js?v=8.1';
import {createActionEffects,actionSnapshot,actionChange} from './world-effects.js?v=8.1';
import {art} from './art.js?v=8.1';
import {addReadings} from './furigana.js?v=8.1';
export function initCommandPractice({toast}){
 const STORE='garden-command-practice-v2',seen=new Set();
 try{const current=localStorage.getItem(STORE),data=JSON.parse(current||localStorage.getItem('garden-command-practice-v1')||'[]');if(Array.isArray(data))for(const op of data)if(Object.hasOwn(COMMAND_PRACTICE,op)&&(current||op!=='if'))seen.add(op);}catch{}
 const dialog=document.createElement('dialog');dialog.id='command-practice-dialog';document.body.append(dialog);
 const motion=createWorldMotion(),effects=createActionEffects();let lesson=null,op=null,done=false,busy=false,generation=0,resume=null;
 const $=s=>dialog.querySelector(s);
 function cancel(){generation++;motion.stop();effects.clear();busy=false;}
 function memory(){const s=lesson.runtime;return [...Object.entries(s.vars).map(([k,v])=>`${k} = ${v}`),...Object.entries(s.records).map(([k,v])=>`${k}.steps = ${v.steps}`),...Object.entries(s.instances).map(([k,v])=>`${k}.steps = ${v.steps}`),...Object.keys(s.functions).map(k=>`${k}：すすむ`),...Object.keys(s.classes).map(k=>`${k}：step()`)].join('　');}
 function draw(){const {project,runtime}=lesson,svg=$('svg');svg.innerHTML=worldSvg(project,runtime);motion.update(svg,project,runtime,{duration:300});$('#practice-memory').textContent=memory();$('#practice-counts').innerHTML=project.delivery?`${art(runtime.fruitColor==='red'?'fruitRed':'fruitBlue')} ${runtime.fruitColor==='red'?'あか':'あお'}${runtime.carrying?'　もっているよ':'　ひろってみよう'}`:`${art('star')} ${runtime.collected}`;}
 function open(kind,prefs={},onContinue=null){cancel();op=kind;resume=onContinue;done=false;lesson=makeCommandPractice(op,prefs);const item=COMMAND_PRACTICE[op];dialog.innerHTML=`<div class="dialog-top"><h2>${art(item.icon)} ${BLOCKS[op].label}</h2><button class="icon-button" data-practice-close aria-label="れんしゅうをとじる">×</button></div><p class="command-practice-tip">${item.tip}</p><div class="world-stage command-practice-scene"><svg viewBox="0 0 720 430" role="img" aria-label="めいれいのれんしゅう"></svg></div><div id="practice-counts" class="practice-counts" aria-live="polite"></div><div id="practice-memory" class="practice-memory" data-no-ruby></div>${prefs.textMode?`<pre class="practice-code" data-no-ruby>${englishFromBlocks(lesson.commands).replaceAll('<','&lt;')}</pre>`:''}<p id="practice-feedback" role="status">ためしてみよう</p><div class="dialog-actions"><button class="button primary" data-practice-try>${BLOCKS[op].label}${op==='repeat'?' ２かい':''}</button><button class="button" data-practice-done hidden>${onContinue?'つづける':'とじる'}</button></div>`;draw();if(!dialog.open)dialog.showModal();addReadings(dialog);}
 dialog.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-practice-close')){cancel();dialog.close();return;}if(b.hasAttribute('data-practice-done')&&done){const next=resume;cancel();dialog.close();next?.();return;}if(!b.hasAttribute('data-practice-try')||busy)return;
  const startingColor=done?undefined:lesson.runtime.fruitColor;cancel();const current=generation;busy=true;done=false;b.disabled=true;$('[data-practice-done]').hidden=true;lesson=makeCommandPractice(op,{theme:lesson.project.theme,character:lesson.project.character,color:startingColor});draw();
  try{const trial=op==='if'?createDeliveryRun(lesson.project,lesson.commands,lesson.runtime.fruitColor):null;const sequence=trial||executeBlocks(lesson.commands,lesson.runtime);for(let item=sequence.next();!item.done;item=sequence.next()){if(current!==generation)return;const command=item.value;if(trial)lesson.runtime=trial.runtime;const before=actionSnapshot(lesson.runtime);const message=command.op==='control'?command.note:applyCommand(lesson.runtime,command);draw();const kind=actionChange(before,lesson.runtime),duration=effects.play($('svg'),lesson.project,lesson.runtime,kind);$('#practice-feedback').textContent=message;addReadings(dialog);await new Promise(r=>setTimeout(r,Math.max(400,duration)));}
   if(current!==generation)return;seen.add(op);try{localStorage.setItem(STORE,JSON.stringify([...seen]));}catch{toast('れんしゅうの きろくを のこせなかったよ');}done=true;$('#practice-feedback').textContent=COMMAND_PRACTICE[op].result;b.textContent='もういちど ためす';$('[data-practice-done]').hidden=false;addReadings(dialog);
  }catch(error){$('#practice-feedback').textContent=error.message;}finally{if(current===generation){busy=false;b.disabled=false;}}
 };
 dialog.addEventListener('close',()=>{if(!dialog.open)cancel();});
 return {open,known:op=>seen.has(op),next:commands=>firstUnpracticed(commands,seen)};
}
