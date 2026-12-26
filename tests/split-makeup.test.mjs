// Real standalone worker, in-memory SQLite with synthetic rows.
import assert from 'node:assert/strict';
import {apiKit} from './kit.mjs';
import {trimBook} from '../lib/retention.ts';
const from='2026-12-07',first='2026-12-08',next='2026-12-09';
const original={id:1,name:'가상 학생',sub:0,w:1,duration:120,start:'2026-11-02',end:null,times:{'2026-11-02':840},special:{},marks:{
 '2026-11-02':'p','2026-11-09':'n','2026-11-16':'o','2026-11-23':'o',[from]:'x'
},studentKey:crypto.randomUUID(),family:'class-0'};
const legacy={id:1,name:original.name,sub:0,from:'2026-11-23',date:'2026-11-24',start:840,length:120};
const part=(date,length,done=false)=>({...legacy,from,date,length,split:{total:120,done}});

const x=apiKit(),sql=x.sql,user=await x.director(),backup='backup',restore='restore',rev=()=>x.head().rev;
await x.mutate(b=>{b.db=[original];b.bookings=[legacy]});
async function target(){
 const y=apiKit(),dest=await y.director();
 return {dest,revision:y.head().rev,close:()=>y.sql.close()}
}
const snapshot=async()=>{const book=(await user(backup)).data;return {row:book.db[0],bookings:book.bookings}};
async function save(segments,mark='x',status=200,prior=null){
 const live=await snapshot(),before=prior||live,after=structuredClone(before);
 after.row.marks[from]=mark;
 after.bookings=[legacy,...segments];
 await user('save',{clientRev:rev(),delta:{rooms:[],rows:[{id:original.id,before,after}]}},status);
 const saved=await snapshot();
 assert.deepEqual(saved,status===200?after:live);
 assert.deepEqual(saved.bookings[0],legacy);
 assert.deepEqual({...saved.row.marks,[from]:'x'},original.marks)
}
const a=part(first,45),b=part(next,75);
const old=await snapshot();
await save([a]);
await save([a,b],'x',409,old);
await save([a,part(first,30)],'x',422);
await save([a,part(next,76)],'x',422);
await save([a,part('2026-12-14',75)],'x',422);
await save([a,part('2026-12-29',75,true)],'x',422);
await save([a,b]);
const doneA=part(first,45,true),doneB=part(next,75,true);
await save([doneA,b],'o',422);
await save([doneA,b]);
await save([b],'x',422);
await save([doneA,doneB],'x',422);
await save([doneA]);
await save([doneA,b]);
const partial=await user(backup);
await save([doneA,doneB],'o');
const complete=await user(backup);
await save([doneA,b]);
await save([doneA,doneB],'o');
for(const [index,archive] of [partial,complete].entries()){
 const {dest,revision,close}=await target(index);
 const bad=structuredClone(archive);
 bad.data.bookings[2].date=first;
 await dest(restore,{archive:bad,rev:revision},422);
 const check=await dest(restore,{archive,rev:revision});
 await dest(restore,{archive,rev:check.rev,confirm:true});
 assert.deepEqual((await dest(backup)).data,archive.data);
 close()
}
const book=structuredClone(complete.data);
trimBook(book,next);
assert.equal(book.db[0].makeupCredit[from].minutes,45);
assert.equal(book.bookings.length,1);
trimBook(book,next);
assert.equal(book.db[0].makeupCredit[from].minutes,45);
assert.equal(book.db[0].marks[from],'o');
console.log('PASS split makeup 45+75, conflicts, partial and final backups, reopen and retention');
sql.close();
