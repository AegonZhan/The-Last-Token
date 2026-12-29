// The caller selects a target. Never switch a wallet's network automatically.
(function(root) {
  const networks=Object.freeze({
    sepolia:Object.freeze({name:'Sepolia',chainId:'0xaa36a7',mainnet:false,explorer:'https://sepolia.etherscan.io/'}),
    base:Object.freeze({name:'Base',chainId:'0x2105',mainnet:true,explorer:'https://basescan.org/'}),
    ethereum:Object.freeze({name:'Ethereum',chainId:'0x1',mainnet:true,explorer:'https://etherscan.io/'})
  });
  const addressPattern=/^0x[0-9a-fA-F]{40}$/;
  const validAddress=s=>typeof s==='string'&&addressPattern.test(s)&&!/^0x0{40}$/.test(s);
  const hex=s=>Array.from(new TextEncoder().encode(s),b=>b.toString(16).padStart(2,'0')).join('');
  const word=n=>BigInt(n).toString(16).padStart(64,'0');
  // Keep Chinese as the API default for existing callers. The UI also keeps
  // both strings so an in-flight request can be relabeled without repeating it.
  function failure(lang,en,zh){
    return Object.assign(Error(lang==='en'?en:zh),{translations:[en,zh]});
  }
  const encode=(text,motif,lang='zh-CN')=>{
    if(/[\x00-\x1f\x7f\ud800-\udfff]/u.test(text))throw failure(lang,'Use a single line without control characters.','请使用不含控制字符的单行文字。');
    const body=hex(text);
    if(!body.length || body.length>192 || !text.trim())throw failure(lang,'Enter 1–96 bytes of nonblank text.','刻字需为 1 至 96 字节的非空文字。');
    if(motif!==undefined&&(!Number.isInteger(motif)||motif<0||motif>3))throw failure(lang,'Unknown sky.','未知母题。');
    return (motif===undefined?word(32):word(64)+word(motif))+word(body.length/2)+body.padEnd(Math.ceil(body.length/64)*64,'0');
  };
  const decode=(raw,lang='zh-CN')=>{
    if(!/^0x[a-f0-9]+$/i.test(raw)||raw.length<130||BigInt(raw.slice(0,66))!==32n)throw failure(lang,'Invalid inscription data.','刻字数据格式错误。');
    const n=Number(BigInt('0x'+raw.slice(66,130)));
    if(!n||n>96||raw.length<130+2*n)throw failure(lang,'Could not read the inscription.','无法读取刻字。');
    const bytes=raw.slice(130,130+n*2).match(/../g).map(s=>parseInt(s,16));
    return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(new Uint8Array(bytes));
  };

  async function perform({mode,provider,address,line,motif,artifact,status,submitted,lang,network='sepolia'}) {
    function report(en,zh){
      if(lang===undefined)status(zh);
      else status(lang==='en'?en:zh,[en,zh]);
    }
    if(!['read','mint','deploy'].includes(mode))throw failure(lang,'Invalid action.','操作无效。');
    if(typeof network!=='string'||!Object.hasOwn(networks,network))throw failure(lang,'Unknown network.','未知网络。');
    const {name,chainId,mainnet}=networks[network];
    const target=name+(mainnet?' mainnet':' testnet');
    const targetZh=name+(mainnet?' 主网':' 测试网');
    if(mode!=='deploy'&&!validAddress(address))throw failure(lang,'Enter the full contract address or deploy a contract first.','填入完整的合约地址，或先部署新合约。');
    const payload=mode==='mint'?encode(line,motif,lang):'';
    if(!provider?.request)throw failure(lang,'No wallet found. Open this page in a browser wallet and select '+target+'.','未检测到钱包。请在带钱包的浏览器内打开，切换到 '+targetZh+'。');
    async function checkNetwork(){
      let current;
      try{
        current=await provider.request({method:'eth_chainId'});
      }catch(err){
        const msg=String(err?.message||'');
        if(!/not supported|unsupported|unknown method|does not exist/i.test(msg))throw err;
        try{
          const ver=await provider.request({method:'net_version'});
          if(typeof ver==='string'&&/^\d+$/.test(ver))current='0x'+BigInt(ver).toString(16);
          else if(typeof ver==='number'&&Number.isSafeInteger(ver)&&ver>=0)current='0x'+ver.toString(16);
        }catch{}
        if(typeof current!=='string')
          throw failure(lang,'This wallet provider does not support Ethereum chain checks (another extension may be overriding window.ethereum). Disable conflicting wallet extensions or unlock MetaMask and retry.','当前钱包插件不支持以太坊网络校验（可能有其他钱包扩展抢占了 window.ethereum）。请先停用冲突钱包或确认已开启 MetaMask 后重试。');
      }
      if(typeof current!=='string'||current.toLowerCase()!==chainId)
        throw failure(lang,'Switch your wallet to the '+target+' ('+Number(chainId)+').','请在钱包中切换到 '+targetZh+'（'+Number(chainId)+'）。');
    }
    // Wallet prompts and receipt polling can span a network change.
    async function rpc(method,...params){
      await checkNetwork();
      return provider.request({method,params});
    }
    report('Checking the '+name+' network…','检查 '+name+' 网络…');
    const [from]=await rpc('eth_requestAccounts');
    if(!validAddress(from))throw failure(lang,'No wallet address connected.','未连接地址。');
    const verify=async to=>{
      if((await rpc('eth_getCode',to,'latest')).toLowerCase()!==artifact.runtime)
        throw failure(lang,'Stopped. The contract at this address does not match this version of TLT.','地址中的合约与本版 TLT 不一致，已停止。');
    };
    const data=(name,params)=>'0x'+artifact.methods[name]+params;
    const read=(name,params)=>rpc('eth_call',{to:address,data:data(name,params)},'latest');
    async function getMotif(id){
      const n=Number(BigInt(await read('motif(uint256)',word(id))));
      if(n<0||n>3)throw failure(lang,'Could not verify the sky.','无法核对母题。');
      return n;
    }
    async function lookup(){
      return BigInt(await read('written(address)',word(from)));
    }
    if(mode!=='deploy'){
      await verify(address);
      const id=await lookup();
      if(mode==='read'){
        if(!id)throw failure(lang,'This address has no inscription in this contract.','此地址还没有在该合约刻字。');
        const saved=decode(await read('inscription(uint256)',word(id)),lang);
        const selected=await getMotif(id);
        await checkNetwork();
        return {address,id,saved,motif:selected};
      }
      if(id)throw failure(lang,'Inscription #'+id+' already exists. You can read it back.','已刻过第 '+id+' 号，可选择读回。');
    }
    const tx={from,value:'0x0',data:artifact.init};
    if(mode==='mint'){
      tx.to=address;
      tx.data=data(motif===undefined?'inscribe(string)':'inscribeWithMotif(string,uint8)',payload);
    }
    await rpc('eth_estimateGas',tx);
    if((await rpc('eth_accounts'))[0]?.toLowerCase()!==from.toLowerCase())throw failure(lang,'The wallet address changed. Please confirm again.','钱包地址已切换，请重新确认。');
    report('Check '+target+', the action and gas fee in your wallet.','请核对钱包中的 '+targetZh+'、操作和 Gas 费用。');
    const hash=await rpc('eth_sendTransaction',tx);
    if(!/^0x[0-9a-f]{64}$/i.test(hash))throw failure(lang,'The wallet did not return a valid transaction ID.','钱包没有返回有效交易编号。');
    submitted(hash);
    report('Waiting for confirmation. Do not submit again.','等待区块确认，请勿重复提交。');
    for(let n=0;n<75;n++){
      const receipt=await rpc('eth_getTransactionReceipt',hash);
      if(!receipt){await new Promise(done=>setTimeout(done,2400));continue}
      if(receipt.status!=='0x1')throw failure(lang,'Transaction unsuccessful. Check the '+name+' record.','交易未成功，请查询 '+name+' 交易记录。');
      if(mode==='deploy'){
        const deployed=receipt.contractAddress;
        if(!validAddress(deployed))throw failure(lang,'No contract address returned. Check the transaction.','未取得合约地址，请查阅交易。');
        await verify(deployed);
        await checkNetwork();
        return {address:deployed};
      }
      const id=await lookup();
      if(!id||decode(await read('inscription(uint256)',word(id)),lang)!==line)
        throw failure(lang,'Transaction included, but the words could not be verified. Read them back later.','交易已出块，但文字尚未核对成功，请稍后读回。');
      const selected=await getMotif(id);
      await checkNetwork();
      if(motif!==undefined&&selected!==motif)throw failure(lang,'The sky differs from the one submitted.','母题与提交内容不符。');
      return {address,id,saved:line,motif:selected};
    }
    throw failure(lang,'Still waiting. Check the transaction before submitting again.','仍在等待确认，请先查看交易，勿重复提交。');
  }
  root.TLTWallet={perform,encode,decode,networks,validAddress};
})(globalThis);
