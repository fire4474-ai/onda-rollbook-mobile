'use strict';
let account=null,schoolBook=null,saving=false,polling=false,online=true,cycle=0,lastSync=0,legacy=null;
const isTeacher=()=>!demo&&account?.role==='teacher';
const allowSubject=i=>i>=0&&i<subjects.length&&(demo||(!account?.removedSubjects?.includes(i)&&(!isTeacher()||!!(account.mask&(1<<i)))));
const courseText=mask=>subjects.filter((_,i)=>mask&(1<<i)).join(' · ');
const firstCourse=()=>isTeacher()?subjects.findIndex((_,i)=>allowSubject(i)):-1;
const apiError=(status,message)=>Object.assign(new Error(message),{status});
async function rpc(action,params={}){
 const timer=new AbortController(),limit=setTimeout(()=>timer.abort(),action.startsWith('drive')?120000:['restore','backup'].includes(action)?60000:18000);
 try{
  const r=await fetch('/api/book',{method:'POST',cache:'no-store',credentials:'same-origin',signal:timer.signal,headers:{'Content-Type':'application/json','X-Rollbook':'1',...(action==='restore'?{'X-Onda-Restore':'1'}:{})},body:JSON.stringify({action,...(account?{stamp:account.stamp}:{}),...params})});
  if(r.redirected)throw apiError(401,'로그인이 필요해요.');
  if(!r.headers.get('content-type')?.includes('application/json'))throw apiError(503,'서버 응답을 확인할 수 없어요.');
  const result=await r.json();
  if(!r.ok)throw apiError(r.status,result.error||'요청을 처리하지 못했어요.');
  return result
 }catch(e){
  if(e.status)throw e;
  throw apiError(503,'연결을 확인해 주세요. 저장 여부를 다시 확인해야 해요.')
 }finally{clearTimeout(limit)}
}
// Date links carry no student details and only select a day after sign-in.
function linkedRollbookDay(search){
 const d=new URLSearchParams(search).get('date');
 return d&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='1900-01-01'&&d<='2200-12-31'&&Number.isFinite(+date(d))&&ymd(date(d))===d?d:''
}
function goGate(err){
 if(typeof ondaDrive!=='undefined')ondaDrive.reset();
 if(typeof academyStart!=='undefined')academyStart.reset();
 weeklyMode=false;
 if(typeof memoNav!=='undefined')memoNav.reset();
 if(typeof classrooms!=='undefined')classrooms.reset();
 if($('#roomNeed')){$('#roomNeed').hidden=true;$('#roomNeed').textContent=''}
 if(typeof todayBoard!=='undefined')todayBoard.reset();
 if(typeof teacherMail!=='undefined')teacherMail.reset();
 if(typeof bookNavigation!=='undefined')bookNavigation.off();
 if(typeof lessonAudit!=='undefined')lessonAudit.reset();
 if(typeof reviewPanel!=='undefined')reviewPanel.reset();
 if(typeof calendarCheck!=='undefined')calendarCheck.reset();
 loadSubjectLabels();cycle++;account=null;schoolBook=null;studentSearch='';legacy=null;demo=false;historyList=[];db=[];campRows=[];settings=defaults();bookings=[];schoolClosures=[];schoolHolidayOpenDays=[];canSave=false;selectedSub=-1;
 sourceDraft=null;alertVisible=null;lastView='';popped.clear();
 for(const el of ['#modal','#alertPopup']){$(el).close();$(el).innerHTML=''}
 for(const el of ['#area','#courseTabs','#moveBanner','#toast','#scopeLabel','#whoLabel','#sourcehint'])$(el).textContent='';
 $('#findStudent').value='';$('#rosterfile').value='';
 const publicName=document.querySelector('meta[property="og:site_name"]')?.content||'온다';
 $('#schoolName').textContent=publicName;document.title=publicName+' 출석부';
 $('main').hidden=true;$('#help').hidden=true;$('#mode').hidden=true;
 const gate=$('#gate');gate.hidden=false;
 const signin=err.status===401,waiting=err.status===403;
 const icon='<svg viewBox="0 0 80 80" width="80" height="80" fill="none" aria-hidden="true"><rect x="9" y="13" width="59" height="57" rx="12" fill="#fbf1dd" transform="rotate(-9 39 41)"/><rect x="14" y="16" width="56" height="53" rx="10" fill="#fff" stroke="#24435c" stroke-width="3"/><path d="M15 31H69 M28 10V21M55 10V21" stroke="#24435c" stroke-width="3.5" stroke-linecap="round"/><path d="M28 49L37 58L55 40" stroke="#167263" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M66 44Q67 54 76 55Q67 56 66 66Q65 56 56 55Q65 54 66 44" fill="#d29b40"/></svg>';
 gate.innerHTML=icon+'<h1>학원 출석부</h1><p>아이디와 비밀번호를 입력하세요.</p><form id="loginForm"><label>아이디<input required id="loginName" autocomplete="username" autocapitalize="none" maxlength="24" placeholder="원장님 또는 선생님 아이디"></label><label>비밀번호<input required type="password" id="password" autocomplete="current-password" maxlength="128" placeholder="비밀번호 입력"></label><label class="remember"><input id="remember" type="checkbox"> 개인 기기에서 7일간 로그인 유지</label><div role="alert" id="authErr"></div><button class="gateLink" type="submit">로그인</button></form>';
 independentGate();
 if(!signin)$('#authErr').textContent=err.message;
 $('#loginForm').onsubmit=async ev=>{
 ev.preventDefault();const btn=ev.currentTarget.querySelector('button');btn.disabled=true;
 try{await rpc('login',{login:$('#loginName').value,password:$('#password').value,keep:$('#remember').checked});const requested=linkedRollbookDay(location.search);location.replace(requested?'/?date='+requested:'/')}
 catch(e){$('#authErr').textContent=e.message;btn.disabled=false}
 }

}
function accountError(e){
 if(e.status===403||e.status===401){goGate(e);return true}
 return false
}
function syncState(label,kind){
 $('#syncBtn').dataset.state=kind;
 $('#syncText').textContent=label;
}
function syncBar(){
 if(!account||account.needsSetup)return;
 const teacher=isTeacher();
 if(typeof ondaDrive!=='undefined')ondaDrive.notice();
 $('#help').hidden=false;$('#mode').hidden=teacher;$('#staffBtn').hidden=teacher||demo;
 $('#schoolName').textContent=account.school;document.title=account.school+' 출석부';
 if(!demo)window.syncSchoolLink?.();
 if(typeof lessonAudit!=='undefined')lessonAudit.updateFooter();
 document.body.classList.toggle('teacher',teacher);
 $('#whoLabel').textContent=teacher?account.label+' 선생님':'원장님';
 $('#scopeLabel').textContent=teacher?courseText(account.mask):'전체 과목';
 $('#demoNotice').hidden=!demo;
 $('#firstSteps').hidden=demo||teacher||!!db.length;
 $('#usageNotice').hidden=pcEdition()||demo||!account.used||account.used<70;
 if(!$('#usageNotice').hidden)$('#usageNotice').textContent='출석부 1GB 개별 저장 한도 중 약 '+account.used+'% 사용했어요. 정확한 용량과 남은 사용량은 Cloudflare에서 확인해 주세요.';
 $('#moveBanner').hidden=demo||!legacy||!!db.length;
 if(demo)syncState('예시 연습','demo');
 else if(saving)syncState('저장 중','busy');
 else if(!online)syncState('연결 재확인','error');
 else syncState(pcEdition()?'이 컴퓨터에 저장':'공동 저장 연결됨','on')
}
function legacyCandidate(){legacy=null}
function receive(res,preserve=false){
 if(res.edit){
  if(!account||res.stamp!==account.stamp||res.rev!==account.rev+1)throw apiError(409,'새 기록을 불러온 후 다시 저장해 주세요.');
  // Keep the last server reply separate from the editable class list.
  // An edit reply only replaces one row. Bookings are unchanged on this route.
  const {edit,...update}=res;
  const sameRow=r=>r.id===edit.id&&r.sub===edit.sub;
  const stored=schoolBook.db.findIndex(sameRow);
  const list=edit.camp?campRows:db, current=demo?-1:list.findIndex(sameRow);
  if(stored<0||(!demo&&current<0))throw apiError(409,'시간표 변동이 있어 다시 확인해 주세요.');
  schoolBook.db[stored]=edit;
  if(!demo)list[current]=typeof structuredClone==='function'?structuredClone(edit):JSON.parse(JSON.stringify(edit));
  account={...account,...update};online=true;lastSync=Date.now();
  if(!preserve)historyList=[];
  return
 }
 const {book,...meta}=res;
 const flipped=account&&meta.stamp!==account.stamp;
 if(flipped){if(typeof memoNav!=='undefined')memoNav.reset();if(typeof classrooms!=='undefined')classrooms.reset();modal.close();$('#alertPopup').close();studentSearch='';sourceDraft=null;legacy=null;demo=false;selectedSub=-1;viewTime=null;globalThis.weeklyMode=false;monthly=false;$('#toast').style.display='none';$('#modal').innerHTML='';$('#alertPopup').innerHTML=''}
 account=meta;online=true;lastSync=Date.now();
 if(book){
  const next=JSON.stringify(book);
  if(!preserve&&historyList.length&&next!==JSON.stringify(schoolBook))historyList=[];
  schoolBook=book;
  if(!demo){unpack(next);canSave=true}
 }
 if(flipped||selectedSub>=0&&!allowSubject(selectedSub)||isTeacher()&&selectedSub<0)selectedSub=firstCourse()
}
async function connect(){
 if(polling||saving)return;
 const token=++cycle;
 polling=true;
 try{
  const r=await rpc('read');
  if(token!==cycle)return;
  receive(r);
  const requested=linkedRollbookDay(location.search);
  if(requested){
   day=requested;globalThis.weeklyMode=false;monthly=false;viewTime=null;
   history.replaceState(null,'','/')
  }
  selectedSub=firstCourse();legacyCandidate();
  $('#gate').hidden=true;$('main').hidden=false;render();
  window.prepareSchoolLink?.();
  if(typeof ondaDrive!=='undefined')ondaDrive.returned()
 }catch(e){goGate(e)}finally{polling=false}
}
function switchMode(){
 if(isTeacher()||!account||account.needsSetup||saving)return;
 cycle++;studentSearch='';selectedSub=-1;demo=!demo;viewTime=null;day=now();globalThis.weeklyMode=false;monthly=false;$('#toast').style.display='none';
 $('#alertPopup').close();load();render();if(!demo)refreshShared(true)
}
async function refreshShared(force=false){
 if(!account||account.needsSetup||saving||polling||document.hidden)return;
 const token=cycle;
 polling=true;
 try{
  const result=await rpc('read',{rev:account.rev,partial:true});
  if(token!==cycle||saving)return;
  online=true;lastSync=Date.now();
  // A school rename is independent of attendance revisions.
  if(result.same&&result.school&&account.stamp===result.stamp)account.school=result.school;
  if(result.same&&result.retainedFrom&&result.retainedFrom!==account.retainedFrom){
   account.retainedFrom=result.retainedFrom;
   historyList=[];
   if(!demo&&!modal.open)render()
  }
  if(typeof ondaDrive!=='undefined')ondaDrive.notice();
  if(typeof teacherMail!=='undefined'&&(result.same||account.stamp===result.stamp))teacherMail.sync(force);
  if(!result.same){
   const changed=result.stamp!==account.stamp;
   if(!changed&&(modal.open||$('#alertPopup').open)&&!demo){syncState('새 기록 도착','busy');return}
   receive(result);
   if(!demo)render();
   if(changed)toast('담당 과목이 변경되었어요.')
  }
  if(typeof reviewPanel!=='undefined')reviewPanel.schedule(force);
  syncBar();if(force&&!demo)toast('최신 기록을 확인했어요.')
 }catch(e){
  if(token!==cycle||accountError(e))return;
  online=false;syncBar();
  if(Date.now()-lastSync>90000)goGate(e);else if(force)toast(e.message)
 }finally{polling=false}
}
function entries(book){
 const byId=new Map(book.db.map(row=>[row.id,{row,bookings:[]}]));
 for(const k of book.bookings)byId.get(k.id)?.bookings.push(k);
 return byId
}
function diffBook(before,after,initial){
 const a=entries(before),b=entries(after),rows=[],rooms=[];
 for(const id of new Set([...a.keys(),...b.keys()])){
  const x=a.get(id)||null,y=b.get(id)||null;
  if(JSON.stringify(x)!==JSON.stringify(y))rows.push({id,before:x,after:y})
 }
 after.settings.forEach((s,sub)=>{if(JSON.stringify(s)!==JSON.stringify(before.settings[sub]))rooms.push({sub,before:before.settings[sub],after:s})});
 const editable=c=>account?.role==='director'?c.sub===undefined:c.sub!==undefined&&allowSubject(c.sub);
 const base=(before.closures||[]).filter(editable),next=(after.closures||[]).filter(editable);
 const prevDays=before.holidayOpenDays||[],newDays=after.holidayOpenDays||[];
 return {rows,rooms,initial,
  ...(JSON.stringify(base)===JSON.stringify(next)?{}:{closures:{before:base,after:next}}),
  ...(JSON.stringify(prevDays)===JSON.stringify(newDays)?{}:{holidayOpenDays:{before:prevDays,after:newDays}})}

}
// For a single mark, block input immediately, but defer making thousands
// of descendants inert until the request actually takes a while.
let pendingLock=null;
function blockDuringSave(event){
 if(pendingLock===null)return;
 event.preventDefault();
 event.stopImmediatePropagation()
}
const saveInputs=['pointerdown','click','keydown','beforeinput','submit','change'];
function setBookInert(value){
 for(const selector of ['header','main','#modal','#alertPopup'])$(selector).inert=value;
 document.body.classList.toggle('waiting',value)
}
function lockBook(value,quick=false){
 saving=value;
 const short=value&&quick&&!modal.open&&!$('#alertPopup').open&&
  (document.activeElement===document.body||document.activeElement?.matches('button'));
 if(short){
  for(const type of saveInputs)window.addEventListener(type,blockDuringSave,true);
  $('main').setAttribute('aria-busy','true');
  pendingLock=setTimeout(()=>{if(saving)setBookInert(true)},120);
 }else{
  if(pendingLock!==null){
   clearTimeout(pendingLock);pendingLock=null;
   for(const type of saveInputs)window.removeEventListener(type,blockDuringSave,true);
   $('main').removeAttribute('aria-busy')
  }
  if(value||$('main').inert)setBookInert(value)
 }
 syncBar()
}
// The server may put optional properties in a different order.
function matchesSavedRow(saved,draft){
 const keys=Object.keys(saved);
 return keys.length===Object.keys(draft).length&&keys.every(k=>JSON.stringify(saved[k])===JSON.stringify(draft[k]))
}
// Only ordinary attendance toggles can promise a single changed field.
// Keep the same server-side conflict checks and the original booking list.
function markPatch({row,date,state}){
 const marks={...row.marks};
 if(state)marks[date]=state;
 else delete marks[date];
 const before={row,bookings:bookings.filter(k=>k.id===row.id)};
 const after={row:{...row,marks},bookings:before.bookings};
 return {rows:[{id:row.id,before,after}],rooms:[],initial:false};
}
async function saveShared(fn,msg,{id,keepOpen=false,enroll,roomChoices,change,initial=false}={}){
 if(!account||saving||!schoolBook||demo)return false;
 if(!online){toast('연결이 끊겨 저장할 수 없어요. 다시 연결한 뒤 확인해 주세요.');refreshShared();return false}
 const old={day,monthly,weeklyMode,viewTime,selectedSub,studentSearch};
 let patch,before;
 if(change){
  // Leave the visible row untouched until the server accepts the new mark.
  const {row,date}=change;
  if(!db.includes(row)||!allowSubject(row.sub))return false;
  before={id:row.id,sub:row.sub,date,state:row.marks[date]};
  patch=markPatch(change);
  if(change.focus)viewTime=at(row,date);
 }else{
  before=packed();
  try{
   fn();patch=diffBook(JSON.parse(before),JSON.parse(packed()),initial);if(enroll)patch.enroll=enroll;if(roomChoices!==undefined)patch.roomChoices=roomChoices
  }catch{
   unpack(before);toast('변경 내용을 확인해 주세요.');return false
  }
 }
 cycle++;lockBook(true,!!change);
 try{
  const res=await rpc('save',{delta:patch,clientRev:account.rev});
  const parallel=account.rev+1!==res.rev;
  const simple=change&&res.edit&&res.edit.id===change.row.id&&
   [before.state,change.state].every(v=>!v||v==='p')&&
   // A previous absence notice also shows the new state after an undo.
   !(res.lessonUpdates||[]).some(e=>e.id===change.row.id&&e.date===change.date)&&
   !rulesFor(change.row).some(rule=>rule.kind==='check')&&
   res.retainedFrom===account.retainedFrom&&
   JSON.stringify(account.lessonUpdates||[])===JSON.stringify(res.lessonUpdates||[])&&
   matchesSavedRow(res.edit,patch.rows[0].after.row);
  receive(res,true);
  if(parallel||initial||enroll||roomChoices?.length)historyList=[];
  else if(msg==='변경을 되돌렸어요.')historyList.pop();
  else{historyList.push(before);if(historyList.length>20)historyList.shift()}
  if(initial||db.length)legacy=null;
  if(!keepOpen&&!(typeof memoNav!=='undefined'&&memoNav.saved(id||patch.rows[0]?.id,!!enroll)))modal.close();
  if(!simple||!refreshPresent(change,old))render();
  else if(typeof reviewPanel!=='undefined')reviewPanel.schedule();
  toast(msg,!!historyList.length);
  if(id){const el=$('#r'+id);if(el){el.classList.add('flash');el.scrollIntoView({block:'nearest',behavior:'smooth'})}}
  return true
 }catch(e){
  if(accountError(e))return false;
  if(!change)unpack(before);
  ({day,monthly,weeklyMode,viewTime,selectedSub,studentSearch}=old);
  modal.close();$('#alertPopup').close();render();
  if(e.status===409||e.status>=500){
   if(e.status>=500)online=false;
   try{receive(await rpc('read'));render()}catch(err){if(accountError(err))return false;online=false}
  }
  toast(e.message);return false
 }finally{lockBook(false)}
}
function staffStudent(r,d=studentProfileDate(r,day)){
 if(!r)return;
 const list=profileSchedule(r,d);
 show(esc(studentName(r))+' · '+subjects[r.sub],'<p>'+weekly(r,d)+' · 정규 수업 시간</p>'+list.map(({t,time,info})=>'<div class="attending"><b>'+md(t)+'</b><span>'+time+(info?'<br><small>'+info+'</small>':'')+'</span></div>').join('')+'<p>정규 수업 요일은 출석부 메모장에서 바꿀 수 있어요. 요일별 등원 시간을 바꾸려면 원장님께 요청해 주세요.</p>'+studentProfileLinks(r,d,true)+studentActions());
 bindStudentActions(r)
}

async function changeStudent(r,change,rev,msg){
 if(!account||demo||saving||(change.kind==='erasePast'?account.role!=='director':!allowSubject(r.sub)))return;
 if(!online){toast('연결을 확인한 뒤 다시 시도해 주세요.');refreshShared();return}
 cycle++;lockBook(true);
 try{
  const result=await rpc('student',{id:r.id,rev,change});
  receive(result);historyList=[];
  if(studentSearch===r.name&&change.kind==='rename')studentSearch=change.name;
  if(change.kind==='correctSubject'&&selectedSub===r.sub)selectedSub=change.sub;
  if(change.kind==='removeEnrollment'&&!db.some(x=>x.name===r.name))studentSearch='';
  if(!(typeof memoNav!=='undefined'&&memoNav.saved(r.id)))modal.close();render();toast(msg);return true
 }catch(e){
  if(accountError(e))return;
  if(e.status===409){modal.close();toast(e.message);try{receive(await rpc('read'));render()}catch(err){accountError(err)}}
  else error(e.message)
 }finally{lockBook(false)}
}
