'use strict';

// The original absence and the current booking are authoritative. Recent
// updates tell us who edited them, when, and which old slot was released.
function dailyUpdates(items){
 const roster=new Map((typeof allRows==='function'?allRows():db).filter(r=>selected(r)&&allowSubject(r.sub)).map(r=>[r.id,r]));
 const dateLabel=d=>(d.slice(0,4)===day.slice(0,4)?'':d.slice(0,4)+'년 ')+md(d);
 const slot=s=>dateLabel(s[0])+' '+fmt(s[1]);
 const editDate=e=>new Date(e.ts+32400000).toISOString().slice(0,10);
 const stamp=e=>{
  if(!e)return '';
  const d=editDate(e),time=new Date(e.ts+32400000).toISOString().slice(11,16);
  return '<small class="changeAuthor">'+(e.by==='director'?'원장님':'선생님')+' · '+(d===day?'':dateLabel(d)+' ')+time+' 수정</small>'
 };
 const entries=demo?[]:(account?.lessonUpdates||[]).filter(e=>roster.get(e.id)?.sub===e.sub);
 const relevant=e=>e.date===day||editDate(e)===day||e.previous?.[0]===day||e.next?.[0]===day;
 const key=(id,d)=>id+'/'+d;
 const reservations=new Map(bookings.filter(k=>roster.get(k.id)?.sub===k.sub).map(k=>[key(k.id,k.from),k]));
 const summaries=new Map(),incoming=new Map(),notices=[];
 const arrow='<span class="changeArrow" aria-hidden="true">→</span>';
 function push(r,e,status,body,tone=''){
  const html='<div class="changeItem"><div class="changeHead"><b>'+esc(studentName(r))+'</b><span>'+subjects[r.sub]+(r.camp?' · 특강 '+esc(campOf(r)?.title||''):'')+'</span><strong class="changeState '+tone+'">'+status+'</strong>'+stamp(e)+'</div>'+
    '<div class="changeLine">'+body+'</div></div>';
  notices.push({ts:e?.ts||0,html})
 }
 const absences=new Map();
 function absence(r,d){
  const k=key(r.id,d);
  if(!absences.has(k))absences.set(k,{r,d,history:[]});
  return absences.get(k)
 }
 for(const e of entries)if(e.kind==='absence')absence(roster.get(e.id),e.date).history.push(e);
 for(const item of items)if(!item.videoOnly&&['x','o','n'].includes(item.state))absence(item.r,day);
 for(const {r,d,history} of absences.values()){
  const k=key(r.id,d),state=r.marks[d],booking=reservations.get(k),e=history[0];
  const done=state==='o',waived=state==='n',absent=state==='x'||done||waived;
  if(waived){
   if(d===day)summaries.set(r.id,'<small class="changeSummary">보강 없음</small>');
   if(d===day||history.some(relevant))push(r,e,'보강 없음',dateLabel(d)+' 결석 · 보강 없음','neutral');
   continue
  }
  if(absent&&typeof splitStatus==='function'&&(booking?.split||r.makeupCredit?.[d])){
   const progress=splitStatus(r,d);
   const status=done?'보강 완료':'남은 보강 '+progress.left+'분';
   if(d===day)summaries.set(r.id,'<small class="changeSummary">'+status+'</small>');
   if(d===day||history.some(relevant))push(r,e,status,dateLabel(d)+' 결석'+splitLines(r,progress,true),done?'neutral':'reserved');
   continue
  }
  const target=booking&&[booking.date,booking.start];
  const old=e?.previous;
  if(absent&&!done&&!target&&r.camp&&!canCampMakeup(r,now())){
   const note=campOf(r)?.makeup==='none'?'보강 없음':'보강 기간 종료';
   if(d===day)summaries.set(r.id,'<small class="changeSummary">'+note+'</small>');
   if(d===day||history.some(relevant))push(r,e,'특강 결석',dateLabel(d)+' · '+note,'neutral');
   continue
  }
  if(absent&&d===day){
   const text=(done?'보강 완료':target?'보강':'보강 미정')+(target?' '+slot(target):'');
   summaries.set(r.id,'<small class="changeSummary'+(!target&&!done?' pendingMakeup':'')+'">'+text+'</small>')
  }
  if(absent&&target&&target[0]===day){
   if(e)incoming.set(k,'<div class="arrivalUpdate">'+stamp(e)+'</div>');
   // The makeup row already shows the original day and current time.
   continue
  }
  if(d!==day&&!history.some(relevant))continue;
  if(!absent){
   if(!e)continue;
   push(r,e,'결석 해제',dateLabel(d)+' · '+(state==='p'?'출석':'출결 미확인')+(old?' · 보강 예약 취소':''),'neutral');
   continue
  }
  const label=done?'보강 완료':target?(old?'보강 변경':'보강 예약'):old?'예약 취소':'보강 미정';
  const body='<span>'+dateLabel(d)+' 결석</span>'+arrow+(target?
   '<button type="button" class="changeLink" data-act="personal-makeup" data-id="'+r.id+'" data-day="'+target[0]+'" data-from="'+d+'" aria-label="'+esc(studentName(r))+' '+slot(target)+' 보강일 보기">'+slot(target)+' 보강</button>':
   done?'보강 완료':r.provisional?'수업 시간 확인 필요':old?'보강 날짜 미정':'보강 날짜가 정해지지 않았어요.');
  push(r,e,label,body,done?'neutral':target?'reserved':'waiting')
 }

 // Only show the latest result for a lesson, even after several corrections.
 const seen=new Set(),replaced=new Set();
 for(const e of entries){
  if(e.kind==='absence')continue;
  const r=roster.get(e.id);
  if(r.withdrawn)continue;
  const d=e.date,prev=e.previous,next=e.next;
  const id=e.id+'/'+d+'/'+(e.kind==='start'?'end':e.kind)+(e.kind==='time'&&e.repeat?'/weekly':'');
  const prefix=dateLabel(d)+(e.repeat?'부터 매주 '+week[wd(d)]+'요일':'');
  if(e.kind==='video'){
   const code=s=>e.id+'/'+s.join('/');
   const hidden=next&&replaced.has(code(next));
   if(prev)replaced.add(code(prev));
   if(hidden||!relevant(e))continue;
   const active=s=>rulesFor(r).some(a=>a.start===s[1]&&videoRuleActive(r,a,s[0]));
   if(next?!active(next):prev&&active(prev))continue;
   const when=s=>'<span>'+slot(s)+'</span>';
   const content=prev&&next?when(prev)+arrow+when(next):when(prev||next);
   push(r,e,next?prev?'개별 일정 변경':'개별 일정 배정':'개별 일정 취소',content+(e.repeat?' <span>· 매주</span>':''),next?'':'waiting');
   continue
  }
  if(seen.has(id))continue;
  seen.add(id);
  if(!relevant(e))continue;
  if(e.kind==='time'){
   if(!valid(r,d)||(e.repeat?regular(r,d):at(r,d))!==next[1])continue;
   push(r,e,'등원 시간 변경','<span>'+prefix+'</span><span>'+fmt(prev[1])+'</span>'+arrow+'<b>'+fmt(next[1])+'</b>')
  }else if(e.kind==='length'&&r.duration===next[1]){
   push(r,e,'수업 길이 변경',dateLabel(d)+'부터 '+prev[1]+'분 '+arrow+next[1]+'분')
  }else if(e.kind==='start'&&valid(r,d)){
   push(r,e,'수업 추가',prefix+' '+fmt(regular(r,d)))
  }else if(e.kind==='end'&&r.end===d){
   push(r,e,'수업 종료',prefix+' '+fmt(prev[1])+' 수업 없음','neutral')
  }else if(e.kind==='videoAbsence'&&rulesFor(r).some(a=>videoRuleActive(r,a,d))){
   const active=r.videoMarks?.[d]==='x';
   push(r,e,active?'개별 일정 결석':'개별 일정 결석 해제',dateLabel(d)+' 개별 일정','neutral')
  }
 }
 for(const item of items){
  const {r,videoOnly,state}=item;
  if(videoOnly){
   if(state==='x'&&!seen.has(r.id+'/'+day+'/videoAbsence'))push(r,null,'개별 일정 결석',dateLabel(day)+' '+fmt(item.time)+' 개별 일정','neutral');
  }else if(day in r.special&&at(r,day)!==regular(r,day)&&!seen.has(r.id+'/'+day+'/time')){
   push(r,null,'등원 시간 변경','<span>'+dateLabel(day)+'</span><span>'+fmt(regular(r,day))+'</span>'+arrow+'<b>'+fmt(at(r,day))+'</b>')
  }
 }
 if(!demo)for(const info of account?.camps||[]){
  if(!selected(info)||!allowSubject(info.sub))continue;
  for(const event of info.changes)if(editDate(event)===day){
   const time=new Date(event.ts+32400000).toISOString().slice(11,16);
   notices.push({ts:event.ts,html:'<div class="changeItem"><div class="changeHead"><b>'+esc(info.title)+'</b><span>'+subjects[info.sub]+' 특강</span><small class="changeAuthor">'+esc(event.by)+' · '+time+' 수정</small></div><div class="changeLine">'+esc(event.message)+'</div></div>'})
  }
 }
 const rows=notices.sort((a,b)=>b.ts-a.ts).map(x=>x.html);
 const panel=rows.length?'<section class="changeBoard" aria-label="수업 변경 안내"><div class="changeTitle"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 10a9 9 0 1 1 1 7M3 4v6h6M12 7v5l3 2"/></svg>수업 변경 안내 <span>'+rows.length+'건</span></div>'+
  rows.slice(0,3).join('')+(rows.length>3?'<details class="changeMore"><summary><span>나머지 '+(rows.length-3)+'건 보기</span><span>나머지 접기</span></summary>'+rows.slice(3).join('')+'</details>':'')+'</section>':'';
 return {panel,summaries,incoming}
}
