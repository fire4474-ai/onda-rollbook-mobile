'use strict';
// The catalog, special classes, and individual registrations have different
// scopes. Use a separate review screen and command for each of the three.


function courseOptions(selected,exclude=-1){
 return subjects.map((name,i)=>i===exclude||!allowSubject(i)?'':
  '<option value="'+i+'"'+(i===selected?' selected':'')+'>'+esc(name)+'</option>').join('')
}
function courseBack(text,fn){
 const b=$('#courseBack');
 b.textContent='‹ '+text;b.onclick=fn;modal.scrollTop=0
}
const courseReturn='<button type="button" id="courseBack" class="softlink"></button>';
function courseManager(message=''){
 if(!realDirector())return;
 const removed=account.removedSubjects||[];
 const active=subjects.map((name,i)=>{
  if(!allowSubject(i))return '';
  const n=new Set(db.filter(r=>r.sub===i&&!r.withdrawn&&(!r.end||r.end>now())).map(registrationKey)).size;
  const camps=campList().filter(c=>c.sub===i).length;
  const detail=['수강생 '+n+'명',camps?'특강 '+camps+'개':'',!i&&featureOn('video')?'개별 일정 담당':''].filter(Boolean).join(' · ');
  return '<div class="courseLine"><div><b>'+esc(name)+'</b><small>'+detail+'</small></div>'+
   '<button type="button" class="outline" data-rename="'+i+'" aria-label="'+esc(name)+' 이름 수정">이름 수정</button>'+
   '<button type="button" class="courseRed" data-drop="'+i+'" aria-label="'+esc(name)+' 과목 삭제">삭제</button></div>'
 }).join('');
 const restore=removed.map(i=>'<div class="courseLine"><b>'+esc(subjects[i])+'</b><button type="button" class="outline" data-restore="'+i+'">복원</button></div>').join('');
 show('과목 관리','<div class="coursePanel">'+(message?'<div class="courseSuccess" role="status">'+esc(message)+'</div>':'')+
  '<p>여기서 이름을 바꾸면 학원 전체에 적용돼요.</p><button type="button" class="primary" id="courseAdd">＋ 과목 추가</button>'+
  active+(restore?'<details class="courseArchive"><summary>삭제한 과목 '+removed.length+'개</summary>'+restore+'</details>':'')+
  '<div class="courseLinks"><b>개별 수업을 잘못 등록하셨나요?</b><button type="button" class="outline" id="courseSearch">학생별 수강 과목</button><button type="button" class="outline" id="courseCamp">특강 시간표</button></div></div>');
 modal.scrollTop=0;
 $('#courseAdd').onclick=()=>courseNameForm();
 $('#courseSearch').onclick=()=>studentDirectory();
 $('#courseCamp').onclick=()=>campHome();
 modal.querySelectorAll('[data-rename]').forEach(btn=>btn.onclick=()=>courseNameForm(+btn.dataset.rename));
 modal.querySelectorAll('[data-drop]').forEach(btn=>btn.onclick=()=>courseRemoval(+btn.dataset.drop));
 modal.querySelectorAll('[data-restore]').forEach(btn=>btn.onclick=()=>catalogWrite({kind:'restore',sub:+btn.dataset.restore},account.rev,'삭제한 과목을 복원했어요.'))
}
function courseNameForm(sub=-1){
 if(!realDirector())return;
 const adding=sub===-1,old=subjects[sub]||'',rev=account.rev;
 show(adding?'과목 추가':'과목 이름 수정',courseReturn+
  (adding?'<p>과목을 추가한 후 학원 관리에서 담당 선생님을 지정해 주세요.</p>':
   '<p><b>'+esc(old)+'</b> 수강생 모두에게 적용돼요. 기존 시간표, 출결 기록과 선생님 권한은 유지돼요.</p>'+
   (sub===0&&featureOn('video')?'<p>이름을 바꿔도 이 과목의 담당 선생님이 개별 일정을 관리해요.</p>':''))+
  '<label for="courseName">'+(adding?'과목 이름':'새 과목 이름')+'</label><input id="courseName" autocomplete="off" required maxlength="20" value="'+esc(old)+'" placeholder="예) 과학"><p>한글, 영문, 숫자로 시작해 20자 안에 입력해 주세요.</p>',()=>{
   const name=$('#courseName').value.trim().replace(/\s+/g,' ');
   if(!name)return error('과목 이름을 입력해 주세요.');
   if(name===old)return error('새 과목 이름을 입력해 주세요.');
   catalogWrite(adding?{kind:'add',name}:{kind:'rename',sub,name},rev,adding?'과목을 추가했어요.':'과목 이름을 수정했어요.')
  },adding?'추가하기':'이름 저장');
 courseBack('과목 관리',()=>courseManager())
}
function courseRemoval(sub){
 if(!realDirector())return;
 const rev=account.rev;
 show('과목 삭제',courseReturn+'<p><b>'+esc(subjects[sub])+'</b> 과목을 출석부와 과목 선택 목록에서 뺄까요?</p>'+
  '<p>수업 기록, 특강, 보강, 휴원일이나 담당 선생님이 연결돼 있으면 삭제할 수 없어요. 삭제한 과목은 과목 관리에서 복원할 수 있어요.</p>'+
  (sub===0&&featureOn('video')?'<p>복원할 때까지 이 과목에 개별 일정 담당 선생님을 지정할 수 없어요.</p>':''),
  ()=>catalogWrite({kind:'remove',sub},rev,'과목을 삭제했어요. 아래에서 복원할 수 있어요.'),'과목 삭제');
 courseBack('과목 관리',()=>courseManager())
}
async function catalogWrite(change,rev,msg){
 if(!realDirector()||saving)return;
 if(!online)return error('연결을 확인한 뒤 다시 시도해 주세요.');
 cycle++;lockBook(true);
 try{
  receive(await rpc('catalog',{rev,change}));historyList=[];render();courseManager(msg)
 }catch(e){
  if(accountError(e))return;
  if(e.status===409){
   modal.close();toast(e.message);
   try{receive(await rpc('read'));render()}catch(err){accountError(err)}
  }else error(e.message)
 }finally{lockBook(false)}
}

