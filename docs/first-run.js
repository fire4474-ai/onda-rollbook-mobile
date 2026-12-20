'use strict';
// This screen edits only an in-memory draft until the director explicitly starts the rollbook.
function featureOn(k){return demo||(!account?.needsSetup&&account?.features?.[k]!==false)}
const academyStart=(()=>{
 const options=[
  ['video','개별 일정','정규 수업과 별도로 시간을 정하고 시작 전에 알림을 받아요. 원장님과 첫 과목 담당 선생님이 관리해요.'],
  ['camp','특강 시간표','방학 특강이나 차량 운행처럼 따로 관리할 일정'],
  ['mail','선생님 메시지','원장님이 선생님께 보내는 메시지와 읽음 확인']
 ];
 // Keep video available in academy management only, never in first setup.
 const startOptions=options.filter(([k])=>k!=='video');
 const course=()=>({name:'',minutes:60,rooms:['']});
 const blank=()=>({step:0,courses:[course()],features:{video:false,camp:false,mail:false}});
 let draft,owner,submitting=false;
 const panel=()=>$('#academyStart');
 const norm=x=>x.normalize('NFKC').trim().replace(/\s+/g,' ');
 const key=x=>norm(x).replace(/\s/g,'').toLowerCase();
 function flagFields(features,choices=options){
  return choices.map(([k,title,caption])=>'<label class="asFlag"><input type="checkbox" data-option="'+k+'" '+(features[k]?'checked':'')+'><span><b>'+title+'</b><small>'+caption+'</small></span></label>').join('')
 }
 function flags(root,choices=options){
  return Object.fromEntries(choices.map(([k])=>[k,root.querySelector('[data-option="'+k+'"]').checked]))
 }
 function reset(){draft=null;owner=null;const p=panel();if(p){p.hidden=true;p.replaceChildren()}}
 function showIfNeeded(){
  if(!account?.needsSetup||demo){if(draft){reset();$('main').hidden=false}return false}
  const p=panel();
  $('main').hidden=true;$('#mode').hidden=true;$('#help').hidden=true;
  $('#schoolName').textContent=account.school;document.title=account.school+' · 처음 설정';
  if(owner!==account.stamp){draft=blank();owner=account.stamp;p.hidden=false;paint()}
  return true
 }
 const btn=(act,text,extra='',cls='')=>'<button type="button" class="'+cls+'" data-start="'+act+'" '+extra+'>'+text+'</button>';
 function line(c,i){
  return '<div class="asCourse"><label>과목 '+(i+1)+'<input data-name="'+i+'" autocomplete="off" maxlength="20" placeholder="과목 이름" value="'+esc(c.name)+'"></label>'+
   '<label>수업 시간(분)<input data-time="'+i+'" inputmode="numeric" type="number" min="1" max="720" value="'+esc(c.minutes)+'"></label>'+
   (draft.courses.length>1?btn('dropSubject','삭제','data-i="'+i+'" aria-label="과목 '+(i+1)+' 삭제"','asDel'):'')+'</div>'
 }
 function roomsUI(c,i){
  return '<fieldset class="asRooms"><legend>'+esc(c.name)+'</legend>'+
   c.rooms.map((room,j)=>'<div class="asRow"><input data-i="'+i+'" data-room="'+j+'" aria-label="'+esc(c.name)+' 교실 '+(j+1)+' 이름" value="'+esc(room)+'" autocomplete="off" maxlength="30" placeholder="교실 이름">'+
    (c.rooms.length>1?btn('dropRoom','삭제','data-i="'+i+'" data-j="'+j+'" aria-label="'+esc(c.name)+' 교실 '+(j+1)+' 삭제"','asDel'):'')+'</div>').join('')+
   (c.rooms.length<100?btn('addRoom','＋ 교실 추가','data-i="'+i+'"','asAdd'):'')+
   (i?btn('copyRoom','첫 과목과 같은 교실','data-i="'+i+'"','asCopy'):'')+'</fieldset>'
 }
 function paint(focus){
  const root=panel(),{step,courses,features}=draft;
  const heading=['어떤 과목을 가르치세요?','어느 교실에서 수업하나요?','어떤 기능을 더 쓸까요?'];
  const hint=['한 과목만 입력해도 돼요. 수업 시간은 나중에 바꿀 수 있어요.','과목마다 교실 이름을 적어 주세요. 한 곳에서만 수업하면 ‘교실’처럼 적어도 돼요.','출결과 보강, 메모장, 기본 시간표는 항상 쓸 수 있어요. 추가 기능은 나중에도 바꿀 수 있어요.'];
  const summary=courses.map(c=>'<li><b>'+esc(c.name)+'</b> · '+esc(c.minutes)+'분<br>'+c.rooms.map(esc).join(' · ')+'</li>').join('');
  const page=step===0?courses.map(line).join('')+(courses.length<31?btn('addSubject','＋ 과목 추가','','asAdd'):''):
   step===1?courses.map(roomsUI).join('')+'<p class="asNote">모든 요일에 적용돼요. 요일별 변경은 교실 시간표의 배치 편집에서 할 수 있어요.</p>':
   flagFields(features,startOptions)+'<details class="asSummary"><summary>과목 '+courses.length+'개와 교실 확인</summary><ul>'+summary+'</ul></details><p class="asNote">학생, 출결, 보강, 메모가 모두 비어 있는 상태로 시작해요. 예시 체험은 따로 열 수 있어요.</p>';
  root.innerHTML='<div class="asCard"><div class="asKicker">'+esc(account.school)+' · 처음 설정</div><ol class="asSteps">'+['과목','교실','추가 기능'].map((t,i)=>'<li '+(i===step?'aria-current="step"':i<step?'class="asDone"':'')+'>'+(i+1)+' '+t+'</li>').join('')+'</ol>'+
   '<h1 id="asTitle" tabindex="-1">'+heading[step]+'</h1><p class="asHint">'+hint[step]+'</p><form novalidate>'+page+
   '<p class="asError" role="alert"></p><div class="asFooter">'+(step?btn('back','이전'):'')+
   '<button class="asGo" type="submit">'+['교실 설정으로','추가 기능 선택으로','빈 출석부 시작하기'][step]+'</button></div></form>'+
   (!step?'<div class="asRecovery">기존 백업이 있나요? '+btn('restore','백업 파일로 복원')+'<small>처음 설정을 완료하기 전에만 복원할 수 있어요.</small></div>':'')+'</div>';
  for(const button of root.querySelectorAll('[data-start="copyRoom"]'))button.hidden=!courses[0].rooms.some(x=>x.trim());
  root.querySelector('form').onsubmit=next;
  root.onclick=click;root.oninput=input;root.onchange=input;
  if(focus)root.querySelector(focus)?.focus()
 }
 function input(e){
  if(!draft)return;
  const el=e.target,a=el.dataset;
  if('name' in a)draft.courses[+a.name].name=el.value;
  if('time' in a)draft.courses[+a.time].minutes=el.value;
  if('room' in a){draft.courses[+a.i].rooms[+a.room]=el.value;
   if(+a.i===0)for(const b of panel().querySelectorAll('[data-start="copyRoom"]'))b.hidden=!draft.courses[0].rooms.some(x=>x.trim())}
  if('option' in a)draft.features[a.option]=el.checked
 }
 function click(e){
  const b=e.target.closest('[data-start]');if(!b||submitting)return;
  const a=b.dataset.start,i=+b.dataset.i,j=+b.dataset.j,list=draft.courses,c=list[i];
  if(a==='restore')return archiveForm(true);
  if(a==='back'){draft.step--;return paint('#asTitle')}
  if(a==='addSubject'&&list.length<31){list.push(course());return paint('[data-name="'+(list.length-1)+'"]')}
  if(a==='dropSubject'&&list.length>1)list.splice(i,1);
  if(a==='dropRoom'&&c.rooms.length>1)c.rooms.splice(j,1);
  if(a==='addRoom'&&c.rooms.length<100){c.rooms.push('');return paint('[data-i="'+i+'"][data-room="'+(c.rooms.length-1)+'"]')}
  if(a==='copyRoom'){
   if(!list[0].rooms.some(x=>x.trim()))return;
   if(c.rooms.some(x=>x.trim())&&b.dataset.confirm!=='yes'){b.dataset.confirm='yes';b.textContent='입력한 교실을 바꿀까요? 한 번 더 누르세요';return}
   c.rooms=list[0].rooms.slice()
  }
  paint()
 }
 function validate(state){
  const used=new Set(['전체','전체과목','영어랩실']);
  for(const [i,c] of state.courses.entries()){
   if(state.step===0){
    c.name=norm(c.name);c.minutes=Number(c.minutes);
    if(!/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ·+()._/-]{0,19}$/.test(c.name))return ['과목 이름을 한글, 영문, 숫자로 시작해 20자 안에 적어 주세요.','[data-name="'+i+'"]'];
    if(used.has(key(c.name)))return ['같거나 예약된 과목 이름이 있어요. 다른 이름을 입력해 주세요.','[data-name="'+i+'"]'];
    if(!Number.isInteger(c.minutes)||c.minutes<1||c.minutes>720)return ['수업 시간은 1~720분 사이의 정수로 입력해 주세요.','[data-time="'+i+'"]'];
    used.add(key(c.name))
   }else if(state.step===1){
    const names=new Set();
    for(let j=0;j<c.rooms.length;j++){
     const name=c.rooms[j]=norm(c.rooms[j]),selector='[data-i="'+i+'"][data-room="'+j+'"]';
     if(!name||name.length>30||/[<>\u0000-\u001f]/.test(name))return ['교실 이름을 30자 안에 적어 주세요. 꺾쇠는 사용할 수 없어요.',selector];
     if(names.has(key(name)))return [c.name+'에 같은 이름의 교실이 있어요.',selector];names.add(key(name))
    }
   }
  }
 }
 async function next(e){
  e.preventDefault();if(submitting||owner!==account?.stamp)return;
  const root=panel(),form=e.currentTarget,err=root.querySelector('.asError');
  for(const el of form.querySelectorAll('input'))input({target:el});
  const fail=validate(draft);
  if(fail){err.textContent=fail[0];root.querySelector(fail[1])?.focus();return}
  if(draft.step<2){draft.step++;return paint('#asTitle')}
  const token=cycle;
  submitting=saving=true;err.textContent='';
  for(const el of form.querySelectorAll('button,input'))el.disabled=true;
  form.querySelector('.asGo').textContent='설정을 저장하고 있어요…';
  try{
   const result=await rpc('initialize',{rev:account.rev,courses:draft.courses,features:{video:false,...flags(root,startOptions)}});
   if(token!==cycle)return;
   receive(result);saving=false;selectedSub=-1;reset();$('main').hidden=false;render();toast('설정을 저장했어요. 첫 학생을 추가해 보세요.');window.showSchoolLink?.()
  }catch(ex){
   if(accountError(ex))return;
   if(ex.status===409){location.reload();return}
   err.textContent=ex.message;
   for(const el of form.querySelectorAll('button,input'))el.disabled=false;
   form.querySelector('.asGo').textContent='빈 출석부 시작하기'
  }finally{submitting=saving=false}
 }
 function manage(){
  if(!account||!realDirector()||account.needsSetup||saving)return;
  const rev=account.rev;
  show('추가 기능','<p>이 학원의 모든 기기에 적용돼요. 메시지를 꺼도 기존 대화는 그대로 보관돼요.</p><div class="asSettings">'+flagFields(account.features||{video:true,camp:true,mail:true})+'</div>',async()=>{
   if(saving)return;
   const features=flags(modal);saving=true;
   try{const result=await rpc('features',{features,rev});receive(result);saving=false;modal.close();render();toast('추가 기능을 저장했어요.')}
   catch(ex){if(!accountError(ex))error(ex.message)}finally{saving=false}
  },'저장')
 }
 return {showIfNeeded,manage,reset}
})();
