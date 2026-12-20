// Synthetic calendars only. Never contact a real service or use an operator's key.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

import {database} from '../tools/sqlite.mjs';
import {ownerSpec} from '../tools/owner.mjs';
import {apiKit,kst,newRow,patch} from './kit.mjs';
import {officialHolidayYear,cachedHolidayDays} from '../lib/official-holidays.ts';
import {shareHolidays} from '../lib/parent-share.ts';

const FAKE='test+/=';
const day='2028-02-29';
const next=kst('2027-01-01');
function calendar(){
 const calls=[];
 const service={calls,mode:'normal',request:async input=>{
  const url=new URL(input.url||input);
  assert.equal(url.origin,'https://apis.data.go.kr');
  assert.equal(url.searchParams.get('ServiceKey'),FAKE);
  assert.deepEqual([...url.searchParams.keys()].sort(),['ServiceKey','numOfRows','pageNo','solMonth','solYear']);
  const y=url.searchParams.get('solYear'),m=url.searchParams.get('solMonth');
  calls.push(y+m);
  if(service.mode==='redirect')return new Response(null,{status:302,headers:{location:'https://other.invalid/holiday'}});
  if(service.mode==='down')return new Response('offline',{status:503});
  const source={'01':[['01','가상 새해'],['20','가상 설날']],'03':[['01','가상 3월']],'05':[['05','가상 5월']],
   '06':[['06','가상 6월']],'08':[['15','가상 8월']],'09':[['24','가상 추석']],'10':[['03','가상 10월'],['09','가상 두 번째 날']],'12':[['25','가상 연말']]};
  if(y==='2028')source['02']=[['29','가상 윤일']];
  if(service.mode==='partial')delete source['09'];
  if(service.mode==='extra')source['11']=[['09','가상 임시공휴일']];
  const rows=(source[m]||[]).map(([d,label])=>'<item><locdate>'+y+m+d+'</locdate><dateName>'+label+'</dateName><isHoliday>Y</isHoliday></item>');
  return new Response('<response><header><resultCode>00</resultCode></header><body><items>'+rows.join('')+'</items><totalCount>'+rows.length+'</totalCount></body></response>')
 }};
 return service
}
test('no key and distant years skip requests, built-in holidays still work',async t=>{
 const {db,sql}=database();t.after(()=>sql.close());
 const {calls,request}=calendar();
 assert.equal((await officialHolidayYear(db,2028,undefined,{request,now:()=>next})).status,'not_configured');
 const midnight=Date.parse('2027-01-01T00:00:00+09:00');
 assert.equal((await officialHolidayYear(db,2028,FAKE,{request,now:()=>midnight-1})).status,'waiting');
 for(const y of [2026,2027])assert((await shareHolidays(db,y)).holidays.some(h=>h.date===y+'-12-25'));
 assert.equal(calls.length,0);assert.equal(sql.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='official_holiday_cache'").get().n,0);
 assert.equal((await officialHolidayYear(db,2028,FAKE,{request,now:()=>midnight})).status,'ready');
 assert.equal(calls.length,12)
});
test('SQLite reuses one annual response, handles incomplete years and retains the last complete calendar',async t=>{
 const {db,sql}=database();t.after(()=>sql.close());
 const source=calendar();let time=next;
 const ask=(year=2028)=>officialHolidayYear(db,year,encodeURIComponent(FAKE),{request:source.request,now:()=>time});
 source.mode='partial';
 assert.equal((await ask()).status,'waiting');
 assert.equal((await cachedHolidayDays(db)).size,0);
 time+=7*3600000;source.mode='normal';source.calls.length=0;
 await Promise.all([ask(),ask(),ask()]);
 const full=await ask();
 assert.equal(full.status,'ready');assert.equal(full.stale,false);assert(full.holidays.some(h=>h.date===day));
 assert.equal(source.calls.length,12);assert.equal(new Set(source.calls).size,12);
 time+=25*3600000;source.mode='down';
 const stale=await ask();assert.equal(stale.stale,true);assert.deepEqual(stale.holidays,full.holidays);
 time+=7*3600000;source.mode='extra';
 const refreshed=await ask();assert.equal(refreshed.stale,false);assert(refreshed.holidays.some(h=>h.date==='2028-11-09'));
 time=kst('2028-03-01');
 const later=await ask(2029);assert.equal(later.status,'ready');assert(later.holidays.every(h=>h.date.startsWith('2029-')));
 const saved=await cachedHolidayDays(db);
 assert(saved.has(day)&&saved.has('2029-01-01'));
 assert(!JSON.stringify(sql.prepare('select * from official_holiday_cache').all()).includes(FAKE))
});
test('a redirect is not followed and cannot replace the cached list',async t=>{
 const {db,sql}=database();t.after(()=>sql.close());
 const source=calendar();let time=next;
 const request=async(url,opts)=>{
  assert.equal(opts.redirect,'manual');
  return source.request(url)
 };
 const ask=()=>officialHolidayYear(db,2028,FAKE,{request,now:()=>time});
 const original=await ask();assert.equal(original.status,'ready');
 time+=25*3600000;source.mode='redirect';
 const kept=await ask();assert.deepEqual(kept.holidays,original.holidays);assert.equal(kept.stale,true)
});
test('sync failures and rejected asynchronous setup can retry on the same database',async t=>{
 for(const asyncFailure of [false,true]){
  const ctx=database();t.after(()=>ctx.sql.close());
  let attempts=0;
  const db={prepare(q){
   if(!q.startsWith('CREATE TABLE'))return ctx.db.prepare(q);
   return {run(){
    if(++attempts===1){const e=Error('test failure');if(asyncFailure)return Promise.reject(e);throw e}
    const result=ctx.db.prepare(q).run();return asyncFailure?Promise.resolve(result):result
   }}
  }};
  const {request}=calendar();
  const ask=()=>officialHolidayYear(db,2028,FAKE,{request,now:()=>next});
  await assert.rejects(ask(),/test failure/);
  assert.equal((await ask()).status,'ready');assert.equal(attempts,2)
 }
});
test('authenticated worker gets holidays, refuses holiday attendance and allows explicit open days without altering previous marks',async t=>{
 const prior=Date.now;const x=apiKit();t.after(()=>{Date.now=prior;x.sql.close()});
 Date.now=()=>kst('2028-02-22');
 const director=await x.director(),r=newRow(1,randomUUID(),'연습생',0,2,'2028-02-22',900);
 r.marks['2028-02-22']='p';await x.mutate(b=>b.db.push(r));
 const initial=x.head(),before=await x.fetchBook(),s=calendar();
 t.mock.method(globalThis,'fetch',s.request);
 assert.equal((await director('officialHolidays',{year:2028})).status,'not_configured');
 x.env.KASI_HOLIDAY_SERVICE_KEY=FAKE;
 const response=await director('officialHolidays',{year:2028});
 assert.equal(response.status,'ready');assert.equal(s.calls.length,12);
 assert(!JSON.stringify(response).includes(FAKE));
 assert.deepEqual(x.head(),initial);assert.deepEqual(await x.fetchBook(),before);
 for(const mark of ['x','p']){
  const changed={...r,marks:{...r.marks,[day]:mark}};
  const fail=await director('save',patch(r,changed,initial.rev),422);
  assert.match(fail.error,/휴원/)
 }
 assert.deepEqual(x.head(),initial);assert.deepEqual(await x.fetchBook(),before);
 await director('save',{clientRev:initial.rev,delta:{rows:[],rooms:[],holidayOpenDays:{before:[],after:[day]}}});
 await director('save',patch(r,{...r,marks:{...r.marks,[day]:'p'}},x.head().rev));
 const back=await director('backup');assert.equal(back.data.db[0].marks[day],'p');assert.equal(back.data.db[0].marks['2028-02-22'],'p');
 assert(!JSON.stringify(back).includes(FAKE));assert.equal(s.calls.length,12)
});
test('online edition reads and reuses the annual calendar in Durable Object SQLite',async t=>{
 const code='TEST14',password=randomUUID(),boot=ownerSpec({label:'가상 학원',code,password,repeat:password}).boot;
 const service=calendar();
 const {Miniflare}=await import('miniflare');
 const mf=new Miniflare({modules:true,cf:false,compatibilityDate:'2026-05-01',
  script:'Date.now=()=>'+kst('2028-02-22')+';\n'+readFileSync('dist/worker.mjs','utf8'),
  bindings:{ONDA_BOOT:JSON.stringify(boot),KASI_HOLIDAY_SERVICE_KEY:FAKE},
  durableObjects:{LEDGER:{className:'SchoolLedger',useSQLite:true}},outboundService:service.request});
 t.after(()=>mf.dispose());
 let cookie='',stamp;
 const call=async(action,fields={})=>{
  const response=await mf.dispatchFetch('https://local.test/api/book',{method:'POST',headers:{cookie,'x-rollbook':'1','content-type':'application/json'},body:JSON.stringify({action,stamp,...fields})});
  if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
  const b=await response.json();assert.equal(response.status,200,b.error);if(b.stamp)stamp=b.stamp;return b
 };
 await call('login',{code,login:'director',password});
 const initial=await call('read');
 const before=await call('initialize',{rev:initial.rev,courses:[{name:'독서',minutes:50,rooms:['책방']}],features:{video:false,camp:false,mail:false}});
 const first=await call('officialHolidays',{year:2028});
 assert.equal(first.status,'ready');assert(first.holidays.some(h=>h.date===day));
 assert.deepEqual(await call('officialHolidays',{year:2028}),first);
 assert.equal(service.calls.length,12);
 const after=await call('read');assert.deepEqual(after.book,before.book);assert.equal(after.rev,before.rev);
 const archive=await call('backup');
 assert(!JSON.stringify({first,archive}).includes(FAKE))
});
