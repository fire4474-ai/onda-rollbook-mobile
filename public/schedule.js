'use strict';
// Cell coordinates in the supplied Canva layout. No roster names are shipped.
const videoPositions=new Set(['0:540','0:687','2:213','2:387','2:687','2:754','4:213','4:387','4:540','4:687','6:213','6:387','6:542','6:687','6:754','8:213','8:390','8:687']);
const isVideoCell=x=>videoPositions.has(x.c+':'+x.y);
const videoCell=r=>r?.source?.cells?.find(isVideoCell);
const palette=['색상 해제','녹색','노랑','파랑','보라','분홍'];
function correctSource(list){
 for(const r of list){
 if(!r.source?.cells)continue;
 const a=r.source.cells,fix=a.some(c=>c.y===687&&c.h===7);
 if(!fix)continue;
 for(const c of a)if(c.y===687)c.h=6;
 r.source.h=a[0].h;
 if(r.estimated&&r.times[r.start]===1140&&a[0].y===687)r.times[r.start]=1080;
 if(r.estimated&&a.length===2&&a[0].h===5&&a[1].h===6)r.provisional=false;
 }
 return list
}
function highlight(r,hasVideo=false){return r.tint??(hasVideo?1:0)}
function studentName(r){return r.tag?r.name+' · '+r.tag:r.name}
function sameLearner(a,b){
 if(!a||!b)return false;
 if(a.id===b.id)return true;
 if(a.studentKey&&b.studentKey)return a.studentKey===b.studentKey;
 if(a.tag||b.tag)return a.name===b.name&&!!a.tag&&a.tag===b.tag;
 return a.name===b.name
}
function letter(r,hasVideo=false){return '<span class="tagname hue'+highlight(r,hasVideo)+'">'+esc(studentName(r))+'</span>'}
const weekOrder=[1,2,3,4,5,6,0];
function anchor(r){return r.once?'single'+r.id:r.family||((r.source?'canva:':'local:')+r.sub+':'+r.name)}
const nextDay=(d,w)=>shift(d,(w+7-wd(d))%7);
function siblings(r,d){
 if(r.once)return [r];
 return db.filter(x=>x.sub===r.sub&&x.name===r.name&&x.studentKey===r.studentKey&&anchor(x)===anchor(r)&&valid(x,nextDay(d,x.w)))
}
function weekly(r,d){return r.once?'1회':('주 '+new Set(siblings(r,d).map(x=>x.w)).size+'회')}
function videoEnrollmentKey(r){
 return JSON.stringify([r.sub,r.studentKey||null,anchor(r),r.name]);
}
function closedForLesson(sub,d){
 return typeof effectiveLessonClosures==='function'&&effectiveLessonClosures(+d.slice(0,4),sub,schoolClosures,schoolHolidayOpenDays)
  .some(c=>c.start<=d&&d<=c.end)
}
function makeupScheduleIssue(r,d,start,length){
 if(r.camp&&!canCampMakeup(r,d))return '특강의 보강 가능 기간을 확인해 주세요.';
 if(closedForLesson(r.sub,d))return '휴원일에는 보강을 예약할 수 없어요. 다른 날짜를 골라 주세요.';
 if(db.some(x=>!x.withdrawn&&sameLearner(x,r)&&rulesFor(x).some(a=>a.start>=start&&a.start<start+length&&videoRuleActive(x,a,d))))
  return '개별 일정과 보강 시간이 겹쳐요. 다른 시간을 골라 주세요.';
 return ''
}
function attendanceVideoSlots(d,roster=db.filter(r=>selected(r)&&allowSubject(r.sub))){
 const byStudent=new Map();
 for(const item of videoEntriesOn(roster,d)){
  const key=videoEnrollmentKey(item.r);
  if(!byStudent.has(key))byStudent.set(key,new Map());
  byStudent.get(key).set(item.time,item);
 }
 return byStudent
}
function videoLabel(r,slots){
 const times=[...(slots.get(videoEnrollmentKey(r))?.keys()||[])].sort((a,b)=>a-b);
 return times.map(t=>'<span class="videoTag">개별 일정 '+clock(t)+'</span>').join('')
}
// Keep detached video attendance separate from the weekday that stores its rule.
// An existing standalone mark survives a classroom restoration. It belongs
// to the video, never to the newly visible classroom row.
function attendanceOn(d,regulars=visibleRows(d),roster,allCourses=false){
 const slots=attendanceVideoSlots(d,roster),items=[],occupied=new Set();
 for(const r of regulars){
  if(!allowSubject(r.sub)||(!allCourses&&!selected(r))||typeof temporaryLesson==='function'&&temporaryLesson(r,d)?.mode==='skip')continue;
  const key=videoEnrollmentKey(r);
  const separate=slots.has(key)&&[...slots.get(key).values()].some(x=>x.r.videoMarks?.[d]);
  if(!separate)occupied.add(key);
  items.push({r,key:'r'+r.id,time:at(r,d),state:r.marks[d],videoOnly:false,slots:separate?new Map():slots})
 }
 for(const [group,times] of slots){
  if(occupied.has(group))continue;
  const sorted=[...times.values()].sort((a,b)=>a.time-b.time||a.r.id-b.r.id);
  const {r}=sorted.find(({r})=>r.videoMarks?.[d])||sorted[0];
  items.push({r,key:'v'+group,time:sorted[0].time,state:r.videoMarks?.[d],videoOnly:true,slots})
 }
 return items.sort((a,b)=>a.time-b.time)
}
function recordPresence(item,d,state){
 const {r,videoOnly}=item;
 if(videoOnly){
  if(state)(r.videoMarks??={})[d]=state;
  else if(r.videoMarks){
   delete r.videoMarks[d];
   if(!Object.keys(r.videoMarks).length)delete r.videoMarks
  }
 }else if(state)r.marks[d]=state;
 else delete r.marks[d]
}
function alarmBadge(count){return count?' · 알림 '+count:''}
function standaloneIdentity(item,count){
 return '<div class="identity">'+letter(item.r,true)+videoLabel(item.r,item.slots)+'</div><small>'+subjects[item.r.sub]+' · 개별 일정만 진행'+alarmBadge(count)+'</small>'
}
function rowIdentity(r,videoSlots,count){
 if(r.camp)return '<div class="identity">'+letter(r)+'<span class="campBadge">특강</span></div><small>'+subjects[r.sub]+' · '+esc(campOf(r)?.title||'')+' · '+r.duration+'분</small>';
 const temporary=typeof temporaryLesson==='function'&&temporaryLesson(r,day);
 const roomLabel=typeof classrooms!=='undefined'?classrooms.label(r,day):'';
 const label=videoLabel(r,videoSlots);
 return '<div class="identity">'+letter(r,!!label)+label+(temporary?'<span class="campBadge">정규 시간 조정</span>':'')+'</div><small>'+subjects[r.sub]+(roomLabel?' · '+esc(roomLabel):'')+' · '+weekly(r,day)+(r.provisional?' · 시간 확인':' · '+duration(r)+'분')+alarmBadge(count)+'</small>'
}
function studentProfileDate(r,d){
 if(valid(r,d))return d;
 if(r.once||r.withdrawn||r.end&&r.end<=now())return r.start;
 const current=now(),next=nextDay(r.start>current?r.start:current,r.w);
 return valid(r,next)?next:r.start
}
function openStudentSettings(r,d=day){
 if(!r||!allowSubject(r.sub))return;
 if((!valid(r,d)||typeof temporaryLesson==='function'&&temporaryLesson(r,d)?.mode==='skip')&&typeof videoEntriesOn==='function'){
  const item=attendanceOn(d).find(o=>o.videoOnly&&o.r.id===r.id);
  if(item){
   const times=[...item.slots.get(videoEnrollmentKey(r)).keys()].sort((a,b)=>a-b).map(fmt).join(' · ');
   const status=item.state==='p'?'출석':item.state==='x'?'결석':'미확인';
   show(esc(studentName(r))+' · 개별 일정','<p><b>'+md(d)+' '+times+'</b> · '+status+'</p><p>이날은 개별 일정만 있어요. 출결은 이 날짜의 출석부에서 기록해 주세요.</p>'+
    '<button type="button" class="primary" id="videoAttendanceDay">이날 출석부 보기</button>'+
    (videoViewAccess(account?.role,demo,allowSubject(0))?'<button type="button" class="outline" id="videoScheduleLink">개별 일정표</button>':'')+
    (demo||account?.role==='director'?'<button type="button" class="outline" id="videoAlarmSettings">'+md(d)+' 개별 알림 설정</button>':'')+
    '<button type="button" class="softlink" id="videoRegularSettings">학생의 정규 수업 설정</button>');
   $('#videoAttendanceDay').onclick=()=>{modal.close();openPersonalAttendance(r.id,d,'',true)};
   if($('#videoScheduleLink'))$('#videoScheduleLink').onclick=()=>{day=d;videoTimetable()};
   if($('#videoAlarmSettings'))$('#videoAlarmSettings').onclick=()=>alarmEdit(r,d);
   $('#videoRegularSettings').onclick=()=>{
    const regular=siblings(r,now())[0]||r;
    const atDate=studentProfileDate(regular,d);
    return isTeacher()?staffStudent(regular,atDate):studentCard(regular,atDate)
   };
   return
  }
 }
 const selectedDate=studentProfileDate(r,d);
 return isTeacher()?staffStudent(r,selectedDate):studentCard(r,selectedDate)
}
function studentProfileLinks(r,d,teacher=false){
 const attrs=' data-id="'+r.id+'" data-day="'+d+'"';
 const time=valid(r,d)&&(!teacher||!r.provisional)?'<button type="button" class="softlink" data-act="time"'+attrs+'>'+md(d)+' 등원 시간 변경</button>':'';
 const guide=!r.withdrawn?'<button type="button" class="outline" data-act="lesson-counts"'+attrs+'>수업 횟수 확인</button>':'';
 const actions=valid(r,d)?'<button type="button" class="outline" data-act="class-actions"'+attrs+'>'+(r.once?'이날 수업 처리':'결석·정규 수업 종료')+'</button>':'';
 return time||guide||actions?'<div class="profileLinks">'+time+guide+actions+'</div>':''
}
function profileSchedule(r,d){
 const course=enrollmentRows(r);
 return siblings(r,d).map(x=>{
  const t=nextDay(d,x.w),{items,count}=enrollmentDay(course,t);
  const times=[...new Set(items.flatMap(o=>[...(o.slots.get(videoEnrollmentKey(x))?.keys()||[])]))].sort((a,b)=>a-b);
  const video=times.length?'개별 일정 '+times.map(clock).join(' · '):'';
  const adjusted=typeof temporaryLesson==='function'&&temporaryLesson(x,t);
  const time=adjusted?.mode==='skip'?'특강일 · 정규수업 쉼':x.provisional?'시간 확인':fmt(at(x,t))+' · '+duration(x)+'분';
  return {x,t,time,hasVideo:!!video,info:[video,count?'알림 '+count:''].filter(Boolean).join(' · ')}
 }).sort((a,b)=>a.t.localeCompare(b.t))
}
function studentCard(r,d=studentProfileDate(r,day)){
 const schedule=profileSchedule(r,d);
 show(esc(studentName(r))+' · '+subjects[r.sub],'<div class="profilehead">'+letter(r,schedule.some(o=>o.t===d&&o.hasVideo))+'<b>'+weekly(r,d)+'</b></div><div class="rowlist">'+schedule.map(({x,t,time,hasVideo,info})=>{
 return '<button type="button" class="profileDay hue'+highlight(x,hasVideo)+'" data-settings="'+x.id+'" data-date="'+t+'"><b>'+md(t)+'</b><span>'+time+'</span><small>'+(info||'설정')+'</small></button>'
 }).join('')+'</div><div class="profiletools">'+(!r.once?'<button type="button" id="manageDays" class="outline">정규 요일·시각 변경</button>':'')+'<button type="button" class="outline" id="manageColor">이름 색상 강조</button></div><button type="button" id="manageAlert" class="primary">'+md(d)+' · 개별 알림 설정</button>'+(r.source&&typeof editClass==='function'?'<button type="button" id="reviewSingle" class="softlink">가져온 수업의 정규 시간 수정</button>':'')+(typeof todayBoard!=='undefined'?todayBoard.planButton(r):'')+studentProfileLinks(r,d)+studentActions());
 bindStudentActions(r);
 modal.querySelectorAll('[data-settings]').forEach(b=>b.onclick=()=>alarmEdit(db.find(x=>x.id===+b.dataset.settings),b.dataset.date));
 if(!r.once)$('#manageDays').onclick=()=>scheduleForm(r,d);
 $('#manageColor').onclick=()=>colorForm(r,d);
 $('#manageAlert').onclick=()=>alarmEdit(r,d);
 if($('#planFinal'))$('#planFinal').onclick=()=>todayBoard.editPlan(r,d);
 if($('#reviewSingle'))$('#reviewSingle').onclick=()=>editClass(r)
}
function dayChecks(list,r){
 return '<div class="colorDays">'+list.map(x=>'<label><input type="checkbox" name="targetDay" value="'+x.id+'" '+(r.id===x.id?'checked':'')+'><span>'+week[x.w]+'</span></label>').join('')+'</div>'
}
const targets=()=>Array.from(modal.querySelectorAll('[name="targetDay"]:checked'),i=>db.find(r=>r.id===+i.value));
function colorForm(r,d){
 let list=siblings(r,d).sort((a,b)=>weekOrder.indexOf(a.w)-weekOrder.indexOf(b.w));
 show('이름 색상 강조','<p>'+esc(studentName(r))+' · 색을 적용할 요일을 골라 주세요.</p>'+dayChecks(list,r)+'<button type="button" class="softlink" id="allColor">모든 수업 요일 선택</button><div class="palettes">'+palette.map((name,i)=>'<label><input type="radio" name="color" value="'+i+'" '+(highlight(r)===i?'checked':'')+'><span class="tagname hue'+i+'">'+name+'</span></label>').join('')+'</div><p>이름 색상만 변경됩니다. 수업 일정과 알림 설정은 바뀌지 않습니다.</p>',()=>{
 let chosen=targets(),v=+modal.querySelector('[name="color"]:checked').value;
 if(!chosen.length)return error('요일을 선택하세요.');
 commit(()=>chosen.forEach(x=>x.tint=v),v===0?'이름 색상을 해제했어요.':'이름 색상을 바꿨어요.',r.id)
 },'색상 적용');
 $('#allColor').onclick=()=>modal.querySelectorAll('[name=targetDay]').forEach(i=>i.checked=true)
}
// Automatic starts are based on the Korean clock. A date explicitly chosen by
// the user can include an earlier lesson, even after its start time has passed.
function enrollmentStart(w,time,base=now(),notBefore=koreanMinutes()){
 const d=nextDay(base,w);
 return d===base&&time<notBefore?shift(d,7):d
}
function changeSummary(d,before,after,scope=''){
 return '<strong>'+d.slice(0,4)+'년 '+md(d)+(scope&&!scope.startsWith('부터')?' ':'')+esc(scope||'부터 적용')+'</strong>'+
  '<div><b>변경 전</b><span>'+esc(before||'수업 없음')+'</span></div>'+
  '<div><b>변경 후</b><span>'+esc(after||'수업 없음')+'</span></div>'
}
function weekdayOverview(rows){
 return weekOrder.flatMap(w=>rows.filter(x=>x.w===w).map(x=>
  week[w]+' '+(Number.isFinite(x.t)?clock(x.t):'시간 확인')+(x.n?' ('+x.n+'분)':''))).join(' · ')
}
function priorWeekRows(rows,d){
 return rows.map(x=>({w:x.w,t:regular(x,nextDay(d,x.w)),n:duration(x)}))
}
function priorWeek(rows,d){
 return weekdayOverview(priorWeekRows(rows,d))
}
// Keep changed days visible; complete schedules are available on demand.
function weeklyChangeSummary(d,beforeRows,afterRows,scope=''){
 const normalize=rows=>rows.map(x=>({w:x.w,t:x.t??x.time??null,n:x.n??x.duration??null}));
 const before=normalize(beforeRows),after=normalize(afterRows);
 const times=(rows,w)=>rows.filter(x=>x.w===w).sort((a,b)=>(a.t??-1)-(b.t??-1)||(a.n??0)-(b.n??0))
  .map(x=>(Number.isFinite(x.t)?clock(x.t):'시간 확인')+(x.n?' ('+x.n+'분)':'')).join(' · ');
 const groups=new Map();
 for(const w of weekOrder){
  const a=times(before,w),b=times(after,w);
  if(a===b)continue;
  const kind=!a?'추가':!b?'종료':'변경',desc=!a?b:!b?a:a+' → '+b,key=JSON.stringify([kind,desc]);
  if(!groups.has(key))groups.set(key,{kind,desc,days:[]});
  groups.get(key).days.push(week[w])
 }
 const count=before.length===after.length?'주 '+after.length+'회 유지':'주 '+before.length+'회 → 주 '+after.length+'회';
 return '<strong>'+d.slice(0,4)+'년 '+md(d)+(scope&&!scope.startsWith('부터')?' ':'')+esc(scope||'부터 적용')+'</strong>'+
  '<span class="confirmCount">'+esc(count)+'</span>'+
  (groups.size?[...groups.values()].map(g=>'<div class="confirmDelta"><b>'+esc(g.days.join('·')+' '+g.kind)+'</b><span>'+esc(g.desc)+'</span></div>').join(''):'<span>요일·시간 변경 없음</span>')+
  '<details class="confirmDetails"><summary>전체 시간표 변경 전·후 보기</summary>'+
  '<div><b>변경 전</b><span>'+esc(weekdayOverview(before)||'수업 없음')+'</span></div>'+
  '<div><b>변경 후</b><span>'+esc(weekdayOverview(after)||'수업 없음')+'</span></div></details>'
}
function scheduleForm(r=null,d=day){
 if(r&&isTeacher())return error('기존 정규 시간표 변경은 원장님께 요청해 주세요.');
 const teacher=isTeacher(),editing=!!r,base=editing?siblings(r,d):[],template=editing?regular(r,nextDay(d,r.w)):900,mins=editing?duration(r):settings[subjects.findIndex((_,i)=>allowSubject(i))]?.duration||60;
 const on=new Set(editing?base.map(a=>a.w):[wd(d)]);
 if(editing&&base.length!==on.size)return error('같은 요일에 동명이인이 있어요. 각 날짜의 시간을 개별 편집해 주세요.');
 const row=w=>base.find(x=>x.w===w);
 const repeat=()=>editing||$('#repeat').checked;
 const manual=()=>!editing&&(!repeat()||$('#chooseStart').checked);
 const baseDate=()=>editing?d:manual()?$('#startDate').value:now();
 const weekdays=()=>repeat()?weekOrder.filter(w=>on.has(w)):baseDate()?[wd(baseDate())]:[];
 let previewKey='';
 function plan(){
  const base=baseDate();
  if(!base||base<'1900-01-01'||base>'2200-12-31')return [];
  const cutoff=editing||manual()?0:koreanMinutes();
  return weekdays().map(w=>{
   const t=parseTime($('#ts'+w).value);
   return {w,x:row(w),start:enrollmentStart(w,t,base,cutoff),t,n:+$('#du'+w).value}
  }).sort((a,b)=>a.start.localeCompare(b.start))
 }
 function preview(){
  const changes=plan(),first=changes[0],box=$('#firstLesson');
  if(editing){
   $('#scheduleCompare').innerHTML=weeklyChangeSummary(d,priorWeekRows(base,d),changes);
   if(typeof classrooms!=='undefined')classrooms.registrationFields($('#enrollClassrooms'),r.sub,changes.filter(a=>!a.x));
   return
  }
  previewKey=changes.map(a=>a.start+'/'+a.t).join('|');
  if(typeof classrooms!=='undefined')classrooms.registrationFields($('#enrollClassrooms'),+$('#subject').value,repeat()?changes:[]);
  if(!first||changes.some(a=>a.t===null)){box.textContent='수업 날짜와 시간을 선택해 주세요.';return}
  box.innerHTML='<b>첫 수업 '+md(first.start)+' '+fmt(first.t)+'</b>'+
   (changes.length>1?'<details class="confirmDetails"><summary>요일별 첫 수업 보기 · 주 '+changes.length+'회</summary><div>'+changes.map(a=>md(a.start)+' '+clock(a.t)).join(' · ')+'</div></details>':'')+
   (manual()?'':'<div>오늘부터 시작 시간이 지나지 않은 첫 수업을 찾아요.</div>')
 }
 show(editing?esc(studentName(r))+' · 요일과 시간':'학생 추가',(editing?'':'<label for="nm">학생 이름</label><input id="nm" maxlength="20" required autocomplete="off"><label for="subject">과목</label><select id="subject">'+subjects.map((s,i)=>!allowSubject(i)?'':'<option value="'+i+'">'+s+'</option>').join('')+'</select>'+lessonCountDayField(1)+'<label class="choice"><input type="checkbox" id="repeat" checked>매주 반복</label><div id="connectEnrollment" hidden></div><label id="chooseStartLabel" class="choice"><input type="checkbox" id="chooseStart">시작일 직접 선택</label><div id="startDateField" hidden><label for="startDate">수업 시작 기준일</label><input type="date" id="startDate" min="1900-01-01" max="2200-12-31" value="'+d+'" disabled></div>')+'<div class="spread scheduleCaption"><b>수업 요일</b><b id="weeklyCount"></b></div><div id="daySelectors"><div class="week">'+weekOrder.map(w=>'<button type="button" data-pday="'+w+'">'+week[w]+'</button>').join('')+'</div><div class="presets"><button type="button" data-set="135">월·수·금</button><button type="button" data-set="24">화·목</button><button type="button" data-set="12345">월~금</button></div></div><div class="hoursRow tableCaption"><span>요일</span><span>등원 시간</span><span>수업 시간(분)</span></div>'+weekOrder.map(w=>{
 const x=row(w),v=x?regular(x,nextDay(d,w)):template;
 return '<div class="hoursRow" id="sched'+w+'"><b>'+week[w]+'</b><input type="time" aria-label="'+week[w]+'요일 등원 시간" id="ts'+w+'" required value="'+clock(v)+'"><input type="number" aria-label="'+week[w]+'요일 수업 시간(분)" id="du'+w+'" min="1" max="720" required value="'+(x?duration(x):mins)+'"></div>'
 }).join('')+'<button type="button" class="softlink" id="matchTime">첫 요일의 시간과 분을 모두 적용</button>'+(editing?'<div id="scheduleCompare" class="changePreview" aria-live="polite"></div><p id="scheduleNote"></p><div id="enrollClassrooms" hidden></div>':'<div class="memoConfirm" id="firstLesson" aria-live="polite"></div><div id="enrollClassrooms" hidden></div>'),()=>{
 const name=editing?r.name:$('#nm').value.trim(),sub=editing?r.sub:+$('#subject').value;
 const chosen=weekdays();
 if(!name||!chosen.length||!allowSubject(sub))return error('이름, 담당 과목과 수업 요일을 확인하세요.');
 const link=$('#enrollmentLink')?.value||'',target=db.find(x=>x.id===+link);
 const tag=editing?r.tag:target?.tag||$('#homonymTag')?.value.trim();
 const countDay=editing?r.countDay:+$('#lessonCountDay').value;
 if(!editing&&!demo&&!$('#connectEnrollment').hidden&&!link)return error('기존 학생인지 동명이인인지 선택해 주세요.');
 if(!editing&&!demo&&link==='new'&&!tag)return error('동명이인을 알아볼 구분 표시를 입력해 주세요.');
 if(!editing&&target&&repeat()){
  const course=studentGroups(name,true,true).find(g=>g.rows.some(x=>x.id===target.id))?.rows.find(x=>x.sub===sub&&!x.once);
  if(course){if(teacher)return error('이미 이 과목을 수강 중이에요. 기존 시간표 변경은 원장님께 요청해 주세요.');const basis=baseDate(),start=nextDay(course.start>basis?course.start:basis,course.w);return scheduleForm(course,start)}
 }
 const changes=plan();
 if(!changes.length||changes.some(a=>a.start>'2200-12-31'))return error('수업 시작일을 확인해 주세요.');
 if(!editing&&previewKey!==changes.map(a=>a.start+'/'+a.t).join('|')){
  preview();return error('첫 수업 날짜가 바뀌었어요. 날짜를 확인하고 다시 등록해 주세요.')
 }
 if(changes.some(a=>a.t===null||a.t+a.n>1440))return error('등원부터 종료까지 같은 날이어야 해요.');
 if(changes.some(a=>!a.x&&db.some(x=>x.sub===sub&&valid(x,a.start)&&(editing?sameLearner(x,r):target?sameLearner(x,target):x.name===name&&(x.tag||'')===(tag||'')))))return error('같은 이름과 과목이 이미 있어요. 기존 이름을 눌러 수정하거나 동명이인을 구분하세요.');
 const ending=base.filter(x=>!on.has(x.w));
 if(ending.some(x=>Object.keys(x.marks).some(dt=>dt>=nextDay(d,x.w))))return error('출결 기록이 있는 요일은 마지막 기록 다음 날부터 해제해 주세요.');
 if(ending.length&&!$('#endCheck')?.checked)return error('아래 수업 종료 항목을 확인해 주세요.');
 if(changes.some(a=>a.x&&a.n!==duration(a.x)&&bookings.some(k=>k.id===a.x.id&&k.date>=d)))return error('보강 예약이 있는 요일은 예약을 확인한 뒤 수업 길이를 조정해 주세요.');
 let id=Math.max(0,...(typeof allRows==='function'?allRows():db).map(x=>x.id))+1,group=editing?anchor(r):'group-'+id;
 const enrollment=!editing&&!demo?{group,link:link==='new'||!link?null:+link}:undefined;
 let roomChoices;
 if(!demo&&repeat()&&typeof classrooms!=='undefined'){
  roomChoices=classrooms.registrationChoices($('#enrollClassrooms'));
  if(!roomChoices)return error('요일별로 교실이나 ‘나중에 배정’을 선택해 주세요.');
  if(enrollment){enrollment.roomChoices=roomChoices;roomChoices=undefined}
 }
 commit(()=>{
 ending.forEach(x=>x.end=nextDay(d,x.w));
 for(const a of changes){
 let x=a.x;
 if(!x){x=createRow(id++,name,sub,a.start,a.t,!repeat());x.family=group;if(countDay)x.countDay=countDay;if(tag)x.tag=tag;if(editing&&r.studentKey)x.studentKey=r.studentKey;db.push(x)}
 else if(a.t!==regular(x,a.start)){
 x.times[a.start]=a.t;x.estimated=false;x.provisional=false
 }
 if(a.n!==x.duration){x.provisional=false;x.estimated=false}
 x.duration=a.n;
 }
 const near=changes[0];
 if(selectedSub>=0)selectedSub=sub;day=near.start;globalThis.weeklyMode=false;monthly=false;viewTime=near.t
 },name+' · '+(editing?'주 '+chosen.length+'회 저장했어요.':'첫 수업 '+md(changes[0].start)+' '+fmt(changes[0].t)),null,false,enrollment,roomChoices)
 },editing?'변경 사항 저장':'학생 등록');
 function refresh(){
 const ws=weekdays();
 if(!editing){
  $('#chooseStartLabel').hidden=!repeat();
  $('#startDateField').hidden=$('#startDate').disabled=!manual();
  $('#startDate').required=manual();
  $('label[for="startDate"]').textContent=repeat()?'수업 시작 기준일':'수업 날짜'
 }
 $('#weeklyCount').textContent=repeat()?'주 '+ws.length+'회':'이날만';
 $('#daySelectors').hidden=!repeat();$('#matchTime').hidden=ws.length<2;
 for(const w of weekOrder){
 const active=ws.includes(w);
 const b=modal.querySelector('[data-pday="'+w+'"]');
 b.classList.toggle('on',active);b.setAttribute('aria-pressed',active);
 $('#sched'+w).hidden=!active;$('#ts'+w).disabled=$('#du'+w).disabled=!active
 }
 const gone=base.filter(x=>!on.has(x.w));
 if(!editing){refreshEnrollment();preview();return}
 preview();
 $('#scheduleNote').innerHTML='날짜별로 바꾼 시간은 유지돼요.'+(gone.length?'<label class="choice"><input type="checkbox" id="endCheck">'+gone.map(x=>week[x.w]).join('·')+'요일 등원 수업 종료 · 개별 일정은 유지</label>':'')
 }
 modal.querySelectorAll('[data-pday]').forEach(b=>b.onclick=()=>{const w=+b.dataset.pday;on.has(w)?on.delete(w):on.add(w);refresh()});
 modal.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{on.clear();[...b.dataset.set].forEach(w=>on.add(+w));refresh()});
 $('#matchTime').onclick=()=>{const w=weekOrder.find(i=>on.has(i));on.forEach(v=>{$('#ts'+v).value=$('#ts'+w).value;$('#du'+v).value=$('#du'+w).value});preview()};
 function refreshEnrollment(){
  const box=$('#connectEnrollment');
  if(!box)return;
  const name=$('#nm').value.trim(),sub=+$('#subject').value,prior=box.dataset.name===name?$('#enrollmentLink')?.value:'',priorTag=box.dataset.name===name?$('#homonymTag')?.value:'';
  const matches=!demo&&name?studentGroups(name,true,true):[];
  $('#lessonCountDay').disabled=false;
  box.hidden=!matches.length;box.dataset.name=name;
  if(!matches.length){box.innerHTML='';modal.querySelector('[type=submit]').disabled=false;return}
  box.innerHTML='<label for="enrollmentLink">같은 이름의 학생이 있어요</label><select id="enrollmentLink" required><option value="">기존 학생 또는 동명이인을 선택하세요</option>'+matches.map(g=>{
   const r=g.rows.find(r=>r.name===name);
   return '<option value="'+r.id+'">기존 학생 · '+esc(studentName(r)+' / '+groupDetail(g.rows))+'</option>'
  }).join('')+'<option value="new">동명이인 · 별도 학생 등록</option></select><div id="homonymFields" hidden><label for="homonymTag">구분 표시</label><input id="homonymTag" maxlength="16" placeholder="예) 초3 또는 별칭" autocomplete="off"><small>실제 이름은 유지하고, 화면에만 구분 표시를 붙여요.</small></div><p id="enrollmentChoice"></p>';
  const select=$('#enrollmentLink');
  if(prior&&Array.from(select.options).some(o=>o.value===prior))select.value=prior;
  $('#homonymTag').value=priorTag||'';
  function indicate(){
   const distinct=select.value==='new',existing=matches.find(g=>g.rows.some(r=>r.id===+select.value));
   $('#homonymFields').hidden=!distinct;$('#homonymTag').required=distinct;$('#homonymTag').disabled=!distinct;
   const editingCourse=existing&&repeat()&&existing.rows.some(r=>r.sub===sub&&!r.once);
   $('#lessonCountDay').disabled=!!editingCourse;
   $('#enrollmentChoice').textContent=existing?(editingCourse?(teacher?'이미 수강 중인 과목이에요. 기존 시간표 변경은 원장님께 요청해 주세요.':'수강 중인 과목이에요. 기존 시간표 수정으로 이동합니다.'):'기존 학생에게 수업을 추가해요. 새 과목의 수업 횟수 기준일을 확인해 주세요.'):'';
   const save=modal.querySelector('[type=submit]');
   save.disabled=!!(teacher&&editingCourse);
   save.textContent=editingCourse&&!teacher?'기존 시간표 수정':'학생 등록'
  }
  select.onchange=indicate;indicate()

 }
 if(editing){
  for(const w of weekOrder)$('#ts'+w).oninput=$('#du'+w).oninput=preview
 }
 if(!editing){
  $('#chooseStart').onchange=refresh;
  $('#startDate').oninput=refresh;
  for(const w of weekOrder)$('#ts'+w).oninput=preview;
  if(selectedSub>=0){$('#subject').value=selectedSub;weekOrder.forEach(w=>$('#du'+w).value=settings[selectedSub].duration)}$('#repeat').onchange=refresh;$('#subject').onchange=e=>{weekOrder.forEach(w=>$('#du'+w).value=settings[+e.target.value].duration);refreshEnrollment();preview()};$('#nm').oninput=refreshEnrollment;$('#nm').focus()}
 refresh()
}

