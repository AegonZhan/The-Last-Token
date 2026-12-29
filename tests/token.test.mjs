import test from 'node:test';
import {readFileSync} from 'node:fs';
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

test('exact UTF-8 round trip, immutable origin, receipt digest, non-transferability',async()=>{
  const {exec,address,call}=await fresh();
  const line='A "moon" 🌕 旅人 <tag> & \\';
  const {logs}=await exec(alice,address,api.encodeFunctionData('inscribe',[line]));
  const events=logs.map(([,topics,data])=>api.parseLog({topics:topics.map(t=>hexlify(t)),data:hexlify(data)}));
  assert.deepEqual(events.map(l=>l.name),['Inscribed','Transfer']);
  assert.deepEqual([...events[0].args],[1n,alice,id(line)]);
  assert.equal(await call(alice,'written',alice),1n);
  await assert.rejects(call(alice,'transferFrom',alice,bob,1n),/Soulbound/);
  await call(alice,'approve',bob,1n);
  await assert.rejects(call(bob,'safeTransferFrom(address,address,uint256)',alice,bob,1n),/Soulbound/);
  assert.equal(await call(bob,'ownerOf',1n),alice);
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
  assert.match(svg,/M227 356.*M373 356/);
  assert.match(svg,/Georgia,serif/);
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

test('control bytes and unknown motifs revert before consuming a slot',async()=>{
  const {call}=await fresh();
  for(const c of [...Array(32).keys(),127])
    await assert.rejects(call(alice,'inscribe','x'+String.fromCharCode(c)),/ControlCharacter/);
  await assert.rejects(call(alice,'inscribeWithMotif','x',4),/InvalidMotif/);
  assert.equal(await call(alice,'count'),0n);
  assert.equal(await call(alice,'inscribeWithMotif','x',3),1n);
  assert.equal(await call(alice,'motif',1n),3n);
});

test('the four exhibit images are the exact on-chain renderings of the same line',async()=>{
  const names=['dusk','indigo','slate','frost'];
  const decode=uri=>Buffer.from(uri.split(',')[1],'base64').toString();
  const {call}=await fresh();
  let shape;
  for(const [n,name] of names.entries()){
    const writer='0x'+String(n+1).repeat(40);
    const token=await call(writer,'inscribeWithMotif','I was here.',n);
    const meta=JSON.parse(decode(await call(writer,'tokenURI',token)));
    const svg=decode(meta.image);
    assert.equal(svg,readFileSync('docs/token-'+name+'.svg','utf8'));
    assert.doesNotMatch(svg,/I was here/);
    const angle=svg.match(/<g transform="rotate\((\d+) /)[1];
    assert.ok(+angle<30);
    const rhythm=svg.match(/stroke-dasharray="([^"]+)"/)[1];
    shape??=[angle,rhythm];
    assert.deepEqual([angle,rhythm],shape);
  }
});
