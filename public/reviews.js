'use strict';
// A review has its own revision. No board action ever calls commit, unpack,
// saveShared, or the rollbook undo history.
const reviewPanel=(()=>{
 const panel=$('#reviewPanel'),toggle=$('#reviewToggle'),body=$('#reviewBody'),past=$('#reviewPast');
 const category={names:'수업 시간 겹침',makeup:'정규·보강 겹침',capacity:'정원 초과',overdue:'보강 완료 확인',closed:'휴원일 기록',unknown:'수업 시간 미확정'};
 const labels={waiting:'확인 대기',reviewed:'선생님 확인',discuss:'협의 중',resolve:'확인 완료',distinct:'동명이인 확정',different:'동명이인이에요',time:'실제 수업 시간이 달라요',adjust:'시간 조정이 필요해요',talk:'원장님과 상의할게요',reopen:'다시 열기'};
 const hint={names:'같은 이름으로 등록된 수업입니다. 같은 학생인지, 실제 수업 시간이 맞는지 확인해 주세요.',
  makeup:'정규 수업과 보강 예약 시간을 확인해 주세요.',capacity:'동시에 수업하는 인원이 교실 정원을 넘어요.',
  overdue:'예약일이 지났지만 보강 완료 표시가 없어요. 실제 보강 여부를 확인해 주세요.',
  closed:'휴원일에 남아 있는 출결이나 개별 일정을 확인해 주세요.',unknown:'아직 정해지지 않은 수업 시간을 확인해 주세요.'};
 let items=[],owner='',token='',revision=-1,last=0,open=false,history=false,filter='',timer,serial=0,writing=false;
 const key=()=>account&&!demo?[account.stamp,account.role,account.mask].join('/'):'';
 function reset(){
  clearTimeout(timer);serial++;items=[];token='';revision=-1;owner='';last=0;open=false;history=false;filter='';
  body.replaceChildren();panel.hidden=true;past.hidden=true;
  if($('#reviewForm')){modal.close();modal.replaceChildren()}
 }
 function detailLine(row){
  const pieces=row.parts.map(p=>esc(subjects[p.sub])+' '+p.what+(p.time!=null&&p.time>=0?' '+clock(p.time)+(p.length?'~'+clock(p.time+p.length):''):''));
  if(row.minutes)pieces.push(row.minutes+'분 겹침');
  if(row.limit)pieces.push(row.count+'명 / 정원 '+row.limit+'명');
  if(row.from)pieces.push(md(row.from)+' 결석분');
  return pieces.join(' · ')
 }
 function title(item){
  const p=item.details[0].parts[0];return esc(p.name||rooms[p.sub])
 }
 function paint(){
  if(!owner||owner!==key())return reset();
  const done=items.filter(x=>x.done),live=items.filter(x=>!x.done);
  past.hidden=!done.length||isTeacher();past.textContent='일정 확인 완료 내역 '+done.length+'건';
  if(!done.length)history=false;
  const showList=history?done:live;
  panel.hidden=!showList.length;
  body.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
  $('#reviewTitle').textContent=history?'일정 확인 완료 내역':'함께 확인해요';
  $('#reviewCount').textContent=showList.length+'건';
  $('#reviewPrompt').textContent=history?'닫기':open?'접기':'자세히 보기';
  if(!open||panel.hidden){body.replaceChildren();return}
  const types=Object.keys(category).filter(k=>showList.some(x=>x.kind===k));
  if(!types.includes(filter))filter='';
  const tabs=types.length<2?'':'<div class="rvTabs">'+['',...types].map(k=>'<button type="button" data-rv-filter="'+k+'" aria-pressed="'+(filter===k)+'">'+(category[k]||'전체')+' '+showList.filter(x=>!k||x.kind===k).length+'</button>').join('')+'</div>';
  body.innerHTML=tabs+'<div class="rvList">'+showList.filter(x=>!filter||x.kind===filter).map(x=>{
   const row=x.details[0],extra=x.days>1?(x.more?' 등 여러 날짜':' 외 '+(x.days-1)+'일'):'';
   return '<button type="button" class="rvItem" data-rv="'+x.topic+'"><span class="rvMain"><span><b>'+title(x)+'</b><span class="rvKind">'+category[x.kind]+'</span></span><small>'+md(row.date)+extra+' · '+detailLine(row)+'</small></span><span class="rvStatus '+x.status+'">'+labels[x.status]+'</span><span aria-hidden="true">›</span></button>'
  }).join('')+'</div><p class="rvFoot">'+(history?'현재 일정에 남아 있는 완료 항목입니다. 필요하면 다시 열 수 있어요.':isTeacher()?'담당 과목만 보입니다. 의견과 메모는 원장님에게 전달돼요.':'반복되는 일정은 묶어서 보여 드려요. 항목을 눌러 날짜와 선생님 의견을 확인하세요.')+'</p>'
 }
 function edit(x){
  const teacher=isTeacher(),mine=x.responses.find(r=>r.mine),stamp=owner,rev=revision;
  const choices=teacher?[...(x.kind==='names'?['different']:[]),'time','adjust','talk']:x.done?['reopen']:['discuss',...(x.distinct?['distinct']:[]),'resolve'];
  const targets=[];
  function shortcuts(d){
   if(!realDirector()||x.done||!['names','makeup'].includes(x.kind))return '';
   const buttons=d.parts.map(p=>{
    if(p.what!=='정규'||!Number.isInteger(p.rowId)||!allowSubject(p.sub))return '';
    const index=targets.push({p,d})-1;
    return '<button type="button" class="outline" data-review-time="'+index+'">'+esc(subjects[p.sub])+' '+week[wd(d.date)]+'요일 수정</button>'
   }).join('');
   return buttons?'<div class="rvTimes">'+buttons+'</div>':''
  }
  const dates=x.details.map(d=>'<li><b>'+d.date+' ('+week[wd(d.date)]+')</b><span>'+detailLine(d)+'</span>'+shortcuts(d)+'</li>').join('');
  const opinions=x.responses.map(r=>'<div class="rvReply"><b>'+esc(r.mine?'내 의견':r.label)+'</b> · '+labels[r.choice]+'<small>'+new Date(r.at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'</small>'+(r.note?'<p>'+esc(r.note)+'</p>':'')+'</div>').join('');
  const options=choices.map(c=>'<label><input name="reviewChoice" type="radio" required value="'+c+'" '+(x.done||mine?.choice===c?'checked':'')+'><span>'+labels[c]+'</span></label>').join('');
  const message=x.done?'다시 열면 담당 선생님의 전광판에도 표시됩니다.':teacher?'의견과 메모는 원장님과 작성자만 볼 수 있어요.':'확인 완료 시 모두의 전광판에서 내려갑니다. 일정이 바뀌어 새로 겹치면 다시 표시됩니다.';
  show('함께 확인해요','<div id="reviewForm"><div class="rvPerson"><strong>'+title(x)+'</strong> · '+category[x.kind]+'</div><p>'+hint[x.kind]+'</p><ul>'+dates+'</ul>'+(x.more?'<small>앞의 12개 일정만 표시했습니다.</small>':'')+opinions+
   '<fieldset><legend>'+(teacher?'선생님 의견':'원장님 확인')+'</legend>'+options+'</fieldset>'+
   (!x.done?'<label for="reviewNote">메모 <small>'+(teacher?'원장님께 전달':'원장님만 열람')+' · 선택 · 160자</small></label><textarea id="reviewNote" rows="2" maxlength="160" placeholder="확인할 내용을 짧게 적어 주세요.">'+esc(mine?.note||'')+'</textarea>':'')+
   '<p class="rvExplain">'+message+(x.distinct&&!x.done?' 동명이인으로 확정하면 같은 등록 조합은 다시 알리지 않아요.':'')+' 확인 상태만 저장하면 시간표는 바뀌지 않습니다.</p></div>',async()=>{
   if(writing||stamp!==key())return;
   const chosen=modal.querySelector('[name=reviewChoice]:checked');
   if(!chosen)return error('확인할 항목을 선택해 주세요.');
   const form=$('#reviewForm'),button=modal.querySelector('button[type=submit]');
   writing=true;button.disabled=true;
   try{
    await rpc('reviewSave',{rev,topic:x.topic,signature:x.signature,version:x.version,operation:chosen.value,note:$('#reviewNote')?.value||''});
    if(stamp!==key())return;
    if(form.isConnected)modal.close();
    toast(teacher?'원장님께 의견을 전달했어요.':'확인 상태를 저장했어요.');
    if(x.done){history=false;open=true}
    token='';schedule(true)
   }catch(e){
    if(stamp!==key())return;
    if(e.status===403){
     if(form.isConnected)error('이 항목의 확인 권한이나 일정이 바뀌었습니다. 창을 닫고 목록을 다시 확인해 주세요.');
     token='';schedule(true);return
    }
    if(accountError(e))return;
    if(form.isConnected)error(e.message);
    if(e.status===409){token='';schedule(true)}
   }finally{writing=false;button.disabled=false}
  },x.done?'다시 열기':teacher?'의견 전달':'확인 상태 저장')
  modal.querySelectorAll('[data-review-time]').forEach(button=>button.onclick=()=>{
   if(writing||saving||stamp!==key()||!realDirector())return;
   const {p,d}=targets[Number(button.dataset.reviewTime)];
   const r=db.find(row=>row.id===p.rowId);
   if(account.rev!==rev||!r||r.sub!==p.sub||!allowSubject(p.sub)||r.once||r.camp||
      !valid(r,d.date)||at(r,d.date)!==p.time||duration(r)!==p.length){
    return error('시간표가 바뀌었어요. 창을 닫고 다시 확인해 주세요.')
   }
   const choice=modal.querySelector('[name=reviewChoice]:checked')?.value;
   const note=$('#reviewNote').value,scroll=$('#reviewForm ul').scrollTop;
   timeEdit(r,d.date);
   if(!$('#timeCompare'))return;
   modal.scrollTop=0;
   const links=document.createElement('div');
   links.className='rvTimes';
   links.innerHTML='<button type="button" class="outline">겹친 일정으로 돌아가기</button><button type="button" class="outline">요일·수업 시간 전체 수정</button>';
   links.firstElementChild.onclick=()=>{
    if(stamp!==key())return;
    edit(x);
    $('#reviewNote').value=note;
    $('#reviewForm ul').scrollTop=scroll;
    modal.querySelectorAll('[name=reviewChoice]').forEach(el=>el.checked=el.value===choice)
   };
   links.lastElementChild.onclick=()=>{
    if(stamp!==key()||!realDirector()||account.rev!==rev)return;
    scheduleForm(r,d.date);
    const row=$('#sched'+wd(d.date));
    if(row){row.classList.add('rvTarget');row.scrollIntoView({block:'center'})}
   };
   modal.querySelector('form').append(links)
  })

 }
 async function load(seq,id){
  if(seq!==serial||id!==key())return;
  try{
   const result=await rpc('reviewList',{seen:token});
   if(seq!==serial||id!==key())return;
   if(result.rev!==account.rev){last=0;if(!modal.open&&!saving)refreshShared();return}
   if(!result.same){items=result.list;token=result.token;paint()}
   revision=result.rev;last=Date.now()
  }catch(e){
   if(seq!==serial||id!==key()||accountError(e))return;
   token='';last=0;items=[];past.hidden=true;panel.hidden=false;body.hidden=true;body.replaceChildren();
   $('#reviewTitle').textContent='일정 확인을 불러오지 못했어요';$('#reviewCount').textContent='';$('#reviewPrompt').textContent='다시 시도'
  }
 }
 function schedule(force=false){
  const id=key();
  if(!id){reset();return}
  if(owner!==id){reset();owner=id}
  if(!force&&revision===account.rev&&Date.now()-last<60000&&token.startsWith(now()+'/'))return;
  clearTimeout(timer);const seq=++serial;
  timer=setTimeout(()=>load(seq,id),force?0:revision<0?20:450)
 }
 toggle.onclick=()=>{
  if(!items.length)return schedule(true);
  if(history){history=false;open=false}else open=!open;
  filter='';paint();if(open)schedule(true)
 };
 past.onclick=()=>{history=true;open=true;filter='';paint();schedule(true)};
 body.onclick=e=>{
  const b=e.target.closest('button');if(!b||!owner||key()!==owner)return;
  if(b.hasAttribute('data-rv-filter')){filter=b.dataset.rvFilter;paint();return}
  const item=items.find(x=>x.topic===b.dataset.rv);if(item)edit(item)
 };
 return {schedule,reset}
})();
