import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import '../docs/light02.js';
const {format,encode,decode,open,seal}=globalThis.Light02;

test('known first and last bits for each part, with chords across byte boundaries',()=>{
  const work=decode(new Uint8Array(346));
  work.score={1:['C6','C4'],2:['C6'],48:['C4']};
  work.frames[0][0]='#...............';
  work.frames[7][15]='...............#';
  const raw=encode(work);
  const expected=new Uint8Array(346);
  expected[0]=128;expected[1]=3;expected[89]=1;expected[90]=128;expected[345]=1;
  assert.deepEqual(raw,expected);
  assert.deepEqual(decode(raw),work);
});

test('all 2768 individual dots and arbitrary simultaneous patterns round trip',()=>{
  for(let i=0;i<2768;i++){
    const raw=new Uint8Array(346);raw[Math.floor(i/8)]=2**(7-i%8);
    assert.deepEqual(encode(decode(raw)),raw);
  }
  for(const bytes of [new Uint8Array(346).fill(255),new Uint8Array(randomBytes(346))])
    assert.deepEqual(encode(decode(bytes)),bytes);
});

test('v1 rejects invalid notes, silent typos and invalid frame dimensions',()=>{
  for(const score of [[],null,{'01':['D4']},{49:[]},{0:[]},{1:['F#4']},{4:['A4','A4']},{5:'A4'}])
    assert.throws(()=>encode({format,score}));
  for(const doc of [{format},{format,frames:[]},{format,frames:Array(8).fill([])},
    {format,score:{},tempo:88},{format:'v2',score:{}}])assert.throws(()=>encode(doc));
  const work=decode(new Uint8Array(346));work.frames[2][3]='.'.repeat(15)+'0';
  assert.throws(()=>encode(work));
  assert.equal(encode({format,score:{}}).length,346);
});

test('checked envelope rejects damage without downgrading to raw mode',async()=>{
  const raw=encode({format,score:{24:['C5']}});
  const file=await seal(raw);
  assert.equal(file.length,382);
  assert.equal(Buffer.from(file.subarray(0,4)).toString(),'TLT2');
  assert.deepEqual(Buffer.from(file.subarray(350)),createHash('sha256').update(file.subarray(0,350)).digest());
  assert.deepEqual(await open(Buffer.from(file),'tl2'),raw);
  for(let i=0;i<382;i++){
    const bad=file.slice();bad[i]^=1;
    await assert.rejects(open(bad,'tl2'));
  }
  await assert.rejects(open(raw,'tl2'));
  await assert.rejects(open(file,'tlt'));
  await assert.rejects(open(new Uint8Array(65537),'json'));
  await assert.rejects(open(new Uint8Array([255]),'json'));
});

test('CLI converts both ways, prints machine-readable status and refuses overwrite',t=>{
  const folder=mkdtempSync(join(tmpdir(),'light-02-'));
  t.after(()=>rmSync(folder,{recursive:true,force:true}));
  const run=(...files)=>spawnSync(process.execPath,['scripts/light02.mjs',...files.map(f=>join(folder,f))],{encoding:'utf8'});
  writeFileSync(join(folder,'a.json'),JSON.stringify({format,score:{23:['C5']}}));
  const first=run('a.json','a.tl2');
  assert.equal(first.status,0,first.stderr);
  assert.equal(JSON.parse(first.stdout).notes,1);
  assert.equal(run('a.json','a.tl2').status,1);
  const decoded=run('a.tl2','b.json');
  assert.equal(decoded.status,0,decoded.stderr);
  assert.ok(JSON.parse(decoded.stdout).checksumVerified);
  assert.deepEqual(JSON.parse(readFileSync(join(folder,'b.json'))).score,{23:['C5']});
  assert.equal(run('b.json','c.tlt').status,0);
  assert.equal(readFileSync(join(folder,'c.tlt')).length,346);
});
