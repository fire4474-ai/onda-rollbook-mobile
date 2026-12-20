import assert from 'node:assert/strict';
import {apiKit} from './kit.mjs';
const kit=apiKit(); Date.now=()=>Date.parse('2026-12-18T04:30:00Z');
const d=await kit.director(),pw=crypto.randomUUID();
for(const [login,mask] of [['english',1],['math',2]])await d('issue',{label:login,mask,login,password:pw});
const en=await kit.login({login:'english',pass:pw}),math=await kit.login({login:'math',pass:pw});
const read=()=>d('read'),teacher=()=>en('read'),other=()=>math('read');
const command=(change,rev,expected=200)=>d('classrooms',{rev,change},expected);
const restricted=(change,rev)=>en('classrooms',{rev,change},403);
const base='2026-12-14',newid=()=>crypto.randomUUID();
const make=(id,name,sub,w=1)=>({id,name,sub,w,duration:60,start:base,end:null,once:false,times:{[base]:900},marks:{},special:{}});
const init={db:[make(1,'가상학생A',0),{...make(2,'가상학생A',1),times:{[base]:1020}},make(3,'가상학생C',2),make(4,'가상학생A',2,5)],bookings:[],settings:['영어 랩실','수학','리드인','기타'].map(name=>({name,limit:0,duration:60,open:780,close:1140}))};
await kit.mutate(b=>{b.db=init.db});
const state0=await read(),initialRows=state0.book.db,from='2027-03-08';
function proposed(fromDate=from,once=false,w=1,time=900){
 const days=Array.from({length:7},(_,n)=>({w:n,rooms:[{name:'달빛 선생님',tone:2,key:'r1',limit:2}],seats:w===n?[[1,'r1','local_1_1']]:[]}));
 const moves=time===900&&w===1?[]:[{id:1,token:'local_1_1',was:900,length:60,w,time}];
 return {sub:0,draft:true,days,from:fromDate,once,moves}
}
const draftPlan=proposed(),draftRequest={mode:'draft',plan:draftPlan};
await teacher();
await restricted(draftRequest,state0.rev);
const first=await command(draftRequest,state0.rev);
assert.deepEqual(first.book.db,initialRows);
assert.equal(first.roomPlans.length,1);
assert.equal((await teacher()).roomPlans?.length||0,0);
assert.equal((await other()).roomPlans?.length||0,0);
await command({mode:'publish',plan:draftPlan},state0.rev,409);
const live=await command({mode:'publish',plan:first.roomPlans[0]},first.rev);
assert.deepEqual(live.book.db,initialRows);
assert.equal(live.roomPlans.length,1);
assert.ok(!live.roomPlans[0].draft);
assert.equal((await teacher()).roomPlans.length,1);
assert.equal((await other()).roomPlans?.length||0,0);
const same=proposed();same.base=live.roomPlans[0].version;
same.days[1].seats=[];same.days[1].rooms=[];
const cleared=await command({mode:'publish',plan:same},live.rev);
assert.deepEqual(cleared.book.db,initialRows);
assert.equal(cleared.roomPlans[0].days[1].rooms.length,0);
await command({mode:'publish',plan:same},cleared.rev,409);
const have=cleared.roomPlans[0].version;
const attempt=(plan,status=422)=>command({mode:'publish',plan:{...plan,base:have}},cleared.rev,status);
await attempt(proposed(from,false,5,900));
await attempt(proposed('2027-03-15',true,1,1020));
assert.deepEqual((await read()).book.db,initialRows);
const day=await attempt(proposed('2027-03-15',true,1,960),200);
assert.equal(day.book.db.find(x=>x.id===1).special['2027-03-15'],960);
assert.deepEqual(day.book.db.find(x=>x.id===1).times,initialRows.find(x=>x.id===1).times);
const move=proposed('2027-03-22',false,2,965);
move.base=have;
const result=await command({mode:'publish',plan:move},day.rev);
const old=result.book.db.find(x=>x.id===1),fresh=result.book.db.find(x=>x.id>4);
assert.equal(old.end,'2027-03-22');assert.equal(old.special['2027-03-15'],960);
assert.equal(fresh.w,2);assert.equal(fresh.start,'2027-03-23');assert.equal(fresh.times[fresh.start],965);
assert.equal(result.roomPlans.at(-1).days[2].seats[0][0],fresh.id);
assert.deepEqual(result.book.db.filter(x=>x.sub),initialRows.filter(x=>x.sub));
const extra=proposed('2027-03-29');
extra.base=result.roomPlans.at(-1).version;extra.days[1].seats=[];
const saved=await command({mode:'draft',plan:extra},result.rev);
const gone=await command({mode:'discard',sub:0},saved.rev);
assert.deepEqual(result.roomPlans,gone.roomPlans);
assert.deepEqual(result.book.db,gone.book.db);
console.log('PASS classroom authorization, drafts, revision, delete, conflict, one day, recurring weekday migration, enrollment history and isolation');

