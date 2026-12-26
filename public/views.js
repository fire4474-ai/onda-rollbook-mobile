'use strict';
let selectedSub=-1,studentSearch='',calendarChoice='';
const selected=r=>selectedSub===-1||r.sub===selectedSub;
const visibleRows=d=>rows(d).filter(selected);
function filterUI(){
 $('#courseTabs').innerHTML=['전체',...subjects].map((name,i)=>i===0&&(isTeacher()||weeklyMode)||i>0&&!allowSubject(i-1)?'':'<button type="button" data-course="'+(i-1)+'" aria-pressed="'+(i-1===selectedSub)+'">'+name+'</button>').join('');
 $('#directorDashboard').hidden=account?.role!=='director'||demo;
 $('#campBtn').hidden=$('#directorDashboard').hidden||!featureOn('camp');
 $('#videoTimetableBtn').hidden=$('#directorDashboard').hidden||!featureOn('video');
 if($('#teacherCampBtn'))$('#teacherCampBtn').hidden=!isTeacher()||demo||!featureOn('camp');
 $('#teacherVideoTimetableBtn').hidden=!isTeacher()||!allowSubject(0)||!featureOn('video');
 $('#closureBtn').hidden=!account;
 $('#scheduleStudentSearch').hidden=!account||demo;
 if($('#openRooms'))$('#openRooms').hidden=!account||demo;
 if(typeof classrooms!=='undefined')classrooms.refreshNeed();
 drawTeacherTasks();
 if(typeof todayBoard!=='undefined')todayBoard.draw();
 $('#studentBox').hidden=!monthly;
 $('#makeupSlots').hidden=!monthly||!account||demo;
 $('#allocation').hidden=!monthly||account?.role!=='director'||demo;
 $('#findStudent').value=studentSearch;
 if(typeof monthCalendar!=='undefined')monthCalendar.sync();
 if(typeof lessonAudit!=='undefined')lessonAudit.refresh();

 $('#bring').hidden=!account?.host||demo||selectedSub>0||!allowSubject(0)||!!(typeof savedSource==='function'&&savedSource());
 if(!account?.host||demo||selectedSub>0)$('#reviewtimes').hidden=true;
 if(isTeacher())$('#sourcehint').textContent='담당 과목만 표시됩니다.';
 else if(selectedSub>0)$('#sourcehint').textContent='선택한 과목의 출결과 알림만 보여요.';
}
function initViews(){
 $('#courseTabs').onclick=e=>{
 const btn=e.target.closest('[data-course]');if(!btn)return;
 selectedSub=+btn.dataset.course;viewTime=null;
 if(typeof lessonAudit!=='undefined')lessonAudit.followCourse();
 render()
 };
 monthCalendar.init();
 $('#directoryBtn').onclick=()=>studentDirectory();
 modal.addEventListener('cancel',e=>{
  if(!$('#identityCheck')||!$('#returnDirectory'))return;
  e.preventDefault();if(!saving)$('#returnDirectory').click()
 });
 $('#scheduleStudentSearch').onclick=()=>studentDirectory('',true);
 $('#enrollmentBtn').onclick=()=>enrollmentBoard();
 $('#makeupSlots').onclick=()=>makeupCalendar();
 $('#allocation').onclick=()=>allocationView();
 $('#memoBtn').onclick=()=>memoHome();
 $('#closureBtn').onclick=()=>openLessonClosures(+day.slice(0,4))
}
function monthView(){return monthCalendar.view()}
function personalCalendar(student,studentId,onlySub){
 const roster=typeof allRows==='function'?allRows():db;
 const name=studentName(student),ids=new Set(roster.filter(r=>registrationKey(r)===studentId&&(onlySub===undefined||r.sub===onlySub)).map(r=>r.id));
 const courses=[...new Set(roster.filter(x=>ids.has(x.id)&&allowSubject(x.sub)).map(x=>x.sub))];
 const f=first(day),m=f.slice(0,7),offset=(wd(f)+6)%7;
 let events=[],scheduled=0,campCount=0,videoDays=0,present=0,absent=0,recovered=0,waived=0,planned=0;
 for(let d=f;d.startsWith(m);d=shift(d,1)){
 const closed=new Set(courses.filter(sub=>closedForLesson(sub,d)));
 const regulars=attendanceOn(d).filter(o=>ids.has(o.r.id)&&(!closed.has(o.r.sub)||o.state)).map(({r,videoOnly,time,state,slots})=>{
 const s=state||'';
 if(!closed.has(r.sub)){
  if(videoOnly)videoDays++;else if(r.camp)campCount++;else scheduled++
 }
 if(s==='p')present++;if(['x','o','n'].includes(s))absent++;if(s==='o')recovered++;if(s==='n')waived++;
 const status=s==='p'?'○ 출석':s==='x'?'× 결석':s==='o'?'⊗ 보강 완료':s==='n'?'⊘ 보강 없음':'□ 수업';
 return {sub:r.sub,start:time,kind:videoOnly?'video':'regular',text:r.camp?'특강 '+(campOf(r)?.title||'')+' '+status:videoOnly?'개별 일정'+(s?' '+status:''):status,s,id:r.id,
  unknown:!videoOnly&&r.provisional,videoTimes:[...(slots.get(videoEnrollmentKey(r))?.keys()||[])].sort((a,b)=>a-b)}
 });
 const extra=bookings.filter(k=>k.date===d&&selected(k)&&ids.has(k.id)).map(k=>{
 const done=k.split?.done??(roster.find(r=>r.id===k.id)?.marks[k.from]==='o');if(!done)planned++;
 return {sub:k.sub,id:k.id,start:k.start,kind:'makeup',text:(k.split?k.length+'분 ':'')+(done?'보강 완료':'보강 예약'),s:'b',from:k.from}
 });
 const a=[...regulars,...extra].sort((a,b)=>a.start-b.start);
 const holiday=closed.size===0?'':closed.size===courses.length?'휴원':[...closed].map(s=>subjects[s]+' 휴원').join(' · ');
 events.push({d,a,holiday})
 }
 const start='<div class="calGrid">'+[...'월화수목금토일'].map(w=>'<b>'+w+'</b>').join('')+'<div class="padCells" aria-hidden="true"></div>'.repeat(offset);
 const cells=events.map(({d,a,holiday})=>{
  const main=a.find(e=>e.kind==='regular')||a.find(e=>e.kind==='video')||a[0];
  const nav=e=>' data-act="'+(e?e.kind==='makeup'?'personal-makeup':e.kind==='video'?'personal-video':'personal-regular':'open')+'" data-day="'+d+'"'+(e?' data-id="'+e.id+'"':'')+(e?.from?' data-from="'+e.from+'"':'');
  return '<div class="calCell '+(d===now()?'thisDay':'')+'"><button type="button" class="calDay"'+nav(main)+' aria-label="'+esc(md(d)+' 출석부 열기')+'">'+ +d.slice(-2)+'</button>'+
   (holiday?'<span class="calHoliday">'+esc(holiday)+'</span>':'')+
   a.map(e=>{
    const videos=e.videoTimes?.map(clock).join(' · ');
    const time=e.kind==='video'?videos:(e.unknown?'시간 확인':clock(e.start))+(videos?' · 개별 일정 '+videos:'');
    return '<button type="button" class="calEvent status'+e.s+'"'+nav(e)+' aria-label="'+esc(md(d)+' '+subjects[e.sub]+' '+e.text+' '+time)+'"><b>'+subjects[e.sub]+'</b> '+esc(e.text)+'<small>'+time+(e.from?' · '+md(e.from)+' 결석분':'')+'</small></button>'
   }).join('')+'</div>'
 }).join('');
 return '<section class="paper personal"><div class="top"><h2>'+esc(name)+' <span>'+String(+day.slice(5,7))+'월 · '+(onlySub!==undefined?esc(subjects[onlySub]):selectedSub===-1?'전체 과목':subjects[selectedSub])+'</span></h2><button type="button" class="outline" data-act="lesson-counts" data-id="'+student.id+'">'+(student.camp?'특강 출결 보기':'수업 횟수 확인')+'</button></div><div class="calSummary"><span>정규 '+scheduled+'회</span>'+(campCount?'<span>특강 '+campCount+'회</span>':'')+(videoDays?'<span>개별 일정만 '+videoDays+'회</span>':'')+'<span class="green">출석 '+present+'</span><span class="red">결석 '+absent+'</span><span class="blue">결석 중 보강 완료 '+recovered+'</span>'+(waived?'<span>보강 없음 '+waived+'</span>':'')+'<span>이달 보강 예정 '+planned+'</span></div>'+start+cells+'</div><div class="calHint">수업을 누르면 해당 과목의 출석 줄로 바로 이동해요. 보강은 예약한 날짜와 시간의 보강 줄로 이동해요.</div></section>'
}

