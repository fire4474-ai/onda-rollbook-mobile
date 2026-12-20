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
for(const name of ['views','memo','schedule','alerts','kr-holidays','lesson-counts','lesson-updates','app','sync','month-calendar','lesson-audit']){
 vm.runInContext(readFileSync('public/'+name+'.js','utf8'),context,{filename:name});
}
const audit=run('lessonAudit');
const first='2026-12-01',end='2026-12-31',key='linked';
const row=(id,w,sub=0,who=key)=>({id,w,sub,name:'연습봄',duration:60,studentKey:who,family:who+sub,start:first,end:null,times:{[first]:960},marks:{},special:{}});
function seed(rows,books=[],extra={}){
 context.fixture={settings:['영어','수학','리드인'].map(name=>({name,limit:0,duration:60})),db:rows,bookings:books,...extra};
 run("demo=false;account={role:'director',mask:7,stamp:'school',retainedFrom:'2024-12-18'};day='2026-12-18';monthly=true;selectedSub=-1;unpack(JSON.stringify(fixture))")
}
const reserve=(r,from,date,start=1050)=>({id:r.id,name:r.name,sub:r.sub,length:50,from,date,start});
const inspect=(day='2026-12-18')=>audit.calculate(day);
const count=(list,tab)=>audit.number(list.filter(r=>audit.matches(r,tab)));
test('only cumulative deficits trigger the board, with distinct learner and subject counts',()=>{
 const offset={...row(4,1,1,'prior'),start:'2026-11-02'};
 seed([row(1,5),row(2,5,1),row(3,5,1,'another'),offset,row(5,2,0,'plus')],[],{
  closures:[{start:'2026-12-21',end:'2026-12-21',sub:1,label:'방학'}]});
 const before=run('packed()'),list=inspect();
 assert.equal(list.length,5);
 assert.equal(count(list,'debt'),2);
 assert.equal(list.filter(r=>audit.matches(r,'debt')).length,3);
 assert.equal(count(list,'period'),1);
 assert.equal(list.find(r=>r.id===4).balance,0);
 assert.equal(count(list,'extra'),1);
 assert.equal(count(list,'all'),4);
 assert.equal(count(inspect('2026-11-19'),'debt'),0);
 assert.equal(run('packed()'),before);
 run("account={role:'teacher',mask:1,stamp:'only'};selectedSub=0");
 assert.equal(count(inspect(),'debt'),1);assert.ok(inspect().every(x=>x.sub===0));
 run("account.mask=0");
 assert.equal(inspect().length,0)
});
test('a personal absence, a school closure, a replacement and a reopened holiday stay distinct',()=>{
 const fri=row(1,5);fri.marks['2026-12-04']='x';
 seed([fri]);assert.equal(inspect()[0].balance,-1);
 seed([fri],[reserve(fri,'2026-12-04','2026-12-08')]);assert.equal(inspect()[0].balance,-1);
 seed([fri],[reserve(fri,'2026-12-25','2026-12-08')]);assert.equal(inspect()[0].balance,0);
 seed([fri],[],{holidayOpenDays:['2026-12-25']});assert.equal(inspect()[0].balance,0);
 seed([{...fri,withdrawn:true},{...row(2,2),once:true},{...row(3,3),camp:{dates:['2026-12-02'],mode:'keep'}}]);
 assert.equal(inspect().length,0)
});
test('audit agrees with the individual report for moving boundaries, schedule changes and year ends',()=>{
 for(const n of [1,18,29,31]){
  const rows=[{...row(1,1),end:'2026-09-15'},row(2,5),{...row(3,3),start:'2026-09-15'}];
  for(const r of rows){
   if(r.start===first)r.start='2025-11-01';
   r.countDay=n;r.times={[r.start]:960}
  }
  seed(rows,[reserve(rows[1],'2026-12-25','2026-12-08')],{closures:[{start:'2026-06-05',end:'2026-06-06',sub:0,label:'휴원'}]});
  const before=run('packed()');
  for(const y of [2026,2027]){
   const full=run('lessonCounts('+y+','+n+',db,bookings,effectiveLessonClosures('+y+',0,schoolClosures,schoolHolidayOpenDays))');
   for(const p of full.periods){
    const actual=inspect(p.to)[0];
    for(const f of ['base','scheduled','weekly','from','to','partial'])assert.equal(actual[f],p[f],p.to+' '+n+' '+f);
    assert.equal(actual.balance,p.cumulative);
    if(p.partial)assert.equal(actual.delta,null)
   }
  }
  assert.equal(run('packed()'),before)
 }
});
