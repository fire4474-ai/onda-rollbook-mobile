import test from 'node:test';
import assert from 'node:assert/strict';
import {apiKit,newRow,kst,patch,generate} from './kit.mjs';
import {split,loadParts,persist,bytes} from '../lib/parts.ts';
import {pack,unpack,boundary} from '../lib/history.ts';
const schoolDay='2026-12-15';
const row=(id=1,w=2,start=1020)=>newRow(id,crypto.randomUUID(),'예시'+id,0,w,'2025-01-01',start);
const record=(id,from,date,start=1080)=>({id,name:'예시'+id,sub:0,from,date,start,length:50});
const pages=x=>x.sql.prepare('select lane,period,body from roll_parts order by lane,period').all();
function legacy(x,book){
 const {header,raw}=split(book);
 let weight=bytes(header);
 for(const [k,v] of raw){
  const [lane,period]=k.split('/');
  x.sql.prepare("insert into roll_parts(school,lane,period,body) values('mock',?,?,?)").run(+lane,period,v);
  weight+=bytes(v)
 }
 x.sql.prepare("update schools set book=?,packed_bytes=?,rev=rev+1 where id='mock'").run(header,weight)
}
test('Korean midnight, month ends, leap years and minimal pages',async()=>{
 assert.equal(boundary(Date.parse('2026-12-17T14:59:59Z')),'2026-09-17');
 assert.equal(boundary(Date.parse('2026-12-17T15:00:00Z')),'2026-09-18');
 assert.equal(boundary(kst('2024-05-31')),'2024-02-29');
 assert.equal(boundary(kst('2025-05-31')),'2025-02-28');
 assert.equal(boundary(kst('2026-01-01')),'2025-10-01');
 assert.equal(await pack('0/2024-11','{}'),'{}')
});
test('v1.0 migration at a mid-month cutoff, all fields, maintenance and full backup round trip',async()=>{
 const x=apiKit(),a=await x.director(),book=await x.fetchBook();
 generate(book,12);
 legacy(x,book);
 assert(pages(x).every(p=>p.body.startsWith('{')));
 const prior=await a('backup');
 await x.mutate(()=>{});
 const saved=pages(x);
 assert(saved.some(p=>p.period==='2026-09'&&p.body.startsWith('[')));
 assert(saved.some(p=>p.period==='2026-09~'));
 assert(!saved.some(p=>p.period>'2026-09'&&p.body.startsWith('[')));
 for(const p of saved.filter(p=>p.period==='2026-09'||p.period==='2026-09~')){
  const page=await unpack(p.lane+'/'+p.period,p.body);
  const dates=page.match(/2026-09-\d\d/g)||[];
  assert(dates.length);
  assert(dates.every(d=>p.period.endsWith('~')?d>='2026-09-15':d<'2026-09-15'))
 }
 assert.deepEqual((await a('backup')).data,prior.data);
 const y=apiKit(),other=await y.director();
 const preview=await other('restore',{archive:prior,rev:y.head().rev});
 assert.equal((await y.fetchBook()).db.length,0);
 await other('restore',{archive:prior,rev:preview.rev,confirm:true});
 assert.deepEqual((await other('backup')).data,prior.data);
 await other('restore',{archive:prior,rev:y.head().rev,confirm:true},409);
 assert.deepEqual((await other('backup')).data,prior.data);
 x.sql.close();y.sql.close()
});
test('compressed month edits, unchanged history reuse, and crossing into next month',async()=>{
 const x=apiKit();await x.director();
 const r=row();r.notes={'2026-09-01':'예전 메모 '.repeat(50),'2026-09-15':'경계일','2026-09-22':'최근 메모'};
 r.marks={'2026-09-01':'x','2026-09-15':'p','2026-09-22':'p'};
 await x.mutate(b=>{b.db.push(r);b.bookings.push(record(1,'2026-09-01','2026-08-28'))});
 const old=pages(x).find(p=>p.period==='2026-09').body;
 assert(old.startsWith('['));
 const change=await x.mutate(b=>{b.db[0].marks[schoolDay]='p'});
 assert.equal(change.sections,1);assert.equal(pages(x).find(p=>p.period==='2026-09').body,old);
 await x.mutate(b=>{b.db[0].notes['2026-09-01']='수정한 메모 '.repeat(50)});
 const after=await x.fetchBook();
 assert.equal(after.db[0].notes['2026-09-01'],'수정한 메모 '.repeat(50));
 Date.now=()=>kst('2027-01-01');
 await x.mutate(()=>{});
 assert(!pages(x).some(p=>p.period==='2026-09~'));
 assert.deepEqual(await x.fetchBook(),after);
 assert.equal(x.head().packed_bytes,pages(x).reduce((n,p)=>n+bytes(p.body),bytes(x.head().book)));
 x.sql.close()
});
test('invalid compressed streams, wrong page, and length mismatch fail before a database write',async()=>{
 const x=apiKit();await x.director();
 const r=row();r.notes={'2026-07-14':'손상 방지 확인'.repeat(90)};
 await x.mutate(b=>b.db.push(r));
 const page=pages(x).find(p=>p.period==='2026-07'),key=page.lane+'/'+page.period;
 const data=JSON.parse(page.body);
 await assert.rejects(unpack(key+'1',page.body));
 await assert.rejects(unpack(key,JSON.stringify([...data.slice(0,2),1,data[3]])));
 data[3]=data[3].slice(0,12)+'AAAA'+data[3].slice(16);
 x.sql.prepare('update roll_parts set body=? where period=?').run(JSON.stringify(data),page.period);
 const before=pages(x),rev=x.head().rev;
 await assert.rejects(x.mutate(b=>{b.db=[]}));
 assert.deepEqual(pages(x),before);assert.equal(x.head().rev,rev);x.sql.close()
});
test('pre-absence booking, overlap rejection, same-day completion and regular attendance stay independent',async()=>{
 const x=apiKit(),a=await x.director(),r=row(),other=row(2,4,960);
 other.studentKey=r.studentKey;other.name=r.name;other.family=r.family;
 await x.mutate(b=>b.db.push(r,other));
 const from='2026-12-24',date='2026-12-22';
 const request=(time,prior=[],state='x')=>{
  const p=patch(prior.length?{...other,marks:{[from]:'x'}}:other,{...other,marks:{[from]:state}},x.head().rev);
  p.delta.rows[0].before.bookings=prior;
  p.delta.rows[0].after.bookings=[{...record(2,from,date,time),name:r.name}];return p
 };
 await a('save',request(1020),422);
 assert.equal((await x.fetchBook()).bookings.length,0);
 const first=await a('save',request(960));
 const moved=await a('save',request(1080,first.book.bookings));
 const booked=moved.book.bookings;
 assert.equal(booked.length,1);assert.equal(booked[0].date,date);
 await a('save',request(1080,booked,'o'),422);
 assert.equal((await x.fetchBook()).db[1].marks[from],'x');
 Date.now=()=>kst(date);
 const b=await x.director();
 await b('save',request(1080,booked,'o'));
 const result=await x.fetchBook();
 assert.equal(result.db[1].marks[from],'o');assert.equal(result.db[0].marks[date],undefined);
 assert.deepEqual(result.bookings,booked);x.sql.close()
});
test('two writers cannot replace each other during the first compression of legacy pages',async()=>{
 const x=apiKit();await x.director();
 const r=row();r.notes={'2025-02-04':'충돌 방지 '.repeat(80)};
 const b=await x.fetchBook();b.db=[r];legacy(x,b);
 const h=x.head(),s1=await loadParts(x.db,h),s2=await loadParts(x.db,h);
 s1.data.db[0].marks[schoolDay]='p';s2.data.db[0].marks[schoolDay]='x';
 const results=await Promise.all([s1,s2].map(s=>persist(x.db,h,s,s.data,{now:Date.now()})));
 assert.equal(results.filter(Boolean).length,1);assert.equal(x.head().rev,h.rev+1);
 const saved=await x.fetchBook();assert.deepEqual(saved,results[0]?s1.data:s2.data);x.sql.close()
});
test('existing bookings survive conflicting edits, closure attempts and an over-capacity absence reversal',async()=>{
 const x=apiKit(),a=await x.director(),r=row(),other=row(2,4,960),third=row(3,2,1080);
 const from='2026-12-24',date='2026-12-22';
 other.name=r.name;other.studentKey=r.studentKey;other.family=r.family;
 other.marks[from]='x';third.marks[date]='x';
 await x.mutate(b=>{
  b.settings[0].limit=1;b.db.push(r,other,third);
  b.bookings.push({...record(2,from,date),name:r.name})
 });
 const rev=x.head().rev;
 await a('save',patch(r,{...r,special:{[date]:1080}},rev),422);
 await a('save',patch(third,{...third,marks:{}},rev),422);
 await a('save',{clientRev:rev,delta:{rooms:[],rows:[],closures:{before:[],after:[{start:date,end:date,label:'겨울 방학'}]}}},422);
 assert.equal(x.head().rev,rev);
 const full=await x.fetchBook();
 assert.deepEqual(full.db[0].special,{});assert.equal(full.db[2].marks[date],'x');
 assert.equal(full.bookings.length,1);
 await a('save',patch(r,{...r,special:{[date]:900}},rev));
 assert.equal((await x.fetchBook()).db[0].special[date],900);
 x.sql.close()
})

