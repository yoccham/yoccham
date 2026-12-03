import {createRuntime,executeBlocks,won,randomFruitColor} from './engine.js?v=8.1';
// Run one randomly chosen delivery with an immutable copy of the program.
export function createDeliveryRun(project,commands,color=randomFruitColor()){
 const runtime=createRuntime(project,color),iterator=executeBlocks(structuredClone(commands),runtime);
 let done=false,success=false;
 return {get runtime(){return runtime;},get success(){return success;},
  next(){if(done)return {done:true};const result=iterator.next();if(!result.done)return result;
   done=true;success=won(project,runtime);return {done:true};
  }
 };
}
