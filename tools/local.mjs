import {createServer} from 'node:http';
import {existsSync,linkSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {join,extname} from 'node:path';
import {randomUUID,randomBytes} from 'node:crypto';
import {database} from './sqlite.mjs';
import worker from '../dist/worker.mjs';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const assets={fetch(req){
 const name=new URL(req.url).pathname.slice(1),type=mime[extname(name)];
 if(!type||!/^[\w.-]+$/.test(name))return new Response(null,{status:404});
 try{return new Response(req.method==='HEAD'?null:readFileSync(new URL('../public/'+name,import.meta.url)),{headers:{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}})}
 catch{return new Response(null,{status:404})}
}};
export const localFile=base=>join(base,'academy.sqlite');
function createLocal(file,t){
 const temporary=file+'.'+randomUUID();
 writeFileSync(temporary,'',{flag:'wx',mode:0o600});
 try{
  const {sql,init}=database(temporary);
  try{
   init();
   const id=randomUUID(),uid='local:'+id,school=t.code.toLowerCase(),now=Date.now();
   const book={db:[],bookings:[],settings:[],needsSetup:true};
   sql.exec('BEGIN IMMEDIATE');
   sql.prepare('INSERT INTO schools(id,label,book,updated,retained_from) VALUES(?,?,?,?,?)').run(school,t.label,JSON.stringify(book),now,'');
   sql.prepare("INSERT INTO members(id,email,uid,school,role,mask,label,stamp,created) VALUES(?,?,?,?,'director',15,'원장님',?,?)").run(id,uid,uid,school,randomUUID(),now);
   sql.prepare('INSERT INTO logins(member,handle,digest) VALUES(?,?,?)').run(id,t.code+'/'+t.login,t.hash);
   sql.prepare('INSERT INTO onda_install(marker,owner,recovery) VALUES(?,?,?)').run(t.marker,id,t.recovery);
   sql.exec('COMMIT')
  }finally{sql.close()}
  // Atomic publish. Never overwrite a file created by another open installer.
  linkSync(temporary,file);
 }finally{rmSync(temporary,{force:true})}
}
export async function runLocal(base,t){
 const file=localFile(base);
 if(t)createLocal(file,t);
 if(!existsSync(file))throw Error('missing');
 const {db,sql}=database(file);
 // Optional server-side setting only. No key is embedded in the UI or the book.
 const keyFile=join(base,'drive-local.key');
 if(!existsSync(keyFile))writeFileSync(keyFile,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});
 const env={ASSETS:assets,DB:db,DRIVE_SECRET:readFileSync(keyFile,'utf8'),KASI_HOLIDAY_SERVICE_KEY:process.env.KASI_HOLIDAY_SERVICE_KEY};let origin,cookie,record;
 try{
  sql.exec('CREATE TABLE IF NOT EXISTS onda_drive (school TEXT PRIMARY KEY, payload TEXT NOT NULL, lease INTEGER NOT NULL, ticket TEXT NOT NULL)');
  record=sql.prepare('SELECT label,upper(id) AS code FROM schools WHERE active=1').get();
  if(!record)throw Error('school');
  sql.exec('CREATE TABLE IF NOT EXISTS onda_book_written (school TEXT PRIMARY KEY);');
  sql.exec(readFileSync(new URL('../drizzle/0006_reviews.sql',import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
  sql.exec(readFileSync(new URL('../drizzle/0007_teacher_messages.sql',import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
  await worker.scheduled({},env)
 }catch(e){sql.close();throw e}
 const http=createServer(async(req,res)=>{
  const end=(code)=>{res.writeHead(code,{'Cache-Control':'no-store'});res.end()};
  try{
   if(!origin||req.headers.host!==origin.slice(7)||!/^\/(?![\/\\])/.test(req.url)||!['GET','HEAD','POST'].includes(req.method))return end(403);
   if(req.headers.origin&&req.headers.origin!==origin||req.method==='POST'&&req.headers.origin!==origin||req.method==='POST'&&['same-site','cross-site'].includes(req.headers['sec-fetch-site']))return end(403);
   if(req.url.startsWith('/api/parent-calendar'))return end(404);
   const headers=new Headers(req.headers);
   const own=(headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='));
   headers.delete('cookie');
   if(own)headers.set('cookie','__Host-onda'+own.slice(cookie.length));
   const parts=[];let size=0;
   for await(const chunk of req){size+=chunk.length;if(size>12000000)return end(413);parts.push(chunk)}
   const msg=new Request(origin+req.url,{method:req.method,headers,body:req.method==='POST'?Buffer.concat(parts):undefined});
   const reply=await worker.fetch(msg,env);
   const out=Object.fromEntries(reply.headers);
   if(out['set-cookie'])out['set-cookie']=out['set-cookie'].replace(/^__Host-onda=/,cookie+'=').replace(/; Secure/i,'');
   res.writeHead(reply.status,out);res.end(Buffer.from(await reply.arrayBuffer()))
  }catch{if(!res.headersSent)end(500);else res.end()}
 });
 try{
  await new Promise((ok,no)=>{http.once('error',no);http.listen(0,'127.0.0.1',ok)});
  const port=http.address().port;
  origin='http://127.0.0.1:'+port;cookie='onda-local-'+port;
  const timer=setInterval(()=>worker.scheduled({},env).catch(()=>console.warn('보관 기간 자동 정리를 다음 실행 때 재시도합니다.')),900000);timer.unref();
  return {...record,url:origin,close:async()=>{clearInterval(timer);await new Promise(ok=>http.close(ok));sql.close()}}
 }catch(e){sql.close();throw e}
}
