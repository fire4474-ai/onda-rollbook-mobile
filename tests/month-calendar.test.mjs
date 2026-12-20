import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const noop=()=>{},storage=new Map();
const get=s=>{
 if(!storage.has(s))storage.set(s,{value:'',hidden:false,addEventListener:noop,style:{setProperty:noop},setAttribute:noop,classList:{toggle:noop,add:noop}});
 return storage.get(s)
};
class TestClock extends Date{static now(){return Date.parse('2026-12-18T13:30:00+09:00')}}
const context=vm.createContext({document:{addEventListener:noop,querySelector:get,querySelectorAll:()=>[]},Date:TestClock,console,structuredClone,setInterval:noop,clearInterval:noop,setTimeout:noop,clearTimeout:noop});
const run=s=>vm.runInContext(s,context);
for(const name of ['views','memo','schedule','alerts','kr-holidays','lesson-counts','lesson-updates','app','sync','month-calendar']){
 vm.runInContext(readFileSync('public/'+name+'.js','utf8'),context,{filename:name});
}
const month=run('monthCalendar');
const first='2026-12-01',end='2026-12-31',key='linked';
const row=(id,w,sub=0,who=key)=>({id,w,sub,name:'연습봄',duration:60,studentKey:who,family:who+sub,start:first,end:null,times:{[first]:960},marks:{},special:{}});
function seed(rows,books=[],extra={}){
 context.fixture={settings:['영어','수학','리드인'].map(name=>({name,limit:0,duration:60})),db:rows,bookings:books,...extra};
 run("demo=false;account={role:'director',mask:7,stamp:'school',retainedFrom:'2024-12-18'};day='2026-12-18';monthly=true;selectedSub=-1;unpack(JSON.stringify(fixture))")
}
const reserve=(r,from,date,start=1050)=>({id:r.id,name:r.name,sub:r.sub,length:50,from,date,start});
const days=()=>run("monthCalendar.projection(allRows(),[0,1,2],'2026-12-01','2026-12-31')");
test('four-week base, attendance, completed makeup and remaining count are independent by subject',()=>{
 const reading=[1,3,5].map(w=>row(w,w,2)),english=[1,2,3,4,5].map(w=>row(w+5,w));
 for(const n of [2,4,7,9,11,14,16,18]){
  const d='2026-12-'+String(n).padStart(2,'0');
  reading.find(r=>r.w===new Date(d).getUTCDay()).marks[d]=n===9?'o':'p'
 }
 reading[0].duration=120;
 reading[0].marks['2026-12-21']='x';
 seed([...reading,...english],[reserve(reading[1],'2026-12-09','2026-12-10'),reserve(reading[0],'2026-12-21','2026-12-22')]);
 const before=run('packed()'),s=month.summary(reading,first);
 assert.deepEqual([s.weekly,s.base,s.present,s.done,s.absent,s.left,s.undated],[3,12,7,1,2,4,0]);
 assert.equal(month.summary(english,first).base,20);
 const cal=days();assert.equal(cal[8].counts.x,1);assert.equal(cal[9].counts.b,1);
 assert.equal(cal[21].entries.find(x=>x.kind==='b').done,false);
 assert.equal(cal[24].entries.length,0);
 assert.equal(run('packed()'),before)
});
test('a makeup is attributed once to the original lesson even before the absence, across billing months or without a booked time',()=>{
 const a=row(1,4);
 a.marks={'2026-12-10':'o','2026-12-24':'o','2026-12-31':'x'};
 a.countDay=18;seed([a],[reserve(a,'2026-12-24','2026-12-17')]);
 const cal=days();assert.equal(cal[16].counts.b,1);assert.equal(cal[23].entries[0].link.date,'2026-12-17');
 assert.equal(cal[9].counts.b,0);
 const prev=month.summary([a],first),next=month.summary([a],end);
 assert.deepEqual([prev.from,prev.to,prev.done,prev.undated],['2026-11-18','2026-12-17',1,1]);
 assert.deepEqual([next.from,next.to,next.done,next.undated,next.left],['2026-12-18','2027-01-17',1,0,3]);
 assert.equal(month.bounds('2028-02-29',31).to,'2028-03-30');
 assert.equal(month.bounds('2027-02-27',31).from,'2027-01-31')
});
test('linked identities counted once per status, matching names kept separate, teacher mask enforced',()=>{
 const items=[row(1,2),row(2,2,1),row(3,2,1,'second')];
 items.forEach(r=>r.marks[first]='p');seed(items);
 assert.equal(days()[0].counts.p,2);assert.equal(days()[0].entries.length,3);
 run("account={role:'teacher',mask:1,stamp:'only'};selectedSub=0");
 assert.equal(days()[0].entries.length,1);
 assert.doesNotMatch(month.view(),/수학|리드인/)
});
test('period-end schedule changes, partial retention and five-week months',()=>{
 const list=[row(1,1),row(2,3),{...row(3,5),end:'2026-12-15'}];
 seed(list);const s=month.summary(list,end);
 assert.equal(s.base,8);assert(s.changed);assert.equal(s.left,8);
 list[1].marks={'2026-12-02':'p','2026-12-09':'p','2026-12-16':'p','2026-12-23':'p','2026-12-30':'p'};
 const extra=month.summary([list[1]],end);assert.equal(extra.over,1);assert.equal(extra.left,0);
 run("account.retainedFrom='2026-12-18'");
 const retained=month.summary(list,end);assert.equal(retained.base,null);assert.equal(retained.left,null);
 assert(days()[0].locked);assert.equal(days()[0].entries.length,0)
});
test('video-only, temporary and one-time sessions have no regular credit; subject closure and explicit open holiday are respected',()=>{
 const a=row(1,2);a.alerts=[{kind:'video',start:1000,move:1}];a.videoMarks={'2026-12-02':'p'};
 const camp={...row(2,3),camp:{dates:['2026-12-16'],mode:'keep'},marks:{'2026-12-16':'p'}};
 const once={...row(3,4),once:true,start:'2026-12-10',end:'2026-12-11',marks:{'2026-12-10':'p'}};
 const other=row(4,5,2);
 seed([a,camp,once,other],[],{closures:[{start:'2026-12-08',end:'2026-12-08',label:'방학',sub:0}],holidayOpenDays:['2026-12-25']});
 const grid=days();
 assert(grid[1].entries.some(e=>e.videoOnly&&e.state==='p'));
 assert.equal(grid[7].partial,true);assert.equal(grid[7].entries.length,0);
 assert.equal(grid[24].closed.length,0);assert.equal(grid[24].entries.length,1);
 assert.equal(grid[15].counts.p,1);assert.equal(grid[9].counts.p,1);
 assert.equal(month.summary([a,camp,once],end).base,4);
 assert.equal(month.summary([a,camp,once],end).present,0)
});
vm.runInContext(readFileSync('public/weekly-view.js','utf8'),context)
const project=(date,sub)=>run('weeklyView.project("'+date+'",'+sub+')')
test('regular weekly placement stays on the assigned weekday across month and year boundaries',()=>{
 const rows=Array.from({length:7},(_,i)=>row(i+1,i))
 seed(rows)
 const before=run('packed()')
 for(let n=0;n<760;n++){
  const date=new Date(Date.parse('2026-12-01')+n*86400000).toISOString().slice(0,10)
  const data=project(date,0)
  for(const col of data.columns){
   const w=new Date(col.date).getUTCDay()
   for(const x of col.cells.get(16)||[])assert.equal(x.name,'연습봄')
   assert.equal(col.cells.size,Number(col.date>=first))
   assert.equal(w,(data.columns.indexOf(col)+1)%7)
  }
 }
 assert.equal(run('packed()'),before)
})
test('a new term uses its own hours and keeps regular weekdays, subjects, tags and long lessons separate',()=>{
 const a=row(1,2),b=row(2,4),c=row(3,1,1),d=row(4,0)
 a.name='화요일';a.tag='가';a.duration=120;a.special['2026-12-15']=540;a.marks['2026-12-15']='x'
 b.name='목요일';b.times['2026-12-24']=1000;b.duration=50
 c.name='다른과목';d.once=true
 seed([a,b,c,d,{...d,id:5,once:false,withdrawn:true},{...d,id:6,once:false,end:'2026-12-12'}],[reserve(a,'2026-12-15','2026-12-18')])
 const data=project('2026-12-18',0)
 assert.equal(data.columns.length,5)
 assert.equal(data.columns[1].cells.get(16)[0].name,'화요일 · 가')
 assert.ok(data.columns[1].cells.get(17)[0].continued)
 assert.equal(data.columns[1].cells.size,2)
 assert.equal(data.columns[3].cells.get(16)[0].begin,960)
 assert.equal(data.columns[4].cells.size,0)
 const next=project('2026-12-25',0)
 assert.equal(next.columns[3].cells.get(16)[0].begin,1000)
 assert.equal(next.columns[3].cells.size,1)
 assert.equal(project('2026-12-18',1).columns[0].cells.get(16)[0].name,'다른과목')
 run("account.role='teacher';account.mask=1")
 assert.equal(project('2026-12-18',1).high,-1)
})

