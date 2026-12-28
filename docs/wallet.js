// Sepolia-only adapter. It never requests a signature during a preview.
(function(root) {
  const chain='0xaa36a7';
  const addressPattern=/^0x[0-9a-fA-F]{40}$/;
  const hex=s=>Array.from(new TextEncoder().encode(s),b=>b.toString(16).padStart(2,'0')).join('');
  const word=n=>BigInt(n).toString(16).padStart(64,'0');
  const encode=text=>{
    const body=hex(text);
    if(!body.length || body.length>192 || !text.trim())throw Error('刻字需为 1 至 96 字节的非空文字。');
    return word(32)+word(body.length/2)+body.padEnd(Math.ceil(body.length/64)*64,'0');
  };
  const decode=raw=>{
    if(!/^0x[a-f0-9]+$/i.test(raw)||raw.length<130||BigInt(raw.slice(0,66))!==32n)throw Error('刻字数据格式错误。');
    const n=Number(BigInt('0x'+raw.slice(66,130)));
    if(!n||n>96||raw.length<130+2*n)throw Error('无法读取刻字。');
    const bytes=raw.slice(130,130+n*2).match(/../g).map(s=>parseInt(s,16));
    return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(new Uint8Array(bytes));
  };

  async function perform({mode,provider,address,line,artifact,status,submitted}) {
    if(!['read','mint','deploy'].includes(mode))throw Error('操作无效。');
    if(mode!=='deploy'&&!addressPattern.test(address))throw Error('填入完整的合约地址，或先部署新合约。');
    const payload=mode==='mint'?encode(line):'';
    if(!provider?.request)throw Error('未检测到钱包。请在带以太坊钱包的浏览器内打开，切换到 Sepolia。');
    const rpc=(method,...params)=>provider.request({method,params});
    async function checkNetwork(){
      if((await rpc('eth_chainId')).toLowerCase()!==chain)throw Error('请在钱包中切换到 Sepolia 测试网（11155111）。');
    }
    status('检查 Sepolia 网络…');
    await checkNetwork();
    const [from]=await rpc('eth_requestAccounts');
    if(!addressPattern.test(from))throw Error('未连接地址。');
    await checkNetwork();
    const verify=async to=>{
      if((await rpc('eth_getCode',to,'latest')).toLowerCase()!==artifact.runtime)
        throw Error('地址中的合约与本版 TLT 不一致，已停止。');
    };
    const data=(name,params)=>'0x'+artifact.methods[name]+params;
    const read=(name,params)=>rpc('eth_call',{to:address,data:data(name,params)},'latest');
    async function lookup(){
      return BigInt(await read('written(address)',word(from)));
    }
    if(mode!=='deploy'){
      await verify(address);
      const id=await lookup();
      if(mode==='read'){
        if(!id)throw Error('此地址还没有在该合约刻字。');
        const saved=decode(await read('inscription(uint256)',word(id)));
        return {address,id,saved};
      }
      if(id)throw Error('已刻过第 '+id+' 号，可选择读回。');
    }
    const tx={from,chainId:chain,value:'0x0',data:artifact.init};
    if(mode==='mint'){
      tx.to=address;
      tx.data=data('inscribe(string)',payload);
    }
    await rpc('eth_estimateGas',tx);
    if((await rpc('eth_accounts'))[0]?.toLowerCase()!==from.toLowerCase())throw Error('钱包地址已切换，请重新确认。');
    await checkNetwork();
    status('请核对钱包中的测试网、操作和费用。');
    const hash=await rpc('eth_sendTransaction',tx);
    if(!/^0x[0-9a-f]{64}$/i.test(hash))throw Error('钱包没有返回有效交易编号。');
    submitted(hash);
    status('等待区块确认，请勿重复提交。');
    for(let n=0;n<75;n++){
      await checkNetwork();
      const receipt=await rpc('eth_getTransactionReceipt',hash);
      if(!receipt){await new Promise(done=>setTimeout(done,2400));continue}
      if(receipt.status!=='0x1')throw Error('交易未成功，请查询测试网记录。');
      if(mode==='deploy'){
        const target=receipt.contractAddress;
        if(!addressPattern.test(target))throw Error('未取得合约地址，请查阅交易。');
        await verify(target);
        return {address:target};
      }
      const id=await lookup();
      if(!id||decode(await read('inscription(uint256)',word(id)))!==line)
        throw Error('交易已出块，但文字尚未核对成功，请稍后读回。');
      return {address,id,saved:line};
    }
    throw Error('仍在等待确认，请先查看交易，勿重复提交。');
  }
  root.TLTWallet={perform,encode,decode};
})(globalThis);
