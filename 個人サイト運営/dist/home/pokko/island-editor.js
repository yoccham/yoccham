const blocked=new Set(['water','tree','rock','gate']);
const labels={grass:'くさ',path:'みち',water:'いけ',tree:'き',rock:'いわ',star:'ほし',key:'かぎ',gate:'とびら',bridge:'はし'};
const at=(p,x,y)=>p?.x===x&&p?.y===y;
const inside=(p,x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<p.size&&y<p.size;
export function selectableAt(p,x,y){if(!inside(p,x,y))return [];return [...(at(p.start,x,y)?[{kind:'start',label:'キャラクター'}]:[]),...(at(p.goal,x,y)?[{kind:'goal',label:'ゴール'}]:[]),{kind:'tile',label:labels[p.terrain[y][x]]}].map(v=>({...v,x,y}));}
export function islandSnapshot(p){return {terrain:p.terrain.map(r=>[...r]),start:{...p.start},goal:p.goal?{...p.goal}:null};}
export function restoreIsland(p,snapshot){Object.assign(p,structuredClone(snapshot));p.rules.stars=p.terrain.flat().filter(t=>t==='star').length;}
export function moveSelection(p,selection,x,y){
 if(!['free','make'].includes(p.mode))throw Error('このしまは うごかせないよ');
 if(!selection||!inside(p,selection.x,selection.y)||!inside(p,x,y))throw Error('しまの なかを えらぼう');
 const {x:sx,y:sy,kind}=selection;if(sx===x&&sy===y)return false;
 if(kind==='start'||kind==='goal'){
  if(!at(p[kind],sx,sy))throw Error('もういちど えらぼう');
  if(blocked.has(p.terrain[y][x]))throw Error('みちか くさの うえに おこう');
  p[kind]={...p[kind],x,y};return true;
 }
 if(kind!=='tile')throw Error('もういちど えらぼう');
 const from=p.terrain[sy][sx],to=p.terrain[y][x];
 if(((at(p.start,x,y)||at(p.goal,x,y))&&blocked.has(from))||((at(p.start,sx,sy)||at(p.goal,sx,sy))&&blocked.has(to)))throw Error('キャラと ゴールの したは みちに しよう');
 if(from===to)return false;
 // Swapping preserves occupied destinations and the total star count.
 p.terrain[y][x]=from;p.terrain[sy][sx]=to;return true;
}
