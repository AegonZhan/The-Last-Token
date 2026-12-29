import test from 'node:test';
import assert from 'node:assert/strict';
import {AbiCoder} from 'ethers';
import {fresh,artifact,alice,api} from './evm.mjs';
import '../docs/wallet.js';

const {perform,encode,decode}=globalThis.TLTWallet;
const defaults={artifact,line:'海上🌠',status:()=>{},submitted:()=>{}};
test('wallet localization preserves the default API and localizes validation and progress',async()=>{
  const args={...defaults,mode:'read',address:alice};
  await assert.rejects(perform(args),/未检测到钱包/);
  await assert.rejects(perform({...args,lang:'en'}),/No wallet found/);
  await assert.rejects(perform({...args,lang:'en',mode:'mint',line:'a\nb'}),/single line/);
  const progress=[];
  const provider={request:async()=> '0x0'};
  await assert.rejects(perform({...args,lang:'en',provider,status:msg=>progress.push(msg)}),/Switch your wallet/);
  assert.deepEqual(progress,['Checking the Sepolia network…']);
});

test('browser encoding agrees with the standard ABI encoder',()=>{
  for(const line of ['再见。','🔥'.repeat(24),'quote " \\ test','星'.repeat(32),'x'.repeat(96)]){
    const bytes=AbiCoder.defaultAbiCoder().encode(['string'],[line]);
    assert.equal('0x'+encode(line),bytes);
    assert.equal(decode(bytes),line);
  }
  for(const line of ['x\x7f','x\n','', ' ', 'a'.repeat(97),'🙂'.repeat(25)])assert.throws(()=>encode(line));
});
test('explicit motif encoding matches ABI and rejects out of range values',()=>{
  for(let n=0;n<4;n++)
    assert.equal('0x'+encode('星',n),AbiCoder.defaultAbiCoder().encode(['string','uint8'],['星',n]));
  for(const n of [-1,4,1.5,'0'])assert.throws(()=>encode('x',n));
});
test('wrong chain, incorrect runtime, missing address and rejection cannot reach send',async()=>{
  for(const mode of ['chain','code','address','zero','cancel','switch']){
    const sent=[];
    const provider={request:async({method})=>{
      sent.push(method);
      if(method==='eth_chainId')return mode==='chain'?'0x1':'0xaa36a7';
      if(method==='eth_requestAccounts'&&mode==='cancel')throw Error('Cancelled');
      if(method==='eth_accounts'&&mode==='switch')return [];
      if(method==='eth_getCode')return mode==='code'?'0x':artifact.runtime;
      if(method==='eth_call')return '0x00';
      return [alice];
    }};
    await assert.rejects(perform({...defaults,mode:'mint',address:mode==='address'?'':mode==='zero'?'0x'+'0'.repeat(40):alice,provider}));
    assert.ok(!sent.includes('eth_sendTransaction'));
  }
});
test('wallet flow deploys in the local EVM, verifies runtime, writes once and reads the same bytes',async()=>{
  const vm=await fresh();
  let receipt, sent=0;
  const provider={request:async({method,params:[p]})=>{
    switch(method){
      case 'eth_chainId':return '0xaa36a7';
      case 'eth_accounts':case 'eth_requestAccounts':return [alice];
      case 'eth_estimateGas':return '0x400000';
      case 'eth_sendTransaction':{
        assert.equal(p.value,'0x0');
        assert.equal(p.chainId,'0xaa36a7');
        if(!p.to)assert.equal(p.data,artifact.init);
        else assert.equal(p.data,api.encodeFunctionData('inscribeWithMotif',[defaults.line,2]));
        const result=await vm.exec(p.from,p.to,p.data);
        receipt={status:'0x1',contractAddress:result.address};
        sent++;
        return '0x'+'ef'.repeat(32);
      }
      case 'eth_getTransactionReceipt':return receipt;
      case 'eth_getCode':return vm.code(p);
      case 'eth_call':return (await vm.exec(alice,p.to,p.data)).output;
      default:throw Error(method);
    }
  }};
  const {address}=await perform({...defaults,provider,mode:'deploy'});
  const args={...defaults,provider,address,motif:2};
  await assert.rejects(perform({...args,mode:'read'}),/还没有/);
  const mint=await perform({...args,mode:'mint'});
  assert.equal(mint.saved,defaults.line);
  assert.equal(mint.id,1n);
  assert.equal(mint.motif,2);
  assert.deepEqual(await perform({...args,mode:'read'}),mint);
  await assert.rejects(perform({...args,mode:'mint'}),/已刻过/);
  assert.equal(sent,2);
});