test('unbooked future absence stays pending until Korean midnight; unchanged legacy marks and notes survive',async()=>{
 const x=apiKit(),a=await x.director(),from='2026-12-16',r=row(1,3);
 r.marks[from]='x';r.marks['2026-12-23']='o';
 await x.mutate(b=>b.db.push(r));
 const before=await x.fetchBook(),rev=x.head().rev;
 const complete=()=>patch(r,{...r,marks:{...r.marks,[from]:'o'}},rev);
 Date.now=()=>Date.parse('2026-12-15T23:59:59+09:00');
 await a('save',complete(),422);
 assert.equal(x.head().rev,rev);assert.deepEqual(await x.fetchBook(),before);
 Date.now=()=>Date.parse('2026-12-16T00:00:00+09:00');
 const b=await x.director();
 await b('save',patch(r,{...r,marks:{...r.marks,[from]:'o'},notes:{[from]:'완료 확인'}},x.head().rev));
 const saved=(await x.fetchBook()).db[0];
 assert.equal(saved.marks[from],'o');assert.equal(saved.marks['2026-12-23'],'o');assert.equal(saved.notes[from],'완료 확인');x.sql.close()
});
test('a retained unbooked makeup for a withdrawn student cannot be deleted early',async()=>{
 const x=apiKit(),a=await x.director(),r=row(1,4),from='2026-12-24';
 r.withdrawn=true;r.marks[from]='x';await x.mutate(b=>b.db.push(r));
 const finish=()=>({id:r.id,rev:x.head().rev,change:{kind:'finish',from}});
 await a('student',finish(),422);assert.deepEqual((await x.fetchBook()).db,[r]);
 Date.now=()=>kst(from);
 await (await x.director())('student',finish());assert.equal((await x.fetchBook()).db.length,0);
 x.sql.close()
});
test('an ordinary lesson can also take a freed place; seat check uses exact overlap and preserves data',async()=>{
 const x=apiKit(),a=await x.director(),r=row(),other=row(2,2,1070);other.special[schoolDay]=1069;
 r.marks[schoolDay]='x';
 await x.mutate(b=>{b.db.push(r,other);b.settings[0].limit=1});
 const h=x.head();await a('save',patch(r,{...r,marks:{}},h.rev),422);
 assert.deepEqual(x.head(),h);
 await a('save',patch(other,{...other,special:{}},h.rev));
 await a('save',patch(r,{...r,marks:{}},x.head().rev));
 assert.deepEqual((await x.fetchBook()).db[0].marks,{});x.sql.close()
});
async function configure(x,a,change,status=200){
 const before=(await x.fetchBook()).settings[0];
 return a('save',{clientRev:x.head().rev,delta:{rows:[],rooms:[{sub:0,before,after:{...before,...change}}]}},status)
}
test('future room limit includes a single minute of overlap and ignores consecutive sessions',async()=>{
 const x=apiKit(),a=await x.director(),r=row(),s=row(2,2,1070);
 s.special['2027-02-16']=1069;
 await x.mutate(b=>b.db.push(r,s));
 const h=x.head();
 assert.match((await configure(x,a,{limit:1},422)).error,/2027-02-16 17:49.*2명/);
 assert.deepEqual(x.head(),h);
 await a('save',patch(s,{...s,special:{}},h.rev));
 await configure(x,a,{limit:1});x.sql.close()
});
test('existing makeup is kept when new hours or a lower limit conflict',async()=>{
 const x=apiKit(),a=await x.director(),r=row(),s=row(2,4,900);
 const from='2026-12-24',k=record(2,from,'2026-12-22',1020);
 s.marks[from]='x';
 await x.mutate(b=>{b.db.push(r,s);b.bookings.push(k);b.settings[0].limit=2});
 const h=x.head(),records=pages(x);
 for(const c of [{limit:1},{open:1021},{close:1069}]){
  assert.match((await configure(x,a,c,422)).error,/12-22 17:00/);
  assert.deepEqual(x.head(),h);assert.deepEqual(pages(x),records)
 }
 await configure(x,a,{open:1020,close:1070});
 assert.deepEqual((await x.fetchBook()).bookings,[k]);x.sql.close()
});
test('reopening checks a legacy one-off conflict without modifying either row',async()=>{
 const x=apiKit(),a=await x.director(),d='2026-12-22',s={...row(2),once:true,start:d,end:'2026-12-23'};
 const before=[{start:d,end:d,label:'휴원'}];
 await x.mutate(b=>{b.db.push(row(),s);b.closures=before;b.settings[0].limit=1});
 const h=x.head(),records=pages(x);
 const open=code=>a('save',{clientRev:x.head().rev,delta:{rooms:[],rows:[],closures:{before,after:[]}}},code);
 assert.match((await open(422)).error,/정원/);
 assert.deepEqual(x.head(),h);assert.deepEqual(pages(x),records);
 await configure(x,a,{limit:2});await open(200);assert.deepEqual(pages(x),records);x.sql.close()
});
test('holiday blocks regular and video marks and cancellations but allows an explicit open day',async()=>{
 const x=apiKit(),a=await x.director(),d='2026-12-25',r=row(1,5),s=row(2,5);
 s.marks[d]='x';
 await x.mutate(b=>b.db.push(r,s));
 const h=x.head(),records=pages(x);
 for(const field of ['marks','videoMarks'])for(const v of ['p','x']){
  assert.match((await a('save',patch(r,{...r,[field]:{[d]:v}},h.rev),422)).error,/휴원/)
 }
 await a('save',patch(s,{...s,marks:{}},h.rev),422);
 assert.deepEqual(x.head(),h);assert.deepEqual(pages(x),records);
 await a('save',{clientRev:h.rev,delta:{rooms:[],rows:[],holidayOpenDays:{before:[],after:[d]}}});
 await a('save',patch(r,{...r,marks:{[d]:'p'}},x.head().rev));
 assert.equal((await x.fetchBook()).db.find(z=>z.id===1).marks[d],'p');x.sql.close()
});

