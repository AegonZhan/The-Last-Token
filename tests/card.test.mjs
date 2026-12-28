import test from 'node:test';
import assert from 'node:assert/strict';
import '../docs/card.js';

const card=globalThis.TLTCard.card;
// Decode only the printed discs, without looking at the title, desc or text.
function decode(svg){
  const bytes=[];
  for(const band of svg.matchAll(/<g data-strip="\d+"[^>]*>(.*?)<\/g>/gs)){
    const cells=new Map();
    for(const dot of band[1].matchAll(/<circle cx="(\d+)" cy="(\d+)" r="[\d.]+" fill="([^"]+)"/g)){
      const [,x,y,fill]=dot;
      const col=cells.get(+x)||[];
      col.push({y:+y,lit:fill!=='none'});
      cells.set(+x,col);
    }
    const xs=[...cells.keys()].sort((a,b)=>a-b);
    for(const [index,x] of xs.entries()){
      if(index)assert.ok(x-xs[index-1]>=46);
      const col=cells.get(x).sort((a,b)=>a.y-b.y);
      assert.equal(col.length,8);
      for(let j=1;j<8;j++)assert.ok(col[j].y-col[j-1].y>=46);
      bytes.push(col.reduce((v,dot)=>v*2+Number(dot.lit),0));
    }
  }
  return new TextDecoder('utf8',{fatal:true}).decode(Uint8Array.from(bytes));
}

test('decode the print geometry alone, including a split UTF-8 code point',()=>{
  for(const s of ['a','a'.repeat(48),'a'.repeat(47)+'雪','€'.repeat(32),'🐈'.repeat(24),
    '唉，光落在纸上。','Les étoiles','a & b < c > d','光\u0301 / 𝄞','  x  ']){
    const svg=card(s);
    assert.equal(decode(svg),s);
    assert.equal(svg,card(s));
    assert.match(svg,/width="270mm" height="180mm"/);
    assert.equal(svg.match(/data-strip=/g).length,Math.ceil(Buffer.byteLength(s)/48));
  }
});

test('one printable line, escaped, no executable or remote elements',()=>{
  const s='</desc><script>alert("x")</script>&';
  const svg=card(s);
  assert.equal(decode(svg),s);
  assert.doesNotMatch(svg,/<script|<image|<foreignObject|href=|onload=|url\(/i);
  for(const invalid of ['','    ','x'.repeat(97),'one\ntwo','\u0001','\uD800'])
    assert.throws(()=>card(invalid));
});
