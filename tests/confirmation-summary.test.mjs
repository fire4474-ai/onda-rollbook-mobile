import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const ctx=vm.createContext({
 week:'일월화수목금토',md:d=>d.slice(5).replace('-','/'),
 clock:m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),
 esc:v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
});
vm.runInContext(readFileSync('public/schedule.js','utf8'),ctx);
const render=ctx.weeklyChangeSummary, d='2026-12-18';
const row=(w,t=900,n=50)=>({w,t,n});
const split=html=>{
 assert.doesNotMatch(html,/<details[^>]*\bopen\b/);
 return html.split('<details class="confirmDetails">');
};
test('regular schedule shows removed day and counts, not unchanged lesson list',()=>{
 const before=[row(1),row(2),row(3)],after=[row(1),row(3)],snapshot=JSON.stringify([before,after]);
 const [visible,detail]=split(render(d,before,after));
 assert.match(visible,/주 3회 → 주 2회/);
 assert.match(visible,/화 종료.*15:00 \(50분\)/);
 assert.doesNotMatch(visible,/월 15:00|수 15:00/);
 assert.match(detail,/변경 전.*월 15:00.*화 15:00.*수 15:00/);
 assert.match(detail,/변경 후.*월 15:00.*수 15:00/);
 assert.equal(JSON.stringify([before,after]),snapshot);
});
test('memo preview identifies actual time and duration changes and groups identical changes',()=>{
 const before=[1,3,5].map(w=>({w,time:900,duration:50}));
 const after=[1,3,5].map(w=>({w,time:960,duration:60}));
 const [visible]=split(render(d,before,after));
 assert.match(visible,/주 3회 유지/);
 assert.match(visible,/월·수·금 변경.*15:00 \(50분\) → 16:00 \(60분\)/);
 assert.equal(visible.match(/class="confirmDelta"/g).length,1);
});
test('same-day multiple lessons and an unresolved time are retained in summary',()=>{
 const [visible]=split(render(d,[row(1),row(1,960)],[row(1),row(1,null),row(4,1020)]));
 assert.match(visible,/월 변경.*15:00.*16:00.*→.*시간 확인.*15:00/);
 assert.match(visible,/목 추가.*17:00/);
});
test('unchanged schedule, and a weekday swap, are not mistaken for each other',()=>{
 const [same]=split(render(d,[row(1)],[row(1)]));
 assert.match(same,/요일·시간 변경 없음/);
 const [different]=split(render(d,[row(1)],[row(2)]));
 assert.match(different,/월 종료/);
 assert.match(different,/화 추가/);
 assert.doesNotMatch(different,/요일·시간 변경 없음/);
});
