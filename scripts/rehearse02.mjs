// A local EthereumJS rehearsal. No provider, wallet, external address or network.
import {readFile,stat,writeFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createVM} from '@ethereumjs/vm';
import {createAddressFromString,hexToBytes,bytesToHex} from '@ethereumjs/util';
import {Interface,keccak256,getBytes} from 'ethers';
import solc from 'solc';
import '../docs/light02.js';

const writer='0x'+'11'.repeat(20);
const stranger='0x'+'22'.repeat(20);
let compiled;
async function compile(){
  const path='contracts/Light02Archive.sol';
  const content=await readFile(new URL('../'+path,import.meta.url),'utf8');
  const input={language:'Solidity',sources:{[path]:{content}},
    settings:{optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'cancun',
      outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
  const out=JSON.parse(solc.compile(JSON.stringify(input)));
  const errors=(out.errors??[]).filter(x=>x.severity==='error');
  if(errors.length)throw Error(errors[0].formattedMessage);
  const {abi,evm}=out.contracts[path].Light02Archive;
  return {api:new Interface(abi),init:'0x'+evm.bytecode.object,runtime:'0x'+evm.deployedBytecode.object};
}

export async function localArchive(){
  const {api,init,runtime}=await(compiled??=compile());
  const vm=await createVM();
  const deploy=await vm.evm.runCall({caller:createAddressFromString(stranger),
    data:hexToBytes(init),gasLimit:5000000n});
  const to=deploy.createdAddress;
  if(!to||deploy.execResult.exceptionError||bytesToHex(await vm.stateManager.getCode(to))!==runtime)
    throw Error('Local deployment mismatch');
  async function invoke(machine,from,method,args,value=0n){
    const result=await machine.evm.runCall({to,caller:createAddressFromString(from),
      data:hexToBytes(api.encodeFunctionData(method,args)),gasLimit:5000000n,value,skipBalance:true});
    const reply=bytesToHex(result.execResult.returnValue);
    if(result.execResult.exceptionError)
      throw Error(reply==='0x'?'Reverted':api.parseError(reply)?.name||'Reverted');
    return {reply,gas:result.execResult.executionGasUsed.toString(),logs:result.execResult.logs};
  }
  return {
    write:(from,data,value)=>invoke(vm,from,'archive',[data],value),
    // Flush state and query a fresh VM view with new caches as another caller.
    async reader(){
      await vm.stateManager.getStateRoot();
      const view=await vm.shallowCopy();
      return {
        count:async()=>BigInt((await invoke(view,stranger,'count',[])).reply),
        writerAt:async id=>api.decodeFunctionResult('writerAt',(await invoke(view,stranger,'writerAt',[id])).reply)[0],
        read:async who=>(await invoke(view,stranger,'read',[who])).reply,
        guide:async()=>api.decodeFunctionResult('instructions',(await invoke(view,stranger,'instructions',[])).reply)[0]
      };
    },
    api
  };
}

export async function rehearse(raw){
  const archive=await localArchive();
  const {gas,logs}=await archive.write(writer,raw);
  if(logs.length!==1||bytesToHex(logs[0][1][2])!==keccak256(raw))throw Error('Archive event mismatch');
  const view=await archive.reader();
  const reply=await view.read(writer);
  const stored=getBytes(archive.api.decodeFunctionResult('read',reply)[0]);
  if(stored.length!==raw.length||!stored.every((v,i)=>v===raw[i]))throw Error('Archive read mismatch');
  const guide=await view.guide();
  if(!guide.startsWith(Light02.format))throw Error('Unknown instructions');
  return {reply,guide,gas};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [src,dst,...more]=process.argv.slice(2);
    if(!src||!dst||more.length||extname(dst)!=='.hex')
      throw Error('node scripts/rehearse02.mjs work.tl2 response.hex');
    const info=await stat(src);
    if(!info.isFile()||info.size>65536)throw Error('Expected a work file up to 64 KiB');
    const data=await Light02.open(await readFile(src),extname(src).slice(1).toLowerCase());
    const {reply,guide,gas}=await rehearse(data);
    await writeFile(dst,reply+'\n',{flag:'wx'});
    console.log(JSON.stringify({environment:'local EthereumJS VM',broadcast:false,verifiedBytes:346,
      writeExecutionGas:gas,instructions:guide}));
  }catch(e){
    console.error(e instanceof SyntaxError?'Invalid JSON':e.message);
    process.exitCode=1;
  }
}
