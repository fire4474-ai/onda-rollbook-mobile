import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apiKit,newRow,patch,today} from './kit.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const fresh=()=>apiKit({fresh:true});
const courses=[{name:'  창의 미술 ',minutes:75,rooms:['햇살반','달빛반']},{name:'코딩',minutes:40,rooms:['열린 교실']}];
const features={video:false,camp:false,mail:false};
const start=async (d,opts={},code=200)=>d('initialize',{courses,features,rev:(await d('read')).rev,...opts},code);
test('new school has no catalog, enrollments or samples before the owner chooses; draft is one-time',async()=>{
 const x=fresh(),a=await x.director(),b=await x.director();
 const pristine=await a('read');
 assert.equal(pristine.needsSetup,true);
 assert.deepEqual(pristine.book.settings,[]);assert.deepEqual(pristine.book.db,[]);
 await a('backup',{},409);
 await a('catalog',{rev:pristine.rev,change:{kind:'add',name:'물리'}},409);
 const saved=await start(a);
 assert.equal(saved.needsSetup,false);
 assert.deepEqual(saved.book.settings.map(s=>[s.name,s.duration]),[['창의 미술',75],['코딩',40]]);
 assert.deepEqual(saved.features,features);
 for(const k of ['db','bookings','closures','holidayOpenDays'])assert.deepEqual(saved.book[k],[]);
 for(const k of ['camps','enrollmentEvents','lessonUpdates','pastCourses','originals'])assert.equal(saved[k]?.length||0,0);
 for(const [i,p] of saved.roomPlans.entries()){
  assert.equal(p.days.length,7);assert.equal(p.draft,false);
  for(const day of p.days){assert.deepEqual(day.rooms.map(s=>s.name),courses[i].rooms);assert.deepEqual(day.seats,[])}
 }
 await b('initialize',{courses,features,rev:pristine.rev},409);await start(b,{},409);
 assert.deepEqual((await b('read')).roomPlans,saved.roomPlans);
 assert.equal((await a('team')).staff.length,0);
 const backup=await a('backup');assert.deepEqual(backup.data.features,features);
 await a('restore',{archive:backup,rev:saved.rev,confirm:true},409);
 x.sql.close()
});
test('incomplete, duplicate, invalid and excessive settings make no partial changes',async()=>{
 const x=fresh(),d=await x.director(),before=await d('read');
 for(const spec of [[],[courses[0],courses[0]],[{...courses[0],name:'전체'}],[{...courses[0],name:'<img>'}],[{...courses[0],minutes:0}],[{...courses[0],rooms:[]}],[{...courses[0],rooms:['A',' a ']}],[{...courses[0],rooms:['  ']}],[{...courses[0],rooms:['<input>']}],Array(32).fill(courses[0])])await start(d,{courses:spec},422);
 await start(d,{features:{...features,mail:'yes'}},422);
 assert.deepEqual(await d('read'),before);x.sql.close()
});
test('permissions, disabled tools and first classroom assignments persist on a second session',async()=>{
 const x=fresh(),d=await x.director(),s=await start(d);
 const staff={label:'가상 교사',login:'newteacher',mask:2,password:crypto.randomUUID()};
 await d('issue',staff);const t=await x.login({...staff,pass:staff.password}),r=await t('read');
 assert.equal(r.book.settings[0].name,'');assert.equal(r.book.settings[1].name,'코딩');
 assert.equal(r.roomPlans.length,1);await t('features',{rev:r.rev,features},403);
 await start(t,{},403);await t('messageCount',{},409);
 const plan=s.roomPlans[0],room=plan.days[2].rooms[1];
 const row=newRow(1,crypto.randomUUID(),'가상학생',0,2,today,900);delete row.studentKey;
 row.duration=75;
 const req=patch(null,row,s.rev);
 req.delta.enroll={group:row.family,link:null,roomChoices:[{w:2,version:plan.version,room:room.key}]};
 const saved=await d('save',req);
 assert.equal(saved.roomPlans[0].days[2].seats[0][1],room.key);
 await d('assignVideo',{id:1,rev:saved.rev,day:today,time:1020,repeat:false},409);
 await d('camp',{rev:saved.rev,confirm:true,change:{kind:'delete',key:crypto.randomUUID()}},409);
 const on=await d('features',{features:{camp:true,video:true,mail:true},rev:saved.rev});
 await t('messageCount');const v=await d('assignVideo',{id:1,rev:on.rev,day:today,time:1020,repeat:false});
 await d('features',{features,rev:v.rev},409);
 const after=await (await x.director())('read');
 assert.equal(after.features.video,true);assert.equal(after.book.db.length,1);assert.equal(after.book.db[0].alerts[0].kind,'video');
 x.sql.close()
});
test('restore from 3.1 or 3.2 bypasses setup, keeps destination owner, never overwrites',async()=>{
 for(const legacy of [false,true]){
  const x=apiKit({fresh:!legacy}),d=await x.director();
  if(legacy){assert.equal((await d('read')).needsSetup,false);await start(d,{},409)}
  else await start(d,{features:{...features,camp:true}});
  const archive=await d('backup'),y=fresh(),dest=await y.director(),rev=(await dest('read')).rev;
  const preview=await dest('restore',{rev,archive});
  assert.equal((await dest('read')).needsSetup,true);
  await dest('restore',{rev:preview.rev,archive,confirm:true});
  const result=await dest('read');assert.equal(result.needsSetup,false);
  assert.deepEqual((await dest('backup')).data,archive.data);
  await dest('restore',{rev:result.rev,archive,confirm:true},409);await start(dest,{},409);
  x.sql.close();y.sql.close()
 }
});
test('single subject and one classroom do not depend on four legacy subject slots',async()=>{
 const x=fresh(),d=await x.director(),s=await start(d,{courses:[courses[1]]});
 assert.equal(s.mask,1);assert.equal(s.roomPlans[0].days[3].rooms.length,1);
 const r=newRow(1,crypto.randomUUID(),'연습',0,2,today,840);delete r.studentKey;
 const req=patch(null,r,s.rev);req.delta.enroll={group:r.family,link:null,roomChoices:[]};
 const saved=await d('save',req);
 assert.equal(saved.roomPlans[0].days[2].seats.length,1);
 const edited={...saved.book.db[0],marks:{[today]:'p'}};
 await d('save',patch(saved.book.db[0],edited,saved.rev));
 const backup=await d('backup');assert.equal(backup.data.db[0].marks[today],'p');
 const next=await x.director(),state=await next('read');
 assert.equal(state.book.db.length,1);assert.equal(state.book.settings[0].name,'코딩');x.sql.close()
});
test('first login form rejects missing fields and keeps steps private until confirmation',()=>{
 const code=readFileSync('public/first-run.js','utf8');
 const ctx={};runInNewContext(code.replace('return {showIfNeeded,manage,reset}', 'return {blank,validate}')+';this.helper=academyStart',ctx);
 const draft=ctx.helper.blank();assert.ok(ctx.helper.validate(draft));assert.equal(draft.features.video,false);
 draft.courses[0].name='독서';assert(!ctx.helper.validate(draft));draft.step++;
 assert.ok(ctx.helper.validate(draft));draft.courses[0].rooms=['A',' A'];assert.ok(ctx.helper.validate(draft));
 draft.courses[0].rooms=['교실'];assert(!ctx.helper.validate(draft));
 assert(!/localStorage|sessionStorage/.test(code));
});
import {ownerSpec} from '../tools/owner.mjs';
import {runLocal} from '../tools/local.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SchoolLedger} from '../dist/worker.mjs';
import '../docs/install-code.js';
test('practice page matches the real wizard, never sends a request, and includes no storage code',()=>{
 for(const file of ['first-run.js','first-run.css'])assert.deepEqual(readFileSync('docs/'+file),readFileSync('public/'+file));
 assert.match(readFileSync('docs/preview.html','utf8'),/connect-src 'none'/);
 assert.doesNotMatch(readFileSync('docs/preview.js','utf8'),/localStorage|fetch\(|sessionStorage|indexedDB/);
});
function client(send){
 let stamp,cookie='';
 return async (action,body={})=>{
  const res=await send({method:'POST',headers:{cookie,'x-rollbook':'1','content-type':'application/json'},body:JSON.stringify({action,stamp,...body})});
  const result=await res.json();assert.equal(res.status,200,action+' '+result.error);
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
  if(result.stamp)stamp=result.stamp;
  return result
 }
}
test('desktop HTTP setup serves wizard assets and retains the owner choices when reopened',async t=>{
 const base=mkdtempSync(join(tmpdir(),'onda-desktop-')),password=crypto.randomUUID();
 const {boot}=ownerSpec({label:'가상 시험 교실',code:'TRIAL',password,repeat:password});
 let local=await runLocal(base,boot);
 t.after(async()=>{await local.close();rmSync(base,{recursive:true,force:true})});
 for(const asset of ['/','/first-run.js','/first-run.css']){
  const res=await fetch(local.url+asset);assert.equal(res.status,200);
  assert.match(await res.text(),/academyStart/)
 }
 const session=async()=>{
  const call=client(req=>fetch(local.url+'/api/book',{...req,headers:{...req.headers,origin:local.url}}));
  await call('login',{login:'director',password});return call
 };
 const director=await session();
 assert.equal((await director('read')).needsSetup,true);
 const a=await start(director);await local.close();local=await runLocal(base);
 const check=await session(),b=await check('read');
 assert.deepEqual(b.roomPlans,a.roomPlans);assert.equal(b.needsSetup,false);
 assert.deepEqual(b.features,features);assert.deepEqual(b.book.db,[])
});
// Exercise the production SchoolLedger and phone bootstrap with a local SQLite adapter.
// Miniflare also has its own integration tests for the actual Workers runtime.
test('mobile codes provision two isolated ledgers, one of which restores an encrypted file',async t=>{
 function makeLedger(boot){
  const raw=new DatabaseSync(':memory:');t.after(()=>raw.close());
  let alarm=null,ready;
  const sql={databaseSize:0,exec(text,...args){
   const rows=!args.length&&text.includes(';')&&!text.trim().match(/^SELECT/i)?(raw.exec(text),[]):raw.prepare(text).all(...args);
   return {toArray:()=>rows,one:()=>{assert.equal(rows.length,1);return rows[0]}}
  }};
  const storage={sql,getAlarm:async()=>alarm,setAlarm:async next=>{alarm=next},transactionSync(fn){
   raw.exec('BEGIN');try{const r=fn();raw.exec('COMMIT');return r}catch(err){raw.exec('ROLLBACK');throw err}
  }};
  const ledger=new SchoolLedger({storage,blockConcurrencyWhile(fn){ready=fn()}},{ONDA_BOOT:JSON.stringify(boot)});
  return async(path,init)=>{await ready;return ledger.fetch(new Request('https://school.invalid/api/'+path,init))}
 }
 const accounts=[];
 for(const suffix of ['A','B']){
  const password=crypto.randomUUID();
  const {boot}=await globalThis.ondaInstall.makeBootstrap('가상 학교 '+suffix,password,password);
  const app=makeLedger(boot);
  const status=await (await app('status')).json();assert.equal(status.version,'3.3');assert.ok(status.alarm);
  const call=client(init=>app('book',init));await call('login',{login:'director',password});
  const first=await call('read');assert.deepEqual(first.book.settings,[]);assert.equal(first.needsSetup,true);
  accounts.push(call)
 }
 const [a,b]=accounts;
 const chosen=await start(a,{courses:[courses[1]]});
 const row=newRow(1,crypto.randomUUID(),'예시학생',0,2,today,840);delete row.studentKey;
 const req=patch(null,row,chosen.rev);req.delta.enroll={group:row.family,link:null,roomChoices:[]};
 const saved=await a('save',req),before=saved.book.db[0];
 await a('save',patch(before,{...before,marks:{[today]:'p'}},saved.rev));
 const snapshot=await a('backup');
 const src=readFileSync('public/independent.js','utf8'),ctx={TextEncoder,TextDecoder,Uint8Array,crypto,Blob,ArrayBuffer,atob,btoa};
 runInNewContext(src.slice(src.indexOf('async function archiveCipher'),src.indexOf('function archiveScreen')),ctx);
 const pass=crypto.randomUUID(),bin=await ctx.archiveCipher(pass,new TextEncoder().encode(JSON.stringify(snapshot)),false);
 const encrypted=new Uint8Array(await bin.arrayBuffer());
 await assert.rejects(ctx.archiveCipher(crypto.randomUUID(),encrypted,true));
 const archive=await ctx.archiveCipher(pass,encrypted,true);
 const target=await b('read');assert.deepEqual(target.book.db,[]);assert.deepEqual(target.book.settings,[]);
 const view=await b('restore',{archive,rev:target.rev});await b('restore',{archive,rev:view.rev,confirm:true});
 const restored=await b('read');assert.equal(restored.book.db[0].marks[today],'p');
 assert.deepEqual(restored.roomPlans,snapshot.data.roomPlans);assert.deepEqual(restored.features,features);
 assert.equal(restored.school,'가상 학교 B');assert.equal((await a('read')).school,'가상 학교 A')
});
test('first setup offers exactly camp and mail, leaving private scheduling opt-in in academy management',async()=>{
 const source=readFileSync('public/first-run.js','utf8');
 const ctx={esc:String};
 runInNewContext(source.replace('return {showIfNeeded,manage,reset}', 'return {flagFields,flags,startOptions}')+';this.wizard=academyStart',ctx);
 const {flagFields,flags,startOptions}=ctx.wizard;
 const initial=flagFields(features,startOptions);
 assert.deepEqual([...initial.matchAll(/data-option="(.*?)"/g)].map(x=>x[1]),['camp','mail']);
 assert.doesNotMatch(initial,/개별 일정|checked/);
 assert.match(flagFields({...features,video:true}),/data-option="video" checked/);
 const x=fresh(),d=await x.director();
 try{
  const form={querySelector(sel){return {checked:sel.includes('mail')}}};
  const s=await start(d,{features:{video:false,...flags(form,startOptions)}});
  assert.deepEqual(s.features,{video:false,mail:true,camp:false});
  assert.deepEqual(s.book.db,[]);
  const enabled=await d('features',{rev:s.rev,features:{...s.features,video:true}});
  assert.equal(enabled.features.video,true);
  assert.deepEqual(enabled.book,s.book)
 }finally{x.sql.close()}
});
test('new schedule label is recognized in memos and supports both spacing styles',()=>{
 const ctx={week:'일월화수목금토',weekOrder:[1,2,3,4,5,6,0],featureOn:()=>true};
 const src=readFileSync('public/memo.js','utf8');
 runInNewContext(src.slice(0,src.indexOf('function openScheduleMemo(')),ctx);
 for(const text of ['개별 일정','개별일정']){
  const change=ctx.readScheduleMemo('연습 월요일 '+text+'을 금요일 5시로 변경');
  assert.equal(change.kind,'video');assert.equal(change.origin,1);assert.equal(change.target,5);assert.equal(change.time,1020);
 }
 ctx.featureOn=()=>false;
 assert.ok(ctx.readScheduleMemo('연습 월요일 개별 일정을 금요일 5시로 변경').problem);
 assert.equal(ctx.readScheduleMemo('연습 수업을 화목으로 변경').kind,'week')
});
