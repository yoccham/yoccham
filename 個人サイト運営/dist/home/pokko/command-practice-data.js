import {block,createProject,createRuntime,executeBlocks,applyCommand} from './engine.js?v=8.1';
export const COMMAND_PRACTICE={
 fruit:{icon:'fruitRed',tip:'くだものの うえで「くだものをひろう」を おしてみよう',result:'もっている くだものの いろを しらべられるよ'},
 star:{icon:'star',tip:'ほしの うえで「ほしをひろう」を おしてみよう',result:'あるくだけでは ひろえないよ'},
 repeat:{icon:'seed',tip:'「すすむ」を ２かい くりかえしてみよう',result:'なかの めいれいが ２かい うごいたね'},
 if:{icon:'fruitBlue',tip:'あかなら あかいはたへ　そうでなければ あおいはたへ',result:'いろを しらべて おなじいろの はたに とどけたね'},
 set:{icon:'chest',tip:'steps という はこに ２を いれよう',result:'steps に ２が はいったね'},
 add:{icon:'chest',tip:'steps の ２に １を たそう',result:'steps が ３に なったね'},
 repeatVar:{icon:'chest',tip:'steps の ２かいぶん すすもう',result:'はこの かずだけ くりかえしたね'},
 define:{icon:'crystal',tip:'「すすむ」を walk という なまえに まとめよう',result:'つくるだけでは うごかないよ'},
 call:{icon:'crystal',tip:'つくってある walk を よんでみよう',result:'まとめた めいれいが うごいたね'},
 record:{icon:'mountain',tip:'route に steps を まとめよう',result:'route.steps に ２が はいったね'},
 copy:{icon:'mountain',tip:'route を copy に コピーしよう',result:'おなじ かずを もつ べつの はこだよ'},
 field:{icon:'mountain',tip:'route.steps だけを １に かえよう',result:'コピーした copy.steps は ２のままだね'},
 repeatField:{icon:'mountain',tip:'route.steps の ２かいぶん すすもう',result:'まとまりの なかの かずを つかえたね'},
 class:{icon:'cat',tip:'１マスすすむ Walker の せっけいずを つくろう',result:'せっけいずだけでは まだ うごかないよ'},
 new:{icon:'cat',tip:'Walker から buddy を つくろう',result:'buddy は せっけいずから うまれた じったいだよ'},
 invoke:{icon:'cat',tip:'buddy の step を よんでみよう',result:'buddy.steps だけが １に なったね'}
};
export function firstUnpracticed(commands,seen){for(const b of commands){if(COMMAND_PRACTICE[b.op]&&!seen.has(b.op))return b.op;for(const key of ['body','elseBody'])if(b[key]){const op=firstUnpracticed(b[key],seen);if(op)return op;}}return null;}
export function makeCommandPractice(op,prefs={}){
 if(!Object.hasOwn(COMMAND_PRACTICE,op))throw Error('れんしゅうが みつからないよ');
 const project=createProject('free',prefs);project.size=5;project.terrain=Array.from({length:5},()=>Array(5).fill('grass'));project.terrain[2]=Array(5).fill('path');project.start={x:1,y:2,dir:0};project.goal=null;
 if(op==='star')project.terrain[2][1]='star';
 if(['fruit','if'].includes(op)){project.start={x:2,y:2,dir:3};project.delivery={version:1,fruit:{x:2,y:2},goals:{red:{x:0,y:2},blue:{x:4,y:2}}};project.goal={x:0,y:2};}
 const runtime=createRuntime(project,prefs.color),move=()=>block('move');let setup=[],commands=[block(op)];
 if(op==='repeat')commands=[block('repeat',{count:2,body:[move()]})];
 if(op==='if')commands=[block('fruit'),block('if',{condition:'red',body:[block('left'),move(),move()],elseBody:[block('right'),move(),move()]})];
 if(['add','repeatVar'].includes(op))setup=[block('set')];
 if(op==='repeatVar')commands=[block('repeatVar',{body:[move()]})];
 if(op==='define')commands=[block('define',{body:[move()]})];
 if(op==='call')setup=[block('define',{body:[move()]})];
 if(['copy','field','repeatField'].includes(op))setup=[block('record')];
 if(op==='field')setup.push(block('copy'));
 if(op==='repeatField')commands=[block('repeatField',{body:[move()]})];
 if(op==='class')commands=[block('class',{body:[move()]})];
 if(['new','invoke'].includes(op))setup=[block('class',{body:[move()]})];
 if(op==='invoke')setup.push(block('new'),block('new',{name:'friend'}));
 for(const b of executeBlocks(setup,runtime))if(b.op!=='control')applyCommand(runtime,b);
 return {project,runtime,commands};
}
