'use strict';
// The server owns the timetable and enrollment dates. Ordinary rollbook saves
// can only change a special lesson's attendance and makeup reservations.
const campList=()=>demo?[]:(account?.camps||[]).filter(c=>allowSubject(c.sub));
const campOf=r=>campList().find(c=>c.id===r.camp.key);
const campStop=c=>c.ended?shift(c.ended,-1):c.to;
const campClosed=c=>campStop(c)<c.from||campStop(c)<now();
function canCampMakeup(r,d){
 const c=campOf(r);
 return !!c&&(c.makeup==='open'||c.makeup==='period'&&d>=c.from&&d<=campStop(c))
}
const campPolicy={none:'결석만 기록',period:'특강 기간에만 보강',open:'종료 후에도 보강 가능'};
function campHour(h){
 return h===24?'밤 12시':h===12?'낮 12시':(h<12?'오전 ':'오후 ')+(h%12||12)+'시'
}
const campClock=m=>campHour(Math.floor(m/60))+(m%60?' '+m%60+'분':'');
const campWhen=s=>campClock(s.start)+' – '+campClock(s.start+s.length);
function nextCampSlot(prev){
 const standard={days:[1,2,3,4,5],start:600,length:60,limit:0};
 if(!prev)return standard;
 const start=prev.start+prev.length;
 if(start>=1440||prev.length<=0)return {...standard,days:prev.days};
 return {days:prev.days,start,length:Math.min(prev.length,1440-start),limit:0}
}
// Native 12-hour pickers use 오전 12시 for midnight. Keep the hour value
// numeric, give noon a distinct Korean label, and offer 24:00 only as an end.
function campClockFields(label,value,end){
 const h=Math.floor(value/60),m=value%60;
 const option=(n,v,text)=>'<option value="'+n+'"'+(n===v?' selected':'')+'>'+text+'</option>';
 const hours=[];
 if(h<7)hours.push(h); // preserve legacy times on an explicit copy
 for(let i=7;i<=(end?24:23);i++)hours.push(i);
 const mins=Array.from({length:60},(_,i)=>i);
 const minutes=other=>mins.filter(n=>!!(n%10)===other).map(n=>option(n,m,String(n).padStart(2,'0')+'분')).join('');
 return '<div class="cpClock"><span>'+label+'</span><select class="cpHour" aria-label="'+label+' 시">'+
  hours.map(n=>option(n,h,campHour(n))).join('')+'</select><select class="cpMin" aria-label="'+label+' 분">'+
  minutes(false)+'<optgroup label="그 외 분">'+minutes(true)+'</optgroup></select></div>'
}
function campSlotProblem(s){
 if(!s.days.length)return '수업할 요일을 선택해 주세요.';
 if(!(s.length>0))return '종료 시간을 시작 시간보다 늦게 골라 주세요.';
 if(s.start+s.length>1440)return '수업은 당일 밤 12시까지 마칠 수 있어요.';
 return ''
}
const campWeek=days=>weekOrder.filter(w=>days.includes(w)).map(w=>week[w]).join('·');
const campTimes=(c,i)=>campRows.filter(r=>r.camp.key===c.id&&(i==null||i===r.camp.slot));
function campDates(c,s,excluded){
 const list=[];
 for(let d=c.from,end=campStop(c);d&&d<=end&&list.length<=366;d=shift(d,1)){
  if(!s.days.includes(wd(d)))continue;
  if(closedForLesson(c.sub,d))excluded?.add(d);
  else list.push(d)
 }
 return list
}
const campBtn=(action,text,cls='outline')=>'<button type="button" class="'+cls+'" data-camp="'+esc(action)+'">'+text+'</button>';
function campScreen(title,html,click,save,label){
 show(esc(title),'<div class="campUI">'+html+'</div>',save,label);
 modal.scrollTop=0;
 $('.campUI').onclick=e=>{
  const b=e.target.closest('[data-camp]');
  if(b&&!saving){error('');click(...b.dataset.camp.split('/'))}
 }
}
function campProblem(msg){
 error(msg);
 modal.querySelector('.err').scrollIntoView({block:'nearest'})
}
async function campWrite(change,confirm=true,after){
 if(demo||!account||saving)return;
 if(!online)return campProblem('연결을 확인하고 다시 시도해 주세요.');
 cycle++;lockBook(true);
 let result;
 try{
  result=await rpc('camp',{rev:account.rev,change,confirm});
  if(confirm){receive(result);historyList=[];render()}
 }catch(e){
  if(e.status===409){
   modal.close();toast(e.message);
   try{receive(await rpc('read'));render()}catch(err){accountError(err)}
  }else if(e.status===401)accountError(e);
  else campProblem(e.message)
 }finally{lockBook(false)}
 if(result&&modal.open)after?.(confirm?result.campPlan:result.plan)
}
function campHome(){
 if(!account||demo)return;
 const list=campList().slice().sort((a,b)=>a.from.localeCompare(b.from));
 function card(c){
  const label=campClosed(c)?'종료':c.from>now()?'예정':'진행 중';
  const n=new Set(campTimes(c).map(r=>r.studentKey||studentName(r))).size;
  return campBtn('view/'+c.id,'<span><small>'+subjects[c.sub]+' · '+esc(c.teacher||'담당 선생님')+'</small><b>'+esc(c.title)+'</b><small>'+c.from+' ~ '+(c.ended&&c.ended<=c.from?'시작 전 종료':campStop(c))+' · '+n+'명</small></span><span class="campPill">'+label+'  ›</span>','campCard')
 }
 const past=list.filter(campClosed),current=list.filter(c=>!campClosed(c));
 campScreen('특강 시간표','<p>방학특강처럼 기간이 정해진 수업을 관리해요. 배정한 학생은 해당 날짜의 출석부에 자동으로 표시돼요.</p>'+
  campBtn('new','＋ 특강 만들기','campPrimary')+
  (current.length?current.map(card).join(''):'<div class="campNote">진행 중이거나 예정된 특강이 없어요.</div>')+
  (past.length?'<details class="campFold"><summary>종료한 특강 · '+past.length+'개</summary>'+past.reverse().map(card).join('')+'</details>':''),
  (a,key)=>a==='new'?campForm():campDetail(key))
}
function campCheckboxes(days,checked=days){
 return '<div class="campDays">'+weekOrder.filter(w=>days.includes(w)).map(w=>'<label><input type="checkbox" value="'+w+'" '+(checked.includes(w)?'checked':'')+'><span>'+week[w]+'</span></label>').join('')+'</div>'
}
const campChecked=el=>Array.from(el.querySelectorAll('.campDays input:checked'),n=>+n.value);
function campForm(copy){
 const start=copy?shift(copy.to<now()?now():copy.to,1):day<now()?now():day;
 const end=shift(start,copy?Math.round((date(copy.to)-date(copy.from))/86400000):20);
 const sub=copy?.sub??(selectedSub>=0?selectedSub:subjects.findIndex((_,i)=>allowSubject(i)));
 const option=(v,label,on)=>'<option value="'+v+'" '+(on?'selected':'')+'>'+label+'</option>';
 campScreen(copy?'특강 복사':'특강 만들기',campBtn('back','‹ 시간표로','campLink')+
  (copy?'<p>기간을 확인하세요. 학생과 출결은 복사하지 않아요.</p>':'')+
  '<label for="cpTitle">특강 이름</label><input id="cpTitle" required maxlength="60" placeholder="예) 겨울방학 파닉스" value="'+esc(copy?.title||'')+'">'+
  '<div class="campCols"><label>과목<select id="cpSub">'+subjects.map((s,i)=>allowSubject(i)?option(i,s,sub===i):'').join('')+'</select></label>'+
  '<label>담당 선생님<input id="cpOwner" maxlength="30" placeholder="선택 입력" value="'+esc(copy?.teacher??(isTeacher()?account.label.slice(0,30):''))+'"></label></div>'+
  '<div class="campCols"><label>시작일<input type="date" required id="cpFrom" value="'+start+'"></label><label>종료일<input type="date" required id="cpTo" value="'+end+'"></label></div>'+
  '<div id="cpSlots"></div>'+campBtn('more','＋ 시간대 추가','campLink')+
  '<label for="cpMakeup">결석 시 보강</label><select id="cpMakeup">'+Object.entries(campPolicy).map(([v,label])=>option(v,label,(copy?.makeup||'none')===v)).join('')+'</select>'+
  '<div id="cpPreview" class="campNote" aria-live="polite"></div><details id="cpClosed" hidden><summary>제외한 휴원일 보기</summary><div id="cpClosedList"></div></details>',
  (a,i)=>{
   if(a==='back')return copy?campDetail(copy.id):campHome();
   if(a==='more'){if(blocks().length>=20)return campProblem('시간대는 최대 20개까지 추가할 수 있어요.');add(nextCampSlot(collect().slots.at(-1)));blocks().at(-1).scrollIntoView({block:'nearest'})}
   if(a==='remove'&&blocks().length>1)blocks()[i].remove();
   if(a==='noon'){
    const end=blocks()[i].querySelectorAll('.cpClock')[1];
    end.querySelector('.cpHour').value='12';
    end.querySelector('.cpMin').value='0';
    end.onchange()
   }
   update()
  },()=>{
   const info=collect();
   if(!info.title)return campProblem('특강 이름을 적어 주세요.');
   if(!period(info))return campProblem('기간을 확인해 주세요. 최대 366일까지 만들 수 있어요.');
   const invalid=info.slots.findIndex(s=>campSlotProblem(s)||!campDates(info,s).length);
   if(invalid!==-1){
    const block=blocks()[invalid];
    block.scrollIntoView({block:'center'});
    return
   }
   campWrite({kind:'create',info},true,plan=>campDetail(plan.key))
  },'시간표 만들기');
 const blocks=()=>Array.from($('#cpSlots').children);
 function add(s=nextCampSlot()){
  $('#cpSlots').insertAdjacentHTML('beforeend','<section class="campBlock"><div class="spread"><b>수업 요일</b><button type="button" class="campLink">시간대 삭제</button></div>'+campCheckboxes(weekOrder,s.days)+
   campClockFields('시작 시간',s.start,false)+campClockFields('종료 시간',s.start+s.length,true)+
   '<div class="cpSummary" aria-live="polite"></div><button type="button" class="campLink cpNoon" hidden>종료를 낮 12시로 바꾸기</button>'+
   '<label>정원 (명)<input type="number" min="1" max="500" value="'+(s.limit||'')+'" placeholder="비워 두면 제한 없음"></label></section>');
  const el=blocks().at(-1),[start,end]=el.querySelectorAll('.cpClock');
  let duration=s.length;
  // Preserve the selected duration when the teacher changes the start.
  start.onchange=()=>{
   const finish=Math.min(1440,readClock(start)+duration),h=Math.floor(finish/60);
   const hours=end.querySelector('.cpHour');
   if(h<7&&!Array.from(hours.options).some(o=>+o.value===h))hours.add(new Option(campHour(h),h),0);
   hours.value=String(h);
   end.querySelector('.cpMin').value=String(finish%60);
   update()
  };
  end.onchange=()=>{
   const length=readClock(end)-readClock(start);
   if(length>0)duration=length;
   update()
  }
 }
 function readClock(el){
  const h=+el.querySelector('.cpHour').value,m=el.querySelector('.cpMin');
  if(h===24)m.value='0';
  m.disabled=h===24;
  return h*60+ +m.value
 }
 function collect(){
  return {title:$('#cpTitle').value.trim(),teacher:$('#cpOwner').value.trim(),sub:+$('#cpSub').value,from:$('#cpFrom').value,to:$('#cpTo').value,makeup:$('#cpMakeup').value,
   slots:blocks().map(el=>{
    const [a,b]=el.querySelectorAll('.cpClock'),start=readClock(a),finish=readClock(b);
    return {days:campChecked(el),start,length:finish-start,limit:+el.querySelector('input[type=number]').value}
   })}
 }
 const period=c=>c.from&&c.to&&c.to>=c.from&&c.to<=shift(c.from,365);
 function update(){
  error('');
  const c=collect(),els=blocks(),all=[],excluded=new Set();
  let issue='';
  els.forEach((el,i)=>{
   const b=el.querySelector('button'),s=c.slots[i],summary=el.querySelector('.cpSummary');
   b.hidden=els.length===1;b.dataset.camp='remove/'+i;el.querySelector('b').textContent=els.length===1?'수업 요일':(i+1)+'번째 시간대';
   const dates=period(c)?campDates(c,s,excluded):[];
   const problem=campSlotProblem(s)||(period(c)&&!dates.length?'수업일이 없어요. 요일과 휴원일을 확인해 주세요.':'');
   if(problem&&!issue)issue=(i+1)+'번째 시간대 · '+problem;
   const noon=el.querySelector('.cpNoon'),late=s.start<720&&s.start+s.length===1440;
   noon.hidden=!late;noon.dataset.camp='noon/'+i;
   summary.classList.toggle('cpWarning',!!problem||late);
   summary.textContent=problem||campWhen(s)+' · '+s.length+'분'+(dates.length?' · '+dates.length+'회':'')+(late?' · 밤 12시는 자정이에요.':'');
   all.push(...dates)
  });
  all.sort();
  $('#cpClosed').hidden=!excluded.size;
  $('#cpClosedList').textContent=[...excluded].sort().map(md).join(' · ');
  const preview=$('#cpPreview');
  preview.classList.toggle('cpWarning',!!issue||!period(c));
  preview.textContent=!period(c)?'시작일과 종료일을 확인해 주세요. 최대 366일까지 만들 수 있어요.':issue||
   (els.length>1?els.length+'개 시간대 합계 ':'총 ')+all.length+'회 · 첫 수업 '+md(all[0])+' · 마지막 수업 '+md(all.at(-1))+' (휴원일 제외)'
 }
 if(copy)copy.slots.forEach(add);else add();
 $('.campUI').oninput=e=>{if(e.target.matches('#cpSub,#cpFrom,#cpTo,.campDays input'))update();else error('')};update()
}
function campDetail(key,focus='',slotIndex=null,msg=''){
 const c=campList().find(c=>c.id===key);
 if(!c)return campHome();
 const roster=campTimes(c),closed=campClosed(c);
 const sessions=c.slots.flatMap((s,i)=>campDates(c,s).map(d=>({s,i,d}))).sort((a,b)=>a.d.localeCompare(b.d)||a.s.start-b.s.start);
 const today=now(),first=focus||sessions.find(x=>x.d>=today)?.d||sessions.at(-1)?.d||c.from;
 const monday=shift(first,-((wd(first)+6)%7)),last=shift(monday,6);
 const elapsed=sessions.filter(x=>x.d<today||x.d===today&&x.s.start+x.s.length<=koreanMinutes()).length;
 const nav=(anchor,txt,active)=>active?campBtn('week/'+anchor,txt,'campArrow'):'<span class="campArrow"></span>';
 const byDay=sessions.filter(x=>monday<=x.d&&x.d<=last);
 const schedule=byDay.map(({s,i,d})=>{
  const assigned=roster.filter(r=>r.camp.slot===i&&r.camp.dates.includes(d));
  const full=s.limit&&assigned.length>=s.limit;
  return campBtn('pick/'+i+'/'+d,'<span class="cpDate">'+md(d)+'</span><span class="cpSlot"><b>'+campWhen(s)+'</b><small>'+esc(assigned.slice(0,4).map(studentName).join(', ')||'배정된 학생 없음')+(assigned.length>4?' 외 '+(assigned.length-4)+'명':'')+'</small></span><span class="cpSeats">'+assigned.length+(s.limit?' / '+s.limit:'')+'명<small>'+(closed?'보기':full?'정원 마감':assigned.length?'배정 관리':'＋ 배정')+'</small></span>','campCell'+(d===focus&&slotIndex===i?' cpFocus':''))
 }).join('');
 const stats=roster.map(r=>{
  const ds=r.camp.dates.filter(d=>!closedForLesson(c.sub,d)||r.marks[d]);
  const sum=a=>ds.filter(d=>r.marks[d]===a).length;
  const p=sum('p'),abs=sum('x')+sum('n'),made=sum('o'),n=p+abs+made;
  return '<div class="cpPerson"><div><b>'+esc(studentName(r))+'</b> · '+clock(r.times[r.start])+' · '+ds.length+'회<small>출석 '+p+' · 결석 '+(abs+made)+' (보강 완료 '+made+(sum('n')?' · 보강 없음 '+sum('n'):'')+') · 미확인 '+(ds.length-n)+'</small></div><b>'+(n?Math.round(100*p/n)+'%':'–')+'</b></div>'
 }).join('');
 const change=c.changes.map(e=>'<p>'+md(ymd(new Date(e.ts+32400000)))+' · '+esc(e.by)+'<br>'+esc(e.message)+'</p>').join('');
 campScreen(c.title,'<div class="spread">'+campBtn('home','‹ 특강 목록','campLink')+'<span class="campPill">'+subjects[c.sub]+(c.teacher?' · '+esc(c.teacher):'')+'</span></div>'+
  (account?.role==='director'?'<div class="courseCampTools">'+campBtn('correct','특강명·과목 수정','outline')+campBtn('delete','시간표 삭제','campDanger')+'</div>':'')+
  (msg?'<div class="campNote" role="status">'+esc(msg)+'</div>':'')+
  '<div class="campIntro"><b>'+c.from+' ~ '+(c.ended&&c.ended<=c.from?'시작 전 종료':campStop(c))+'</b><small>'+campPolicy[c.makeup]+'</small><div class="spread"><span>'+elapsed+' / '+sessions.length+'회 진행</span><b>'+(closed?'종료':(sessions.length-elapsed)+'회 남음')+'</b></div><progress max="'+(sessions.length||1)+'" value="'+elapsed+'"></progress></div>'+
  '<div class="spread campWeek">'+nav(shift(first,-7),'‹ 이전',monday>c.from)+'<b>'+md(monday)+' ~ '+md(last)+'</b>'+nav(shift(first,7),'다음 ›',last<campStop(c))+'</div>'+
  (closed?'':'<small>시간 칸을 누르면 이름으로 학생을 배정할 수 있어요.</small>')+
  (schedule||'<p>이 주에는 특강 수업이 없어요.</p>')+
  '<details class="campFold"><summary>학생별 출결과 출석률</summary><small>출석률은 출결을 기록한 수업 중 직접 출석한 비율이에요. 시간대별로 표시해요.</small>'+(stats||'<p>배정된 학생이 없어요.</p>')+'</details>'+
  '<details class="campFold"><summary>시간대별 정원과 변경 내역</summary>'+c.slots.map((s,i)=>'<div class="cpPerson"><span>'+campWeek(s.days)+' · '+clock(s.start)+' · '+(s.limit?s.limit+'명':'정원 제한 없음')+'</span>'+(closed?'':campBtn('limit/'+i,'정원 수정','campLink'))+'</div>').join('')+change+'</details>'+
  '<div class="campFoot">'+campBtn('copy','시간표 복사')+(closed?'':campBtn('end','특강 종료'))+(account?.role==='director'?'':campBtn('delete','시간표 삭제','campDanger'))+'</div>',
  (a,i,d)=>{
   if(a==='correct')return campCourseEditor(c);
   if(a==='home')campHome();
   if(a==='week')campDetail(key,i);
   if(a==='pick')campAssign(c,+i,d);
   if(a==='copy')campForm(c);
   if(a==='limit')campLimit(c,+i);
   if(a==='end'||a==='delete')campRemove(c,a)
  })
}
function campLimit(c,i){
 const s=c.slots[i];
 campScreen('특강 정원 수정',campBtn('back','‹ 시간표로','campLink')+'<p>'+campWeek(s.days)+' · '+campWhen(s)+'</p><label for="cpLimit">정원 (명)</label><input type="number" min="1" max="500" id="cpLimit" value="'+(s.limit||'')+'" placeholder="비워 두면 제한 없음"><p>이 시간대의 모든 수업일에 적용해요.</p>',()=>campDetail(c.id),
  ()=>campWrite({kind:'limit',key:c.id,slot:i,limit:+$('#cpLimit').value},true,()=>campDetail(c.id)),'정원 저장')
}
function campRemove(c,kind,r,d){
 if(c.ended)c={...c,to:campStop(c)};
 const del=kind==='delete',one=kind==='leave';
 const members=campTimes(c),protectedRows=members.some(x=>Object.keys(x.marks).length||bookings.some(k=>k.id===x.id));
 const back=()=>one?campAssign(c,r.camp.slot,d):campDetail(c.id);
 if(del&&protectedRows)return campScreen('출결 기록이 있는 특강','<p>기존 출결과 보강 예약을 보존하기 위해 삭제할 수 없어요. '+(campClosed(c)?'종료한 특강에서 기록을 확인할 수 있어요.':'특강 종료를 누르면 남은 일정만 빠져요.')+'</p>'+campBtn('back','시간표로 돌아가기')+(campClosed(c)?'':campBtn('end','특강 종료','campPrimary')),a=>a==='end'?campRemove(c,'end'):back());
 const dt=d||(now()<c.from?c.from:now());
 campScreen(del?'특강 시간표 삭제':one?'학생 배정 해제':'특강 종료',campBtn('back','‹ 돌아가기','campLink')+
  '<p><b>'+esc(c.title)+'</b> · '+(one?esc(studentName(r))+' · '+clock(r.times[r.start]):new Set(members.map(x=>x.studentKey||studentName(x))).size+'명')+'</p>'+
  (del?'<p>이 특강 시간표와 배정 전체를 삭제합니다. 삭제 후에는 되돌릴 수 없어요.</p>':'<label>출석부에서 빠지는 첫날<input type="date" id="cpCut" required min="'+c.from+'" max="'+c.to+'" value="'+dt+'"></label><p>이 날짜부터 '+(one?'이 학생의 해당 시간대 배정':'모든 학생의 특강 일정')+'이 빠져요. 이전 일정과 출결은 남아요.</p>')+
  '<div class="campNote">특강으로 조정한 정규수업은 원래 일정으로 돌아와요.</div>',
  back,()=>campWrite({kind,key:c.id,...(del?{}:{from:$('#cpCut').value}),...(one?{id:r.id}:{})},true,()=>{
   if(del)campHome();else campDetail(c.id,one?d:'',null,one?'배정을 해제했어요.':'선택한 날짜부터 특강을 종료했어요.')
  }),del?'시간표와 배정 삭제':one?'배정 해제':'특강 종료')
}
// The matching list only contains the signed-in member's visible roster.
// Never turn unmatched text into a student without an explicit decision.
function campCandidates(roster,today){
 const map=new Map();
 for(const r of roster){
  if(r.withdrawn||r.end&&r.end<=today&&!r.camp?.guest||!r.camp&&r.once)continue;
  const id=registrationKey(r);
  if(!map.has(id))map.set(id,{r,details:new Set()});
  if(!r.camp)map.get(id).details.add(subjects[r.sub]+' '+week[r.w]+(r.provisional?' 시간 확인':clock(regular(r,today<r.start?r.start:today))))
 }
 return [...map.values()].map(({r,details})=>({id:r.id,name:r.name,tag:r.tag,caption:[...details].join(' · ')||'특강 수강생'}))
  .sort((a,b)=>studentName(a).localeCompare(studentName(b),'ko'))
}
function campTokens(value){
 return value.normalize('NFC').split(/[\s,，、;·]+/u).filter(Boolean)
}
function campResolve(tokens,people){
 const hits=[],missing=[],repeat=[];
 for(const name of tokens){
  const exact=people.filter(x=>x.name.normalize('NFC')===name);
  if(exact.length!==1){missing.push(name);continue}
  if(hits.some(x=>x.id===exact[0].id))repeat.push(name);else hits.push(exact[0])
 }
 return {hits,missing,repeat}
}
// A cell picks a time slot, not a weekday filter. Opening or closing the
// date editor must never change what will be sent to the server.
function campParticipation(c,s,q,dates,today){
 const {from,to,days}=q;
 const full=from===c.from&&to===campStop(c)&&days.length===s.days.length&&s.days.every(w=>days.includes(w));
 const ds=dates.filter(dt=>dt>=from&&dt<=to&&days.includes(wd(dt)));
 let problem='';
 if(!from||!to)problem='시작일과 종료일을 입력해 주세요.';
 else if(from>to)problem='종료일은 시작일과 같거나 더 늦어야 해요.';
 else if(from<c.from||to>campStop(c))problem='특강 기간 안에서 날짜를 골라 주세요.';
 else if(!days.length)problem='참여할 요일을 하나 이상 골라 주세요.';
 else if(!ds.length)problem='참여할 수업이 없어요. 요일과 휴원일을 확인해 주세요.';
 const rangeDate=d=>(from.slice(0,4)!==to.slice(0,4)?d.slice(0,4)+'년 ':'')+(+d.slice(5,7))+'월 '+(+d.slice(8))+'일';
 const period=problem?'일정을 확인해 주세요':from===to?rangeDate(from)+'('+week[wd(from)]+')':rangeDate(from)+' ~ '+rangeDate(to);
 const weekdays=from&&from===to?'':days.length?'매주 '+campWeek(days):'';
 const past=ds.filter(dt=>dt<today).length;
 return {ds,full,period,weekdays,problem,past}
}
function campParticipationForm(c,s){
 return '<section class="cpParticipation" aria-label="특강 참여 일정">'+
  '<div class="spread"><b>특강 참여 일정</b><span id="cpScopeLabel"></span></div>'+
  '<div id="cpPeriod"></div><div class="cpPattern"><span id="cpWeek"></span><span>'+campWhen(s)+'</span></div>'+
  '<details id="cpRange"><summary>참여 기간·요일 변경</summary>'+
  '<div class="campCols"><label>시작일<input id="cpJoin" type="date" min="'+c.from+'" max="'+c.to+'" value="'+c.from+'"></label>'+
  '<label>종료일<input id="cpLast" type="date" min="'+c.from+'" max="'+c.to+'" value="'+c.to+'"></label></div>'+
  '<small>하루만 참여하면 시작일과 종료일을 같은 날로 맞춰 주세요.</small>'+
  '<div class="spread cpDayHead"><b>참여 요일</b>'+campBtn('resetPeriod','전체 일정으로 되돌리기','campLink')+'</div>'+
  '<div role="group" aria-label="참여 요일">'+campCheckboxes(s.days)+'</div>'+
  '<small>선택한 요일을 다시 누르면 해제돼요.</small></details>'+
  '<div id="cpCount" aria-live="polite" aria-atomic="true"></div><small id="cpPast" hidden></small></section>'
}
function campAssign(c,i,d){
 if(c.ended)c={...c,to:campStop(c)};
 const s=c.slots[i],key=c.id,back=()=>campDetail(key,d,i);
 const active=campTimes(c,i).filter(r=>r.camp.dates.includes(d));
 const roster='<details class="campFold" '+(campClosed(c)?'open':'')+'><summary>'+md(d)+' 배정 명단 · '+active.length+'명'+(s.limit?' / '+s.limit+'명':' · 정원 제한 없음')+'</summary>'+
  (active.map(r=>'<div class="cpPerson"><div><b>'+esc(studentName(r))+'</b><small>'+md(r.start)+' ~ '+md(r.camp.dates.at(-1))+' · '+(r.camp.mode==='move'?'정규 '+clock(r.camp.time):r.camp.mode==='skip'?'정규 휴강':'정규 유지')+'</small></div>'+(campClosed(c)?'':campBtn('leave/'+r.id,'배정 해제','campDanger'))+'</div>').join('')||'<p>아직 배정한 학생이 없어요.</p>')+'</details>';
 const header='<div class="spread">'+campBtn('back','‹ 시간표로','campLink')+campBtn('attendance',md(d)+' 출석부 ›','campLink')+'</div>'+
  '<div class="campIntro"><b>'+esc(c.title)+'</b><small>'+campWhen(s)+' · '+(s.limit?'정원 '+s.limit+'명':'정원 제한 없음')+'</small></div>';
 const nav=a=>{
  if(a==='back')back();
  if(a==='attendance'){modal.close();selectedSub=c.sub;day=d;globalThis.weeklyMode=false;monthly=false;viewTime=s.start;render();if(active.length)focusAttendanceTarget('#r'+active[0].id)}
 };
 if(campClosed(c))return campScreen('특강 배정 명단',header+roster,nav);
 const people=campCandidates(allRows(),now()),chips=[],dates=campDates(c,s);
 let unresolved=[],notice='',composing=false,listOpen=false;
 campScreen('특강 학생 배정',header+
  '<div class="spread"><label for="cpNames">학생 이름</label>'+campBtn('list','명단에서 찾기','campLink')+'</div>'+
  '<div class="cpGuide" id="cpGuide">이름을 두 글자만 쓰면 학생이 떠요.<br>여러 명은 <b>띄어쓰기, 쉼표, 줄바꿈</b>으로 구분해 주세요. 카톡 명단도 그대로 붙여넣을 수 있어요.</div>'+
  '<textarea id="cpNames" rows="2" maxlength="4000" autocomplete="off" aria-describedby="cpGuide" placeholder="예) 김예시 이예시 박예시"></textarea>'+
  '<div class="spread"><small id="cpInputStatus" aria-live="polite"></small>'+campBtn('parse','＋ 이름 추가','campLink')+'</div>'+
  '<div id="cpSuggestions"></div><div id="cpChips"></div><div id="cpUnknown"></div>'+
  campParticipationForm(c,s)+
  '<details class="campFold" id="cpAdjust"><summary>같은 과목 정규수업 · <span id="cpModeTitle">그대로 유지</span></summary>'+
  '<select id="cpMode" aria-label="특강일 정규수업"><option value="keep">그대로 유지</option><option value="skip">특강일에만 정규수업 쉬기</option><option value="move">특강일에만 정규 시간 변경</option></select>'+
  '<label id="cpMoveBox" hidden>임시 정규수업 시작 시간<input type="time" id="cpMoved" value="14:00"></label><small>특강을 듣는 날짜에만 적용해요. 특강이 끝나면 원래 시간으로 돌아와요.</small></details>'+
  '<div class="campNote" id="cpTotal" aria-live="polite"></div>'+roster,
  (a,n,index)=>{
   if(a==='back'||a==='attendance')return nav(a);
   if(a==='leave')return campRemove(c,'leave',active.find(x=>x.id===+n),d);
   if(a==='resetPeriod'){
    $('#cpJoin').value=c.from;$('#cpLast').value=c.to;
    $('#cpRange').querySelectorAll('.campDays input').forEach(box=>box.checked=true);
    summary();return
   }
   if(a==='parse')return parse();
   if(a==='list'){listOpen=!listOpen;suggest();return}
   notice='';
   if(a==='pick'){
    const parts=campTokens(input.value);
    parts.pop();input.value=parts.join(' ');
    add(people.find(x=>x.id===+n));listOpen=false;parse();input.focus();return
   }
   if(a==='match'){add(people.find(x=>x.id===+index));unresolved.splice(+n,1)}
   if(a==='guest'){
    const name=unresolved[n],tag=$('#cpTag'+n).value.trim();
    if(people.some(x=>x.name===name)&&!tag)return campProblem('같은 이름의 학생이 있어요. 구분을 적어 주세요.');
    if(name.length>20)return campProblem('이름은 20자까지 입력해 주세요.');
    if([...people,...chips].some(x=>x.name===name&&(x.tag||'')===tag))return campProblem('동명이인 구분을 다르게 입력해 주세요.');
    add({name,tag:tag||undefined});unresolved.splice(+n,1)
   }
   if(a==='discard')unresolved.splice(+n,1);
   if(a==='drop')chips.splice(+n,1);
   paint()
  },preview,'배정 내용 확인');
 const input=$('#cpNames');
 let previousLength=0;
 function add(x){
  if(chips.some(y=>x.id?x.id===y.id:x.name===y.name&&x.tag===y.tag)){
   notice='중복한 이름은 한 번만 담았어요.';return
  }
  chips.push(x)
 }
 function parse(){
  if(composing)return;
  const tokens=campTokens(input.value);
  if(tokens.length+chips.length+unresolved.length>200){campProblem('한 번에 최대 200명까지 추가해 주세요.');return}
  const {hits,missing,repeat}=campResolve(tokens,people);
  notice=repeat.length?'중복한 이름은 한 번만 담았어요.':'';
  hits.forEach(add);unresolved.push(...missing);
  input.value='';previousLength=0;listOpen=false;suggest();paint()
 }
 function matches(a,x){
  return campBtn(a,'<span><b>'+esc(studentName(x))+'</b><small>'+esc(x.caption)+'</small></span><strong>＋</strong>','cpMatch')
 }
 function suggest(){
  const q=campTokens(input.value).at(-1)||'';
  const options=(!listOpen&&q.length<2)?[]:people.filter(x=>studentName(x).includes(q));
  $('#cpSuggestions').innerHTML=options.length?'<div class="cpOptions">'+options.map(x=>matches('pick/'+x.id,x)).join('')+'</div>':listOpen||q.length>=2?'<small>일치하는 이름이 없으면 ‘이름 추가’를 눌러 확인하세요.</small>':''
 }
 function paint(){
  $('#cpInputStatus').textContent=notice||'선택 '+chips.length+'명';
  $('#cpChips').innerHTML=chips.map((x,n)=>campBtn('drop/'+n,esc(studentName(x))+(x.id?'':' · 특강만')+' <span aria-hidden="true">×</span>','cpChip')).join('');
  $('#cpUnknown').innerHTML=unresolved.map((name,n)=>{
   const same=people.filter(x=>x.name.normalize('NFC')===name),near=same.length?same:people.filter(x=>x.name.includes(name)).slice(0,6);
   return '<section class="campBlock"><div class="spread"><b>'+esc(name)+(same.length>1?' · 동명이인 선택':' · 이름 확인')+'</b>'+campBtn('discard/'+n,'제외','campDanger')+'</div>'+
    near.map(x=>matches('match/'+n+'/'+x.id,x)).join('')+
    '<details><summary>특강만 수강하는 새 학생으로 추가</summary><label>동명이인 구분<input id="cpTag'+n+'" maxlength="16" placeholder="예) 초4, A반"></label>'+campBtn('guest/'+n,'특강생으로 선택')+'</details></section>'
  }).join('');
  summary()
 }
 function command(){
  const mode=$('#cpMode').value,from=$('#cpJoin').value,to=$('#cpLast').value,days=campChecked($('#cpRange'));
  return {kind:'assign',key,slot:i,from,to,days,mode,...(mode==='move'?{time:parseTime($('#cpMoved').value)}:{}),
   members:chips.map(x=>x.id?{id:x.id}:{name:x.name,tag:x.tag})}
 }
 function summary(){
  $('#cpMoveBox').hidden=$('#cpMode').value!=='move';
  $('#cpModeTitle').textContent=$('#cpMode').selectedOptions[0].textContent;
  const q=command(),{ds,full,period,weekdays,problem,past}=campParticipation(c,s,q,dates,now());
  $('#cpScopeLabel').textContent=full?'전체 기간':'직접 선택';
  $('#cpPeriod').textContent=period;
  $('#cpWeek').textContent=weekdays;$('#cpWeek').hidden=!weekdays;
  $('#cpCount').classList.toggle('cpWarning',!!problem);
  $('#cpCount').textContent=problem||(chips.length>1?'1인당 ':'총 ')+ds.length+'회 · 휴원일 제외';
  $('#cpPast').hidden=!past||!!problem;
  $('#cpPast').textContent=past?'지난 수업 '+past+'회도 포함돼요. 중간에 합류하면 시작일을 바꿔 주세요.':'';
  const total=$('#cpTotal');
  total.hidden=!!problem||!chips.length;
  if(total.hidden){total.textContent='';return}
  const assigned=campTimes(c,i);
  const peak=Math.max(0,...ds.map(dt=>assigned.filter(r=>r.camp.dates.includes(dt)).length))+chips.length;
  const left=s.limit-peak;
  total.textContent=chips.length+'명 선택 · 배정 후 최대 '+peak+'명 · '+(s.limit?left<0?-left+'명 초과':'최소 '+left+'자리 남음':'정원 제한 없음');
  total.classList.toggle('cpWarning',!!s.limit&&left<0)
 }
 async function preview(){
  if(composing)return;
  if(input.value.trim())parse();
  if(unresolved.length||input.value.trim()){
   $('#cpUnknown').scrollIntoView({block:'nearest'});
   $('#cpInputStatus').textContent='이름을 확인한 뒤 추가하거나 제외해 주세요.';return
  }
  if(!chips.length){input.focus();return campProblem('학생 이름을 입력하고 명단에서 선택해 주세요.')}
  const q=command(),range=campParticipation(c,s,q,dates,now());
  if(range.problem){
   $('#cpRange').open=true;summary();$('#cpCount').scrollIntoView({block:'nearest'});return
  }
  if(q.mode==='move'&&q.time==null)return campProblem('임시 정규수업 시작 시간을 확인해 주세요.');
  await campWrite(q,false,plan=>{
   const info='<p><b>'+esc(c.title)+'</b> · '+subjects[c.sub]+'</p><div class="campIntro"><b>'+md(plan.first)+(plan.first!==plan.last?' ~ '+md(plan.last):'')+' · '+(chips.length>1?'1인당 ':'총 ')+plan.count+'회</b><small>'+(plan.count>1?range.weekdays+' · ':'')+campWhen(s)+' · 휴원일 제외</small><small>같은 과목 정규수업 · '+esc($('#cpModeTitle').textContent)+(q.mode==='move'?' · '+fmt(q.time):'')+'</small></div>'+
    (range.past?'<div class="campNote cpWarning">지난 수업 '+range.past+'회도 포함돼요. 중간에 합류하면 ‘다시 수정’을 눌러 시작일을 바꿔 주세요.</div>':'')+
    '<p><b>총 '+chips.length+'명</b>'+(chips.some(x=>!x.id)?' · 특강만 '+chips.filter(x=>!x.id).length+'명':'')+'</p><details class="confirmDetails"><summary>배정 학생 명단 보기</summary><p>'+chips.map(x=>esc(studentName(x))+(x.id?'':' (특강만)')).join(', ')+'</p></details><div class="campNote">정원과 일정 확인을 마쳤어요. 저장하면 출석부에 바로 표시돼요.</div>';
   // Keep the draft mounted while confirming so that going back loses no names.
   const draft=$('.campUI'),form=modal.querySelector('form'),submit=form.querySelector('[type=submit]'),heading=form.querySelector('h2');
   error('');draft.hidden=true;heading.textContent='배정 확인';
   const confirm=document.createElement('div');confirm.className='campUI';confirm.innerHTML=info+campBtn('edit','‹ 다시 수정','campLink');
   draft.after(confirm);submit.textContent=chips.length+'명 배정 저장';modal.scrollTop=0;
   const old=form.onsubmit;
   confirm.querySelector('button').onclick=()=>{confirm.remove();draft.hidden=false;heading.textContent='특강 학생 배정';submit.textContent='배정 내용 확인';form.onsubmit=old;error('')};
   form.onsubmit=e=>{e.preventDefault();campWrite(q,true,()=>campDetail(key,plan.first,i,chips.length+'명을 배정했어요. 수업일마다 출석부에 표시돼요.'))}
  })
 }
 input.oncompositionstart=()=>{composing=true};
 input.oncompositionend=()=>{composing=false;suggest()};
 input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&!composing&&e.keyCode!==229){e.preventDefault();parse()}
 };
 input.oninput=e=>{
  const bulk=e.inputType==='insertFromPaste'||input.value.length-previousLength>1;
  previousLength=input.value.length;
  if(composing||e.isComposing)return suggest();
  if(bulk&&campTokens(input.value).length>1||/[\s,，、;·]$/u.test(input.value))parse();
  else suggest()
 };
 const range=$('#cpRange');
 range.oninput=()=>{error('');summary()};
 range.addEventListener('invalid',()=>{range.open=true},true);
 $('#cpAdjust').onchange=()=>{error('');summary()};
 paint()
}
$('#campBtn').onclick=campHome;
$('#teacherCampBtn').onclick=campHome;