// The immutable baseline survives publication and draft deletion, and is private.
assert.deepEqual(gone.originals,first.originals);
assert.equal(first.originals[0].entries[0].w,1);
assert.equal((await teacher()).originals,undefined);
await restricted({mode:'pin',sub:0},gone.rev);
await command({mode:'pin',sub:0},gone.rev,409);
const pinned=await command({mode:'pin',sub:1},gone.rev);
assert.deepEqual(pinned.book.db,gone.book.db);
assert.equal(pinned.originals.find(x=>x.sub===1).entries[0].time,1020);
const manage=(director,id,change,rev,expected=200)=>(director?d:math)('student',{rev,id,change},expected);
await manage(false,2,{kind:'withdraw',keep:true},pinned.rev);
const archived=await read();
assert.deepEqual(archived.pastCourses[0].rows,pinned.book.db.filter(x=>x.id===2));
assert.equal((await other()).pastCourses,undefined);
assert.deepEqual(archived.originals,pinned.originals);
const erasePast={kind:'erasePast',key:archived.pastCourses[0].key,confirm:true};
await manage(false,2,erasePast,archived.rev,403);
await manage(true,2,erasePast,pinned.rev,409);
const erased=await manage(true,2,erasePast,archived.rev);
assert.equal(erased.pastCourses?.length||0,0);
assert.deepEqual(erased.book.db,archived.book.db);
assert.deepEqual(erased.originals,pinned.originals);
console.log('PASS read-only originals, archived withdrawal, owner-only deletion, stale request protection and subject isolation');

const enrollViaStaff=(delta,expected)=>en('save',{delta},expected);

// Explicit weekday assignment may add seats for newly created rows only.
const groupId='student-test-new';
const newRow={...make(99,'등록테스트',0,5),start:'2026-12-18',times:{'2026-12-18':900},family:groupId};
const choose=(room,version)=>({rooms:[],rows:[{id:99,before:null,after:{row:newRow,bookings:[]}}],
 enroll:{group:groupId,link:null,roomChoices:[{w:5,room,version}]}});
const existing=(await read()).book.db;
await enrollViaStaff(choose('default_0_2_0'),409);
await enrollViaStaff(choose('default_0_5_1',newid()),409);
assert.deepEqual((await read()).book.db,existing);
const enrolledV=await enrollViaStaff(choose('default_0_5_1'),200);
const enrolledRow=enrolledV.book.db.find(r=>r.name===newRow.name);
assert.ok(enrolledRow.studentKey);
const addedRoomPlan=enrolledV.roomPlans.find(x=>x.from===newRow.start);
assert.deepEqual(addedRoomPlan.days.find(day=>day.w===5).seats,[[enrolledRow.id,'default_0_5_1',enrolledRow.studentKey+'_5_'+enrolledRow.id]]);
assert.deepEqual((await read()).book.db.filter(x=>x.name!==newRow.name),existing);
assert.deepEqual((await read()).roomPlans.filter(x=>x.from!==newRow.start),erased.roomPlans);
console.log('PASS teacher enrollment, assigned server IDs, stale layout and different weekday rejected, other lessons preserved');

