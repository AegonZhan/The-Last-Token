import test from 'node:test';
import assert from 'node:assert/strict';
import {AbiCoder} from 'ethers';
import {fresh,artifact,alice,api} from './evm.mjs';
import '../docs/wallet.js';

const {perform,encode,decode,networks}=globalThis.TLTWallet;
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
      if(method==='eth_accounts'&&mode==='cancel')throw Error('Cancelled');
      if(method==='eth_accounts'&&mode==='switch')return [];
      if(method==='eth_getCode')return mode==='code'?'0x':artifact.runtime;
      if(method==='eth_call')return '0x00';
      return [alice];
    }};
    await assert.rejects(perform({...defaults,mode:'mint',address:mode==='address'?'':mode==='zero'?'0x'+'0'.repeat(40):alice,provider}));
    assert.ok(!sent.includes('eth_sendTransaction'));
  }
});
test('unknown targets never fall back to Sepolia or request wallet access',async()=>{
  let calls=0;
  const provider={request:async()=>{calls++}};
  for(const network of ['constructor','__proto__','unknown',null,''])
    await assert.rejects(perform({...defaults,mode:'deploy',provider,network}),/未知网络/);
  assert.equal(calls,0);
});

test('eth_chainId omits params and falls back to net_version when unsupported',async()=>{
  const calls=[];
  const fallback={request:async args=>{
    calls.push(args);
    if(args.method==='eth_chainId'){assert.equal('params' in args,false);throw Error('Request method eth_chainId is not supported')}
    if(args.method==='net_version')return '11155111';
    if(args.method==='eth_accounts')throw Error('stop-here');
    return '0x0';
  }};
  await assert.rejects(perform({...defaults,mode:'deploy',provider:fallback}),/stop-here/);
  assert.equal(calls[0].method,'eth_chainId');
  assert.equal(calls[1].method,'net_version');

  const broken={request:async args=>{throw Error('Request method '+args.method+' is not supported')}};
  await assert.rejects(perform({...defaults,mode:'deploy',provider:broken,lang:'en'}),/does not support Ethereum chain checks/);
  await assert.rejects(perform({...defaults,mode:'deploy',provider:broken,lang:'zh-CN'}),/不支持以太坊网络校验/);
});

const chains={sepolia:'0xaa36a7',base:'0x2105',ethereum:'0x1'};
test('a chain change after a pending receipt stops the next poll without resubmitting',async()=>{
  let polls=0,sends=0;
  const provider={request:async({method})=>{
    if(method==='eth_chainId')return polls?chains.ethereum:chains.base;
    if(method==='eth_sendTransaction'){sends++;return '0x'+'ab'.repeat(32)}
    if(method==='eth_getTransactionReceipt'){polls++;return null}
    return [alice];
  }};
  await assert.rejects(perform({...defaults,network:'base',mode:'deploy',provider}),/切换到 Base 主网/);
  assert.equal(polls,1);
  assert.equal(sends,1);
});

