(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {bit,toggle,pitches,encode,decode,open,seal,format}=Light02;
  const frameButtons=[],history=[],grid=$('picture'),staff=$('score');
  let zh=navigator.language.toLowerCase().startsWith('zh'),sound=true,step=0;
  let playing=false,audio,bus,started,timer,loadId=0,runId=0;
  const say=(en,cn)=>zh?cn:en;
  const cursor=new Map([[grid,[0,0]],[staff,[0,0]]]);
  const gold='#ffcb86',faint='#394963',white='#fff1d4',blue='#a4ceef';
  const now=()=>audio?audio.currentTime:performance.now()/1000;
  function message(en,cn,error=false){
    $('status').dataset.error=error;
    $('status').textContent=say(en,cn);
  }
  function example(){
    // An original 48-step punch score. Eight drawings grow from the same centre.
    const a=encode({format,score:{1:['D4','A5'],4:['E5'],6:['C6'],7:['G4'],9:['B5'],
      11:['D5'],13:['F4','A5'],15:['C5'],18:['F5'],20:['G5'],21:['A4'],24:['E5'],
      25:['C4','B5'],28:['G5'],29:['D5'],31:['F4','C6'],34:['A5'],36:['C5'],
      37:['E4','G5'],39:['D5'],42:['A4'],43:['D4','F5'],46:['A5']}});
    for(let n=0;n<8;n++)for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const u=x-7.5,v=y-7.5,r=Math.hypot(u,v);
      const ring=4.6+2.45*Math.cos(4*Math.atan2(v,u)+n*Math.PI/4);
      if(Math.abs(r-ring)<.65||r<1.1||Math.abs(u)===7.5&&Math.abs(v)===7.5)
        toggle(a,720+256*n+16*y+x);
    }
    return a;
  }
  let raw=example();
  const frame=()=>Math.floor(step/6);
  for(let n=0;n<8;n++){
    const b=document.createElement('button');
    b.textContent=n+1;
    b.onclick=()=>{halt();step=n*6;render();follow()};
    frameButtons.push(b);$('frames').append(b);
  }
  function labels(){
    document.documentElement.lang=zh?'zh-CN':'en';
    for(const el of document.querySelectorAll('[data-zh]')){
      el.dataset.en??=el.textContent;
      el.textContent=say(el.dataset.en,el.dataset.zh);
    }
    $('language').textContent=say('简体中文','English');
    $('language').lang=zh?'en':'zh-CN';
    $('sound').textContent=sound?say('Sound on','声音开'):say('Muted','静音');
    $('sound').setAttribute('aria-pressed',sound);
    $('play').textContent=playing?say('Ⅱ  Pause','Ⅱ 暂停'):say('▶  Play','▶ 播放');
    $('undo').disabled=!history.length;
  }
  function circle(g,x,y,r,fill){
    g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function focusCell(el,g,x,y,w,h){
    if(!el.matches(':focus-visible'))return;
    const [cx,cy]=cursor.get(el);
    g.strokeStyle=white;g.lineWidth=3;
    g.strokeRect(x+cx*w+1,y+cy*h+1,w-2,h-2);
  }
  function render(){
    const n=frame(),a=grid.getContext('2d'),b=staff.getContext('2d');
    a.clearRect(0,0,640,640);
    for(let i=0;i<256;i++){
      const x=20+40*(i%16),y=20+40*Math.floor(i/16),lit=bit(raw,720+256*n+i);
      if(lit)circle(a,x,y,18,'#ffb05422');
      circle(a,x,y,lit?11:4.5,lit?gold:faint);
    }
    focusCell(grid,a,0,0,40,40);
    b.clearRect(0,0,1800,780);
    b.fillStyle='#223249';b.fillRect(72+n*216,0,216,720);
    b.fillStyle='#9b683650';b.fillRect(72+step*36,0,36,720);
    b.font='26px Consolas,monospace';b.textAlign='center';
    for(let x=0;x<48;x++){
      if(x%6===0){
        b.fillStyle=n===x/6?gold:blue;
        b.fillText('0'+(1+x/6),180+x*36,765);
      }
      for(let y=0;y<15;y++){
        if(x===0){b.fillStyle=blue;b.fillText(pitches[y],32,y*48+33)}
        const on=bit(raw,15*x+y);
        circle(b,90+x*36,24+y*48,on?12:5,on?(step===x?white:gold):x===step?blue:faint);
      }
    }
    focusCell(staff,b,72,0,36,48);
    for(const [i,btn] of frameButtons.entries())btn.setAttribute('aria-pressed',n===i);
    $('frame-num').textContent='0'+(n+1)+' / 08';
    $('position').textContent=String(step+1).padStart(2,'0')+' / 48   ·   '+(step/4).toFixed(2)+' s';
    for(const el of [grid,staff]){
      const [x,y]=cursor.get(el);
      const index=el===grid?720+frame()*256+y*16+x:x*15+y;
      const location=el===grid?say('Picture','画面')+' '+(x+1)+', '+(y+1):
        say('Step ','列 ')+(x+1)+' · '+pitches[y];
      const label=location+' · '+(bit(raw,index)?say('On','实心'):say('Off','空心'));
      el.setAttribute('aria-label',label);
      if(el===document.activeElement&&$('cursor-label').textContent!==label)$('cursor-label').textContent=label;
    }
    if(![grid,staff].includes(document.activeElement))$('cursor-label').textContent='';
  }
  function follow(){
    const view=staff.closest('.score-window');
    const px=(90+step*36)*staff.clientWidth/1800;
    if(px<view.scrollLeft+26||px>view.scrollLeft+view.clientWidth-22)
      view.scrollLeft=px-view.clientWidth*.35;
    if(document.activeElement===staff){
      const py=(24+cursor.get(staff)[1]*48)*staff.clientHeight/780;
      if(py<view.scrollTop+20||py>view.scrollTop+view.clientHeight-22)view.scrollTop=py-view.clientHeight*.5;
    }
  }
  function halt(){
    runId++;playing=false;cancelAnimationFrame(timer);
    if(bus){bus.stop();bus=null}
    labels();
  }
  function remember(){
    loadId++;
    history.push({raw:raw.slice(),step});
    if(history.length>96)history.shift();
    $('undo').disabled=false;
  }
  function replace(next){
    halt();remember();raw=next;step=0;render();follow();
  }
  function changed(){message('Edited locally. Save a copy before leaving.','已在本机编辑，离开前请保存副本。')}
  function punch(el,x,y){
    halt();remember();
    cursor.set(el,[x,y]);
    if(el===staff){step=x;toggle(raw,x*15+y)}
    else toggle(raw,720+frame()*256+y*16+x);
    render();changed();
  }
  for(const el of [grid,staff]){
    const pic=el===grid;
    el.onfocus=el.onblur=render;
    el.onclick=e=>{
      const box=el.getBoundingClientRect();
      const x=Math.floor(((e.clientX-box.left)*el.width/box.width-(pic?0:72))/(pic?40:36));
      const y=Math.floor((e.clientY-box.top)*el.height/box.height/(pic?40:48));
      if(x>=0&&x<(pic?16:48)&&y>=0&&y<(pic?16:15))punch(el,x,y);
    };
    el.onkeydown=e=>{
      const c=cursor.get(el);
      if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)punch(el,...c);return}
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!delta)return;
      e.preventDefault();halt();
      c[0]=Math.min(pic?15:47,Math.max(0,c[0]+delta[0]));
      c[1]=Math.min(pic?15:14,Math.max(0,c[1]+delta[1]));
      if(!pic){step=c[0];follow()}
      render();
    };
  }
  $('zoom').onclick=()=>{
    const zoom=staff.closest('.score-window').classList.toggle('zoomed');
    $('zoom').setAttribute('aria-pressed',zoom);follow();
  };
  async function play(){
    if(playing){halt();return}
    const run=++runId;
    try{
      if(!audio&&window.AudioContext)audio=new AudioContext();
      if(audio&&audio.state!=='running')await audio.resume();
    }catch{audio=null}
    if(run!==runId||playing||document.hidden)return;
    if(!audio)message('Audio unavailable. Playing pictures only.','无法启用声音，仅播放画面。',true);
    playing=true;labels();started=now()-step*.25+.05;
    if(audio)bus=Player02.schedule(audio,raw,started,step,sound);
    function tick(){
      const current=Math.floor((now()-started)*4);
      if(now()>=(bus?.end??started+12)){halt();step=0;render();follow();return}
      if(current>step&&current<48){step=current;render();follow()}
      timer=requestAnimationFrame(tick);
    }
    timer=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()});
  $('play').onclick=play;
  $('stop').onclick=()=>{halt();step=0;render();follow()};
  $('sound').onclick=()=>{sound=!sound;if(bus)bus.gain.value=sound?1:0;labels()};
  $('undo').onclick=()=>{
    if(!history.length)return;
    loadId++;const state=history.pop();halt();raw=state.raw;step=state.step;render();follow();changed();
  };
  $('example').onclick=()=>{replace(example());changed()};
  $('blank').onclick=()=>{replace(new Uint8Array(346));changed()};
  $('language').onclick=()=>{zh=!zh;labels();render();hint()};
  $('load').onclick=()=>{loadId++;halt();$('file').click()};
  $('file').onchange=async()=>{
    const f=$('file').files[0];$('file').value='';
    if(!f)return;
    const id=++loadId,ext=f.name.split('.').pop().toLowerCase();
    try{
      if(f.size>65536)throw Error();
      const next=await open(new Uint8Array(await f.arrayBuffer()),ext);
      if(loadId!==id)return;
      replace(next);
      if(ext==='tl2')message('Checksum verified. Authorship unknown.','校验通过，作者身份未知。');
      else if(ext==='hex')message('ABI bytes decoded. Source and network unverified.','已解码合约返回数据，来源和网络未经验证。');
      else message('Loaded without a checksum. Check the dots.','已读入无校验数据，请核对孔位。');
    }catch{
      if(loadId===id)message('Invalid or damaged file. Your work is unchanged.','文件损坏或格式不支持，当前作品保持不变。',true);
    }
  };
  async function save(ext){
    try{
      const copy=raw.slice();
      const body=ext==='html'?await Player02.build(copy,zh):
        ext==='tl2'?await seal(copy):ext==='json'?JSON.stringify(decode(copy),null,2):copy;
      const link=document.createElement('a');
      link.download='Light-02.'+ext;
      link.href=URL.createObjectURL(new Blob([body],{type:ext==='html'?'text/html;charset=UTF-8':'application/octet-stream'}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      message('Download requested · '+link.download,'已请求下载 · '+link.download);
    }catch{message('Try JSON or raw export.','请尝试导出 JSON 或原件。',true)}
  }
  $('export').onclick=()=>save('tl2');
  $('json').onclick=()=>save('json');
  $('raw').onclick=()=>save('tlt');
  $('portable').onclick=()=>save('html');
  const reader=$('reader'),scans=$('scans'),status=$('scan-state');
  const scanErrors={
    file:['Choose a JPEG or PNG of at most 16 MiB.','请选择 16 MiB 以内的 JPEG 或 PNG。'],
    size:['Use full scans at least 1100 × 750 pixels, up to 32 MP.','使用至少 1100 × 750 像素、最多 3200 万像素的整页扫描图。'],
    code:['Enter all eight printed CRC32 digits.','请输入纸上完整的八位校验码。'],
    corners:['Keep all four square marks in view on each page.','未找到定位方块，请保留两张纸的完整四角。'],
    match:['No unique match. Check both pages, the code and scan contrast.','没有唯一匹配的结果，请检查两页、校验码和扫描对比度。'],
    other:['Could not read the images. Try flat, clear scans.','无法读取图像，请使用平整、清晰的扫描图。']
  };
  function scanBusy(busy){
    for(const el of scans.elements)if(el.id!=='cancel-scan')el.disabled=busy;
  }
  function clearScan(){
    loadId++;scans.reset();scanBusy(false);status.textContent='';status.dataset.error=false;
  }
  $('scan-open').onclick=()=>{halt();clearScan();reader.showModal()};
  $('cancel-scan').onclick=()=>reader.close();
  reader.onclose=()=>{if(!reader.open)clearScan()};
  scans.onsubmit=async e=>{
    e.preventDefault();
    const a=$('scan-one').files[0],b=$('scan-two').files[0],code=$('scan-code').value.trim();
    const id=++loadId;
    scanBusy(true);status.dataset.error=false;status.textContent=say('Reading both pages…','正在核对两页孔位…');
    try{
      const first=await Scan02.raster(a);
      if(id!==loadId||!reader.open)return;
      const last=await Scan02.raster(b);
      if(id!==loadId||!reader.open)return;
      const {bytes:next,corrected}=Scan02.readScans(first,last,code);
      reader.close();replace(next);
      const crc=' · CRC32 '+Scan02.crc32(next);
      if(corrected)message('Corrected one bit. Check the original'+crc,'已修正一处错点，请核对原件'+crc);
      else message('Recovered 346 bytes'+crc,'读回 346 字节'+crc);
    }catch(error){
      if(id!==loadId||!reader.open)return;
      scanBusy(false);status.dataset.error=true;
      status.textContent=say(...(scanErrors[error.message]||scanErrors.other));
    }
  };
  // Millimetres. Only fixed labels and derived numeric values enter this SVG.
  function printSheets(){
    const ink='#142e41',rust='#9e4329';
    const checksum=Scan02.crc32(raw);
    const text=(x,y,s,size=3,color=ink,anchor='start')=>
      '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+color+'">'+s+'</text>';
    const dot=(x,y,i)=>'<circle cx="'+x+'" cy="'+y+'" '+
      (bit(raw,i)?'r=".96" fill="'+ink+'"':'r=".54" fill="none" stroke="#929fa5" stroke-width=".14"')+'/>';
    function sheet(n,body){
      let reg='';
      for(const x of [8,289])for(const y of [8,201])
        reg+='<rect x="'+(x-1.5)+'" y="'+(y-1.5)+'" width="3" height="3" fill="'+ink+'"/>';
      return '<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="209mm" viewBox="0 0 297 209" font-family="Consolas,monospace">'+reg+
        text(15,15,'THE LAST TOKEN    /    LIGHT 02    /    V1',3.5,rust)+
        text(282,15,'CRC32  '+checksum+'    /    0'+n+' OF 02',3.5,ink,'end')+
        '<path d="M15 20H282 M15 189H282 M255 197H275 M255 196V198 M275 196V198" fill="none" stroke="#657580" stroke-width=".2"/>'+
        body+text(15,198,say('Punch solid dots only. Print at 100%. Not a mechanical strip.','原尺寸打印，只打实心点。未经机械八音盒校准。'))+
        text(265,195,'20 mm',2.5,ink,'middle')+'</svg>';
    }
    let score=text(15,31,say('01   /   Paper score','01   /   透光乐谱'),6);
    let film=text(15,31,say('02   /   Picture sequence','02   /   点阵映片'),6);
    for(let n=0;n<8;n++){
      const x=23.25+68*(n%4),y=47+76*Math.floor(n/4);
      score+=text(43.5+30*n,40,'0'+(n+1),3,rust,'middle');
      film+=text(x,y-6,'0'+(n+1)+'   /   '+(n*1.5).toFixed(1)+' s',3,rust);
      for(let j=0;j<256;j++)film+=dot(x+3.1*(j%16),y+3.1*Math.floor(j/16),720+n*256+j);
    }
    for(let y=0;y<15;y++){
      score+=text(24,52+y*6,pitches[y],3.2,ink,'end')+text(273,52+y*6,pitches[y],3.2);
      for(let x=0;x<48;x++)score+=dot(31+x*5,51+y*6,15*x+y);
    }
    for(let x=0;x<48;x++)score+=text(31+x*5,145,String(x+1).padStart(2,'0'),2.3,x%6?ink:rust,'middle');
    score+=text(15,161,say('Read left to right. Play all holes in a column together. One column = 250 ms.','从左往右，同列孔同时奏响。每列 250 毫秒，每六列换一帧。'),3.6)+
      text(15,172,say('48 columns x 15 notes, C6 down to C4. Each group of 6 columns advances one frame.','共 48 列，每列从上到下为 15 个自然音，从 C6 到 C4。'),3.6)+
      text(15,182,'90 B    /    48 x 15    /    MSB FIRST    /    CRC-32 (ISO-HDLC) OVER BOTH PAGES');
    film+=text(15,182,say('8 frames x 1.5 s. Read each 16 x 16 frame in rows from the top left. Solid = 1. MSB first.','按编号每帧播放 1.5 秒。从左上角起逐行读 16 × 16 个点。实心为 1，高位在前。'));
    $('sheets').innerHTML=sheet(1,score)+sheet(2,film);
  }
  window.addEventListener('beforeprint',()=>{halt();printSheets()});
  window.addEventListener('afterprint',()=>$('sheets').replaceChildren());
  $('print').onclick=()=>window.print();
  function hint(){message('Offline · .tl2, .tlt, .hex or JSON · No auto-save','离线 · 支持 .tl2、.tlt、.hex 和 JSON，不自动保存。')}
  labels();render();hint();
})();
