import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {workflow} from './install-core.mjs';
import {adapter} from './cloud.mjs';

export function start(root,cloud,base){
 const session=workflow(root,cloud,base),key=randomBytes(28).toString('hex');
 let origin,closed=false,clock;
 const ui=new Map([['/icon.svg',['icon.svg','image/svg+xml']],['/',['index.html','text/html']],['/setup.css',['setup.css','text/css']],['/setup.js',['setup.js','text/javascript']]]);
 const serve=createServer(async(req,res)=>{
  const send=(status,data={},mime='application/json')=>{
   res.writeHead(status,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});
   res.end(mime==='application/json'?JSON.stringify(data):data)
  };
  try{
   if(closed||!origin||req.headers.host!==origin.slice(7)||req.headers['sec-fetch-site']==='cross-site')return send(403);
   if(req.method==='GET'&&ui.has(req.url)){
    const [file,type]=ui.get(req.url);
    return send(200,readFileSync(join(root,'setup',file)),type)
   }
   if(req.url!=='/install'||req.method!=='POST'||req.headers.origin!==origin||req.headers.authorization!=='Bearer '+key||req.headers['content-type']!=='application/json')return send(403);
   req.setEncoding('utf8');let raw='';
   for await(const chunk of req){raw+=chunk;if(raw.length>2500)return send(413)}
   const data=JSON.parse(raw);
   refresh();
   if(data.action==='status')return send(200,session.status());
   if(data.action==='close'&&!session.busy()){
    send(200,{stage:'closed'});void close();return
   }
   session.command(data).catch(()=>{});
   return send(202,session.status())
  }catch{return send(409)}
 });
 const refresh=()=>{
  clearTimeout(clock);
  clock=setTimeout(()=>session.busy()||session.localActive()?refresh():close(),20*60*1000);
  clock.unref()
 };
 const close=async()=>{
  if(closed)return;
  closed=true;clearTimeout(clock);serve.close();
  try{await session.close()}catch{console.warn('연결 종료 상태를 확인해 주세요.')}
 };
 return new Promise((ok,no)=>{
  serve.once('error',no);
  serve.listen(0,'127.0.0.1',()=>{
   origin='http://127.0.0.1:'+serve.address().port;
   refresh();ok({url:origin+'/#'+key,close});
  })
 })
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=fileURLToPath(new URL('../',import.meta.url)),cloud=adapter(root);
 try{
  const app=await start(root,cloud);
  process.on('exit',()=>cloud.erase());
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void app.close()});
  console.log('온다 출석부 • 설치하는 동안 이 창을 열어 두세요. 이 컴퓨터에 저장하면 출석부를 쓰는 동안에도 열어 두세요.\n브라우저가 열리지 않으면 아래 주소를 이 컴퓨터에서 열어 주세요. 주소는 공유하지 마세요.\n'+app.url);
  const launcher=process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open';
  const child=spawn(launcher,[app.url],{stdio:'ignore',detached:true});child.on('error',()=>{});child.unref()
 }catch{console.error('실행할 수 없습니다. Node.js 24를 확인하고 새 폴더에 압축을 풀어 주세요.');process.exitCode=1}
}
