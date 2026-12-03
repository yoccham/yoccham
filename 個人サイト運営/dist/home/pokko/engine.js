export const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
export const BLOCKS={
 move:{label:'すすむ',icon:'↑',type:'move'},back:{label:'さがる',icon:'↓',type:'move'},right:{label:'みぎをむく',icon:'↱',type:'turn'},left:{label:'ひだりをむく',icon:'↰',type:'turn'},
 repeat:{label:'くりかえす',icon:'↻',type:'control'},if:{label:'もし',icon:'◇',type:'control'},jump:{label:'ジャンプ',icon:'⌁',type:'move'},bridge:{label:'はしをかける',icon:'═',type:'create'},
 fruit:{label:'くだものをひろう',icon:'◇',type:'create'},
 star:{label:'ほしをひろう',icon:'☆',type:'create'},key:{label:'かぎをひろう',icon:'⚿',type:'create'},open:{label:'とびらをあける',icon:'▯',type:'create'},
 flower:{label:'はなをさかせる',icon:'✿',type:'create'},say:{label:'おしゃべり',icon:'☏',type:'look',value:'こんにちは'},paint:{label:'じめんをぬる',icon:'▨',type:'create',value:'path'},face:{label:'むきをきめる',icon:'➤',type:'turn',value:'0'},wait:{label:'ひとやすみ',icon:'◷',type:'look'},
 set:{label:'変数にいれる',icon:'=',type:'control',name:'steps',value:2},add:{label:'変数をふやす',icon:'+',type:'control',name:'steps',value:1},repeatVar:{label:'変数のかず くりかえす',icon:'↻',type:'control',name:'steps'},
 define:{label:'関数をつくる',icon:'ƒ',type:'control',name:'walk'},call:{label:'関数をよぶ',icon:'ƒ',type:'control',name:'walk'},
 record:{label:'構造体をつくる',icon:'▦',type:'control',name:'route',value:2},copy:{label:'構造体をコピー',icon:'▦',type:'control',name:'copy',source:'route'},field:{label:'構造体の値をかえる',icon:'=',type:'control',name:'route',value:1},repeatField:{label:'構造体のかず くりかえす',icon:'↻',type:'control',name:'route'},
 class:{label:'クラスをつくる',icon:'▧',type:'control',name:'Walker'},new:{label:'インスタンスをつくる',icon:'+',type:'control',name:'buddy',source:'Walker'},invoke:{label:'メソッドをよぶ',icon:'ƒ',type:'control',name:'buddy'}
};
let seq=0;
export function block(op,extra={}){if(!Object.hasOwn(BLOCKS,op))throw Error('つかえない めいれいだよ');return {id:`b${Date.now().toString(36)}${seq++}`,op,...Object.fromEntries(['value','name','source'].filter(k=>k in BLOCKS[op]).map(k=>[k,BLOCKS[op][k]])),...(['repeatVar','repeatField','define','class'].includes(op)?{body:[]}:{}),...(op==='repeat'?{count:3,body:[]}:{}),...(op==='if'?{condition:'path',body:[],elseBody:[]}:{}),...extra};}
export const WORLDS=[
{name:'あるく',size:5,icon:'seed'}, {name:'くりかえし',size:6,icon:'flower'}, {name:'もし',size:8,icon:'puzzle'},
{name:'変数',size:10,icon:'chest'}, {name:'関数',size:12,icon:'crystal'}, {name:'構造体',size:14,icon:'mountain'}, {name:'クラス',size:16,icon:'cat'},
{name:'英語であるく',size:16,icon:'flag'}, {name:'英語でしくみ',size:16,icon:'bulb'}, {name:'英語でクラス',size:16,icon:'game'}];
const TITLES=['れんしゅう','まがりかど','ほしのみち','ふたつのカーブ','ながいみち','ジグザグ','とおまわり','ふしぎなみち','しまをぐるり','さいごのぼうけん'];
const CHAPTER_OPS=[['move','right','left','back','star'],['repeat'],['if','fruit'],['set','add','repeatVar'],['define','call'],['record','copy','field','repeatField'],['class','new','invoke'],[],[],[]];
export function allowedForStage(number){return CHAPTER_OPS.slice(0,Math.min(7,Math.ceil(number/10))).flat().filter(op=>op!=='fruit'||number>=21&&number<=30);}
function lineRoute(points){const route=[{x:points[0][0],y:points[0][1]}];for(let k=1;k<points.length;k++){const [tx,ty]=points[k];let {x,y}=route.at(-1);while(x!==tx||y!==ty){if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);route.push({x,y});}}return route;}
function direction(a,b){return DIRS.findIndex(([dx,dy])=>dx===Math.sign(b.x-a.x)&&dy===Math.sign(b.y-a.y));}
function makeStage(index){const world=Math.floor(index/10),variant=index%10,n=WORLDS[world].size,end=n-2;
 const shapes=[[[1,1],[end,1]],[[1,1],[end,1],[end,end]],[[1,end],[1,1],[end,1]],[[1,1],[end,1],[end,end],[1,end]],[[1,1],[1,end],[end,end]],[[1,1],[end,1],[end,2],[1,2],[1,end],[end,end]],[[1,1],[end,1],[end,end],[1,end],[1,3]],[[1,1],[1,end],[end,end],[end,1],[3,1]],[[1,1],[end,1],[end,end],[1,end],[1,2],[end-1,2]],[[1,1],[end,1],[end,end],[1,end],[1,3],[end-2,3]]];
 let route=lineRoute(shapes[variant]);const seen=new Set();route=route.filter(p=>{const key=p.x+','+p.y;if(seen.has(key))return false;seen.add(key);return true;});
 // Smaller islands use simple routes so adjacent waypoints always remain connected.
 if(n<=6&&variant>=5)route=lineRoute([[[1,1],[end,1],[end,end]],[[1,end],[1,1],[end,1],[end,end]],[[end,1],[1,1],[1,end],[end,end]],[[1,1],[end,1],[end,end],[1,end]],[[1,end],[1,1],[end,1]]][variant-5]);
 if(index%2===1)route=route.map(p=>({x:n-1-p.x,y:p.y}));
 if(variant>=5)for(let turn=0;turn<(variant-4)%4;turn++)route=route.map(p=>({x:n-1-p.y,y:p.x}));
 if(world>=7)for(let r=0;r<world-6;r++)route=route.map(p=>({x:n-1-p.y,y:p.x}));
 const terrain=Array.from({length:n},()=>Array(n).fill(world<3?'tree':'water'));for(const p of route)terrain[p.y][p.x]='path';
 const number=index+1,allowed=allowedForStage(number),straight=[];for(let i=1;i<route.length-1;i++)if(direction(route[i-1],route[i])===direction(route[i],route[i+1]))straight.push(i);
 const obstacle=null;
 if(obstacle&&straight.length){const j=straight[Math.floor(straight.length/2)];terrain[route[j].y][route[j].x]=obstacle;}
 if(number>=1){for(const ratio of number>=21?[.25,.65]:[.65]){const at=route[Math.max(1,Math.min(route.length-2,Math.floor(route.length*ratio)))];if(terrain[at.y][at.x]==='path')terrain[at.y][at.x]='star';}}
 if(world>=7){const extra=route[world-6];terrain[extra.y][extra.x]='star';}
 // Side pockets invite exploration without creating a shortcut through the main route.
 if(number>=15){const at=route[Math.floor(route.length/2)];for(const [dx,dy]of DIRS){const x=at.x+dx,y=at.y+dy;if(x>0&&y>0&&x<n-1&&y<n-1&&terrain[y][x]==='tree'){terrain[y][x]='grass';break;}}}
 const start={...route[0],dir:direction(route[0],route[1])},goal={...route.at(-1)},rules={stars:terrain.flat().filter(t=>t==='star').length,flowers:0};
 const solution=[];let dir=start.dir;for(let i=0;i<route.length;i++){const at=route[i],tile=terrain[at.y][at.x];if(tile==='star')solution.push(block('star'));if(tile==='key')solution.push(block('key'));if(i===route.length-1)break;const next=route[i+1],d=direction(at,next),turn=(d-dir+4)%4;if(turn===3)solution.push(block('left'));else for(let j=0;j<turn;j++)solution.push(block('right'));dir=d;const ahead=terrain[next.y][next.x];if(ahead==='gate')solution.push(block('open'));if(ahead==='water')solution.push(block('bridge'));if(ahead==='rock'){solution.push(block('jump'));i++;}else solution.push(block('move'));}
 return {id:`stage-${number}`,number,world,size:n,title:TITLES[variant],level:world<2?'beginner':world<4?'intermediate':'advanced',start,goal,terrain,rules,allowed,solution,hint:number>=41?'かぎを ひろって とびらの まえで あけよう':number>=35?'いけの まえで はしを かけよう':number>=31?'いわの まえで ジャンプしよう':number>=25?'もし ほしがあれば ひろおう':number>=21?'おなじ うごきは くりかえそう':number>=3?'ほしを ひろって はたへ いこう':'はたまでの うごきを ならべよう'};
}

