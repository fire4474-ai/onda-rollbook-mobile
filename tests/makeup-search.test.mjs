import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/makeup-search.js',import.meta.url),'utf8');
const fixture=(rows,bookings=[],allowed=[0,1,2])=>{
 const name=r=>r.name+(r.tag?' · '+r.tag:'');
 const clean=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase();
 return vm.runInNewContext(source+'\nmakeupSearch',{
  allRows:()=>rows,allowSubject:s=>allowed.includes(s),studentName:name,
  rosterNameMatches:(r,q)=>clean(name(r)).includes(clean(q)),now:()=>'2026-12-26',
  canCampMakeup:r=>r.camp.open,booking:(r,d)=>bookings.find(k=>k.id===r.id&&k.from===d)
 })
};
const row=(id,studentKey,sub,marks,props={})=>({id,studentKey,name:'연습생',sub,marks,...props});
const ids=items=>Array.from(items,a=>[a.r.id,a.d]);
test('Same-day courses, prior-year carryover and earlier reservations count by original lesson only',()=>{
 const rows=[row(1,'A',0,{'2026-12-24':'x','2025-12-24':'x','2026-12-10':'n','2026-12-03':'p'}),
  row(2,'A',1,{'2026-12-24':'x','2026-12-31':'x','2026-12-10':'o'},{withdrawn:true}),
  row(3,'B',1,{'2026-12-24':'x'},{tag:'다른 반'}),row(4,'A',3,{'2026-12-01':'x'})];
 const bookings=[{id:1,from:'2026-12-24',date:'2026-12-22'},{id:2,from:'2026-12-31',date:'2026-12-22'}];
 const before=structuredClone({rows,bookings}),m=fixture(rows,bookings);
 assert.equal(m.directory('없는 이름').length,0);
 const matches=m.directory('연 습');
 assert.equal(matches.length,2);
 const a=matches.find(g=>g.rows[0].studentKey==='A');
 const s=m.records(a.rows);
 assert.equal(s.reserved,2);assert.equal(s.left.length-s.reserved,2);
 assert.deepEqual(ids(s.left),[[1,'2025-12-24'],[1,'2026-12-24'],[2,'2026-12-24'],[2,'2026-12-31']]);
 assert.equal(s.history.length,2);assert.equal(s.done,1);
 assert.equal(m.directory('다른반').length,1);
 assert.deepEqual({rows,bookings},before)
});
test('Teacher scope, same-name legacy students, seasonal camps and history-only searches',()=>{
 const rows=[row(1,'A',0,{a:'o',b:'n'}),row(2,'A',1,{c:'x'}),row(3,'A',0,{d:'x'},{camp:{open:false}}),
  row(4,'A',0,{e:'x'},{camp:{open:true}}),row(5,'B',1,{f:'x'},{name:'숨김'}),
  row(6,'C',0,{g:'o'},{name:'지난학생'}),row(7,null,0,{h:'x'}),row(8,null,0,{i:'x'}),
  row(9,null,0,{j:'x'},{family:'group-9'}),row(10,null,0,{k:'x'},{family:'group-9'})];
 const m=fixture(rows,[],[0]),groups=m.directory('연습생');
 assert.equal(m.directory('숨김').length,0);assert.equal(groups.length,4);
 assert.deepEqual(ids(m.records(rows.slice(0,5)).left),[[4,'e']]);
 const old=m.records(m.directory('지난학생')[0].rows);
 assert.equal(old.left.length,0);assert.equal(old.done,1);
 assert.equal(groups.find(g=>g.rows[0].id===9).rows.length,2)
});
test('New search cannot double-count a booking after a change, cancellation, waiver or completion',()=>{
 const rows=[row(1,'A',0,{a:'x',b:'x'})],bookings=[];
 const m=fixture(rows,bookings);
 const summary=()=>{const d=m.records(m.directory('연습생')[0].rows);return [d.left.length,d.reserved,d.done,d.history.length-d.done]};
 assert.deepEqual(summary(),[2,0,0,0]);
 bookings.push({id:1,from:'a',date:'later'});assert.deepEqual(summary(),[2,1,0,0]);
 bookings[0].date='earlier';assert.deepEqual(summary(),[2,1,0,0]);
 bookings.pop();assert.deepEqual(summary(),[2,0,0,0]);
 rows[0].marks.a='n';rows[0].marks.b='o';assert.deepEqual(summary(),[0,0,1,1])
});

test('The day page loads the search module and cache-busted controls together',async()=>{
 const fs=await import('node:fs');
 const app=new URL('../app/rollbook.html',import.meta.url);
 const html=readFileSync(fs.existsSync(app)?app:new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/src="\/makeup-search\.js\?v=[^"]+"/);
 assert.ok(html.indexOf('/makeup-search.js?')<html.indexOf('/app.js?'));
 assert.match(html,/href="\/today-board\.css\?v=[^"]+"/)
});

test('The independent online installer includes exactly the search assets served by the rollbook',async()=>{
 const fs=await import('node:fs'),path=await import('node:path'),os=await import('node:os');
 const {fileURLToPath}=await import('node:url');
 const {stageAssets}=await import('../tools/cloud.mjs');
 const base=fileURLToPath(new URL('../',import.meta.url)),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rollbook-stage-'));
 try{
  stageAssets(base,tmp);
  for(const file of ['index.html','app.js','makeup-search.js','today-board.css']){
   assert.ok(fs.readFileSync(path.join(base,'public',file)).equals(fs.readFileSync(path.join(tmp,'public',file))));
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
