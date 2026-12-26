'use strict';
const $=s=>document.querySelector(s), modal=$('#modal'),week='일월화수목금토',subjects=['영어','수학','리드인','기타'];
const pad=n=>String(n).padStart(2,'0'),ymd=d=>[d.getUTCFullYear(),pad(d.getUTCMonth()+1),pad(d.getUTCDate())].join('-');
const now=()=>ymd(new Date(Date.now()+32400000)),date=d=>new Date(d+'T00:00:00Z'),wd=d=>date(d).getUTCDay(),shift=(d,n)=>ymd(new Date(date(d).getTime()+86400000*n)),first=d=>d.slice(0,7)+'-01';
const md=d=>+d.slice(5,7)+'/'+ +d.slice(8)+'('+week[wd(d)]+')',clock=m=>pad(Math.floor(m/60))+':'+pad(m%60),fmt=m=>(m<720?'오전 ':'오후 ')+(Math.floor(m/60)%12||12)+':'+pad(m%60);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const pencil='<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m2 11 9-9q1-1 2 0l1 1q1 1 0 2l-9 9-4 1zM10 4l2 2" stroke="currentColor" stroke-width="1.4"/></svg>';
const rooms=['영어 랩실','수학','리드인','기타'];
function loadSubjectLabels(list){
 const labels=list?.map(x=>x.name.replace(/[<>]/g,''))||['영어 랩실','수학','리드인','기타'];
 rooms.splice(0,rooms.length,...labels);
 subjects.splice(0,subjects.length,...labels.map((name,i)=>!i&&name==='영어 랩실'?'영어':name))
}
function defaults(){return rooms.map((name,i)=>({name,limit:demo?[0,4,4,0][i]:0,duration:60,open:780,close:1140}))}
let settings,bookings,snapshot,schoolClosures=[],schoolHolidayOpenDays=[];
let campRows=[];
function allRows(){return campRows.length?db.concat(campRows):db}
const packed=()=>JSON.stringify({db:allRows(),settings,bookings,closures:schoolClosures,holidayOpenDays:schoolHolidayOpenDays});
function unpack(str){let x=JSON.parse(str);const roster=Array.isArray(x)?x:x.db;campRows=roster.filter(r=>r.camp);db=roster.filter(r=>!r.camp);settings=x.settings||defaults();loadSubjectLabels(settings);bookings=x.bookings||[];schoolClosures=x.closures||[];schoolHolidayOpenDays=x.holidayOpenDays||[]}
var weeklyMode=false;
let day=now(),monthly=false,historyList=[],demo=true,db,canSave=true,timer;
const key=()=>demo?'onda-attendance-example-v1':'onda-attendance-v1';
function dates(d,w){let a=[],f=first(d);for(let s=shift(f,(w+7-wd(f))%7);s.slice(0,7)===d.slice(0,7);s=shift(s,7))a.push(s);return a}
function createRow(id,name,sub,d,m,once=false){return {id,name,sub,duration:60,w:wd(d),start:d,end:once?shift(d,1):null,once,times:{[d]:m},special:{},marks:{}}}
function seed(){
 const data=[],f=shift(first(now()),-35),names=Array.from({length:12},(_,i)=>'연습 학생 '+(i+1));
 for(let w=0;w<7;w++){
 const d=shift(f,(w+7-wd(f))%7);
 [810,840,870,890,900,930,960,1000].forEach((t,i)=>{
 let r=createRow(data.length+1,names[(i+w+11)%12],[2,1,1,0,0,2,1,0][i],d,t);
 for(let a=d;a<now();a=shift(a,7))r.marks[a]='p';
 if(i===2)r.duration=90;if(i===3){r.tint=1;r.alerts=[{id:'example',kind:'video',start:930,offset:-5,text:'개별 일정을 준비해 주세요.',sound:true}]};if(w===wd(now())){if(i===1)r.marks[shift(now(),-7)]='x';if(i===2)r.marks[shift(now(),-7)]='o';if(i===0)r.marks[now()]='p';if(i===3)r.special[now()]=890,r.times[d]=900}
 if(w===wd(shift(now(),-2))&&i===5)r.marks[shift(now(),-2)]='x';
 data.push(r)
 })
 }return data
}
function load(){
 loadSubjectLabels();campRows=[];
 historyList=[];canSave=true;settings=defaults();bookings=[];schoolClosures=[];schoolHolidayOpenDays=[];
 if(!demo){if(schoolBook)unpack(JSON.stringify(schoolBook));else db=[];return}
 try{const val=localStorage.getItem(key());snapshot=val;if(val)unpack(val);else db=seed()}
 catch{canSave=false;db=seed()}
}
demo=false;db=[];settings=defaults();bookings=[];
function bookStart(){return !demo&&typeof account!=='undefined'&&account?.retainedFrom||''}
function valid(r,d,anchor=false){if(!anchor&&d<bookStart())return false;if(r.camp)return r.camp.dates.includes(d)&&!closedForLesson(r.sub,d);return !r.withdrawn&&wd(d)===r.w&&r.start<=d&&(!r.end||d<r.end)}
function regular(r,d){return r.times[Object.keys(r.times).filter(a=>a<=d).sort().at(-1)]}
function temporaryLesson(r,d){
 if(r.once||typeof campRows==='undefined'||!campRows.length)return;
 return campRows.find(x=>x.sub===r.sub&&x.camp.mode!=='keep'&&sameLearner(x,r)&&valid(x,d))?.camp
}
function at(r,d){return temporaryLesson(r,d)?.time??r.special[d]??regular(r,d)}
function rows(d){return allRows().filter(r=>valid(r,d)&&temporaryLesson(r,d)?.mode!=='skip').sort((a,b)=>at(a,d)-at(b,d)||(a.source&&b.source?a.id-b.id:a.name.localeCompare(b.name,'ko'))||a.id-b.id)}
function pending(){return allRows().filter(r=>!r.camp||canCampMakeup(r,now())).flatMap(r=>Object.keys(r.marks).filter(d=>r.marks[d]==='x').map(d=>({r,d}))).sort((a,b)=>a.d.localeCompare(b.d))}
function toast(msg,undo=false){
 const t=$('#toast');clearTimeout(timer);t.innerHTML='<span>'+esc(msg)+'</span>'+(undo?'<button data-act="undo">되돌리기</button>':'');t.style.display='flex';if(typeof lessonAudit!=='undefined')lessonAudit.positionNotice();timer=setTimeout(()=>t.style.display='none',4200)
}
function commit(fn,msg,id,keepOpen=false,enroll,roomChoices){
 if(!demo)return saveShared(fn,msg,{id,keepOpen,enroll,roomChoices});
 if(!canSave)return toast('저장 공간을 사용할 수 없어요. 브라우저 설정을 확인해 주세요.');
 let before=packed();
 try{
 const stored=localStorage.getItem(key());
 if(stored!==snapshot){load();render();modal.close();return toast('다른 창에서 변경했어요. 최신 명단에서 다시 시도해 주세요.')}
 fn();const after=packed();localStorage.setItem(key(),after);snapshot=after
 }catch{unpack(before);return toast('저장에 실패해 변경을 취소했어요.')}
 if(msg!=='변경을 되돌렸어요.'){historyList.push(before);if(historyList.length>20)historyList.shift()}
 if(!keepOpen&&!(typeof memoNav!=='undefined'&&memoNav.saved(id,!!enroll)))modal.close();render();toast(msg,!!historyList.length);
 if(id){let el=$('#r'+id);if(el){el.classList.add('flash');el.scrollIntoView({block:'nearest',behavior:'smooth'})}}
}
const mark=s=>'<span class="mark '+({p:'green',x:'red',o:'blue',n:'red'}[s]||'')+'" aria-label="'+({p:'출석',x:'결석',o:'보강 완료',n:'결석 · 보강 없음'}[s]||'미확인')+'">'+({p:'○',x:'×',o:'⊗',n:'⊘'}[s]||'')+'</span>';
const subject=r=>'<span class="subject s'+r.sub+'">'+(subjects[r.sub])+(r.camp?' · 특강':'')+(r.source?(r.provisional?' · 시간 확인':' · '+duration(r)+'분'):'')+'</span>';
function attendanceButtons({r,state,videoOnly}){
 if(closedForLesson(r.sub,day))return '<span class="makeupBadge">휴원'+(state?' · '+mark(state):'')+'</span>';
 if(state==='n')return '<button class="outline" data-act="unwaive" data-id="'+r.id+'">보강 없음 취소</button>';
 if(state==='o')return '<button class="blue" data-act="reopen" data-id="'+r.id+'">보강 완료 취소</button>';
 return ['p','x'].map((v,i)=>'<button type="button" class="'+(i?'red':'green')+(state===v?' sel':'')+'" aria-pressed="'+(state===v)+'" data-act="'+(videoOnly?'video-':'')+v+'" data-id="'+r.id+'"><b>'+(i?'×':'○')+'</b>'+(i?'결석':'출석')+'</button>').join('')
}
function dailyMakeups(d){
 const scheduled=bookings.filter(k=>k.date===d&&selected(k)&&allowSubject(k.sub));
 if(!scheduled.length)return [];
 const roster=new Map(allRows().map(r=>[r.id,r]));
 return scheduled.flatMap(k=>{
  const r=roster.get(k.id);
  if(!r||r.sub!==k.sub)return [];
  return [{r,booking:k,time:k.start,complete:k.split?.done??(r.marks[k.from]==='o')}]
 })
}
function makeupWait(from,k){
 if((k?.date||from)<=now())return '';
 return k?'예약한 보강일 당일부터 완료할 수 있어요.':'결석일 전에는 먼저 보강 날짜와 시간을 예약해 주세요.'
}
function makeupDoneButton(r,from,k){
 const reason=closedForLesson(r.sub,k?.date||from)?'휴원 설정과 보강 날짜를 확인해 주세요.':makeupWait(from,k);
 const lock=reason?' disabled title="'+reason+'"':'';
 return '<button type="button" class="done" data-act="done" data-id="'+r.id+'" data-day="'+from+'"'+(k?.split?' data-session="'+k.date+'"':'')+lock+'>'+(k?.split?k.length+'분 완료':'보강 완료 처리')+'</button>'
}
function makeupWaiveButton(r,d){
 return '<button type="button" class="outline" data-act="waive" data-id="'+r.id+'" data-day="'+d+'">보강 없음</button>'
}
function dailyMakeupLine({r,booking:k,time,complete},change){
 const id='bk'+r.id+'-'+k.from;
 const subject=subjects[k.sub]+(r.camp?' · 특강 '+(campOf(r)?.title||''):'');
 const status='<div class="makeupStatus"><time datetime="'+k.date+'">'+md(k.date)+'</time>'+
  (complete?'':'<span class="makeupBadge">예약</span>')+'</div>';
 const split=k.split?splitStatus(r,k.from):null;
 const adjust=!complete&&!r.provisional&&k.length>1?
  '<button type="button" class="spAdjust" data-act="reserve" data-id="'+r.id+'" data-day="'+k.from+'" data-session="'+k.date+'">'+(split?'예약 변경':'시간 나누기')+'</button>':'';
 const action=complete?'<span class="makeupBadge">⊗ '+(split?k.length+'분 완료':'보강 완료')+'</span>':makeupDoneButton(r,k.from,k)+(split?'':makeupWaiveButton(r,k.from));
 return '<div class="line makeupRow" id="'+id+'"><span class="time makeupTime"'+(change?' title="'+esc(change.replace(/<[^>]*>/g,''))+'"':'')+'>'+fmt(time)+'</span>'+
  '<div class="name"><div class="identity"><b>'+esc(studentName(r))+'</b><span class="makeupBadge">보강</span></div>'+
  '<small>'+esc(subject)+' · '+md(k.from)+' 결석분'+(split?' · 이번 '+k.length+'분 · 남은 '+split.left+'분':adjust?' · '+k.length+'분':'')+'</small>'+adjust+'</div>'+
  status+'<div class="actions">'+action+'</div></div>'
}
function needsLessonCount(items){
 return items.some(o=>o.r.camp)||attendancePeople(items)<items.length
}
function attendancePeople(items){
 return new Set(items.map(o=>typeof registrationKey==='function'?registrationKey(o.r):o.r.studentKey||videoEnrollmentKey(o.r))).size
}
function attendanceTotal(items,force=false){
 const n=attendancePeople(items);
 return n+'명'+(force||n!==items.length||items.some(o=>o.r.camp)?' · '+items.length+'건':'')
}
function attendanceFooter(items,hasCamp,makeups){
 const available=items.filter(o=>!closedForLesson(o.r.sub,day));
 if(!available.length&&items.length&&!makeups.length)return '<div class="bottom spread"><span>휴원일 · 출결 입력 없음</span></div>';
 const todo=available.filter(o=>!o.state);
 const count=s=>items.filter(o=>s.includes(o.state)).length;
 const openMakeups=makeups.filter(m=>!m.complete).length;
 return (available.length<items.length?'<p class="hint">휴원 수업은 출결을 입력할 수 없어요.</p>':'')+'<div class="bottom spread"><span>출석 '+count(['p'])+' · 결석 '+count(['x','o','n'])+' · 미확인 '+todo.length+(makeups.length?' · 보강 '+makeups.length+'건':'')+'</span>'+
  (todo.length?'<button data-act="all">남은 '+attendanceTotal(todo,hasCamp)+' 출석 확정</button>':openMakeups?'보강 미완료 '+openMakeups+'건':'확인 완료')+'</div>';
}
// A plain present/blank toggle cannot add or remove a makeup ticket.
// Other dates, updates, alerts and merged saves still take the full render path.
function refreshPresent({row,date},old){
 if(weeklyMode||old.weeklyMode||monthly||old.monthly||day!==date||date!==now()||selectedSub!==old.selectedSub)return false;
 const line=$('#r'+row.id),cell=line?.querySelector('.dates .active');
 const buttons=line?.querySelector('.actions'),bottom=$('#area .layout>section>.bottom');
 const seat=$('#area .seatpanel');
 if(!cell||!buttons||!bottom||!seat)return false;
 const items=attendanceOn(day),item=items.find(o=>!o.videoOnly&&o.r.id===row.id);
 if(!item||items.some(o=>closedForLesson(o.r.sub,day)))return false;
 cell.innerHTML=mark(item.state);
 buttons.innerHTML=attendanceButtons(item);
 bottom.outerHTML=attendanceFooter(items,needsLessonCount(items),dailyMakeups(day));
 if(viewTime!==old.viewTime)seat.outerHTML=roomStrip();
 $('#undo').disabled=!historyList.length;
 drawAlarms(true);
 return true
}
// Save only a position within this same subject/date while rebuilding the day.
// No attendance state or form values are copied from the previous DOM.
function makeupContext(){
 return JSON.stringify([demo?'demo':account?.stamp||'',day,selectedSub,account?.role,account?.mask,account?.removedSubjects])
}
function makeupPosition(){
 const list=$('#makeupList');
 if(!list?.open||monthly||weeklyMode||list.dataset.context!==makeupContext())return null;
 const tickets=Array.from(list.querySelectorAll('.ticket'));
 const preferred=tickets.findIndex(t=>t.dataset.processing==='yes');
 const index=preferred<0?tickets.findIndex(t=>t.getBoundingClientRect().bottom>65):preferred;
 const el=tickets[index],y=el?.getBoundingClientRect().top;
 const inView=el&&y<window.innerHeight&&el.getBoundingClientRect().bottom>0;
 return {index,search:typeof makeupSearch!=='undefined'?makeupSearch.capture(list):null,top:inView?Math.max(12,y):null,head:list.getBoundingClientRect().top}
}
function resumeMakeups(pos){
 const list=$('#makeupList');
 if(!list)return;
 list.dataset.context=makeupContext();
 if(typeof makeupSearch!=='undefined')makeupSearch.mount(list,pos?.search);
 if(!pos)return;
 list.open=true;
 const tickets=list.querySelectorAll('.ticket');
 const el=pos.top==null?null:tickets[Math.min(pos.index,tickets.length-1)];
 // Anchor the next ticket (or the previous one if the last ticket was done).
 const before=el?pos.top:pos.head;
 if(!el&&(before<0||before>=window.innerHeight)&&tickets.length)return;
 const desired=tickets.length?before:Math.max(16,Math.min(window.innerHeight-120,before));
 const delta=(el||list).getBoundingClientRect().top-desired;
 if(Math.abs(delta)>1)window.scrollTo({top:Math.max(0,window.scrollY+delta),behavior:'instant'})
}

