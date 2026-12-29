// Registered Light 02 prints only. No HTML, XML, camera, OCR or network access.
(() => {
  'use strict';
  const bad=code=>{throw new Error(code)};
  function crc32(raw){
    let crc=-1;
    for(const byte of raw){
      crc^=byte;
      for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return ((~crc)>>>0).toString(16).padStart(8,'0').toUpperCase();
  }
  const limit=16*1024*1024;
  function imageInfo(data){
    if(!(data instanceof Uint8Array)||data.length<24||data.length>limit)bad('file');
    const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
    const u16=i=>view.getUint16(i),u32=i=>view.getUint32(i);
    function size(w,h,mime){
      if(w*h>32000000||Math.min(w,h)<750||Math.max(w,h)<1100||Math.max(w,h)/Math.min(w,h)>2)bad('size');
      return {w,h,mime};
    }
    if(u32(0)===0x89504e47&&u32(4)===0x0d0a1a0a&&u32(8)===13&&u32(12)===0x49484452)
      return size(u32(16),u32(20),'image/png');
    if(u16(0)!==0xffd8)bad('file');
    let i=2;
    while(i+4<=data.length){
      if(data[i++]!==255)bad('file');
      while(data[i]===255)i++;
      const marker=data[i++];
      if(i+2>data.length||marker===0xda||marker===0xd9)bad('file');
      const len=u16(i);
      if(len<2||i+len>data.length)bad('file');
      if([0xc0,0xc1,0xc2].includes(marker)&&len>=8)return size(u16(i+5),u16(i+3),'image/jpeg');
      i+=len;
    }
    bad('file');
  }
  // Normalize the entire sheet, never retain the user's source image.
  const W=1782,H=1260;
  async function raster(file){
    if(!file||!file.size||file.size>limit)bad('file');
    const bytes=new Uint8Array(await file.arrayBuffer());
    const {mime,w,h}=imageInfo(bytes);
    const bmp=await createImageBitmap(new Blob([bytes],{type:mime}));
    const surface=document.createElement('canvas');
    try{
      if(bmp.width*bmp.height!==w*h)bad('size');
      surface.width=W;surface.height=H;
      const ctx=surface.getContext('2d',{alpha:false,willReadFrequently:true});
      ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
      ctx.imageSmoothingQuality='high';
      if(bmp.width<bmp.height){
        ctx.translate(W,0);ctx.rotate(Math.PI/2);ctx.drawImage(bmp,0,0,H,W);
      }else ctx.drawImage(bmp,0,0,W,H);
      const rgba=ctx.getImageData(0,0,W,H).data,gray=new Uint8Array(W*H);
      for(let k=0,j=0;k<gray.length;k++,j+=4)gray[k]=(77*rgba[j]+150*rgba[j+1]+29*rgba[j+2])>>8;
      return gray;
    }finally{bmp.close();surface.width=surface.height=0}
  }
  function corner(gray,right,bottom){
    const w=213,h=165,x0=right?W-w:0,y0=bottom?H-h:0;
    const mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
    // A registration square covers about 0.9% of a corner. Ignore isolated specks.
    const hist=new Uint32Array(256);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)hist[gray[(y0+y)*W+x0+x]]++;
    function percentile(p){
      let n=p*w*h;
      for(let i=0;i<256;i++)if((n-=hist[i])<=0)return i;
    }
    const threshold=(percentile(.004)+percentile(.5))/2;
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)mask[y*w+x]=gray[(y0+y)*W+x0+x]<threshold;
    const delta=[1,-1,w,-w];
    let best=Infinity,point;
    for(let seed=0;seed<mask.length;seed++){
      if(!mask[seed])continue;
      let left=w,top=h,bottomEdge=0,end=0,sx=0,sy=0,count=1;
      mask[seed]=0;queue[0]=seed;
      for(let j=0;j<count;j++){
        const p=queue[j],x=p%w,y=Math.floor(p/w);
        left=Math.min(left,x);top=Math.min(top,y);end=Math.max(end,x);bottomEdge=Math.max(bottomEdge,y);
        sx+=x;sy+=y;
        for(const d of delta)if(mask[p+d]){mask[p+d]=0;queue[count++]=p+d}
      }
      const dx=end-left+1,dy=bottomEdge-top+1,density=count/(dx*dy);
      if(dx<12||dy<12||dx>30||dy>30||dx/dy<.7||dx/dy>1.42||density<.72)continue;
      const cost=Math.abs(dx-18)+Math.abs(dy-18)+15*(1-density);
      if(cost<best){best=cost;point=[x0+sx/count+.5,y0+sy/count+.5,threshold]}
    }
    return point||bad('corners');
  }
  function sampler(gray){
    if(!(gray instanceof Uint8Array)||gray.length!==W*H)bad('size');
    const [x0,y0,t0]=corner(gray,false,false),[x1,y1,t1]=corner(gray,true,false);
    const [x2,y2,t2]=corner(gray,true,true),[x3,y3,t3]=corner(gray,false,true);
    const ax=x1-x2,ay=y1-y2,bx=x3-x2,by=y3-y2,cx=x0-x1+x2-x3,cy=y0-y1+y2-y3;
    const det=ax*by-bx*ay;
    if(Math.abs(det)<W*H*.4)bad('corners');
    const g=(cx*by-bx*cy)/det,h=(ax*cy-cx*ay)/det;
    return (x,y)=>{
      const u=(x-8)/281,v=(y-8)/193,s=1+g*u+h*v;
      const X=Math.floor((x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/s);
      const Y=Math.floor((y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/s);
      if(X<1||Y<1||X>=W-1||Y>=H-1)bad('corners');
      const k=Y*W+X;
      const threshold=(1-v)*((1-u)*t0+u*t1)+v*((1-u)*t3+u*t2);
      return (gray[k]<threshold)+(gray[k+1]<threshold)+(gray[k-1]<threshold)+(gray[k-W]<threshold)+(gray[k+W]<threshold)>=3;
    };
  }
  function bits(sample,film,orientation){
    const out=new Uint8Array(film?256:90);
    for(let i=0;i<out.length*8;i++){
      const n=i>>8;
      const x=film?23.25+68*(n%4)+3.1*(i%16):31+5*Math.floor(i/15);
      const y=film?47+76*Math.floor(n/4)+3.1*((i>>4)%16):51+6*(i%15);
      if(sample(orientation&1?297-x:x,orientation&2?209-y:y))out[i>>3]|=128>>(i&7);
    }
    return out;
  }
  // CRC differences for a fixed length depend only on the flipped bit.
  // Build once, then verify the candidate against the printed code again.
  let corrections;
  function repair(bytes,actual,expected){
    if(!corrections){
      corrections=new Map();
      const probe=new Uint8Array(346),base=parseInt(crc32(probe),16);
      for(let i=0;i<2768;i++){
        probe[i>>3]=128>>(i&7);
        const delta=base^parseInt(crc32(probe),16);
        if(corrections.has(delta))bad('match');
        corrections.set(delta,i);
        probe[i>>3]=0;
      }
    }
    const bit=corrections.get(parseInt(actual,16)^parseInt(expected,16));
    if(bit===undefined)return false;
    bytes[bit>>3]^=128>>(bit&7);
    return crc32(bytes)===expected;
  }
  function readScans(a,b,code){
    if(typeof code!=='string'||!/^[0-9a-f]{8}$/i.test(code))bad('code');
    const pages=[sampler(a),sampler(b)];
    let found,corrected=true;
    for(const i of [0,1]){
      const scores=[0,1,2,3].map(flip=>bits(pages[i],false,flip));
      const films=[0,1,2,3].map(flip=>bits(pages[1-i],true,flip));
      for(const score of scores)for(const film of films){
        const bytes=new Uint8Array(346);
        bytes.set(score);bytes.set(film,90);
        const actual=crc32(bytes),expected=code.toUpperCase();
        if(actual!==expected&&!repair(bytes,actual,expected))continue;
        if(found&&found.some((x,n)=>x!==bytes[n]))bad('match');
        if(actual===expected)corrected=false;
        found=bytes;
      }
    }
    if(!found)bad('match');
    return {bytes:found,corrected};
  }
  const recover=(a,b,code)=>readScans(a,b,code).bytes;
  globalThis.Scan02=Object.freeze({crc32,imageInfo,raster,recover,readScans});
})();
