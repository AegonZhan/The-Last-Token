import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import '../docs/light02.js';
import '../docs/scan02.js';
import '../docs/player02.js';

const {crc32,imageInfo,recover}=globalThis.Scan02;
const {build,schedule}=globalThis.Player02;
const source=Uint8Array.from({length:346},(_,i)=>(i*97+11)%256);
const code=crc32(source);

// An independent print fixture. Six pixels per millimetre, including
// the registration marks, with an optional half-turn and a small offset.
function sheet(raw,film,flip=false){
  const w=1782,h=1260,out=new Uint8Array(w*h).fill(247);
  function mark(x,y,half){
    const cx=Math.round((flip?297-x:x)*6)+4,cy=Math.round((flip?209-y:y)*6)+3;
    for(let r=cy-half;r<cy+half;r++)out.fill(28,r*w+cx-half,r*w+cx+half);
  }
  for(const x of [8,289])for(const y of [8,201])mark(x,y,9);
  const bits=[...raw].map(byte=>byte.toString(2).padStart(8,'0')).join('');
  if(!film){
    for(let x=0;x<48;x++)for(let y=0;y<15;y++)
      if(bits[x*15+y]==='1')mark(31+5*x,51+6*y,5);
  }else{
    for(let n=0;n<8;n++)for(let y=0;y<16;y++)for(let x=0;x<16;x++)
      if(bits[720+256*n+16*y+x]==='1')mark(23.25+68*(n%4)+3.1*x,47+76*Math.floor(n/4)+3.1*y,5);
  }
  return out;
}

test('standard CRC32 and recovery after swapping, turning and shifting scans',()=>{
  assert.equal(crc32(Buffer.from('123456789')),'CBF43926');
  const a=sheet(source,false),b=sheet(source,true,true);
  assert.deepEqual(recover(b,a,code.toLowerCase()),source);
  assert.deepEqual(recover(a,b,code),source);
  const blank=new Uint8Array(346);
  assert.deepEqual(recover(sheet(blank,true),sheet(blank,false),crc32(blank)),blank);
});

test('damaged and mismatched scans, bad codes and missing marks are refused',()=>{
  const a=sheet(source,false),b=sheet(source,true);
  const edited=source.slice();edited[44]^=1;
  assert.throws(()=>recover(a,a,code),/match/);
  assert.throws(()=>recover(sheet(edited,false),b,code),/match/);
  assert.throws(()=>recover(a,b,'BAD'),/code/);
  assert.throws(()=>recover(a,b,'00000000'),/match/);
  a.fill(255,0,1782*90);
  assert.throws(()=>recover(a,b,code),/corners/);
});

test('preflight image dimensions before decoding, reject SVG and incomplete headers',()=>{
  const png=Buffer.from('89504e470d0a1a0a0000000d494844520000070000000500','hex');
  assert.deepEqual(imageInfo(png),{w:1792,h:1280,mime:'image/png'});
  const jpeg=Buffer.from('ffd8ffe00008000000000000ffc0000b080500070001011100','hex');
  assert.deepEqual(imageInfo(jpeg),{w:1792,h:1280,mime:'image/jpeg'});
  for(const size of [0,127,10000,0xffffffff]){
    png.writeUInt32BE(size,16);png.writeUInt32BE(size,20);
    assert.throws(()=>imageInfo(png),/size/);
  }
  for(const bad of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    Buffer.alloc(16777217),jpeg.subarray(0,24),Buffer.alloc(30,255)])
    assert.throws(()=>imageInfo(bad),/file/);
});

test('portable player embeds only a verified file and CSP-hashed local code',async()=>{
  for(const zh of [true,false]){
    const html=await build(source,zh);
    assert.ok(html.includes(zh?'lang="zh-CN"':'lang="en"'));
    assert.doesNotMatch(html,/\s(?:src|href)\s*=|\b(?:fetch|localStorage|clipboard|eval)\b|https?:|unsafe-inline/i);
    assert.match(html,/link\.href=URL\.createObjectURL\(new Blob/);
    assert.match(html,/default-src 'none'/);
    for(const tag of ['style','script']){
      const body=html.split('<'+tag+'>')[1].split('</'+tag+'>')[0];
      const hash=createHash('sha256').update(body).digest('base64');
      assert.ok(html.includes(tag+"-src 'sha256-"+hash+"'"));
    }
    const data=Buffer.from(html.split('id="work">')[1].split('<')[0],'base64');
    assert.deepEqual(await Light02.open(data,'tl2'),source);
    assert.equal(html,await build(source,zh));
  }
});

test('playback schedules chords and the last step at the expected pitch and time',()=>{
  const notes=[];
  const audio={
    createGain:()=>({connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}),
    createOscillator:()=>({frequency:{},connect(){},start(at){notes.push([at,Math.round(this.frequency.value)])},stop(){}})
  };
  const raw=Light02.encode({format:Light02.format,score:{1:['C4','C6'],2:['A4'],48:['A5']}});
  schedule(audio,raw,10,0,true);
  assert.deepEqual(notes,[[10,1047],[10,262],[10.25,440],[21.75,880]]);
  notes.length=0;
  assert.equal(schedule(audio,raw,10,1,false).gain.value,0);
  assert.deepEqual(notes,[[10.25,440],[21.75,880]]);
});
