import test from 'node:test';
import assert from 'node:assert/strict';
import {apiKit,newRow,today,cut,kst,patch} from './kit.mjs';
import {loadParts,persist,split,join} from '../lib/parts.ts';
import {trimBook,retentionStart,retainSchool} from '../lib/retention.ts';
import worker from '../dist/worker.mjs';

async function register(a,id=1,sub=0,link=null,name='가상학생'){
 const row=newRow(id,crypto.randomUUID(),name,sub,2,today,sub?1080:840);
 delete row.studentKey;
 const request=patch(null,row);
 request.delta.enroll={group:row.family,link};
 const next=await a('save',request);
 return next.book.db.find(r=>r.id===id)
}
test('same student in two subjects, scoped staff, revoked permissions, no second school',async()=>{
 const x=apiKit(),a=await x.director();
 const en=await register(a),math=await register(a,2,1,1);
 assert.equal(en.studentKey,math.studentKey);
 const staff={label:'테스트 교사',login:'teacher',password:crypto.randomUUID(),mask:1};
 await a('issue',staff);
 await a('issue',{...staff,director:true,login:'foreign'},403);
 const t=await x.login({login:staff.login,pass:staff.password});
 const read=await t('read');assert.equal(read.book.db.length,1);assert.equal(read.book.db[0].id,1);
 await t('team',{},403);
 await t('save',patch(math,{...math,marks:{[today]:'x'}},read.rev),403);
 const updated=await t('save',patch(en,{...en,marks:{[today]:'p'}},read.rev));assert.equal(updated.edit.sub,0);
 const both=await a('read');assert.equal(both.book.db[1].marks[today],undefined);
 const item=(await a('team')).staff[0];
 await a('assign',{target:item.id,prior:item.stamp,mask:2});
 const second=await t('read',{rev:both.rev,partial:true});assert.equal(second.book.db.length,1);assert.equal(second.book.db[0].sub,1);
 const revised=(await a('team')).staff[0];
 await a('remove',{target:item.id,prior:revised.stamp});await t('read',{},401);
 await a('platform',{},422);
 await x.client()('read',{},401)
});
test('parallel edits preserve separate rows and reject stale updates on the same row',async()=>{
 const x=apiKit(),a=await x.director(),b=await x.director();
 const r=await register(a),s=await register(a,2,0,null,'가상학생둘');
 const rev=x.head().rev;
 await Promise.all([a('save',patch(r,{...r,marks:{[today]:'p'}},rev)),b('save',patch(s,{...s,marks:{[today]:'x'}},rev))]);
 const full=await a('read');assert.deepEqual(full.book.db.map(x=>x.marks[today]),['p','x']);
 await b('save',patch(r,{...r,marks:{[today]:'x'}},rev),409);
 assert.equal((await x.fetchBook()).db[0].marks[today],'p');
 const same=await b('read',{rev:full.rev,partial:true});assert.equal(same.same,true)
});
test('movement between months, notes, video, cancelled lesson and parent calendar',async()=>{
 const x=apiKit(),a=await x.director();
 const r=await register(a),v=await a('assignVideo',{id:r.id,day:today,time:1020,repeat:true,rev:x.head().rev});
 const ruleId=v.book.db[0].alerts[0].id;
 await a('assignVideo',{id:r.id,day:'2026-12-19',time:1020,repeat:true,rev:x.head().rev},422);
 const row=v.book.db[0];
 const edited={...row,marks:{[today]:'x'},notes:{[today]:'시험 메모'},memoLog:{[today]:{raw:'검사',ts:Date.now()}}};
 const op=patch(row,edited,x.head().rev);
 op.delta.rows[0].after.bookings=[{id:r.id,from:today,date:'2027-01-05',start:960,name:r.name,sub:0,length:50}];
 const result=await a('save',op);
 assert.equal(result.book.bookings.length,1);
 const after=await a('editVideo',{rev:x.head().rev,id:r.id,ruleId,day:today,repeat:true,change:{kind:'cancel'}});
 assert.ok(!after.book.db[0].alerts?.length);
 assert.equal(after.book.db[0].memoLog[today].raw,'검사');assert.equal((await x.fetchBook()).bookings[0].date,'2027-01-05');
 const link=await a('parentShareIssue',{id:r.id,year:2027});
 const request=()=>worker.fetch(new Request('https://test.invalid/api/parent-calendar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:link.token})}),x.env);
 const c=await request();assert.equal(c.status,200);assert.ok(!(await c.text()).includes(r.name));
 const list=await a('parentShareList');await a('parentShareRevoke',{id:list.links[0].id});
 assert.equal((await request()).status,404)
});
test('special class assignment, capacity check, cancellation and regular roster preservation',async()=>{
 const x=apiKit(),a=await x.director(),r=await register(a),s=await register(a,2,0,null,'가상학생둘');
 const call=(change,status=200,confirm=true)=>a('camp',{rev:x.head().rev,change,confirm},status);
 const info={title:'시험 특강',teacher:'가상교사',sub:0,from:today,to:'2026-12-31',slots:[{days:[2,3,5],start:600,length:60,limit:1}],makeup:'none'};
 const preview=await call({kind:'create',info},200,false);assert.ok(preview.plan);assert.equal((await x.fetchBook()).camps,undefined);
 const created=await call({kind:'create',info});
 const key=created.campPlan.key;
 const assign=id=>({kind:'assign',slot:0,key,days:[2,3,5],from:info.from,to:info.to,members:[{id}],mode:'keep'});
 const added=await call(assign(r.id));
 assert.equal(added.book.db.length,3);
 await call(assign(s.id),422);
 const removed=await call({kind:'delete',key});
 assert.equal(removed.book.db.length,2);assert.equal(removed.book.db[0].name,r.name)
});
test('a stale save and a deliberately failed transaction cannot leave partial records',async()=>{
 const x=apiKit(),a=await x.director();await register(a);
 const stale=x.head(),old=await loadParts(x.db,stale);
 const current=await register(a,2,0,null,'가상학생둘');
 old.data.db[0].marks[today]='x';
 assert.equal(await persist(x.db,stale,old,old.data,{now:Date.now()}),null);
 const h=x.head(),snap=await loadParts(x.db,h);
 snap.data.db[0].marks[today]='p';
 x.sql.exec("CREATE TRIGGER intentional_failure BEFORE INSERT ON roll_parts BEGIN SELECT RAISE(ABORT,'test'); END;");
 await assert.rejects(persist(x.db,h,snap,snap.data,{now:Date.now()}),/test/);
 assert.equal(h.rev,x.head().rev);assert.equal((await x.fetchBook()).db[0].marks[today],undefined);
 assert.equal((await x.fetchBook()).db[1].name,current.name)
});
test('retention covers leap boundary and keeps the original absence for an outstanding makeup',async()=>{
 const x=apiKit(),a=await x.director();await register(a);
 assert.equal(retentionStart(kst('2028-02-29')),'2026-02-28');
 await x.mutate(b=>{
  const r=b.db[0];r.start='2024-12-10';r.times={'2024-12-10':840};r.marks={'2024-12-10':'x','2024-12-17':'p'};
  r.notes={'2024-12-10':'삭제'};b.bookings=[{id:1,from:'2024-12-10',date:'2024-12-20',name:r.name,sub:0,length:50,start:900}]
 });
 x.sql.exec("update schools set retained_from='2024-12-09'");
 await worker.scheduled({},x.env);
 const b=await x.fetchBook();
 assert.equal(b.db[0].marks['2024-12-10'],'x');assert.ok(!b.db[0].notes['2024-12-10']);
 Date.now=()=>kst('2026-12-21');await worker.scheduled({},x.env);
 const next=await x.fetchBook();
 assert.equal(next.bookings.length,0);assert.deepEqual(next.db[0].marks,{});assert.equal(Object.values(next.db[0].times)[0],840)
});
test('independent databases and denied cross-origin access',async()=>{
 const x=apiKit(),y=apiKit(),a=await x.director(),b=await y.director();
 const r=await register(a);
 assert.equal((await b('read')).book.db.length,0);
 const filtered=await worker.fetch(new Request('https://test.invalid/api/book',{method:'POST',headers:{origin:'https://other.invalid','content-type':'application/json'},body:'{}'}),x.env);
 assert.equal(filtered.status,403);
 const fail=await a('save',patch(r,{...r,notes:{'2023-01-01':'이전 기록'}},x.head().rev),422);
 assert.ok(fail.error)
});
test('a teacher can move a series starting on its first day, and changing a later day preserves earlier times',async()=>{
 const x=apiKit(),a=await x.director(),r=await register(a);
 const staff={label:'영어',login:'teacher',password:crypto.randomUUID(),mask:1};
 await a('issue',staff);
 const t=await x.login({login:staff.login,pass:staff.password});
 const {rev}=await t('read');
 const v=await t('assignVideo',{id:r.id,day:today,repeat:true,time:1020,rev});
 const prior=v.book.db[0].alerts[0];
 const moved=await t('memoSchedule',{id:r.id,rev:v.rev,confirm:true,change:{kind:'video',from:today,to:'2026-12-16',time:1020,repeat:true,ruleId:prior.id}});
 assert.equal(moved.book.db[0].alerts.length,1);
 const rule=moved.book.db[0].alerts[0];
 assert.equal(rule.from,'2026-12-16');
 const end=await t('editVideo',{id:r.id,ruleId:rule.id,day:'2026-12-23',repeat:true,rev:moved.rev,change:{kind:'cancel'}});
 assert.equal(end.book.db[0].alerts.length,1);
 assert.equal(end.book.db[0].alerts[0].until,'2026-12-23');
 assert.equal(end.book.db[0].alerts[0].from,'2026-12-16')
});
test('the fast path keeps other students, subject permissions, notices and earlier months intact',async()=>{
 const x=apiKit(),a=await x.director();await register(a);
 await register(a,2,1,1);
 await register(a,3,0,null,'가상학생둘');
 const initial=await a('read');
 const row=initial.book.db[0];
 const d=await a('save',patch(row,{...row,marks:{[today]:'x'},notes:{[today]:'결석'}},initial.rev));
 assert.equal(d.edit.marks[today],'x');
 const reloaded=await a('read');
 assert.ok(reloaded.lessonUpdates.some(e=>e.id===3&&e.kind==='start'));
 assert.ok(reloaded.lessonUpdates.some(e=>e.id===1&&e.kind==='absence'));
 const current=reloaded.book.db[0];
 const next=await a('save',patch(current,{...current,marks:{...current.marks,'2027-01-05':'p'}},d.rev));
 assert.deepEqual(next.edit.marks,{[today]:'x','2027-01-05':'p'});
 const snapshot=await x.fetchBook();assert.equal(snapshot.db[0].notes[today],'결석');
 assert.equal(snapshot.db[1].marks[today],undefined);assert.equal(snapshot.db[2].marks[today],undefined);
 assert.ok(!x.head().book.includes('2027-01-05'));
 assert.ok(x.sql.prepare("SELECT 1 FROM roll_parts WHERE period='2027-01' AND body LIKE ?").get('%'+current.studentKey+'%'))
})

test('director-only stale calendar notices compare dates without changing records or published links',async()=>{
 const x=apiKit(),a=await x.director(),r=await register(a);
 const inspect=async()=>(await a('parentShareList',{check:true})).links;
 assert.deepEqual(await inspect(),[]);
 const share=await a('parentShareIssue',{id:r.id,year:2027});
 const parent=async()=>worker.fetch(new Request('https://test.invalid/api/parent-calendar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:share.token})}),x.env);
 const sent=await (await parent()).json();
 assert.equal((await inspect())[0].status,'same');
 const staff={label:'가상 교사',login:'teststaff',password:crypto.randomUUID(),mask:1};
 await a('issue',staff);
 const t=await x.login({login:staff.login,pass:staff.password});await t('read');
 await t('parentShareList',{check:true},403);
 await x.mutate(book=>{book.db[0].times['2027-02-02']=1050});
 assert.equal((await inspect())[0].status,'same');
 await x.mutate(book=>{book.closures=[{start:'2027-04-06',end:'2027-04-06',label:'연습'}]});
 const h=x.head(),links=await inspect();
 assert.equal(links[0].status,'changed');assert.equal(links[0].rowId,r.id);
 assert.doesNotMatch(JSON.stringify(links),/digest|token|subject_key|snapshot/);
 assert.deepEqual(x.head(),h);assert.deepEqual(await (await parent()).json(),sent);
 await a('parentShareIssue',{id:r.id,year:2027});
 assert.equal((await inspect())[0].status,'same');
 await x.mutate(book=>{book.db[0].end='2027-05-01'});
 assert.equal((await inspect())[0].status,'changed');
 await a('parentShareRevoke',{id:(await inspect())[0].id});
 assert.deepEqual(await inspect(),[]);
 x.sql.close()
});

test('private teacher messages, retries, explicit confirmation, paging and account removal',async()=>{
 const x=apiKit(),d=await x.director();
 const staff={label:'동명이인',password:crypto.randomUUID(),mask:1};
 const before=x.head()
 for(const login of ['one','two'])await d('issue',{...staff,login})
 const t=await x.login({login:'one',pass:staff.password}),u=await x.login({login:'two',pass:staff.password})
 await t('read');await u('read')
 const assigned=(await d('team')).staff.find(s=>s.handle.endsWith('/one'))
 const target=assigned.id
const directory=await d('messageList')
assert.equal(directory.roster.length,2)
assert.equal((await t('messageList')).roster.length,0)
const msg={id:crypto.randomUUID(),target,text:'확인 부탁드립니다 <img onerror=bad>\n두 번째 줄'}
await t('messageSend',msg,403)
await d('messageSend',{...msg,target:crypto.randomUUID()},409)
await d('messageSend',{...msg,text:'   '},422)
await d('messageSend',{...msg,text:'a'.repeat(501)},422)
await d('messageSend',{...msg,stamp:crypto.randomUUID()},403)
await d('messageSend',msg)
await d('messageSend',msg)
await d('messageSend',{...msg,text:'수정'},409)
assert.equal((await t('messageCount')).pending,1)
assert.equal((await u('messageCount')).pending,0)
assert.equal((await u('messageList')).items.length,0)
await u('messageList',{target},422)
const ref={id:msg.id}
await u('messageConfirm',ref,404)
await d('messageConfirm',ref,403)
assert.equal((await t('messageList')).items[0].body,msg.text)
assert.equal((await d('messageList')).items[0].confirmed,null)
const receipt=await t('messageConfirm',ref)
assert.ok(receipt.confirmed)
const clock=Date.now()
Date.now=()=>clock+13000
assert.equal((await t('messageConfirm',ref)).confirmed,receipt.confirmed)
assert.equal((await d('messageList')).items[0].confirmed,receipt.confirmed)
assert.equal((await d('messageCount')).pending,0)
assert.equal((await t('messageList',{pending:true})).items.length,0)
for(let n=0;n<21;n++)await d('messageSend',{...msg,id:crypto.randomUUID()})
const first=await t('messageList',{pending:true})
assert.equal(first.items.length,20)
assert.ok(first.more)
const {sent,id}=first.items.at(-1)
const second=await t('messageList',{pending:true,before:{sent,id}})
assert.equal(second.items.length,1)
assert.equal(new Set(first.items.concat(second.items).map(x=>x.id)).size,21)
Date.now=()=>clock
 assert.deepEqual(x.head(),before)
 assert.equal(JSON.stringify(await d('backup')).includes('onerror=bad'),false)
 await d('remove',{target,prior:assigned.stamp})
 await t('messageList',{},401)
 await d('issue',{...staff,login:'one'})
 const replacement=await x.login({login:'one',pass:staff.password})
 await replacement('read')
 assert.equal((await replacement('messageList')).items.length,0)
 x.sql.close()
})
