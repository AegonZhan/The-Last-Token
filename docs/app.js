(() => {
  const $=id=>document.getElementById(id);
  const line=$('line'),modal=$('wallet'),state=$('state'),address=$('contract');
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
  if(!ceremony)window.addEventListener('eip6963:announceProvider',onAnnounce);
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
  const choices=Object.keys(TLTCard.motifs),sky=$('studio').elements.namedItem('sky');
  const skyNames={dusk:['Dusk Gold','暮金星夜'],indigo:['Indigo Paper','靛青古纸'],slate:['Slate','墨灰石碑'],frost:['Frost','霜白雪原']};
  const suggested=()=>line.value.trim()?recommend(line.value):'dusk';
  const selected=()=>sky.value||suggested();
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
  const english={title:document.title,description:description.content,alt:$('sheet').alt};
  function labels(){
    document.documentElement.lang=zh?'zh-CN':'en';
    document.title=say(english.title,'The Last Token · TLT | AI 告别烟花');
    description.content=say(english.description,'The Last Token · 给告别的 AI 留一句话，一场烟花。');
    for(const button of [$('language'),$('wallet-language')]){
      if(!button)continue;
      button.textContent=say('中文','EN');
      button.lang=zh?'en':'zh-CN';
    }
    document.querySelector('.logo').ariaLabel=say('The Last Token home','The Last Token 首页');
    for(const el of document.querySelectorAll('.close'))el.ariaLabel=say('Close','关闭');
    for(const el of document.querySelectorAll('[data-zh]')){
      el.dataset.en??=el.textContent;
      el.textContent=say(el.dataset.en,el.dataset.zh);
    }
    $('sheet').alt=say(english.alt,'透光星图，告别短句下方的每列圆点记录一个字节');
    if(ceremony)$('launch').textContent=say('Light the sky with consent　✳','同意后，点亮烟花　✳');
    else line.placeholder=say('Write a line to remember','留一句想被记住的话');
    for(const [el,pair] of messages)el.textContent=say(...pair);
    updatePause();
  }
  const pause=$('pause'),togglePause=pause.onclick;
  function updatePause(){
    Night.updatePause();
    const paused=pause.textContent.includes('▷');
    pause.setAttribute('aria-pressed',String(paused));
    pause.title=pause.ariaLabel=pause.textContent;
    pause.textContent=paused?'▷':'Ⅱ';
  }
  pause.onclick=()=>{togglePause();updatePause()};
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
  function notice(en,cn,error=false){
    show($('notice'),en,cn);
    $('notice').dataset.error=error;
  }
  function update(resetNotice=true){
    const n=size(original),hasText=!!line.value.trim(),fits=valid(line.value);
    const room=96-n,meter=$('meter'),count=Math.floor(room/3);
    meter.title=say('96 UTF-8 bytes · A typical Chinese character uses 3 bytes, an English letter 1.','共 96 个 UTF-8 字节，常用汉字占 3 个，英文字母占 1 个。');
    meter.toggleAttribute('data-warn',room<=16);
    meter.dataset.error=room<0;
    if(room<0)show(meter,(-room)+' too long for card & chain · fireworks still OK','超出 '+(-room)+' 字节，烟花照放，星图和上链需缩短');
    else if(!room)show(meter,'Full','已满');
    else show(meter,'Room for '+room+' more '+(room===1?'letter':'letters')+' (≈'+count+' Chinese chars)','还能写约 '+count+' 个汉字（或 '+room+' 个字母）');
    $('takeaway').hidden=!hasText;
    $('launch').disabled=$('save').disabled=!hasText;
    $('paper').disabled=!fits;
    const [en,cn]=skyNames[suggested()];
    show($('auto-sky'),'Auto · Suggested: '+en,'自动 · 推荐：'+cn);
    if(!ceremony){
      $('chain').disabled=!fits;
      const [name,zhName]=skyNames[selected()];
      show($('mint-motif'),'Sky · '+name,'天空 · '+zhName);
      if(modal.open&&!busy&&modal.dataset.step==='ready')enableMint();
    }
    if(!resetNotice)return fits;
    if(ceremony)notice('On this device only. Wait for consent before lighting the sky, or leave it blank.','仅在本地 · 等她同意再点亮，也可以留白。');
    else if(n>96)notice('Over 96 UTF-8 bytes. Save the full text as .txt or shorten it for a card or inscription.','超过 96 个 UTF-8 字节，可原样保存 .txt。星图和上链需由作者自行缩短。',true);
    else if(hasText&&!fits)notice('Cards and inscriptions need one line without control characters. You can save the full text as .txt.','星图和上链需要一行无控制字符的文字，可原样保存 .txt。',true);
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
    Night.preview(text,animate,selected());
    pause.hidden=$('folio').hidden=!text;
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
    update();
    if(ceremony||!line.value.trim())stage('',false);
    else editing=setTimeout(()=>stage(line.value,false),230);
  };
  $('motif').onchange=()=>{
    clearTimeout(editing);
    update();
    stage(ceremony&&!preview?'':line.value,false);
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
    if(!ceremony&&preview!==line.value)stage(line.value,false);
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
    if(draft===null)draft={text:line.value,original,motif:sky.value};
    untouched=false;
    line.value=original=received.text;sky.value=received.motif;
    reader.close();
    update();stage(line.value,true);
    show($('folio'),'THE LAST TOKEN　 /　 LIGHT 01');
    $('restore').hidden=false;
    notice('Recovered from a card · Local preview only','已从星图读回 · 仅在本地预览');
    if(innerWidth<=840)document.querySelector('aside').scrollIntoView({block:'center'});
  };
  $('restore').onclick=()=>{
    clearTimeout(editing);
    line.value=draft.text;original=draft.original;sky.value=draft.motif;draft=null;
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
    const {name,mainnet}=networks[key];
    $('network-name').textContent=name;
    $('network').dataset.mainnet=mainnet;
    show($('network-kind'),mainnet?'Mainnet':'Testnet',mainnet?'主网':'测试网');
    const note=$('network-note');
    note.dataset.mainnet=mainnet;
    if(mainnet)show(note,'Mainnet · Real ETH · Permanent','主网 · 消耗真实 ETH · 永久生效');
    else show(note,'Testnet · Free','测试网 · 免费体验');
    show($('deploy'),'Deploy my own on '+name,'在 '+name+' 部署我的合约');
    show($('mint'),'Inscribe on '+name,'在 '+name+' 刻字');
    show($('switch'),'Switch wallet to '+name,'切换钱包到 '+name);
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
  $('copy-address').onclick=async()=>{
    const key=network,saved=address.value.trim();
    if(!saved||saved!==verified.get(key))return;
    let copied=false;
    try{await navigator.clipboard.writeText(saved);copied=true}catch{}
    if(key!==network||saved!==address.value.trim())return;
    if(copied)show($('copy-status'),'Copied','已复制');
    else{
      address.select();
      show($('copy-status'),'Copy the selected address.','请手动复制已选中的地址。');
    }
  };
  let provider,account='',chain='',revision=0,operation,objectURL;
  const consent=$('consent'),figure=$('certificate'),download=$('save-certificate');
  const tokenLink=$('token-link');
  function clearCertificate(){
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=null;
    figure.querySelector('img').removeAttribute('src');
    figure.hidden=download.hidden=tokenLink.hidden=true;
    download.removeAttribute('href');
    tokenLink.removeAttribute('href');
  }
  function resetStatus(){
    clearCertificate();
    consent.checked=false;
    state.dataset.error=state.dataset.success=false;
    show(state,'');
    $('receipt').removeAttribute('href');show($('receipt'),'');
  }
  function enableMint(){
    $('mint').disabled=busy||!valid(line.value)||(networks[network].mainnet&&!consent.checked);
  }
  consent.onchange=enableMint;
  const actions={none:['retry'],connect:['connect'],switch:['switch'],contract:['deploy'],
    ready:['mint','read'],done:['celebrate']};
  function step(next,en,cn){
    modal.dataset.step=next;
    busy=next==='busy';
    const ready=next==='ready',contract=next==='contract';
    for(const id of Object.values(actions).flat())$(id).hidden=!actions[next]?.includes(id);
    picker.disabled=address.disabled=busy;
    $('contracts').hidden=!contract&&!ready;
    $('contract-info').hidden=!ready||verified.get(network)!==address.value.trim();
    $('deploy-card').hidden=!contract;
    $('risk').hidden=!ready||!networks[network].mainnet;
    $('setup').hidden=next==='done';
    $('deploy').disabled=!!address.value.trim();
    enableMint();
    if(en!==undefined)show(state,en,cn);
  }
  function describeWallet(){
    const bar=$('wallet-status'),{name,chainId}=networks[network];
    if(!account)return show(bar,'○ Not connected','○ 未连接');
    const short=account.slice(0,6)+'…'+account.slice(-4);
    if(chain===chainId)return show(bar,'● '+short+' · '+name+' ✓');
    const actual=Object.values(networks).find(n=>n.chainId===chain)?.name||chain;
    show(bar,'● Wallet on '+actual+' ≠ '+name,'● 钱包当前网络 '+actual+' ≠ '+name);
  }
  function guide(){
    describeWallet();
    const {name,chainId}=networks[network];
    if(!provider)return step('none','No wallet found. Open in a wallet browser.','未检测到钱包，请在钱包浏览器中打开。');
    if(!account)return step('connect','Connect to use your address.','连接钱包以使用你的地址。');
    if(chain!==chainId)return step('switch','Switch to '+name+' to continue.','切换到 '+name+' 后继续。');
    if(!validAddress(address.value.trim())){
      if(address.value.trim())return step('contract','Enter a valid address or clear it to deploy.','请填入有效地址，或清空后部署。');
      return step('contract','Paste a TLT address or deploy a new collection.','粘贴 TLT 地址或部署独立系列。');
    }
    if(!valid(line.value))return step('ready','Read now or shorten your line to inscribe.','可直接读回，刻字前请检查文字。');
    step('ready','Check the contract and words before publishing.','发布前请核对合约和文字。');
  }
  function explain(error,action){
    state.dataset.error=true;
    const detail=String(error?.data?.message||error?.shortMessage||error?.message||'').replace(/\s+/g,' ').trim().slice(0,160);
    if(error?.code===4001&&action==='switch')show(state,'Switch canceled','已取消切网');
    else if(error?.code===4902&&action==='switch'){
      const name=networks[network].name;
      show(state,'Add '+name+' in your wallet first','请先在钱包中添加 '+name);
    }
    else if(error?.code===4001)show(state,'Wallet request canceled.','你已取消钱包请求。');
    else if(error?.code===-32002)show(state,'MetaMask already has a pending prompt. Open the MetaMask extension to respond.','MetaMask 已有待处理的确认弹窗，请点右上角小狐狸图标查看。');
    else if(error?.translations)show(state,...error.translations);
    else if(detail)show(state,'Wallet request failed: '+detail,'钱包请求失败：'+detail);
    else show(state,'Wallet request failed. Check your wallet for details.','钱包请求失败，请在钱包中查看详情。');
  }
  function detach(){
    for(const event of ['accountsChanged','chainChanged']){
      (provider?.removeListener||provider?.off)?.call(provider,event,changed);
    }
    provider=null;
  }
  function changed(){
    if(!modal.open)return;
    // The connect/switch buttons refresh when their prompt settles. Cancel
    // pending reads and estimates immediately if the wallet changes mid-flow.
    if(busy&&!operation)return;
    if(operation){
      operation.abort();
      operation=null;
      refresh({translations:['Wallet changed. Check your activity before retrying.','钱包已变化，请核对交易记录后再试。']});
    }else refresh();
  }
  async function refresh(error,action){
    const ticket=++revision;
    resetStatus();
    step('checking','Checking wallet…','正在检查钱包…');
    show($('wallet-status'),'○ Checking…','○ 检查中…');
    try{
      if(!provider){
        const found=await pickProvider();
        if(ticket!==revision||!modal.open)return;
        provider=found;
        for(const event of ['accountsChanged','chainChanged'])provider?.on?.(event,changed);
      }
      let timer;
      try{
        const snapshot=provider&&await Promise.race([
          TLTWallet.inspect(provider,document.documentElement.lang),
          new Promise((_,reject)=>{timer=setTimeout(()=>reject({translations:['Wallet did not respond. Try again.','钱包未响应，请重试。']}),4000)})
        ]);
        if(ticket!==revision||!modal.open)return;
        account=snapshot?.account||'';
        chain=snapshot?.chain||'';
      }finally{clearTimeout(timer)}
      guide();
    }catch(err){
      if(ticket!==revision||!modal.open)return;
      detach();account=chain='';
      guide();
      explain(err);
    }
    if(error)explain(error,action);
  }
  $('retry').onclick=()=>refresh();
  picker.onchange=()=>{
    if(busy){picker.value=network;return}
    selectNetwork(picker.value);
    refresh();
  };
  address.oninput=()=>{
    drafts.set(network,address.value);
    displayAddress();
    resetStatus();
    guide();
  };
  for(const action of ['connect','switch'])$(action).onclick=async()=>{
    if(!modal.open||modal.dataset.step!==action)return;
    const ticket=++revision;
    step('busy','Check your wallet…','请查看钱包…');
    let error;
    try{
      if(action==='connect')await TLTWallet.connect(provider);
      else await TLTWallet.switchNetwork(provider,network);
    }catch(err){error=err}
    if(ticket===revision&&modal.open)refresh(error,action);
  };
  async function previewCertificate(result,ticket){
    const {address,id}=result,{explorer,name}=networks[network];
    tokenLink.href=explorer+'token/'+address+'?a='+id;
    const site=network==='base'?'Basescan':'Etherscan';
    show(tokenLink,'View on '+site+' ↗','在 '+site+' 查看 ↗');
    tokenLink.hidden=false;
    try{
      const svg=await TLTWallet.certificate(provider,network,address,id);
      if(ticket!==revision||!modal.open)return;
      const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
      if(doc.documentElement.localName!=='svg'||doc.querySelector('parsererror'))throw Error();
      const img=figure.querySelector('img');
      objectURL=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
      img.src=objectURL;
      await img.decode();
      if(ticket!==revision||!modal.open)return;
      show(figure.querySelector('figcaption'),'#'+id+' · '+name+' · On-chain certificate','#'+id+' · '+name+' · 链上凭证');
      download.download='TLT-'+name+'-'+id+'.svg';
      download.href=objectURL;
      figure.hidden=download.hidden=false;
    }catch{
      if(ticket!==revision||!modal.open)return;
      if(objectURL)URL.revokeObjectURL(objectURL);
      objectURL=null;
      figure.querySelector('img').removeAttribute('src');
      show(tokenLink,'Preview unavailable · view on explorer','暂时无法预览 · 前往区块浏览器查看');
    }
  }
  for(const mode of ['deploy','mint','read'])$(mode).onclick=async()=>{
    if(!modal.open||modal.dataset.step!==(mode==='deploy'?'contract':'ready'))return;
    const key=network,{name,explorer,mainnet}=networks[key];
    const text=line.value,motif=choices.indexOf(selected());
    if(mode==='mint'&&(!valid(text)||(mainnet&&!consent.checked)))return;
    const ticket=++revision;
    operation=new AbortController();
    const active=()=>ticket===revision&&modal.open;
    resetStatus();
    step('busy','Checking wallet…','正在检查钱包…');
    try{
      const result=await TLTWallet.perform({mode,network:key,provider,account,signal:operation.signal,
        address:address.value.trim(),line:text,motif,artifact:window.TLT,lang:document.documentElement.lang,
        status:(msg,pair)=>{if(active())show(state,...(pair||[msg,msg]))},submitted:hash=>{
          if(!active())return;
          $('receipt').href=explorer+'tx/'+hash;
          show($('receipt'),'View '+name+' transaction ↗','查看 '+name+' 交易 ↗');
        }});
      if(!active())return;
      address.value=result.address;
      drafts.delete(key);
      verified.set(key,result.address);
      try{localStorage.setItem(storageKey(key),result.address)}catch{}
      displayAddress();
      state.dataset.success=true;
      if(mode==='deploy'){
        step('ready','Contract ready · Next: inscribe','合约已就绪 · 下一步：刻字');
        return;
      }
      untouched=false;
      clearTimeout(editing);
      line.value=original=result.saved;sky.value=choices[result.motif];
      update();stage(result.saved,false);
      modal.querySelector('blockquote').textContent=result.saved;
      show($('folio'),name.toUpperCase()+'　 /　 #'+result.id);
      notice('Read inscription #'+result.id+' from '+name,'已从 '+name+' 读回第 '+result.id+' 号刻字');
      step('done');
      if(mode==='mint')show(state,'✦ #'+result.id+' · Inscribed on '+name,'✦ 第 '+result.id+' 号 · 已刻上 '+name);
      else show(state,'✦ #'+result.id+' · Read from '+name,'✦ 第 '+result.id+' 号 · 已从 '+name+' 读回');
      previewCertificate(result,ticket);
    }catch(error){
      if(!active())return;
      guide();
      explain(error,mode);
    }finally{if(ticket===revision)operation=null}
  };
  if(ceremony){
    for(const id of ['network','inscribe','wallet','sky-note','reader','reader-open'])$(id).remove();
    for(const el of document.querySelectorAll('.chain-info,script[src="wallet.js"],script[src="contract.js"]'))el.remove();
  }else{
    selectNetwork(network);
    $('network').onclick=$('chain').onclick=()=>{
      modal.querySelector('blockquote').textContent=line.value;
      refresh();
      modal.showModal();
      modal.querySelector('.wallet-body').scrollTop=0;
    };
    modal.onclose=()=>{
      if(modal.open)return;
      ++revision;
      operation?.abort();operation=null;
      busy=false;
      detach();
      resetStatus();
    };
  }
  labels();
  update();
  stage(line.value,false);
})();