const studentActions=()=>!account||demo?'':(account.role==='director'?'<button type="button" class="outline courseCorrect" id="editEnrollment">수강 과목 수정·삭제</button>':'')+'<div class="profiletools studentActions"><button type="button" class="outline" id="renameStudent">이름 수정</button><button type="button" class="danger" id="withdrawStudent">이 과목 퇴원</button></div>';
function bindStudentActions(r){
 if(!$('#renameStudent')||!allowSubject(r.sub))return;
 const label=subjects[r.sub],rev=account.rev;
 if(account.role==='director'&&$('#editEnrollment'))$('#editEnrollment').onclick=()=>enrollmentEditor(r);
 $('#renameStudent').onclick=()=>show('이름 수정 · '+label,
  '<p>'+esc(studentName(r))+' 학생의 <b>'+label+'</b> 기록에 적용해요. 다른 과목과 기존 출결·보강은 그대로예요.</p><label for="studentCorrection">수정할 이름</label><input id="studentCorrection" maxlength="20" required value="'+esc(r.name)+'"><label for="studentTag">구분 표시 · 선택</label><input id="studentTag" maxlength="16" value="'+esc(r.tag||'')+'" placeholder="예) 초3">',()=>{
  const name=$('#studentCorrection').value.trim();
  if(!name)return error('이름을 입력해 주세요.');
  const tag=$('#studentTag').value.trim();
  if(name===r.name&&tag===(r.tag||''))return modal.close();
  changeStudent(r,{kind:'rename',name,tag},rev,'이름을 수정했어요 · '+label)
 },'이름 저장');
 $('#withdrawStudent').onclick=()=>{
  const target=pending().filter(({r:x})=>x.sub===r.sub&&x.name===r.name&&x.studentKey===r.studentKey&&anchor(x)===anchor(r));
  const reserved=target.filter(({r:x,d})=>booking(x,d)&&!splitStatus(x,d)?.free).length;
  const list=target.map(({r:x,d})=>{
   const k=booking(x,d),s=splitStatus(x,d);
   if(s)return '<li>'+md(d)+' 결석 · 남은 보강 '+s.left+'분 · 미예약 '+s.free+'분</li>';
   return '<li>'+md(d)+' 결석 · '+(k?md(k.date)+' '+fmt(k.start)+' 예약':'예약 없음')+'</li>'
  }).join('');
  show('이 과목 퇴원 · '+label,'<div class="explain"><b>'+esc(studentName(r))+' · '+label+'</b><br>선택한 과목의 모든 요일 수업만 종료해요. 다른 과목에는 영향이 없어요.</div>'+
   (list?'<h3>남은 보강 '+target.length+'건</h3><p>예약 '+reserved+'건 · 미예약 '+(target.length-reserved)+'건</p><details class="confirmDetails"><summary>남은 보강 상세 보기</summary><ul>'+list+'</ul></details><label class="choice"><input type="radio" name="withdrawal" value="keep" required checked> 보강 유지</label>'+(account.role==='director'?'<label class="choice"><input type="radio" name="withdrawal" value="cancel" required> 남은 보강 '+target.length+'건 취소</label>':'<p>남은 보강은 유지돼요.</p>'):'<p>남은 보강이 없어요.</p>')+
   '<label class="choice"><input id="withdrawConfirm" type="checkbox" required> 이 과목의 수업을 종료합니다. 지난 출결과 메모는 원장님만 볼 수 있는 퇴원 기록 보관함에 남습니다.</label>',()=>{
    const mode=$('input[name="withdrawal"]:checked')?.value;
    if(target.length&&!mode)return error('보강을 유지할지 취소할지 선택해 주세요.');
    if(!$('#withdrawConfirm').checked)return error('퇴원 내용을 확인해 주세요.');
    changeStudent(r,{kind:'withdraw',keep:account.role!=='director'||mode==='keep'},rev,label+' 퇴원 처리를 완료했어요.')
   },label+' 퇴원 처리');
 }
}
function finishWithdrawn(r,d){
 if(!account||!r.withdrawn||!allowSubject(r.sub))return;
 const k=booking(r,d),rev=account.rev;
 const hold=makeupWait(d,k);if(hold)return toast(hold);
 show('보강을 완료할까요?','<p>'+esc(studentName(r))+' · '+subjects[r.sub]+' · '+md(d)+' 결석분</p><p>완료하면 보강 대기 목록에서 사라져요.</p>',()=>changeStudent(r,{kind:'finish',from:d},rev,'남은 보강을 완료했어요.'),'보강 완료')
}


