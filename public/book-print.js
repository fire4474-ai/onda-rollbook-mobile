'use strict';
// Build a paper-only copy of the authorized view. No record, dialog or input
// is moved, and the copy is discarded when the print preview closes.
(()=>{
 const html=(element)=>element?.outerHTML||'';
 const str=(element)=>element?.textContent.trim()||'';
 const dash='<span class="dash">–</span>';
 function table(titles,lines,classes,caption=''){
  return '<table class="'+classes+'"><thead>'+(caption?'<tr><th class="sectionTitle" colspan="'+titles.length+'">'+caption+'</th></tr>':'')+
   '<tr>'+titles.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+lines.map(fields=>'<tr>'+fields.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 }
 function dailySheet(){
  const regular=attendanceOn(day,visibleRows(day)),extras=dailyMakeups(day);
  const items=regular.concat(extras).sort((a,b)=>a.time-b.time);
  const days=dates(day,wd(day));
  const columns=days.map(d=>new Map((day===d?regular:attendanceOn(d)).map(x=>[x.key,x])));
  const cell=(d,s)=>'<span class="stamp'+(d===day?' selected':'')+'">'+s+'</span>';
  const lines=items.map((x,i)=>{
   const {r,time,videoOnly,booking:k}=x;
   const videos=[...(x.slots?.get(videoEnrollmentKey(r))?.keys()||[])].sort((a,b)=>a-b);
   const label=[subjects[r.sub],r.camp?'특강 '+(campOf(r)?.title||''):r.once?'1회 수업':'',
    k?'보강 · '+md(k.from)+' 결석분':videoOnly?'개별 일정':r.provisional?'시간 확인':duration(r)+'분',
    videos.length&&(!videoOnly||videos.length>1)?'개별 일정 '+videos.map(clock).join(' / '):''].filter(Boolean).join(' · ');
   return [i+1,!k&&!videoOnly&&r.provisional?'확인':clock(time),'<b>'+esc(studentName(r))+'</b>',esc(label),...days.map((d,n)=>{
    if(k)return cell(d,d===day?x.complete?'보강 완료':'예약':dash);
    const record=columns[n].get(x.key);
    return cell(d,!record?dash:record.state?mark(record.state):closedForLesson(r.sub,d)?'휴원':'')
   })]
  });
  const count=s=>regular.filter(x=>x.state===s).length;
  const totals=[['수업',items.length],['출석',count('p')],['결석',count('x')+count('o')+count('n')],['미확인',regular.filter(x=>!x.state&&!closedForLesson(x.r.sub,day)).length],['보강',extras.length]];
  const head='<div class="printNumbers">'+totals.map(([k,n])=>'<div>'+k+' <b>'+n+'</b>건</div>').join('')+'</div>';
  const body=lines.length?table(['순번','시간','학생','과목 · 수업',...days.map(d=>cell(d,+d.slice(8)+'일'))],lines,'roll'):'<p>이날 등록된 수업이 없습니다.</p>';
  const wait=pending().filter(a=>allowSubject(a.r.sub)&&selected(a.r));
  const tickets=wait.map(({r,d})=>{
   const k=booking(r,d);
   return [esc(studentName(r)),esc(subjects[r.sub]),d+' '+(r.provisional?'시간 확인':clock(at(r,d))),k?k.date+' '+clock(k.start):'미예약']
  });
  return head+body+'<div class="printKey">○ 출석　 × 결석　 ⊗ 보강 완료　 ⊘ 보강 없음　 – 수업 없음　 빈칸은 출결 미입력</div>'+
   (tickets.length?table(['학생','과목','결석일 · 시간','보강 예약'],tickets,'makeups','보강 전광판 <small>전체 기간 · '+tickets.length+'건</small>'):
    '<p class="printFoot">보강 전광판　남은 보강이 없습니다.</p>')
 }
 function weekSheet(){
  const sections=[...document.querySelectorAll('#area .monthgrid section')];
  return sections.map(section=>{
   const title=str(section.querySelector('h2')).slice(0,3);
   const cols=[...section.querySelectorAll('.mrow.head>*')].map(n=>esc(str(n)));
   const rows=[...section.querySelectorAll('.mrow:not(.head)')].map(row=>[...row.children].map(n=>n.innerHTML));
   return table(cols,rows,'weekTable',esc(title)+' <small>'+rows.length+'건</small>')
  }).join('')||'<p>등록된 수업이 없습니다.</p>'
 }
 function monthlySheet(){
  if(!$('#lessonAudit').hidden){
   return html($('.laIntro'))+html($('.laWarn'))+html($('#lessonAudit table'))+html($('.laEmpty'))+
    '<p class="printFoot">학생별 기준일을 적용한 시간표입니다. 누적은 해당 연도의 비교 가능한 기간만 합산합니다.</p>'
  }
  if($('#area .monthgrid'))return weekSheet();
  if($('#area .mcPeople')){
   const rows=[...document.querySelectorAll('#area .mcPeople button')].map((b,i)=>[i+1,esc(str(b.querySelector('b'))),esc(str(b.querySelector('small')))]);
   return rows.length?table(['순번','학생','과목 · 시간표'],rows,'people'):'<p>해당하는 학생이 없습니다.</p>'
  }
  if($('#area .personal'))return html($('#area .personal'));
  const grid=$('#area .mcGrid');
  return html($('#area .mcProgress'))+html($('#area .mcPaper>.mcTip'))+html(grid)+html($('#area .mcUnit'))
 }
 // Split only the paper copy. Long names and starts with minutes use the full
 // cell width. Cap each part of a crowded hour so the time follows its names.
 function layoutWeek(sheet){
  const table=sheet.querySelector('.wkTable');
  const rows=[...table.tBodies[0].rows];
  const weekend=table.classList.contains('wkWeekend');
  const half=weekend?4:5,linesPerPart=18;
  let period='';
  for(const row of rows){
   const hour=row.cells[0];
   period=hour.querySelector('small')?.textContent||period;
   const groups=[...row.querySelectorAll('.wkNames')].map(cell=>{
    let units=0;
    const parts=[[]];
    for(const name of [...cell.children]){
     const length=Array.from(name.textContent).length;
     const wide=name.classList.contains('wkExact')||length>half;
     if(wide){
      name.classList.add('wkWide');
      units+=units%2
     }
     const cost=wide?2*Math.ceil(length/(half*2-1)):1;
     if(units+cost>2*linesPerPart&&units){parts.push([]);units=0}
     parts.at(-1).push(name);
     units+=cost;
     if(units>6||(rows.length>=7&&units>4))table.classList.add('wkPacked')
    }
    return parts
   });
   const count=Math.max(0,...groups.map(parts=>parts.length));
   if(count<2)continue;
   const template=row.cloneNode(true);
   for(const cell of template.querySelectorAll('.wkNames'))cell.replaceChildren();
   const label=template.cells[0];
   if(period&&!label.querySelector('small')){
    const ampm=document.createElement('small');ampm.textContent=period;label.prepend(ampm)
   }
   const more=document.createElement('small');more.textContent='계속';label.append(more);
   const next=row.nextSibling;
   for(let part=0;part<count;part++){
    const line=part===0?row:template.cloneNode(true);
    line.querySelectorAll('.wkNames').forEach((cell,i)=>cell.replaceChildren(...(groups[i][part]||[])));
    if(part)row.parentNode.insertBefore(line,next)
   }
  }
 }
 function clear(){
  $('#bookSheet')?.remove();document.body.classList.remove('printingBook','printParent')
 }
 function prepare(){
  clear();
  if(!account||$('main').hidden)return;
  if(modal.open&&$('#lessonParent')){document.body.classList.add('lessonPrinting','printParent');return}
  if(modal.open||$('#alertPopup').open)return;
  const audit=monthly&&!$('#lessonAudit').hidden;
  const scope=selectedSub===-1?'전체 과목':subjects[selectedSub];
  const student=monthly&&!audit?str($('#area .mcStudent h2')):'';
  const course=$('#area .mcSubjects [aria-pressed=true]');
  const subject=course?[...course.childNodes].map(str).join(' · '):'';
  const title=weeklyMode?scope+' 주간 시간표':!monthly?'하루 출석부':audit?'수업 횟수 점검':student?student+' · 수업 달력':monthCalendar.printLabel();
  const when=day.slice(0,4)+'년 '+ +day.slice(5,7)+'월'+(monthly?'':' '+ +day.slice(8)+'일 ('+week[wd(day)]+')');
  const meta=weeklyMode?str($('#area .wkHeading span')):audit?str($('.laHead span')):when+'　·　'+(student&&subject&&!monthCalendar.snapshot().combined?subject:scope);
  const sheet=document.createElement('section');
  sheet.id='bookSheet';
  sheet.className=weeklyMode?'wkPaper':!monthly?'daySheet':audit?'auditSheet':$('#area .mcGrid,#area .personal')?'gridSheet':'listSheet';
  sheet.innerHTML='<div class="printHeading"><div><div class="printSchool">'+(demo?'예시 연습 · ':'')+esc(account.school)+'</div><h1>'+esc(title)+'</h1></div><div>'+esc(meta)+'</div></div>'+
   (weeklyMode?$('#area .wkTable').outerHTML+$('#area .wkNote').outerHTML:monthly?monthlySheet():dailySheet());
  if(weeklyMode)layoutWeek(sheet);
  for(const e of sheet.querySelectorAll('[id]'))e.removeAttribute('id');
  for(const b of sheet.querySelectorAll('button')){
   const span=document.createElement('span');span.className=b.className;span.innerHTML=b.innerHTML;b.replaceWith(span)
  }
  sheet.setAttribute('inert','');document.body.appendChild(sheet);document.body.classList.add('printingBook')
 }
 window.addEventListener('beforeprint',prepare);
 window.addEventListener('afterprint',()=>{
  if(document.body.classList.contains('printParent'))document.body.classList.remove('lessonPrinting');
  clear()
 })
})();