for(const [network,chainId] of Object.entries(chains)){
  test(network+' rejects both other chains before requesting accounts',async()=>{
    assert.equal(networks[network].chainId,chainId);
    for(const other of Object.values(chains).filter(id=>id!==chainId)){
      for(const mode of ['deploy','mint','read']){
        const calls=[];
        const provider={request:async({method})=>{calls.push(method);return other}};
        await assert.rejects(perform({...defaults,network,mode,address:alice,provider,lang:'en'}),
          new RegExp('Switch your wallet.*'+Number(chainId)));
        assert.deepEqual(calls,['eth_chainId']);
      }
    }
  });
  test(network+' stops on a network change at each step, including receipt and runtime checks',async()=>{
    for(const after of ['eth_accounts','eth_getCode','eth_call','eth_estimateGas','recheck','eth_sendTransaction','eth_getTransactionReceipt']){
      const calls=[];
      const provider={request:async({method})=>{
        if(method==='eth_chainId')return calls.includes(after)?'0xdead':chainId;
        calls.push(method==='eth_accounts'&&calls.includes(method)?'recheck':method);
        if(method==='eth_getCode')return artifact.runtime;
        if(method==='eth_call')return '0x00';
        if(method==='eth_sendTransaction')return '0x'+'aa'.repeat(32);
        if(method==='eth_getTransactionReceipt')return {status:'0x1',contractAddress:alice};
        return [alice];
      }};
      const mode=after==='eth_getTransactionReceipt'?'deploy':'mint';
      await assert.rejects(perform({...defaults,network,provider,mode,address:alice}),/切换到/);
      assert.equal(calls.at(-1),after);
    }
  });
  test(network+' rejects a deployment with even one extra runtime byte',async()=>{
    const provider={request:async({method})=>{
      if(method==='eth_chainId')return chainId;
      if(method==='eth_sendTransaction')return '0x'+'aa'.repeat(32);
      if(method==='eth_getTransactionReceipt')return {status:'0x1',contractAddress:alice};
      if(method==='eth_getCode')return artifact.runtime+'00';
      return [alice];
    }};
    await assert.rejects(perform({...defaults,network,provider,mode:'deploy'}),/不一致/);
  });
  test(network+' deploys in an independent local EVM, writes once and reads the same bytes',async()=>{
    const vm=await fresh();
    let receipt, sent=0,previous;
    const provider={request:async({method,params:[p]=[]})=>{
      if(method!=='eth_chainId')assert.equal(previous,'eth_chainId',method);
      previous=method;
      switch(method){
        case 'eth_chainId':return chainId;
        case 'eth_accounts':return [alice];
        case 'eth_estimateGas':assert.equal('chainId' in p,false);return '0x400000';
        case 'eth_sendTransaction':{
          assert.equal(p.value,'0x0');
          assert.equal('chainId' in p,false);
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
    // Omit the target for a legacy Sepolia deployment.
    const {address}=await perform({...defaults,network:network==='sepolia'?undefined:network,provider,mode:'deploy'});
    const args={...defaults,network,provider,address,motif:2};
    await assert.rejects(perform({...args,mode:'read'}),/还没有/);
    const mint=await perform({...args,mode:'mint'});
    assert.equal(mint.saved,defaults.line);
    assert.equal(mint.id,1n);
    assert.equal(mint.motif,2);
    const svg=await TLTWallet.certificate(provider,network,address,mint.id);
    const {output}=await vm.exec(alice,address,api.encodeFunctionData('tokenURI',[mint.id]));
    const [uri]=api.decodeFunctionResult('tokenURI',output);
    const meta=JSON.parse(Buffer.from(uri.split(',')[1],'base64'));
    assert.equal(svg,Buffer.from(meta.image.split(',')[1],'base64').toString());
    assert.match(svg,/THE LAST TOKEN #1/);
    assert.deepEqual(await perform({...args,mode:'read'}),mint);
    await assert.rejects(perform({...args,mode:'mint'}),/已刻过/);
    assert.equal(sent,2);
  });
}

test('inspection stays passive, connection and switching are distinct explicit actions',async()=>{
  const calls=[];
  let current;
  const provider={request:async args=>{
    calls.push(args);
    if(args.method==='eth_accounts')return [];
    if(args.method==='eth_chainId')return current;
    if(args.method==='wallet_switchEthereumChain')throw Object.assign(Error(),{code:4902});
  }};
  for(const chain of Object.values(chains)){
    current=chain;
    assert.deepEqual(await TLTWallet.inspect(provider),{account:'',chain});
    assert.deepEqual(calls.splice(0),[{method:'eth_accounts'},{method:'eth_chainId'}]);
  }
  await TLTWallet.connect(provider);
  assert.deepEqual(calls.splice(0),[{method:'eth_requestAccounts'}]);
  await assert.rejects(TLTWallet.switchNetwork(provider,'base'),{code:4902});
  assert.deepEqual(calls,[{method:'wallet_switchEthereumChain',params:[{chainId:chains.base}]}]);
});

test('tokenURI call and strict ABI, base64, UTF-8 and static SVG boundaries',async()=>{
  const abi=s=>AbiCoder.defaultAbiCoder().encode(['string'],[s]);
  const uri=data=>'data:application/json;base64,'+Buffer.from(data).toString('base64');
  const wrap=image=>abi(uri(JSON.stringify({image})));
  const picture=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
  const svg='<svg xmlns="http://www.w3.org/2000/svg"><text>星</text></svg>';
  const raw=wrap(picture(svg));
  const provider={request:async args=>{
    if(args.method==='eth_chainId')return chains.sepolia;
    assert.deepEqual(args,{method:'eth_call',params:[{to:alice,data:'0xc87b56dd'+'c'.padStart(64,'0')},'latest']});
    return raw;
  }};
  assert.equal(await TLTWallet.certificate(provider,'sepolia',alice,12n),svg);
  for(const bad of [abi('https://example.invalid'),wrap('data:image/png;base64,AA=='),
    wrap(picture([255])),abi(uri([255])),abi(uri('{')),abi('data:application/json;base64,@@@@'),
    wrap(picture(svg.replace('<text>','<script>'))),wrap(picture(svg.replace('<text>','<text onload="x">'))),
    wrap(picture(svg.replace('<text>',"<use href='https://example.invalid'/>"))),
    abi('x'.repeat(65537)),raw.slice(0,-2),raw+'00','0x'+'0'.repeat(64)+raw.slice(66)])
    assert.throws(()=>TLTWallet.decodeCertificate(bad));
});

test('closing or changing accounts during estimation cannot submit a transaction',async()=>{
  const controller=new AbortController();
  const calls=[];
  const provider={request:async({method})=>{
    calls.push(method);
    if(method==='eth_chainId')return chains.sepolia;
    if(method==='eth_accounts')return [alice];
    if(method==='eth_estimateGas')controller.abort();
  }};
  const args={...defaults,mode:'deploy',provider,signal:controller.signal};
  await assert.rejects(perform({...args,account:'0x'+'22'.repeat(20)}),/钱包地址已切换/);
  assert.ok(!calls.includes('eth_estimateGas'));
  await assert.rejects(perform({...args,account:alice}),{name:'AbortError'});
  assert.ok(calls.includes('eth_estimateGas'));
  assert.ok(!calls.includes('eth_sendTransaction'));
  assert.ok(!calls.includes('eth_requestAccounts'));
});