function enrollmentSlots(roster,s){
 const assigned=roster.filter(r=>!r.unknown).sort((a,b)=>a.start-b.start||a.name.localeCompare(b.name,'ko'));
 const validStarts=new Set(assigned.map(r=>r.start));
 const possibleEnd=s.close-s.duration;
 for(let t=s.open;t<=possibleEnd;t+=30)validStarts.add(t);
 // A start at the end of an irregularly timed lesson can expose a usable opening.
 for(const r of assigned)if(r.start+r.length>=s.open&&r.start+r.length<=possibleEnd)validStarts.add(r.start+r.length);
 return [...validStarts].sort((a,b)=>a-b).map(t=>{
  const end=t+s.duration;
  const overlap=assigned.filter(r=>t<r.start+r.length&&end>r.start);
  const fits=t>=s.open&&end<=s.close;
  const busy=peak(overlap,t,end);
  const free=!s.limit||!fits||roster.some(r=>r.unknown)?null:s.limit-busy;
  return {t,end,overlap,free,fits,busy}
 })
}
function allocationView(){
 if(account?.role!=='director'||demo||!monthly)return;
 let sub=selectedSub<0?subjects.findIndex((_,i)=>allowSubject(i)):selectedSub,d=day;
 show('신규 등록 가능 시간 · '+ +day.slice(5,7)+'월',
  '<div class="allocationInputs"><div><label for="allocSubject">과목</label><select id="allocSubject">'+subjects.map((x,i)=>!allowSubject(i)?'':'<option value="'+i+'">'+x+'</option>').join('')+'</select></div><div><label for="allocDate">요일 · 날짜</label><select id="allocDate"></select></div></div><div id="allocResult"></div>');
 $('#allocSubject').value=sub;
 const start=first(day),choices=[];
 for(let x=start;x.slice(0,7)===day.slice(0,7);x=shift(x,1))choices.push(x);
 $('#allocDate').innerHTML=choices.map(x=>'<option value="'+x+'">'+week[wd(x)]+'요일 · '+md(x)+'</option>').join('');
 $('#allocDate').value=d;
 function draw(){
  sub=+$('#allocSubject').value;d=$('#allocDate').value;
  const s=settings[sub];
  const roster=rows(d).filter(r=>r.sub===sub&&!r.once).map(r=>({name:r.name,start:regular(r,d),length:duration(r),unknown:r.provisional||!Number.isFinite(regular(r,d))}));
  const unknown=roster.filter(r=>r.unknown);
  const slots=enrollmentSlots(roster,s);
  $('#allocResult').innerHTML='<div class="allocationInfo"><b>'+ (s.limit?'동시 정원 '+s.limit+'명':'정원 설정 없음')+' · 정규 등록 '+roster.length+'건</b><small>새 수업 '+s.duration+'분 기준 · 결석, 당일 시간 변경, 보강 제외</small><small>표시된 시간대는 서로 겹칠 수 있어요. 추가 가능 인원을 더해 합계로 보지 마세요.</small><button class="softlink" type="button" id="allocSetup">과목별 정원 설정</button></div>'+
  (unknown.length?'<p class="allocWarn">시간 확인 필요 · '+unknown.map(r=>esc(studentName(r))).join(', ')+'<br>확인 전에는 추가 가능 인원을 표시하지 않아요.</p>':'')+
  '<div class="allocList">'+slots.map(x=>'<div class="allocSlot"><div class="spread"><b>'+clock(x.t)+'–'+(x.end<=1440?clock(x.end):'다음 날 '+clock(x.end-1440))+'</b><strong class="'+(x.free>0?'openSeats':x.free!=null?'filledSeats':'')+'">'+(x.free===null?(!x.fits?'운영 시간 외':unknown.length?'시간 확인 필요':'정원 미설정'):x.free>0?x.free+'명 추가 가능':x.free===0?'만석':(-x.free)+'명 초과')+'</strong></div><div class="allocNames">'+(x.overlap.length?x.overlap.map(r=>'<span>'+esc(studentName(r))+' <small>'+clock(r.start)+'–'+clock(r.start+r.length)+'</small></span>').join(''):'<small>등록 학생 없음</small>')+'</div></div>').join('')+'</div>';
  $('#allocSetup').onclick=()=>roomSetting(sub);
 }
 $('#allocDate').onchange=$('#allocSubject').onchange=draw;draw()
}

