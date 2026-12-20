'use strict';
const newLogin='<label for="newLogin">로그인 아이디</label><input id="newLogin" required autocomplete="off" autocapitalize="none" maxlength="24" pattern="[가-힣a-zA-Z0-9_\\-]{3,24}" placeholder="한글·영문·숫자 등 3~24자">';
async function issue(params){
 if(typeof params.password==='string'&&Array.from(params.password.normalize('NFC').trim()).length<6)return error('비밀번호는 6자 이상으로 정해 주세요.');
 const button=modal.querySelector('button[type=submit]');button.disabled=true;
 try{
 const {action,...fields}=params;
 const data=await rpc(action,fields);
 if(action==='self'){
 account.login=data.login; modal.close();modal.innerHTML='';toast('비밀번호를 저장했어요. 아이디는 '+data.login+'입니다.');return
 }
 teamScreen(await rpc('team'), 'staff', '저장했어요. 선생님께 로그인 정보와 링크를 따로 전달해 주세요.')
 }catch(e){button.disabled=false;if(!accountError(e))error(e.message)}
}
const staffPassword=(label='비밀번호 · 6자 이상')=>'<label for="staffPassword">'+label+'</label><input id="staffPassword" type="password" required minlength="6" maxlength="128" autocomplete="new-password">';
function setupSelf(recover=false){
 const existing=!!account.login;
 const field=(id,label,auto)=>'<label for="'+id+'">'+label+'</label><input id="'+id+'" type="password" autocomplete="'+auto+'" required maxlength="128">';
 const intro=existing?'<p>아이디 '+esc(account.login)+'<br>변경하면 다른 기기에서는 다시 로그인해야 해요.</p>':newLogin.split('<p>')[0];
 show(existing?'비밀번호 변경':'원장님 로그인 설정',intro+(existing&&!recover?field('currentPw','현재 비밀번호','current-password'):'')+field('newPw','새 비밀번호 · 6~128자','new-password')+field('repeatPw','새 비밀번호 확인','new-password'),()=>{
 const password=$('#newPw').value;
 if(Array.from(password.normalize('NFC').trim()).length<6)return error('비밀번호를 6자 이상 입력해 주세요.');
 if(password!==$('#repeatPw').value)return error('입력한 두 비밀번호가 달라요.');
 return issue({action:'self',login:account.login||$('#newLogin').value,password,current:$('#currentPw')?.value||'',recover:recover===true})
 },existing?'비밀번호 변경':'로그인 정보 저장');
}
const chooseCourses=mask=>'<fieldset class="choices"><legend>담당 과목 · 여러 개 선택 가능</legend>'+subjects.map((s,i)=>!allowSubject(i)?'':'<label><input type="checkbox" name="scopeMask" value="'+(1<<i)+'" '+(mask&(1<<i)?'checked':'')+'><span>'+s+'</span></label>').join('')+'</fieldset>';
const maskValue=()=>Array.from(modal.querySelectorAll('input[name="scopeMask"]:checked')).reduce((m,b)=>m|+b.value,0);
const instruction='<div class="explain"><b>같은 링크로 각자 로그인해요</b><ol><li>선생님의 아이디와 담당 과목을 등록하세요.</li><li>아래에서 링크를 복사해 선생님께 보내세요.</li><li>발급받은 비밀번호로 로그인하면 담당 과목이 열려요.</li></ol><button class="outline" type="button" id="copyBook">출석부 링크 복사</button></div>';
function bindCopy(){
 const b=$('#copyBook');
 if(!b)return;
 b.onclick=async()=>{
  const url=window.schoolShareURL?.()||location.origin+'/';
  try{await navigator.clipboard.writeText(url);b.textContent='링크를 복사했어요'}catch{const f=document.createElement('input');f.value=url;f.readOnly=true;b.replaceWith(f);f.select()}
 }
}
let teamBusy=false;
async function manage(action='team',params={},tab='staff',status=''){
 if(!account||demo||isTeacher()||teamBusy)return;
 teamBusy=true;
 const stamp=account.stamp;
 if(action==='team')show('학원 관리','<p>등록된 계정을 확인하고 있어요.</p>');
 const submit=modal.querySelector('[type=submit]');if(submit)submit.disabled=true;
 try{
  const team=await rpc(action,params);
  if(stamp!==account?.stamp||!modal.open)return;
  teamScreen(team,tab,status)
 }catch(e){if(!accountError(e))error(e.message)}finally{teamBusy=false;if(submit)submit.disabled=false}
}
function teamScreen(data,tab='staff',status=''){
 const intro=location.hostname==='127.0.0.1'?'<div class="explain"><b>이 컴퓨터에만 저장돼요.</b><p>다른 기기와 자동으로 공유되지 않아요. 정기적으로 백업 파일을 받아 두세요.</p></div>':instruction;
 const from=account.retainedFrom;
 const policy='<details class="explain"><summary><b>출석부 2년 보관</b>'+(!pcEdition()&&Number.isFinite(account.used)?' · 출석부 1GB 기준 '+(account.used<0.1?'0.1% 미만':'약 '+account.used+'%')+' 사용':'')+'</summary>'+
  '<p>수업일로부터 2년이 지난 기록을 자동 정리해요. '+(pcEdition()?'컴퓨터가 꺼져 있으면 다음 실행 때 정리해요. ':'')+' '+(from?'오늘은 '+esc(from.replace(/-/g,'. '))+' 수업부터 볼 수 있어요.':'')+'</p>'+
  '<small>지금 다니는 정규수업과 앞으로의 일정은 그대로예요. 보강과 연결된 결석 정보는 보강일 기준으로 보관해요.</small></details>';
 const list=data.staff;
 const rows=list.map((t,i)=>'<div class="personRow"><div><b>'+esc(t.label)+'</b><small>'+esc(t.handle?.split('/').pop()||t.email)+'</small><span>'+courseText(t.mask)+' · '+(t.joined?'로그인 확인':'첫 로그인 전')+'</span></div><button type="button" class="outline" data-member="'+i+'">'+'변경'+'</button></div>').join('');
 show(esc(account.school)+' · 학원 관리','<div class="schoolLine"><button type="button" id="renameSchool" class="outline">학원 이름 변경</button> <button type="button" id="manageSchoolCourses" class="outline">과목 관리</button> <button type="button" id="schoolFeatures" class="outline">추가 기능</button> <button type="button" class="outline" id="courseCapBtn">과목별 정원 설정</button> <button type="button" class="outline" id="pastCoursesBtn">퇴원 기록 보관함</button></div>'+(!account.login?'<button type="button" id="setupOwner" class="outline">원장님 아이디 만들기</button>':'')+(status?'<p class="successNote" role="status">'+esc(status)+'</p>':'') +intro+policy+'<button type="button" class="outline" id="backupClass">백업 및 복원</button><button type="button" class="primary" id="newMember">'+'＋ 선생님 등록'+'</button><div class="personList">'+(rows||'<p>아직 등록한 '+'선생님이'+' 없어요.</p>')+'</div>');
 bindCopy();
 $('#renameSchool').onclick=schoolNameEditor;
 $('#backupClass').onclick=archiveScreen;
 $('#manageSchoolCourses').onclick=()=>courseManager();
 $('#schoolFeatures').onclick=()=>academyStart.manage();
 if($('#pastCoursesBtn'))$('#pastCoursesBtn').onclick=pastCoursesView;
 if($('#courseCapBtn'))$('#courseCapBtn').onclick=()=>roomSetting(allowSubject(selectedSub)?selectedSub:subjects.findIndex((_,i)=>allowSubject(i)));
 if($('#setupOwner'))$('#setupOwner').onclick=()=>setupSelf();
 $('#newMember').onclick=()=>memberEditor(data,tab);
 modal.querySelectorAll('[data-member]').forEach(btn=>btn.onclick=()=>memberEditor(data,tab,list[+btn.dataset.member]))
}
function schoolNameEditor(){
 if(!realDirector())return;
 const previous=account.school,stamp=account.stamp,local=pcEdition();
 const note=local?'저장된 수업과 출결 기록은 그대로예요.':'새 이름이 로그인 화면과 공유 그림, 제목에 표시돼요. 기존 링크와 출결 기록은 그대로예요.';
 show('학원 이름 변경','<label for="newSchoolName">새 학원 이름</label>'+
  '<input id="newSchoolName" maxlength="40" required autocomplete="off" value="'+esc(previous)+'" aria-describedby="renameNote">'+
  '<div id="renameNote" class="explain">'+note+'</div>',async()=>{
   if(!realDirector()||stamp!==account.stamp||saving||submit.disabled)return;
   const label=field.value.normalize('NFC').trim().replace(/ +/g,' ');
   if(!label||label.length>40||/[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(label)||!/[\p{L}\p{N}]/u.test(label))
    return error('학원 이름은 한글, 영문 또는 숫자를 포함해 40자 이내로 입력해 주세요.');
   if(label===previous)return error('현재 이름과 같아요. 바꿀 이름을 입력해 주세요.');
   if(previous!==account.school)return error('다른 기기에서 이름이 바뀌었어요. 학원 관리를 다시 열어 주세요.');
   submit.disabled=true;field.disabled=true;submit.textContent='저장 중…';error('');
   try{
    const extra=local?{}:await window.prepareRenameCard(previous,label);
    if(!field.isConnected||!modal.open||!realDirector()||stamp!==account.stamp)return;
    const info=await rpc('renameSchool',{previous,label,...extra});
    if(!account||account.stamp!==stamp)return;
    account.school=info.label;
    if(!local)window.applySchoolLink(info);
    syncBar();
    if(field.isConnected&&modal.open){
     modal.close();
     if(!local)window.showSchoolLink()
    }
    toast('학원 이름을 변경했어요.')
   }catch(e){
    if(accountError(e))return;
    if(e.status===409)void refreshShared(true);
    if(field.isConnected&&modal.open)error(e.message||'새로고침 후 다시 시도해 주세요.')
   }finally{
    field.disabled=false;submit.disabled=false;submit.textContent='이름 변경'
   }
  },'이름 변경');
 const field=$('#newSchoolName'),submit=modal.querySelector('[type="submit"]');
 field.focus();field.select()
}
function memberEditor(data,tab,t){
 const back='<button type="button" class="softlink" id="teamBack">목록으로 돌아가기</button>';
 {
  const fields=t?'<p>'+esc(t.handle?.split('/').pop()||t.email)+'</p>':'<label for="staffName">선생님 이름</label><input id="staffName" required maxlength="28" autocomplete="off" placeholder="이름만 입력">'+newLogin+staffPassword('초기 비밀번호 · 6자 이상');
  const notice='선생님은 담당 과목의 출결, 보강, 메모와 수업 시간을 관리할 수 있어요.';
  show(t?esc(t.label)+' · 담당 과목':'선생님 등록',fields+chooseCourses(t?.mask||0)+'<p>'+notice+'</p>'+(t?'<button type="button" class="danger" id="dropStaff">담당 해제</button>':'<p>등록 후 발급된 로그인 정보를 별도로 전달해 주세요.</p>')+back,()=>{
   const mask=maskValue();
   if(!mask)return error('담당 과목을 하나 이상 선택하세요.');
   if(t)return manage('assign',{target:t.id,prior:t.stamp,mask},tab,'담당 과목을 변경했어요.');
   const login=$('#newLogin').value.trim(),label=$('#staffName').value.trim();
   if(!label)return error('이름을 적어 주세요.');
   issue({action:'issue',login,label,mask,password:$('#staffPassword').value})
  },t?'담당 과목 저장':'등록하기');
  if(t?.handle){
 const reset=document.createElement('button');reset.type='button';reset.className='outline';reset.textContent='비밀번호 재발급';$('#dropStaff').before(reset);reset.onclick=()=>show('비밀번호 재발급','<p>기존 비밀번호와 모든 기기의 로그인이 무효가 됩니다.</p>'+staffPassword('새 임시 비밀번호 · 6자 이상'),()=>issue({action:'reset',target:t.id,password:$('#staffPassword').value}),'저장하기')
 }
 if(t)$('#dropStaff').onclick=()=>show('담당을 해제할까요?','<p>'+esc(t.label)+' 선생님의 출석부 접근을 차단하고 이 선생님과의 메시지와 확인 기록을 삭제해요. 기존 출결은 유지됩니다.</p>',()=>manage('remove',{target:t.id,prior:t.stamp},tab,'담당을 해제했어요.'),'담당 해제')
 }
 $('#teamBack').onclick=()=>teamScreen(data,tab)
}
function myProfile(){
 if(!account)return;
 show('내 계정','<div class="profileInfo"><b>'+esc(account.school)+'</b><p>'+esc(account.login||account.email)+'</p>'+ (isTeacher()?courseText(account.mask):'원장님 · 전체 과목')+'</div>'+(isTeacher()?'<button id="selfLogin" class="outline" type="button">비밀번호 변경</button><p>비밀번호를 잊으면 원장님께 재설정을 요청하세요.</p>':'<button id="selfLogin" class="outline" type="button">'+(account.login?'비밀번호 변경':'원장님 아이디 만들기')+'</button>')+'<button class="primary" type="button" id="logoutBtn">출석부 로그아웃</button>');
 if($('#selfLogin'))$('#selfLogin').onclick=()=>setupSelf();
 $('#logoutBtn').onclick=async()=>{try{await rpc('logout');location.replace('/')}catch(e){error(e.message)}}
}
$('#syncBtn').onclick=()=>{if(!demo)refreshShared(true)};
$('#staffBtn').onclick=()=>manage();
$('#userBtn').onclick=myProfile;
$('#modal').addEventListener('cancel',e=>{if(saving)e.preventDefault()});
$('#modal').addEventListener('close',()=>{if($('#syncBtn').dataset.state==='busy'&&!saving)refreshShared()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshShared()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('online',()=>refreshShared());
window.addEventListener('offline',()=>{online=false;syncBar()});
window.addEventListener('beforeunload',e=>{if(saving){e.preventDefault();e.returnValue=''}});
setInterval(()=>refreshShared(),15000);
initViews();initBells();
connect();
