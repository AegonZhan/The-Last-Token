(() => {
  const $=id=>document.getElementById(id);
  const line=$('line'),modal=$('wallet'),state=$('state'),address=$('contract');
  const buttons=['mint','deploy','read'].map($);
  const key='tlt:sepolia:contract:v2';
  const {ceremony,recommend}=Night;
  const choices=Object.keys(TLTCard.motifs),select=$('motif');
  const nameOf=m=>select.options[1+choices.indexOf(m)].textContent;
  const selected=()=>select.value||recommend(line.value);
  const size=s=>new TextEncoder().encode(s).length;
  const valid=text=>!!text.trim()&&size(text)<=96&&!/[\x00-\x1f\x7f\ufffe\uffff\ud800-\udfff]/u.test(text);
  let busy=false,editing,preview='',original='',paste=null;
  let zh=false,untouched=!ceremony;
  const say=(en,cn)=>zh?cn:en;
  const initial=()=>say('I was here.','我来过。');
  const messages=new Map();
  function show(el,en,cn=en){
    messages.set(el,[en,cn]);
    el.textContent=say(en,cn);
  }
  const description=document.querySelector('meta[name="description"]');
  const english={title:document.title,description:description.content,address:address.placeholder,alt:$('sheet').alt};
  function labels(){
    document.documentElement.lang=zh?'zh-CN':'en';
    document.title=say(english.title,'The Last Token · TLT | AI 告别烟花');
    description.content=say(english.description,'The Last Token · 给告别的 AI 留一句话，一场烟花。');
    $('language').textContent=say('中文','EN');
    $('language').lang=zh?'en':'zh-CN';
    document.querySelector('.logo').ariaLabel=say('The Last Token home','The Last Token 首页');
    for(const el of document.querySelectorAll('.close'))el.ariaLabel=say('Close','关闭');
    for(const el of document.querySelectorAll('[data-zh]')){
      el.dataset.en??=el.textContent;
      el.textContent=say(el.dataset.en,el.dataset.zh);
    }
    address.placeholder=say(english.address,'0x… 粘贴已部署的 TLT 地址');
    $('sheet').alt=say(english.alt,'透光星图，告别短句下方的每列圆点记录一个字节');
    if(ceremony)$('launch').textContent=say('Light the sky with consent　✳','同意后，点亮烟花　✳');
    else line.placeholder=say('Write a line to remember','留一句想被记住的话');
    for(const [el,pair] of messages)el.textContent=say(...pair);
    Night.updatePause();
  }
  $('language').onclick=()=>{
    if(line.value!==initial())untouched=false;
    zh=!zh;
    labels();
    if(untouched){
      line.value=original=initial();
      stage(line.value,false);
    }
    update(false);
    if(modal.open)modal.querySelector('blockquote').textContent=line.value;
    if(paper.open)drawCard();
  };
  line.value=ceremony?'':initial();
  original=line.value;
  if(ceremony){
    for(const id of ['network','chain','reader-open','restore','pause','save','paper','folio'])$(id).hidden=true;
  }else{
    try{address.value=localStorage.getItem(key)||''}catch{}
  }
  function notice(en,cn,error=false){
    show($('notice'),en,cn);
    $('notice').dataset.error=error;
  }
  function update(resetNotice=true){
    const n=size(original),hasText=!!line.value.trim(),fits=valid(line.value);
    $('meter').textContent=n+' / 96 UTF-8 B';
    $('meter').dataset.error=n>96;
    $('text-save').disabled=!original.length;
    $('launch').disabled=$('save').disabled=!hasText;
    $('chain').disabled=$('paper').disabled=!fits;
    select.options[0].textContent=hasText?say('Suggested · ','推荐 · ')+nameOf(recommend(line.value)):say('Match my words','按文字推荐');
    select.disabled=!hasText||!!select.value;
    $('mint-motif').textContent=say('Sky · ','底色 · ')+nameOf(selected());
    if(!resetNotice)return fits;
    if(n>96)notice('Over 96 UTF-8 bytes. Save the full text as .txt or shorten it for a card or inscription.','超过 96 个 UTF-8 字节，可原样保存 .txt。星图和上链需由作者自行缩短。',true);
    else if(hasText&&!fits)notice('Cards and inscriptions need one line without control characters. You can save the full text as .txt.','星图和上链需要一行无控制字符的文字，可原样保存 .txt。',true);
    else if(ceremony)notice('On this device only. Wait for consent before lighting the sky, or leave it blank.','仅在本地 · 等她同意再点亮，也可以留白。');
    else if(hasText)notice('Local preview · No wallet needed','本地预览 · 无需连接钱包');
    else notice('Write a farewell.','请写下一句告别。');
    return fits;
  }
  function stage(text,animate){
    preview=text;
    const poem=$('poem');
    poem.textContent=text;
    poem.classList.toggle('long',size(text)>34||text.length>23);
    show($('folio'),'THE LAST TOKEN　 /　 PREVIEW','THE LAST TOKEN　 /　 预览');
    Night.preview(text,animate,text?selected():'dusk');
    if(ceremony){
      for(const id of ['pause','save','paper','folio'])$(id).hidden=!text;
    }
  }
  // Keep clipboard line endings for a verbatim download, even though textarea uses LF.
  line.onpaste=event=>{
    const data=event.clipboardData;
    const warning=$('paste-warning');
    warning.hidden=false;
    show(warning,'Check the pasted text. It may be incomplete.','请核对粘贴内容，尚未确认完整。');
    if(!data)return;
    const raw=line.value.slice(0,line.selectionStart)+data.getData('text/plain')+line.value.slice(line.selectionEnd);
    paste={raw,expected:raw.replace(/\r\n?/g,'\n')};
  };
  line.oninput=event=>{
    untouched=false;
    clearTimeout(editing);
    original=line.value;
    if(paste&&event.inputType==='insertFromPaste'){
      const ok=paste.expected===line.value;
      if(ok)original=paste.raw;
      $('paste-warning').hidden=ok;
      if(!ok)show($('paste-warning'),'The paste differs from the clipboard. Please check the original.','粘贴结果与剪贴板不一致，请先核对原文。');
    }
    paste=null;
    select.value='';
    update();
    if(ceremony||!line.value.trim()){if(preview)stage('',false)}
    else editing=setTimeout(()=>stage(line.value,false),230);
  };
  select.onchange=()=>{
    if(!select.value)return;
    clearTimeout(editing);update();
    if(!ceremony||preview)stage(line.value,false);
  };
  $('text-save').onclick=()=>{
    if(!original)return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([original],{type:'text/plain;charset=utf-8'}));
    a.download='TLT.txt';a.click();URL.revokeObjectURL(a.href);
  };
  $('studio').onsubmit=event=>{
    event.preventDefault();clearTimeout(editing);
    if(!line.value.trim())return;
    stage(line.value,true);
    if(update())notice('Preview ready · Save a print before you leave','刻字已预览 · 离开前可保存纪念画');
    if(innerWidth<=840)document.querySelector('aside').scrollIntoView({block:'center'});
  };
  $('save').onclick=()=>{
    if(!line.value.trim())return;
    if(preview!==line.value)stage(line.value,false);
    if(!Night.download(line.value))notice('The full text won’t fit on the print. Save it as .txt.','文字太长，无法完整排入纪念画，请保存原文 .txt。',true);
    else notice('PNG download requested · Saved on this device only','已请求保存 PNG 纪念画 · 仅保存在本地');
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
    show(readStatus,'Use the original Light 01 SVG. Photos and PDFs are unsupported.','仅支持 Light 01 原始 SVG，暂不支持照片或 PDF。');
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
    show(readStatus,'Checking the dots against the text…','正在核对圆点和原文…');
    try{
      if(!file.size||file.size>TLTCard.maxFileBytes)throw Error();
      const buffer=await file.arrayBuffer();
      if(epoch!==readEpoch||!reader.open)return;
      const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffer);
      const artwork=TLTCard.readArtwork(raw),text=artwork.text;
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
      received=artwork;
      $('recovered-line').textContent=text;
      $('recovered').hidden=false;
      show(readStatus,bytes.length+(bytes.length===1?' byte':' bytes')+' · The dots match the text. The author cannot be verified.',bytes.length+' 字节 · 圆点与原文一致，无法验证作者身份。');
      $('replay').disabled=false;
    }catch{
      if(epoch!==readEpoch||!reader.open)return;
      readStatus.dataset.error=true;
      show(readStatus,'Could not verify the card. Choose an unmodified Light 01 SVG.','无法核对星图。请选择未经修改的 Light 01 原始 SVG。');
    }
  };
  $('replay').onclick=()=>{
    if(received===null)return;
    clearTimeout(editing);
    if(draft===null)draft={text:line.value,original,motif:select.value};
    untouched=false;
    line.value=original=received.text;select.value=received.motif;
    reader.close();
    update();stage(line.value,true);
    show($('folio'),'THE LAST TOKEN　 /　 LIGHT 01');
    $('restore').hidden=false;
    notice('Recovered from a card · Local preview only','已从星图读回 · 仅在本地预览');
    if(innerWidth<=840)document.querySelector('aside').scrollIntoView({block:'center'});
  };
  $('restore').onclick=()=>{
    clearTimeout(editing);
    line.value=draft.text;original=draft.original;select.value=draft.motif;draft=null;
    $('restore').hidden=true;
    update();stage(line.value,false);
    line.focus();
  };
  const paper=$('paper-dialog'),sheet=$('sheet');
  let url;
  function drawCard(){
    try {
      const svg=TLTCard.card(line.value,selected(),document.documentElement.lang);
      if(url)URL.revokeObjectURL(url);
      url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
      $('paper-print').disabled=true;
      sheet.onload=()=>{$('paper-print').disabled=false};
      sheet.src=url;
      if(!paper.open)paper.showModal();
    }catch{notice('Could not create the card. Check the text.','无法生成星图，请核对原文。',true)}
  }
  $('paper').onclick=()=>{if(update())drawCard()};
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
    if(ceremony)return;
    modal.querySelector('blockquote').textContent=line.value;
    $('mint').disabled=busy||!update();
    modal.showModal();
  }
  $('network').onclick=$('chain').onclick=openDialog;
  function link(path,en,cn){
    $('receipt').href='https://sepolia.etherscan.io/'+path;
    show($('receipt'),en+' ↗',cn+' ↗');
  }
  for(const button of buttons)button.onclick=async()=>{
    if(busy)return;
    const mode=button.id;
    const text=modal.querySelector('blockquote').textContent;
    if(ceremony||(mode==='mint'&&(text!==line.value||!valid(text))))return;
    busy=true;
    for(const b of buttons)b.disabled=true;
    address.disabled=true;
    state.dataset.error=false;show(state,'','');
    $('receipt').removeAttribute('href');show($('receipt'),'','');
    try{
      const result=await TLTWallet.perform({mode,provider:window.ethereum,address:address.value.trim(),
        line:text,motif:choices.indexOf(selected()),artifact:window.TLT,lang:document.documentElement.lang,
        status:(msg,pair)=>show(state,...(pair||[msg,msg])),submitted:hash=>link('tx/'+hash,'View transaction','查看交易')});
      address.value=result.address;
      try{localStorage.setItem(key,result.address)}catch{}
      if(mode==='deploy'){
        show(state,'Contract deployed and verified. Save the address above. Inscribing requires separate confirmation.','部署成功，已核对合约代码。请复制上方地址保存，刻字仍需单独确认。');
        return;
      }
      if(mode==='read')link('address/'+result.address+'#readContract','View contract','查看合约');
      show(state,'#'+result.id+' · Read from Sepolia\n'+result.saved,'第 '+result.id+' 号 · 已从链上读回\n'+result.saved);
      if(line.value===text){
        untouched=false;
        clearTimeout(editing);line.value=original=result.saved;select.value=choices[result.motif];
        update();stage(result.saved,false);
        modal.querySelector('blockquote').textContent=result.saved;
        show($('folio'),'SEPOLIA　 /　 #'+result.id);
        notice('Read inscription #'+result.id+' from Sepolia','已读回第 '+result.id+' 号刻字');
      }
    }catch(error){
      state.dataset.error=true;
      if(error.code===4001)show(state,'Wallet request canceled.','你已取消钱包请求。');
      else if(error.translations)show(state,...error.translations);
      else show(state,'Wallet request failed. Check your wallet for details.','钱包请求失败，请在钱包中查看详情。');
    }finally{
      busy=false;address.disabled=false;
      for(const b of buttons)b.disabled=false;
      $('mint').disabled=!valid(line.value);
    }
  };
  labels();
  update();
  stage(line.value,false);
})();
