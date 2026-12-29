// A self-contained, script-free 270 × 180 mm print. One drawing unit is 0.1 mm.
(() => {
  'use strict';
  const ink='#192f42', rust='#a44927', mist='#75838a', paper='#fffcf3';
  const enc=new TextEncoder();
  const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const n=x=>Math.round(x*10)/10;
  const curve=(path,color,weight=2)=>'<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="'+weight+'"/>';
  const circle=(x,y,r,fill,extra='')=>'<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
  const label=(x,y,text,size,anchor='start',fill=ink,spacing=0)=>
    '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+fill+
    '" letter-spacing="'+spacing+'">'+text+'</text>';

  function random(bytes) {
    let seed=2166136261;
    for(const v of bytes)seed=Math.imul(seed^v,16777619);
    return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  }
  function rosette(bytes){
    const rnd=random(bytes);
    let drawing=circle(0,0,310,'none','stroke="#c9bca5" stroke-width="2" stroke-dasharray="2 11"');
    for(let j=0;j<112;j++){
      const a=j*Math.PI/56,cos=Math.cos(a),sin=Math.sin(a);
      const color=j%3===0?ink:rust;
      const radius=190+rnd()*102,inner=128+rnd()*30;
      const px=n(radius*cos),py=n(radius*sin);
      drawing+=curve('M'+n(inner*cos)+' '+n(inner*sin)+' L'+px+' '+py,color,1+rnd()*1.9);
      if(j%2===0)drawing+=circle((radius+12)*cos,(radius+12)*sin,j%4?3.2:4.6,color);
    }
    for(let k=0;k<8;k++){
      drawing+='<path fill="'+ink+'" transform="rotate('+45*k+') translate(0 -313)" d="M0 -15 Q1 -1 11 0 Q1 1 0 15 Q-1 1 -11 0 Q-1 -1 0 -15Z"/>';
    }
    drawing+=curve('M-101 -37h66m-33 0v62 M-10 -41v56h35 M35 -37h66m-33 0v62',ink,10);
    for(const x of [-68,68])drawing+='<path transform="translate('+x+' 38)" d="M0 0Q-15 24 0 24T0 0" fill="'+rust+'"/>';
    return '<g transform="translate(2150 438)">'+drawing+'</g>';
  }

  // A cell is a filled disc (1) or an empty circle (0). Strip labels are decimal.
  // Numbered groups and identical edge scales make hand alignment possible.
  function strip(bytes,offset,top){
    const len=Math.min(48,bytes.length-offset);
    const pitch=46, gap=14;
    const x=i=>135+pitch*i+gap*Math.floor(i/8);
    const y=i=>top+46*i;
    const shift=1257-(x(0)+x(len-1))/2;
    let art='<g data-strip="'+(offset/48+1)+'" transform="translate('+shift+' 0)">';
    for(let i=0;i<8;i++){
      const v=String(2**(7-i));
      art+=label(94,y(i)+8,v,23,'end',mist)+label(x(len-1)+45,y(i)+8,v,23,'start',mist);
    }
    for(let i=0;i<len;i++){
      const cx=x(i);
      if(i%8===0)art+=curve('M'+(cx-23)+' '+(top-29)+' V'+(top+350),'#c9bca5',2);
      if(i%2===0)art+='<rect x="'+(cx-20)+'" y="'+(top-21)+'" width="40" height="364" rx="17" fill="#f3efe3"/>';
      art+=label(cx,top-37,String(offset+i+1).padStart(2,'0'),21,'middle',i%8===0?rust:ink);
      const byte=bytes[offset+i];
      for(let j=0;j<8;j++){
        art+=byte&(128>>j)
          ?circle(cx,y(j),8.5,ink)
          :circle(cx,y(j),7,'none','stroke="#8e938f" stroke-width="2"');
      }
    }
    return art+'</g>';
  }

  function message(text){
    const chars=typeof Intl.Segmenter==='function'
      ?Array.from(new Intl.Segmenter('und',{granularity:'grapheme'}).segment(text),s=>s.segment)
      :Array.from(text);
    const weight=ch=>/^[\x20-\x7e]$/.test(ch)?.63:1;
    const width=chars.reduce((s,c)=>s+weight(c),0);
    const size=width<=12?111:width<=32?82:61;
    const lines=[''];let used=0;
    for(const ch of chars){
      const advance=weight(ch)*(size+4);
      if(used+advance>1440){lines.push('');used=0}
      lines[lines.length-1]+=ch; used+=advance;
    }
    // Constrain each line even when the viewer substitutes a much wider font.
    return '<g font-family="Georgia, Songti SC, SimSun, serif" fill="'+ink+'">'+lines.map((line,i)=>{
      const y=n(443+size*.32+(i-(lines.length-1)/2)*size*1.32);
      const span=Array.from(line).reduce((s,c)=>s+(size+4)*weight(c),0);
      const limit=span>940?' textLength="'+Math.min(n(span),1440)+'" lengthAdjust="spacingAndGlyphs"':'';
      return '<text x="145" y="'+y+'" font-size="'+size+'" letter-spacing="3" xml:space="preserve"'+limit+'>'+escape(line)+'</text>';
    }).join('')+'</g>';
  }

  function card(text){
    const bytes=enc.encode(text);
    if(!text.trim()||bytes.length>96||/[\u0000-\u001f\ufffe\uffff\ud800-\udfff]/u.test(text))
      throw Error('纸卡需要一行有效文字，最多 96 个 UTF-8 字节。');
    const twice=bytes.length>48;
    let body='<rect width="2700" height="1800" fill="'+paper+'"/>';
    body+=curve('M40 40H2660V1760H40Z',ink,3);
    body+=curve('M145 208H1475 M145 680H1475','#b7b3a2');
    body+=label(145,164,'THE LAST TOKEN',43,'start',ink,10);
    body+=label(1475,161,'LIGHT  /  01',29,'end',rust,4);
    body+=message(text)+rosette(bytes);
    body+=label(145,743,'透光星图',34,'start',rust,7);
    body+=label(1475,743,'UTF-8   /   '+String(bytes.length).padStart(2,'0')+' BYTES',29,'end',ink,3);
    body+=curve('M80 825H2620','#b7b3a2');
    body+='<g transform="translate(93 0)">'+strip(bytes,0,twice?923:1105);
    if(twice)body+=strip(bytes,48,1340);
    body+='</g>';
    const ly=twice?1731:1580;
    body+=circle(158,ly-9,9,ink)+label(184,ly,'1',29);
    body+=circle(265,ly-9,8,'none','stroke="'+ink+'" stroke-width="2"')+label(291,ly,'0',29);
    body+=label(393,ly,'只打实心点。按列号从左到右，每列从上到下读 8 位。',28,'start',ink,1);
    body+=label(2515,ly,'MSB FIRST   /   8 BITS PER COLUMN',24,'end',rust,2);
    if(!twice){
      body+=curve('M145 1660H245 M145 1650V1670 M245 1650V1670',ink,2);
      body+=label(269,1668,'10 mm',25)+label(2515,1668,'把纸举向光。',28,'end',ink,5);
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="270mm" height="180mm" viewBox="0 0 2700 1800" font-family="Consolas, Microsoft YaHei, monospace">'+
      '<title>TLT · 透光星图</title><desc>'+escape(text)+'</desc>'+body+'</svg>';
  }
  // Never mount or render an imported SVG. Read the dots as text, then
  // require the whole export to match a fresh drawing of those bytes.
  const maxFileBytes=128*1024;
  function readCard(source){
    const invalid=()=>{throw Error('无法核对星图。请选用未经修改的 Light 01 原始 SVG。')};
    if(typeof source!=='string'||source.length>maxFileBytes||enc.encode(source).length>maxFileBytes)invalid();
    const input=source.replace(/\r\n/g,'\n');
    const bands=input.split('<g data-strip="');
    if(bands.length!==2&&bands.length!==3)invalid();
    const bytes=[];
    for(let i=1;i<bands.length;i++){
      const end=bands[i].indexOf('</g>');
      if(end<0||!bands[i].startsWith(i+'" '))invalid();
      const grid=bands[i].slice(0,end);
      let count=0,byte=0;
      for(const dot of grid.matchAll(/<circle cx="\d+" cy="\d+" r="(?:8\.5|7)" fill="(#192f42|none)" /g)){
        if(++count>384)invalid();
        byte=(byte<<1)|Number(dot[1]===ink);
        if(count%8===0){bytes.push(byte);byte=0}
      }
      if(!count||count%8||(i===1&&bands.length===3&&count!==384))invalid();
    }
    let text;
    try{
      text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(bytes));
      if(card(text)!==input)invalid();
    }catch{invalid()}
    return text;
  }
  globalThis.TLTCard={card,readCard,maxFileBytes};
})();
