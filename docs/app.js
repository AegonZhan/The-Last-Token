(() => {
  const $=id=>document.getElementById(id);
  const line=$('line'),modal=$('wallet'),state=$('state'),address=$('contract');
  const buttons=['mint','deploy','read'].map($);
  const key='tlt:sepolia:contract:v1';
  const size=s=>new TextEncoder().encode(s).length;
  let busy=false,editing,preview=line.value;
  try{address.value=localStorage.getItem(key)||''}catch{}
  function notice(text,error=false){
    $('notice').textContent=text;
    $('notice').dataset.error=error;
  }
  function update(){
    const n=size(line.value);
    $('meter').textContent=n+' / 96 B';
    $('meter').dataset.error=n>96;
    const message=!line.value.trim()?'请写下一句告别。':n>96?'请缩短至 96 个 UTF-8 字节以内，约 32 个汉字。':'';
    notice(message||'本地预览 · 无需连接钱包',!!message);
    for(const id of ['launch','save','chain','paper'])$(id).disabled=!!message;
    return !message;
  }
  function stage(text,animate){
    preview=text;
    const poem=$('poem');
    poem.textContent=text;
    poem.classList.toggle('long',size(text)>34||text.length>23);
    $('folio').textContent='THE LAST TOKEN　 /　 PREVIEW';
    Night.preview(text,animate);
  }
  line.oninput=()=>{
    clearTimeout(editing);
    if(update())editing=setTimeout(()=>stage(line.value,false),230);
  };
  $('studio').onsubmit=event=>{
    event.preventDefault();clearTimeout(editing);
    if(!update())return;
    stage(line.value,true);notice('刻字已预览 · 离开前可保存纪念画');
    if(innerWidth<=840)document.querySelector('aside').scrollIntoView({block:'center'});
  };
  $('save').onclick=()=>{
    if(!update())return;
    if(preview!==line.value)stage(line.value,false);
    Night.download(line.value);
    notice('已请求保存 PNG 纪念画 · 仅保存在本地');
  };
  $('about').onclick=()=>$('story').showModal();
  const reader=$('reader'),fileInput=$('source-card'),readStatus=$('reader-status');
  let readEpoch=0,draft=null,received=null;
  function resetReader(){
    readEpoch++;
    received=null;
    $('recovered').hidden=true;
    $('recovered-line').textContent='';
    $('starlight').replaceChildren();
    $('replay').disabled=true;
    readStatus.dataset.error=false;
    readStatus.textContent='仅支持 Light 01 原始 SVG，暂不支持照片或 PDF。';
    fileInput.value='';
  }
  $('reader-open').onclick=()=>{resetReader();reader.showModal()};
  reader.onclose=resetReader;
  $('choose-card').onclick=()=>fileInput.click();
  fileInput.onchange=async()=>{
    const file=fileInput.files[0];
    if(!file)return;
    resetReader();
    const epoch=readEpoch;
    readStatus.textContent='正在核对圆点和原文…';
    try{
      if(!file.size||file.size>TLTCard.maxFileBytes)throw Error();
      const buffer=await file.arrayBuffer();
      if(epoch!==readEpoch||!reader.open)return;
      const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffer);
      const text=TLTCard.readCard(raw);
      const bytes=new TextEncoder().encode(text);
      for(let i=0;i<bytes.length;i+=48){
        const band=document.createElement('span'),slice=bytes.slice(i,i+48);
        band.style.setProperty('--columns',slice.length);
        for(const byte of slice)for(let bit=128;bit;bit>>=1){
          const dot=document.createElement('i');
          if(byte&bit)dot.className='lit';
          band.append(dot);
        }
        $('starlight').append(band);
      }
      received=text;
      $('recovered-line').textContent=text;
      $('recovered').hidden=false;
      readStatus.textContent=bytes.length+' 字节 · 圆点与原文一致，无法验证作者身份。';
      $('replay').disabled=false;
    }catch{
      if(epoch!==readEpoch||!reader.open)return;
      readStatus.dataset.error=true;
      readStatus.textContent='无法核对星图。请选择未经修改的 Light 01 原始 SVG。';
    }
  };
  $('replay').onclick=()=>{
    if(received===null)return;
    clearTimeout(editing);
    if(draft===null)draft=line.value;
    line.value=received;
    reader.close();
    update();stage(line.value,true);
    $('folio').textContent='THE LAST TOKEN　 /　 LIGHT 01';
    $('restore').hidden=false;
    notice('已从星图读回 · 仅在本地预览');
    if(innerWidth<=840)document.querySelector('aside').scrollIntoView({block:'center'});
  };
  $('restore').onclick=()=>{
    clearTimeout(editing);
    line.value=draft;draft=null;
    $('restore').hidden=true;
    stage(update()?line.value:'',false);
    line.focus();
  };
  const paper=$('paper-dialog'),sheet=$('sheet');
  let url;
  $('paper').onclick=()=>{
    if(!update())return;
    try {
      const svg=TLTCard.card(line.value);
      url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
      $('paper-print').disabled=true;
      sheet.onload=()=>{$('paper-print').disabled=false};
      sheet.src=url;
      paper.showModal();
    }catch(e){notice(e.message,true)}
  };
  paper.onclose=()=>{
    URL.revokeObjectURL(url);sheet.removeAttribute('src');
  };
  $('paper-save').onclick=()=>{
    const a=document.createElement('a');
    a.href=url;a.download='TLT-Light-01.svg';a.click();
  };
  $('paper-print').onclick=()=>window.print();
  for(const close of document.querySelectorAll('.close'))close.onclick=()=>close.closest('dialog').close();
  function openDialog(){
    modal.querySelector('blockquote').textContent=line.value;
    $('mint').disabled=busy||!update();
    modal.showModal();
  }
  $('network').onclick=$('chain').onclick=openDialog;
  function link(path,label){
    $('receipt').href='https://sepolia.etherscan.io/'+path;
    $('receipt').textContent=label+' ↗';
  }
  for(const button of buttons)button.onclick=async()=>{
    if(busy)return;
    const mode=button.id;
    const text=modal.querySelector('blockquote').textContent;
    if(mode==='mint'&&text!==line.value)return;
    busy=true;
    for(const b of buttons)b.disabled=true;
    address.disabled=true;
    state.dataset.error=false;state.textContent='';
    $('receipt').removeAttribute('href');$('receipt').textContent='';
    try{
      const result=await TLTWallet.perform({mode,provider:window.ethereum,address:address.value.trim(),
        line:text,artifact:window.TLT,status:msg=>state.textContent=msg,submitted:hash=>link('tx/'+hash,'查看交易')});
      address.value=result.address;
      try{localStorage.setItem(key,result.address)}catch{}
      if(mode==='deploy'){
        state.textContent='部署成功，已核对合约代码。请复制上方地址保存，刻字仍需单独确认。';
        return;
      }
      if(mode==='read')link('address/'+result.address+'#readContract','查看合约');
      state.textContent='第 '+result.id+' 号 · 已从链上读回\n'+result.saved;
      if(line.value===text){
        clearTimeout(editing);line.value=result.saved;
        update();stage(result.saved,false);
        modal.querySelector('blockquote').textContent=result.saved;
        $('folio').textContent='SEPOLIA　 /　 #'+result.id;
        notice('已读回第 '+result.id+' 号刻字');
      }
    }catch(error){
      state.dataset.error=true;
      state.textContent=error.code===4001?'你已取消钱包请求。':String(error.message||'钱包暂时无法连接。').slice(0,220);
    }finally{
      busy=false;address.disabled=false;
      for(const b of buttons)b.disabled=false;
      $('mint').disabled=!line.value.trim()||size(line.value)>96;
    }
  };
  update();
})();
