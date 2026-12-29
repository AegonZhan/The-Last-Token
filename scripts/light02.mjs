import {readFile,writeFile,stat} from 'node:fs/promises';
import {extname} from 'node:path';
import {createHash} from 'node:crypto';
import '../docs/light02.js';
import '../docs/player02.js';
const {format,open,seal,decode,pitches}=globalThis.Light02;
const suffix=p=>extname(p).slice(1).toLowerCase();
const help='node scripts/light02.mjs <input.json|input.tlt|input.tl2|input.hex> [output.tl2|output.json|output.tlt|output.html]';
try{
  const [input,output,...extra]=process.argv.slice(2);
  if(!input||extra.length)throw Error(help);
  const file=await stat(input);
  if(!file.isFile()||file.size>65536)throw Error('Expected a file of at most 65536 bytes');
  const raw=await open(await readFile(input),suffix(input));
  const work=decode(raw);
  if(output){
    const ext=suffix(output);
    if(!['tl2','tlt','json','html'].includes(ext))throw Error(help);
    const data=ext==='html'?await globalThis.Player02.build(raw,output.toLowerCase().endsWith('.zh.html')):
      ext==='tl2'?await seal(raw):ext==='tlt'?raw:JSON.stringify(work,null,2)+'\n';
    await writeFile(output,data,{flag:'wx'});
  }
  console.log(JSON.stringify({format,seconds:12,notes:Object.values(work.score).flat().length,
    litPixels:work.frames.flat().join('').split('#').length-1,range:[pitches.at(-1),pitches[0]],
    rawSHA256:createHash('sha256').update(raw).digest('hex'),checksumVerified:suffix(input)==='tl2'}));
}catch(e){
  console.error(e instanceof SyntaxError?'Invalid UTF-8 JSON':e.message);
  process.exitCode=1;
}