function makeupDefault(wait){
 return (wait.length?'<div class="small">전체 기간 · 결석일이 빠른 순</div>'+wait.map(ticket).join(''):'<p class="makeupClear" role="status">✓ 남은 보강이 없습니다.</p>')
}
function daily(list,keepList=false,searching=false){
 const items=attendanceOn(day,list),ds=dates(day,wd(day)),counts=alarmCounts(day,items);
 const updates=dailyUpdates(items),makeups=dailyMakeups(day);
 const agenda=items.concat(makeups).sort((a,b)=>a.time-b.time);
 const columns=ds.map(d=>new Map((day===d?items:attendanceOn(d)).map(o=>[o.key,o])));
 const wait=pending().filter(a=>selected(a.r)&&allowSubject(a.r.sub));
 const arrivals=makeups.map(({r,booking:k})=>{
  const stamp=updates.incoming.get(r.id+'/'+k.from);
  return stamp?'<div class="changeItem"><b>'+esc(studentName(r))+'</b> · '+esc(subjects[r.sub])+' · '+fmt(k.start)+' 보강'+stamp+'</div>':''
 }).join('');
 const details=updates.panel||arrivals?'<details class="paper tbArchive"><summary>'+md(day)+' 변경 기록</summary>'+updates.panel+arrivals+'</details>':'';
 const hasSearch=typeof makeupSearch!=='undefined';
 const management='<details class="board paper tbArchive" id="makeupList"'+(keepList?' open':'')+'><summary>'+(selectedSub<0?'전체':esc(subjects[selectedSub]))+' 보강 관리 · '+wait.length+'건</summary>'+
  (hasSearch?makeupSearch.field():'')+'<div class="msResults">'+(searching&&hasSearch?'':makeupDefault(wait))+'</div></details>';
 const hasCamp=needsLessonCount(items);
 const tally=attendanceTotal(agenda,hasCamp||makeups.length>0);
 const summary='<div class="top"><h2>수업 시간순 <span>'+tally+'</span></h2><div class="legend"><span><b class="green">○</b>출석</span><span><b class="red">×</b>결석</span><span><b class="blue">⊗</b>보강 완료</span><span><b class="red">⊘</b>보강 없음</span></div></div>';
 const boxes=item=>'<div class="dates">'+ds.map((d,i)=>{
  const cell=item&&columns[i].get(item.key);
  return '<span data-d="'+ +d.slice(8)+'일" class="'+(d===day?'active':'')+'">'+(!item?+d.slice(8)+'일':cell?mark(cell.state):'–')+'</span>'
 }).join('')+'</div>';
 const lines=agenda.map(item=>{
  if(item.booking)return dailyMakeupLine(item,updates.incoming.get(item.r.id+'/'+item.booking.from)||'');
  const {r,videoOnly,time,slots}=item,name=esc(studentName(r)),key=videoEnrollmentKey(r);
  const videoAlarms=counts.get('v'+key)||0;
  const alarms=videoOnly?videoAlarms:(counts.get(key)||0)-videoAlarms;
  const when=r.camp?'<button type="button" class="time campTime" data-act="student" data-id="'+r.id+'">'+fmt(time)+'</button>':videoOnly?'<span class="time videoTime">'+fmt(time)+'</span>':
   '<button class="time '+(day in r.special||r.once?'changed':'')+'" data-act="'+(typeof temporaryLesson==='function'&&temporaryLesson(r,day)?'camp-regular':'time')+'" data-id="'+r.id+'" aria-label="'+name+' '+fmt(time)+' 시간 변경">'+(r.provisional&&!(day in r.special)?'시간 확인':fmt(time))+pencil+'</button>';
  return '<div class="line'+(videoOnly?' videoOnly':'')+'" id="'+(videoOnly?'v':'r')+r.id+'">'+when+'<button class="name" data-act="student" data-id="'+r.id+'">'+
   (videoOnly?standaloneIdentity(item,alarms):rowIdentity(r,slots,alarms)+(updates.summaries.get(r.id)||''))+'</button>'+boxes(item)+'<div class="actions">'+attendanceButtons(item)+'</div></div>'
 }).join('');
 const footer=attendanceFooter(items,hasCamp,makeups);
 const notice=agenda.length&&agenda.every(o=>closedForLesson(o.r.sub,day))?
  md(day)+' · 휴원일에는 시간표와 기존 기록만 표시해요.':
  +day.slice(5,7)+'월의 '+week[wd(day)]+'요일 · 강조한 '+ +day.slice(8)+'일의 출결을 기록해요.';
 const table=agenda.length?'<div class="hint">'+notice+'</div><div class="line title"><span>수업 시간</span><span>학생 · 과목</span>'+boxes()+'<span>출결 확인</span></div>'+lines+footer:
  '<div class="empty">이날 등록된 수업이 없어요.<br><br><button class="outline" data-act="add">＋ 학생 추가</button></div>';
 return (list.some(r=>r.provisional)?'<div class="warnsource">‘시간 확인’은 원본에서 시간이 모호한 수업이에요. 이름을 눌러 확인하세요.</div>':'')+roomStrip()+
  '<div class="layout"><section class="paper">'+summary+table+'</section><div class="sideBoards">'+alarmBoard()+management+details+'</div></div>'
}
function month(){
 const sections=[1,2,3,4,5,6,0].map(w=>{
  const ds=dates(day,w),groups=new Map();
  for(const d of ds)for(const item of attendanceOn(d)){
   if(!groups.has(item.key))groups.set(item.key,{first:item,d,cells:new Map()});
   groups.get(item.key).cells.set(d,item)
  }
  const list=[...groups.values()].sort((a,b)=>a.first.time-b.first.time||a.first.r.id-b.first.r.id);
  if(!list.length)return '';
  const button=(d,c,item)=>'<button class="'+(d===day?'active':'')+'" data-act="'+(item?.videoOnly?'personal-video':'open')+'" data-day="'+d+'" data-id="'+(item?.r.id||'')+'">'+c+'</button>';
  const lines=list.map(({first:{r,videoOnly},d,cells})=>{
   const focus=cells.has(day)?day:d;
   const name='<button type="button" data-act="student" data-day="'+focus+'" data-id="'+r.id+'">'+letter(r)+'<small>'+subjects[r.sub]+(r.camp?' · 특강 '+esc(campOf(r)?.title||''):videoOnly?' · 개별 일정':r.source?' '+(r.provisional?'확인':duration(r)+'분'):'')+'</small></button>';
   const days=ds.map(dt=>{
    const item=cells.get(dt);
    if(!item)return '<span class="muted">–</span>';
    const {r,state,slots,time}=item;
    const when=videoOnly?'':'<small style="color:'+(dt in r.special||r.once&&!r.camp?'var(--gold)':'var(--muted)')+'">'+(r.provisional?'확인':clock(time))+'</small>';
    return button(dt,mark(state)+when+videoLabel(r,slots),item)
   }).join('');
   return '<div class="mrow">'+name+days+'</div>'
  }).join('');
  return '<section class="paper" style="--n:'+ds.length+';--hue:'+dayHue[w]+'"><div class="top"><h2>'+week[w]+'요일'+(wd(now())===w&&day.slice(0,7)===now().slice(0,7)?' · 오늘':'')+' <span>'+ds.length+'회</span></h2></div><div class="mrow head"><span>학생</span>'+ds.map(d=>button(d,+d.slice(8)+'일')).join('')+'</div>'+lines+'</section>'
 }).join('');
 return '<div class="hint">날짜를 누르면 해당일의 시간순 출석부로 이동해요. 금색 시간은 그날만 변경한 수업이에요.</div><div class="monthgrid">'+sections+'</div>'+(!sections?'<div class="empty">이번 달 등록된 수업이 없어요.</div>':'')
}
const dayHue=['#dae2ea','#cba4e1','#419f44','#fc5a48','#fbd242','#6fb1f0','#dae2ea'];
function weekdayNav(){
 const monday=shift(day,-((wd(day)+6)%7));
 return '<nav class="weekstrip" aria-label="이번 주 요일">'+[1,2,3,4,5].map(w=>{
 const dt=shift(monday,w-1);
 return '<button data-act="open" data-day="'+dt+'" style="--hue:'+dayHue[w]+'" '+(dt===day?'aria-current="date"':'')+'><span>'+week[w]+'</span><small>'+(dt===now()?'오늘':+dt.slice(8)+'일')+'</small></button>'
 }).join('')+'</nav>'
}
let holidayView=0;
function render(){
 if(typeof academyStart!=='undefined'&&academyStart.showIfNeeded())return;
 if(typeof teacherMail!=='undefined')teacherMail.sync();
 if(typeof reviewPanel!=='undefined')reviewPanel.schedule();
 if(typeof calendarCheck!=='undefined')calendarCheck.refresh();
 const from=bookStart();
 if(from&&day<from){
  if(!monthly||day.slice(0,7)!==from.slice(0,7))toast('출석부는 '+from+'부터 볼 수 있어요.');
  day=from
 }
 // Opening the rollbook directly must use the same holiday list as the calendar.
 const year=+day.slice(0,4),view=++holidayView;
 const calendarRequest=year>=2028&&!demo&&account?loadOfficialHolidays(year):null;
 if(calendarRequest)calendarRequest.then(function showCalendar(){
  if(view!==holidayView||demo||!account||year!==+day.slice(0,4))return;
  if(saving){setTimeout(showCalendar,150);return}
  render()
 });
 $('#picker').min=from;
 $('[data-act="prev"]').disabled=!!from&&(weeklyMode?weeklyView.monday(day)<=from:monthly?day.slice(0,7)===from.slice(0,7):day===from);
 $('#mode').textContent=demo?'출석부로 돌아가기':'예시 체험';
 $('#date').textContent=day.slice(0,4)+'년 '+ +day.slice(5,7)+'월'+(monthly?'':' '+ +day.slice(8)+'일 ('+week[wd(day)]+')');
 $('#picker').value=day;
 $('#area').style.setProperty('--hue',dayHue[wd(day)]);
 const mode=weeklyMode?'week':monthly?'month':'day';
 for(const s of ['day','month','week']){
  const b=$('[data-act="'+s+'"]');if(!b)continue;
  b.classList.toggle('on',s===mode);b.setAttribute('aria-pressed',s===mode)
 }
 const position=makeupPosition();
 $('#area').innerHTML=weeklyMode?weeklyView.draw():monthly?monthView():weekdayNav()+daily(visibleRows(day),!!position,!!position?.search?.query?.trim());
 const current=$('[data-act="today"]');
 if(current)current.textContent=weeklyMode?'이번 주':'오늘';
 if(weeklyMode)$('#date').textContent=$('#area .wkHeading span').textContent;
 if(calendarRequest&&!officialHolidayCache.has(year)&&!monthly&&!weeklyMode){
  const area=$('#area');
  area.insertAdjacentHTML('afterbegin','<p class="hint" role="status">공휴일을 확인한 뒤 출결 버튼이 열려요.</p>');
  for(const button of area.querySelectorAll('.actions button,[data-act="all"]'))button.disabled=true
 }
 $('#storage').textContent=!canSave?'저장 불가 · 브라우저 설정을 확인하세요':demo?'예시 연습 · 이 브라우저에만 저장됩니다.':(pcEdition()?'이 컴퓨터에 저장 · ':'학원 공동 출석부 · ')+(account?.school||'')+' · 수업일 기준 2년 보관';
 $('#undo').disabled=!historyList.length;if(typeof updateSource==='function')updateSource();filterUI();syncBar();drawAlarms(true);resumeMakeups(position)
}
function show(title,body,fn,submit='저장'){
 if(typeof memoNav!=='undefined')memoNav.before();
 modal.innerHTML='<form><div class="spread"><h2>'+title+'</h2><button class="close" type="button" data-act="close" aria-label="닫기">×</button></div>'+body+'<div class="err" role="alert"></div>'+(fn?'<button class="primary" type="submit">'+submit+'</button>':'')+'</form>';
 modal.querySelector('form').onsubmit=e=>{e.preventDefault();if(fn)fn()};if(!modal.open)modal.showModal();
 if(typeof memoNav!=='undefined')memoNav.after()
}
const error=msg=>modal.querySelector('.err').textContent=msg;
function parseTime(v){
 let a=v.trim().replace(/\s/g,'').replace('시',':').replace('분',''),ap=a.startsWith('오전')?'am':a.startsWith('오후')?'pm':'';
 a=a.replace(/^오[전후]/,'');
 if(/^\d{3,4}$/.test(a))a=a.slice(0,-2)+':'+a.slice(-2);
 if(!/^\d{1,2}(:\d{0,2})?$/.test(a))return null;
 let [h,m=0]=a.split(':').map(Number);
 if(h>23||m>59||ap&&(h>12||h===0))return null;
 if(ap)h=h%12+(ap==='pm'?12:0);else if(a.split(':')[0].length===1&&h>=1&&h<=9)h+=12;
 return h*60+m
}
function timeInput(m){return '<label for="clock">등원 시간</label><input id="clock" autocomplete="off" inputmode="numeric" required value="'+clock(m)+'"><div class="quick">'+[-30,-10,10,30].map(n=>'<button type="button" data-act="delta" data-n="'+n+'">'+(n>0?'+':'')+n+'분</button>').join('')+'</div><p id="interpret"></p>'}
function durationInput(m){return '<label for="length">수업 시간 (분)</label><input id="length" type="number" min="1" max="720" required value="'+m+'">'}
function bindTime(focus){
 const c=$('#clock');c.onfocus=()=>c.select();
 c.oninput=()=>{let m=parseTime(c.value);$('#interpret').textContent=(m==null?'시간을 확인해 주세요':fmt(m))+' · 오후 2시 40분은 240 또는 1440';error('')};c.oninput();if(focus){c.focus();c.select()}
}
function timeEdit(r,d=day){
 if(!r||!valid(r,d))return toast('해당 날짜의 수업이 없어요.');
 const temp=temporaryLesson(r,d);
 if(temp){
  const status=temp.mode==='move'?fmt(temp.time)+'로 조정한 수업이에요.':'정규수업을 쉬는 날이에요.';
  show('특강으로 조정된 수업','<p>'+esc(studentName(r))+' · '+md(d)+' '+status+'</p><p>특강 시간표에서 정규수업 조정을 먼저 확인해 주세요.</p><button type="button" class="primary" data-act="camp-regular" data-id="'+r.id+'" data-day="'+d+'">특강 시간표 열기</button>');
  return
 }
 const m=at(r,d),regularTime=regular(r,d);
 show(esc(studentName(r))+' · '+subjects[r.sub],'<p>'+md(d)+' 수업'+(r.once?'':' · 평소 '+fmt(regularTime))+'</p>'+timeInput(m)+'<div id="timeCompare" class="changePreview" aria-live="polite"></div>'+(r.once||isTeacher()?'':'<label class="choice"><input name="scope" type="radio" value="once" checked>이날만 변경</label><label class="choice"><input name="scope" type="radio" value="fixed">이날부터 매주 '+week[r.w]+'요일 변경</label>'),()=>{
 const value=parseTime($('#clock').value);if(value!==null&&value+duration(r)>1440)return error('자정을 넘는 수업은 등록할 수 없어요.');if(value===null)return error('올바른 시간을 입력해 주세요.');
 const fixed=!isTeacher()&&!!$('input[value="fixed"]:checked');
 commit(()=>{
 if(day===d)viewTime=value;
 if(fixed){
 // Later effective dates include reserved semester changes.
 r.times[d]=value;r.estimated=false;delete r.special[d]
 }else if(value===regularTime)delete r.special[d];else r.special[d]=value;
 },r.name+' · '+fmt(value)+'에 배치했어요.',r.id)
 },'시간 변경 · 자동 정렬');bindTime(true);
 function compareTime(){
  const value=parseTime($('#clock').value),fixed=!!modal.querySelector('input[value="fixed"]:checked');
  $('#timeCompare').innerHTML=changeSummary(d,fmt(fixed?regularTime:m),value===null?'시간 확인':fmt(value),fixed?'부터 매주 '+week[r.w]+'요일':'이날만');
  const next=fixed&&Object.keys(r.times).filter(x=>x>d).sort()[0];
  if(next)$('#timeCompare').insertAdjacentHTML('beforeend','<p>'+next+'부터 예약된 '+fmt(r.times[next])+' 수업은 그대로 유지됩니다.</p>')
 }
 $('#clock').addEventListener('input',compareTime);
 modal.querySelectorAll('input[name="scope"]').forEach(el=>el.onchange=compareTime);
 compareTime()
}
function classActionIssue(r,d){
 if(!r||!allowSubject(r.sub)||!valid(r,d))return '해당 날짜의 수업이 없어요.';
 if(temporaryLesson(r,d)?.mode==='skip')return '특강으로 정규수업을 쉬는 날이에요.';
 return ''
}
function endingIssue(r,d){
 return (Object.keys(r.marks).some(dt=>dt>=d)||bookings.some(k=>k.id===r.id&&k.from>=d))?'이 날짜 이후에 출결이나 보강 기록이 있어요. 기록이 없는 날짜를 선택해 주세요.':''
}
function showClassActions(r,d){
 const issue=classActionIssue(r,d);
 if(issue)return toast(issue);
 const weekday=week[r.w]+'요일',attrs=' data-id="'+r.id+'" data-day="'+d+'"';
 const closed=closedForLesson(r.sub,d);
 const absence=closed?'휴원일에는 결석을 기록할 수 없어요.':r.marks[d]==='o'?'이미 보강을 마친 결석이에요.':r.marks[d]==='n'?'보강 없이 마무리한 결석이에요.':r.marks[d]==='x'?'이미 결석으로 기록되어 있어요.':md(d)+' 수업만 결석으로 기록해요. 정규 시간표는 그대로예요.';
 const stop=endingIssue(r,d),remove=r.once?'이날 수업 시간표에서 빼기':'이날부터 매주 '+weekday+' 수업 빼기';
 const detail=r.once?'이날의 1회 수업만 시간표에서 빼요.':'다른 요일 수업과 이전 출결 기록은 그대로예요.';
 show(md(d)+' 수업을 어떻게 할까요?',
  '<p><b>'+esc(studentName(r))+' · '+subjects[r.sub]+'</b></p>'+
  '<div class="classActions"><section><button type="button" class="outline" data-act="absent-one"'+attrs+(closed||['x','o','n'].includes(r.marks[d])?' disabled':'')+'>이날만 결석 처리</button><p>'+absence+'</p></section>'+
  '<section><button type="button" class="danger" data-act="end-weekday"'+attrs+(stop?' disabled':'')+'>'+remove+'</button><p>'+(stop||detail)+'</p></section></div>')
}
function markOneAbsence(r,d){
 const issue=classActionIssue(r,d);if(issue)return error(issue);
 if(closedForLesson(r.sub,d))return error('휴원일에는 결석을 기록할 수 없어요.');
 if(['x','o','n'].includes(r.marks[d]))return error('이미 결석으로 기록되어 있어요.');
 const save=()=>commit(()=>{r.marks[d]='x';if(day===d)viewTime=at(r,d)},r.name+' · '+md(d)+' 결석, 보강 전광판에 추가했어요.',r.id);
 if(r.marks[d]==='p')return show('이날 출석을 결석으로 바꿀까요?','<p>'+esc(studentName(r))+' · '+md(d)+'만 결석으로 바꿔요. 정규 시간표는 그대로예요.</p>',save,'이날만 결석 처리');
 return save()
}
function confirmEndWeekday(r,d){
 const issue=classActionIssue(r,d);
 if(issue)return error(issue);
 const stop=endingIssue(r,d);if(stop)return error(stop);
 const weekday=week[r.w]+'요일',title=r.once?'이날 수업을 시간표에서 뺄까요?':'이날부터 매주 '+weekday+' 수업을 뺄까요?';
 const detail=r.once?md(d)+' 수업 한 건만 시간표에서 빼요.':md(d)+' 수업부터 앞으로 매주 '+weekday+' 수업만 시간표에서 빼요.';
 const message=r.once?'이날 수업을 시간표에서 뺐어요.':md(d)+'부터 '+weekday+' 수업을 시간표에서 뺐어요.';
 const rev=account?.rev;
 const rows=siblings(r,d);
 const changes=r.once?changeSummary(d,priorWeek(rows,d),priorWeek(rows.filter(x=>x.id!==r.id),d),'이날만'):weeklyChangeSummary(d,priorWeekRows(rows,d),priorWeekRows(rows.filter(x=>x.id!==r.id),d));
 show(title,'<p><b>'+esc(studentName(r))+' · '+subjects[r.sub]+'</b></p><div class="changePreview">'+changes+'</div><p>'+detail+' 개별 일정과 이전 출결은 유지돼요. 개별 일정도 종료하려면 개별 일정표에서 취소해 주세요.</p>',
  ()=>demo?commit(()=>r.end=d,message):changeStudent(r,{kind:'endWeekday',from:d},rev,message),
  r.once?'이날 수업만 빼기':'이날부터 '+weekday+' 수업 빼기');
 modal.querySelector('[type=submit]').classList.add('danger')
}
function focusAttendanceTarget(selector){
 const row=$(selector);
 if(!row)return false;
 row.classList.add('flash');
 requestAnimationFrame(()=>{if(row.isConnected)row.scrollIntoView({block:'center',behavior:'smooth'})});
 return true
}
function openPersonalAttendance(id,d,from='',videoOnly=false){
 const r=(typeof allRows==='function'?allRows():db).find(o=>o.id===id);
 if(!r||!allowSubject(r.sub))return toast('담당 과목에서 이 수업을 찾지 못했어요.');
 const book=from?bookings.find(k=>k.id===id&&k.from===from&&k.date===d&&k.sub===r.sub):null;
 day=d;weeklyMode=false;monthly=false;selectedSub=r.sub;
 const video=videoOnly&&attendanceOn(d).find(item=>item.videoOnly&&item.r.id===id);
 viewTime=video?video.time:book?book.start:!from&&valid(r,d)?at(r,d):null;
 render();
 if(video&&focusAttendanceTarget('#v'+id))return;
 if(from&&book&&focusAttendanceTarget('#bk'+id+'-'+from))return;
 if(!from&&valid(r,d)&&focusAttendanceTarget('#r'+id))return;
 toast('선택한 날짜에 이 수업이 없어요. 공동 저장을 새로고침하고 다시 확인해 주세요.')
}
$('#picker').onchange=e=>{if(e.target.value){day=e.target.value;render()}};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=+b.dataset.id,r=allRows().find(o=>o.id===id),d=b.dataset.day||day;
 if(!account&&!demo||saving)return;
 if(isTeacher()&&['capacity','mode'].includes(a))return;
 if((a==='x'||a==='video-x')&&r&&dailyAbsence(r,d,a==='video-x'))return;
 if(a==='personal-video')return openPersonalAttendance(id,d,'',true);
 if(a==='personal-regular'||a==='personal-makeup')return openPersonalAttendance(id,d,a==='personal-makeup'?b.dataset.from:'');
 if(r?.camp&&['student','time','lesson-counts','settings','edit'].includes(a))return campDetail(r.camp.key,d,r.camp.slot);
 if(a==='camp-regular'&&r){const o=temporaryLesson(r,d);if(o)return campDetail(o.key,d,o.slot)}
 if(a==='student'&&r)return memoHome(r,d);
 if(a==='settings'&&r)return openStudentSettings(r,d);
 if((a==='edit'||a==='lesson-counts')&&r)return openLessonCounts(r,d,()=>{const latest=db.find(x=>x.id===id);if(latest)openStudentSettings(latest,d)});
 if(isTeacher()&&a==='time'&&r.provisional)return toast('시간이 불확실해요. 원장님께 먼저 확인해 주세요.');
 if(a==='current'){day=now();return focusTime(koreanMinutes())}
 if(a==='step')return focusTime(Math.max(0,Math.min(1439,lens()+Number(b.dataset.n))));
 if(a==='seats')return seats(+b.dataset.room);
 if(a==='seatbook')return reserve(r,d,lens());
 if(a==='capacity')return roomSetting(+b.dataset.room||0);
 if(a==='reserve')return reserve(r,d,null,null,!!b.closest?.('#makeupList')&&!!$('#makeupQuery')?.value.trim(),b.dataset.session);
 if(a==='cancelBooking'){
  const k=b.dataset.session?bookings.find(p=>p.id===r.id&&p.from===d&&p.date===b.dataset.session):booking(r,d);
  if(!k||k.split?.done||k.split&&!b.dataset.session)return;
  return show('보강 예약을 취소할까요?','<p>'+esc(studentName(r))+' · '+esc(subjects[r.sub])+'</p><p><b>'+k.date+' '+fmt(k.start)+'</b> 예약만 취소합니다. '+d+' 결석 기록은 유지됩니다.</p><button type="button" data-act="close" class="outline">취소하지 않고 닫기</button>',()=>commit(()=>{bookings=bookings.filter(x=>x!==k)},'예약을 취소했어요. 결석 기록은 남아 있어요.'),'예약 취소 확정')
 }
 if(a==='close')return modal.close();
 if(a==='undo'){
  if(!historyList.length)return toast('이 창에서 되돌릴 수 있는 변경이 없어요.');
  const saved=demo?historyList.pop():historyList.at(-1),msg='변경을 되돌렸어요.';
  if(typeof saved==='string')return commit(()=>unpack(saved),msg);
  const row=db.find(x=>x.id===saved.id&&x.sub===saved.sub);
  if(!row)return toast('최신 명단을 확인해 주세요.');
  return saveShared(null,msg,{change:{row,date:saved.date,state:saved.state}})
 }
 if(a==='pick'){try{$('#picker').showPicker()}catch{show('날짜 선택','<input type="date" id="gotod" required value="'+day+'">',()=>{day=$('#gotod').value;modal.close();render()},'이동')}} 
 else if(a==='prev'||a==='next'){const n=a==='next'?1:-1;day=monthly?first(shift(first(day),n<0?-1:32)):shift(day,weeklyMode?7*n:n);render()}
 else if(a==='day'||a==='month'||a==='week'){
  weeklyMode=a==='week';monthly=a==='month';if(weeklyMode)viewTime=null;render()
 }
 else if(a==='today'&&weeklyMode){day=now();render()}
 else if(a==='open'||a==='today'){day=a==='today'?now():d;weeklyMode=false;monthly=false;viewTime=r&&valid(r,day)?at(r,day):null;render();if(r)focusAttendanceTarget('#r'+id)}
 else if(a==='mode')switchMode()
 else if(a==='print')window.print();
 else if(a==='time'&&r.provisional&&!modal.open)editClass(r);
 else if(a==='time')timeEdit(r,d);
 else if(a==='delta'){const c=$('#clock');c.value=clock(Math.max(0,Math.min(1439,(parseTime(c.value)??900)+Number(b.dataset.n))));c.dispatchEvent(new Event('input',{bubbles:true}))}
 else if(a==='add')scheduleForm();
 else if(a==='class-actions'||a==='end')return showClassActions(r,d);
 else if(a==='absent-one')return markOneAbsence(r,d);
 else if(a==='end-weekday')return confirmEndWeekday(r,d);
 else if(a==='all'){
 const list=attendanceOn(day).filter(o=>!o.state&&!closedForLesson(o.r.sub,day));
 if(!list.length)return;
 show((selectedSub<0?'전체 과목':subjects[selectedSub])+' · '+attendanceTotal(list,needsLessonCount(attendanceOn(day)))+' 출석 확정','<p>'+list.map(o=>esc(studentName(o.r))+' · '+esc(subjects[o.r.sub])+' '+fmt(o.time)+(o.r.camp?' (특강)':o.videoOnly?' (개별 일정)':'')).join('<br>')+'</p>',()=>commit(()=>list.forEach(o=>recordPresence(o,day,'p')),'출석 처리했어요.'),'출석 확정')
 }
 else if(a==='video-p'||a==='video-x'){
 if(!r||closedForLesson(r.sub,day))return toast('휴원일에는 출결을 변경할 수 없어요.');
 const item=attendanceOn(day).find(o=>o.videoOnly&&o.r===r);
 if(!item)return toast('이날 개별 일정을 찾을 수 없어요. 시간표를 확인해 주세요.');
 const s=item.state===a.slice(-1)?'':a.slice(-1);
 commit(()=>recordPresence(item,day,s),studentName(r)+' · '+(s==='x'?'개별 일정 결석을 기록했어요. 등원 보강에는 추가되지 않아요.':s?'개별 일정 출석을 기록했어요.':'개별 일정 출결 표시를 취소했어요.'))
 }
 else if(a==='waive'||a==='unwaive'){
  if(r&&splitStatus(r,d))return toast('나눠서 예약한 보강을 먼저 확인해 주세요.');
  const waive=a==='waive';
  if(!r||!allowSubject(r.sub)||r.marks[d]!== (waive?'x':'n')||!waive&&r.withdrawn)return;
  if(closedForLesson(r.sub,d))return toast('휴원 설정과 결석 날짜를 확인해 주세요.');
  const k=booking(r,d),rev=account?.rev;
  return show(waive?'보강 없음으로 처리할까요?':'보강 없음 처리를 취소할까요?',
   '<p>'+esc(studentName(r))+' · '+esc(subjects[r.sub])+' · '+md(d)+' 결석분</p><p>'+(waive?'결석은 유지하고 보강 대기에서 제외해요. 실제 수업 횟수에는 포함하지 않아요.'+(k?' '+md(k.date)+' '+fmt(k.start)+' 보강 예약도 취소해요.':''):'결석을 유지하고 보강 대기로 되돌려요. 취소한 예약은 자동 복원되지 않아요.')+'</p>',
   ()=>r.withdrawn?changeStudent(r,{kind:'finish',from:d,waive:true},rev,'보강 없음으로 처리했어요.'):commit(()=>{r.marks[d]=waive?'n':'x';if(waive)bookings=bookings.filter(k=>k.id!==r.id||k.from!==d)},studentName(r)+' · '+md(d)+(waive?' 보강 없음':' 보강 대기')),
   waive?'보강 없음 처리':'보강 대기로 되돌리기')
 }
 else if(a==='done'||a==='reopen'||a==='partUndo'){
  if(!r||!allowSubject(r.sub))return;
  if(a==='done'){
   const entry=b.closest?.('#makeupList .ticket');
   if(entry){
    for(const old of document.querySelectorAll('#makeupList [data-processing]'))delete old.dataset.processing;
    entry.dataset.processing='yes'
   }
  }
  const progress=splitStatus(r,d);
  if(progress)return splitAction(r,d,b,progress,a);
  if(a==='partUndo'||b.dataset.session)return;
  if(!r||r.marks[d] !== (a==='done'?'x':'o'))return;
  const scheduled=booking(r,d);
  if(closedForLesson(r.sub,a==='done'&&scheduled?scheduled.date:d))return toast('휴원 설정과 보강 날짜를 확인해 주세요.');
  if(a==='reopen'){
   return show('보강 완료를 취소할까요?','<p>'+esc(studentName(r))+' · '+esc(subjects[r.sub])+' · '+d+' 결석분</p><p>보강 대기로 돌아갑니다. '+(scheduled?scheduled.date+' '+fmt(scheduled.start)+' 예약은 유지됩니다.':'결석 기록은 유지됩니다.')+'</p><button type="button" class="outline" data-act="close">완료 상태 유지</button>',()=>commit(()=>{r.marks[d]='x'},studentName(r)+' · '+md(d)+' 보강 대기'),'완료 취소 확정')
  }
  if(a==='done'){
   if(r.withdrawn)return finishWithdrawn(r,d);
   const hold=makeupWait(d,booking(r,d));if(hold)return toast(hold)
  }
  commit(()=>{r.marks[d]='o'},r.name+' · '+md(d)+' 보강 완료')
 }
 else if(a==='x'||a==='p'){
 if(!r||closedForLesson(r.sub,d))return toast('휴원일에는 출결을 변경할 수 없어요.');
 const s=r.marks[d]===a?'':a;
 const msg=r.name+' · '+(s==='x'?(r.camp&&!canCampMakeup(r,now())?'특강 결석을 기록했어요.':'결석, 전광판에 추가했어요.'):s?'출석':'출결 표시 취소');
 if(splitStatus(r,d))return toast('전체 보강 관리에서 나눠서 보강한 내역을 먼저 확인해 주세요.');
 const reserved=booking(r,d);
 const apply=()=>{
  if(!demo&&!reserved&&!r.camp&&!r.withdrawn)
   return saveShared(null,msg,{change:{row:r,date:d,state:s,focus:true}});
  return commit(()=>{
   if(s!=='x')bookings=bookings.filter(k=>k.id!==r.id||k.from!==d);
   viewTime=at(r,d);
   if(!s)delete r.marks[d];else r.marks[d]=s
  },msg)
 };
 if(s!=='x'&&reserved)return show('보강 예약도 취소할까요?','<p>'+esc(studentName(r))+' · '+md(d)+' 결석을 해제하면 '+md(reserved.date)+' '+fmt(reserved.start)+' 보강 예약도 취소돼요.</p>',apply,'결석 해제 및 예약 취소');
 apply()
 }
 else if(a==='help'&&isTeacher())show('선생님 출석부','<p>'+(featureOn('camp')?'특강 시간표에서 시간 칸을 눌러 이름을 검색하거나 여러 명을 붙여넣으세요. ':'')+'담당 과목의 출결, 보강, 메모와 알림을 확인하세요. 수업 시간순 아래에서 결석과 변경된 보강 일정을 확인하세요. 보강 날짜를 누르면 해당 날짜로 이동해요. 학생 이름을 누르면 결석, 보강 예약, 요일 변경을 선택할 수 있어요. 이름 왼쪽 시간을 누르면 선택한 날짜만 바뀝니다.</p><p>담당 과목에 신규 학생을 등록할 수 있어요. 학생 설정에서 하루만 결석으로 기록하거나, 담당 과목의 특정 요일 수업을 종료할 수 있어요. 수업 시간 편집과 정원 설정은 원장님이 관리해요. 공동 저장 표시가 나타난 뒤 다른 기기에서도 확인할 수 있어요.</p>');
 else if(a==='help')show('출석부 사용법',(realDirector()?'<p><b>학원 관리</b>에서 학원 전체 과목을 바꾸려면 <b>과목 관리</b>를 누르세요. 학생 한 명의 수강만 바꾸려면 <b>학생별 수강 관리</b>에서 이름을 찾고 해당 과목 옆의 <b>수정·삭제</b>를 누르세요. 추가 기능은 <b>학원 관리 → 추가 기능</b>에서 선택하세요.</p>':'')+'<p><b>교실 시간표</b>에서 과목과 요일을 고르세요. 이름을 짧게 누르면 수업 횟수를 확인하고, 길게 눌러 옮기면 배치를 편집합니다. 변경 확인 후 확정해야 적용됩니다. 최초 원본은 읽기 전용입니다. 주간 시간표에서는 한 주의 정규 수업을 한눈에 볼 수 있어요.</p><p>특강 시간표에서 기간과 요일을 정한 뒤 시간 칸을 누르면 여러 명을 한 번에 배정할 수 있어요. 상단의 과목을 고르면 그 과목의 명단, 일괄 출석, 알림과 보강만 보입니다. 전체를 누르면 모든 과목으로 돌아와요. 수업 시간순 아래에서 결석과 보강 일정을 확인하세요. 안내의 보강 날짜를 누르면 그날의 출석부가 열려요. </p><p><b>한 달 보기</b>의 전체 달력은 날짜별 출석·결석·보강 인원을 보여요. 날짜를 눌러 학생과 시간을 확인하세요. <b>학생별 달력</b>에서 이름을 찾고 과목을 선택하면 주당 횟수와 남은 수업이 나와요. 남은 수업은 월 기준에서 정규 출석과 보강 완료를 뺀 횟수예요. 특강, 1회 수업과 개별 일정만 있는 날은 정규 횟수에 더하지 않아요. <b>요일별 출석 명단</b>에서 같은 요일의 출결을 비교할 수 있어요.</p><p><b>수업 횟수 점검</b>에서 선택한 날짜의 수업 기간과 같은 해 누적 차이를 확인하세요. 이름을 누르면 수업 횟수 확인이 열려요. 보강 전광판 아래에는 오늘 기준 누적 부족만 표시해요.</p><p>왼쪽 위 학원 이름을 누르면 오늘 출석부로 돌아와요. 아래 <b>되돌리기</b>는 이 창에서 저장한 출결 등 최근 변경을 한 건씩 되돌립니다. 새로고침하거나 다른 기기의 변경을 불러오면 목록이 초기화될 수 있어요. 학생 등록, 과목 관리 등은 되돌리기에 포함되지 않아요. <b>인쇄</b>는 버튼에 표시된 화면을 인쇄합니다.</p><p>학생 이름에서 요일별 시간, 색상, 개별 알림을 설정하세요. 연두색 이름은 개별 일정 시작 5분 전 알림이 기본이에요. 알림은 출석부를 연 화면에서 작동해요. 소리 · 팝업 시험을 눌러 기기의 소리를 확인하세요.</p><p>학원 관리에서 과목별 정원을 설정할 수 있어요. 빈자리의 +를 누르면 그 시간에 가능한 보강생을 확인해요. 좌석은 출결과 등록된 수업 시간을 기준으로 계산해요.</p><p>예시 체험에서 연습한 후 출석부로 돌아가서 학생을 추가하세요. 예시와 내 기록은 따로 저장돼요.</p><p>이름 왼쪽의 시간을 눌러 바꾸세요. 240은 오후 2시 40분, 0840은 오전 8시 40분이에요. 매주 변경은 선택한 날부터 같은 요일의 정규 시간에 적용돼요. 개별 날짜에 따로 변경한 시간은 유지돼요.</p><p>출석이나 결석을 다시 누르면 취소돼요. 결석 건마다 보강을 완료하면 원래 날짜에 ⊗가 남아요. 결석일에 보강 완료 취소를 누르고 확인하면 대기 상태로 돌아가요.</p><p>공동 저장이 끝난 기록은 같은 학원에서 권한이 있는 계정으로 확인할 수 있어요. 과목별 선생님은 학원 관리에서 등록하세요. 예시는 이 기기에서만 보여요.</p>');
});
function duration(r){return r.duration||60}
// One absence stays on the original row. Reserved minutes occupy seats but
// only minutes taught reduce the balance. Each split date has its own action.
function splitStatus(r,d,list=bookings){
 const parts=list.filter(k=>k.id===r.id&&k.from===d&&k.split).sort((a,b)=>a.date.localeCompare(b.date));
 const credit=r.makeupCredit?.[d];
 if(!parts.length&&!credit)return null;
 const total=parts[0]?.split.total??credit.total;
 const taught=parts.reduce((n,k)=>n+(k.split.done?k.length:0),credit?.minutes||0);
 const reserved=parts.reduce((n,k)=>n+(k.split.done?0:k.length),0);
 return {total,parts,taught,reserved,left:total-taught,free:total-taught-reserved,carry:credit?.minutes||0}
}
function freeMakeup(r,from,dt){
 const s=splitStatus(r,from);
 return s?(s.parts.some(k=>k.date===dt)?0:s.free):booking(r,from)?0:duration(r)
}
function splitSummary(s){
 return '<div class="spBalance"><b>남은 '+s.left+'분</b><span>전체 '+s.total+'분 중 '+s.taught+'분 완료</span>'+
  '<progress max="'+s.total+'" value="'+s.taught+'" aria-label="완료한 보강 시간"></progress>'+
  '<small>예약 '+s.reserved+'분 · 미예약 '+s.free+'분</small></div>'
}
function splitLine(r,k,history=false){
 const attrs=' data-id="'+r.id+'" data-day="'+k.from+'" data-session="'+k.date+'"';
 const slot=makeupDate(k.date)+' '+fmt(k.start)+' · '+k.length+'분';
 const done=k.split.done;
 const controls=done?(r.withdrawn?'':'<button type="button" class="outline" data-act="partUndo"'+attrs+'>완료 취소</button>'):
  '<button type="button" class="outline" data-act="reserve"'+attrs+'>예약 변경</button>'+makeupDoneButton(r,k.from,k);
 return '<div class="spPart"><div class="spSlot">'+(history?slot:'<button type="button" data-act="personal-makeup" data-id="'+r.id+'" data-day="'+k.date+'" data-from="'+k.from+'">'+slot+'</button>')+
  '<b>'+(done?'완료':'예약')+'</b></div>'+(history||!controls?'':'<div class="right">'+controls+'</div>')+'</div>'
}
function splitLines(r,s,history=false){
 return (s.carry?'<small>이전 완료 '+s.carry+'분</small>':'')+s.parts.map(k=>splitLine(r,k,history)).join('')
}
function splitTicket(r,d,s){
 return '<div class="ticket spTicket"><strong>'+esc(studentName(r))+'</strong> '+subject(r)+
  '<small>'+makeupDate(d)+' '+fmt(at(r,d))+' 결석'+(r.withdrawn?' · 퇴원 후 보강':'')+'</small>'+
  splitSummary(s)+splitLines(r,s)+(s.free?'<button class="spAdd" type="button" data-act="reserve" data-id="'+r.id+'" data-day="'+d+'">＋ '+s.free+'분 예약하기</button>':'')+'</div>'
}
function splitAction(r,d,b,s,a){
 const part=s.parts.find(p=>p.date===b.dataset.session);
 if(a==='reopen'){
  const done=s.parts.filter(p=>p.split.done);
  if(!done.length)return toast('보관 기간이 지난 보강이에요.');
  return show('어느 보강을 다시 열까요?',done.map(k=>splitLine(r,k)).join(''),null)
 }
 if(!part)return toast('해당 보강 일정을 다시 확인해 주세요.');
 if(a==='partUndo'){
  if(!part.split.done||r.withdrawn)return;
  return show('이 날짜의 완료를 취소할까요?','<p>'+esc(studentName(r))+' · '+makeupDate(part.date)+' '+fmt(part.start)+' · '+part.length+'분</p><p>이 시간만 예약 상태로 돌아가고 다른 보강은 유지돼요.</p>',()=>commit(()=>{
   part.split.done=false;r.marks[d]='x'
  },'남은 보강 '+(s.left+part.length)+'분'),'완료 취소')
 }
 if(part.split.done||r.marks[d]!=='x')return;
 const hold=makeupWait(d,part);
 if(hold)return toast(hold);
 if(closedForLesson(r.sub,part.date))return toast('휴원 설정과 보강 날짜를 확인해 주세요.');
 const left=s.left-part.length;
 if(left<0)return toast('남은 시간을 다시 확인해 주세요.');
 const message=studentName(r)+' · '+(left?part.length+'분 완료 · 남은 '+left+'분':'보강 '+s.total+'분 모두 완료');
 if(r.withdrawn){
  const rev=account.rev;
  return show('이 보강을 완료할까요?','<p>'+esc(studentName(r))+' · '+makeupDate(part.date)+' '+part.length+'분</p><p>처리 후 남은 보강 '+left+'분</p>',()=>changeStudent(r,{kind:'finish',from:d,session:part.date},rev,message),'보강 완료')
 }
 return commit(()=>{part.split.done=true;r.marks[d]=left?'x':'o'},message)
}
function minutePicker(max,len){
 return '<div class="spPicker"><label for="mkMinutes">이번 보강 시간 <span>최대 '+max+'분</span></label><div class="spOptions">'+
  [30,60,90].filter(t=>t<max).concat(max).map(t=>'<button type="button" data-minutes="'+t+'">'+(t===max?'전부 ':'')+t+'분</button>').join('')+
  '</div><div class="spDirect"><label for="mkMinutes">직접 입력</label><input type="number" id="mkMinutes" min="1" max="'+max+'" step="1" required inputmode="numeric" value="'+len+'">분</div><small id="mkBalance" role="status"></small></div>'
}
function booking(r,d){return bookings.find(k=>k.id===r.id&&k.from===d)}
function slotsFor(sub,d,ignore){
 const entries=rows(d).filter(r=>!r.provisional&&r.sub===sub&&!['x','o','n'].includes(r.marks[d])).map(r=>({start:at(r,d),length:duration(r),name:studentName(r),learner:r}));
 return entries.concat(bookings.filter(k=>k!==ignore&&k.sub===sub&&k.date===d).map(k=>{const r=allRows().find(x=>x.id===k.id);return {...k,learner:r,name:r?studentName(r):k.name}}))
}
function peak(slots,start=0,end=1440){
 let events=[];
 for(let k of slots){
 let a=Math.max(k.start,start),b=Math.min(k.start+k.length,end);
 if(b>a)events.push([a,1],[b,-1])
 }
 let count=0,max=0;events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(([t,n])=>max=Math.max(max,count+=n));return max
}
let viewTime=null;
const koreanMinutes=()=>Math.floor((Date.now()+32400000)/60000)%1440;
function lens(){
 if(viewTime!==null)return viewTime;
 if(demo)return 880;
 if(day===now())return koreanMinutes();
 return visibleRows(day).length?at(visibleRows(day)[0],day):840
}
function focusTime(t){
 viewTime=t;render()
}
function canFit(r,t,dt=day,len=duration(r)){
 const s=settings[r.sub];
 return !!dt&&dt>=bookStart()&&!makeupScheduleIssue(r,dt,t,len)&&(!s.limit||!db.some(x=>x.provisional&&(x.unknown||x.sub===r.sub)&&valid(x,dt)&&!['x','o','n'].includes(x.marks[dt])))&&t>=s.open&&t+len<=s.close&&(!s.limit||peak(slotsFor(r.sub,dt),t,t+len)<s.limit)&&
 !settings.some((_,i)=>slotsFor(i,dt).some(a=>sameLearner(a.learner,r)&&a.start<t+len&&t<a.start+a.length))
}
function seatInfo(i){
 const t=lens(),s=settings[i],all=slotsFor(i,day),present=all.filter(k=>k.start<=t&&k.start+k.length>t);
 const free=s.limit-present.length;
 let until=s.close;
 if(free>0)for(let k of all)if(k.start>t&&k.start<until&&peak(all,k.start,k.start+1)>=s.limit)until=k.start;
 return {t,s,all,present,free,until}
}
function seats(i){
 const {t,s,all,present,free,until}=seatInfo(i);
 const waiting=pending().filter(x=>!x.r.provisional&&x.r.sub===i&&freeMakeup(x.r,x.d,day)>0);
 const ready=waiting.filter(x=>canFit(x.r,t,day,freeMakeup(x.r,x.d,day)));
 const canBook=t>=s.open&&t<s.close&&free>0;
 let fit=canBook?fmt(until)+'까지 한 자리 이상 비어요.':free<=0?'이 시간은 만석이에요.':'보강 가능 시간은 '+clock(s.open)+' ~ '+clock(s.close)+'예요.';
 show(esc(s.name)+' · '+fmt(t),'<p>'+md(day)+' · '+present.length+'명 배정 · '+(free>=0?'빈자리 '+free+'개':'정원 '+(-free)+'명 초과')+'</p>'+
 present.map(a=>'<div class="attending"><b>'+esc(a.name)+'</b><span>'+clock(a.start)+' ~ '+clock(a.start+a.length)+'</span></div>').join('')+
 '<div class="available">'+fit+'</div><h3>이 시간에 가능한 보강</h3>'+
 (ready.length?ready.map(({r,d})=>'<div class="attending"><div><b>'+esc(studentName(r))+'</b><small>'+md(d)+' 결석 · '+freeMakeup(r,d,day)+'분</small></div><button type="button" class="outline" data-act="seatbook" data-id="'+r.id+'" data-day="'+d+'">예약하기</button></div>').join(''):'<p>'+(waiting.length?'가능한 학생이 없어요. 다른 시간을 선택해 보세요.':'예약 전인 보강이 없어요.')+'</p>')+
 '<button type="button" class="danger settingslink" data-act="capacity" data-room="'+i+'">과목별 정원 설정</button>')
}
const chair='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="8" rx="2.5" fill="currentColor"/><path d="M7 10v5m10-5v5M6 16l-1 5m13-5 1 5"/><rect x="3" y="14" width="18" height="3" rx="1.5" fill="currentColor"/></svg>';
function roomStrip(){
 const t=lens();
 return '<section class="seatpanel"><div class="seathead"><div class="right"><strong>교실 자리</strong><small>시간표 기준 · 빈자리 ＋로 보강 예약</small></div><div class="timebar"><button data-act="step" data-n="-10">−10분</button><label class="lens">'+fmt(t)+'<input id="lens" type="time" aria-label="자리 확인 시각" value="'+clock(t)+'"></label><button data-act="step" data-n="10">+10분</button><button data-act="current">현재</button></div></div><div class="rooms '+(selectedSub>=0?'filtered':'')+'">'+settings.map((s,i)=>{
 if(!allowSubject(i)||selectedSub>=0&&selectedSub!==i)return '';if(i===3&&s.name==='기타'&&selectedSub!==3&&!s.limit&&!allRows().some(r=>!r.provisional&&r.sub===3))return '';
 const uncertain=s.limit&&db.some(r=>valid(r,day)&&r.provisional&&(r.unknown||r.sub===i)&&!['x','o','n'].includes(r.marks[day]));
 const {present,free,all}=seatInfo(i),over=s.limit&&peak(all)>s.limit;
 const attrs=' data-act="seats" data-room="'+i+'"',label=free>0?'빈자리 '+free+'개':free===0?'만석':(-free)+'명 초과';
 let icons='';
 if(s.limit){
 const boxes=Math.min(s.limit,24);
 let taken=Math.min(present.length,boxes);
 if(s.limit>24&&free>0)taken=Math.max(1,Math.min(boxes-1,Math.round(present.length/s.limit*boxes)));
 if(!present.length)taken=0;
 icons=s.limit<=24?'<div class="chairs" style="--cols:'+Math.min(6,s.limit)+'">'+Array.from({length:boxes},(_,n)=>n<taken?'<span class="taken">'+chair+'</span>':'<span class="vacant">+</span>').join('')+'</div>':'<div class="occupancy"><span style="width:'+Math.min(100,present.length/s.limit*100)+'%"></span></div>';
 }
 return '<div class="room '+(free<0&&s.limit?'over':'')+'">'+(isTeacher()?'<b class="roomname">'+s.name+'</b>':'<button class="roomname" data-act="capacity" data-room="'+i+'" aria-label="'+s.name+' 정원 설정">'+s.name+pencil+'</button>')+
 (uncertain?'<div class="nolimit"><small>시간표 확인 중</small><b>자리 미확정</b></div>':s.limit?'<button class="seatview"'+attrs+' aria-label="'+s.name+' '+label+' 확인">'+icons+'<div class="spread"><span class="'+(free>0?'green':free<0?'red':'')+'">'+label+'</span><small>'+present.length+' / '+s.limit+'명</small></div></button>':'<div class="nolimit"><b>'+present.length+'명</b><small>정원 제한 없음'+(db.some(x=>valid(x,day)&&x.provisional&&x.sub===i)?' · 미확정 제외':'')+'</small></div>')+
 (over&&free>=0?'<small class="red">다른 시간대 정원 초과</small>':'')+'</div>'
 }).join('')+'</div></section>'
}
function makeupDate(d){return (d.slice(0,4)===now().slice(0,4)?'':d.slice(0,4)+'년 ')+md(d)}
function ticket({r,d}){
 const progress=splitStatus(r,d);
 if(progress)return splitTicket(r,d,progress);
 if(r.provisional)return '<div class="ticket"><strong>'+esc(studentName(r))+'</strong> '+subject(r)+'<small>'+makeupDate(d)+' 결석 · 수업 확인 필요</small><div class="right"><button class="outline" data-act="settings" data-id="'+r.id+'" data-day="'+d+'">수업 확인</button>'+makeupDoneButton(r,d,booking(r,d))+makeupWaiveButton(r,d)+'</div></div>';
 const k=booking(r,d),attrs=' data-id="'+r.id+'" data-day="'+d+'"';
 return '<div class="ticket"><strong>'+esc(studentName(r))+'</strong> '+subject(r)+'<small>'+makeupDate(d)+' '+fmt(at(r,d))+' 결석 · '+duration(r)+'분'+(r.withdrawn?' · 퇴원 후 보강':'')+'</small>'+(k?'<button class="booked" data-act="personal-makeup" data-id="'+r.id+'" data-day="'+k.date+'" data-from="'+k.from+'">'+makeupDate(k.date)+' '+fmt(k.start)+' 예약</button>':d>now()?'<small>먼저 보강하려면 날짜와 시간을 예약해 주세요.</small>':'')+'<div class="right"><button class="outline" data-act="reserve"'+attrs+'>'+(k?'예약 변경':'보강 예약')+'</button>'+makeupDoneButton(r,d,k)+makeupWaiveButton(r,d)+'</div></div>'
}
function activeRegularRows(list,sub,today){
 return list.filter(r=>r.sub===sub&&!r.once&&!r.withdrawn&&
  valid(r,nextDay(r.start>today?r.start:today,r.w)));
}
function durationsFit(list,minutes){
 return Number.isInteger(minutes)&&minutes>=1&&minutes<=720&&list.every(r=>
  [...Object.values(r.times),...Object.values(r.special)].every(t=>t+minutes<=1440));
}
function roomSetting(i){
 if(!demo&&account?.role!=='director')return;
 const s=settings[i],live=!demo&&account?.role==='director';
 const regulars=live?activeRegularRows(db,i,now()):[],count=new Set(regulars.map(r=>r.studentKey||anchor(r))).size;

 show('과목별 정원 설정','<label for="room">과목</label><select id="room">'+subjects.map((label,n)=>!allowSubject(n)?'':'<option value="'+n+'" '+(n===i?'selected':'')+'>'+label+'</option>').join('')+'</select><label class="choice"><input id="limited" type="checkbox" '+(s.limit?'checked':'')+'>과목 전체 동시 수업 정원 관리</label><div id="limitbox"><label for="cap">한 번에 수업할 수 있는 인원</label><input id="cap" type="number" min="1" max="500" value="'+(s.limit||4)+'"><p>교실을 합산해 겹치는 시간에만 인원을 세고, 결석한 자리는 비워 둬요. 오늘부터 예정된 수업과 보강이 새 정원을 넘으면 저장할 수 없어요.</p></div><p id="free">인원 제한 없이 보강 시간을 직접 지정해요.</p><label for="def">새 학생 기본 수업 시간 (분)</label><input id="def" type="number" min="1" max="720" required value="'+s.duration+'">'+(regulars.length?'<label class="choice"><input type="checkbox" id="roomApplyCurrent"> 현재 수강생 '+count+'명에게도 적용 ('+regulars.length+'개 정규 수업)</label><p>등원 시각과 출결, 이미 잡아 둔 보강은 그대로예요.</p>':'')+'<label for="start">보강 가능 시간</label><div class="right"><input type="time" required id="start" value="'+clock(s.open)+'">~<input type="time" required id="finish" aria-label="보강 종료" value="'+clock(s.close)+'"></div>',()=>{
 const open=parseTime($('#start').value),close=parseTime($('#finish').value);
 if(close<=open)return error('마감 시간을 시작 시간보다 늦게 설정해 주세요.');
 const minutes=Number($('#def').value),limit=$('#limited').checked?+$('#cap').value:0;
 const applyCurrent=$('#roomApplyCurrent')?.checked;
 const list=applyCurrent?activeRegularRows(db,i,now()):[];
 if(!durationsFit(list,minutes))return error('수업 시간을 확인해 주세요. 등원부터 종료까지 같은 날이어야 해요.');
 const changed=list.filter(r=>duration(r)!==minutes).length;
 commit(()=>{
  settings[i]={...s,limit,duration:minutes,open,close};
  for(const r of list)if(duration(r)!==minutes)r.duration=minutes;
 },s.name+' 기본 '+minutes+'분'+(applyCurrent?' · 기존 정규 수업 '+changed+'개 변경':'')+' 저장했어요.')
 },'이 교실 설정 저장');
 $('#room').onchange=e=>roomSetting(+e.target.value);
 const sync=()=>{const t=$('#limited').checked;$('#limitbox').hidden=!t;$('#cap').disabled=!t;$('#cap').required=t;$('#free').hidden=t};$('#limited').onchange=sync;sync()
}
function reserve(r,d,preferred=null,preferredDate=null,keepSearch=false,session=null){
 if(!r||!allowSubject(r.sub)||r.marks[d]!=='x')return toast('결석 기록을 다시 확인해 주세요.');
 const s=settings[r.sub],progress=splitStatus(r,d);
 const k=progress?progress.parts.find(x=>x.date===session):booking(r,d);
 if(session&&!k||k?.split?.done)return toast('해당 예약을 다시 확인해 주세요.');
 if(progress&&!session&&!progress.free)return show('보강 예약 변경',splitSummary(progress)+splitLines(r,progress),null);
 const total=progress?.total??k?.length??duration(r);
 const max=progress?progress.free+(k?.length||0):total;
 let len=k?.length??max;
 let start=preferred!==null?(preferredDate||day):k?.date||(day>now()?day:[d,now()].sort().at(-1));
 const taken=dt=>progress?.parts.some(p=>p!==k&&p.date===dt);
 if(!preferredDate)while(taken(start))start=shift(start,1);
 show(esc(studentName(r))+' · 보강 예약','<p>'+(r.camp?'특강 '+esc(campOf(r)?.title||'')+' · ':'')+md(d)+' 결석분 · '+esc(s.name)+' · 전체 '+total+'분<br>'+clock(s.open)+' ~ '+clock(s.close)+' · '+(s.limit?'정원 '+s.limit+'명':'정원 제한 없음')+ '</p>'+minutePicker(max,len)+'<label for="rd">보강 날짜</label><input id="rd" type="date" min="'+(bookStart()||'1900-01-01')+'" required value="'+start+'"><label for="rt">시작 시간</label><input type="time" id="rt" required value="'+clock(preferred??k?.start??s.open)+'"><div id="suggest"></div><p id="avail"></p>'+(k?'<button type="button" class="danger" data-act="cancelBooking" data-day="'+d+'" data-id="'+r.id+'" data-session="'+k.date+'">예약 취소</button>':''),()=>{
 const dt=$('#rd').value,t=parseTime($('#rt').value);
 len=Number($('#mkMinutes').value);
 if(!Number.isInteger(len)||len<1||len>max)return error('이번 보강은 1~'+max+'분으로 입력해 주세요.');
 if(taken(dt))return error('이미 나눠서 보강한 날짜예요. 다른 날을 선택해 주세요.');
 if(t===null||!check(t))return error(dt&&t!==null&&makeupScheduleIssue(r,dt,t,len)||'가능한 날짜와 시간을 확인해 주세요.');
 commit(()=>{
 if(k)bookings.splice(bookings.indexOf(k),1);
 bookings.push({id:r.id,from:d,date:dt,start:t,name:r.name,sub:r.sub,length:len,
  ...(progress||len<total?{split:{total,done:false}}:{})});
 if(!keepSearch&&!((progress||len<total)&&$('#makeupList')?.open)){viewTime=t;day=dt;weeklyMode=false;monthly=false}
 },r.name+' · '+md(dt)+' '+fmt(t)+' · '+len+'분 예약'+(max>len?' · 미예약 '+(max-len)+'분':''))
 },'보강 예약하기');
 let slots=[],own=[];
 function check(t){
 const dt=$('#rd').value;
 return Number.isInteger(len)&&len>0&&len<=max&&!taken(dt)&&!!dt&&dt>=bookStart()&&!makeupScheduleIssue(r,dt,t,len)&&(!s.limit||!db.some(x=>x.provisional&&(x.unknown||x.sub===r.sub)&&valid(x,dt)&&!['x','o','n'].includes(x.marks[dt])))&&t>=s.open&&t+len<=s.close&&(!s.limit||peak(slots,t,t+len)<s.limit)&&!own.some(a=>t<a.start+a.length&&a.start<t+len)
 }
 function detail(){
 const t=parseTime($('#rt').value);error('');
 $('#avail').textContent=t!==null&&check(t)?($('#rd').value<d?'결석일 전 보강 · ':'')+'종료 '+clock(t+len)+(s.limit?' · 예약 후 최대 '+(peak(slots,t,t+len)+1)+' / '+s.limit+'명':' · 예약 가능'):$('#rd').value&&t!==null&&makeupScheduleIssue(r,$('#rd').value,t,len)||'운영 시간, 정원 또는 학생의 다른 수업과 겹치는지 확인하세요.'
 }
 function refresh(resetTime=true){
 len=Number($('#mkMinutes').value);
 const validMinutes=Number.isInteger(len)&&len>=1&&len<=max;
 for(const b of modal.querySelectorAll('[data-minutes]'))b.setAttribute('aria-pressed',String(+b.dataset.minutes===len));
 $('#mkBalance').textContent=validMinutes?(max>len?'예약 후 '+(max-len)+'분은 다른 날에 예약할 수 있어요.':'나눠서 보강할 때는 이번에 할 시간만 선택하세요.'):'1~'+max+'분을 입력하세요.';
 const dt=$('#rd').value;
 if(!validMinutes||taken(dt)){
  $('#suggest').innerHTML='';$('#avail').textContent=taken(dt)?'이 결석분의 보강이 있는 날짜예요. 다른 날을 골라 주세요.':'';
  return
 }
 if(!dt){$('#suggest').innerHTML='';return}
 slots=slotsFor(r.sub,dt,k);
 own=settings.flatMap((_,i)=>slotsFor(i,dt,k)).filter(a=>sameLearner(a.learner,r));
 let choices=[];
 if(s.limit){
 for(let t=s.open;t+len<=s.close;t+=10)if(check(t)&&(demo||dt>now()||dt===now()&&t>=koreanMinutes()))choices.push(t);
 choices.sort((a,b)=>Math.abs(a-at(r,d))-Math.abs(b-at(r,d))||a-b)
 }
 $('#suggest').innerHTML=!s.limit?'':choices.length?'<p>원래 등원 시간과 가까운 빈자리</p><div class="quick">'+choices.slice(0,4).map(t=>'<button type="button" data-pick="'+t+'">'+clock(t)+'</button>').join('')+'</div>':'<p>10분 간격으로 추천할 빈자리가 없어요.</p>';
 $('#suggest').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#rt').value=clock(+b.dataset.pick);detail()});
 if(resetTime&&preferred===null&&choices.length&&(!k||dt!==k.date))$('#rt').value=clock(choices[0]);
 detail()
 }
 for(const b of modal.querySelectorAll('[data-minutes]'))b.onclick=()=>{$('#mkMinutes').value=b.dataset.minutes;refresh(false)};
 $('#mkMinutes').oninput=()=>refresh(false);
 $('#rd').onchange=()=>refresh();$('#rt').oninput=detail;refresh()
}

document.addEventListener('change',e=>{if(e.target.id==='lens'&&e.target.value)focusTime(parseTime(e.target.value))});
setInterval(()=>{if(!monthly&&!modal.open&&viewTime===null&&!demo&&day===now()&&document.activeElement.id!=='lens'&&document.querySelector('.seatpanel'))document.querySelector('.seatpanel').outerHTML=roomStrip()},60000);