function enrollmentEditor(r,back=()=>openStudentSettings(r,day)){
 if(!realDirector()||!r||r.camp||r.withdrawn||!allowSubject(r.sub))return;
 const rev=account.rev,key=videoEnrollmentKey(r),rows=db.filter(x=>videoEnrollmentKey(x)===key);
 const current=rows.filter(x=>!x.end||x.end>now()),ids=new Set(rows.map(x=>x.id));
 const schedule=[...new Set((current.length?current:rows).slice().sort((a,b)=>weekOrder.indexOf(a.w)-weekOrder.indexOf(b.w))
  .map(x=>week[x.w]+'요일 '+(x.provisional?'시간 확인':fmt(regular(x,nextDay(x.start>now()?x.start:now(),x.w))))))].join(' · ');
 const title='<div class="courseSummary"><b>'+esc(studentName(r))+' · '+esc(subjects[r.sub])+'</b><small>'+
  esc(r.once?md(r.start)+' '+fmt(regular(r,r.start))+' 한 번만':schedule)+'</small></div>';
 const confirmTitle=r.once||!schedule?title:'<div class="courseSummary"><b>'+esc(studentName(r))+' · '+esc(subjects[r.sub])+'</b><small>해당 과목 전체 수업</small><details class="confirmDetails"><summary>수업 요일·시간 보기</summary><small>'+esc(schedule)+'</small></details></div>';
 const count=field=>rows.reduce((n,x)=>n+Object.keys(x[field]||{}).length,0);
 const marks=count('marks')+count('videoMarks'),notes=count('notes')+count('memoLog'),handled=count('handled');
 const reserved=bookings.filter(k=>ids.has(k.id)).length;
 const rules=rows.flatMap(rulesFor),videos=rules.filter(a=>a.kind==='video').length;
 const protectedRecords=[marks?'출결 '+marks+'건':'',reserved?'보강 '+reserved+'건':'',notes?'메모':'',handled?'알림 처리 기록':''].filter(Boolean).join(' · ');
 const opts=courseOptions(-1,r.sub);
 const scope=r.once?'선택한 1회 수업만 변경해요.':'이 학생의 해당 과목을 모든 요일에 걸쳐 변경해요.';
 const info='<p>'+scope+' 다른 과목과 특강은 그대로예요.</p>';
 const reopen=()=>enrollmentEditor(r,back);
 show('수강 과목 수정·삭제',courseReturn+title+info+
  (opts?'<label for="correctSubject">변경할 과목</label><select id="correctSubject"><option value="">과목 선택</option>'+opts+'</select><button type="button" id="courseReview" class="primary">변경 내용 확인</button>':'<p>과목 관리에서 변경할 과목을 먼저 추가해 주세요.</p>')+
  '<div class="courseRemove">'+
  (protectedRecords?'<b>기록이 있는 수강은 삭제할 수 없어요.</b><p>'+protectedRecords+'<br>과목을 변경하면 기록이 함께 이동해요.</p>':
  '<p>잘못 등록한 수강은 퇴원 처리 없이 삭제할 수 있어요.</p><button type="button" class="outline courseRed" id="courseErase">잘못 등록한 수강 삭제</button>')+'</div>');
 courseBack('돌아가기',back);
 if(opts)$('#courseReview').onclick=()=>{
  const value=$('#correctSubject').value;
  if(value==='')return error('변경할 과목을 선택해 주세요.');
  const sub=+value;
  show('수강 과목을 바꿀까요?',courseReturn+confirmTitle+'<div class="courseSuccess">'+esc(subjects[r.sub])+' → '+esc(subjects[sub])+'</div>'+info+
   '<p>출결, 보강, 메모, 개별 일정과 알림도 새 과목으로 이동해요. <b>새 과목 담당 선생님이 이전 기록도 볼 수 있어요.</b></p>',
   ()=>changeStudent(r,{kind:'correctSubject',sub},rev,'수강 과목을 변경했어요.'),'과목 변경 확정');
  courseBack('다시 선택',reopen)
 };
 if(!protectedRecords)$('#courseErase').onclick=()=>{
  show('이 수강을 삭제할까요?',courseReturn+confirmTitle+
   '<p>'+(r.once?'이 1회 수업을':'이 학생의 해당 과목을 모든 요일에서')+' 삭제해요. 다른 수강 과목과 특강은 그대로예요.</p>'+
   (rules.length?'<p class="courseRed">연결된 '+(videos?'개별 일정과 ':'')+'알림 설정도 함께 삭제돼요.</p>':'')+
   '<p>퇴원으로 기록되지 않으며 삭제 후에는 되돌릴 수 없어요.</p>',
   ()=>changeStudent(r,{kind:'removeEnrollment'},rev,'잘못 등록한 수강을 삭제했어요.'),'수강 삭제 확정');
  courseBack('다시 확인',reopen)
 }
}

