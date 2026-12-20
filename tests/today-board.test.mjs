import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const day='2026-12-18',prior='2026-12-11',later='2026-12-25';
const row=(id,props={})=>({id,name:'연습'+id,sub:0,studentKey:'s'+id,w:5,start:prior,end:null,times:{[prior]:930},marks:{},special:{},...props});
const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const wd=d=>new Date(d).getUTCDay();
function setup(db,extra={}){
 const c={db,day,bookings:[],account:{},demo:false,monthly:false,weeklyMode:false,
  now:()=>day,$:()=>null,allRows:()=>db,registrationKey:r=>r.studentKey||r.name,allowSubject:i=>i===0,
  nextDay:(d,w)=>shift(d,(w-wd(d)+7)%7),shift,ymd:d=>d.toISOString().slice(0,10),
  valid:(r,d)=>!r.withdrawn&&r.w===wd(d)&&d>=r.start&&(!r.end||d<r.end),temporaryLesson:()=>null,
  closedForLesson:()=>false,canCampMakeup:()=>false,
  regular:(r,d)=>r.times[r.start],at:(r,d)=>r.special[d]??r.times[r.start],...extra};
 vm.runInNewContext(readFileSync(new URL('../public/today-board.js',import.meta.url),'utf8')+'\nthis.board=todayBoard',c);
 const before=JSON.stringify([db,c.account,c.bookings]);
 const get=()=>JSON.parse(JSON.stringify(c.board.collect(day)));
 const data=get();assert.equal(JSON.stringify([db,c.account,c.bookings]),before);
 return {data,c,get}
}
const ids=arr=>arr.map(x=>x.r.id);

test('last regular day uses exclusive end, all weekdays, future transfers, namesakes and subject boundary',()=>{
 const end=shift(day,7);
 const {data}=setup([row(1,{end}),row(2,{end}),row(3,{studentKey:'s2',start:'2027-01-04',w:1}),
  row(4,{end}),row(5,{studentKey:'s4',w:4,end:later}),row(6,{end:day}),row(7,{end,once:true}),
  row(8,{end,withdrawn:true}),row(9,{end,sub:1}),row(10,{end,camp:{}}),row(11,{end,marks:{[day]:'x'}}),
  row(12,{end,marks:{[day]:'o'}}),row(13,{end,name:'같은이름'}),row(14,{name:'같은이름'}),
  row(15,{sub:1,studentKey:'s1'}),row(16,{end,studentKey:'s1',times:{[prior]:870}})],{allowSubject:()=>true});
 assert.deepEqual(ids(data.last),[1,9,13])
});
test('closed days and camp substitutions are skipped, recurring schedules have no automatic goodbye',()=>{
 const end='2027-01-01';
 const db=[row(1,{end}),row(2,{end}),row(3,{end}),row(4)];
 const {data}=setup(db,{closedForLesson:(s,d)=>d===later,temporaryLesson:r=>r.id===2?{mode:'skip'}:null});
 assert.deepEqual(ids(data.last),[1,3]);
 assert.deepEqual(setup(db,{closedForLesson:()=>true}).data.last,[])
});
test('one-day silent reminder does not become a recurring last lesson or match a free text note',()=>{
 const alarm={id:'lastday-1-'+day,kind:'task',date:day,noNotify:true,text:'마지막 수업'};
 const db=[alarm,{...alarm,date:prior},{...alarm,date:later},{...alarm,id:'custom'}, {...alarm,noNotify:false}].map((a,i)=>row(i+1,{alerts:[a]}));
 const {data,get}=setup(db);
 assert.deepEqual(ids(data.last),[1]);db[0].marks[day]='x';assert.deepEqual(get().last,[])
});
test('temporary changes only, including a return to the regular time and scoped first-week assignments',()=>{
 const db=[row(1,{special:{[day]:895}}),row(2,{special:{[day]:930}}),row(3,{special:{[prior]:830}}),
  row(4,{times:{[day]:890},start:day}),row(5,{sub:1,special:{[day]:855}}),row(6,{special:{[day]:818},marks:{[day]:'x'}})];
 const welcome={sub:0,ids:[1],firstOn:day,until:later};
 const account={directorWelcome:[welcome,welcome,{...welcome,ids:[2],until:day},{...welcome,sub:1,ids:[5]}],
  lessonUpdates:['length','video','start','time','end','videoAbsence'].map(kind=>({id:1,kind,sub:0,date:day}))};
 const {data}=setup(db,{account});
 assert.deepEqual(ids(data.new),[1]);assert.deepEqual(ids(data.time),[1]);assert.deepEqual(data.changed,[])
});
test('advance makeups, withdrawal leftovers, changed or cancelled reservations, completion and permissions',()=>{
 const db=[1,2,3,4,5,6,7,8].map(id=>row(id,{marks:{[prior]:'x'}}));
 db[0].marks={[later]:'x'};db[2].marks[prior]='o';db[3].withdrawn=true;db[4].sub=1;db[5].camp={};db[7].marks={};
 const bookings=[{id:1,sub:0,from:later,date:day,start:1010},{id:2,sub:0,from:prior,date:day,start:920},
  {id:3,sub:0,from:prior,date:day,start:960},{id:7,sub:0,from:prior,date:later,start:880}];
 const e={kind:'absence',id:2,sub:0,date:prior,previous:[day,845],ts:Date.parse(day+'T00:00:00+09:00')};
 const account={lessonUpdates:[{...e,next:[day,920]},e,{...e,id:3},{...e,id:4},{...e,id:5,sub:1},{...e,id:7,next:[later,880]},{...e,id:8,previous:undefined}]};
 const {data,get}=setup(db,{bookings,account});
 assert.deepEqual(ids(data.today),[2,1]);assert.deepEqual(ids(data.waiting),[4]);assert.deepEqual(ids(data.changed),[2,4,7]);
 db[1].marks[prior]='o';db[6].marks[prior]='o';assert.deepEqual(ids(get().today),[1]);assert.deepEqual(ids(get().changed),[4])
});
test('upcoming reservations stay in management, old edits, ordinary absence resets and demo data stay off the board',()=>{
 const account={welcomeTasks:[{ids:[1],sub:0,firstOn:day,until:later}],lessonUpdates:[{kind:'absence',id:1,sub:0,date:prior,previous:[prior,900],next:[later,960],ts:Date.parse(prior)}]};
 const bookings=[{id:1,from:prior,sub:0,date:later,start:960}];
 const {data,c,get}=setup([row(1,{marks:{[prior]:'x'}})],{account,bookings});
 assert.equal(data.new.length,1);assert.equal(data.today.length+data.changed.length+data.waiting.length,0);
 c.demo=true;assert.equal(get().new.length,0)
});
