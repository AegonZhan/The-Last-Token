import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../docs/card.js';

const card=globalThis.TLTCard.card;
test('English and Chinese cards preserve the same dots and require exact artwork',()=>{
  const text='I was here.';
  const en=card(text,'slate','en'),zh=card(text,'slate');
  assert.match(en,/LIGHT CARD/);
  assert.match(zh,/透光星图/);
  assert.equal(decode(en),decode(zh));
  assert.deepEqual(TLTCard.readArtwork(en),{text,motif:'slate'});
  assert.throws(()=>TLTCard.readArtwork(en.replace('Pierce solid dots','Pierce all dots')));
});

test('the downloadable example still opens with the current reader',()=>{
  const example=readFileSync(new URL('../docs/example.svg',import.meta.url),'utf8');
  assert.equal(globalThis.TLTCard.readCard(example),'I was here.');
  assert.equal(TLTCard.readArtwork(example).motif,'indigo');
});

test('all four motifs are canonical and the attribute is never trusted',()=>{
  const text='雨 & <script>  '+ '星'.repeat(16);
  for(const motif of ['dusk','indigo','slate','frost']){
    const svg=card(text,motif);
    assert.deepEqual(TLTCard.readArtwork(svg),{text,motif});
    assert.equal(decode(svg),text);
    assert.throws(()=>TLTCard.readCard(svg.replace(motif,'constructor')));
    assert.throws(()=>TLTCard.readCard(svg.replace(motif,motif==='slate'?'dusk':'slate')));
    assert.throws(()=>TLTCard.readCard(svg.replace(' data-tlt-motif="'+motif+'"','')));
  }
  assert.throws(()=>card(text,'__proto__'));
});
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

test('Light 01 reader preserves every length, whitespace and split characters',()=>{
  const {readCard,maxFileBytes}=globalThis.TLTCard;
  const lines=Array.from({length:96},(_,i)=>'W'.repeat(i+1));
  for(const line of [...lines,'\ufeffA','\u0301x','  星光 & <雨>  ','🐈'.repeat(24),
    'a'.repeat(47)+'星'+'b'.repeat(46),'光\u0301 / 𝄞','</desc><script>unsafe()</script>']){
    const svg=card(line);
    assert.ok(Buffer.byteLength(svg)<maxFileBytes);
    assert.equal(readCard(svg),line);
    assert.equal(readCard(svg.replaceAll('\n','\r\n')),line);
  }
});

test('reader rejects altered text, geometry, dots, scripts and partial files',()=>{
  const {readCard,maxFileBytes}=globalThis.TLTCard;
  const original=card('A'.repeat(49));
  const flipped=original.replace('r="8.5" fill="#192f42"','r="7" fill="none"');
  for(const bad of [null,'', 'A'.repeat(maxFileBytes+1),original.slice(0,-1),
    original.replace('<desc>A','<desc>B'),original.replace('>AAAA','>BAAA'),
    original.replace('data-strip="2"','data-strip="1"'),flipped,
    original.replace('cy="923"','cy="924"'),original+original,
    original.replace('<svg ','<svg onload="alert(1)" '),
    original.replace('</svg>','<image href="https://example.invalid/"/></svg>')]){
    assert.notEqual(bad,original);
    assert.throws(()=>readCard(bad),/Light 01/);
  }
});