function campCourseEditor(c,draft=c){
 if(!realDirector())return;
 const n=new Set(campTimes(c).map(r=>r.studentKey||studentName(r))).size;
 const back=campBtn('back','‹ 특강으로','campLink');
 campScreen('특강명·과목 수정',back+'<label for="courseTitle">특강 이름</label><input id="courseTitle" required maxlength="60" value="'+esc(draft.title)+'">'+
  '<label for="courseCampSub">과목</label><select id="courseCampSub">'+courseOptions(draft.sub)+'</select>'+
  '<label for="courseTeacher">담당 선생님 이름 (선택)</label><input id="courseTeacher" maxlength="30" value="'+esc(draft.teacher||'')+'">'+
  '<p>선생님 이름은 시간표에 표시돼요. 출석부 열람 권한은 학원 관리에서 지정한 담당 과목을 따라요.</p>',
  ()=>campDetail(c.id),()=>{
   const title=$('#courseTitle').value.trim(),teacher=$('#courseTeacher').value.trim(),sub=+$('#courseCampSub').value;
   if(!title)return campProblem('특강 이름을 입력해 주세요.');
   if(title===c.title&&teacher===c.teacher&&sub===c.sub)return campProblem('수정할 내용을 입력해 주세요.');
   const change={kind:'correct',key:c.id,title,teacher,sub};
   const summary=(label,prev,next)=>prev===next?'':'<p><b>'+label+'</b><br>'+esc(prev||'미지정')+' → '+esc(next||'미지정')+'</p>';
   campScreen('특강 수정 확인',campBtn('back','‹ 다시 수정','campLink')+
    summary('특강 이름',c.title,title)+summary('과목',subjects[c.sub],subjects[sub])+summary('선생님',c.teacher,teacher)+
    '<div class="campNote">'+esc(title)+' · '+n+'명<br>시간표와 학생 배정, 기존 출결은 유지돼요.</div>'+
    (sub!==c.sub?'<p>이 특강의 출결과 보강이 새 과목으로 이동해요. <b>새 과목 담당 선생님이 기존 기록도 볼 수 있어요.</b> 정규 수업은 그대로예요.</p>':''),
    ()=>campCourseEditor(c,change),()=>campWrite(change,true,plan=>campDetail(plan.key,'',null,'특강 정보를 수정했어요.')),'수정 확정')
  },'변경 내용 확인')
}
