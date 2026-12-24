import {Miniflare} from 'miniflare';
import {readFileSync} from 'node:fs';
import {ownerSpec} from '../tools/owner.mjs';
import {generate,today,cut} from '../tools/sample.mjs';
import {kst,patch} from './kit.mjs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const password=randomUUID(),code='TEST02',spec=ownerSpec({label:'테스트 학원',code,password,repeat:password});
const runtime=()=>new Miniflare({modules:true,cf:false,script:'Date.now=()=>'+kst(today)+';\n'+readFileSync('dist/worker.mjs','utf8'),compatibilityDate:'2026-05-01',bindings:{ONDA_BOOT:JSON.stringify(spec.boot)},durableObjects:{LEDGER:{className:'SchoolLedger',useSQLite:true}}});
let mf=runtime();
try{
 const status=await mf.dispatchFetch('https://local.test/api/status');
 const health=await status.json();
 console.log('status',status.status,health.ready,health.alarm,health.from);
 assert.ok(health.ready&&health.alarm&&health.from===cut&&health.marker===spec.boot.marker);
 const client=()=>{
  let cookie='',stamp;
  return async(action,fields={},expected=200)=>{
   const start=performance.now();
   const req={method:'POST',headers:{'x-rollbook':'1','content-type':'application/json',cookie},body:JSON.stringify({action,stamp,...fields})};
   const res=await mf.dispatchFetch('https://local.test/api/book',req);
   if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
   const body=await res.json();
   console.log('local wall ms',action,res.status,Math.round(performance.now()-start));
   assert.equal(res.status,expected,body.error);
   if(body.stamp)stamp=body.stamp;
   return body
  }
 };
 const director=client(),staff=client();
 await director('read',{},401);
 await director('login',{code,login:'director',password});
 const fresh=await director('read');
 assert.equal(fresh.book.db.length,0);assert.equal(fresh.needsSetup,true);
 const courses=['영어','수학'].map(name=>({name,minutes:50,rooms:['1교실']}));
 const first=await director('initialize',{courses,features:{mail:true,camp:true,video:true},rev:fresh.rev});
 await director('issue',{login:'teacher',password,mask:1,label:'테스트 선생님'});
 await staff('login',{code,login:'teacher',password});
 assert.equal((await staff('read')).mask,1);
 console.log('initial OK');
 const delivery={id:randomUUID(),target:(await director('messageList')).roster[0].id,text:'가상 메시지'};
 await director('messageSend',delivery);
 assert.equal((await staff('messageCount')).pending,1);
 assert.equal((await staff('messageList')).items[0].body,delivery.text);
 const receipt=await staff('messageConfirm',{id:delivery.id});
 assert.equal(receipt.confirmed,(await director('messageList')).items[0].confirmed);
 assert.equal((await director('read')).rev,first.rev);
 console.log('PASS private delivery and acknowledgement, unchanged book revision');
 const sample=structuredClone(first.book);generate(sample,150);
 // Force a weekly overlap between the first student's two Monday classes.
 const math=sample.db[5];math.times[math.start]=870;
 const archive={label:'연습',format:'onda-classroom-1',created:Date.now(),data:sample};
 await staff('backup',{},403);
 await director('restore',{archive,rev:first.rev},409);
 await director('remove',{target:(await director('team')).staff[0].id,prior:(await director('team')).staff[0].stamp});
 // A school with a saved course setup is no longer eligible for a restore.
 await director('restore',{archive,rev:first.rev},409);
 await mf.dispose();mf=runtime();
 await director('login',{code,login:'director',password});
 await director('read');
 await director('restore',{archive,rev:0});
 await director('restore',{archive,rev:0,confirm:true});
 const full=await director('read');assert.equal(full.book.db.length,1350);assert.equal(full.book.bookings.length,1200);
 await director('restore',{archive,rev:full.rev,confirm:true},409);
 await director('issue',{login:'teacher',password,mask:1,label:'연습'});
 await staff('login',{code,login:'teacher',password});
 assert((await staff('read')).book.db.every(x=>x.sub===0));
 const current=await staff('reviewList');
 assert(current.list.length>0);
 assert(current.list.every(item=>item.details.every(d=>d.parts.every(p=>p.sub===0&&!Object.hasOwn(p,'rowId')))));
 const {topic,signature,version}=current.list.find(x=>x.kind==='names');
 const vote={topic,signature,version,rev:full.rev,operation:'talk',note:'담당 교사 확인'};
 await staff('reviewSave',vote);
 await staff('reviewSave',vote,409);
 const check=await director('reviewList');
 const overlap=check.list.find(x=>x.topic===topic);
 assert.deepEqual(overlap.details[0].parts.map(p=>p.rowId),[sample.db[0].id,math.id]);
 assert.equal(overlap.responses[0].note,vote.note);
 await director('reviewSave',{...vote,version:version+1,operation:'resolve',note:''});
 assert(!(await staff('reviewList')).list.some(x=>x.topic===topic));
 assert.equal((await director('read',{rev:full.rev,partial:true})).same,true);
 console.log('PASS: isolated schedule review, concurrent response, completed item and rollbook revision');
 const before=full.book.db[1];await staff('save',patch(before,{...before,marks:{...before.marks,[today]:'p'}},full.rev));
 const read=await director('read',{rev:full.rev,partial:true});assert.equal(read.edit.marks[today],'p');
 const back=await director('backup');assert.equal(back.data.db.length,1350);assert.equal(back.data.db[1].marks[today],'p');
 assert(!('members' in back));assert(!('logins' in back));
 const newPass=randomUUID();const reset=client();
 await reset('recoverOwner',{recovery:spec.key,password:newPass});
 await director('read',{},401);
 await reset('login',{code,login:'director',password:newPass});
 assert.equal((await reset('read')).book.db[1].marks[today],'p');
 console.log('PASS: DO SQLite, 150 students, 2 years, empty-only restore, scoped login, attendance, backup and recovery')
}finally{await mf.dispose()}