function makeupOpenings(slots,s,earliest,uncertain){
 if(!s.limit||uncertain)return [];
 const starts=new Set();
 for(let t=s.open;t+s.duration<=s.close;t+=30)starts.add(t);
 for(const k of slots)starts.add(k.start+k.length);
 return [...starts].filter(t=>t>=Math.max(s.open,earliest)&&t+s.duration<=s.close)
 .sort((a,b)=>a-b).map(t=>({t,free:s.limit-peak(slots,t,t+s.duration)})).filter(x=>x.free>0)
}
function makeupCalendar(){
 if(!monthly||!account||demo)return;
 const course=subjects.map((name,i)=>({name,i})).filter(x=>allowSubject(x.i));
 if(!course.length)return;
 const start=first(day),choices=[];
 for(let d=start;d.slice(0,7)===day.slice(0,7);d=shift(d,1))choices.push(d);
 show('보강 가능 시간 · '+ +day.slice(5,7)+'월',
 '<div class="allocationInputs"><div><label for="mkSubject">과목</label><select id="mkSubject">'+course.map(x=>'<option value="'+x.i+'">'+x.name+'</option>').join('')+'</select></div><div><label for="mkDate">날짜</label><select id="mkDate">'+choices.map(d=>'<option value="'+d+'">'+md(d)+(d===now()?' · 오늘':'')+'</option>').join('')+'</select></div></div><div id="mkResults"></div><div id="mkStudents" aria-live="polite"></div>');
 $('#mkSubject').value=course.some(x=>x.i===selectedSub)?selectedSub:course[0].i;
 $('#mkDate').value=choices.includes(now())&&day<now()?now():day;
 function draw(){
  const sub=+$('#mkSubject').value,d=$('#mkDate').value,s=settings[sub],host=$('#mkResults');
  $('#mkStudents').innerHTML='';
  if(!allowSubject(sub)||!choices.includes(d))return;
  if(d<now()){host.innerHTML='<p>지난 날짜예요. 오늘 이후 날짜를 선택해 주세요.</p>';return}
  const earliest=d===now()?koreanMinutes():0;
  const uncertain=rows(d).some(r=>r.provisional&&(r.unknown||r.sub===sub)&&!['x','o','n'].includes(r.marks[d]));
  const options=makeupOpenings(slotsFor(sub,d),s,earliest,uncertain);
  host.innerHTML=s.limit?'<p>'+s.duration+'분 보강 기준이에요. 학생을 고르면 실제 수업 시간과 겹치는 일정을 다시 확인해요.</p>'+
   (uncertain?'<p>시간이 미확정된 수업이 있어요. 수업 시간을 확인한 뒤 빈자리를 안내해요.</p>':options.length?'<div class="makeupOpenings">'+options.map(x=>'<button type="button" class="outline" data-mktime="'+x.t+'"><b>'+fmt(x.t)+'</b> · '+x.free+'자리</button>').join('')+'</div>':'<p>이 날짜에는 표시할 수 있는 빈자리가 없어요.</p>'):
   '<p>정원 제한이 없는 과목이에요. 학생을 고르고 보강 시간을 정하세요.</p><button type="button" class="outline" id="mkAny">보강 예약</button>';
  host.querySelectorAll('[data-mktime]').forEach(b=>b.onclick=()=>{host.querySelectorAll('[data-mktime]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));students(+b.dataset.mktime)});
  if(!s.limit)$('#mkAny').onclick=()=>students(null);
  function students(t){
   const available=pending().filter(({r,d:from})=>r.sub===sub&&!r.provisional&&freeMakeup(r,from,d)>0)
   .filter(({r,d:from})=>t===null||!bookingIssue(r,from,d,t,freeMakeup(r,from,d),true));
   const out=$('#mkStudents');
   out.innerHTML='<h3>'+(t===null?'보강할 학생':fmt(t)+' 보강할 학생')+'</h3>'+
    (available.length?available.map(({r,d:from},i)=>'<div class="attending"><div><b>'+esc(studentName(r))+'</b><small>'+md(from)+' 결석 · '+freeMakeup(r,from,d)+'분</small></div><button type="button" class="outline" data-mkstudent="'+i+'">보강 예약</button></div>').join(''):'<p>이 시간에 예약할 수 있는 미예약 보강이 없어요. 결석 기록이나 다른 시간을 확인해 주세요.</p>');
   out.querySelectorAll('[data-mkstudent]').forEach(b=>b.onclick=()=>{
    const item=available[+b.dataset.mkstudent], suggested=t??Math.max(earliest,s.open);
    if(t===null&&suggested+freeMakeup(item.r,item.d,d)>s.close)return toast('운영 시간이 끝났어요. 다른 날짜를 선택해 주세요.');
    reserve(item.r,item.d,suggested,d)
   });
  }
 }
 $('#mkDate').onchange=$('#mkSubject').onchange=draw;draw()
}

const regularEnrollment=r=>!r.once&&!r.withdrawn&&(!r.end||r.end>now());
const realDirector=()=>account?.role==='director'&&!demo;
function registrationKey(r){
 if(r.camp&&!r.studentKey){
  const source=db.find(x=>!x.once&&x.sub===r.sub&&sameLearner(x,r));
  if(source)return registrationKey(source);
  return 'camp:'+JSON.stringify([r.name,r.tag||'',r.sub])
 }
 return r.studentKey||('unlinked:'+r.sub+':'+anchor(r)+':'+r.name)}
function rosterSearchKey(value){return String(value).normalize('NFKC').replace(/\s+/g,'').toLocaleLowerCase('ko')}
function rosterNameMatches(r,q){return rosterSearchKey(studentName(r)).includes(rosterSearchKey(q))}
function studentGroups(query,exact=false,includeOnce=false,scope=()=>true){

 const groups=new Map();
 for(const r of db){
  if(!scope(r))continue;
  if(!regularEnrollment(r)&&!(includeOnce&&r.once&&!r.withdrawn&&(!r.end||r.end>now())))continue;
  const key=registrationKey(r);
  if(!groups.has(key))groups.set(key,{rows:[]});
  groups.get(key).rows.push(r)
 }
 return [...groups.values()].filter(g=>g.rows.some(r=>exact?r.name===query:rosterNameMatches(r,query)))
 .sort((a,b)=>a.rows[0].name.localeCompare(b.rows[0].name,'ko'))
}
function groupDetail(rows){
 return [...new Set(rows.map(r=>r.sub))].map(sub=>{
  const schedule=rows.filter(r=>r.sub===sub).sort((a,b)=>weekOrder.indexOf(a.w)-weekOrder.indexOf(b.w));
  return subjects[sub]+' '+[...new Set(schedule.map(r=>week[r.w]+(r.provisional?'':clock(regular(r,nextDay(r.start>now()?r.start:now(),r.w))))))].join(' · ')
 }).join(' / ')
}
// Compare only the regular registrations of an exact name, never the entire search result.
function directoryDecisions(groups,fromSchedule){
 const sections=new Map(),actions=[];
 if(!realDirector())return {sections,actions};
 const distinct=new Set((account.separateStudents||[]).map(p=>p.slice().sort().join('/')));
 const byName=new Map();
 for(const g of groups){
  const rows=g.rows.filter(r=>!r.camp&&regularEnrollment(r)&&allowSubject(r.sub));
  for(const name of new Set(rows.map(r=>r.name))){
   if(!byName.has(name))byName.set(name,[]);
   byName.get(name).push({g,rows,r:rows.find(r=>r.name===name)})
  }
 }
 for(const [name,entries] of byName){
  if(entries.length<2)continue;
  const link=[],separate=[],reset=[];
  for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
   const a=entries[i],b=entries[j],pair=[i,j];
   if(a.r.studentKey&&b.r.studentKey&&distinct.has([a.r.studentKey,b.r.studentKey].sort().join('/'))){
    if(!fromSchedule)reset.push(pair);
    continue
   }
   separate.push(pair);
   if(!a.rows.some(x=>b.rows.some(y=>x.sub===y.sub)))link.push(pair)
  }
  if(!separate.length&&!reset.length)continue;
  function button(kind,pairs,label){
   if(!pairs.length)return '';
   const id=actions.push({name,entries,pairs,kind,rev:account.rev})-1;
   return '<button type="button" class="'+(kind==='link'?'identityLink':'outline')+'" data-identity="'+id+'" aria-label="'+esc(name)+' '+label+'">'+label+'</button>'
  }
  const prompt=separate.length?'<b>'+esc(name)+' · '+(entries.length>2?'확인할 두 등록을 선택해 주세요.':link.length?'같은 학생인가요?':'같은 과목을 듣는 두 학생인가요?')+'</b>':'';
  const main=button('link',link,'같은 학생으로 연결')+button('separate',separate,'동명이인으로 구분');
  const html='<section class="identityReview">'+prompt+(main?'<div class="identityActions">'+main+'</div>':'')+button('unseparate',reset,'동명이인 구분 해제')+'</section>';
  const last=entries.at(-1).g;
  sections.set(last,(sections.get(last)||'')+html)
 }
 return {sections,actions}
}

function studentDirectory(savedQuery='',fromSchedule=false,focus=true){
 const canSearch=()=>!demo&&(account?.role==='director'||fromSchedule&&isTeacher());
 if(!canSearch())return;
 show(fromSchedule?'학생 찾기':'학생별 수강 관리','<label for="directorySearch">학생 이름</label><input id="directorySearch" type="search" maxlength="20" placeholder="학생 이름을 입력하세요" autocomplete="off"><div id="directoryResults" aria-live="polite"></div>');
 const input=$('#directorySearch');
 input.value=savedQuery;
 function draw(){
  const q=input.value.trim(),out=$('#directoryResults');
  if(!q){out.innerHTML=fromSchedule?'<p>이름을 입력하면 수업 시간과 출석 기록을 찾을 수 있어요.</p>':'<p>학생의 수강 과목을 확인하거나 수정·삭제할 수 있어요.</p>';return}
  const groups=canSearch()?studentGroups(q,false,fromSchedule,r=>allowSubject(r.sub)):[];
  if(fromSchedule&&canSearch()&&typeof campRows!=='undefined'){
   for(const r of campRows){
    if(!allowSubject(r.sub)||!rosterNameMatches(r,q)||!r.camp.dates.some(d=>d>=now()&&valid(r,d)))continue;
    const g=groups.find(x=>registrationKey(x.rows[0])===registrationKey(r));
    if(g)g.rows.push(r);else groups.push({rows:[r]})
   }
  }
  if(!groups.length){out.innerHTML='<p>현재 수강 중인 학생을 찾지 못했어요.</p>';return}
  const {sections,actions}=directoryDecisions(groups,fromSchedule);
  const names=new Map(),targets=[];
  for(const g of groups)for(const name of new Set(g.rows.map(r=>r.name)))names.set(name,(names.get(name)||0)+1);
  out.innerHTML=groups.map(g=>{
   const row=g.rows.find(r=>rosterNameMatches(r,q))||g.rows[0],name=row.name;
   const duplicates=names.get(name)>1;
   const specials=g.rows.filter(r=>r.camp).map(r=>{
    const d=r.camp.dates.find(dt=>dt>=now()&&valid(r,dt));
    if(!d)return '';
    const i=targets.push({r,d})-1;
    return '<button type="button" class="subject s'+r.sub+'" data-dircourse="'+i+'">특강 · '+esc(campOf(r)?.title||subjects[r.sub])+' '+md(d)+' '+clock(at(r,d))+'</button>'
   }).join('');
   const buttons=[...new Set(g.rows.filter(r=>!r.camp).map(r=>r.sub))].sort((a,b)=>a-b).map(sub=>{
    const options=g.rows.filter(r=>!r.camp&&r.sub===sub).map(r=>{
     let d=nextDay(r.start>now()?r.start:now(),r.w);
     while(valid(r,d)&&typeof temporaryLesson==='function'&&temporaryLesson(r,d)?.mode==='skip')d=shift(d,7);
     return {r,d}
    }).filter(({r,d})=>valid(r,d)).sort((a,b)=>a.d.localeCompare(b.d));
    const target=options[0]||{r:g.rows.find(r=>!r.camp&&r.sub===sub)};
    const i=targets.push(target)-1;
    const course=options.length?'<button class="subject s'+sub+'" type="button" data-dircourse="'+i+'">'+subjects[sub]+'</button>':'<span class="subject s'+sub+'">'+subjects[sub]+'</span>';
    return fromSchedule||!realDirector()?course:'<div class="coursePair">'+course+'<button type="button" data-correct-course="'+i+'" aria-label="'+esc(studentName(row))+' '+subjects[sub]+' 수강 과목 수정·삭제">수정·삭제</button></div>'
   }).join('');
   return '<div class="directoryRow"><div><b>'+esc(studentName(row))+'</b>'+(duplicates?'<small>'+esc(groupDetail(g.rows))+'</small>':'')+'</div><div class="directoryCourses">'+buttons+specials+'</div></div>'+(sections.get(g)||'')
  }).join('');
  if(actions.length)out.querySelectorAll('[data-identity]').forEach(btn=>{
   btn.onclick=()=>linkStudentGroups(q,fromSchedule,actions[+btn.dataset.identity])
  });
  if(!fromSchedule&&realDirector())out.querySelectorAll('[data-correct-course]').forEach(btn=>btn.onclick=()=>{
   const choice=targets[+btn.dataset.correctCourse];
   if(choice&&realDirector())enrollmentEditor(choice.r,()=>studentDirectory(q))
  });
  out.querySelectorAll('[data-dircourse]').forEach(btn=>btn.onclick=()=>{
   const current=targets[+btn.dataset.dircourse];
   if(!current||!canSearch()||!allowSubject(current.r.sub))return;
   const {r,d}=current;
   modal.close();selectedSub=r.sub;studentSearch='';
   if(r.camp)return openPersonalAttendance(r.id,d);
   if(fromSchedule){
    // A standalone video can come before the next classroom appointment.
    const start=now(),until=d<shift(start,7)?d:shift(start,7);
    for(let dt=start;dt<until;dt=shift(dt,1)){
     const video=attendanceOn(dt).find(o=>o.videoOnly&&registrationKey(o.r)===registrationKey(r));
     if(video)return openPersonalAttendance(video.r.id,dt,'',true)
    }
   }
   day=d;globalThis.weeklyMode=false;monthly=false;viewTime=at(r,d);
   render();const line=$('#r'+r.id);line?.classList.add('flash');line?.scrollIntoView({block:'nearest',behavior:'smooth'})
  });
 }
 input.oninput=draw;draw();
 if(focus)input.focus();else modal.scrollTop=0
}
function linkStudentGroups(q,fromSchedule,action){
 if(!realDirector()||!action||saving)return;
 const {name,entries,pairs,kind,rev}=action;
 const back=()=>studentDirectory(q,fromSchedule,false);
 if(account.rev!==rev){back();toast('명단이 바뀌었어요. 다시 확인해 주세요.');return}
 const linking=kind==='link',reset=kind==='unseparate';
 const title=linking?'같은 학생으로 연결':reset?'동명이인 구분 해제':'동명이인으로 구분';
 const notice=linking?'한 학생의 수강 과목으로 모아 보여요. 출결과 보강은 과목별로 유지됩니다.':
  reset?'두 등록에 대한 확인 안내를 다시 표시합니다. 두 학생을 자동으로 연결하지 않습니다.':
  '학생을 따로 유지하고 이 두 등록에 대한 확인 안내와 서로 간의 시간 겹침 알림을 끕니다.';
 const check=linking?'두 등록이 같은 학생임을 확인했어요.':reset?'두 등록을 다시 확인할게요.':'이름이 같은 서로 다른 학생입니다.';
 const msg=linking?'같은 학생의 수강 과목을 연결했어요.':reset?'동명이인 구분을 해제했어요.':'서로 다른 학생으로 구분했어요.';
 const fixed=entries.length===2;
 const option=i=>'<option value="'+i+'">'+esc(studentName(entries[i].r)+' · '+groupDetail(entries[i].rows))+'</option>';
 const placeholder='<option value="">선택하세요</option>';
 const choices=fixed?'':'<label for="linkA">첫 번째 등록</label><select id="linkA" required>'+placeholder+
  entries.map((_,i)=>pairs.some(pair=>pair.includes(i))?option(i):'').join('')+'</select>'+
  '<label for="linkB">두 번째 등록</label><select id="linkB" required disabled>'+placeholder+'</select>';
 const selected=()=>{
  if(fixed)return pairs[0];
  const a=$('#linkA').value,b=$('#linkB').value;
  if(a===''||b===''||a===b||!pairs.some(p=>p.includes(+a)&&p.includes(+b)))return;
  return [+a,+b]
 };
 show(title,choices+'<div id="identitySummary" aria-live="polite"></div><p>'+notice+'</p>'+
  '<label class="choice"><input type="checkbox" id="identityCheck" required> '+check+'</label>'+
  '<button type="button" class="softlink" id="returnDirectory">검색으로 돌아가기</button>',async()=>{
   const pair=selected();
   if(!realDirector()||saving||!pair||!$('#identityCheck').checked)return;
   if(rev!==account.rev){back();toast('명단이 바뀌었어요. 다시 확인해 주세요.');return}
   const [x,y]=pair.map(i=>entries[i].r);
   if(await changeStudent(x,{kind,other:y.id},rev,msg))back()
  },linking?'과목 연결':reset?'구분 해제':'동명이인으로 저장');
 const checkbox=$('#identityCheck'),save=$('#modal button[type="submit"]');
 function preview(){
  const pair=selected();
  checkbox.checked=false;checkbox.disabled=!pair;save.disabled=true;error('');
  const out=$('#identitySummary');
  out.innerHTML=pair?pair.map(i=>'<div><b>'+esc(studentName(entries[i].r))+'</b><span>'+esc(groupDetail(entries[i].rows))+'</span></div>').join(''):'';
  if(linking&&pair){
   const dates=pair.flatMap(i=>entries[i].rows).map(r=>subjects[r.sub]+' 매월 '+(r.countDay||1)+'일');
   out.innerHTML+='<p>과목별 기준일을 그대로 유지합니다.<br>'+esc([...new Set(dates)].join(' · '))+'</p>'
  }
 }
 if(!fixed){
  const a=$('#linkA'),b=$('#linkB');
  a.onchange=()=>{
   const available=a.value===''?[]:pairs.filter(p=>p.includes(+a.value)).map(p=>p.find(i=>i!==+a.value));
   b.innerHTML=placeholder+available.map(option).join('');
   b.disabled=!available.length;preview()
  };
  b.onchange=preview
 }
 checkbox.onchange=()=>{save.disabled=!checkbox.checked||!selected()};
 $('#returnDirectory').onclick=back;
 preview();modal.scrollTop=0;
 (fixed?checkbox:$('#linkA')).focus({preventScroll:true})
}

function enrollmentBoard(){
 if(!realDirector())return;
 const kinds={new:'신규 입학',add:'과목 추가',drop:'과목 퇴원',exit:'전체 퇴원',review:'퇴원 구분 확인 필요'};
 show('등록·퇴원 전광판','<p>전 과목의 변경을 함께 봐요. 이 기능을 적용한 뒤 처리한 내용부터 표시됩니다.</p><label for="boardMonth">조회 월</label><input id="boardMonth" type="month"><div id="boardItems" aria-live="polite"></div>');
 const month=$('#boardMonth');month.value=now().slice(0,7);
 function draw(){
  if(!realDirector())return;
  const rows=(account.enrollmentEvents||[]).filter(x=>x.day.slice(0,7)===month.value).slice().reverse().sort((a,b)=>b.day.localeCompare(a.day));
  const counts=Object.keys(kinds).filter(k=>k!=='review'||rows.some(x=>x.kind===k)).map(k=>'<span><small>'+kinds[k]+'</small><b>'+rows.filter(x=>x.kind===k).length+'건</b></span>').join('');
  $('#boardItems').innerHTML='<div class="enrollmentCounts">'+counts+'</div>'+
  (rows.length?'<div class="enrollmentRows">'+rows.map(x=>'<div class="directoryRow"><div><small>'+md(x.day)+'</small><b>'+esc(studentName(x))+'</b></div><div class="directoryCourses"><span class="subject s'+x.sub+'">'+subjects[x.sub]+'</span><span>'+kinds[x.kind]+'</span><small>현재 수강 · '+(x.current===null?'확인 필요':x.current?.length?x.current.map(i=>subjects[i]).join(' · '):'없음')+'</small></div></div>').join('')+'</div>':'<p>이 달에 기록된 등록·퇴원 변경이 없어요.</p>')+
  (rows.some(x=>x.kind==='review')?'<p>같은 이름의 다른 등록이 연결되지 않아 전체 퇴원 여부를 구분하지 못한 건은 합계에서 따로 보여요.</p>':'');
 }
 month.onchange=draw;draw()
}

function drawTeacherTasks(){
 const panel=$('#teacherDashboard'),out=$('#teacherTasks'),visible=isTeacher();
 panel.hidden=!visible;
 if(!visible){out.textContent='';panel.open=false;return}
 const today=now(),roster=new Map(db.map(r=>[r.id,r]));
 const next=(r,earliest)=>{
  const when=nextDay(r.start>earliest?r.start:earliest,r.w);
  return valid(r,when)?when:''
 };
 const welcome=(account.welcomeTasks||[]).filter(x=>x.until>today&&allowSubject(x.sub)).flatMap(x=>{
  const rs=x.ids.map(i=>roster.get(i)).filter(r=>r&&r.sub===x.sub&&regularEnrollment(r));
  if(!rs.length)return [];
  const nextLessons=rs.map(r=>({r,d:next(r,today)})).filter(x=>x.d).sort((a,b)=>a.d.localeCompare(b.d)||at(a.r,a.d)-at(b.r,b.d));
  const head=nextLessons[0];
  return [{...x,name:studentName(rs[0]),head}]
 });
 const makeup=pending().filter(({r})=>r.withdrawn&&allowSubject(r.sub));
 const has=welcome.length>0||makeup.length>0;
 if(!has){panel.open=false;panel.hidden=true;out.textContent='';return}
 const title=(text)=>'<h3>'+text+'</h3>';
 const list=welcome.length?welcome.map(({name,sub,firstOn,head},i)=>'<div class="teacherTask"><div><b>'+esc(name)+'</b> <span class="subject s'+sub+'">'+subjects[sub]+'</span><small>'+(firstOn>today?'첫 수업 예정 '+md(firstOn):'첫 주 적응 확인')+(head?' · 다음 수업 '+md(head.d):'')+'</small></div>'+(head?'<button type="button" class="outline" data-welcome="'+i+'">출석부 보기</button>':'')+'</div>').join(''):'<p>첫 주에 챙길 새 학생이 없어요.</p>';
 out.innerHTML='<section>'+title('새 학생 첫 주 챙기기')+list+'</section><section>'+title('퇴원 후 남은 보강')+
 (makeup.length?makeup.map(x=>'<div data-task-sub="'+x.r.sub+'">'+ticket(x)+'</div>').join(''):'<p>퇴원 후 남은 보강이 없어요.</p>')+'</section>';
 out.querySelectorAll('[data-task-sub] [data-act="open"]').forEach(b=>b.onclick=()=>{selectedSub=+b.closest('[data-task-sub]').dataset.taskSub;viewTime=null});
 out.querySelectorAll('[data-welcome]').forEach(b=>b.onclick=()=>{
  const {r,d}=welcome[+b.dataset.welcome].head;
  selectedSub=r.sub;day=d;globalThis.weeklyMode=false;monthly=false;viewTime=at(r,d);studentSearch='';render();
  const line=$('#r'+r.id);line?.classList.add('flash');line?.scrollIntoView({block:'nearest',behavior:'smooth'})
 })
}