function compactMoves(arr,wrap){const out=[];for(let i=0;i<arr.length;){if(arr[i].op==='move'){let end=i;while(end<arr.length&&arr[end].op==='move')end++;out.push(...wrap(end-i));i=end;}else out.push(arr[i++]);}return out;}
function fruitStage(stage){
 const v=stage.number-21,n=stage.size,j={x:3+(v%2),y:2+Math.floor(v/4)},start={x:j.x,y:6},red={x:1,y:j.y},blue={x:6,y:j.y};
 const rotate=p=>{let {x,y}=p;for(let k=0;k<v%4;k++)[x,y]=[n-1-y,x];return {x,y};};
 const terrain=Array.from({length:n},()=>Array(n).fill('tree'));
 for(const p of [...lineRoute([[start.x,start.y],[j.x,j.y]]),...lineRoute([[red.x,red.y],[blue.x,blue.y]])]){const q=rotate(p);terrain[q.y][q.x]='path';}
 const steps=n=>n===1?[block('move')]:[block('repeat',{count:n,body:[block('move')]})];
 const swapped=v%3===2,goals={red:rotate(swapped?blue:red),blue:rotate(swapped?red:blue)};
 const left=[block('left'),...steps(j.x-red.x)],right=[block('right'),...steps(blue.x-j.x)];
 return {...stage,terrain,start:{...rotate(start),dir:(3+v%4)%4},goal:goals.red,rules:{stars:0,flowers:0},delivery:{version:1,fruit:rotate(j),goals},required:['fruit','if'],textMode:false,
  title:v===0?'くだものの おとどけ れんしゅう':'くだものの おとどけ '+(v+1),
  solution:[...steps(start.y-j.y),block('fruit'),block('if',{condition:'red',body:swapped?right:left,elseBody:swapped?left:right})],
  hint:'ひろった くだものと おなじいろの はたへ とどけたら クリア',
  ...(v===0?{tutorial:{ops:['fruit','if'],tip:'くだものの いろで すすむ みちを かえよう'}}:{})};
}
function curriculum(stage){if(stage.world===2)return fruitStage(stage);const w=stage.world;let arr=stage.solution;

 if(w>=1)arr=compactMoves(arr,n=>n>1?[block('repeat',{count:n,body:[block('move')]})]:[block('move')]);
 if(w>=2)arr=arr.map(b=>b.op==='star'?block('if',{condition:'star',body:[b]}):b);
 // Each chapter has a concrete observable use of the concept on its route.
 if(stage.number===31){
  arr=[
   block('set',{value:1}),block('add'),
   block('repeatVar',{body:[block('move')]}),block('star'),
   block('repeat',{count:3,body:[block('move')]}),block('star'),
   block('repeatVar',{body:[block('move')]})
  ];
 }else if(w===3)arr=arr.flatMap(b=>b.op==='repeat'?[block('set',{value:b.count-1}),block('add'),block('repeatVar',{body:b.body})]:[b]);
 if(w===4){arr=arr.map(b=>b.op==='repeat'?{...b,body:[block('call')]}:b.op==='move'?block('call'):b);arr=[block('define',{body:[block('move')]}),...arr];}
 if(stage.number===51){
  arr=[
   block('record',{value:3}),block('copy'),block('field',{value:4}),
   block('repeatField',{name:'copy',body:[block('move')]}),block('star'),
   block('repeatField',{name:'route',body:[block('move')]}),block('star'),
   block('repeatField',{name:'route',body:[block('move')]})
  ];
 }else if(w===5)arr=arr.flatMap(b=>b.op==='repeat'?[block('record',{value:b.count}),block('copy'),block('field',{value:1}),block('repeatField',{name:'copy',body:b.body})]:[b]);
 if(w===6||w===9){
  arr=arr.map(b=>b.op==='repeat'?{...b,body:[block('invoke')]}:b.op==='move'?block('invoke'):b);
  const setup=[block('class',{body:[block('move')]}),block('new')];
  if(stage.number!==61)setup.push(block('new',{name:'friend'}));
  arr=[...setup,...arr];
 }
 if(w===7)arr=stage.solution;
 if(stage.number===81){
  arr=[
   block('set',{value:2}),block('repeatVar',{body:[block('move')]}),block('star'),
   block('move'),block('star'),
   block('add',{value:4}),block('repeatVar',{body:[block('move')]}),block('star'),
   block('repeat',{count:4,body:[block('move')]})
  ];
 }else if(w===8)arr=arr.flatMap(b=>b.op==='repeat'?[block('set',{value:b.count-1}),block('add'),block('repeatVar',{body:b.body})]:[b]);
 const needed=[[],['repeat'],['if'],['set','add','repeatVar'],['define','call'],['record','copy','field','repeatField'],['class','new','invoke'],[],['set','repeatVar'],['class','new','invoke']][w];
 stage.required=needed;stage.textMode=w>=7;stage.solution=arr;
 const tips=['すすむで１マス　まがるのは むきだけ','なかの命令を かいすうぶん くりかえす','ほしが あるときだけ ひろう','steps の数字をいれて ふやして つかう','walk という名前に うごきをまとめて よぶ','route をコピーしても べつべつの値になる','Walker は設計図　buddy と friend はべつべつの実体','move(); で１マス　turn("right"); でみぎをむく','let で変数　repeat(steps) でそのかず くりかえす','new で実体をつくって buddy.step(); で動かす'];
 stage.hint=tips[w];
 if(stage.number===61)stage.hint='Walker は設計図　buddy をつくって step で うごかす';
 if(stage.number===81)stage.hint='let で変数をつくる　+= で数をふやす　repeat(steps) でくりかえす';
 if(stage.number%10===1){stage.title=WORLDS[w].name+'の れんしゅう';stage.tutorial={ops:CHAPTER_OPS[w],tip:stage.hint};}
 return stage;
}
export const LESSONS=Array.from({length:100},(_,i)=>curriculum(makeStage(i)));
export const LEGACY={first:1,turn:2,flowers:9,repeat:21,condition:25};
export function getLesson(id){return LESSONS.find(l=>l.id===id)||LESSONS[(LEGACY[id]||1)-1];}
export function makeTerrain(size=8){return Array.from({length:size},(_,y)=>Array.from({length:size},(_,x)=>y===Math.floor(size/2)?'path':(x===size-2&&y===1?'tree':'grass')));}
export const DEFAULT_PAGE=`<!doctype html>
<html lang="ja">
<style>
body { font-family: sans-serif; background: #f5efe6; color: #365746; text-align: center; padding: 24px; }
.card { background: white; border-radius: 24px; padding: 24px; max-width: 340px; margin: auto; }
button { background: #397b59; color: white; border: 0; padding: 14px; border-radius: 20px; }
</style>
<div class="card">
<p style="font-size:48px"></p>
<h1>ポッコのページ</h1>
<p>すきなことは ゲームづくり</p>
<button id="hello">なかよくしよう</button>
<p id="message">こんにちは</p>
</div>
<script>
let count = 0;
document.querySelector('#hello').onclick = () => {
 count = count + 1;
 document.querySelector('#message').textContent = 'おはなが ' + count + ' こ さいたよ ';
};
</script>
</html>`;
export function createProject(id='stage-1',prefs={}){const stage=getLesson(id),mode=id==='free'?'free':id==='make'?'make':id==='code'?'code':'stage',size=mode==='stage'?stage.size:8;return {version:2,name:mode==='stage'?`ステージ ${stage.number}`:mode==='make'?'わたしのもんだい':'わたしのせかい',lessonId:mode==='stage'?stage.id:id,mode,level:mode==='stage'?stage.level:mode==='code'?'code':'advanced',theme:prefs.theme||'garden',character:prefs.character||'pokko',size,terrain:mode==='stage'?stage.terrain.map(r=>[...r]):makeTerrain(size),start:mode==='stage'?{...stage.start}:{x:1,y:4,dir:0},goal:mode==='stage'?{...stage.goal}:mode==='make'?{x:6,y:4}:null,rules:mode==='stage'?{...stage.rules}:{stars:0,flowers:0},allowed:mode==='stage'?[...stage.allowed]:Object.keys(BLOCKS).filter(op=>op!=='fruit'),events:{start:[],ArrowUp:[],ArrowDown:[],ArrowLeft:[],ArrowRight:[],click:[]},delivery:mode==='stage'&&stage.delivery?structuredClone(stage.delivery):null,deliveryRevision:1,englishCode:'',curriculum:4,worldCode:'くりかえす 4 {\n  はなをさかせる\n  すすむ\n}\nおしゃべり "できた"',pageCode:DEFAULT_PAGE,editor:'world'};}
export const randomFruitColor=(random=Math.random)=>random()<0.5?'red':'blue';
export function createRuntime(p,color=p.delivery?randomFruitColor():'red'){return {delivery:p.delivery?structuredClone(p.delivery):null,fruitColor:color==='blue'?'blue':'red',carrying:null,fruitAvailable:!!p.delivery,wrongGoal:false,size:p.size,x:p.start.x,y:p.start.y,dir:p.start.dir,terrain:p.terrain.map(r=>[...r]),flowers:[],collected:0,keys:0,speech:'',steps:0,blocked:false,vars:Object.create(null),functions:Object.create(null),records:Object.create(null),classes:Object.create(null),instances:Object.create(null),used:new Set()};}
const blocked=['water','tree','rock','gate'];
export function ahead(s,steps=1){const [dx,dy]=DIRS[s.dir];return {x:s.x+dx*steps,y:s.y+dy*steps};}
export function inside(s,p){return p.x>=0&&p.y>=0&&p.x<s.size&&p.y<s.size;}
export function canMove(s,steps=1){const p=ahead(s,steps);return inside(s,p)&&!blocked.includes(s.terrain[p.y][p.x]);}
export function conditionMet(c,s){if(c==='red'||c==='blue')return s.carrying===c;return c==='star'?s.terrain[s.y][s.x]==='star':c==='key'?s.terrain[s.y][s.x]==='key':c==='water'?inside(s,ahead(s))&&s.terrain[ahead(s).y][ahead(s).x]==='water':canMove(s);}
const identifier=/^[A-Za-z][A-Za-z0-9_]{0,19}$/;
function numberIn(n){if(!Number.isInteger(n)||n<0||n>1000)throw Error('かずは０〜1000だよ');return n;}
export function* executeBlocks(blocks,s,depth=0){if(depth>8)throw Error('よびだしは８だんまでだよ');for(const b of blocks){s.used.add(b.op);const note=text=>({op:'control',id:b.id,note:text});
 if(['repeat','repeatVar','repeatField'].includes(b.op)){const n=b.op==='repeat'?b.count:b.op==='repeatVar'?s.vars[b.name]:s.records[b.name]?.steps;if(!Number.isInteger(n)||n<0||n>30)throw Error('くりかえすかずを０〜30でいれよう');for(let i=0;i<n;i++){yield note(`${i+1} / ${n}`);yield* executeBlocks(b.body,s,depth+1);}}
 else if(b.op==='if'){const yes=conditionMet(b.condition,s);yield {...note(yes?'あてはまったよ':'そうでなければへ'),branch:yes?'body':'elseBody'};yield* executeBlocks(yes?b.body:(b.elseBody||[]),s,depth+1);}
 else if(b.op==='set'||b.op==='add'){if(b.op==='add'&&!Object.hasOwn(s.vars,b.name))throw Error(b.name+' をさきにつくろう');s.vars[b.name]=numberIn(b.op==='set'?Number(b.value):s.vars[b.name]+Number(b.value));yield note(b.name+' = '+s.vars[b.name]);}
 else if(b.op==='define'){s.functions[b.name]=b.body;yield note(b.name+' をおぼえたよ');}
 else if(b.op==='call'){if(!Object.hasOwn(s.functions,b.name))throw Error(b.name+' をさきにつくろう');yield note(b.name+' をよぶ');yield* executeBlocks(s.functions[b.name],s,depth+1);}
 else if(b.op==='record'){s.records[b.name]={steps:numberIn(Number(b.value))};yield note(b.name+' をつくったよ');}
 else if(b.op==='copy'){if(!Object.hasOwn(s.records,b.source))throw Error(b.source+' をさきにつくろう');s.records[b.name]={...s.records[b.source]};yield note(b.source+' → '+b.name);}
 else if(b.op==='field'){if(!Object.hasOwn(s.records,b.name))throw Error(b.name+' をさきにつくろう');s.records[b.name].steps=numberIn(Number(b.value));yield note(b.name+'.steps = '+b.value);}
 else if(b.op==='class'){s.classes[b.name]=b.body;yield note(b.name+' の設計図');}
 else if(b.op==='new'){if(!Object.hasOwn(s.classes,b.source))throw Error(b.source+' をさきにつくろう');s.instances[b.name]={className:b.source,steps:0};yield note(b.name+' がうまれたよ');}
 else if(b.op==='invoke'){const obj=s.instances[b.name];if(!obj)throw Error(b.name+' をさきにつくろう');obj.steps++;yield note(b.name+'.steps = '+obj.steps);yield* executeBlocks(s.classes[obj.className],s,depth+1);}
 else yield b;
}}
export function applyCommand(s,b){s.steps++;s.blocked=false;const at=ahead(s);switch(b.op){case'move':case'back':{const p=ahead(s,b.op==='move'?1:-1);if(inside(s,p)&&!blocked.includes(s.terrain[p.y][p.x])){s.x=p.x;s.y=p.y;if(s.delivery){const goal=Object.entries(s.delivery.goals).find(([,g])=>g.x===s.x&&g.y===s.y);if(goal&&s.carrying!==goal[0]){s.wrongGoal=true;return 'くだものと おなじいろの はたへ いこう';}}return 'すすんだよ';}s.blocked=true;return 'そこには すすめないよ';}case'right':s.dir=(s.dir+1)%4;return 'みぎを むいたよ';case'left':s.dir=(s.dir+3)%4;return 'ひだりを むいたよ';case'face':s.dir=Number(b.value);return 'むきを かえたよ';case'jump':if(canMove(s,2)&&inside(s,at)&&s.terrain[at.y][at.x]!=='gate'&&s.terrain[at.y][at.x]!=='tree'){const p=ahead(s,2);s.x=p.x;s.y=p.y;return 'ジャンプ';}s.blocked=true;return 'そこには とべないよ';case'bridge':if(inside(s,at)&&s.terrain[at.y][at.x]==='water'){s.terrain[at.y][at.x]='bridge';return 'はしが できたよ';}return 'いけの まえで つかおう';case'key':if(s.terrain[s.y][s.x]==='key'){s.keys++;s.terrain[s.y][s.x]='path';return 'かぎを ゲット';}return 'ここには かぎが ないよ';case'open':if(inside(s,at)&&s.terrain[at.y][at.x]==='gate'&&s.keys>0){s.keys--;s.terrain[at.y][at.x]='path';return 'とびらが あいたよ';}return 'かぎを もって とびらの まえへ';case'fruit':if(s.delivery&&s.fruitAvailable&&s.x===s.delivery.fruit.x&&s.y===s.delivery.fruit.y){s.carrying=s.fruitColor;s.fruitAvailable=false;return (s.carrying==='red'?'あか':'あお')+'の くだものを ひろったよ';}return s.carrying?'もう もっているよ':'くだものの マスで ひろおう';case'star':if(s.terrain[s.y][s.x]==='star'){s.collected++;s.terrain[s.y][s.x]='path';return 'ほしを ゲット';}return 'ここには ほしが ないよ';case'flower':if(s.flowers.some(f=>f.x===s.x&&f.y===s.y))return 'ここには もう はなが さいているよ';s.flowers.push({x:s.x,y:s.y});return 'はなが さいたよ';case'paint':s.terrain[s.y][s.x]=b.value;return 'じめんを ぬったよ';case'say':s.speech=b.value;return b.value;case'wait':return 'ひとやすみ';default:return '';}}
export function won(p,s){if(p.delivery){const g=p.delivery.goals[s.carrying];return !!g&&!s.wrongGoal&&s.x===g.x&&s.y===g.y&&(p.mode!=='stage'||getLesson(p.lessonId).required.every(op=>s.used.has(op)));}return !!p.goal&&s.x===p.goal.x&&s.y===p.goal.y&&s.collected>=p.rules.stars&&s.flowers.length>=p.rules.flowers&&(p.mode!=='stage'||getLesson(p.lessonId).required.every(op=>s.used.has(op)));}
const plain={'くだものをひろう':'fruit','すすむ':'move','さがる':'back','みぎをむく':'right','ひだりをむく':'left','右をむく':'right','左をむく':'left','はなをさかせる':'flower','花をさかせる':'flower','ほしをひろう':'star','星をひろう':'star','ジャンプ':'jump','はしをかける':'bridge','かぎをひろう':'key','とびらをあける':'open','まつ':'wait'};
export function parseCode(source){
 if(source.length>20000)throw Error('コードが ながすぎるよ');
 const root=[],stack=[root],elseSeen=new Set(),conditions={'みちがある':'path','道がある':'path','ほしがある':'star','星がある':'star','かぎがある':'key','いけがある':'water','くだものがあか':'red','くだものがあお':'blue'};
 for(const [i,raw]of source.split('\n').entries()){
  const line=raw.trim(),fail=()=>{throw Error(`${i+1} ぎょうめを たしかめよう`);};if(!line||line.startsWith('#')||line.startsWith('//'))continue;
  if(line==='} そうでなければ {'||line==='そうでなければ {'){if(line.startsWith('}')){if(stack.length===1)fail();stack.pop();}const previous=stack.at(-1).at(-1);if(previous?.op!=='if'||elseSeen.has(previous))fail();elseSeen.add(previous);stack.push(previous.elseBody);continue;}
  if(line==='}'){if(stack.length===1)fail();stack.pop();continue;}
  let m,b;
  if((m=line.match(/^くりかえす\s+(\d+)\s*\{$/))){const count=Number(m[1]);if(count<1||count>30)fail();b=block('repeat',{count});}
  else if((m=line.match(/^もし\s+(.+?)\s*\{$/))){if(!Object.hasOwn(conditions,m[1]))fail();b=block('if',{condition:conditions[m[1]]});}
  else if((m=line.match(/^おしゃべり\s+"([^"\n]{0,100})"$/)))b=block('say',{value:m[1]});
  else if(plain[line])b=block(plain[line]);else fail();
  stack.at(-1).push(b);if(b.body){if(stack.length>8)fail();stack.push(b.body);}
 }
 if(stack.length!==1)throw Error('さいごに } を かこう');return root;
}
export function countBlocks(arr){return arr.reduce((n,b)=>n+1+(b.body?countBlocks(b.body):0)+(b.elseBody?countBlocks(b.elseBody):0),0);}
export function validateProject(raw){if(!raw||![1,2].includes(raw.version))throw Error('さくひんファイルを えらぼう');const size=raw.size||raw.terrain?.length;if(!Number.isInteger(size)||size<5||size>16)throw Error('しまは ５〜16マスだよ');const terrainTypes=['grass','path','water','tree','star','rock','key','gate','bridge'];if(!Array.isArray(raw.terrain)||raw.terrain.length!==size||raw.terrain.some(r=>!Array.isArray(r)||r.length!==size||r.some(t=>!terrainTypes.includes(t))))throw Error('しまの データが よめないよ');
 const p=createProject(raw.lessonId),mode=raw.version===1?(raw.lessonId==='code'?'code':'free'):raw.mode;if(!['stage','free','make','solve','code'].includes(mode))throw Error('さくひんの しゅるいが よめないよ');p.mode=mode;p.version=2;p.size=size;p.name=String(raw.name||p.name).slice(0,60);p.terrain=raw.terrain.map(r=>[...r]);p.lessonId=raw.lessonId||p.lessonId;p.level=raw.level||p.level;
 if(['garden','candy','cyber'].includes(raw.theme))p.theme=raw.theme;if(['pokko','cat','bunny'].includes(raw.character))p.character=raw.character;
 const position=v=>v&&Number.isInteger(v.x)&&v.x>=0&&v.x<size&&Number.isInteger(v.y)&&v.y>=0&&v.y<size;
 if(!position(raw.start)||!Number.isInteger(raw.start.dir)||raw.start.dir<0||raw.start.dir>3)throw Error('スタートが よめないよ');p.start={x:raw.start.x,y:raw.start.y,dir:raw.start.dir};if(blocked.includes(p.terrain[p.start.y][p.start.x]))throw Error('スタートを みちに おこう');if(raw.goal!=null&&!position(raw.goal))throw Error('ゴールが よめないよ');p.goal=raw.goal?{x:raw.goal.x,y:raw.goal.y}:null;if(p.goal&&blocked.includes(p.terrain[p.goal.y][p.goal.x]))throw Error('ゴールを みちに おこう');
 p.rules=raw.rules?{stars:raw.rules.stars,flowers:raw.rules.flowers}:{stars:0,flowers:0};for(const value of Object.values(p.rules))if(!Number.isInteger(value)||value<0||value>size*size)throw Error('ゴールの きまりが よめないよ');if(p.rules.stars>p.terrain.flat().filter(t=>t==='star').length)throw Error('ほしが たりないよ');
 p.allowed=Array.isArray(raw.allowed)?[...new Set(raw.allowed)]:Object.keys(BLOCKS);if(!p.allowed.length||p.allowed.some(op=>!Object.hasOwn(BLOCKS,op)))throw Error('めいれいが よめないよ');
 let total=0;const clean=(arr,depth=0)=>{if(!Array.isArray(arr)||depth>8||arr.length>150)throw Error('めいれいが おおすぎるよ');return arr.map(b=>{if(++total>500||!b||!Object.hasOwn(BLOCKS,b.op))throw Error('めいれいが よめないよ');if((mode==='solve'||mode==='make')&&!p.allowed.includes(b.op))throw Error('この もんだいでは つかえないよ');const out=block(b.op);for(const k of ['name','source'])if(k in out){if(typeof b[k]!=='string'||!identifier.test(b[k])||['constructor','prototype','__proto__'].includes(b[k]))throw Error('なまえは英字ではじめよう');out[k]=b[k];}if(['set','add','record','field'].includes(b.op))out.value=numberIn(Number(b.value));if(['repeatVar','repeatField','define','class'].includes(b.op))out.body=clean(b.body,depth+1);if(b.op==='repeat'){if(!Number.isInteger(b.count)||b.count<1||b.count>30)throw Error('くりかえしは １〜30かいだよ');out.count=b.count;out.body=clean(b.body,depth+1);}if(b.op==='if'){if(!['path','star','key','water','red','blue'].includes(b.condition))throw Error('もし の なかを たしかめよう');out.condition=b.condition;out.body=clean(b.body,depth+1);out.elseBody=clean(b.elseBody||[],depth+1);}if(b.op==='say')out.value=String(b.value||'').slice(0,100);if(b.op==='paint'){if(!['grass','path'].includes(b.value))throw Error('じめんを たしかめよう');out.value=b.value;}if(b.op==='face'){if(!['0','1','2','3'].includes(String(b.value)))throw Error('むきを たしかめよう');out.value=String(b.value);}return out;});};if(!raw.events||typeof raw.events!=='object')throw Error('めいれいが みつからないよ');for(const key of Object.keys(p.events))p.events[key]=clean(raw.events[key]||[]);
 if(mode==='stage'&&/^stage-\d+$/.test(p.lessonId)){const stage=getLesson(p.lessonId);p.allowed=[...stage.allowed];if(JSON.stringify(p.terrain)===JSON.stringify(stage.terrain)){p.start={...stage.start};p.rules={...stage.rules};}}
 if(typeof raw.englishCode==='string'&&raw.englishCode.length<=20000)p.englishCode=raw.englishCode;p.curriculum=raw.curriculum||3;p.isDemo=raw.isDemo===true;if(typeof raw.worldCode==='string'&&raw.worldCode.length<=20000)p.worldCode=raw.worldCode;if(typeof raw.pageCode==='string'&&raw.pageCode.length<=50000)p.pageCode=raw.pageCode;p.editor=raw.editor==='page'?'page':'world';
 // Retire only the stage flower exercise; preserve creative works and unrelated draft commands.
 if(mode==='stage'){
  const withoutFlowers=arr=>arr.filter(b=>b.op!=='flower').map(b=>({...b,...(b.body?{body:withoutFlowers(b.body)}:{}),...(b.elseBody?{elseBody:withoutFlowers(b.elseBody)}:{})}));
  for(const key of Object.keys(p.events))p.events[key]=withoutFlowers(p.events[key]);
  p.englishCode=p.englishCode.split('\n').filter(line=>!/^\s*flower\(\);\s*$/.test(line)).join('\n');
  p.rules.flowers=0;p.allowed=p.allowed.filter(op=>op!=='flower');
 }
 if(mode==='stage'&&getLesson(p.lessonId).delivery){
  const stage=getLesson(p.lessonId);p.delivery=structuredClone(stage.delivery);
  p.terrain=stage.terrain.map(r=>[...r]);p.start={...stage.start};p.goal={...stage.goal};p.size=stage.size;p.rules={...stage.rules};
  if(raw.deliveryRevision!==1){p.events=Object.fromEntries(Object.keys(p.events).map(k=>[k,[]]));p.englishCode='';p.isDemo=false;}
 }else p.delivery=null;
 p.deliveryRevision=1;
 return p;}
export function puzzlePayload(p){if(!p.goal)throw Error('ゴールを おこう');const q=validateProject(p);return {format:'garden-puzzle',version:1,name:q.name,size:q.size,terrain:q.terrain,start:q.start,goal:q.goal,theme:q.theme,character:q.character,rules:q.rules,allowed:q.allowed};}
export function importPuzzle(raw){if(!raw||raw.format!=='garden-puzzle'||raw.version!==1)throw Error('もんだいファイルを えらぼう');if(!raw.goal)throw Error('ゴールが ないよ');const p=createProject('make');Object.assign(p,{name:raw.name,size:raw.size,terrain:raw.terrain,start:raw.start,goal:raw.goal,theme:raw.theme,character:raw.character,rules:raw.rules,allowed:raw.allowed,mode:'solve',lessonId:'received'});return validateProject(p);}
export function resizeProject(p,size){if(!Number.isInteger(size)||size<5||size>16)throw Error('しまは ５〜16マスだよ');const q=structuredClone(p);q.size=size;q.terrain=Array.from({length:size},(_,y)=>Array.from({length:size},(_,x)=>p.terrain[y]?.[x]||'grass'));q.start={x:Math.min(p.start.x,size-1),y:Math.min(p.start.y,size-1),dir:p.start.dir};q.terrain[q.start.y][q.start.x]='path';if(p.goal){q.goal={x:Math.min(p.goal.x,size-1),y:Math.min(p.goal.y,size-1)};if(q.goal.x===q.start.x&&q.goal.y===q.start.y)q.goal.x=(q.goal.x+1)%size;q.terrain[q.goal.y][q.goal.x]='path';}q.rules.stars=q.terrain.flat().filter(t=>t==='star').length;return q;}
export function codeFromBlocks(arr,depth=0){return arr.map(b=>{const pad='  '.repeat(depth),command=Object.keys(plain).find(k=>plain[k]===b.op);if(command)return pad+command;if(b.op==='say')return pad+'おしゃべり "'+b.value.replaceAll('"','')+'"';if(b.body)return pad+(b.op==='repeat'?`くりかえす ${b.count}`:`もし ${ {path:'みちがある',star:'ほしがある',key:'かぎがある',water:'いけがある',red:'くだものがあか',blue:'くだものがあお'}[b.condition]}`)+' {\n'+codeFromBlocks(b.body,depth+1)+'\n'+pad+'}'+(b.op==='if'&&b.elseBody?.length?' そうでなければ {\n'+codeFromBlocks(b.elseBody,depth+1)+'\n'+pad+'}':'');return pad+'# ブロックで つかう めいれい';}).join('\n');}

// A small, bounded teaching language. User source is parsed into data, never evaluated.
export function parseEnglish(source){if(typeof source!=='string'||source.length>20000)throw Error('コードがながすぎるよ');const root=[],stack=[{body:root,kind:'root'}],elseSeen=new Set();let lineNo=0,total=0;const valid=n=>identifier.test(n)&&!['constructor','prototype','__proto__'].includes(n);const name='([A-Za-z][A-Za-z0-9_]{0,19})';
 for(const raw of source.split('\n')){lineNo++;const line=raw.trim();if(!line||line.startsWith('//'))continue;const fail=()=>{throw Error(lineNo+'行目をたしかめよう');};if(line==='} else {'||line==='else {'){if(line.startsWith('}')){if(stack.length===1)fail();stack.pop();}const previous=stack.at(-1).body.at(-1);if(previous?.op!=='if'||elseSeen.has(previous))fail();elseSeen.add(previous);stack.push({body:previous.elseBody,kind:'else'});continue;}if(line==='}'||line==='};'){if(stack.length===1)fail();stack.pop();continue;}let m,b,kind='block';
 if((m=line.match(/^repeat\((\d+|[A-Za-z][A-Za-z0-9_]*(?:\.steps)?)\)\s*\{$/))){b=/^\d+$/.test(m[1])?block('repeat',{count:Number(m[1])}):m[1].endsWith('.steps')?block('repeatField',{name:m[1].slice(0,-6)}):block('repeatVar',{name:m[1]});}
 else if((m=line.match(/^if\((star|path|red|blue)\(\)\)\s*\{$/)))b=block('if',{condition:m[1]});
 else if((m=line.match(new RegExp('^function '+name+'\\(\\)\\s*\\{$'))))b=block('define',{name:m[1]});
 else if((m=line.match(new RegExp('^class '+name+'\\s*\\{$')))){b=block('class',{name:m[1]});kind='class';}
 else if(line==='step() {'&&stack.at(-1).kind==='class'){stack.push({body:stack.at(-1).body,kind:'method'});continue;}
 else if((m=line.match(new RegExp('^let '+name+' = new '+name+'\\(\\);$'))))b=block('new',{name:m[1],source:m[2]});
 else if((m=line.match(new RegExp('^let '+name+' = clone\\('+name+'\\);$'))))b=block('copy',{name:m[1],source:m[2]});
 else if((m=line.match(new RegExp('^let '+name+' = \\{ steps: (\\d+) \\};$'))))b=block('record',{name:m[1],value:Number(m[2])});
 else if((m=line.match(new RegExp('^'+name+'\\.steps = (\\d+);$'))))b=block('field',{name:m[1],value:Number(m[2])});
 else if((m=line.match(new RegExp('^let '+name+' = (\\d+);$'))))b=block('set',{name:m[1],value:Number(m[2])});
 else if((m=line.match(new RegExp('^'+name+' \\+= (\\d+);$'))))b=block('add',{name:m[1],value:Number(m[2])});
 else if((m=line.match(new RegExp('^'+name+'\\.step\\(\\);$'))))b=block('invoke',{name:m[1]});
 else if((m=line.match(/^turn\("(right|left)"\);$/)))b=block(m[1]);
 else if((m=line.match(/^(move|back|collect|fruit|flower|wait)\(\);$/)))b=block({collect:'star'}[m[1]]||m[1]);
 else if((m=line.match(new RegExp('^'+name+'\\(\\);$'))))b=block('call',{name:m[1]});else fail();
 if(++total>500)fail();for(const k of ['name','source'])if(b[k]&&!valid(b[k]))fail();if(b.count!=null&&(b.count<1||b.count>30))fail();if(typeof b.value==='number'&&(b.value<0||b.value>1000))fail();stack.at(-1).body.push(b);if(b.body){if(stack.length>=8)fail();stack.push({body:b.body,kind});}
 }if(stack.length!==1)throw Error('さいごに } をかこう');return root;
}
export function englishFromBlocks(arr,depth=0){return arr.map(b=>{const pad='  '.repeat(depth),end='\n'+pad+'}';let line;if(b.op==='repeat')line=`repeat(${b.count}) {\n${englishFromBlocks(b.body,depth+1)}${end}`;else if(b.op==='repeatVar'||b.op==='repeatField')line=`repeat(${b.name}${b.op==='repeatField'?'.steps':''}) {\n${englishFromBlocks(b.body,depth+1)}${end}`;else if(b.op==='if')line=`if(${b.condition}()) {\n${englishFromBlocks(b.body,depth+1)}${end}`+(b.elseBody?.length?` else {\n${englishFromBlocks(b.elseBody,depth+1)}${end}`:'');else if(b.op==='define')line=`function ${b.name}() {\n${englishFromBlocks(b.body,depth+1)}${end}`;else if(b.op==='class')line=`class ${b.name} {\n${pad}  step() {\n${englishFromBlocks(b.body,depth+2)}\n${pad}  }${end}`;else if(b.op==='set')line=`let ${b.name} = ${b.value};`;else if(b.op==='add')line=`${b.name} += ${b.value};`;else if(b.op==='record')line=`let ${b.name} = { steps: ${b.value} };`;else if(b.op==='copy')line=`let ${b.name} = clone(${b.source});`;else if(b.op==='field')line=`${b.name}.steps = ${b.value};`;else if(b.op==='new')line=`let ${b.name} = new ${b.source}();`;else if(b.op==='invoke')line=`${b.name}.step();`;else if(b.op==='call')line=`${b.name}();`;else if(b.op==='right'||b.op==='left')line=`turn("${b.op}");`;else line=`${b.op==='star'?'collect':b.op}();`;return pad+line;}).join('\n');}
export function lessonHints(p){const l=getLesson(p.lessonId),h=[];if(p.delivery)return ['くだものの マスで「くだものをひろう」を つかおう','「もし くだものが あか」の なかに あかい はたへの うごきを いれよう','「そうでなければ」の なかには あおい はたへの うごきを いれよう','おなじいろの はたに とどけたら クリア　ちがう いろの はたは とおらないでね'];if(p.rules.stars)h.push('ほしのマスにのって「ほしをひろう」でひろえるよ'+(l.textMode?'　英語では collect();':''));if(p.rules.flowers)h.push('「はなをさかせる」をつかおう');h.push('むきをかえるだけでは すすまないよ');if(p.terrain.flat().includes('tree'))h.push('みどりは みちのそと　ベージュのみちを あるこう');if(p.mode==='stage')h.push(l.hint);if(p.terrain.flat().includes('water'))h.push('あおいところは いけ　みちをあるこう');return h;}
