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
    k?'보강'+(k.split?' '+k.length+'분':'')+' · '+md(k.from)+' 결석분':videoOnly?'개별 일정':r.provisional?'시간 확인':duration(r)+'분',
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
   const k=booking(r,d),parts=typeof splitStatus==='function'&&splitStatus(r,d);
   return [esc(studentName(r)),esc(subjects[r.sub]),d+' '+(r.provisional?'시간 확인':clock(at(r,d))),parts?'남은 '+parts.left+'분 · '+parts.parts.map(p=>p.date+' '+clock(p.start)+' '+p.length+'분 '+(p.split.done?'완료':'예약')).join(' / '):k?k.date+' '+clock(k.start):'미예약']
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
 // Split only the print copy. Keep weekdays together where possible and
 // repeat both header rows if more rooms than fit legibly on landscape A4.
 function weekPanels(table){
  const days=[...table.tHead.rows[0].cells].slice(1);
  const limit=15,total=days.reduce((sum,d)=>sum+d.colSpan,0);
  if(total<=limit)return [table];
  const plan=[];
  let offset=0,label=0;
  for(const day of days){
   let left=day.colSpan;
   while(left){
    const count=Math.min(left,limit);
    let panel=plan.at(-1);
    if(!panel||panel.size+count>limit){
     panel={offset,size:0,days:[]};plan.push(panel)
    }
    panel.days.push({day,label,count});
    if(day.rowSpan===1)label+=count;
    offset+=count;left-=count;panel.size+=count
   }
  }
  const rooms=table.tHead.rows[1]?.cells;
  const panels=plan.map(({offset,size,days})=>{
   const part=table.cloneNode(false),head=part.createTHead(),top=head.insertRow(),labels=head.insertRow();
   part.style.setProperty('--columns',size);
   top.append(table.tHead.rows[0].cells[0].cloneNode(true));
   for(const {day,label,count} of days){
    const title=day.cloneNode(true);title.colSpan=count;top.append(title);
    if(day.rowSpan===1)for(let i=0;i<count;i++)labels.append(rooms[label+i].cloneNode(true))
   }
   if(!labels.cells.length){
    labels.remove();for(const cell of top.cells)cell.rowSpan=1
   }
   for(const body of table.tBodies){
    const copy=body.cloneNode(false),row=copy.insertRow(),cells=body.rows[0].cells;
    if(body.classList.contains('wkHour')){
     row.append(cells[0].cloneNode(true));
     for(let i=1;i<=size;i++)row.append(cells[offset+i].cloneNode(true))
    }else{
     const empty=cells[0].cloneNode(true);empty.colSpan=size+1;row.append(empty)
    }
    part.append(copy)
   }
   return part
  });
  table.replaceWith(...panels);
  return panels
 }
 function layoutWeek(sheet){
  for(const table of weekPanels(sheet.querySelector('.wkTable'))){
   const width=Number(table.style.getPropertyValue('--columns'));
   const capacity=Math.max(3,Math.floor((257/width-3)/4.25));
   if(width>11)table.classList.add('wkNarrow');
   let total=0;
   for(const hour of table.querySelectorAll('tbody.wkHour')){
    const cells=[...hour.rows[0].cells],time=cells.shift();
    const columns=cells.map(cell=>{
     const chunks=[{nodes:[],lines:0}];
     for(const name of cell.firstElementChild.children){
      const cost=Math.ceil(Array.from(name.textContent).length/capacity);
      let chunk=chunks.at(-1);
      if(chunk.lines&&chunk.lines+cost>18){
       chunk={nodes:[],lines:0};chunks.push(chunk)
      }
      chunk.nodes.push(name);chunk.lines+=cost
     }
     return chunks
    });
    const count=Math.max(...columns.map(c=>c.length));
    for(let i=0;i<count;i++){
     total+=Math.max(1,...columns.map(c=>c[i]?.lines||0));
     if(count===1)continue;
     const block=hour.cloneNode(false),row=block.insertRow(),label=time.cloneNode(true);
     if(i){
      const more=document.createElement('small');more.textContent='계속';label.append(more)
     }
     row.append(label);
     cells.forEach((cell,j)=>{
      const copy=cell.cloneNode(false),list=cell.firstElementChild.cloneNode(false);
      list.append(...(columns[j][i]?.nodes||[]));copy.append(list);row.append(copy)
     });
     hour.before(block)
    }
    if(count>1)hour.remove()
   }
   const rows=table.tBodies.length;
   if(total>=20||rows>10)table.classList.add('wkPacked');
   const height=Math.min(28,Math.max(6,(140-5*Math.max(0,total-rows))/rows));
   table.style.setProperty('--slot',height.toFixed(2)+'mm')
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
