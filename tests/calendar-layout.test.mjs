import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {annualSnapshot} from '../lib/parent-share.ts';
const src=readFileSync('public/parent-calendar.js','utf8');
test('shared calendar starts every month on the right weekday under a strict style policy',async()=>{
 const firsts=new Set();
 for(let year=2026;year<=2032;year++){
  const nodes=new Map(),getElementById=k=>{if(!nodes.has(k))nodes.set(k,{hidden:true});return nodes.get(k)};
  const sample=annualSnapshot(year,[1,2,4].map(w=>({id:w,w,sub:0,start:year+'-01-01'})),[],[],[],[]);
  await vm.runInNewContext(src,{document:{getElementById},location:{hash:'#'+'a'.repeat(43)},fetch:async()=>({ok:true,json:async()=>sample})});
  const markup=getElementById('calendarMonths').innerHTML;
  assert.ok(!markup.includes('style='));
  const parts=markup.split('<section class="month">').slice(1);
  assert.equal(parts.length,12);
  for(const [m,part] of parts.entries()){
   const start=(new Date(Date.UTC(year,m,1)).getUTCDay()+6)%7;
   firsts.add(start);
   assert.equal((part.match(/<i aria-hidden/g)||[]).length,start);
   const days=part.split("</section>")[0].split('<div class="date"').slice(1);
   assert.equal(days.length,new Date(Date.UTC(year,m+1,0)).getUTCDate());
   days.forEach((cell,n)=>{
    const index=(n+start)%7;
    assert.equal(cell.includes('class="regular"'),[0,1,3].includes(index));
    assert.ok(cell.includes((m+1)+'월 '+(n+1)+'일 '+'월화수목금토일'[index]+'요일'))
   })
  }
 }
 assert.equal(firsts.size,7)
});
test('calendar selection and the print helper stay separate from the stored book',()=>{
 for(const file of ['book-navigation','book-print','parent-calendar']){
  const code=readFileSync('public/'+file+'.js','utf8');
  assert.doesNotMatch(code,/\b(commit|saveShared|unpack|rpc)\s*\(/);
 }
 const navigation=readFileSync('public/book-navigation.js','utf8');
 assert.match(navigation,/const entry=n=>\(\{rollbookView:n\}\)/);
 assert.doesNotMatch(navigation,/\blocalStorage\b|\bsessionStorage\b/)
})
