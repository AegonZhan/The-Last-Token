import { createVM } from '@ethereumjs/vm';
import { createAddressFromString, hexToBytes, bytesToHex } from '@ethereumjs/util';
import { Interface } from 'ethers';
import { readFileSync } from 'node:fs';

export const artifact = JSON.parse(readFileSync('docs/contract.js','utf8').trim().slice('window.TLT = '.length,-1));
export const api = new Interface(artifact.abi);
export const alice = '0x'+'11'.repeat(20);
export const bob = '0x'+'22'.repeat(20);

export async function fresh() {
  const vm = await createVM();
  async function exec(from, to, data, value=0n) {
    const result = await vm.evm.runCall({
      caller: createAddressFromString(from),
      to: to ? createAddressFromString(to) : undefined,
      data: hexToBytes(data), gasLimit: 12000000n, value, skipBalance:true
    });
    const output = bytesToHex(result.execResult.returnValue);
    if(result.execResult.exceptionError) {
      throw Error(api.parseError(output)?.name||'Reverted');
    }
    return {output, address:result.createdAddress?.toString(), logs:result.execResult.logs};
  }
  const address=(await exec(alice,null,artifact.init)).address;
  async function call(from,method,...args) {
    const {output}=await exec(from,address,api.encodeFunctionData(method,args));
    return api.decodeFunctionResult(method,output).at(0);
  }
  async function code(target=address) {
    return bytesToHex(await vm.stateManager.getCode(createAddressFromString(target)));
  }
  return {exec,address,call,code};
}
