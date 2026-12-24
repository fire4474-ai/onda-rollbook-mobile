import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {apiKit,newRow,patch,shift,today} from './kit.mjs';

const source=readFileSync('public/reviews.js','utf8').replace('return {schedule,reset}', 'return {openCase(x){owner=key();revision=account.rev;edit(x)}}');
test('review links use exact Thursday enrollment, preserve draft, reject stale and staff edits',()=>{
 const date='2026-12-24',parts=[{sub:0,rowId:2,time:915,length:50,what:'정규',name:'예시'},{sub:2,rowId:3,time:920,length:60,what:'정규',name:'예시'}];
 const item={details:[{date,parts,minutes:45}],kind:'names',responses:[]};
 const db=[{id:1,sub:0},...parts.map(p=>({id:p.rowId,sub:p.sub,time:p.time,duration:p.length}))];
 const before=structuredClone(db),account={role:'director',rev:1},calls=[],nodes={},radio={value:'discuss',checked:true};
 let html,buttons,links,err;
 const ctx={account,db,saving:false,demo:false,$:s=>nodes[s]??={},esc:String,clock:String,week:'일월화수목금토',wd:d=>new Date(d).getUTCDay(),
 subjects:['영어','수학','리드인'],isTeacher:()=>account.role==='teacher',realDirector:()=>account.role==='director',allowSubject:()=>true,
 valid:(r,d)=>d===date,at:r=>r.time,duration:r=>r.duration,error:v=>err=v,
 show(_,body){html=body;buttons=[...body.matchAll(/data-review-time="(\d+)"/g)].map(m=>({dataset:{reviewTime:m[1]}}));nodes['#reviewNote']={value:''}},
 modal:{querySelectorAll:s=>s==='[data-review-time]'?buttons:[radio],querySelector:s=>s==='form'?{append(el){links=el}}:radio},
 document:{createElement:()=>({firstElementChild:{},lastElementChild:{}})},
 timeEdit:(r,d)=>calls.push([r.id,d]),scheduleForm:(r,d)=>calls.push(['all',r.id,d])};
 const panel=vm.runInNewContext(source+';reviewPanel',ctx);
 panel.openCase(item);
 assert.match(html,/영어 목요일 수정/);assert.match(html,/리드인 목요일 수정/);
 nodes['#reviewNote'].value='작성 중';
 buttons[1].onclick();links.firstElementChild.onclick();
 assert.equal(nodes['#reviewNote'].value,'작성 중');
 buttons[0].onclick();
 nodes['#sched4']={classList:{add(){}},scrollIntoView(){}};
 links.lastElementChild.onclick();
 assert.deepEqual(calls,[[3,date],[2,date],['all',2,date]]);
 assert.deepEqual(db,before);
 account.rev++;buttons[0].onclick();assert.match(err,/바뀌었어요/);assert.equal(calls.length,3);
 account.rev--;
 panel.openCase({...item,done:true});assert.equal(buttons.length,0);
 panel.openCase({...item,kind:'makeup',details:[{date,parts:[parts[0],{...parts[1],what:'보강'}]}]});
 assert.equal(buttons.length,1);assert.match(html,/영어 목요일 수정/);assert.doesNotMatch(html,/리드인 목요일 수정/);
 panel.openCase({...item,kind:'overdue'});assert.equal(buttons.length,0);
 account.role='teacher';panel.openCase(item);assert.equal(buttons.length,0);
});

test('review links are director-only, date corrections preserve prior marks and bookings, and new overlaps reappear',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());
 const director=await x.director(),key=crypto.randomUUID(),d=shift(today,2),last=shift(d,-7),next=shift(d,7);
 const a=newRow(1,key,'연습',0,4,last,900),b=newRow(2,key,'연습',1,4,last,930);
 a.marks[last]='x';b.marks[last]='p';
 const booking={id:a.id,name:a.name,sub:a.sub,from:last,date:shift(d,1),start:840,length:50};
 await x.mutate(book=>{book.db.push(a,b);book.bookings.push(booking)});
 const password=crypto.randomUUID();
 await director('issue',{login:'staff',label:'연습',password,mask:1});
 const staff=await x.login({login:'staff',pass:password});await staff('read');
 const list=async api=>(await api('reviewList')).list.filter(item=>item.kind==='names');
 const [review]=await list(director);
 assert.equal(review.details[0].date,d);
 assert.deepEqual(review.details[0].parts.map(p=>p.rowId),[a.id,b.id]);
 const [limited]=await list(staff);
 for(const detail of limited.details){
  assert.deepEqual(detail.parts.map(p=>p.sub),[a.sub]);
  assert(!Object.hasOwn(detail.parts[0],'rowId'))
 }
 const original=await x.fetchBook();
 async function change(fields){
  const r=(await x.fetchBook()).db.find(row=>row.id===b.id);
  await director('save',patch(r,{...r,...fields},x.head().rev))
 }
 await change({special:{[d]:1020}});
 assert.equal((await list(director))[0].details[0].date,next);
 await change({times:{...b.times,[next]:1020}});
 assert.deepEqual(await list(director),[]);
 await change({times:{...b.times,[next]:925}});
 const [again]=await list(director);
 assert.equal(again.done,false);assert.equal(again.details[0].date,next);
 await director('reviewSave',{rev:x.head().rev,topic:again.topic,signature:again.signature,version:again.version,operation:'resolve',note:''});
 assert.deepEqual(await list(staff),[]);
 assert.equal((await list(director))[0].done,true);
 await change({times:{...b.times,[next]:910}});
 assert.equal((await list(director))[0].done,false);
 assert.equal((await list(staff)).length,1);
 const after=await x.fetchBook();
 assert.deepEqual(after.bookings,original.bookings);
 assert.deepEqual(after.db.map(r=>r.marks),original.db.map(r=>r.marks));
 assert.deepEqual(after.db.find(r=>r.id===a.id),original.db.find(r=>r.id===a.id));
});
