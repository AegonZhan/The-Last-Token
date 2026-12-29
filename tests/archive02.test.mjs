import test from 'node:test';
import assert from 'node:assert/strict';
import {getBytes,keccak256} from 'ethers';
import {bytesToHex} from '@ethereumjs/util';
import {localArchive,rehearse} from '../scripts/rehearse02.mjs';

const a='0x'+'11'.repeat(20),b='0x'+'33'.repeat(20);
const work=Uint8Array.from({length:346},(_,i)=>(i*107+1)&255);

test('the archive stores one complete work per sender, including silence',async()=>{
  const vm=await localArchive();
  const methods=[];
  vm.api.forEachFunction(f=>methods.push(f.name));
  assert.deepEqual(methods.sort(),['archive','count','instructions','read','writerAt']);
  await assert.rejects((await vm.reader()).read(a),/NoWork/);
  for(const n of [0,345,347,382])
    await assert.rejects(vm.write(a,new Uint8Array(n)),/InvalidLength/);
  await assert.rejects(vm.write(a,work,1n),/Reverted/);
  const {logs}=await vm.write(a,work);
  assert.equal(logs.length,1);
  const [,topics,data]=logs[0];
  const event=vm.api.parseLog({topics:topics.map(t=>bytesToHex(t)),data:bytesToHex(data)});
  assert.equal(event.name,'Archived');
  assert.equal(event.args.writer,a);
  assert.equal(event.args.digest,keccak256(work));
  const silence=new Uint8Array(346);
  await assert.rejects(vm.write(a,silence),/AlreadyArchived/);
  await vm.write(b,silence);
  await assert.rejects(vm.write(b,work),/AlreadyArchived/);
  const view=await vm.reader();
  assert.equal(await view.count(),2n);
  assert.equal(await view.writerAt(1),a);
  assert.equal(await view.writerAt(2),b);
  for(const [writer,raw] of [[a,work],[b,silence]])
    assert.deepEqual(getBytes(vm.api.decodeFunctionResult('read',await view.read(writer))[0]),raw);
  const guide=await view.guide();
  for(const phrase of [Light02.format,Light02.pitches.join(' '),'MSB first','250 ms','90-345','16x16','1.5 s'])
    assert.ok(guide.includes(phrase));
});

test('the browser codec accepts a fresh VM reply and rejects malformed envelopes',async()=>{
  const {reply}=await rehearse(work);
  const read=s=>Light02.open(new TextEncoder().encode(s),'hex');
  assert.equal(reply.length,834);
  assert.deepEqual(await read(reply),work);
  assert.deepEqual(await read(reply.toUpperCase()+'\r\n'),work);
  for(const bad of [reply.slice(2),reply.slice(0,-2),reply+'00',reply.slice(0,-1)+'1',
    reply.replace('20','40'),reply.replace('15a','15b'),'\ufeff'+reply,' '.repeat(4096)+reply])
    await assert.rejects(read(bad),/Invalid archive response/);
  // ABI framing does not authenticate the payload.
  assert.notDeepEqual(await read(reply.slice(0,130)+'ff'+reply.slice(132)),work);
});
