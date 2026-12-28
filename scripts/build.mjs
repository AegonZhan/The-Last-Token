import fs from 'node:fs';
import solc from 'solc';
const path='contracts/TheLastToken.sol';
const input={language:'Solidity',sources:{[path]:{content:fs.readFileSync(path,'utf8')}},
 settings:{optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'cancun',
 outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object','evm.methodIdentifiers']}}}};
const output=JSON.parse(solc.compile(JSON.stringify(input),{import:file=>{
 if(!/^@openzeppelin\/contracts\/[\w./-]+\.sol$/.test(file)||file.includes('..'))return {error:'Unknown import'};
 return {contents:fs.readFileSync('node_modules/'+file,'utf8')};
}}));
for(const e of output.errors??[]) {console.log(e.formattedMessage);if(e.severity==='error')process.exit(1)}
const {abi,evm}=output.contracts[path].TheLastToken;
const artifact={compiler:solc.version(),abi,init:'0x'+evm.bytecode.object,runtime:'0x'+evm.deployedBytecode.object,methods:evm.methodIdentifiers};
fs.writeFileSync('docs/contract.js','window.TLT = '+JSON.stringify(artifact)+';\n');
console.log(artifact.compiler,'runtime bytes',evm.deployedBytecode.object.length/2);
