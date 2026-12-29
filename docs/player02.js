// The portable document is built only from fixed markup, audited functions
// and a 382-byte checked file. Never copy editor DOM, input names or scans.
(() => {
  'use strict';
  function schedule(audio,raw,start,step,sound){
    const bus=audio.createGain(),activeNotes=new Set();
    let end=start+12;
    bus.gain.value=sound?1:0;bus.connect(audio.destination);
    const tones=[24,23,21,19,17,16,14,12,11,9,7,5,4,2,0];
    const active=i=>raw[i>>3]&(128>>(i&7));
    for(let x=step;x<48;x++){
      const hits=tones.filter((_,y)=>active(x*15+y));
      for(const semitones of hits){
        const at=start+x*.25,osc=audio.createOscillator(),gain=audio.createGain();
        end=Math.max(end,at+1.31);
        activeNotes.add(osc);
        osc.onended=()=>activeNotes.delete(osc);
        osc.frequency.value=261.625565*2**(semitones/12);
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(.16/hits.length,at+.006);
        gain.gain.exponentialRampToValueAtTime(.0001,at+1.3);
        osc.connect(gain);gain.connect(bus);osc.start(at);osc.stop(at+1.31);
      }
    }
    return {gain:bus.gain,end,stop(){
      for(const osc of activeNotes)osc.stop();
      activeNotes.clear();
      bus.disconnect();
    }};
  }

  // Self-contained. The recipient needs no installation or network.
  async function playFile(schedule){
    'use strict';
    const $=id=>document.getElementById(id);
    const zh=document.documentElement.lang==='zh-CN';
    const label=(en,cn)=>zh?cn:en;
    let bytes;
    const canCheck=!!globalThis.crypto?.subtle?.digest;
    try{
      bytes=Uint8Array.from(atob($('work').textContent.trim()),c=>c.charCodeAt(0));
      if(bytes.length!==382||String.fromCharCode(...bytes.slice(0,4))!=='TLT2')throw Error();
      if(canCheck){
        const checksum=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.slice(0,350)));
        if(!checksum.every((value,index)=>value===bytes[350+index]))throw Error();
      }
    }catch{
      $('notice').textContent=label('Could not verify this file. Use a browser with Web Crypto.','文件校验失败，请核对原件并在支持 Web Crypto 的浏览器中打开。');
      return;
    }
    const raw=bytes.subarray(4,350),bit=i=>raw[i>>3]&(128>>(i&7));
    const ctx=$('screen').getContext('2d');
    let step=0,playing=false,sound=true,clock=null,track=null,id=0,epoch=0;
    const now=()=>clock?clock.currentTime:performance.now()/1000;
    function paint(){
      const n=Math.floor(step/6);
      ctx.clearRect(0,0,640,640);
      for(let i=0;i<256;i++){
        const x=(i%16)*40+20,y=Math.floor(i/16)*40+20,on=bit(720+n*256+i);
        ctx.fillStyle=on?'#ffda93':'#34435a';ctx.shadowColor='#ffbb6d';ctx.shadowBlur=on?16:0;
        ctx.beginPath();ctx.arc(x,y,on?11:3.5,0,2*Math.PI);ctx.fill();
      }
      $('position').textContent='0'+(n+1)+' / 08　·　'+(step/4).toFixed(2)+' s';
      $('seek').value=step;
    }
    function stop(){
      epoch++;playing=false;cancelAnimationFrame(id);
      if(track){track.stop();track=null}
      $('play').textContent=label('▶ Play','▶ 播放');
    }
    $('play').onclick=async()=>{
      if(playing){stop();return}
      const run=++epoch;
      try{
        if(!clock)clock=new AudioContext();
        await clock.resume();
      }catch{
        clock=null;
        $('notice').textContent=verification+' · '+label('Sound unavailable. Showing pictures only.','声音不可用，仅显示画面。');
      }
      if(run!==epoch||document.hidden)return;
      const start=now()+.05-step/4;
      if(clock)track=schedule(clock,raw,start,step,sound);
      playing=true;
      $('play').textContent=label('Ⅱ Pause','Ⅱ 暂停');
      function tick(){
        const t=Math.floor((now()-start)*4);
        if(now()>=(track?.end??start+12)){stop();step=0;paint();return}
        if(t>step&&t<48){step=t;paint()}
        id=requestAnimationFrame(tick);
      }
      id=requestAnimationFrame(tick);
    };
    $('seek').oninput=()=>{stop();step=Number($('seek').value);paint()};
    $('sound').onclick=()=>{
      sound=!sound;if(track)track.gain.value=sound?1:0;
      $('sound').textContent=sound?label('Mute','静音'):label('Unmute','开声音');
    };
    $('save').onclick=()=>{
      const link=document.createElement('a');
      link.download='Light-02.tl2';
      link.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
    for(const el of document.querySelectorAll('button,input'))el.disabled=false;
    paint();
    const verification=canCheck?label('Checksum matches','校验一致'):label('Unverified · Web Crypto unavailable','未校验 · 此环境缺少 Web Crypto');
    $('notice').textContent=label('Offline · 12 seconds · ','离线作品 · 12 秒 · ')+verification;
  }
  const base64=arr=>btoa(String.fromCharCode(...arr));
  const hash=async text=>base64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))));
  async function build(raw,zh){
    const data=base64(await Light02.seal(raw));
    const script=('('+playFile.toString()+')('+schedule.toString()+');').replaceAll('\r\n','\n');
    const css='*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at top,#192c48,#070c17 78%);color:#fff3db;font:15px system-ui;min-height:100vh;display:grid;place-items:center}'+
      'main{width:min(92vw,460px);padding:28px 10px;text-align:center}header,small,output{font:13px monospace;letter-spacing:.1em;color:#ffd397}canvas{display:block;width:min(100%,50vh);margin:28px auto 18px}'+
      'input{display:block;width:100%;accent-color:#ffc478;margin:16px 0 22px}nav{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}button{font:inherit;padding:12px 16px;border-radius:10px;border:1px solid #607189;color:inherit;background:#122038;cursor:pointer}'+
      'button:disabled{opacity:.45}#play{background:#ffd397;color:#101725}small{display:block;margin-top:24px;letter-spacing:0;color:#bbc7da}';
    const policy="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'sha256-"+await hash(script)+"'; style-src 'sha256-"+await hash(css)+"'";
    const text=(en,cn)=>zh?cn:en;
    return '<!doctype html><html lang="'+text('en','zh-CN')+'"><meta charset="utf-8">'+
      '<meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<title>Light 02 · The Last Token</title><style>'+css+'</style><body><main><header>THE LAST TOKEN　/　LIGHT 02</header>'+
      '<canvas id="screen" width="640" height="640" role="img" aria-label="'+text('16 by 16 light pattern','16 × 16 点阵')+'"></canvas>'+
      '<output id="position">01 / 08</output><input disabled type="range" min="0" max="47" value="0" id="seek" aria-label="'+text('Position','播放位置')+'">'+
      '<nav><button disabled id="play">'+text('▶ Play','▶ 播放')+'</button><button disabled id="sound">'+text('Mute','静音')+'</button>'+
      '<button disabled id="save">'+text('Save .tl2','保存 .tl2')+'</button></nav><small id="notice" role="status">'+text('Checking data…','正在校验…')+'</small>'+
      '<noscript>Enable JavaScript for playback.</noscript></main><script type="application/octet-stream" id="work">'+data+'</script><script>'+script+'</script></body></html>';
  }
  globalThis.Player02=Object.freeze({schedule,build});
})();
