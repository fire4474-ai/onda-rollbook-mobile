'use strict';
// Use the same enrollment key and dated occurrences as the attendance sheet.
function memoEligible(r){
 return !!r&&!r.withdrawn&&selected(r)&&allowSubject(r.sub)
}
function memoRoster(d){
 const groups=new Map(),agenda=new Map();
 for(const item of attendanceOn(d)){
  const key=videoEnrollmentKey(item.r);
  if(!item.videoOnly||!agenda.has(key))agenda.set(key,item)
 }
 for(const r of db){
  if(!memoEligible(r))continue;
  const key=videoEnrollmentKey(r),item=agenda.get(key);
  if(!item&&r.end&&r.end<=now()&&!rulesFor(r).some(a=>a.independent&&(!a.until||a.until>now())))continue;
  if(!groups.has(key))groups.set(key,{r:item?.r||r,item,rows:[]});
  groups.get(key).rows.push(r)
 }
 return [...groups.values()].sort((a,b)=>(a.item?.time??1440)-(b.item?.time??1440)||a.r.name.localeCompare(b.r.name,'ko')||a.r.sub-b.r.sub)
}
function memoOccurrence(r,d){
 if(!d||!memoEligible(r))return;
 const course=enrollmentRows(r),regulars=course.filter(x=>valid(x,d)&&(typeof temporaryLesson!=='function'||temporaryLesson(x,d)?.mode!=='skip'));
 const items=attendanceOn(d,regulars,course);
 return items.find(o=>!o.videoOnly&&o.r.id===r.id)||items.find(o=>!o.videoOnly)||items[0]
}
function memoLessonText(item){
 if(!item)return '이날 수업 없음';
 const {r,videoOnly,time}=item;
 return (videoOnly?'개별 일정 ':'')+(!videoOnly&&r.provisional?'시간 확인 필요':fmt(time))
}
function memoCaption(r){
 return '<b>'+esc(studentName(r))+'</b><span>'+subjects[r.sub]+'</span>'
}
function memoBack(label,go){
 const header=modal.querySelector('form > .spread');
 header.insertAdjacentHTML('afterend','<button type="button" class="softlink memoReturn" id="memoBack">'+esc(label)+'</button>');
 $('#memoBack').onclick=go;
 if(label==='학생 메뉴'&&typeof memoNav!=='undefined'&&memoNav.previousMenu())$('#memoBack').hidden=true;
 modal.scrollTop=0
}
function memoStep(r,d,title,body,save,action){
 show(title,'<div class="memoWho">'+memoCaption(r)+'<button id="memoActions" class="softlink" type="button">학생 메뉴</button></div>'+body,save,action);
 $('#memoActions').onclick=()=>memoHome(r,d);
 modal.scrollTop=0
}
function memoRegister(name,back,preset={}){
 if(typeof memoNav!=='undefined')memoNav.registration();
 scheduleForm(null,now());
 if(Number.isInteger(preset.sub)&&preset.sub>=0&&allowSubject(preset.sub)){
  const subject=$('#subject');subject.value=String(preset.sub);subject.dispatchEvent(new Event('change'))
 }
 if(preset.days?.length)for(const b of modal.querySelectorAll('[data-pday]')){
  if(preset.days.includes(+b.dataset.pday)!==(b.getAttribute('aria-pressed')==='true'))b.click()
 }
 if(preset.time!==undefined)for(const w of weekOrder){
  const field=$('#ts'+w);field.value=clock(preset.time);field.oninput()
 }
 if(name){$('#nm').value=name.slice(0,20);$('#nm').oninput()}
 memoBack('메모장으로 돌아가기',back)
}
function memoPicker(d,query='',choose=null,title='어떤 학생인가요?',draft=''){
 const roster=memoRoster(d);
 show('출석부 메모장',memoTabs(false)+'<div class="memoPick"><label for="memoSearch">'+esc(title)+'</label>'+
  '<div class="memoFind"><input type="search" id="memoSearch" placeholder="학생 이름 검색" maxlength="40" autocomplete="off"><button type="button" class="outline" id="memoNew">학생 추가</button></div>'+
  '<div class="memoListHead"><span>'+md(d)+' · '+(subjects[selectedSub]||'전체 과목')+'</span><span id="memoCount" aria-live="polite"></span></div><div id="memoPeople"></div></div>');
 const field=$('#memoSearch'),list=$('#memoPeople');
 field.value=query;
 function refresh(){
  const found=roster.filter(g=>rosterNameMatches(g.r,field.value));
  $('#memoCount').textContent=found.length+'건';
  list.innerHTML=found.map(({r,item,rows})=>{
   const days=[...new Set(rows.filter(x=>!x.once&&!x.withdrawn&&(!x.end||x.end>now())).map(x=>x.w))].sort((a,b)=>weekOrder.indexOf(a)-weekOrder.indexOf(b));
   const label=item?memoLessonText(item):r.once?md(r.start)+' 한 번':days.length?days.map(w=>week[w]).join('·'):'개별 일정';
   return '<button type="button" data-memo-person="'+r.id+'">'+memoCaption(r)+'<small class="'+(item?'isLesson':'')+'">'+label+'</small></button>'
  }).join('')||'<p class="memoHint">일치하는 학생이 없어요. 이름을 확인하거나 학생 추가를 선택해 주세요.</p>';
  list.scrollTop=0;
  for(const b of list.querySelectorAll('[data-memo-person]'))b.onclick=()=>{
   const r=found.find(g=>g.r.id===+b.dataset.memoPerson)?.r;
   if(memoEligible(r))choose?choose(r):memoHome(r,d)
  }
 }
 field.oninput=refresh;
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();const options=list.querySelectorAll('[data-memo-person]');if(options.length===1)options[0].click()}};
 $('#memoNew').onclick=()=>memoRegister(field.value.trim(),()=>memoPicker(d,field.value,choose,title,draft));
 $('#memoWrite').onclick=()=>memoForm(null,d,draft||field.value.trim());
 refresh();modal.scrollTop=0
}
const memoIcons={
 absent:'M6 4h12a2 2 0 0 1 2 2v14H4V6a2 2 0 0 1 2-2M8 2v4m8-4v4M4 9h16m-10 3 4 4m0-4-4 4',
 book:'M7 4h10a3 3 0 0 1 3 3v13H4V7a3 3 0 0 1 3-3M8 2v4m8-4v4M4 9h16m-8 3v5m-2.5-2.5h5',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
 week:'M4 5h16v15H4zM8 3v4m8-4v4M4 10h16M8 13v.5m4-.5v.5m4-.5v.5M8 17v.2m4-.2v.2',
 video:'M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2M16 10l6-3v10l-6-3',
 add:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M19 8v6m-3-3h6',
 bell:'M6 11a6 6 0 1 1 12 0v3l2 3H4l2-3zM10 20q2 3 4 0M12 3v2',
 note:'M13 4H4v16h16v-9M9 12l10-10 3 3-10 10-4 1z'
};
function memoActionsFor(r){
 const regular=!r.once,video=!demo&&featureOn('video')&&(realDirector()||isTeacher()&&r.sub===0);
 return [
  ['absent','결석'],['book','보강 예약'],['time','등원 시간 변경'],
  ...(regular?[['week','수업 요일 변경']]:[]),
  ...(video?[['video','개별 일정 변경']]:[]),['add','학생 추가'],
  ...(demo||realDirector()?[['bell','알림 설정']]:[]),['note','기타 메모']
 ]
}
function memoHome(r=null,d=day,draft=''){
 if(typeof memoNav!=='undefined')memoNav.start(r,d);
 if(!r)return memoPicker(d,'',null,'어떤 학생인가요?',draft);
 if(!memoEligible(r))return;
 const item=memoOccurrence(r,d);
 const actions=memoActionsFor(r);
 show('출석부 메모장',memoTabs(false)+'<div class="memoWho">'+memoCaption(r)+'<button type="button" class="softlink" id="memoOther">학생 바꾸기</button></div>'+
  '<div class="memoSelected">'+md(d)+' · '+memoLessonText(item)+'</div>'+
  '<div class="memoGrid">'+actions.map(([key,text])=>'<button type="button" data-memo-action="'+key+'"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+memoIcons[key]+'"/></svg>'+text+'</button>').join('')+'</div>'+
  '<button type="button" class="memoMore" id="memoSettings"><b>학생 설정</b><small>'+(isTeacher()?'':(realDirector()?'수강 과목 · ':'')+'이름 색상 · ')+'수업 횟수 · 퇴원</small></button>');
 $('#memoOther').onclick=()=>memoPicker(d);
 $('#memoWrite').onclick=()=>memoForm(r,d,draft);
 $('#memoSettings').onclick=()=>{
  openStudentSettings(item?.r||r,d);
  memoBack('학생 메뉴',()=>memoHome(r,d))
 };
 const go={
  absent:()=>memoAbsence(r,d),book:()=>memoBookings(r,d),
  time:()=>memoPickLesson(r,d,'time'),week:()=>memoWeek(r,d),
  video:()=>memoVideo(r,d),add:()=>memoRegister('',()=>memoHome(r,d)),
  bell:()=>memoPickLesson(r,d,'bell'),note:()=>memoNotes(r,d)
 };
 for(const b of modal.querySelectorAll('[data-memo-action]'))b.onclick=()=>{
  const key=b.dataset.memoAction;
  if(memoEligible(r)&&memoActionsFor(r).some(([k])=>k===key))go[key]()
 };
 modal.scrollTop=0
}
function memoDateInput(id,label,d,min=''){
 return '<label for="'+id+'">'+label+'</label><input type="date" required id="'+id+'" min="'+(min||'1900-01-01')+'" max="2200-12-31" value="'+d+'">'
}
function memoDateChoices(choices){
 return '<div class="memoDates">'+choices.map(([d,label])=>'<button type="button" data-memo-date="'+d+'">'+esc(label)+'</button>').join('')+'</div>'
}
function memoBindDates(id,changed){
 const field=$('#'+id),options=modal.querySelectorAll('[data-memo-date]');
 function update(){
  for(const b of options)b.setAttribute('aria-pressed',b.dataset.memoDate===field.value);
  error('');changed(field.value)
 }
 for(const b of options)b.onclick=()=>{field.value=b.dataset.memoDate;update()};
 field.onchange=update;update()
}
function memoNextLessons(r,start,regularOnly=false){
 const list=[];
 for(let n=0;n<28&&list.length<4;n++){
  const d=shift(start,n),item=memoOccurrence(r,d);
  if(item&&(!regularOnly||!item.videoOnly))list.push([d,md(d)])
 }
 return list
}
function memoPickLesson(r,d,kind){
 const time=kind==='time';
 if(!time&&!demo&&!realDirector())return;
 function open(item,dt){
  if(time){
   if(item.videoOnly)return error('개별 일정 변경에서 시간을 정해 주세요.');
   if(item.r.provisional&&isTeacher())return error('먼저 원장님이 등원 시간을 확인해야 해요.');
   timeEdit(item.r,dt)
  }else alarmEdit(item.r,dt);
  memoBack('다른 날짜 선택',pick)
 }
 function pick(){
  const opts=memoNextLessons(r,d,time);
  memoStep(r,d,time?'등원 시간 변경':'알림 설정',memoDateChoices(opts)+memoDateInput('memoWhen','수업 날짜',d)+'<p id="memoMatch" class="memoHint"></p>',()=>{
   const dt=$('#memoWhen').value,lesson=memoOccurrence(r,dt);
   if(lesson)open(lesson,dt)
  },time?'시간 선택':'알림 보기');
  memoBindDates('memoWhen',dt=>{
   const item=memoOccurrence(r,dt),regular=time&&item?.videoOnly;
   $('#memoMatch').textContent=regular?'개별 일정만 있는 날이에요. 정규 수업 날짜를 골라 주세요.':memoLessonText(item);
   modal.querySelector('[type=submit]').disabled=!item||!!regular
  })
 }
 const item=memoOccurrence(r,d);
 if(item&&(!time||!item.videoOnly)&&!(time&&item.r.provisional&&isTeacher()))open(item,d);else pick()
}
function memoReserve(r,from,back){
 if(!memoEligible(r)||r.marks[from]!=='x')return error('결석 기록을 다시 확인해 주세요.');
 if(r.provisional)return error('수업 시간을 먼저 확인해 주세요.');
 reserve(r,from);
 memoBack('메모장으로 돌아가기',back)
}
function memoBookings(r,d){
 const key=videoEnrollmentKey(r);
 const list=pending().filter(o=>memoEligible(o.r)&&videoEnrollmentKey(o.r)===key)
  .sort((a,b)=>Number(!!booking(a.r,a.d))-Number(!!booking(b.r,b.d))||b.d.localeCompare(a.d));
 const back=()=>memoHome(r,d);
 if(list.length===1&&!list[0].r.provisional)return memoReserve(list[0].r,list[0].d,back);
 memoStep(r,d,'보강 예약',list.length?'<p>어느 결석일의 보강인가요?</p><div class="memoChoices">'+list.map(({r:x,d:from},i)=>{
  const k=booking(x,from),progress=typeof splitStatus==='function'&&splitStatus(x,from);
  return '<button type="button" class="outline" data-waiting="'+i+'"><b>'+md(from)+' 결석</b><span>'+(progress?'남은 '+progress.left+'분 · '+(progress.free?progress.free+'분 예약 가능':'예약 변경'):k?md(k.date)+' '+fmt(k.start)+' 예약 변경':'보강 예약')+'</span></button>'
 }).join('')+'</div>':'<p>보강을 기다리는 정규 수업 결석이 없어요.</p><button type="button" id="memoMarkFirst" class="outline">결석 기록하기</button>');
 if(!list.length)$('#memoMarkFirst').onclick=()=>memoAbsence(r,d);
 for(const b of modal.querySelectorAll('[data-waiting]'))b.onclick=()=>{
  const x=list[+b.dataset.waiting];memoReserve(x.r,x.d,()=>memoBookings(r,d))
 }
}
function memoAfterAbsence(id,from){
 const live=db.find(x=>x.id===id);
 if(!memoEligible(live)||live.marks[from]!=='x'||booking(live,from))return;
 show('결석을 저장했어요.','<div class="memoConfirm"><b>'+esc(studentName(live))+' · '+subjects[live.sub]+'</b>'+md(from)+' '+(live.provisional?'':fmt(at(live,from)))+' 결석</div>'+
  '<p>보강 날짜도 잡으시겠어요?</p><div class="memoPair"><button type="button" id="memoLater" class="outline">나중에</button><button type="button" id="memoReserveNow" class="primary">지금 예약하기</button></div>'+
  '<p class="memoHint">나중에 보강 전광판에서도 예약할 수 있어요.</p>');
 $('#memoLater').onclick=()=>modal.close();
 $('#memoReserveNow').onclick=()=>memoReserve(live,from,()=>memoHome(live,from));
 modal.scrollTop=0
}
// The active subject tab limits the starting row, not the other lessons a
// staff member is allowed to mark. A name alone never links two courses.
function absencePlan(r,dt,source='memo'){
 const list=allRows();
 const allowed=!!dt&&!!r&&!r.withdrawn&&allowSubject(r.sub)&&list.includes(r);
 const linked=allowed?list.filter(x=>allowSubject(x.sub)&&(r.studentKey
  ?x.studentKey===r.studentKey
  :videoEnrollmentKey(x)===videoEnrollmentKey(r)&&x.tag===r.tag)):[];
 const roster=linked.filter(x=>!x.withdrawn);
 const occurrences=attendanceOn(dt,roster.filter(x=>valid(x,dt)),roster.filter(x=>!x.camp),true);
 const lessons=occurrences.map(o=>{
  const state=o.state,book=!o.videoOnly&&booking(o.r,dt);
  const lock=closedForLesson(o.r.sub,dt)?'휴원':state==='p'?'출석':state==='o'?'보강 완료':
   state==='n'?'보강 없음':state==='x'?(book?'결석 · 보강 예약':'이미 결석'):book?'보강 예약':state?'처리 완료':'';
  return {...o,lock}
 });
 const target=lessons.find(o=>o.r===r&&o.videoOnly===(source==='video'))||
  (source==='memo'?lessons.find(o=>videoEnrollmentKey(o.r)===videoEnrollmentKey(r)):undefined);
 const owners=new Map(linked.map(x=>[x.id,x]));
 const makeups=bookings.filter(k=>k.date===dt&&owners.get(k.id)?.sub===k.sub)
  .sort((a,b)=>a.start-b.start)
  .map(k=>({sub:k.sub,time:k.start,from:k.from,done:k.split?.done??(owners.get(k.id).marks[k.from]==='o'),minutes:k.split?k.length:null}));
 const multiple=lessons.length>1||lessons.length===1&&!target;
 const signature=JSON.stringify([dt,account?.stamp,demo,target?.key,lessons.map(o=>
  [o.key,o.r.id,o.r.studentKey,o.r.sub,subjects[o.r.sub],studentName(o.r),o.time,duration(o.r),o.lock,o.state]),makeups]);
 return {lessons,target,multiple,makeups,signature,dt}
}
function absenceSubject(o){
 return esc(subjects[o.r.sub])+(o.r.camp?' · 특강 '+esc(campOf(o.r)?.title||''):'')
}
function absenceBookings(plan){
 if(!plan.makeups.length)return '';
 return '<div class="absenceBooked"><b>이날 보강은 그대로 유지돼요.</b>'+plan.makeups.map(k=>
  '<div>'+esc(subjects[k.sub])+' · '+fmt(k.time)+(k.minutes?' · '+k.minutes+'분':'')+' · '+(k.done?'보강 완료':'보강 예약')+'</div>').join('')+'</div>'
}
function absencePicker(plan,host,submit){
 const {lessons,target,dt}=plan,available=lessons.filter(o=>!o.lock);
 host.innerHTML='<fieldset class="absencePick"><legend>어떤 수업을 결석하나요?</legend>'+
  (!target?'<p class="memoHint">선택한 과목은 이날 수업이 없어요.</p>':'')+
  (available.length>1?'<label class="choice absenceAll"><input type="checkbox" id="absenceAll">'+
   (dt===now()?'오늘':'이날')+' 수업 전체 선택</label>':'')+
  lessons.map((o,i)=>'<label class="choice absenceRow"><input type="checkbox" data-absence="'+i+'"'+
   (o.lock?' disabled':o===target?' checked':'')+'><span>'+absenceSubject(o)+'<small>'+memoLessonText(o)+'</small></span>'+
   (o.lock?'<em>'+o.lock+'</em>':'')+'</label>').join('')+'</fieldset>'+absenceBookings(plan);
 const all=host.querySelector('#absenceAll'),boxes=[...host.querySelectorAll('[data-absence]')];
 const chosen=()=>boxes.filter(b=>b.checked&&!b.disabled).map(b=>+b.dataset.absence);
 function change(){
  const n=chosen().length;
  if(all){all.checked=n===available.length;all.indeterminate=n>0&&!all.checked}
  submit.disabled=n===0;
  submit.textContent=n?'결석 '+n+'건 저장하기':available.length?'결석할 수업을 선택해 주세요':'저장할 수업이 없어요';
  error('')
 }
 if(all)all.onchange=()=>{for(const b of boxes)if(!b.disabled)b.checked=all.checked;change()};
 for(const b of boxes)b.onchange=change;
 change();
 return chosen
}
// Keep one-click daily marking for a single unmarked lesson. A second click
// on an existing absence still goes through the cancellation controls.
function dailyAbsence(r,d,videoOnly){
 const source=videoOnly?'video':'regular',plan=absencePlan(r,d,source);
 if(!plan.target){
  toast('수업이 변경됐어요. 시간표를 다시 확인해 주세요.');return true
 }
 if(plan.target.state==='x'){
  if(!videoOnly&&booking(r,d))return false; // Existing cancellation also confirms the booking.
  show('결석 표시를 취소할까요?','<p>'+esc(studentName(r))+' · '+absenceSubject(plan.target)+'<br>'+md(d)+' '+memoLessonText(plan.target)+'</p>',()=>{
   const live=absencePlan(r,d,source);
   if(live.signature!==plan.signature||live.target?.state!=='x')return error('수업이 변경됐어요. 다시 확인해 주세요.');
   return commit(()=>recordPresence(live.target,d,''),studentName(r)+' · 결석 표시를 취소했어요.')
  },'이 수업만 결석 취소');
  return true
 }
 if(!plan.multiple&&!plan.target.lock)return false;
 memoAbsence(r,d,source);
 return true
}
function memoBatchResult(chosen,dt){
 const waiting=chosen.flatMap(o=>{
  const r=allRows().find(x=>x.id===o.r.id&&x.sub===o.r.sub&&x.studentKey===o.r.studentKey);
  if(o.videoOnly||!r||!allowSubject(r.sub)||r.marks[dt]!=='x'||booking(r,dt)||r.camp&&!canCampMakeup(r,now()))return [];
  return [{...o,r}]
 });
 if(!waiting.length)return;
 show('결석 '+chosen.length+'건을 저장했어요.','<div class="memoWho"><b>'+esc(studentName(waiting[0].r))+'</b> '+md(dt)+'</div>'+
  '<p class="memoHint">보강은 수업별로 정해 주세요. 나중에 보강 관리에서도 정할 수 있어요.</p>'+
  waiting.map(o=>'<div class="absenceFollow"><b>'+absenceSubject(o)+' · '+memoLessonText(o)+'</b><div>'+
   (o.r.provisional?'':('<button class="outline" type="button" data-act="reserve" data-id="'+o.r.id+'" data-day="'+dt+'">보강 예약</button>'))+
   makeupWaiveButton(o.r,dt)+'</div></div>').join('')+
  '<button type="button" id="memoLater" class="primary">나중에</button>');
 $('#memoLater').onclick=()=>modal.close()
}
function memoAbsence(r,d,source='memo'){
 const fromMemo=source==='memo';
 let reviewed,chosen,submitting=false;
 const container='<div id="memoAbsentInfo" aria-live="polite"></div>';
 if(fromMemo){
  const choices=[[now(),'오늘'],[shift(now(),1),'내일']];
  const next=memoNextLessons(r,d).find(([dt])=>!choices.some(([x])=>x===dt));
  if(next)choices.push(next);
  memoStep(r,d,'결석',memoDateChoices(choices)+memoDateInput('memoAbsentDate','결석 날짜',d)+container,save,'결석 저장')
 }else{
  show('결석','<div class="memoWho"><b>'+esc(studentName(r))+'</b> '+md(d)+'</div>'+container,save,'결석 저장')
 }
 const submit=modal.querySelector('[type=submit]'),info=$('#memoAbsentInfo');
 function update(dt){
  reviewed=absencePlan(r,dt,source);
  if(reviewed.multiple){
   chosen=absencePicker(reviewed,info,submit);
   return
  }
  const item=reviewed.target;
  const blocked=!item?'이날 수업이 없어요. 수업 날짜를 선택해 주세요.':
   item.lock==='휴원'?'휴원일이에요. 날짜를 확인해 주세요.':
   item.state==='x'?'이미 결석으로 기록했어요.':item.state==='o'?'이미 보강을 마친 수업이에요.':item.state==='n'?'보강 없음으로 처리한 결석이에요.':
   item.lock&&item.state!=='p'?'보강 예약을 먼저 확인해 주세요.':'';
  submit.disabled=!!blocked;
  submit.textContent=item?.state==='p'?'출석을 결석으로 변경':item?.videoOnly?'개별 일정 결석 저장':'결석 저장';
  info.innerHTML=(item?'<div class="memoConfirm"><b>'+md(dt)+' · '+memoLessonText(item)+'</b>'+(item.videoOnly?'개별 일정 결석만 기록해요. 등원 보강은 추가하지 않아요.':esc(subjects[r.sub])+' · '+duration(item.r)+'분')+'</div>':'')+
   (blocked?'<p class="memoHint">'+blocked+'</p>':item.state==='p'?'<label class="choice"><input id="memoReplace" type="checkbox">기존 출석을 결석으로 바꿔요.</label>':'')+
   (item?.state==='x'&&!item.videoOnly?'<button class="outline" type="button" id="memoExistingBooking">보강 예약 보기</button>':'')+absenceBookings(reviewed);
  if(item?.state==='x'&&!item.videoOnly)$('#memoExistingBooking').onclick=()=>memoReserve(item.r,dt,()=>memoHome(r,dt))
 }
 async function save(){
  if(submitting||saving)return;
  const dt=fromMemo?$('#memoAbsentDate').value:d,live=absencePlan(r,dt,source);
  if(live.signature!==reviewed.signature||live.lessons.some((o,i)=>o.r!==reviewed.lessons[i].r)){
   update(dt);return error('수업이 변경됐어요. 다시 확인해 주세요.')
  }
  const picks=live.multiple?chosen().map(i=>live.lessons[i]):[live.target];
  const replace=!live.multiple&&live.target?.lock==='출석';
  if(replace&&!$('#memoReplace')?.checked)return error('기존 출석을 바꿔도 되는지 확인해 주세요.');
  if(!picks.length||new Set(picks).size!==picks.length||picks.some(o=>!o||o.lock&&!replace))return error('결석할 수업을 다시 선택해 주세요.');
  const focus=picks.includes(live.target)?live.target:picks[0];
  const message=studentName(focus.r)+' · '+md(dt)+(live.multiple?' 결석 '+picks.length+'건을 저장했어요.':focus.videoOnly?' 개별 일정 결석을 기록했어요.':' 결석을 기록했어요.');
  submitting=true;
  try{
   const ok=await commit(()=>{
    for(const o of picks)recordPresence(o,dt,'x');
    day=dt;globalThis.weeklyMode=false;monthly=false;viewTime=focus.time
   },message);
   if(ok===false||!fromMemo)return;
   if(live.multiple)memoBatchResult(picks,dt);
   else if(!focus.videoOnly&&!focus.r.provisional)memoAfterAbsence(focus.r.id,dt)
  }finally{submitting=false}
 }
 if(fromMemo)memoBindDates('memoAbsentDate',update);else update(d)
}
function memoNotes(r,d){
 const course=enrollmentRows(r).filter(memoEligible);
 const logs=course.flatMap(x=>Object.entries(x.notes||{}).map(([dt,text])=>({dt,text,x}))).sort((a,b)=>b.dt.localeCompare(a.dt));
 const prior=logs.find(o=>o.dt===d);
 const owner=prior?.x||memoOccurrence(r,d)?.r||r;
 memoStep(r,d,'기타 메모','<label for="memoNote">'+md(d)+' 메모</label><textarea id="memoNote" rows="4" maxlength="350" required placeholder="수업 중 기억할 내용을 적어 주세요."></textarea>'+
  '<p class="memoHint">원장님과 담당 과목 선생님이 함께 볼 수 있어요. 출결과 시간표는 바뀌지 않아요.</p>'+
  (logs.length?'<details class="past"><summary>저장한 메모</summary>'+logs.map(({dt,text})=>'<button class="memoSaved" type="button" data-note-day="'+dt+'"><b>'+dt.slice(0,4)+'년 '+md(dt)+'</b><span>'+esc(text)+'</span></button>').join('')+'</details>':''),()=>{
  const text=$('#memoNote').value.trim();
  if(!text)return error('메모 내용을 적어 주세요.');
  if(!memoEligible(owner)||!db.includes(owner))return error('학생을 다시 선택해 주세요.');
  if(prior?.text===text)return typeof memoNav!=='undefined'?memoNav.back():modal.close();
  commit(()=>{(owner.notes??={})[d]=text},studentName(r)+' · '+md(d)+' 메모를 저장했어요.')
 },prior?'메모 수정 저장':'메모 저장');
 const note=$('#memoNote');note.value=prior?.text||'';
 if(typeof memoNav!=='undefined')memoNav.refill();
 for(const b of modal.querySelectorAll('[data-note-day]'))b.onclick=()=>{
  if(note.value!==(prior?.text||''))return error('지금 작성 중인 내용을 먼저 저장해 주세요.');
  memoNotes(r,b.dataset.noteDay)
 }
}
// Both entry modes use the server's read-only preview and revision-checked save.
async function memoReviewChange(r,change,again){
 if(!memoEligible(r)||!account||saving||demo)return;
 const form=modal.querySelector('form'),button=modal.querySelector('[type=submit]');
 const request={id:r.id,rev:account.rev,change},epoch=cycle;
 if(button.disabled)return;
 error('');
 const fingerprint=()=>JSON.stringify([[...new FormData(form).entries()],Array.from(form.querySelectorAll('[aria-pressed]'),b=>b.getAttribute('aria-pressed'))]);
 const snapshot=fingerprint();
 button.disabled=true;
 try{
  const {plan,rev}=await rpc('memoSchedule',{...request,confirm:false});
  if(!form.isConnected||!modal.open||epoch!==cycle||!memoEligible(r))return;
  if(snapshot!==fingerprint())return error('입력한 내용이 바뀌었어요. 다시 확인해 주세요.');
  const roomDetail=change.kind==='week'&&change.roomChoices?.some(c=>c.room===null)?'<p class="needNote">나중에 교실 배정: '+change.roomChoices.filter(c=>c.room===null).map(c=>week[c.w]+'요일').join(' · ')+'</p>':'';
  const detail=plan.kind==='week'?
   '<div class="changePreview">'+weeklyChangeSummary(plan.from,plan.before,plan.after)+'</div><p class="memoHint">정규 수업만 바꿔요. 개별 일정과 이전 출결은 그대로예요.</p>':
   '<div class="memoConfirm"><b>'+md(plan.from)+' '+fmt(plan.beforeTime)+' 수업을</b>'+md(plan.to)+' '+fmt(plan.afterTime)+'로 옮겨요.<br>'+(plan.repeat?'변경한 날짜부터 매주'+(plan.until?' · '+md(plan.until)+' 전까지':''):'이번 한 번만')+'</div><p class="memoHint">등원 시간은 그대로예요. 다른 날짜로 옮기면 기존 날짜의 개별 일정 출결이 해제돼요.</p>';
  show('변경 내용을 확인해 주세요','<div class="memoWho">'+memoCaption(r)+'</div>'+detail+roomDetail+'<button type="button" class="outline" id="memoRevise">다시 선택</button>',
   ()=>saveMemoSchedule({...request,rev}),'변경 확정');
  $('#memoRevise').onclick=again;modal.scrollTop=0
 }catch(e){
  if(!form.isConnected||!modal.open||epoch!==cycle)return;
  if(e.status===409){modal.close();toast(e.message);refreshShared(true)}
  else if(e.status===401)accountError(e);else error(e.message)
 }finally{button.disabled=false}
}
function memoWeek(r,d,preset={}){
 const base=preset.from||(d<now()?now():d),course=enrollmentRows(r).filter(x=>memoEligible(x)&&!x.once);
 if(!course.length)return error('정규 수업을 선택해 주세요.');
 if(demo)return scheduleForm(r,base);
 const today=now(),monday=shift(today,7-(wd(today)+6)%7);
 const rowsAt=dt=>course.filter(x=>valid(x,nextDay(dt,x.w))).sort((a,b)=>weekOrder.indexOf(a.w)-weekOrder.indexOf(b.w));
 const selectedDays=new Set(preset.days||rowsAt(base).map(x=>x.w));
 let all=preset.allTime??(preset.time!==undefined),touched=!!preset.days;
 memoStep(r,d,'수업 요일 변경','<p id="memoCurrentWeek" class="memoHint"></p>'+
  '<fieldset class="memoField"><legend>변경할 요일을 모두 선택하세요</legend><div class="memoDays">'+weekOrder.map(w=>'<button type="button" name="weekday" data-memo-week="'+w+'" aria-label="'+week[w]+'요일">'+week[w]+'</button>').join('')+'</div></fieldset>'+
  '<div class="memoPair" id="memoHours"><button type="button" id="memoKeep">기존 시간 유지</button><button type="button" id="memoChangeTime">시간 변경</button></div>'+
  '<div id="memoStartBox"><label for="memoStartTime" id="memoStartLabel"></label><input type="time" id="memoStartTime" name="time"></div>'+
  '<fieldset class="memoField"><legend>언제부터 적용할까요?</legend>'+memoDateChoices([[today,'오늘부터'],[monday,'다음 주부터']])+
  memoDateInput('memoApplyDate','적용 시작일 직접 선택',base,today)+'</fieldset><div id="memoWeekRooms" hidden></div>',review,'변경 내용 확인');
 const start=$('#memoStartTime'),from=$('#memoApplyDate');
 from.name='from';
 if(preset.time!==undefined)start.value=clock(preset.time);
 function sync(dt){
  const rows=dt?rowsAt(dt):[],times=rows.map(x=>regular(x,nextDay(dt,x.w)));
  if(!touched&&dt){selectedDays.clear();rows.forEach(x=>selectedDays.add(x.w))}
  $('#memoCurrentWeek').textContent=rows.length?'현재 '+rows.map((x,i)=>week[x.w]+' '+clock(times[i])).join(' · '):'이 날짜에는 적용할 정규 수업이 없어요.';
  for(const b of modal.querySelectorAll('[data-memo-week]'))b.setAttribute('aria-pressed',selectedDays.has(+b.dataset.memoWeek));
  const added=weekOrder.filter(w=>selectedDays.has(w)&&!rows.some(x=>x.w===w));
  if(typeof classrooms!=='undefined')classrooms.registrationFields($('#memoWeekRooms'),r.sub,dt?added.map(w=>({w,start:nextDay(dt,w)})):[]);
  const needTime=all||!!(added.length&&new Set(times).size>1);
  $('#memoKeep').setAttribute('aria-pressed',!all);$('#memoChangeTime').setAttribute('aria-pressed',all);
  $('#memoStartBox').hidden=!needTime;start.required=needTime;start.disabled=!needTime;
  $('#memoStartLabel').textContent=all?'선택한 모든 요일의 시작 시간':'추가한 요일의 시작 시간';
  modal.querySelector('[type=submit]').disabled=!rows.length||!selectedDays.size;
  error('')
 }
 for(const b of modal.querySelectorAll('[data-memo-week]'))b.onclick=()=>{
  const w=+b.dataset.memoWeek;
  touched=true;selectedDays.has(w)?selectedDays.delete(w):selectedDays.add(w);sync(from.value)
 };
 $('#memoKeep').onclick=()=>{all=false;sync(from.value)};
 $('#memoChangeTime').onclick=()=>{all=true;sync(from.value);start.focus()};
 memoBindDates('memoApplyDate',sync);
 function review(){
  const dt=from.value,rows=rowsAt(dt),days=weekOrder.filter(w=>selectedDays.has(w));
  const target=rows.find(x=>!x.end||x.end>now());
  if(!target||!days.length||dt<now())return error('적용 날짜와 요일을 확인해 주세요.');
  const time=start.disabled?undefined:parseTime(start.value);
  if(time===null)return error('시작 시간을 입력해 주세요.');
  const roomChoices=typeof classrooms!=='undefined'?classrooms.registrationChoices($('#memoWeekRooms')):undefined;
  if(roomChoices===null)return error('새 요일의 교실을 선택해 주세요.');
  const change={kind:'week',from:dt,days,...(time!==undefined?{time}:{}),...(all?{allTime:true}:{}),...(roomChoices!==undefined?{roomChoices}:{})};
  return memoReviewChange(target,change,()=>memoWeek(r,d,{from:dt,days,time,allTime:all}))
 }
}
function memoVideo(r,d,preset={}){
 if(!memoEligible(r)||demo||!realDirector()&&(!isTeacher()||r.sub!==0))return;
 const course=enrollmentRows(r),today=now(),base=d<today?today:d;
 const videos=dt=>!dt?[]:videoEntriesOn(course,dt).filter(o=>dt>now()||dt===now()&&o.time>=koreanMinutes()).sort((a,b)=>a.time-b.time);
 const choices=[];
 for(let i=0;i<63&&choices.length<4;i++){
  const dt=shift(base,i);
  if(videos(dt).length)choices.push([dt,md(dt)])
 }
 const from=preset.from||choices[0]?.[0]||base;
 memoStep(r,d,'개별 일정 변경',memoDateChoices(choices)+memoDateInput('memoVideoFrom','기존 개별 일정 날짜',from,today)+
  '<div id="memoVideoMatch"></div><div id="memoVideoFields"><div class="memoFields"><div>'+memoDateInput('memoVideoTo','새 수업 날짜',from,today)+'</div><div><label for="memoVideoTime">새 시작 시간</label><input id="memoVideoTime" name="time" type="time" required></div></div>'+
  '<label for="memoRepeat">변경 범위</label><select id="memoRepeat" name="repeat"><option value="once">이번 한 번만</option><option value="weekly">이 날짜부터 매주</option></select><p id="memoScopeHint" class="memoHint"></p></div>'+
  '<button type="button" id="memoVideoTable" class="softlink">개별 일정표 보기</button>',review,'변경 내용 확인');
 const to=$('#memoVideoTo'),time=$('#memoVideoTime'),scope=$('#memoRepeat'),button=modal.querySelector('[type=submit]');
 $('#memoVideoFrom').name='from';to.name='to';
 $('#memoVideoTable').onclick=()=>{day=$('#memoVideoFrom').value||d;render();videoTimetable()};
 let picked;
 function load(dt){
  const entries=videos(dt);
  const options=$('#memoVideoMatch'),multiple=entries.length>1;
  options.innerHTML=!entries.length?'<p class="memoHint">이날 변경할 개별 일정이 없어요. 다른 날짜를 고르거나 시간표에서 배정해 주세요.</p>':multiple?
   '<label for="memoVideoWhich">변경할 개별 일정</label><select id="memoVideoWhich" name="which">'+entries.map((o,i)=>'<option value="'+i+'">'+fmt(o.time)+'</option>').join('')+'</select>':
   '<p class="memoHint">현재 '+md(dt)+' '+fmt(entries[0].time)+'</p>';
  $('#memoVideoFields').hidden=!entries.length;time.disabled=to.disabled=button.disabled=!entries.length;
  function choose(o){
   picked=o;
   if(!picked)return;
   to.value=dt;time.value=clock(o.time);
   scope.disabled=!!(o.r.once||o.rule.date);scope.value='once';
   const next=choices.find(([date])=>date>dt&&videos(date).some(x=>!x.r.once&&!x.rule.date));
   $('#memoScopeHint').textContent=scope.disabled?'이날은 한 번만 배정된 수업이에요.'+(next?' 매주 수업은 '+md(next[0])+'을 선택해 변경하세요.':''):o.rule.until?md(o.rule.until)+' 전까지의 반복 수업이에요. 이후 일정은 그대로 유지돼요.':''
  }
  const index=entries.findIndex(o=>o.r.id===preset.id&&o.rule.id===preset.ruleId);
  if(multiple){
   const field=$('#memoVideoWhich');field.value=String(Math.max(index,0));
   field.onchange=()=>choose(entries[+field.value])
  }
  choose(entries[Math.max(0,index)])
 }
 memoBindDates('memoVideoFrom',load);
 if(preset.to)to.value=preset.to;
 if(preset.time!==undefined)time.value=clock(preset.time);
 if(preset.repeat&&!scope.disabled)scope.value='weekly';
 function review(){
  if(!picked||!to.value||!time.value)return error('수업 날짜와 시간을 확인해 주세요.');
  if(wd(to.value)===6)return error('토요일에는 개별 일정을 배정하지 않아요.');
  const change={kind:'video',from:$('#memoVideoFrom').value,to:to.value,time:parseTime(time.value),repeat:scope.value==='weekly',ruleId:picked.rule.id};
  return memoReviewChange(picked.r,change,()=>memoVideo(r,d,{...change,id:picked.r.id}))
 }
}
// Incomplete notes never save. Carry a recognized name or time into a
// selectable form and keep the original text available if the user goes back.
function memoAssist(raw,message,out,context,d){
 const parsed=readMemo(raw),specific=parsed.name||context?.name;
 const first=raw.trim().split(/\s+/)[0].replace(/학생$/,'');
 const shortName=first.endsWith('이')&&first.length>2&&!/신규/.test(raw)?first.slice(0,-1):first;
 const query=specific||(!/^(오늘|내일|이번|다음|수업|결석|신규|개별|보강)/.test(first)?shortName:'');
 const locked=context&&context.name===specific?context:null;
 const matches=memoRoster(d).filter(({r})=>(!locked||videoEnrollmentKey(locked)===videoEnrollmentKey(r))&&
  (parsed.sub<0||parsed.sub===r.sub)&&(specific?r.name===specific:query&&rosterNameMatches(r,query)));
 const blocked=/취소|아님|하지|미확정|철회|불필요|아니|완료|안\s*(?:해|돼)|[?？]|여러 결석|한 과목|과목이 달라/.test(message+raw);
 const enrollment=/(^|\s)신규/.test(raw);
 // If a complete registration is missing just its start time, ask for that
 // one value. No placeholder time is shown, previewed or saved.
 if(enrollment&&!blocked&&newMemoAllowed()&&parsed.sub>=0&&allowSubject(parsed.sub)&&!readNewMemo(raw+' 00:00').problem){
  out.innerHTML='<div class="memoConfirm"><label for="memoNewTime">몇 시에 시작할까요?</label><input type="time" id="memoNewTime"><button type="button" class="outline" id="memoNewCheck">등록 내용 확인</button></div>';
  const field=$('#memoNewTime'),check=$('#memoNewCheck');
  check.disabled=true;
  field.oninput=()=>{check.disabled=!field.value};
  check.onclick=()=>{
   if(!field.value||$('#memoRaw').value.trim()!==raw)return;
   const input=$('#memoRaw');
   input.value=raw+' '+field.value;
   input.oninput()
  };
  out.scrollIntoView({block:'nearest'});return
 }
 const schedule=!blocked&&!enrollment&&!parsed.abs&&!parsed.hasMake&&/변경|바꿔|요일|시간|개별\s*일정|[월화수목금토일]{2,}/.test(raw);
 const dayString=raw.replace(/요일/g,'').match(/(?:^|\s)([월화수목금토일]{2,7})(?=\s|으로|로|$)/)?.[1];
 const days=dayString&&new Set(dayString).size===dayString.length?weekOrder.filter(w=>dayString.includes(week[w])):undefined;
 const time=parsed.h!==null&&Number.isInteger(parsed.h)?parsed.h:undefined;
 const preset={...(days?{days}:{}),...(time!==undefined?{time}:{})};
 const buttons=[];
 const add=(label,fn)=>buttons.push({label,fn});
 function forStudent(label,fn){
  if(matches.length===1&&specific)add(label,()=>fn(matches[0].r));
  else add(label,()=>memoPicker(d,query,fn,'어느 학생의 수업인가요?',raw))
 }
 if(enrollment&&!blocked&&newMemoAllowed()&&(parsed.sub<0||allowSubject(parsed.sub)))add('학생 추가 이어서 하기',()=>memoRegister(query,()=>memoForm(context,d,raw),{...preset,sub:parsed.sub}));
 else if(schedule){
  if(/개별\s*일정/.test(raw)){
   if(!demo&&featureOn('video')&&(realDirector()||isTeacher()&&allowSubject(0)))forStudent('개별 일정 선택',r=>r.sub===0||realDirector()?memoVideo(r,d,preset):memoHome(r,d,raw))
  }else{
   forStudent('수업 요일 선택',r=>r.once?memoHome(r,d,raw):memoWeek(r,d,preset));
   forStudent('수업 시간 선택',r=>memoPickLesson(r,d,'time'))
  }
 }
 if(!buttons.length)add('버튼으로 선택',()=>memoHome(matches.length===1&&specific?matches[0].r:null,d,raw));
 const hint=blocked||parsed.abs||parsed.hasMake?message:enrollment?'학생 등록에 필요한 내용을 선택해 주세요.':schedule?'변경할 수업을 선택해 주세요.':'어떤 작업을 할까요?';
 out.innerHTML='<div class="memoConfirm"><b>'+esc(hint)+'</b><div class="memoChoices">'+buttons.map(({label},i)=>'<button type="button" class="outline" data-assist="'+i+'">'+label+'</button>').join('')+'</div></div>';
 for(const b of out.querySelectorAll('[data-assist]'))b.onclick=buttons[+b.dataset.assist].fn;
 out.scrollIntoView({block:'nearest'})
}
function memoAskStudent(p,raw,out){
 out.innerHTML='<p>학생을 찾지 못했어요. 이름을 선택하면 입력한 내용으로 이어집니다.</p><button type="button" class="outline" id="memoFindName">학생 선택</button>';
 $('#memoFindName').onclick=()=>memoPicker(day,'',r=>{
  if(p.sub!==null&&r.sub!==p.sub)return error('입력한 과목의 학생을 선택해 주세요.');
  const content=raw.normalize('NFKC').slice(p.name.length).trimStart();
  const draft=r.name+' '+content;
  memoForm(r,day,draft);$('#decode').click()
 },'어느 학생의 수업인가요?',raw)
}