test('weekly display puts continuing lessons first and groups new lessons by classroom without modifying records',()=>{
 const names=['가나다','나라마','다라마','가수업','나수업','다수업','마수업','바수업','사수업'];
 const rooms=['2교실','1교실','10교실','2교실','1교실','1교실','2교실','','1교실'];
 const rows=names.map((name,i)=>({...row(i+1,4),name,studentKey:'student-'+i,
  times:{[first]:i===0?940:i===1?900:i===8?1000:960},duration:i<2?120:60}));
 seed(rows);
 context.classrooms={label:r=>rooms[r.id-1]};
 try {
  run('selectedSub=0');
  const before=run('packed()');
  const html=run('weeklyView.draw()');
  const cell=[...html.matchAll(/<div class="wkNames">([\s\S]*?)<\/div>/g)].map(m=>m[1]).find(s=>s.includes('가수업'));
  assert.ok(cell);
  const lines=[...cell.matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(m=>m[1].replace(/<[^>]+>/g,''));
  assert.deepEqual(lines,[
   '↳ 나라마 · 1교실','↳ 가나다 · 2교실',
   '나수업 · 1교실','다수업 · 1교실','4:40 사수업 · 1교실',
   '가수업 · 2교실','마수업 · 2교실','다라마 · 10교실','바수업 · 미배정'
  ]);
  assert.equal(run('packed()'),before);
 } finally {delete context.classrooms}
});

test('waived absence stays visible without counting as attendance, a completed makeup, or a pending obligation',()=>{
 const a=row(1,4);
 a.marks={'2026-12-03':'p','2026-12-10':'o','2026-12-17':'n','2026-12-24':'x'};
 seed([a]);
 const stat=month.summary([a],first);
 assert.deepEqual([stat.base,stat.present,stat.done,stat.absent,stat.waived,stat.left,stat.undated],[4,1,1,3,1,2,1]);
 assert.equal(days()[16].counts.x,1);
 assert.equal(days()[16].entries[0].state,'n');
 assert.equal(run('pending().length'),1);
 assert.match(run('mark("n")'),/보강 없음/);
 assert.match(run('ticket(pending()[0])'),/data-act="waive"/);
 assert.match(run('attendanceButtons({r:db[0],state:"n"})'),/data-act="unwaive"/);
 assert.equal(run('dailyMakeups("2026-12-17").length'),0);
});
