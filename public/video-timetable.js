'use strict';

function videoMonthRows(month,students,rules,tentative=[]){
 const days=[1,2,3,4,5,0];
 return days.map(w=>{
  const columns=dates(month,w),events=new Map(),starts=new Set();
  for(const item of tentative)if(item.w===w)starts.add(item.t);
  for(const d of columns)for(const {r,time} of videoEntriesOn(students,d,rules)){
   starts.add(time);
   const k=d+'/'+time,people=events.get(k)||[];
   if(!people.some(x=>x.id===r.id))people.push(r);
   events.set(k,people)
  }
  const slots=[...starts].sort((a,b)=>a-b).map(t=>({t,cells:columns.map(d=>({d,people:events.get(d+'/'+t)||[]}))}));
  return {w,columns,slots}
 }).filter(x=>x.slots.length)
}
function videoFixedRows(month,students,rules,tentative=[],showSingles=false){
 // Build one board with distinct references for dated and recurring edits.
 const schedule=videoMonthRows(month,showSingles?students:students.filter(r=>!r.once),showSingles?rules:r=>rules(r).filter(a=>!a.date),tentative);
 const groups=new Map(schedule.map(g=>[g.w,g]));
 const weekdays=[1,2,3,4,5,...(groups.has(0)?[0]:[])];
 const times=[...new Set(schedule.flatMap(g=>g.slots.map(s=>s.t)))].sort((a,b)=>a-b);
 const slots=times.map(t=>({t,cells:weekdays.map(w=>{
  const g=groups.get(w),slot=g?.slots.find(s=>s.t===t),byStudent=new Map();
  for(const cell of slot?.cells||[]){
   for(const student of cell.people){
    const single=showSingles&&(!!student.once||!rules(student).some(a=>!a.date&&a.start===t&&videoRuleActive(student,a,cell.d)));
    const key=JSON.stringify([student.studentKey||student.id,student.sub,single]);
    if(!byStudent.has(key))byStudent.set(key,{student,days:[],refs:[],single});
    const {days,refs}=byStudent.get(key);
    refs.push({id:student.id,d:cell.d});
    if(days.at(-1)!==cell.d)days.push(cell.d)
   }
  }
  const entries=[...byStudent.values()];
  return {entries,count:g?.columns.length||0,overlap:entries.some((a,i)=>entries.slice(i+1).some(b=>a.days.some(d=>b.days.includes(d))))}
 })}));
 return {weekdays,slots}
}
function renderFixedVideoTable({weekdays,slots},vacant,studentLabel){
 if(!slots.length)return '<p class="videoEmpty">이 달에 등록된 개별 일정이 없어요. 위에서 빈칸을 만들어 배정하세요.</p>';
 return '<div class="videoFixedWrap" tabindex="0" aria-label="요일별 고정 개별 일정표"><table class="videoTable videoFixedTable"><thead><tr><th scope="col">시작 시간</th>'+weekdays.map(w=>'<th scope="col" aria-label="'+week[w]+'요일">'+week[w]+'</th>').join('')+'</tr></thead><tbody>'+
 slots.map(({t,cells})=>'<tr><th scope="row">'+fmt(t)+'</th>'+cells.map(({entries,count,overlap},i)=>{
  const openings=vacant?vacant(weekdays[i],t,entries):'';
  if(!entries.length)return '<td class="videoFixedVacant">'+(openings||'—')+'</td>';
  return '<td class="'+(overlap?'videoFixedOverlap':'videoFixedTaken')+'">'+entries.map(({student,days,refs,single})=>{
   const label=studentLabel?studentLabel(student,refs,t,!single):'<b>'+esc(studentName(student))+'</b>';
   const note=single||days.length<count?'<small>'+(single?'1회 배정 · ':'')+days.map(d=>+d.slice(8)+'일').join(' · ')+'</small>':'';
   return '<span class="videoStudent'+(single?' videoSingle':'')+'">'+label+note+'</span>'
  }).join('')+(overlap?'<small class="videoConflict">중복 확인</small>':'')+openings+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div>'
}
function videoViewAccess(role,isDemo,englishAllowed){
 if(typeof featureOn==='function'&&!featureOn('video'))return null;
 if(isDemo)return null;
 return role==='director'?'director':role==='teacher'&&englishAllowed?'english':null;
}
function videoViewRoster(students,scope,canSee,sub=-1){
 if(scope!=='director'&&scope!=='english')return [];
 return students.filter(r=>canSee(r.sub)&&(scope==='english'?r.sub===0:sub<0||sub===r.sub));
}
function videoSearchFixed(board,match){
 return {...board,slots:board.slots.map(slot=>({...slot,cells:slot.cells.map(cell=>({...cell,entries:cell.entries.filter(({student})=>match(student))}))}))
  .filter(slot=>slot.cells.some(cell=>cell.entries.length))};
}
function videoSearchMonth(board,match){
 return board.map(group=>({...group,slots:group.slots.map(slot=>({...slot,cells:slot.cells.map(cell=>({...cell,people:cell.people.filter(match)}))}))
  .filter(slot=>slot.cells.some(cell=>cell.people.length))})).filter(group=>group.slots.length)
}
function videoTimetable(){
 const access=()=>videoViewAccess(account?.role,demo,allowSubject(0)),scope=access();
 if(!scope)return;
 const english=scope==='english';
 let ref=day.slice(0,7)+'-01',sub=english?0:selectedSub>=0?selectedSub:-1,checks=[],view='fixed',query='';
 const options='<option value="-1">전체 과목</option>'+subjects.map((s,i)=>!allowSubject(i)?'':'<option value="'+i+'">'+s+'</option>').join('');
 show(english?subjects[0]+' 개별 일정표':'개별 일정표',
 '<div class="switch videoSwitch" role="group" aria-label="시간표 보기"><button type="button" id="videoFixedView" aria-pressed="true" class="on">요일별 고정</button><button type="button" id="videoMonthlyView" aria-pressed="false">월간 보기</button></div>'+
 '<div class="allocationInputs"><div><label for="videoMonth">조회 월</label><input type="month" id="videoMonth"></div>'+(english?'':'<div id="videoCourseField" hidden><label for="videoCourse">과목</label><select id="videoCourse">'+options+'</select></div>')+'</div>'+
 '<div class="videoSearchControls"><button type="button" class="outline" id="videoStudentSearchBtn" aria-expanded="false" aria-controls="videoStudentSearchPanel">학생 검색</button>'+
 '<div id="videoStudentSearchPanel" hidden><label for="videoStudentSearch">학생 이름</label><input type="search" maxlength="30" autocomplete="off" id="videoStudentSearch" placeholder="학생 이름을 입력하세요"></div></div>'+
 '<p class="videoMonthNote" id="videoViewNote"></p>'+
 '<label class="choice" id="videoGapField" hidden><input type="checkbox" id="videoOnlyGaps"> 빈칸이 있는 시간대만 보기</label>'+
 '<details class="videoReference"><summary>배정할 시간이 표에 없나요?</summary><p>요일과 시각을 골라 빈칸을 만든 뒤 학생을 배정하세요.</p><div class="allocationInputs"><div><label for="videoWeek">요일</label><select id="videoWeek">'+[1,2,3,4,5,0].map(w=>'<option value="'+w+'">'+week[w]+'요일</option>').join('')+'</select></div><div><label for="videoStart">시작 시각</label><input type="time" id="videoStart" value="16:00"></div></div><button type="button" id="videoAddCheck" class="outline">빈칸 만들기</button> <button type="button" id="videoClearChecks" class="softlink">추가한 빈칸 지우기</button></details>'+
 '<section id="videoAssignment" class="videoAssignment" aria-label="개별 일정 배정" hidden></section><div id="videoTables" aria-live="polite"></div>');
 $('#videoMonth').value=ref.slice(0,7);$('#videoMonth').min='1900-01';$('#videoMonth').max='2200-12';
 if(!english)$('#videoCourse').value=sub;
 const assignPanel=$('#videoAssignment'),table=$('#videoTables');
 function closeAssignment(){assignPanel.hidden=true;assignPanel.innerHTML='';error('')}
 function upcoming(d,t){return d&&wd(d)!==6&&(d>now()||d===now()&&t>=koreanMinutes())}
 function emptySlot(label,d,t,fixed,text='＋ 배정'){
  return !upcoming(d,t)?'—':
   '<button type="button" class="videoVacantBtn" data-video-date="'+d+'" data-video-time="'+t+'" data-video-fixed="'+(fixed?'1':'0')+
    '" aria-label="'+esc(label+' '+fmt(t)+' 개별 일정 배정')+'">'+text+'</button>'
 }
 function editableStudent(r,refs,t,fixed){
  const active=refs.filter(({d})=>upcoming(d,t));
  if(!active.length)return '<b>'+esc(studentName(r))+'</b>';
  const data=active.map(({id,d})=>id+':'+d).join(',');
  return '<button type="button" class="videoStudentEdit" data-video-edit="'+data+'" data-video-time="'+t+'" data-video-fixed="'+(fixed?'1':'0')+
   '" aria-label="'+esc(studentName(r)+' '+md(active[0].d)+' '+fmt(t)+' 개별 일정 변경 또는 취소')+'">'+esc(studentName(r))+'</button>'
 }
 async function persistVideo(action,payload,save,message,success,viewAfter){
  if(saving||access()!==scope)return;
  const fail=t=>{message.textContent=t};
  if(!online){refreshShared(true);return fail('공동 저장 연결을 확인한 뒤 다시 눌러 주세요.')}
  const rev=account.rev;
  cycle++;lockBook(true);save.disabled=true;message.textContent='저장 중이에요.';
  try{
   receive(await rpc(action,{...payload,rev}));historyList=[];
   render();closeAssignment();
   $('#videoMonth').value=payload.day.slice(0,7);
   switchView(viewAfter);toast(success);$('#videoViewNote').textContent+=' '+success;
  }catch(e){
   if(e.status===401){accountError(e);return}
   if(e.status===409){
    try{receive(await rpc('read'));render();if(modal.open){closeAssignment();redraw(false);error('다른 기기에서 기록이 바뀌었어요. 갱신된 시간표에서 다시 선택해 주세요.')}}catch(err){if(!accountError(err))fail(err.message)}
   }else fail(e.message);
  }finally{lockBook(false);save.disabled=false}
 }
 function openVideoEdit(raw,time,fixed){
  if(access()!==scope||saving)return;
  closeAssignment();
  const roster=new Map(videoViewRoster(db,scope,allowSubject,sub).filter(r=>!r.withdrawn).map(r=>[r.id,r]));
  if(view==='fixed'&&!english)for(const r of videoViewRoster(db,scope,allowSubject))if(!r.withdrawn)roster.set(r.id,r);
  const list=raw.split(',').flatMap(token=>{
   const [id,d]=token.split(':'),r=roster.get(Number(id));
   return r&&upcoming(d,time)?rulesFor(r).filter(a=>!!a.id&&a.start===time&&(!fixed||!a.date)&&videoRuleActive(r,a,d))
    .map(a=>({r,d,a,weekly:!r.once&&!a.date})):[];
  }).sort((a,b)=>a.d.localeCompare(b.d)||a.r.id-b.r.id);
  if(!list.length)return error('변경할 수 있는 예정 개별 일정이 없어요.');
  assignPanel.hidden=false;
  assignPanel.innerHTML='<div class="spread"><b>'+esc(studentName(list[0].r)+' · 개별 일정')+'</b><button type="button" id="videoCancelAssign" class="softlink">닫기</button></div>'+
   '<div class="allocationInputs"><div><label for="videoEditDay">변경을 시작할 수업</label><select id="videoEditDay">'+list.map(({r,d,a},i)=>
    '<option value="'+i+'">'+esc(md(d)+' '+fmt(time)+' · '+subjects[r.sub]+(list.some((x,j)=>j!==i&&x.d===d&&x.r.sub===r.sub)?' · 알림 '+(i+1):''))+'</option>'
   ).join('')+'</select></div><div><label for="videoEditScope">적용 범위</label><select id="videoEditScope"><option value="once">이번 한 번만</option><option value="weekly">이 날짜부터 매주</option></select></div></div>'+
   '<label for="videoEditOperation">할 일</label><select id="videoEditOperation"><option value="time">시작 시간 변경</option><option value="cancel">수업 취소</option></select>'+
   '<div id="videoEditTimeField"><label for="videoEditTime">새 시작 시간</label><input type="time" id="videoEditTime" value="'+clock(time)+'"></div>'+
   '<p id="videoEditSummary"></p><p id="videoAssignMessage" role="status"></p><button type="button" id="videoSaveEdit" class="primary">변경 저장</button>';
  const lesson=$('#videoEditDay'),range=$('#videoEditScope'),op=$('#videoEditOperation'),timeField=$('#videoEditTime'),message=$('#videoAssignMessage'),save=$('#videoSaveEdit');
  const current=()=>list[Number(lesson.value||0)];
  function describe(){
   const item=current(),cancel=op.value==='cancel',weekly=item.weekly&&range.value==='weekly';
   range.disabled=!item.weekly;if(!item.weekly)range.value='once';
   $('#videoEditTimeField').hidden=cancel;timeField.disabled=cancel;
   $('#videoEditSummary').textContent=md(item.d)+(weekly?'부터 같은 요일의 개별 일정을':' 한 번만 개별 일정을')+(cancel?' 취소해요.':' 변경해요.')+(cancel?' 지난 수업은 유지돼요. 취소한 날에 다른 개별 일정이 없으면 해당 개별 일정 출결도 해제돼요.':' 지난 일정과 출결은 그대로예요.');
   if(!item.weekly)$('#videoEditSummary').textContent+=' 한 번만 배정된 수업이에요.';
   else if(item.a.until)$('#videoEditSummary').textContent+=' '+md(item.a.until)+' 이후의 일정은 그대로예요.';
   save.textContent=cancel?'취소 확정':'변경 저장';save.classList.toggle('danger',cancel);message.textContent=''
  }
  $('#videoCancelAssign').onclick=closeAssignment;
  lesson.onchange=range.onchange=op.onchange=describe;
  save.onclick=()=>{
   const item=current(),repeat=item.weekly&&range.value==='weekly',cancel=op.value==='cancel';
   const t=timeField.value?parseTime(timeField.value):null;
   if(!cancel&&(t===null||t===time)){message.textContent='현재와 다른 시작 시간을 입력해 주세요.';return}
   return persistVideo('editVideo',{id:item.r.id,ruleId:item.a.id,day:item.d,repeat,change:cancel?{kind:'cancel'}:{kind:'time',time:t}},
    save,message,cancel?'개별 일정을 취소했어요.':'개별 일정 시작 시간을 바꿨어요.',repeat?'fixed':'month')
  };
  describe();assignPanel.scrollIntoView({block:'nearest',behavior:'smooth'});lesson.focus();
 }
 function openAssignment(d,time,fixed){
  if(access()!==scope||saving||wd(d)===6)return;
  closeAssignment();
  const chosenSub=view==='fixed'&&!english?-1:sub;
  const choices=videoViewRoster(db,scope,allowSubject,chosenSub).filter(r=>!r.once&&!r.withdrawn&&(!r.end||r.end>now()));
  const groups=new Map();
  for(const r of choices){
   const key=JSON.stringify([r.sub,r.name,r.studentKey??null,anchor(r)]);
   const rows=groups.get(key)||[];
   rows.push(r);groups.set(key,rows)
  }
  const students=[...groups.values()].sort((a,b)=>a[0].name.localeCompare(b[0].name,'ko')||a[0].sub-b[0].sub);
  assignPanel.hidden=false;
  if(!students.length){assignPanel.innerHTML='<p>배정할 수 있는 수강생이 없어요.</p>';return}
  assignPanel.innerHTML='<div class="spread"><b>'+esc((fixed?week[wd(d)]+'요일':md(d))+' '+fmt(time))+'</b><button type="button" id="videoCancelAssign" class="softlink">닫기</button></div>'+
   '<label for="videoStudentPick">학생 선택</label><select id="videoStudentPick"><option value="">학생을 골라 주세요</option>'+students.map(rows=>{
    const r=rows[0];return '<option value="'+r.id+'">'+esc(studentName(r)+' · '+groupDetail(rows))+'</option>'
   }).join('')+'</select><div class="allocationInputs"><div><label for="videoAssignDay">'+(fixed?'첫 수업일':'수업 날짜')+'</label><input id="videoAssignDay" type="date" min="'+now()+'" value="'+d+'" '+(fixed?'':'readonly')+'></div>'+
   '<div><label for="videoAssignRepeat">반복</label><select id="videoAssignRepeat"><option value="once">이번 한 번만</option><option value="weekly"'+(fixed?' selected':'')+'>이 날짜부터 매주</option></select></div></div>'+
   '<p>시작 5분 전 알림을 함께 등록해요. 등원 시간과 출결은 그대로예요.</p><p id="videoAssignMessage" role="status"></p><button type="button" id="videoSaveAssign" class="primary">배정 저장</button>';
  const message=$('#videoAssignMessage'),save=$('#videoSaveAssign'),pick=$('#videoStudentPick');
  $('#videoCancelAssign').onclick=closeAssignment;save.onclick=async()=>{
   if(saving||access()!==scope)return;
   const id=Number(pick.value),start=$('#videoAssignDay').value,repeat=$('#videoAssignRepeat').value==='weekly';
   const fail=t=>{message.textContent=t};
   if(!students.some(rows=>rows[0].id===id))return fail('학생을 골라 주세요.');
   if(!start||start<now()||wd(start)!==wd(d)||!fixed&&start!==d)return fail('같은 요일의 오늘 이후 날짜를 골라 주세요.');
   return persistVideo('assignVideo',{id,day:start,time,repeat},save,message,'개별 일정을 배정했어요.',repeat?'fixed':'month')
  };
  assignPanel.scrollIntoView({block:'nearest',behavior:'smooth'});pick.focus();
 }
 table.onclick=e=>{
  const button=e.target.closest('[data-video-date]');
  if(button){openAssignment(button.dataset.videoDate,+button.dataset.videoTime,button.dataset.videoFixed==='1');return}
  const name=e.target.closest('[data-video-edit]');
  if(name)openVideoEdit(name.dataset.videoEdit,+name.dataset.videoTime,name.dataset.videoFixed==='1');
 };
 function redraw(refresh=true){
  if(access()!==scope)return;
  const m=$('#videoMonth').value;
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)||+m.slice(0,4)<1900||+m.slice(0,4)>2200){$('#videoTables').textContent='조회할 월을 선택해 주세요.';return}
  ref=m+'-01';sub=english?0:+$('#videoCourse').value;
  const roster=videoViewRoster(db,scope,allowSubject,sub);
  const host=$('#videoTables');
  const match=r=>rosterNameMatches(r,query),notFound='<p>이 달의 개별 일정에서 해당 학생을 찾지 못했어요.</p>';
  const year=+m.slice(0,4);
  const closures=subjects.map((_,i)=>effectiveLessonClosures(year,i,schoolClosures,schoolHolidayOpenDays));
  const closureOn=(d,s)=>closures[s].filter(c=>c.start<=d&&c.end>=d).map(c=>c.label);
  const allSubjects=subjects.map((_,i)=>i).filter(i=>allowSubject(i));
  if(refresh&&typeof loadOfficialHolidays==='function'){
   const pending=loadOfficialHolidays(year);
   if(pending)pending.then(()=>{if(modal.open&&host.isConnected&&$('#videoMonth').value===m)redraw(false)})
  }
  if(view==='fixed'){
   const all=videoFixedRows(ref,videoViewRoster(db,scope,allowSubject),rulesFor,checks,true);
   const board=query?videoSearchFixed(all,match):all,scopeSubjects=english?[0]:allSubjects;
   const columns=new Map(board.weekdays.map(w=>[w,dates(ref,w)]));
   host.innerHTML=query&&!board.slots.length?notFound:renderFixedVideoTable(board,(w,t,entries)=>{
    if(query)return '';
    const busy=new Set(entries.flatMap(e=>e.days));
    const future=columns.get(w).filter(d=>upcoming(d,t));
    const free=future.filter(d=>!busy.has(d)&&scopeSubjects.some(i=>!closureOn(d,i).length));
    if(!free.length)return !entries.length&&future.length?'<small class="videoClosed">휴원</small>':'';
    if(!entries.length&&free.length===future.length)return emptySlot(week[w]+'요일',free[0],t,true);
    return '<div class="videoGaps"><small>빈자리</small>'+free.map(d=>emptySlot(md(d),d,t,false,'＋ '+ +d.slice(8)+'일')).join('')+'</div>'
   },editableStudent);
   return
  }
  const all=videoMonthRows(ref,roster,rulesFor,checks);
  const schedule=query?videoSearchMonth(all,match):all;
  const otherBusy=new Set();
  if(!english&&sub>=0){
   for(const g of videoMonthRows(ref,videoViewRoster(db,scope,allowSubject).filter(r=>r.sub!==sub),rulesFor))
    for(const slot of g.slots)for(const cell of slot.cells)if(cell.people.length)otherBusy.add(cell.d+'/'+slot.t)
  }
  function closedWithoutStudent(d){
   const scopes=sub<0?allSubjects:[sub];
   return scopes.every(i=>closureOn(d,i).length>0)
  }
  function isGap(cell,t){return !cell.people.length&&!closedWithoutStudent(cell.d)&&!otherBusy.has(cell.d+'/'+t)}
  const marksByDate=new Map();
  function videoMark(r,d){
   if(typeof videoEnrollmentKey!=='function')return r.marks[d];
   if(!marksByDate.has(d)){
    const marks=new Map();
    for(const x of roster){
     if(x.withdrawn||!valid(x,d)||typeof temporaryLesson==='function'&&temporaryLesson(x,d)?.mode==='skip')continue;
     marks.set(videoEnrollmentKey(x),x.marks[d])
    }
    for(const {r} of videoEntriesOn(roster,d))if(r.videoMarks?.[d])marks.set(videoEnrollmentKey(r),r.videoMarks[d]);
    marksByDate.set(d,marks)
   }
   return marksByDate.get(d).get(videoEnrollmentKey(r))
  }
  function renderCell(cell,t){
   if(query&&!cell.people.length)return '<td>—</td>';
   if(!cell.people.length&&otherBusy.has(cell.d+'/'+t))return '<td class="videoClosed">다른 과목 배정</td>';
   if(!cell.people.length)return '<td class="'+(isGap(cell,t)?'videoGap':'videoClosed')+'">'+(isGap(cell,t)?emptySlot(md(cell.d),cell.d,t,false):'휴원')+'</td>';
   return '<td>'+cell.people.map(r=>{
    const names=closureOn(cell.d,r.sub),mark=videoMark(r,cell.d);
    return '<span class="videoStudent">'+editableStudent(r,[{id:r.id,d:cell.d}],t,false)+(sub<0?'<small>'+subjects[r.sub]+'</small>':'')+
     (names.length?'<small class="videoClosed">휴원 · '+esc(names.join(', '))+'</small>':['x','o','n'].includes(mark)?'<small class="videoAbsent">결석</small>':'')+'</span>'
   }).join('')+'</td>'
  }
  const only=!query&&$('#videoOnlyGaps').checked;
  const content=schedule.map(g=>{
   const slots=only?g.slots.filter(x=>x.cells.some(cell=>isGap(cell,x.t))):g.slots;
   if(!slots.length)return '';
   return '<section class="videoWeek"><h3>'+week[g.w]+'요일</h3><div class="videoTableScroll" tabindex="0" aria-label="'+week[g.w]+'요일 개별 일정표"><table class="videoTable"><thead><tr><th scope="col">시작 시간</th>'+g.columns.map(d=>'<th scope="col">'+ +d.slice(8)+'일</th>').join('')+'</tr></thead><tbody>'+
    slots.map(x=>'<tr><th scope="row">'+fmt(x.t)+'</th>'+x.cells.map(cell=>renderCell(cell,x.t)).join('')+'</tr>').join('')+'</tbody></table></div></section>'
  }).join('');
  const status=typeof lessonHolidayStatus==='function'?lessonHolidayStatus(year):'';
  host.innerHTML=(status?'<p class="videoMonthNote">'+esc(status)+'</p>':'')+(content||(query?notFound:'<p>'+(schedule.length?'표시된 시간대에는 미배정 날짜가 없어요.':'이 달에 등록된 개별 일정이 없어요. 위에서 빈칸을 만들어 학생을 배정할 수 있어요.')+'</p>'));
 }
 function switchView(next){
  closeAssignment();view=next;
  const fixed=view==='fixed';
  for(const [id,active] of [['#videoFixedView',fixed],['#videoMonthlyView',!fixed]]){
   $(id).classList.toggle('on',active);$(id).setAttribute('aria-pressed',active)
  }
  if(!english)$('#videoCourseField').hidden=fixed;
  $('#videoGapField').hidden=fixed;
  $('#videoViewNote').textContent=fixed?(english?subjects[0]:'전체 과목')+' 시간표예요. 이름 아래 날짜는 그날에만 수업이 있다는 뜻이에요. ‘＋ 배정’은 매주, ‘＋ 날짜’는 그날 한 번으로 시작해요. 이름을 누르면 변경하거나 취소할 수 있어요.':'개별 일정 시작 시각 기준이에요. 빈칸에서 배정하고, 학생 이름을 누르면 변경하거나 취소할 수 있어요.';
  redraw()
 }
 $('#videoFixedView').onclick=()=>switchView('fixed');
 $('#videoMonthlyView').onclick=()=>switchView('month');
 const update=()=>{closeAssignment();redraw()};
 $('#videoMonth').onchange=$('#videoOnlyGaps').onchange=update;
 if(!english)$('#videoCourse').onchange=update;
 const searchButton=$('#videoStudentSearchBtn'),searchPanel=$('#videoStudentSearchPanel'),searchInput=$('#videoStudentSearch');
 searchButton.onclick=()=>{
  searchPanel.hidden=!searchPanel.hidden;searchButton.setAttribute('aria-expanded',String(!searchPanel.hidden));
  if(searchPanel.hidden){searchInput.value='';query='';update()}else searchInput.focus()
 };
 searchInput.oninput=()=>{query=searchInput.value.trim();update()};
 $('#videoAddCheck').onclick=()=>{
  const raw=$('#videoStart').value;
  if(!/^\d{2}:\d{2}$/.test(raw))return error('시작 시각을 선택해 주세요.');
  const [h,m]=raw.split(':').map(Number),t=h*60+m,w=+$('#videoWeek').value;
  if(w===6)return error('토요일에는 개별 일정을 배정하지 않아요.');
  if(query){query='';searchInput.value=''}
  if(!checks.some(x=>x.w===w&&x.t===t))checks.push({w,t});
  closeAssignment();redraw()
 };
 $('#videoClearChecks').onclick=()=>{checks=[];closeAssignment();redraw()};
 switchView('fixed')
}
for(const id of ['videoTimetableBtn','teacherVideoTimetableBtn']){
 const button=document.getElementById(id);
 if(button)button.onclick=videoTimetable;
}