// Prevent a saved draft from overwriting a later classroom choice, and keep
// an explicitly assigned future-start lesson when publishing a newer layout.
const existingPlan=addedRoomPlan;
const draftBefore=structuredClone(existingPlan);draftBefore.draft=true;draftBefore.base=existingPlan.version;delete draftBefore.version;
const drafted=await command({mode:'draft',plan:draftBefore},enrolledV.rev);
const futureStart='2027-01-07';
const addedThu={...enrolledRow,id:1000,w:4,start:futureStart,times:{[futureStart]:900},marks:{},special:{}};
const ownerSave=(delta,status=200)=>d('save',{delta},status);
const addThu=choices=>({rows:[{id:addedThu.id,before:null,after:{row:addedThu,bookings:[]}}],rooms:[],roomChoices:choices});
await ownerSave(addThu([]),422);
assert.deepEqual((await read()).book.db,drafted.book.db);
const withThu=await ownerSave(addThu([{w:4,room:'default_0_4_0',version:existingPlan.version}]));
const changedPlan=withThu.roomPlans.find(x=>x.from===existingPlan.from&&!x.once&&!x.draft);
assert.notEqual(changedPlan.version,existingPlan.version);
assert.deepEqual(changedPlan.days.find(x=>x.w===4).seats.find(x=>x[0]===1000),[1000,'default_0_4_0',enrolledRow.studentKey+'_4_1000']);
await command({mode:'publish',plan:drafted.roomPlans.find(x=>x.draft)},withThu.rev,409);
const refreshed=structuredClone(changedPlan);refreshed.draft=true;refreshed.base=changedPlan.version;delete refreshed.version;
const retained=await command({mode:'publish',plan:refreshed},withThu.rev);
const retainedPlan=retained.roomPlans.find(x=>x.from===existingPlan.from&&!x.once&&!x.draft);
assert.ok(retainedPlan.days.find(x=>x.w===4).seats.some(x=>x[0]===1000));
assert.deepEqual(retained.book.db,withThu.book.db);
console.log('PASS explicit new weekday, missing choice rejected, stale draft blocked, future enrollment seats retained');

// Memo preview/saving uses the identical weekday-specific room selection.
const memo=choices=>({kind:'week',from:futureStart,days:[3,4,5],roomChoices:choices});
const memoCall=(change,confirm,status=200)=>en('memoSchedule',{id:enrolledRow.id,rev:retained.rev,change,confirm},status);
await memoCall(memo([]),false,422);
const picked=memo([{w:3,room:'default_0_3_0',version:retainedPlan.version}]);
await memoCall(picked,false);
assert.deepEqual((await read()).book.db,retained.book.db);
const withMemo=await memoCall(picked,true);
const newWed=withMemo.book.db.find(r=>r.studentKey===enrolledRow.studentKey&&r.w===3);
assert.ok(newWed);
const memoPlan=withMemo.roomPlans.find(x=>x.from===existingPlan.from&&!x.once&&!x.draft);
assert.ok(memoPlan.days.find(x=>x.w===3).seats.some(x=>x[0]===newWed.id&&x[1]==='default_0_3_0'));
assert.deepEqual(withMemo.book.db.filter(r=>r.id!==newWed.id),retained.book.db.filter(r=>r.sub===0));
console.log('PASS memo room selection with preview read-only and exact weekday assignment');

