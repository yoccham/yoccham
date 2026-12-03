export const SHOP_PRODUCTS={juice:'ジュース',jam:'ジャム',cake:'ケーキ',ice:'アイス',pudding:'プリン',parfait:'パフェ'};
export const SHOP_COMMANDS={make:'つくる',price:'ねだんをつける',say:'おはなし',sell:'わたす',set:'へんすうに いれる',add:'へんすうを ふやす',use:'へんすうで ねだんをつける'};
export const SHOP_CATALOG={flowers:{name:'おはなの はち',cost:8,kind:'decoration',icon:'flower'},bunting:{name:'さんかくガーランド',cost:12,kind:'decoration',icon:'flag'},lights:{name:'ほしの ライト',cost:18,kind:'decoration',icon:'star'},pudding:{name:'プリン',cost:10,kind:'product',icon:'fruitRed'},parfait:{name:'パフェ',cost:20,kind:'product',icon:'fruitBlue'}};
export const BASE_PRODUCTS=['juice','jam','cake','ice'];
export function shopSkills(completed=[]){const cleared=new Set(completed);return {repeat:Array.from({length:9},(_,i)=>`stage-${12+i}`).some(id=>cleared.has(id)),variable:Array.from({length:9},(_,i)=>`stage-${32+i}`).some(id=>cleared.has(id))};}
export function createShop(){return {format:'garden-shop',version:1,id:crypto.randomUUID(),name:'わたしのおみせ',color:'#d79567',keeper:'pokko',rule:null,batch:1,decorations:[]};}
export function shopCommand(op){if(!Object.hasOwn(SHOP_COMMANDS,op))throw Error('めいれいを えらぼう');return {id:crypto.randomUUID(),op,...(op==='make'?{product:'juice'}:op==='price'||op==='set'?{value:2}:op==='add'?{value:1}:op==='say'?{text:'ありがとう'}:{})};}
export function validateShop(raw){
 const fail=()=>{throw Error('おみせの ファイルを たしかめよう');};
 if(!raw||raw.format!=='garden-shop'||raw.version!==1||typeof raw.id!=='string'||!/^[\w-]{1,80}$/.test(raw.id)||typeof raw.name!=='string'||raw.name.length>60||!/^#[\da-f]{6}$/i.test(raw.color)||!['pokko','cat','bunny'].includes(raw.keeper))fail();
 const p={format:'garden-shop',version:1,id:raw.id,name:raw.name,color:raw.color,keeper:raw.keeper,rule:null,batch:raw.batch??1,decorations:raw.decorations??[]};
 if(!Number.isInteger(p.batch)||p.batch<1||p.batch>5||!Array.isArray(p.decorations)||p.decorations.length>3||new Set(p.decorations).size!==p.decorations.length||p.decorations.some(id=>SHOP_CATALOG[id]?.kind!=='decoration'))fail();p.decorations=[...p.decorations];
 if(raw.rule!==null){if(!raw.rule||!['red','blue'].includes(raw.rule.color))fail();const ids=new Set();p.rule={color:raw.rule.color};for(const branch of ['body','elseBody']){const arr=raw.rule[branch];if(!Array.isArray(arr)||arr.length>20)fail();p.rule[branch]=arr.map(c=>{if(!c||typeof c.id!=='string'||!/^[\w-]{1,80}$/.test(c.id)||ids.has(c.id)||!Object.hasOwn(SHOP_COMMANDS,c.op))fail();ids.add(c.id);const result={id:c.id,op:c.op};if(c.op==='make'){if(!Object.hasOwn(SHOP_PRODUCTS,c.product))fail();result.product=c.product;}if(['price','set','add'].includes(c.op)){if(!Number.isInteger(c.value)||c.value<(c.op==='add'?-99:1)||c.value>99)fail();result.value=c.value;}if(c.op==='say'){if(typeof c.text!=='string'||c.text.length>60)fail();result.text=c.text;}return result;});}}
 return p;
}
export function copyShop(raw){const p=validateShop(raw);p.id=crypto.randomUUID();p.name=(p.name+' のつづき').slice(0,60);if(p.rule)for(const key of ['body','elseBody'])p.rule[key]=p.rule[key].map(c=>({...c,id:crypto.randomUUID()}));return p;}
export function serveShop(raw,fruit,{variable=true,products=Object.keys(SHOP_PRODUCTS)}={}){
 const p=validateShop(raw);if(!['red','blue'].includes(fruit))throw Error('くだものを えらぼう');
 const state={fruit,branch:null,product:null,price:null,variable:null,sold:false,message:'',trace:[],error:null};
 if(!p.rule)return {...state,success:false,error:'「もし」を おいてみよう'};
 state.branch=fruit===p.rule.color?'body':'elseBody';
 const label=fruit==='red'?'あか':'あお';state.trace.push({id:'condition',note:label+'だから '+(state.branch==='body'?'「もし」の なかへ':'「そうでなければ」の なかへ'),product:null,price:null,variable:null,sold:false,message:''});
 for(const c of p.rule[state.branch]){
  let note='';
  if(['set','add','use'].includes(c.op)&&!variable){state.error='へんすうの ステージ32〜40を ひとつ クリアしよう';break;}
  if(c.op==='make'){if(state.sold){state.error='「わたす」は さいごに おこう';break;}if(!products.includes(c.product)){state.error=SHOP_PRODUCTS[c.product]+'を おかいもので ふやそう';break;}state.product=c.product;state.price=null;note=SHOP_PRODUCTS[c.product]+'を つくったよ';}
  if(c.op==='set'){state.variable=c.value;note='へんすう「ねだん」に '+c.value+'を いれたよ';}
  if(c.op==='add'){if(state.variable===null){state.error='まず へんすうに あたいを いれよう';break;}const next=state.variable+c.value;if(next<1||next>99){state.error='ねだんは 1〜99に しよう';break;}state.variable=next;note='へんすう「ねだん」が '+next+'に なったよ';}
  if(c.op==='price'||c.op==='use'){if(!state.product||state.sold){state.error='つくってから ねだんを つけよう';break;}if(c.op==='use'&&state.variable===null){state.error='まず へんすうに あたいを いれよう';break;}state.price=c.op==='use'?state.variable:c.value;note=state.price+'コインに したよ';}
  if(c.op==='say'){state.message=c.text;note=c.text||'おはなし';}
  if(c.op==='sell'){if(state.sold){state.error='1つの くだものは 1かいだけ わたせるよ';break;}if(!state.product){state.error='つくってから わたそう';break;}if(state.price===null){state.error='ねだんを つけてから わたそう';break;}state.sold=true;note=state.price+'コインで わたしたよ';}
  state.trace.push({id:c.id,note,product:state.product,price:state.price,variable:state.variable,sold:state.sold,message:state.message});
 }
 if(!state.sold&&!state.error)state.error=p.rule[state.branch].length?'「わたす」を いれてみよう':'この いろの めいれいを いれてみよう';
 return {...state,success:state.sold&&!state.error};
}
const emptyAccount=()=>({coins:0,earned:0,owned:[],receipts:[]});
function validateAccount(raw){if(raw===undefined)return emptyAccount();if(!raw||!Number.isSafeInteger(raw.coins)||raw.coins<0||!Number.isSafeInteger(raw.earned)||raw.earned<raw.coins||!Array.isArray(raw.owned)||raw.owned.length>Object.keys(SHOP_CATALOG).length||new Set(raw.owned).size!==raw.owned.length||raw.owned.some(id=>!Object.hasOwn(SHOP_CATALOG,id))||!Array.isArray(raw.receipts)||raw.receipts.length>200||raw.receipts.some(id=>typeof id!=='string'||!/^[\w-]{1,80}$/.test(id)))throw Error('おさいふを よめなかったよ');return structuredClone(raw);}
// Wallet, purchases, receipts and projects are committed together. A failed write changes nothing.
export function createShopStorage(storage){const key='garden-shops-v1';let draft=createShop(),saved=[],account=emptyAccount(),fault=false,original=null;
 function read(){const text=storage.getItem(key);if(!text)return null;const raw=JSON.parse(text);if(!Array.isArray(raw.saved))throw Error();return {draft:validateShop(raw.draft),saved:raw.saved.map(validateShop),account:validateAccount(raw.account)};}
 try{original=storage.getItem(key);const data=read();if(data)({draft,saved,account}=data);}catch{fault=true;}
 function refresh(){if(fault)return;const data=read();if(data)({draft,saved,account}=data);}
 function write(nextDraft,nextSaved,nextAccount=account){if(fault&&original)storage.setItem(key+'-unreadable-backup',original);storage.setItem(key,JSON.stringify({version:2,draft:nextDraft,saved:nextSaved,account:nextAccount}));draft=nextDraft;saved=nextSaved;account=nextAccount;fault=false;}
 const works=p=>p.rule?[p,...saved.filter(s=>s.id!==p.id)]:saved;
 return {get fault(){return fault;},get draft(){return structuredClone(draft);},get account(){refresh();return structuredClone(account);},getSaved(){refresh();return structuredClone(saved);},persist(raw){const p=validateShop(raw);refresh();write(p,saved);},save(raw){const p=validateShop(raw);refresh();write(p,works(p));},find(id){refresh();const p=saved.find(s=>s.id===id);return p?structuredClone(p):null;},
 settle(raw,fruit,receipt,skills){const p=validateShop(raw);if(typeof receipt!=='string'||!/^[\w-]{1,80}$/.test(receipt))throw Error('おきゃくさんを たしかめよう');refresh();if(account.receipts.includes(receipt))return false;const result=serveShop(p,fruit,{variable:skills.variable,products:[...BASE_PRODUCTS,...account.owned]});if(!result.success)throw Error(result.error);const next=structuredClone(account);next.coins+=result.price;next.earned+=result.price;if(!Number.isSafeInteger(next.earned))throw Error('コインが いっぱいだよ');next.receipts=[...next.receipts,receipt].slice(-200);write(p,works(p),next);return true;},
 buy(id,raw){refresh();const item=SHOP_CATALOG[id];if(!Object.hasOwn(SHOP_CATALOG,id))throw Error('かうものを えらぼう');if(account.owned.includes(id))return false;if(account.coins<item.cost)throw Error('コインが あと '+(item.cost-account.coins)+' ひつようだよ');const next=structuredClone(account);next.coins-=item.cost;next.owned.push(id);const p=validateShop(raw);if(item.kind==='decoration'&&!p.decorations.includes(id))p.decorations.push(id);write(p,works(p),next);return p;}
 };
}
