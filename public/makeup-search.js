'use strict';
// A read-only projection of attendance. The original row and absence day
// identify a lesson, even when two courses share a day or a booking moves.
const makeupSearch=(()=>{
 function identity(r){
  if(r.studentKey)return JSON.stringify(['student',r.studentKey]);
  // Without a learner link, only an explicit regular class family is safe.
  return JSON.stringify(r.family&&!r.camp&&!r.once?
   ['class',r.sub,r.family,r.name,r.tag||'']:['row',r.id])
 }
 function directory(query){
  const byStudent=new Map();
  for(const r of allRows()){
   if(!allowSubject(r.sub))continue;
   const key=identity(r);
   if(!byStudent.has(key))byStudent.set(key,{key,rows:[]});
   byStudent.get(key).rows.push(r)
  }
  return [...byStudent.values()].filter(g=>g.rows.some(r=>rosterNameMatches(r,query)))
   .sort((a,b)=>studentName(a.rows[0]).localeCompare(studentName(b.rows[0]),'ko'))
 }
 function records(rows){
  const left=[],history=[],today=now();
  let reserved=0,partial=0,done=0;
  for(const r of rows){
   if(!allowSubject(r.sub))continue;
   const eligible=!r.camp||canCampMakeup(r,today);
   for(const d in r.marks){
    const state=r.marks[d];
    if(state==='x'&&eligible){
     left.push({r,d});
     const status=typeof splitStatus==='function'?splitStatus(r,d):null;
     if(status?.reserved&&status.free)partial++;
     else if(status?!status.free:booking(r,d))reserved++
    }else if(state==='o'||state==='n'){
     history.push({r,d,state});
     if(state==='o')done++
    }
   }
  }
  left.sort((a,b)=>a.d.localeCompare(b.d));
  history.sort((a,b)=>b.d.localeCompare(a.d));
  return {left,history,reserved,partial,done}
 }
 function caption(group){
  const r=group.rows[0],courses=[...new Set(group.rows.map(x=>subjects[x.sub]))];
  return '<strong>'+esc(studentName(r))+'</strong><span>'+esc(courses.join(' · '))+'</span>'
 }
 function choice(group,i){
  const r=group.rows.find(x=>!x.withdrawn)||group.rows[0];
  const when=r.provisional?'시간 확인':r.camp?'특강':r.once?'일회 수업':week[r.w]+' '+fmt(at(r,r.start||now()));
  return '<button type="button" class="msChoice" data-choice="'+i+'">'+caption(group)+
   '<small>'+esc(when)+(r.withdrawn?' · 퇴원':'')+'</small></button>'
 }
 function dateLabel(d){return d.slice(0,4)+'년 '+md(d)}
 function past({r,d,state}){
  const progress=state==='o'&&typeof splitStatus==='function'&&splitStatus(r,d);
  if(progress)return '<div class="msPast"><strong>'+esc(studentName(r))+'</strong> '+subject(r)+'<small>'+dateLabel(d)+' 결석 · '+progress.total+'분 보강 완료</small>'+splitLines(r,progress,true)+'</div>';
  const k=state==='o'&&booking(r,d);
  const note=state==='n'?'보강 없음':k?'보강 완료 · 예약일 '+dateLabel(k.date)+' '+fmt(k.start):'보강 완료 · 보강일 미기록';
  return '<div class="msPast"><strong>'+esc(studentName(r))+'</strong> '+subject(r)+
   '<small>'+dateLabel(d)+' 결석</small><span>'+note+'</span></div>'
 }
 function renderHistory(root,data,restore){
  if(!data.history.length)return;
  root.insertAdjacentHTML('beforeend','<details class="msHistory"><summary>처리 내역 <span>보강 완료 '+data.done+'회 · 보강 없음 '+(data.history.length-data.done)+'회</span></summary><div></div></details>');
  const box=root.querySelector('.msHistory'),content=box.querySelector('div');
  let limit=0;
  function more(count){
   const start=limit;
   limit=Math.min(limit+count,data.history.length);
   content.querySelector('button')?.remove();
   content.insertAdjacentHTML('beforeend',data.history.slice(start,limit).map(past).join(''));
   if(limit<data.history.length){
    content.insertAdjacentHTML('beforeend','<button type="button" class="msMore">이전 내역 더 보기</button>');
    content.querySelector('button').onclick=()=>more(20)
   }
   box.dataset.limit=String(20*Math.ceil(limit/20))
  }
  box.ontoggle=()=>{if(box.open&&!limit)more(20)};
  if(restore){box.open=true;more(restore)}
 }
 function capture(list){
  const input=list.querySelector('#makeupQuery');
  if(!input)return null;
  const box=list.querySelector('.msHistory');
  return {query:input.value,key:list.makeupKey,limit:box?.open?(+box.dataset.limit||20):0,
   focused:document.activeElement===input,cursor:input.selectionStart}
 }
 function mount(list,saved){
  const root=list.querySelector('.msResults');
  if(!root)return;
  const input=list.querySelector('#makeupQuery'),clear=list.querySelector('.msClear');
  const label=list.querySelector('summary'),initial=label.textContent;
  let key=saved?.key;
  function draw(restore=0){
   const query=input.value.trim();
   clear.hidden=!input.value;
   label.textContent=query?'학생별 보강 관리':initial;
   list.makeupKey=null;
   if(!query){
    if(!root.hasChildNodes())root.innerHTML=makeupDefault(pending().filter(({r})=>selected(r)&&allowSubject(r.sub)));
    return
   }
   const groups=directory(query);
   const target=key?groups.find(g=>g.key===key):groups.length===1?groups[0]:null;
   if(!target){
    root.innerHTML=groups.length?
     '<div class="msStatus" role="status">학생 '+groups.length+'명 · 학생을 선택해 주세요.</div>'+groups.map(choice).join(''):
     '<p class="msStatus" role="status">일치하는 학생이 없어요.</p>';
    root.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{key=groups[+b.dataset.choice].key;draw()});
    return
   }
   key=list.makeupKey=target.key;
   const data=records(target.rows),total=data.left.length;
   const back=groups.length>1?'<button type="button" class="msBack">검색 결과</button>':'';
   root.innerHTML='<div class="msCard"><div class="msName">'+caption(target)+back+'</div>'+
    '<div class="msCounts" role="status"><b>남은 보강 '+total+'회</b><span>미예약 '+(total-data.reserved-data.partial)+'회</span>'+
    (data.partial?'<span>일부 예약 '+data.partial+'회</span>':'')+'<span>예약 '+data.reserved+'회</span></div></div>'+
    (total?data.left.map(ticket).join(''):'<p class="makeupClear">✓ 남은 보강이 없습니다.</p>');
   if(back)root.querySelector('.msBack').onclick=()=>{key=null;draw()};
   renderHistory(root,data,restore)
  }
  input.value=saved?.query||'';
  input.oninput=()=>{key=null;if(!input.value.trim())root.replaceChildren();draw()};
  clear.onclick=()=>{input.value='';input.oninput();input.focus({preventScroll:true})};
  draw(saved?.limit);
  if(saved?.focused){input.focus({preventScroll:true});input.setSelectionRange(saved.cursor,saved.cursor)}
 }
 function field(){
  return '<div class="msFind"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'+
   '<input id="makeupQuery" type="text" enterkeyhint="search" autocomplete="off" aria-label="학생 이름 검색" placeholder="학생 이름 검색 · '+(isTeacher()?'담당':'전체')+' 과목">'+
   '<button type="button" class="msClear" aria-label="검색어 지우기" hidden>×</button></div>'
 }
 return {directory,records,capture,mount,field}
})();
