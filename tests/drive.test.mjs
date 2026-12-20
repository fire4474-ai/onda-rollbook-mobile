import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID,createHash,pbkdf2Sync,randomBytes} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import worker from '../dist/worker.mjs';
import {schema} from '../lib/drive.ts';
import {apiKit,today,shift,kst,generate} from './kit.mjs';
import {retentionStart} from '../lib/retention.ts';
const source=readFileSync('public/independent.js','utf8');
const plain={crypto,Uint8Array,Array,Blob,TextEncoder,TextDecoder};
runInNewContext(source.slice(source.indexOf('async function archiveCipher'),source.indexOf('function archiveScreen')),plain);
const bytes=b=>Buffer.from(b).toString('base64');
const auth={client:'local-example.apps.googleusercontent.com',secret:randomUUID(),free:true};
const decrypt=async(b,pw)=>JSON.parse(JSON.stringify(await plain.archiveCipher(pw,new Uint8Array(b),true)));
const sha=buf=>createHash('sha256').update(buf).digest('hex');
const dummy=()=>({refresh:randomUUID(),user:randomUUID(),files:new Map(),removed:[],calls:[],jobs:new Map(),fail:'',errors:[]});
export function googleMock(g){
 return async(url,init={})=>{
  try{
   const u=new URL(url),p=u.pathname,b=init.body;
   const out=(o,code=200)=>Response.json(o,{status:code,headers:{etag:'"abc"'}});
   if(init.redirect!==undefined)assert.equal(init.redirect,'manual');assert.equal(u.protocol,'https:');
   assert.ok(['www.googleapis.com','oauth2.googleapis.com'].includes(u.hostname));
   g.calls.push([init.method||'GET',p]);
   if(p==='/revoke')return out({});
   if(p==='/token'){
    if(b.get('grant_type')==='authorization_code'){
     assert.ok(b.get('code_verifier').length>=43);
     return out({access_token:'temp',refresh_token:g.refresh,scope:'https://www.googleapis.com/auth/drive.file'})
    }
    if(g.fail==='auth')return out({error:'invalid_grant'},400);
    assert.equal(b.get('refresh_token'),g.refresh);return out({access_token:'temp'})
   }
   assert.equal(new Headers(init.headers).get('authorization'),'Bearer temp');
   if(p.endsWith('/about'))return out({user:{emailAddress:'test@example.invalid',permissionId:g.user}});
   if(p.endsWith('/generateIds'))return out({ids:[randomUUID()]});
   if(p==='/drive/v3/files'){
    const m={...JSON.parse(b),shared:false,ownedByMe:true,trashed:false};
    assert.equal(m.mimeType,'application/vnd.google-apps.folder');
    g.files.set(m.id,m);return out(m)
   }
   if(p==='/upload/drive/v3/files'){
    if(init.method==='POST'){
     assert.equal(u.searchParams.get('uploadType'),'resumable');
     const meta=JSON.parse(b);
     g.jobs.set(meta.id,meta);
     if(g.fail==='full')return out({error:'storageQuotaExceeded'},403);
     const base=g.fail==='redirect'?'https://invalid.example':'https://www.googleapis.com';
     return new Response('',{headers:{Location:base+p+'?uploadType=resumable&upload_id='+meta.id}})
    }
    assert.equal(init.method,'PUT');
    const id=u.searchParams.get('upload_id'),meta=g.jobs.get(id);
    assert.equal(g.files.has(id),false);
    assert.equal(Buffer.from(b).subarray(0,5).toString(),'ONDA1');
    g.files.set(id,{...meta,size:String(b.length),shared:false,ownedByMe:true,trashed:false,sha256Checksum:sha(b),body:b});
    if(g.fail==='lost')return out({error:'timeout'},503);
    return out({id})
   }
   assert.ok(p.startsWith('/drive/v3/files/'));
   const id=p.split('/').at(-1),m=g.files.get(id);
   if(!m)return out({},404);
   if(init.method==='DELETE'){
    if(g.fail==='delete')return out({},503);
    assert.equal(new Headers(init.headers).get('if-match'),'"abc"');
    g.removed.push(id);g.files.delete(id);return new Response(null,{status:204})
   }
   const {body,...meta}=m;
   if(g.fail==='corrupt'&&body)meta.sha256Checksum='0'.repeat(64);
   return out(meta)
  }catch(e){g.errors.push(e);throw e}
 }
}
async function school(t,n=0){
 const now=Date.now,fetch=globalThis.fetch;
 const x=apiKit(),g=dummy();
 t.after(()=>{Date.now=now;globalThis.fetch=fetch;x.sql.close();assert.deepEqual(g.errors,[])});
 x.sql.exec(schema);x.env.DRIVE_SECRET=randomUUID();
 const go=(delta,min=10)=>{Date.now=()=>Date.parse(shift(today,delta)+'T00:00:00+09:00')+min*60000};
 if(n)await x.mutate(b=>generate(b,n));
 const a=await x.director();
 globalThis.fetch=googleMock(g);
 const pw=randomUUID(),salt=randomBytes(16);
 const keys={key:bytes(pbkdf2Sync(pw,salt,600000,32,'sha256')),salt:bytes(salt)};
 const begin=async()=>{
  const {url}=await a('driveBegin',auth),u=new URL(url);
  assert.equal(u.origin,'https://accounts.google.com');
  assert.equal(u.searchParams.get('scope'),'https://www.googleapis.com/auth/drive.file');
  assert.equal(u.searchParams.get('access_type'),'offline');
  assert.equal(u.searchParams.get('redirect_uri'),'https://test.invalid/');
  assert.ok(!url.includes(auth.secret));
  return {code:randomUUID(),state:u.searchParams.get('state')}
 };
 const enable=async()=>{
  const res=await a('driveFinish',await begin());
  assert.equal(res.review,'test@example.invalid');
  return a('driveEnable',{...keys,reviewId:res.reviewId,consent:true})
 };
 const tick=()=>worker.scheduled({},x.env);
 const files=()=>[...g.files.values()].filter(f=>f.body);
 const login=()=>x.director();
 return {x,a,g,pw,go,tick,files,begin,enable,login,keys}
}
test('Google consent, single session, owner-only, encrypted secrets and disconnect',async t=>{
 const {x,a,g,begin,go,tick,keys,login}=await school(t);
 const second=await login();
 await a('issue',{login:'teacher',password:'safe-pass',mask:1,label:'연습 담당'});
 const teacher=await x.login({login:'teacher',pass:'safe-pass'});await teacher('read');
 for(const action of ['driveBegin','driveStatus','driveRetry','driveEnable','driveDisconnect'])await teacher(action,{},403);
 await a('driveBegin',{...auth,free:false},422);
 const response=await begin();
 await second('driveFinish',response,422);
 await a('driveFinish',{...response,state:'invalid'},422);
 assert.equal(g.calls.length,0);
 const review=await a('driveFinish',response);
 await a('driveFinish',response,422);
 const opts={reviewId:review.reviewId,...keys};
 await a('driveEnable',opts,422);await second('driveEnable',{...opts,consent:true},422);
 assert.equal(g.files.size,0);
 const s=await a('driveEnable',{...opts,consent:true});
 assert.equal(s.warning,'');assert.ok(s.last);
 const raw=x.sql.prepare('select * from onda_drive').get();
 const view=JSON.stringify([raw,s,await a('read'),await a('backup')]);
 for(const v of [auth.secret,g.refresh,keys.key])assert.ok(!view.includes(v));
 assert.equal((await a('driveDisconnect',{confirm:true})).revoked,true);
 const size=g.calls.length;go(1);await tick();assert.equal(g.calls.length,size);assert.equal(g.removed.length,0)
});
test('35 Korean dates, 30 daily copies, independent 2-year retention and byte-verified restore into a fresh school',async t=>{
 const {a,x,g,enable,go,tick,files,pw,login}=await school(t,4);
 const before=await a('backup');
 const initial=await enable();assert.equal(initial.warning,'');assert.equal(initial.count,1);
 const first=files()[0];
 const data=await decrypt(first.body,pw);assert.deepEqual(data.data,before.data);
 await assert.rejects(decrypt(first.body,'incorrect-password'));
 assert.ok(!Buffer.from(first.body).includes(Buffer.from('연습001')));
 const manual={...first,id:randomUUID()};g.files.set(manual.id,manual);
 for(let i=1;i<=34;i++){
  go(i);await tick();const k=g.calls.length;await tick();assert.equal(g.calls.length,k);
  if(i===29)assert.equal(g.removed.length,0);
  if(i===30)assert.deepEqual(g.removed,[first.id])
 }
 assert.equal(g.removed.length,5);assert.ok(g.files.has(manual.id));
 const kept=files().filter(x=>x.id!==manual.id);
 assert.deepEqual(kept.map(x=>x.appProperties.day),Array.from({length:30},(_,i)=>shift(today,i+5)));
 const newest=await decrypt(kept.at(-1).body,pw);
 const owner=await login();assert.deepEqual(newest.data,(await owner('backup')).data);
 assert.equal(x.head().retained_from,retentionStart());
 const old=shift(today,34-63);
 assert.ok(newest.data.db.some(r=>r.marks[old]==='p'));
 const y=apiKit();t.after(()=>y.sql.close());go(34);
 const dest=await y.director(),v=await dest('restore',{archive:newest,rev:y.head().rev});
 await dest('restore',{archive:newest,rev:v.rev,confirm:true});
 assert.deepEqual((await dest('backup')).data,newest.data);
 await dest('restore',{archive:newest,rev:y.head().rev,confirm:true},409);
 assert.equal(new Set(kept.map(f=>Buffer.from(f.body).subarray(21,33).toString('hex'))).size,30)
});
test('failed upload, integrity check, quota and token failures never erase existing backups',async t=>{
 const {g,go,tick,enable,login}=await school(t);
 await enable();
 let day=30;
 for(const kind of ['full','auth','redirect','corrupt']){
  g.fail=kind;go(day++);await tick();
  assert.ok((await (await login())('driveStatus')).warning);
  assert.equal(g.removed.length,0)
 }
 g.fail='';go(day);await tick();assert.equal(g.removed.length,1)
});
test('lost response, overlap, interrupted deletion and edited automatic copies',async t=>{
 const {g,go,tick,files,enable,login}=await school(t);
 await enable();const edited=files()[0];edited.name='수동으로 보관.onda';
 go(1);g.fail='lost';await tick();assert.equal(files().length,2);
 g.fail='';go(1,25);await tick();assert.equal(files().length,2);
 go(31);g.fail='delete';await tick();assert.equal(g.removed.length,0);
 g.fail='';go(31,40);await Promise.all([tick(),tick()]);
 assert.equal(files().length,2);assert.equal(g.removed.length,1);assert.ok(g.files.has(edited.id));
 assert.ok((await (await login())('driveStatus')).warning)
});
test('200 students and two years of schedules use a single daily encrypted upload and no paid endpoints',async t=>{
 const {x,g,files,enable,go,tick,pw}=await school(t,200);
 const s=await enable();assert.equal(s.warning,'');
 const n=g.calls.length,reads=x.stats.read,writes=x.stats.writes;
 go(1);await tick();
 const last=files().at(-1);assert.equal(files().length,2);assert.ok(last.body.length<11998500);
 const payload=await decrypt(last.body,pw);assert.equal(payload.data.db.length,1800);
 console.log('200-student simulation',JSON.stringify({dailyCalls:g.calls.length-n,bytes:last.body.length,bytes30:last.body.length*30,adapterReads:x.stats.read-reads,writes:x.stats.writes-writes}));
 assert.ok(g.calls.length-n<=8)
});
test('Cloudflare SQLite alarm runs with phone offline, two independent installations and a mocked Drive',async t=>{
 const {Miniflare,Response:MFResponse}=await import('miniflare');
 const {ownerSpec}=await import('../tools/owner.mjs');
 const password=randomUUID(),g=dummy(),mock=googleMock(g);
 const boot=ownerSpec({label:'연습',code:'DUMMY',password,repeat:password}).boot;
 const entry=readFileSync('dist/worker.mjs','utf8');
 // Advance the clock in the isolated runtime only. No public alarm URL exists in the app.
 const clock=Date.parse('2035-01-01T00:10:00+09:00');
 const sim="import base,{SchoolLedger} from './worker.mjs';let ms="+clock+";Date.now=()=>ms;export default base;export class Probe extends SchoolLedger{async fetch(q){if(q.headers.has('simulate-tomorrow')){ms+=86400000;await this.alarm();return Response.json({next:await this.state.storage.getAlarm()})}return super.fetch(q)}}";
 async function outboundService(req){
  const code=req.headers.get('content-type')||'';
  const buf=Buffer.from(await req.arrayBuffer());
  const body=code.includes('form-urlencoded')?new URLSearchParams(buf.toString()):code.includes('json')?buf.toString():buf;
  const r=await mock(req.url,{method:req.method,body,headers:req.headers});
  return new MFResponse(r.status===204?null:await r.arrayBuffer(),{status:r.status,headers:Object.fromEntries(r.headers)})
 }
 const mf=new Miniflare({modules:[{type:'ESModule',path:'probe.mjs',contents:sim},{type:'ESModule',path:'worker.mjs',contents:entry}],
   cf:false,compatibilityDate:'2026-05-01',bindings:{ONDA_BOOT:JSON.stringify(boot)},outboundService,durableObjects:{LEDGER:{className:'Probe',useSQLite:true}}});
 t.after(()=>mf.dispose());
 let cookie='',stamp;
 const a=async(action,extra={})=>{
  const r=await mf.dispatchFetch('https://isolated.invalid/api/book',{method:'POST',headers:{'content-type':'application/json',cookie,'x-rollbook':'1'},body:JSON.stringify({action,stamp,...extra})});
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
  const b=await r.json();if(b.stamp)stamp=b.stamp;
  assert.deepEqual(g.errors,[]);assert.equal(r.status,200,action+': '+b.error);
  return b
 };
 await a('login',{login:'director',password});
 const book=await a('read');
 await a('initialize',{courses:[{name:'과학',minutes:60,rooms:['햇살반']}],features:{camp:false,video:false,mail:false},rev:book.rev});
 const {url}=await a('driveBegin',auth);
 const {reviewId}=await a('driveFinish',{code:randomUUID(),state:new URL(url).searchParams.get('state')});
 const salt=randomBytes(16),pw=randomUUID();
 const s=await a('driveEnable',{key:bytes(pbkdf2Sync(pw,salt,600000,32,'sha256')),salt:bytes(salt),reviewId,consent:true});
 assert.equal(s.warning,'');assert.equal(s.count,1);
 const ns=await mf.getDurableObjectNamespace('LEDGER');
 const other=ns.get(ns.idFromName('other-simulation'));
 async function alarm(obj){
  const r=await obj.fetch('https://isolated.invalid/',{headers:{'simulate-tomorrow':'yes'}});return r.json()
 }
 const before=g.calls.length;
 await alarm(other);assert.equal(g.calls.length,before);
 const school=ns.get(ns.idFromName('school-v1'));
 const {next}=await alarm(school);
 assert.ok(next>=clock+2*86400000);
 assert.deepEqual(g.errors,[]);
 const files=[...g.files.values()].filter(f=>f.body);
 assert.equal(files.length,2);
 assert.equal((await decrypt(files[1].body,pw)).data.settings[0].name,'과학')
});
test('three attempts per day, subsequent recovery with the same folder, no access to a shared folder',async t=>{
 const {x,enable,g,go,tick,files,login}=await school(t);
 const first=await enable();const folder=g.files.get(first.folder);
 g.fail='full';
 for(const m of [10,25,40]){go(1,m);await tick()}
 assert.equal(g.calls.filter(c=>c[0]==='POST'&&c[1].startsWith('/upload/')).length,4);
 const stopped=g.calls.length;
 for(const m of [55,70,100,400]){go(1,m);await tick()}
 assert.equal(g.calls.length,stopped);assert.equal(files().length,1);
 g.fail='';folder.shared=true;go(2);await tick();
 assert.equal(files().length,1);assert.match((await (await login())('driveStatus')).warning,/공유/);
 folder.shared=false;go(2,25);await tick();
 assert.equal(files().length,2);assert.equal((await (await login())('driveStatus')).warning,'');
 assert.equal(x.head().retained_from,retentionStart())
});
test('OAuth timeout and reauthorization reject a different Drive account and preserve the first vault',async t=>{
 const {a,go,g,begin,enable,files}=await school(t);
 const expired=await begin();go(0,860);
 await a('driveFinish',expired,422);assert.equal(g.calls.length,0);
 const first=await enable();const original=g.user;g.user=randomUUID();
 await a('driveFinish',await begin(),422);g.user=original;
 const again=await enable();
 assert.equal(again.folder,first.folder);assert.equal(files().length,1);
 assert.equal(g.removed.length,0)
});
