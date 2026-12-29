(() => {
  const $=id=>document.getElementById(id);
  const line=$('line'),modal=$('wallet'),state=$('state'),address=$('contract');
  const buttons=['mint','deploy','read'].map($);
  const picker=$('target-network'),{networks,validAddress}=TLTWallet;
  const storageKey=key=>'tlt:contract:'+key+':v1';
  const verified=new Map(),drafts=new Map();
  let network='sepolia';
  const {ceremony,recommend}=Night;
  const announced=[];
  function onAnnounce(event){
    const detail=event?.detail;
    if(detail?.provider?.request&&!announced.some(item=>item.provider===detail.provider))announced.push(detail);
  }
  window.addEventListener('eip6963:announceProvider',onAnnounce);
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  async function supportsChainId(p){
    let timer;
    try{
      const id=await Promise.race([
        p.request({method:'eth_chainId'}),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),1200)})
      ]);
      return typeof id==='string'&&/^0x[0-9a-f]+$/i.test(id);
    }catch{return false}
    finally{clearTimeout(timer)}
  }
  async function pickProvider(){
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    const mm=announced.find(item=>/metamask/i.test((item.info?.rdns||'')+' '+(item.info?.name||'')));
    if(mm&&await supportsChainId(mm.provider))return mm.provider;
    for(const item of announced){
      if(item!==mm&&await supportsChainId(item.provider))return item.provider;
    }
    const list=Array.isArray(window.ethereum?.providers)?window.ethereum.providers:[];
    const mmLegacy=list.find(p=>p?.request&&p.isMetaMask&&!p.isBraveWallet&&!p.isPhantom);
    if(mmLegacy&&await supportsChainId(mmLegacy))return mmLegacy;
    for(const p of list){
      if(p?.request&&p!==mmLegacy&&await supportsChainId(p))return p;
    }
    if(mm)return mm.provider;
    if(window.ethereum?.request)return window.ethereum;
    return announced[0]?.provider;
  }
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
    for(const button of [$('language'),$('wallet-language')]){
      button.textContent=say('中文','EN');
      button.lang=zh?'en':'zh-CN';
    }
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
  $('wallet-language').onclick=$('language').onclick=()=>{
    if(line.value!==initial())untouched=false;
    zh=!zh;
    labels();
    if(untouched&&!busy){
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
    selectNetwork(network);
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
        band.dataset.columns=slice.length;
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
  function resetStatus(){
    state.dataset.error=false;state.dataset.success=false;show(state,'');
    $('receipt').removeAttribute('href');show($('receipt'),'');
    $('wallet-after').hidden=true;
  }
  $('celebrate').onclick=()=>{
    modal.close();
    clearTimeout(editing);
    stage(line.value,true);
    if(innerWidth<=840)document.querySelector('aside').scrollIntoView({block:'center'});
  };
  function displayAddress(){
    const saved=verified.get(network);
    const visible=!!saved&&saved===address.value.trim();
    $('contract-info').hidden=!visible;
    $('contract-address').textContent=visible?saved:'';
    show($('copy-status'),'');
    const link=$('contract-link');
    link.removeAttribute('href');
    if(visible){
      link.href=networks[network].explorer+'address/'+saved;
      const explorer=network==='base'?'Basescan':'Etherscan';
      show(link,'View on '+explorer+' ↗','在 '+explorer+' 查看 ↗');
    }
  }
  function selectNetwork(key){
    network=picker.value=key;
    const {name,chainId,mainnet}=networks[key];
    $('network-name').textContent=name;
    $('network').dataset.mainnet=mainnet;
    show($('network-kind'),mainnet?'Mainnet':'Testnet',mainnet?'主网':'测试网');
    const note=$('network-note');
    note.dataset.mainnet=mainnet;
    if(mainnet)show(note,
      name+' mainnet ('+Number(chainId)+') · Deploying or inscribing costs real ETH. Words are permanently public and cannot be edited. Inscriptions cannot be transferred. Check your wallet network and gas fees.',
      name+' 主网（'+Number(chainId)+'）· 部署和刻字均消耗真实 ETH。文字永久公开、不可修改，刻字不可转让。请核对钱包网络和 Gas 费用。');
    else show(note,
      'Sepolia ('+Number(chainId)+') · Free to try with test ETH. No real ETH needed. Inscriptions are public, uneditable and non-transferable. The testnet may reset.',
      'Sepolia 测试网（'+Number(chainId)+'）· 免费体验，仅消耗测试 ETH。文字公开、不可修改，刻字不可转让。测试网可能重置。');
    show($('deploy-note'),'Deploy a new ERC-721 contract on '+name+'. This does not publish your words. Save the new address.',
      '在 '+name+' 部署独立的 ERC-721 合约。部署不会公开上面的文字，请保存新地址。');
    show($('deploy'),'Deploy on '+name,'在 '+name+' 部署');
    if(!verified.has(key)){
      try{
        const saved=localStorage.getItem(storageKey(key));
        if(validAddress(saved))verified.set(key,saved);
        else if(key==='sepolia'&&saved===null){
          const legacy=localStorage.getItem('tlt:sepolia:contract:v2');
          if(validAddress(legacy)){
            verified.set(key,legacy);
            localStorage.setItem(storageKey(key),legacy);
          }
        }
      }catch{}
    }
    address.value=drafts.get(key)??verified.get(key)??'';
    modal.querySelector('details').open=false;
    displayAddress();
    resetStatus();
  }
  picker.onchange=()=>{
    if(busy)picker.value=network;
    else selectNetwork(picker.value);
  };
  address.oninput=()=>{
    drafts.set(network,address.value);
    displayAddress();
    resetStatus();
  };
  $('copy-address').onclick=async()=>{
    const key=network,saved=$('contract-address').textContent;
    if(!saved||saved!==verified.get(key))return;
    let copied=false;
    try{await navigator.clipboard.writeText(saved);copied=true}catch{}
    if(key!==network||saved!==$('contract-address').textContent)return;
    if(copied)show($('copy-status'),'Copied','已复制');
    else show($('copy-status'),'Select and copy the address above.','请选中上方地址，手动复制。');
  };
  function updateState(en,cn=en){
    show(state,en,cn);
    state.scrollIntoView?.({block:'nearest'});
  }
  for(const button of buttons)button.onclick=async()=>{
    if(busy)return;
    const mode=button.id;
    const key=network,{name,explorer}=networks[key];
    const text=modal.querySelector('blockquote').textContent;
    if(ceremony||(mode==='mint'&&(text!==line.value||!valid(text))))return;
    busy=true;
    for(const b of buttons)b.disabled=true;
    picker.disabled=address.disabled=true;
    resetStatus();
    updateState('Connecting wallet…','正在连接钱包…');
    try{
      const provider=await pickProvider();
      const result=await TLTWallet.perform({mode,network:key,provider,address:address.value.trim(),
        line:text,motif:choices.indexOf(selected()),artifact:window.TLT,lang:document.documentElement.lang,
        status:(msg,pair)=>updateState(...(pair||[msg,msg])),submitted:hash=>{
          $('receipt').href=explorer+'tx/'+hash;
          show($('receipt'),'View '+name+' transaction ↗','查看 '+name+' 交易 ↗');
          $('receipt').scrollIntoView?.({block:'nearest'});
        }});
      address.value=result.address;
      drafts.delete(key);
      verified.set(key,result.address);
      try{localStorage.setItem(storageKey(key),result.address)}catch{}
      displayAddress();
      if(mode==='deploy'){
        state.dataset.success=true;
        updateState('✦ Contract deployed and verified. Save the address above. Inscribing requires separate confirmation.','✦ 部署成功，已核对合约代码。请复制上方地址保存，刻字仍需单独确认。');
        return;
      }
      state.dataset.success=true;
      if(mode==='mint')updateState('✦ #'+result.id+' · Inscribed on '+name+'\n'+result.saved,'✦ 第 '+result.id+' 号 · 已刻上 '+name+'\n'+result.saved);
      else updateState('✦ #'+result.id+' · Read from '+name+'\n'+result.saved,'✦ 第 '+result.id+' 号 · 已从 '+name+' 读回\n'+result.saved);
      if(line.value===text){
        untouched=false;
        clearTimeout(editing);line.value=original=result.saved;select.value=choices[result.motif];
        update();stage(result.saved,false);
        modal.querySelector('blockquote').textContent=result.saved;
        show($('folio'),name.toUpperCase()+'　 /　 #'+result.id);
        notice('Read inscription #'+result.id+' from '+name,'已从 '+name+' 读回第 '+result.id+' 号刻字');
      }
      $('wallet-after').hidden=false;
      $('celebrate').scrollIntoView?.({block:'nearest'});
    }catch(error){
      state.dataset.error=true;
      const detail=String(error?.data?.message||error?.shortMessage||error?.message||'').replace(/\s+/g,' ').trim().slice(0,160);
      if(error.code===4001)updateState('Wallet request canceled.','你已取消钱包请求。');
      else if(error.code===-32002)updateState('MetaMask already has a pending prompt. Open the MetaMask extension to respond.','MetaMask 已有待处理的确认弹窗，请点右上角小狐狸图标查看。');
      else if(error.translations)updateState(...error.translations);
      else if(detail)updateState('Wallet request failed: '+detail,'钱包请求失败：'+detail);
      else updateState('Wallet request failed. Check your wallet for details.','钱包请求失败，请在钱包中查看详情。');
    }finally{
      busy=false;picker.disabled=address.disabled=false;
      for(const b of buttons)b.disabled=false;
      $('mint').disabled=!valid(line.value);
    }
  };
  labels();
  update();
  stage(line.value,false);
})();