// A newly registered weekday survives a pre-booked future layout when the
// same classroom still exists. A changed layout is not guessed or overwritten.
const scheduled=structuredClone(memoPlan);
scheduled.from='2027-02-01';scheduled.base=memoPlan.version;scheduled.draft=true;delete scheduled.version;
const staged=await command({mode:'publish',plan:scheduled},withMemo.rev);
const scheduledPlan=staged.roomPlans.find(x=>x.from===scheduled.from&&!x.draft);
const different=structuredClone(scheduledPlan);
different.from='2027-02-15';different.base=scheduledPlan.version;different.draft=true;delete different.version;
different.days.find(x=>x.w===2).rooms=[{name:'새 교실 A',key:'different_a',tone:0,limit:0},{name:'새 교실 B',key:'different_b',tone:1,limit:0}];
different.days.find(x=>x.w===2).seats=[];
const stagedDifferent=await command({mode:'publish',plan:different},staged.rev);
const earlierPlans=structuredClone(stagedDifferent.roomPlans);
const addedTue={...enrolledRow,id:2000,w:2,start:'2027-01-12',times:{'2027-01-12':900},marks:{},special:{}};
const addTue=choices=>({rows:[{id:addedTue.id,before:null,after:{row:addedTue,bookings:[]}}],rooms:[],...(choices===undefined?{}:{roomChoices:choices})});
await ownerSave(addTue(undefined),409);
await ownerSave(addTue([]),422);
assert.deepEqual((await read()).book.db,stagedDifferent.book.db);
assert.deepEqual((await read()).roomPlans,earlierPlans);
const withTue=await ownerSave(addTue([{w:2,room:'default_0_2_0',version:memoPlan.version}]));
for(const d of [memoPlan.from,scheduled.from]){
 const p=withTue.roomPlans.find(x=>x.from===d&&!x.draft&&!x.once);
 assert.deepEqual(p.days.find(x=>x.w===2).seats.find(x=>x[0]===2000),[2000,'default_0_2_0',enrolledRow.studentKey+'_2_2000']);
 assert.notEqual(p.version,earlierPlans.find(x=>x.from===d&&!x.draft&&!x.once).version);
}
assert.deepEqual(withTue.roomPlans.filter(x=>![memoPlan.from,scheduled.from].includes(x.from)),earlierPlans.filter(x=>![memoPlan.from,scheduled.from].includes(x.from)));
assert.deepEqual(withTue.book.db.filter(x=>x.id!==2000),stagedDifferent.book.db);
console.log('PASS queued recurring layouts preserve exact classroom keys, do not guess renamed rooms, reject stale-client omissions, and retain existing records');

// A day with no classrooms requires an intentional deferral. A day with
// precisely one classroom stores the automatic assignment in the plan.
const addedMon={...enrolledRow,id:2001,w:1,start:'2027-03-08',times:{'2027-03-08':900},marks:{},special:{}};
const addMon=choices=>({rows:[{id:addedMon.id,before:null,after:{row:addedMon,bookings:[]}}],rooms:[],roomChoices:choices});
const march=withTue.roomPlans.find(x=>x.from===from&&!x.once&&!x.draft);
assert.equal(march.days.find(x=>x.w===1).rooms.length,0);
await ownerSave(addMon([]),422);
assert.deepEqual((await read()).book.db,withTue.book.db);
const deferred=await ownerSave(addMon([{w:1,room:null,version:march.version}]));
assert.deepEqual(deferred.roomPlans,withTue.roomPlans);
assert.ok(deferred.book.db.some(x=>x.id===2001));
const addedSat={...enrolledRow,id:2002,w:6,start:'2027-03-13',times:{'2027-03-13':900},marks:{},special:{}};
const auto=await ownerSave({rows:[{id:addedSat.id,before:null,after:{row:addedSat,bookings:[]}}],rooms:[],roomChoices:[]});
const autoPlan=auto.roomPlans.find(x=>x.from===from&&!x.once&&!x.draft);
assert.notEqual(autoPlan.version,march.version);
assert.deepEqual(autoPlan.days.find(x=>x.w===6).seats.find(x=>x[0]===2002),[2002,'r1',enrolledRow.studentKey+'_6_2002']);
assert.deepEqual(auto.book.db.filter(x=>x.id!==2002),deferred.book.db);
console.log('PASS zero-room enrollment only after explicit deferral, single-room auto seat saved, all older rows intact');
