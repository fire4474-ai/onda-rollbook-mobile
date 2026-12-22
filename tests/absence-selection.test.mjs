import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {apiKit,newRow,patch,today,shift,generate} from './kit.mjs';

const earlier=shift(today,-7),later=shift(today,1),base='2026-12-01';
const row=(id,key,sub,minutes,w=2)=>newRow(id,key,'연습학생',sub,w,base,minutes);
const book=(r,from,date)=>({id:r.id,sub:r.sub,name:r.name,from,date,start:1120,length:r.duration});
function roster(){
 const key=crypto.randomUUID(),a=row(1,key,0,840),b=row(2,key,1,960),c=row(3,key,2,1020);
 a.duration=120;a.marks[earlier]='x';a.notes={[earlier]:'기존 메모'};b.marks[earlier]='p';
 c.special[today]=1035;
 const other=row(4,crypto.randomUUID(),1,840);
 const off=row(5,key,0,880,3);
 return {db:[a,b,c,other,off],bookings:[book(a,earlier,today)]}
}
// Run the two real button handlers and saveShared against the packaged
// SQLite worker. Provide only the DOM controls these forms interact with.
function screen(snapshot,sub=1,api){
 const fields=new Map(),listeners={},none=()=>{},calls=[];
 let boxes=[],dates=[],actions=[];
 const get=s=>fields.get(s);
 function control(k,props={}){
  const el={style:{},dataset:{},classList:{toggle:none},addEventListener:none,setAttribute:none,
   querySelector:get,querySelectorAll:all,checked:false,disabled:false, ...props};
  if(k)fields.set(k,el);
  return el
 }
 function all(s){return s==='[data-absence]'?boxes:s==='[data-memo-date]'?dates:s==='[data-memo-action]'?actions:[]}
 function draw(html){
  boxes=[];fields.delete('#absenceAll');fields.delete('#memoReplace');
  for(const [tag,attr] of html.matchAll(/<input ([^>]+)>/g)){
   const id=attr.match(/id="([^"]+)"/)?.[1],index=attr.match(/data-absence="(\d+)"/)?.[1];
   const el=control(id&&'#'+id,{value:attr.match(/value="([^"]*)"/)?.[1]||'',checked:/ checked/.test(tag),disabled:/ disabled/.test(tag)});
   if(index!=null){el.dataset.absence=index;boxes.push(el)}
  }
 }
 const modal=control('#modal',{open:false,close(){this.open=false},showModal(){this.open=true}});
 Object.defineProperty(modal,'innerHTML',{set(html){
  this.markup=html;control('form');control('.err');control('[type=submit]');
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g))control('#'+id);
  dates=[...html.matchAll(/data-memo-date="([^"]+)"/g)].map(m=>control(null,{dataset:{memoDate:m[1]}}));
  actions=[...html.matchAll(/data-memo-action="([^"]+)"/g)].map(m=>control(null,{dataset:{memoAction:m[1]}}));
  draw(html);
  if(html.includes('id="memoAbsentInfo"'))Object.defineProperty(get('#memoAbsentInfo'),'innerHTML',{set(markup){this.markup=markup;draw(markup)}})
 }});
 for(const s of ['#picker','header','main','#alertPopup','#toast'])control(s,{close:none});
 const doc={querySelector:s=>get(s)||control(s),querySelectorAll:all,addEventListener:(name,fn)=>(listeners[name]??=[]).push(fn),body:control()};
 const ctx=vm.createContext({document:doc,Date,structuredClone,console,setInterval:none,setTimeout:none,clearTimeout:none,clearInterval:none,
  snapshotData:structuredClone(snapshot),sub,today,
  request:async(a,arg)=>{if(a==='save')calls.push(structuredClone(arg));return api(a,arg)}});
 const run=s=>vm.runInContext(s,ctx);
 for(const n of ['views','memo','memo-actions','schedule','alerts','kr-holidays','app','sync','camps'])
  vm.runInContext(readFileSync('public/'+n+'.js','utf8'),ctx,{filename:n});
 run(`demo=false;day=today;receive(snapshotData);selectedSub=sub;
  render=()=>{};syncBar=()=>{};toast=()=>{};rpc=request;globalThis.featureOn=()=>false`);
 const click=(act,id)=>listeners.click.forEach(h=>h({target:{closest:s=>s==='[data-act]'?{dataset:{act,id:String(id)}}:null}}));
 return {run,calls,get,click,modal,boxes:()=>boxes,info:()=>get('#memoAbsentInfo').markup,button:()=>get('[type=submit]'),
  choose:(index,check)=>{const el=index==='all'?get('#absenceAll'):boxes[index];el.checked=check;el.onchange()},
  memo(id){click('student',id);actions.find(a=>a.dataset.memoAction==='absent').onclick()},
  date(d){const el=get('#memoAbsentDate');el.value=d;el.onchange()},
  submit:()=>get('form').onsubmit({preventDefault:none}),
  async settle(){for(let i=0;i<1000&&run('saving');i++)await new Promise(resolve=>setTimeout(resolve,5));assert.equal(run('saving'),false)}
 }
}
const mock=(s,more={})=>({book:{...s,settings:['영어','수학','독서','기타'].map(name=>({name}))},role:'director',stamp:'sample',rev:1,...more});
const checked=s=>s.boxes().map(x=>x.checked);
for(const origin of ['memo','daily'])test(origin+' • preselect only the clicked lesson, toggle all, save once and preserve the rest of the ledger',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());
 const user=await x.director();await x.mutate(b=>Object.assign(b,roster()));
 const snapshot=await user('read'),original=await x.fetchBook(),s=screen(snapshot,1,user);
 if(origin==='memo')s.memo(2);else s.click('x',2);
 assert.deepEqual(checked(s),[false,true,false]);
 assert.match(s.info(),/오늘 수업 전체 선택/);assert.match(s.info(),/오후 5:15/);assert.match(s.info(),/이날 보강/);
 assert.equal(s.button().textContent,'결석 1건 저장하기');
 s.choose('all',true);assert.deepEqual(checked(s),[true,true,true]);
 s.choose('all',false);assert.equal(s.button().disabled,true);s.submit();assert.equal(s.calls.length,0);
 s.choose('all',true);
 if(origin==='daily')s.choose(1,false);
 const expected=origin==='memo'?[1,2,3]:[1,3];
 assert.equal(s.button().textContent,'결석 '+expected.length+'건 저장하기');
 s.submit();s.submit();await s.settle();
 assert.equal(s.calls.length,1);
 assert.deepEqual(Array.from(s.calls[0].delta.rows,o=>o.id),expected);
 const result=await x.fetchBook(),want=structuredClone(original);
 for(const r of want.db)if(expected.includes(r.id))r.marks[today]='x';
 assert.deepEqual(result.db,want.db);
 assert.deepEqual(result.bookings,original.bookings);
 assert.equal((await user('read')).rev,snapshot.rev+1);
 assert.deepEqual(Array.from(s.run('pending().filter(x=>x.d===day).map(x=>x.r.id)')),expected);
 if(origin==='memo'){
  assert.equal((s.modal.markup.match(/data-act="reserve"/g)||[]).length,3);
  assert.equal((s.modal.markup.match(/data-act="waive"/g)||[]).length,3)
 }
 s.click('undo',0);await s.settle();
 const back=await x.fetchBook();assert.deepEqual(back.db,original.db);assert.deepEqual(back.bookings,original.bookings)
});
test('change of date resets picks, including when the original subject has no lesson',()=>{
 const set=roster(),s=screen(mock(set));s.memo(2);s.choose('all',true);s.date(later);
 assert.deepEqual(checked(s),[false]);assert.equal(s.button().disabled,true);
 s.date(shift(later,1));assert.equal(s.boxes().length,0);assert.equal(s.button().disabled,true);
 s.date(today);assert.deepEqual(checked(s),[false,true,false]);
 s.run("db[0].marks[day]='p'");s.submit();assert.equal(s.calls.length,0);assert.ok(s.boxes()[0].disabled);
 assert.match(s.get('.err').textContent,/다시 확인/);
 s.date('');assert.equal(s.button().disabled,true)
});
test('present, absent, complete, waived, booked and closed lessons stay locked on select all',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());const d=await x.director(),set=roster(),key=set.db[0].studentKey;
 const others=['p','x','o','n'].map((state,i)=>{
  const r=row(i+10,key,2,540+i*60);
  r.once=true;r.start=today;r.end=later;r.times={[today]:540+i*60};r.marks[today]=state;return r
 });
 set.db.push(...others);set.bookings.push(book(others[1],today,later));
 set.closures=[{sub:2,start:today,end:today,label:'독서 휴원'}];
 const closed=screen(mock(set));closed.click('x',2);assert.match(closed.info(),/휴원/);
 delete set.closures;
 await x.mutate(b=>Object.assign(b,set));
 const snap=await d('read'),s=screen(snap,1,d);s.click('x',2);
 assert.equal(s.boxes().filter(b=>b.disabled).length,4);
 for(const label of ['출석','결석 · 보강 예약','보강 완료','보강 없음'])assert.ok(s.info().includes(label));
 s.choose('all',true);assert.deepEqual(checked(s),[false,false,false,false,true,true,true]);
 s.submit();await s.settle();
 const saved=await x.fetchBook();
 const expected=structuredClone(snap.book.db);for(const r of expected)if([1,2,3].includes(r.id))r.marks[today]='x';
 assert.deepEqual(saved.db,expected);assert.deepEqual(saved.bookings,snap.book.bookings);
 const again=screen(await d('read'),1,d);
 again.memo(2);assert.ok(again.button().disabled);again.submit();assert.equal(again.calls.length,0)
});
test('teacher sees only assigned subjects, namesakes and unlinked enrollments stay separate',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());const d=await x.director(),set=roster();
 await x.mutate(b=>Object.assign(b,set));
 const password=crypto.randomUUID();await d('issue',{label:'담당',login:'teacher',mask:3,password});
 const teacher=await x.login({login:'teacher',pass:password});
 const s=screen(await teacher('read'),1,teacher);
 s.memo(2);assert.deepEqual(checked(s),[false,true]);s.choose('all',true);s.submit();await s.settle();
 const result=await x.fetchBook();
 assert.deepEqual(result.db.filter(r=>r.marks[today]).map(r=>r.id),[1,2]);assert.deepEqual(result.bookings,set.bookings);
 const role=screen(mock(set,{role:'teacher',mask:2}),1);
 assert.equal(role.run('absencePlan(db[1],day).lessons.length'),1);
 assert.equal(role.run('absencePlan(db[1],day).makeups.length'),0);
 for(const r of set.db)delete r.studentKey;
 const single=screen(mock(set),1);
 assert.equal(single.run('absencePlan(db[1],day).lessons.length'),1)
});
test('stale multi-save cannot replace concurrent attendance or partially mark another lesson',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());const d=await x.director();await x.mutate(b=>Object.assign(b,roster()));
 const snap=await d('read'),s=screen(snap,1,d);s.click('x',2);s.choose('all',true);
 const r=snap.book.db[1];
 await d('save',patch(r,{...r,marks:{...r.marks,[today]:'p'}},snap.rev));
 const baseline=await x.fetchBook();
 await d('save',{clientRev:snap.rev,delta:{rows:snap.book.db.slice(0,3).map(row=>{
  const bookings=snap.book.bookings.filter(k=>k.id===row.id);
  return {id:row.id,before:{row,bookings},after:{row:{...row,marks:{...row.marks,[today]:'x'}},bookings}}
 }),rooms:[]}},409);
 const after=await x.fetchBook();assert.deepEqual(after.db,baseline.db);assert.deepEqual(after.bookings,baseline.bookings)
});
test('camp overrides, separate appointments and withdrawn courses use actual dated occurrences',()=>{
 const set=roster(),key=set.db[0].studentKey;
 set.db[2].withdrawn=true;
 const camp={...row(10,key,1,1000),once:true,camp:{key:'test',mode:'skip',dates:[today],slot:0}};
 set.db.push(camp);
 set.db[4].sub=3;set.db[4].alerts=[{kind:'video',start:1140,move:-1}];
 const s=screen(mock(set),0);
 assert.deepEqual(Array.from(s.run('absencePlan(db[0],day).lessons.map(o=>[o.r.id,o.videoOnly])'),p=>Array.from(p)),[[1,false],[10,false],[5,true]]);
 s.click('video-x',5);assert.deepEqual(checked(s),[false,false,true])
});
test('one unmarked daily lesson is still quick, and pressing again does not discard the saved absence',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());const user=await x.director(),set=roster();
 await x.mutate(b=>Object.assign(b,set));
 const s=screen(await user('read'),1,user);
 s.click('x',4);await s.settle();assert.equal(s.calls.length,1);
 s.click('x',4);assert.match(s.modal.markup,/결석 표시를 취소/);
 const stored=await x.fetchBook();
 assert.equal(stored.db.find(r=>r.id===4).marks[today],'x');
 assert.equal(stored.db.filter(r=>r.marks[today]).length,1);
 assert.deepEqual(stored.bookings,set.bookings);
 const one=screen(await user('read'),1,user);
 one.click('x',2);assert.deepEqual(checked(one),[false,true,false]);
 one.submit();await one.settle();
 const expected=structuredClone(stored.db);expected.find(r=>r.id===2).marks[today]='x';
 assert.deepEqual((await x.fetchBook()).db,expected)
});
test('two years in a 150-student school: only two marks change, all bookings and attendance rows survive reread',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());const user=await x.director();
 await x.mutate(b=>generate(b,150));
 const original=await x.fetchBook(),snap=await user('read'),day=shift(today,1);
 const s=screen(snap,0,user),r=original.db.find(x=>x.sub===0&&x.w===3&&!x.camp);
 s.run("day='"+day+"'");s.click('x',r.id);assert.deepEqual(checked(s),[true,false]);s.choose('all',true);s.submit();await s.settle();
 const expected=structuredClone(original.db);
 const changes=expected.filter(x=>x.studentKey===r.studentKey&&x.w===3&&!x.camp);
 assert.equal(changes.length,2);
 for(const row of changes)row.marks[day]='x';
 const actual=await x.fetchBook();
 assert.equal(actual.db.length,1350);assert.equal(actual.bookings.length,1200);
 assert.deepEqual(actual.db,expected);assert.deepEqual(actual.bookings,original.bookings);
 const count=rows=>rows.reduce((n,r)=>n+Object.keys(r.marks).length,0);
 assert.equal(count(actual.db),count(original.db)+2);
 t.diagnostic('marks '+count(original.db)+' -> '+count(actual.db)+', bookings '+actual.bookings.length)
});