test('review opinions are independent of attendance and stay within the assigned subject',async()=>{
 const x=apiKit(),director=await x.director(),a=row(1,2,900),b={...row(2,2,930),name:a.name,sub:1};
 await x.mutate(book=>book.db.push(a,b));
 const password=crypto.randomUUID();
 await director('issue',{login:'teacher',password,mask:1,label:'연습'});
 const teacher=await x.login({login:'teacher',pass:password});
 await teacher('read');
 const h=x.head(),before=await x.fetchBook(),list=await director('reviewList');
 assert.equal(list.list.length,1);
 const item=(await teacher('reviewList')).list[0];
 assert.deepEqual(item.details[0].parts.map(p=>p.sub),[0]);
 assert(item.days>1&&!item.details[0].minutes);
 const data={topic:item.topic,version:item.version,rev:h.rev,signature:item.signature,note:'선생님 의견',operation:'resolve'};
 await teacher('reviewSave',data,403);
 await teacher('reviewSave',{...data,operation:'talk'});
 await director('reviewSave',data,409);
 const next=await director('reviewList',{seen:list.token});
 assert.equal(next.list[0].responses[0].note,data.note);
 await director('reviewSave',{...data,version:1,note:'',operation:'distinct'});
 assert.equal((await teacher('reviewList')).list.length,0);
 await director('reviewSave',{...data,version:2,note:'',operation:'reopen'});
 assert.equal((await teacher('reviewList')).list.length,1);
 assert.deepEqual(x.head(),h);assert.deepEqual(await x.fetchBook(),before)
});
