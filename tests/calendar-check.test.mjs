import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const noop=()=>{},storage=new Map();
const get=s=>{
 if(!storage.has(s))storage.set(s,{value:'',hidden:false,replaceChildren:noop,classList:{add:noop},addEventListener:noop,style:{setProperty:noop},setAttribute:noop,classList:{toggle:noop,add:noop}});
 return storage.get(s)
};
class TestClock extends Date{static now(){return Date.parse('2026-12-18T13:30:00+09:00')}}
const context=vm.createContext({document:{addEventListener:noop,querySelector:get,querySelectorAll:()=>[]},Date:TestClock,console,structuredClone,setInterval:noop,clearInterval:noop,setTimeout:noop,clearTimeout:noop});
const run=s=>vm.runInContext(s,context);
for(const name of ['views','memo','schedule','alerts','kr-holidays','lesson-counts','lesson-updates','app','sync','month-calendar','lesson-audit','calendar-check']){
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

test('May changes leave April counts, April times and the director balance intact',()=>{
 const rows=[1,2,4].map(w=>row(w,w)),mon=rows[0];
 mon.end='2027-05-03';seed(rows);
 const focus='2027-04-26',before=run('packed()');
 const apr=month.summary(rows,focus);
 assert.deepEqual(Array.from(apr.days),[1,2,4]);assert.equal(apr.base,12);
 assert.equal(month.summary(rows,'2027-05-05').base,8);
 const report=context.lessonCounts(2027,1,rows,[],[]).periods[3];
 assert.deepEqual([report.base,report.scheduled],[12,13]);
 assert.equal(run("lessonAudit.calculate('2027-04-26')[0].base"),12);
 assert.equal(run('packed()'),before);
 mon.end=null;mon.times['2027-05-03']=1020;seed(rows);
 assert.equal(month.summary(rows,focus).slots.find(x=>x.w===1).time,'16:00');
 assert.equal(month.summary(rows,'2027-05-05').slots.find(x=>x.w===1).time,'17:00');
 mon.end='2027-04-19';rows.forEach(r=>r.countDay=18);seed(rows);
 const prior=month.summary(rows,'2027-04-12');
 assert.deepEqual([prior.from,prior.to,prior.base],['2027-03-18','2027-04-17',12]);
 assert.equal(month.summary(rows,'2027-04-20').base,8);
 assert.equal(run("lessonAudit.calculate('2027-04-12')[0].base"),12)
});
test('holiday does not count as a class, previous marks survive and a second subject remains visible',()=>{
 const rows=[row(8,2),row(9,4)],date='2026-12-08';
 const closed={closures:[{start:date,end:date,sub:0,label:'가상 휴원'}]};
 seed(rows,[],closed);
 const detail=()=>run("personalCalendar(db[0],registrationKey(db[0]),0)");
 const short=()=>run("monthCalendar.projection(db,[0],'2026-12-08','2026-12-08')[0]");
 assert.equal(short().entries.length,0);assert.equal(short().closed.length,1);
 assert.match(detail(),/정규 9회/);assert.match(detail(),/calHoliday">휴원/);
 assert.doesNotMatch(detail(),/data-act="personal-regular" data-day="2026-12-08"/);
 rows[0].marks[date]='p';rows.push(row(10,2,1));seed(rows,[],closed);
 const before=run('packed()');
 assert.match(detail(),/정규 9회/);assert.match(detail(),/○ 출석/);
 assert.match(run('personalCalendar(db[0],registrationKey(db[0]))'),/정규 14회/);
 assert.match(run('personalCalendar(db[0],registrationKey(db[0]))'),/영어 휴원/);
 assert.equal(run('packed()'),before);
 seed([row(11,5)]);assert.match(detail(),/정규 3회/);
 seed([row(11,5)],[],{holidayOpenDays:['2026-12-25']});assert.match(detail(),/정규 4회/)
});
test('director compares all courses even with a filter, without confusing exceptions with assignment errors',()=>{
 const a=row(1,2),b=row(2,4,1);a.special['2026-12-08']=970;
 const book=reserve(a,'2026-12-15','2026-12-21');a.marks['2026-12-15']='x';
 seed([a,b],[book],{closures:[{start:'2026-12-10',end:'2026-12-10',sub:1,label:'휴원'}]});
 run("selectedSub=0");
 const guard=run('calendarCheck'),all=run('allRows()'),cal=month.projection(all,[0,1],first,end,true);
 const compare=()=>guard.compare(all,first,end,cal).map(x=>x.reason).join(',');
 assert.equal(compare(),'');
 const item=cal[0].entries[0];
 cal[0].entries=[];assert.match(compare(),/누락/);
 cal[1].entries.push(item);assert.match(compare(),/다른 수업일/);
 cal[1].entries.pop();cal[0].entries=[item,item];assert.match(compare(),/중복/);
 cal[0].entries=[item];item.time++;assert.match(compare(),/시간 불일치/);
 item.time--;assert.equal(compare(),'');
 guard.refresh();assert.equal(get('#calendarCheck').hidden,true);
 run("account.role='teacher'");guard.refresh();assert.equal(get('#calendarCheck').hidden,true)
});
test('empty period displays the billing range and switches to the following date',()=>{
 const a=row(1,2);a.start='2026-12-22';a.times={[a.start]:1020};a.countDay=19;seed([a]);
 run("monthCalendar.reset();monthCalendar.view();monthCalendar.restore({mode:'person',calendarChoice:registrationKey(db[0]),course:0,studentSearch:''})");
 const before=month.view();
 assert.match(before,/11\/19 ~ 12\/18 · 매월 19일 기준/);assert.match(before,/이 기간에 정규 수업이 없어요/);
 const after=run("day='2026-12-22';monthCalendar.view()");
 assert.match(after,/2026-12-19 ~ 2027-01-18/);assert.match(after,/주 1회/);
 assert.match(after,/화 17:00/)
});
test('all weekday combinations including Saturdays and Sundays, 2026 to leap year 2028',()=>{
 let total=0;
 for(const year of [2026,2027,2028])for(let bits=1;bits<128;bits++){
  const ws=[1,2,3,4,5,6,0].filter(w=>bits&(1<<w));
  const rows=ws.map(w=>({...row(w+1,w),start:'2026-01-01',times:{'2026-01-01':900+10*w}}));
  const from=year+'-01-01',to=year+'-12-31';
  seed(rows);const days=month.projection(rows,[0],from,to);
  for(const d of days){
   const w=new Date(d.d+'T00:00:00Z').getUTCDay(),expected=ws.includes(w)&&!d.closed.length;
   assert.equal(d.entries.length,Number(expected));
   if(expected)assert.equal(d.entries[0].time,900+10*w);
   total++
  }
  for(let m=1;m<=12;m++)assert.equal(month.summary(rows,year+'-'+String(m).padStart(2,'0')+'-01').base,ws.length*4)
 }
 assert.equal(total,139192)
});
