import test from 'node:test';
import assert from 'node:assert/strict';
import {id,hexlify} from 'ethers';
import {alice,bob,api,fresh,artifact} from './evm.mjs';

test('local deployment matches published runtime and ERC-721 metadata interfaces',async()=>{
  const {call,code}=await fresh();
  assert.equal(await code(),artifact.runtime);
  assert.equal(await call(alice,'name'),'The Last Token');
  assert.equal(await call(alice,'symbol'),'TLT');
  for(const interfaceID of ['0x80ac58cd','0x5b5e139f'])
    assert.equal(await call(alice,'supportsInterface',interfaceID),true);
  await assert.rejects(call(alice,'tokenURI',1n),/NonexistentToken/);
});

test('exact UTF-8 round trip, immutable origin, receipt digest, no second mint after transfer',async()=>{
  const {exec,address,call}=await fresh();
  const line='A "moon" 🌕 旅人 <tag> & \\ \n';
  const {logs}=await exec(alice,address,api.encodeFunctionData('inscribe',[line]));
  const events=logs.map(([,topics,data])=>api.parseLog({topics:topics.map(t=>hexlify(t)),data:hexlify(data)}));
  assert.deepEqual(events.map(l=>l.name),['Inscribed','Transfer']);
  assert.deepEqual([...events[0].args],[1n,alice,id(line)]);
  assert.equal(await call(alice,'written',alice),1n);
  await call(alice,'transferFrom',alice,bob,1n);
  assert.equal(await call(bob,'ownerOf',1n),bob);
  assert.equal(await call(bob,'inscription',1n),line);
  await assert.rejects(call(alice,'inscribe','again'),/AlreadyWritten/);
  assert.equal(await call(bob,'inscribe','two'),2n);
  const decode=s=>Buffer.from(s.split(',')[1],'base64').toString();
  const meta=JSON.parse(decode(await call(bob,'tokenURI',1n)));
  assert.equal(meta.description,line);
  assert.match(meta.image,/^data:image\/svg\+xml;base64,/);
  const svg=decode(meta.image);
  assert.match(svg,/stroke="#[0-9a-f]{6}"/i);
  assert.doesNotMatch(svg,/<tag>|0x[0-9a-f]{6}/i);
  assert.match(svg,/THE LAST TOKEN #1/);
});

test('0, 96, 97 bytes and nonpayable mint',async()=>{
  const {call,exec,address}=await fresh();
  for(const line of ['','a'.repeat(97),'星'.repeat(33)])
    await assert.rejects(call(alice,'inscribe',line),/InvalidLength/);
  await assert.rejects(exec(alice,address,api.encodeFunctionData('inscribe',['paid']),1n));
  assert.equal(await call(alice,'count'),0n);
  assert.equal(await call(alice,'inscribe','星'.repeat(32)),1n);
});
