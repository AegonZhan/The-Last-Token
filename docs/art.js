// Original procedural night landscape. Everything is generated locally from the line.
(() => {
  const view = document.querySelector('canvas');
  const ceremony=new URLSearchParams(location.search).get('ceremony')==='1';
  const themes=TLTCard.motifs;
  const recommend=text=>Object.keys(themes)[(hash(text)>>>8)%4];
  let motif=ceremony?'dusk':recommend('我来过。');
  let theme=themes[motif];
  const rgb=hex=>hex.slice(1).match(/../g).map(c=>parseInt(c,16)).join(',');
  function choose(name){
    motif=name;theme=themes[name];
    document.body.style.setProperty('--gold',theme.accent);
    document.body.style.setProperty('--cream',theme.light);
  }
  const tau = 2*Math.PI;
  const palettes = ['255,193,113','255,151,119','141,201,255','217,167,255','118,234,204'];
  function random(seed) {
    return () => {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    };
  }
  function hash(text) {
    let h=2166136261;
    for (const ch of text) h=Math.imul(h^ch.codePointAt(0),16777619);
    return h>>>0;
  }
  function layer(w,h,d) {
    const el=document.createElement('canvas');
    el.width=Math.round(w*d); el.height=Math.round(h*d);
    const g=el.getContext('2d');
    g.scale(d,d);
    return g;
  }
  function dot(g,x,y,r,c){
    g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
  }
  function glow(g,x,y,r,color,opacity) {
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,'rgba('+color+','+opacity+')');
    a.addColorStop(.27,'rgba('+color+','+(opacity*.46)+')');
    a.addColorStop(1,'rgba('+color+',0)');
    g.fillStyle=a; g.fillRect(x-r,y-r,2*r,2*r);
  }
  function stroke(g,x,y,x1,y1,c,size) {
    g.strokeStyle=c; g.lineWidth=size;
    g.beginPath(); g.moveTo(x,y); g.lineTo(x1,y1); g.stroke();
  }
  function star(g,x,y,r) {
    glow(g,x,y,r*2,rgb(theme.accent),.26);
    g.fillStyle=theme.light;
    g.beginPath();
    for(let i=0;i<8;i++){
      const a=i*tau/8, t=i%2?r*.15:r;
      g.lineTo(x+Math.cos(a)*t*.8,y+Math.sin(a)*t);
    }
    g.fill();
  }
  function landscape(g,{w,h,x,y,size,water,mobile}) {
    const rnd=random(811);
    const sky=g.createLinearGradient(0,0,0,h);
    for(const [stop,c] of [[0,theme.sky],[.81,theme.horizon],[1,theme.sky]])sky.addColorStop(stop,c);
    g.fillStyle=sky; g.fillRect(0,0,w,h);
    glow(g,x,y,size*1.9,rgb(theme.accent),.1);
    glow(g,x,water,size*1.65,rgb(theme.tear),.31);
    for(let i=0;i<Math.min(w*h/480,3800);i++){
      const sx=rnd()*w, sy=rnd()*water, r=rnd()**6;
      dot(g,sx,sy,.27+r*.86,'rgba(226,235,255,'+(.13+.7*rnd())+')');
      if(r>.96)glow(g,sx,sy,6,'197,215,255',.24);
    }
    for(let i=0;i<32;i++){
      const sx=w*rnd(),sy=water*rnd();
      if(Math.abs(sx-x)>size*.4)star(g,sx,sy,1.7+3*rnd());
    }
    // Successively closer silhouettes, cut with ridges at different spatial frequencies.
    for(let j=0;j<5;j++){
      const base=water-size*(.28-.072*j);
      let n=0;
      g.beginPath(); g.moveTo(0,water+1);
      for(let col=0;col<=w+2;col+=2){
        const t=col/size, flank=Math.min(1.3,Math.abs(col-x)/size);
        n=n*.88+(rnd()-.5)*3.7;
        const z=(Math.sin(4*t+3*j)*.062+Math.sin(t*16+j)*.025+Math.cos(t*34)*.009+flank*.215)*size;
        g.lineTo(col,Math.min(water,base-z+n));
      }
      g.lineTo(w,water+1);g.closePath();
      g.fillStyle=[theme.horizon,theme.sky+'44',theme.sky+'77',theme.sky+'aa',theme.sky][j];g.fill();
    }
    const sea=g.createLinearGradient(0,water,0,h);
    sea.addColorStop(0,theme.horizon);sea.addColorStop(1,theme.sky);
    g.fillStyle=sea;g.fillRect(0,water,w,h-water);
    for(let i=0;i<1800;i++){
      const sx=w*rnd(),p=rnd(),sy=water+(h-water)*p*p;
      stroke(g,sx,sy,sx+1+rnd()*(3+p*26),sy,'rgba(103,136,184,'+(.14*rnd())+')',.35+p);
    }
    for(let i=0;i<110;i++){
      const sx=w*rnd(), sy=water-rnd()*5-1;
      if(Math.sin(sx/27)<-.15)continue;
      dot(g,sx,sy,.3+rnd()*.75,theme.accent);glow(g,sx,sy,4,rgb(theme.tear),.4);
    }
    if(!mobile){
      const shade=g.createLinearGradient(0,0,w*.61,0);
      shade.addColorStop(0,theme.sky+'ef');shade.addColorStop(.54,theme.sky+'c9');shade.addColorStop(1,theme.sky+'00');
      g.fillStyle=shade;g.fillRect(0,0,w,h);
    }
    const shade=g.createLinearGradient(0,water,0,h);
    shade.addColorStop(0,'#070b1700');shade.addColorStop(1,theme.sky+'ee');
    g.fillStyle=shade;g.fillRect(0,water,w,h-water);
  }
  function glyph(g,x,y,r,color) {
    g.save();g.translate(x,y);g.scale(r/240,r/240);g.lineCap='square';
    const bars=[[-113,-32,-49,-32],[-81,-32,-81,39],[-14,-32,-14,22],[-14,22,18,22],[49,-32,113,-32],[81,-32,81,39]];
    g.shadowColor='rgb('+color+')';g.shadowBlur=10;
    for(const b of bars)stroke(g,...b,'rgb('+color+')',8);
    g.shadowBlur=5;
    for(const b of bars)stroke(g,...b,theme.light,4);
    for(const side of [-81,81]){
      g.fillStyle=theme.tear;g.beginPath();g.moveTo(side,49);
      g.bezierCurveTo(side-15,69,side+15,69,side,49);g.fill();
    }
    g.restore();
  }
  function burst(g,x,y,r,color,rnd,mini=false) {
    glow(g,x,y,r*1.24,color,mini?.16:.12);
    const count=mini?76:196;
    for(let j=0;j<count;j++){
      const a=(j+rnd()*.76)*tau/count, l=(.53+.56*rnd())*r;
      const dx=l*Math.cos(a),dy=l*Math.sin(a),gravity=r*(.06+.17*rnd());
      const inner=mini?.035:.31+rnd()*.28;
      if(!mini&&l*inner<r*.075)continue;
      const bend=(rnd()-.5)*.12, n=mini?12:27;
      const pos=t=>[x+dx*t+dy*bend*t*t,y+dy*t+gravity*t*t-dx*bend*t*t];
      let [u,v]=pos(inner);
      for(let i=1;i<=n;i++){
        const t=inner+(1-inner)*i/n;
        const [px,py]=pos(t);
        const k=rnd()*(.44+.56*Math.sin(Math.PI*i/n));
        if(i>2&&rnd()>.16)stroke(g,u,v,px,py,'rgba('+color+','+k*.85+')',.35+rnd()*.85);
        if(rnd()>.35){
          const off=(rnd()-.5)*4;
          dot(g,px+off,py,rnd()*(mini?.93:1.2),'rgba(255,238,202,'+(.14+k)+')');
        }
        u=px;v=py;
      }
      glow(g,u,v,mini?3:6,color,.42); dot(g,u,v,(mini?.24:.38)+rnd()*1.06,theme.light);
      if(!mini&&rnd()>.9)star(g,u,v,3+rnd()*4);
    }
    if(!mini)glyph(g,x,y,r,color);
  }
  function makeScene(box,word,d){
    const {w,h,x,y,size:r,water}=box;
    const seed=hash(word),rng=random(seed);
    // Move each RGB channel a quarter of the way to the HSL lightness.
    function tint(value){
      if(motif!=='slate'&&motif!=='frost')return value;
      const channels=value.split(',').map(Number);
      const mid=(Math.max(...channels)+Math.min(...channels))/2;
      return channels.map(c=>Math.round(.75*c+.25*mid)).join(',');
    }
    const color=tint(word==='我来过。'?palettes[0]:palettes[seed%palettes.length]);
    const back=layer(w,h,d),sparks=layer(w,h,d);
    landscape(back,box);
    if(!word)return {back,box};
    const alt=tint(palettes[(seed+2)%5]);
    burst(sparks,x-r*1.07,y+r*.43,r*.29,alt,rng,true);
    burst(sparks,x+r*.92,y-r*.56,r*.235,tint('255,185,142'),rng,true);
    burst(sparks,x,y,r,color,rng);
    for(let i=0;i<380;i++){
      const p=rng(),sx=x+(rng()+rng()+rng()-1.5)*r*(.06+p*.46),sy=water+(h-water)*p;
      stroke(sparks,sx,sy,sx+rng()*(2+8*p),sy,'rgba('+color+','+(.59*rng()*(1-p))+')',.4+rng()*1.4);
    }
    return {back,sparks,color,box};
  }
  function paint(g,scene,elapsed,time) {
    const {back,sparks,color,box:{w,h,x,y,size:r,water}}=scene;
    g.drawImage(back.canvas,0,0,w,h);
    if(!sparks)return;
    const k=elapsed===null?1:Math.min(1,Math.max(0,(elapsed-.68)/1.46));
    const fade=elapsed===null?1:Math.max(0,1-Math.max(0,elapsed-3.05)/2.15);
    if(k>0&&fade>0){
      g.save();g.globalAlpha=Math.min(1,k*6)*fade;
      const scale=1-(1-k)**3;
      if(scale<1){g.beginPath();g.rect(0,0,w,water);g.clip();g.translate(x,y);g.scale(scale,scale);g.translate(-x,-y)}
      g.drawImage(sparks.canvas,0,0,w,h);g.restore();
      if(k<.24)glow(g,x,y,r*.78,color,1-k/.24);
      if(k>.65){
        const rng=random(701);
        for(let i=0;i<95;i++){
          const a=rng()*tau,l=r*(.54+.6*rng());
          const t=Math.max(0,Math.sin(i*8+time*2.55));
          if(t>.47){
            g.globalAlpha=fade*t;star(g,x+l*Math.cos(a),y+l*Math.sin(a)+l*.065,1.5+t*3.5);
          }
        }
        g.globalAlpha=1;
      }
    }
    if(elapsed!==null&&elapsed<.7){
      const t=elapsed/.7;
      const sy=water-(water-y)*(1-(1-t)**2);
      const sx=x-16*Math.sin(t*Math.PI);
      stroke(g,sx,sy,sx+2,Math.min(water,sy+52),theme.accent,1.7);
      glow(g,sx,sy,23,color,1);star(g,sx,sy,8);
    }
    if(elapsed!==null&&elapsed>3.8){
      g.globalAlpha=Math.min(1,(elapsed-3.8)*.68);
      glyph(g,x,y,r*.72,color);g.globalAlpha=1;
    }
  }
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  let scene,ctx,word=ceremony?'':'我来过。',elapsed=null,time=0,paused=query.matches,frame=0,last=0;
  function render(){paint(ctx,scene,elapsed,time)}
  function tick(now){
    frame=0;
    if(paused||document.hidden)return;
    if(now-last>32){
      const dt=Math.min(.08,(now-last)/1000);time+=dt;last=now;
      if(elapsed!==null){
        elapsed+=dt;
        if(elapsed>=5.35){elapsed=5.35;render();return}
      }
      render();
    }
    frame=requestAnimationFrame(tick);
  }
  function start(){cancelAnimationFrame(frame);if(!word||paused)return;last=performance.now();frame=requestAnimationFrame(tick)}
  function resize(){
    const w=view.clientWidth,h=view.clientHeight,d=Math.min(devicePixelRatio||1,2,3200/w);
    view.width=Math.round(w*d);view.height=Math.round(h*d);
    ctx=view.getContext('2d');ctx.scale(d,d);
    const mobile=w<=840;
    const gap=parseFloat(getComputedStyle(document.querySelector('form')).marginTop);
    const base=document.querySelector('form').getBoundingClientRect().top-view.getBoundingClientRect().top;
    const size=mobile?Math.min(w*.305,gap*.34):Math.min(w*.19,h*.232);
    const box={w,h,mobile,size,x:w*(mobile?.5:.715),y:mobile?base-gap*.655:h*.368,water:mobile?base-24:h*.789};
    scene=makeScene(box,word,d);render();
  }
  function preview(line,animate,name){
    choose(name);
    word=line;scene=makeScene(scene.box,word,scene.back.canvas.width/scene.box.w);
    elapsed=animate&&!paused?0:null;render();start();
  }
  function download(line){
    const g=layer(900,1120,2);
    const box={w:900,h:1120,x:450,y:414,water:868,size:290,mobile:true};
    paint(g,makeScene(box,line,2),null,1.3);
    g.textAlign='center';g.fillStyle=theme.light;g.font='17px monospace';
    g.fillText('T H E   L A S T   T O K E N',450,66);
    let rows,size=36;
    for(;size>=12;size-=2){
      g.font=size+'px Georgia, SimSun, serif';
      rows=[''];
      for(const ch of line){
        if(ch==='\n')rows.push('');
        else{
          if(g.measureText(rows.at(-1)+ch).width>760)rows.push('');
          rows[rows.length-1]+=ch;
        }
        if(rows.length*size*1.32>320)break;
      }
      if(rows.length*size*1.32<=320)break;
    }
    if(size<12)return false;
    rows.forEach((l,i)=>g.fillText(l,450,811+(i-(rows.length-1)/2)*size*1.32));
    g.font='18px monospace';g.fillText('TLT   ✳   '+hash(line).toString(16).padStart(8,'0').toUpperCase(),450,1045);
    g.canvas.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download='TLT-'+hash(line).toString(16)+'.png';a.click();
      URL.revokeObjectURL(a.href);
    });
    return true;
  }
  const pause=document.querySelector('#pause');
  function updatePause(){pause.textContent=paused?'播放动画 ▷':'暂停动画 Ⅱ'}
  pause.onclick=()=>{paused=!paused;updatePause();if(!paused){if(elapsed>=5.35)elapsed=0;start()}};
  choose(motif);updatePause();resize();start();
  new ResizeObserver(resize).observe(document.body);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)start()});
  window.Night={preview,download,recommend,ceremony};
})();
