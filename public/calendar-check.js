'use strict';
// Director-only, read-only checks. The rollbook is always the source of truth.
const calendarCheck=(()=>{
 const panel=$('#calendarCheck'),title=$('#calendarCheckTitle'),body=$('#calendarCheckList');
 let owner='',version='',layout='',ranges=[],issues=[],shares=[],failed=false,serial=0,timer,last=0;
 const session=()=>realDirector()?account.stamp:'';
 function reset(){
  ++serial;clearTimeout(timer);owner=version=layout='';body.onclick=null;ranges=[];issues=[];shares=[];last=0;failed=false;
  panel.hidden=true;panel.open=false;body.replaceChildren();title.textContent=''
 }
 // Independently enumerate each timetable rule in UTC, then compare with
 // the calendar output, including exceptions and per-course closures.
 function compare(rows,from,to,days){
  const want=new Map(),seen=new Set(),errors=[],closures=new Map();
  const eligible=r=>!r.camp&&!r.once&&!r.withdrawn&&allowSubject(r.sub);
  const note=(r,d,reason)=>errors.push({r,d,reason});
  const start=from<bookStart()?bookStart():from;
  for(const r of rows){
   if(!eligible(r)||r.start>to||r.end&&r.end<=start)continue;
   if(!closures.has(r.sub))closures.set(r.sub,effectiveLessonClosures(+from.slice(0,4),r.sub,schoolClosures,schoolHolidayOpenDays));
   const base=date(start>r.start?start:r.start);
   base.setUTCDate(base.getUTCDate()+(r.w+7-base.getUTCDay())%7);
   for(let d=ymd(base);d<=to&&(!r.end||d<r.end);d=shift(d,7)){
    const change=temporaryLesson(r,d);
    if(change?.mode==='skip'||closures.get(r.sub).some(c=>c.start<=d&&d<=c.end))continue;
    want.set(r.id+'/'+d,{r,d,time:change?.time??r.special[d]??regular(r,d)})
   }
  }
  for(const {d,entries} of days)for(const item of entries){
   const r=item.r;
   if(item.videoOnly||item.reservation||!eligible(r))continue;
   if(item.state&&closedForLesson(r.sub,d))continue; // retain attendance history
   const key=r.id+'/'+d,rule=want.get(key);
   if(seen.has(key))note(r,d,'달력에 중복 표시');
   else if(!rule)note(r,d,'등록 일정과 다른 수업일');
   else if(item.time!==rule.time)note(r,d,'등원 시간 불일치');
   seen.add(key)
  }
  for(const [key,x] of want)if(!seen.has(key))note(x.r,x.d,'달력에서 수업 누락');
  return errors
 }
 function scan(focus){
  const {from,to}=monthCalendar.bounds(focus);
  const hol=officialHolidayCache.get(+from.slice(0,4));
  const hit=ranges.find(x=>x.from===from&&x.db===db&&x.rev===account.rev&&x.hol===hol&&x.since===bookStart());
  if(hit)return hit.errors;
  const subs=subjects.map((_,i)=>i).filter(allowSubject);
  const rows=allRows();
  const errors=compare(rows,from,to,monthCalendar.projection(rows,subs,from,to,true));
  ranges=[{from,db,rev:account.rev,hol,since:bookStart(),errors},...ranges.slice(0,2)];
  return errors
 }
 // The first blank cells must put the 1st under its actual weekday.
 // Compare rendered column centres too, so hidden padding is detectable.
 function layoutIssue(grid,focus){
  const detailed=grid.classList.contains('calGrid');
  const head=[...grid.querySelectorAll(detailed?':scope > b':'.mcDow span')];
  const cells=[...grid.querySelectorAll(detailed?'.calCell':'.mcCell')];
  const start=first(focus),length=new Date(Date.UTC(+start.slice(0,4),+start.slice(5,7),0)).getUTCDate();
  if(cells.length!==length||head.length!==7)return start;
  for(let i=0;i<cells.length;i++){
   const d=shift(start,i),col=(date(d).getUTCDay()+6)%7;
   const n=cells[i].querySelector(detailed?'.calDay':'.mcNum');
   if(+n?.textContent!==i+1||head[col].textContent.trim()!=='월화수목금토일'[col])return d;
   const h=head[col].getBoundingClientRect(),box=cells[i].getBoundingClientRect();
   if(h.width>0&&box.width>0&&Math.abs(h.left+h.width/2-box.left-box.width/2)>h.width/2)return d
  }
  return ''
 }
 function checkLayout(){
  if(!owner||owner!==session())return;
  const grid=monthly&&document.querySelector('#area .mcGrid, #area .calGrid');
  const problem=grid?layoutIssue(grid,day):'';
  if(layout!==problem){layout=problem;paint()}
 }
 function paint(){
  if(!owner||owner!==session())return reset();
  const groups=new Map();
  for(const x of issues){
   const key=JSON.stringify([registrationKey(x.r),x.r.sub,x.reason]);
   if(!groups.has(key))groups.set(key,{...x,dates:[]});
   groups.get(key).dates.push(md(x.d))
  }
  const labels=[];
  if(layout)labels.push('달력 요일 위치 확인');
  if(groups.size)labels.push('시간표 확인 '+groups.size+'건');
  const changed=shares.filter(x=>x.status==='changed').length;
  if(changed)labels.push('공유 달력 변경 '+changed+'건');
  if(shares.length>changed||failed)labels.push('공유 상태 확인');
  panel.hidden=!labels.length;title.textContent=labels.join(' · ');
  if(panel.hidden)panel.open=false;
  const list=[...groups.values()];
  const item=(text,note,act)=>'<div class="ccItem"><div><b>'+esc(text)+'</b><small>'+esc(note)+'</small></div>'+act+'</div>';
  const action=(k,label)=>'<button type="button" class="outline" data-check="'+k+'">'+label+'</button>';
  body.innerHTML=(layout?item(layout.slice(0,4)+'년 '+md(layout)+' · 요일 위치 확인','날짜와 요일 칸이 맞지 않아요. 하루 출석부에서 수업일을 확인해 주세요.',''):'')+list.map(({r,dates,reason},i)=>item(studentName(r)+' · '+subjects[r.sub],reason+' · '+dates.join(', '),action('r'+i,'수업 확인'))).join('')+
   shares.map((x,i)=>item(x.label+' · '+x.year+'년',shareNotice(x.status),x.rowId?action('s'+i,'달력 확인'):'')).join('')+
   (failed?item('공유 달력을 확인하지 못했어요.','연결 상태를 확인하고 다시 시도해 주세요.',action('retry','다시 확인')):'')+
   (shares.length?'<p>기존 링크는 발급 당시의 일정을 보여 줍니다. 새 링크를 발급하면 이전 링크는 꺼져요. 변경된 링크는 학부모님께 직접 전달해 주세요.</p>':'');
  body.onclick=e=>{
   const key=e.target.closest('[data-check]')?.dataset.check;
   if(!key||owner!==session())return;
   if(key==='retry')return refresh(true);
   const idx=Number(key.slice(1)),shared=key[0]==='s';
   const x=shared?shares[idx]:list[idx];
   const r=db.find(v=>v.id===(shared?x.rowId:x.r.id)&&allowSubject(v.sub)&&!v.withdrawn);
   if(r)openLessonCounts(r,shared?x.year+'-01-01':x.d);
   else refresh(true)
  }
 }
 function shareNotice(status){
  return status==='changed'?'수업일·휴원일·보강 일정이 달라졌어요. 확인 후 새 링크를 발급해 주세요.':
   status==='missing'?'기존 수강 등록을 찾지 못했어요. 공유 링크 관리에서 확인해 주세요.':
   status==='unavailable'?'일정을 비교하지 못했어요. 잠시 후 다시 확인해 주세요.':''
 }
 function accept(links){
  shares=links.filter(x=>shareNotice(x.status));failed=false;last=Date.now();paint()
 }
 function checkShares(force){
  if(typeof pcEdition==='function'&&pcEdition())return;
  // A mark-only edit or navigation need not reload shared calendars.
  const key=JSON.stringify([now(),bookStart(),db.map(r=>[r.id,r.studentKey,r.family,r.name,r.tag,r.sub,r.w,r.start,r.end,r.withdrawn]),
   campRows.map(r=>[r.studentKey,r.name,r.sub,r.camp.mode,r.camp.dates]),bookings.map(k=>[k.id,k.date]),schoolClosures,schoolHolidayOpenDays]);
  if(!force&&key===version&&Date.now()-last<300000)return;
  version=key;last=Date.now();
  clearTimeout(timer);const n=++serial,id=owner;
  timer=setTimeout(async()=>{
   if(n!==serial||id!==session())return;
   try{
    const {links}=await rpc('parentShareList',{check:true});
    if(n===serial&&id===session())accept(links)
   }catch{
    if(n===serial&&id===session()){failed=true;shares=[];paint()}
   }
  },force?0:300)
 }
 function refresh(force=false){
  const id=session();
  if(!id)return reset();
  if(owner!==id){reset();owner=id}
  const today=now();
  issues=scan(today);
  if(day.slice(0,7)!==today.slice(0,7))issues=issues.concat(scan(day));
  paint();checkShares(force)
 }
 if(typeof window!=='undefined')window.addEventListener('resize',checkLayout);
 return {refresh,reset,compare,shareNotice,checkLayout,layoutIssue}
})();