// Archived rows never join the current roster, counts, room editor or attendance.
function pastCoursesView(){
 if(demo||account?.role!=='director')return;
 const items=(account.pastCourses||[]).slice().reverse(),rev=account.rev;
 function title(p){return esc(studentName(p.rows[0]))+' · '+esc(p.title)+' · '+p.day+' 퇴원'}
 function list(){
  show('퇴원 기록 보관함','<p>과목별로 퇴원 시 보관한 출결과 메모를 볼 수 있어요. 보관 기간이 지나면 자동 정리됩니다.</p>'+
    (items.length?items.map((p,i)=>'<button type="button" class="outline pastRow" data-past="'+i+'">'+title(p)+'</button>').join(''):'<p>보관한 퇴원 기록이 없어요.</p>')+
    '<button type="button" id="toManagement" class="softlink">학원 관리로</button>');
  $('#toManagement').onclick=()=>$('#staffBtn').click();
  modal.querySelectorAll('[data-past]').forEach(el=>el.onclick=()=>detail(items[+el.dataset.past]))
 }
 function detail(p){
  const status={p:'출석',x:'결석',o:'결석 · 보강 완료',n:'결석 · 보강 없음'};
  const records=p.rows.map(r=>{
   const dates=[...new Set([r.marks,r.notes,r.videoMarks,r.memoLog].flatMap(o=>Object.keys(o||{})))].sort().reverse();
   return '<h3>'+week[r.w]+'요일 · '+r.start+' 시작</h3>'+(dates.map(d=>{
    const k=p.bookings.find(b=>b.id===r.id&&b.from===d),parts=splitStatus(r,d,p.bookings);
    const detail=parts?parts.parts.map(part=>part.date+' '+fmt(part.start)+' · '+part.length+'분 '+(part.split.done?'완료':p.kept?'예약':'취소')).join(' / '):'';
    return '<p class="pastLine"><b>'+d+'</b> '+[status[r.marks[d]],r.videoMarks?.[d]?'개별 일정 '+status[r.videoMarks[d]]:'',detail|| (k?'보강 '+k.date+' '+fmt(k.start)+(r.marks[d]==='x'&&!p.kept?' (취소)':''):'')].filter(Boolean).join(' · ')+(r.notes?.[d]?'<br>'+esc(r.notes[d]):'')+(r.memoLog?.[d]?.raw&&r.memoLog[d].raw!==r.notes?.[d]?'<br>메모장 · '+esc(r.memoLog[d].raw):'')+'</p>'
   }).join('')||'<p>보관된 출결과 메모가 없어요.</p>')
  }).join('');
  show(title(p),'<button class="outline" type="button" id="pastBack">‹ 보관함</button>'+records+'<button type="button" class="danger" id="pastRemove">이 퇴원 기록 삭제</button>');
  $('#pastBack').onclick=list;
  $('#pastRemove').onclick=()=>{
   show('보관 기록을 삭제할까요?','<p>'+title(p)+'</p><p>이 과목의 보관 기록만 영구 삭제됩니다. 현재 수업과 다른 과목에는 영향이 없습니다.</p><label for="pastConfirm">삭제하려면 ‘삭제’를 입력하세요.</label><input autocomplete="off" id="pastConfirm" required><button type="button" id="pastCancel" class="outline">돌아가기</button>',()=>{
     if($('#pastConfirm').value.trim()!=='삭제')return error('삭제를 입력해 주세요.');
     changeStudent(p.rows[0],{kind:'erasePast',key:p.key,confirm:true},rev,'해당 퇴원 기록을 삭제했어요.')
   },'보관 기록 영구 삭제');
   $('#pastCancel').onclick=()=>detail(p)
  }
 }
 list()
}
