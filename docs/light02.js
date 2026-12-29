// Light 02 v1. Shared by the offline page and the optional Node CLI.
(() => {
  'use strict';
  const format='TLT-Light-02/1';
  const pitches=Object.freeze('C6 B5 A5 G5 F5 E5 D5 C5 B4 A4 G4 F4 E4 D4 C4'.split(' '));
  const magic=[84,76,84,50]; // TLT2
  function requireValue(value,message){if(!value)throw new Error(message)}
  function check(raw){
    requireValue(raw instanceof Uint8Array&&raw.length===346,'Expected 346 bytes');
  }
  const bit=(a,i)=>(a[i>>3]>>(7-(i&7)))&1;
  const toggle=(a,i)=>{a[i>>3]^=128>>(i&7)};
  function encode(work){
    requireValue(work?.format===format,'Expected '+format);
    requireValue(Object.keys(work).every(k=>['format','score','frames'].includes(k)),'Unknown field');
    requireValue('score' in work||'frames' in work,'Include score or frames');
    const raw=new Uint8Array(346);
    if('score' in work){
      requireValue(work.score&&typeof work.score==='object'&&!Array.isArray(work.score),'Expected a score object');
      for(const [tick,notes] of Object.entries(work.score)){
        requireValue(/^(?:[1-9]|[1-3][0-9]|4[0-8])$/.test(tick),'Step must be 1–48');
        requireValue(Array.isArray(notes)&&notes.length<=15&&new Set(notes).size===notes.length,'Expected distinct pitches');
        for(const name of notes){
          const row=pitches.indexOf(name);
          requireValue(row!==-1,'Unknown pitch at step '+tick);
          toggle(raw,(Number(tick)-1)*15+row);
        }
      }
    }
    if('frames' in work){
      requireValue(Array.isArray(work.frames)&&work.frames.length===8,'Expected exactly eight frames');
      for(const [n,frame] of work.frames.entries()){
        requireValue(Array.isArray(frame)&&frame.length===16,'Expected sixteen rows per frame');
        for(const [y,row] of frame.entries()){
          requireValue(typeof row==='string'&&/^[.#]{16}$/.test(row),'Use sixteen . or # per row');
          for(let x=0;x<16;x++)if(row[x]==='#')toggle(raw,720+n*256+16*y+x);
        }
      }
    }
    return raw;
  }
  function decode(raw){
    check(raw);
    const score={};
    for(let t=0;t<48;t++){
      const notes=pitches.filter((_,r)=>bit(raw,t*15+r));
      if(notes.length)score[t+1]=notes;
    }
    const frames=Array.from({length:8},(_,n)=>Array.from({length:16},(_,y)=>
      Array.from({length:16},(_,x)=>bit(raw,720+n*256+16*y+x)?'#':'.').join('')));
    return {format,score,frames};
  }
  async function digest(bytes){
    requireValue(globalThis.crypto?.subtle,'Web Crypto unavailable. Use localhost or the Node CLI.');
    return new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes));
  }
  async function seal(raw){
    check(raw);
    const data=new Uint8Array(382);
    data.set(magic);data.set(raw,4);
    data.set(await digest(data.subarray(0,350)),350);
    return data;
  }
  async function open(input,ext){
    requireValue(input instanceof Uint8Array&&input.length<=65536,'File too large');
    if(ext==='json')return encode(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(input)));
    if(ext==='tlt'){check(input);return new Uint8Array(input)}
    if(ext==='hex'){
      // Canonical ABI result for a single dynamic byte array of length 346.
      requireValue(input.length<=4096&&input.every(b=>b<128),'Invalid archive response');
      const text=new TextDecoder().decode(input).trim();
      const header='0x'+'20'.padStart(64,'0')+'15a'.padStart(64,'0');
      requireValue(/^0x[0-9a-f]{832}$/i.test(text)&&text.toLowerCase().startsWith(header)&&
        text.endsWith('0'.repeat(12)),'Invalid archive response');
      return Uint8Array.from(text.slice(130,-12).match(/../g),x=>Number.parseInt(x,16));
    }
    requireValue(ext==='tl2'&&input.length===382&&magic.every((v,i)=>input[i]===v),'Invalid Light 02 file');
    const copy=new Uint8Array(input);
    const hash=await digest(copy.subarray(0,350));
    requireValue(hash.every((v,i)=>copy[350+i]===v),'Checksum mismatch');
    return copy.slice(4,350);
  }
  globalThis.Light02=Object.freeze({format,pitches,bit,toggle,encode,decode,seal,open});
})();
