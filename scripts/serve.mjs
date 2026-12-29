import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const port=Number(process.env.PORT||4173);
const files=new Set(['index.html','style.css','mark.svg','art.js','contract.js','app.js','card.js','wallet.js',
  'light02.html','light02.css','light02.js','scan02.js','player02.js','cinema.js']);
http.createServer(async(req,res)=>{
  const file=req.url.split('?')[0].slice(1)||'index.html';
  if(!files.has(file)||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return}
  try{
    const body=await readFile(new URL('../docs/'+file,import.meta.url));
    res.writeHead(200,{'content-type':types[extname(file)]+'; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});
    res.end(body);
  }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('TLT  http://127.0.0.1:'+port));
