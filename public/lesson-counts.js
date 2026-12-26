'use strict';

// Evaluate each weekday inside this billing period, even when the next
// occurrence after the last lesson belongs to another period.
function periodSchedule(rows,from,to){
 let last='';
 const actual=[];
 for(const r of rows){
  if(r.once||r.camp||r.withdrawn||r.start>to||r.end&&r.end<=from)continue;
  const cutoff=r.end&&r.end<=to?shift(r.end,-1):to;
  const d=shift(cutoff,-((wd(cutoff)-r.w+7)%7));
  if(d<from||!valid(r,d))continue;
  if(d>last)last=d;
  actual.push({r,d})
 }
 // Keep the schedule in force for the final regular lesson. A later
 // cancellation, time change, or new weekday cannot rewrite this period.
 return actual.filter(({r})=>!r.end||r.end>to||r.end>nextDay(last,r.w))
}
function lessonPeriods(year,countDay){
 const boundary=(y,m)=>{
  const start=new Date(Date.UTC(y,m,1)),last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
  start.setUTCDate(Math.min(countDay,last));return ymd(start)
 };
 const firstDay=year+'-01-01',lastDay=year+'-12-31',out=[];
 for(let m=-1;m<12;m++){
  const start=boundary(year,m),end=shift(boundary(year,m+1),-1);
  if(end<firstDay||start>lastDay)continue;
  out.push({from:start<firstDay?firstDay:start,to:end>lastDay?lastDay:end,partial:start<firstDay||end>lastDay})
 }
 return out
}
function lessonCounts(year,countDay,records,reservations,closures,batch){
 const regular=records.filter(r=>!r.camp&&!r.once&&!r.withdrawn),byId=new Map(regular.map(r=>[r.id,r]));
 const holiday=batch?.holiday||(d=>[...new Set(closures.filter(c=>c.start<=d&&c.end>=d).map(c=>c.label))]);
 // Individual dates stay visible. A split closure can restore at most one
 // scheduled lesson, on the final session, even across billing periods.
 const splitEnd=new Map();
 for(const k of reservations)if(k.split){
  const key=k.id+'/'+k.from,previous=splitEnd.get(key);
  if(!previous||previous<k.date)splitEnd.set(key,k.date)
 }
 const extraByDate=new Map();
 for(const k of reservations){
  if(!k.date.startsWith(year+'-')||!byId.has(k.id))continue;
  if(!extraByDate.has(k.date))extraByDate.set(k.date,[]);
  extraByDate.get(k.date).push(k)
 }
 let total=0,baseTotal=0,comparableTotal=0,comparisonCount=0,workedPeriods=0;
 // Batch callers share the same rules and only evaluate comparable periods through the selected date.
 const periods=(batch?.periods||lessonPeriods(year,countDay)).map(p=>{
  let last=null,scheduled=0;
  const days=[];
  for(let d=p.from;d<=p.to;d=batch?batch.tomorrow.get(d):shift(d,1)){
   const regularDay=batch?batch.scheduled.has(d):regular.some(r=>valid(r,d)&&(typeof temporaryLesson!=='function'||temporaryLesson(r,d)?.mode!=='skip')),closed=holiday(d);
   if(regularDay)last=d;
   let count=regularDay&&!closed.length?1:0;
   const extras=extraByDate.get(d)||[];
   // Personal absences are already covered by their original regular lesson in the schedule.
   // Only a booked replacement for an academy closure restores a removed regular lesson.
   if(!closed.length)count+=new Set(extras.filter(k=>(!k.split||k.split.done&&byId.get(k.id).marks?.[k.from]==='o'&&splitEnd.get(k.id+'/'+k.from)===d)&&k.from.startsWith(year+'-')&&valid(byId.get(k.id),k.from)&&holiday(k.from).length).map(k=>k.from)).size;
   scheduled+=count;
   if(!batch)days.push({d,regular:regularDay,closed:regularDay?closed:[],makeups:extras.length})
  }
  const weekly=last?new Set(periodSchedule(regular,p.from,p.to).map(({r})=>r.w)).size:0;
  const base=p.partial||!last?null:weekly*4;
  total+=scheduled;
  if(base!==null){baseTotal+=base;comparableTotal+=scheduled;comparisonCount++}
  if(last)workedPeriods++;
  return {...p,days,scheduled,base,weekly,active:!!last,cumulative:comparisonCount?comparableTotal-baseTotal:null}
 });
 return {periods,total,baseTotal,comparableTotal,comparisonCount,workedPeriods}
}
const lessonSigned=n=>n===null?'—':n===0?'0회':(n>0?'+':'−')+Math.abs(n)+'회';
const lessonRange=p=>+p.from.slice(5,7)+'월 '+ +p.from.slice(8)+'일~'+ +p.to.slice(5,7)+'월 '+ +p.to.slice(8)+'일';
function lessonCountDayField(n){
 return '<label for="lessonCountDay">매달 며칠부터 수업 횟수를 세나요?</label><select id="lessonCountDay">'+Array.from({length:31},(_,i)=>'<option value="'+(i+1)+'" '+(n===i+1?'selected':'')+'>매월 '+(i+1)+'일</option>').join('')+'</select><small class="lessonHelp">예를 들어 15일을 고르면 15일부터 다음 달 14일까지를 한 달로 세어요. 선택한 날이 없는 달에는 그달 말일부터 세어요.</small>'
}
function lessonCountYearOptions(year){
 const ys=new Set([+now().slice(0,4)-1,+now().slice(0,4),+now().slice(0,4)+1,+now().slice(0,4)+2,...Object.keys(krHolidaySources).map(Number),year]);
 for(const r of db)if(allowSubject(r.sub)){
  const start=Math.max(1900,+r.start.slice(0,4)),end=Math.min(2200,+(r.end||now()).slice(0,4));
  for(let y=start;y<=end;y++)ys.add(y)
 }
 for(const c of schoolClosures){ys.add(+c.start.slice(0,4));ys.add(+c.end.slice(0,4))}
 return [...ys].sort((a,b)=>b-a).map(y=>'<option value="'+y+'" '+(y===year?'selected':'')+'>'+y+'년</option>').join('')
}
function openLessonCounts(r,d=day,settingsAction){
 if(!r||!allowSubject(r.sub)||r.withdrawn)return;
 const id=r.id,student=registrationKey(r);
 const choose=()=>db.filter(x=>!x.withdrawn&&allowSubject(x.sub)&&registrationKey(x)===student);
 const canEdit=demo||account?.role==='director',canShare=!pcEdition()&&!demo&&account?.role==='director';
 let year=+d.slice(0,4),focusDate=d,periodIndex=-1,sub=r.sub;
 show(esc(r.name)+' · 수업 횟수 확인','<div class="lc" id="lessonReport"></div>');
 const output=$('#lessonReport');
 function draw(){
  const roster=choose(),subs=[...new Set(roster.map(x=>x.sub))].sort((a,b)=>a-b);
  const course=roster.filter(x=>x.sub===sub),ids=new Set(course.map(x=>x.id));
  const regular=course.filter(x=>!x.once&&!x.camp);
  const active=regular.find(x=>x.start<=focusDate&&(!x.end||x.end>focusDate))||regular[0]||course[0];
  if(!active)return;
  const countDay=active.countDay||1;
  const {periods,total,baseTotal,comparableTotal,comparisonCount}=lessonCounts(year,countDay,course,bookings.filter(k=>ids.has(k.id)),effectiveLessonClosures(year,sub,schoolClosures,schoolHolidayOpenDays));
  if(periodIndex<0)periodIndex=Math.max(0,periods.findIndex(p=>p.from<=focusDate&&focusDate<=p.to));
  const p=periods[periodIndex],diff=comparableTotal-baseTotal;
  const columns=periods.map((x,i)=>'<tr class="'+(i===periodIndex?'lc-current':'')+'"><th scope="row"><button type="button" data-lcp="'+i+'" aria-pressed="'+(i===periodIndex)+'">'+lessonRange(x)+(x.partial?'<small>일부 기간</small>':'')+'</button></th><td>'+(x.base??'—')+'</td><td>'+x.scheduled+'</td><td>'+lessonSigned(x.base===null?null:x.scheduled-x.base)+'</td><td>'+lessonSigned(x.cumulative)+'</td></tr>').join('');
  const hasPublished=publishedHolidays(year).length>0;
  const holidayMessage=lessonHolidayStatus(year);
  const status=p.base===null?(p.partial?'연도 경계의 일부 기간':p.active?'기준 비교 없음':'정규 수업 없음'):(p.scheduled>=p.base?'기준 충족 예정':'기준보다 '+(p.base-p.scheduled)+'회 적음');
  const parent='<section id="lessonParent" class="lc-parent"><div class="lc-overline">'+esc(account?.school||'우리 학원')+' · 학부모용 달력</div><h3>'+esc(r.name)+' · '+subjects[sub]+' 수업 달력</h3><p><strong>'+year+'년 '+lessonRange(p)+'</strong> · 예정 수업 '+p.scheduled+'회'+(p.base===null?' · '+status:' / 기준 '+p.base+'회')+'</p><div class="lc-legend"><span>● 정규 수업</span><span>× 휴원</span><span>＋ 보강 일정</span></div>'+lessonCalendar(p.days)+'<p class="lessonHelp">등록된 시간표 기준이며 실제 출석 횟수와 다를 수 있어요.'+(hasPublished?'':' 이 연도의 공휴일 자동 자료는 아직 반영되지 않았어요.')+'</p></section>';
  output.innerHTML='<div class="lc-toolbar"><label for="lessonYear">조회 연도<select id="lessonYear">'+lessonCountYearOptions(year)+'</select></label><div class="lc-tools">'+(settingsAction?'<button type="button" class="outline" id="lessonStudentSettings">학생 설정</button>':'')+(canEdit?'<button type="button" class="outline" id="lessonChangeDay">기준일 변경</button>':'')+'</div></div><p class="lessonHelp">매월 '+countDay+'일부터 · 한 달 수업 기준은 주 수업 횟수 × 4주</p><nav class="lc-tabs" aria-label="수강 과목">'+subs.map(s=>'<button type="button" data-lcs="'+s+'" aria-pressed="'+(s===sub)+'">'+subjects[s]+'</button>').join('')+'</nav><div class="lc-totals"><div><small>'+year+'년 예정 수업</small><strong>'+total+'회</strong></div><div><small>같은 해 기준 비교</small><strong>'+(comparisonCount?comparableTotal+' / '+baseTotal+'회':'—')+'</strong></div><div><small>같은 해 누적 차이</small><strong>'+lessonSigned(comparisonCount?diff:null)+'</strong></div></div>'+(countDay>1?'<p class="lessonHelp">연도 경계에서 잘린 일부 기간은 그해 날짜만 보여주며 기준 비교와 누적 차이에서는 제외해요.</p>':'')+(holidayMessage?'<p class="lessonHelp">'+holidayMessage+(hasPublished?'':' 등록된 방학·휴원일만 제외했어요.')+'</p>':'')+'<label class="lc-period" for="lessonPeriod">달력에서 볼 기간<select id="lessonPeriod">'+periods.map((x,i)=>'<option value="'+i+'" '+(i===periodIndex?'selected':'')+'>'+lessonRange(x)+(x.partial?' · 일부 기간':'')+'</option>').join('')+'</select></label>'+parent+'<div class="lc-tools">'+(canShare?'<button type="button" class="outline" id="issueParentShare">'+year+'년 달력 링크 만들기</button><button type="button" class="outline" id="manageParentShares">공유 링크 관리</button>':'')+'<button type="button" class="outline" id="lessonPrint">달력 인쇄 · PDF</button><button type="button" class="outline" id="lessonCopy">학부모 안내 복사</button></div>'+(canShare?'<section class="parentSharePanel" id="parentSharePanel" aria-live="polite" hidden></section>':'')+'<h3 class="lc-table-title">기간별 수업 횟수</h3><div class="lc-table"><table aria-label="기간별 수업 횟수"><thead><tr><th scope="col">수업 기간</th><th scope="col">기준</th><th scope="col">예정</th><th scope="col">차이</th><th scope="col">누적</th></tr></thead><tbody>'+columns+'</tbody></table></div><p class="lessonHelp">표의 기간을 눌러도 달력이 바뀌어요. 수업 요일이 바뀐 기간의 기준은 마지막 정규 수업 주간을 따릅니다.</p>';
  $('#lessonPeriod').onchange=e=>{periodIndex=+e.target.value;focusDate=periods[periodIndex].from;draw();$('#lessonPeriod').focus()};
  $('#lessonYear').onchange=e=>{year=+e.target.value;focusDate=year+d.slice(4);if(!Number.isFinite(Date.parse(focusDate))||ymd(date(focusDate))!==focusDate)focusDate=year+'-02-28';periodIndex=-1;draw();syncHolidays();$('#lessonYear').focus()};
  output.querySelectorAll('[data-lcs]').forEach(b=>b.onclick=()=>{if(sub!==+b.dataset.lcs){sub=+b.dataset.lcs;periodIndex=-1}draw();output.querySelector('[data-lcs="'+sub+'"]').focus()});
  output.querySelectorAll('[data-lcp]').forEach(b=>b.onclick=()=>{periodIndex=+b.dataset.lcp;focusDate=periods[periodIndex].from;draw();output.querySelector('[data-lcp="'+periodIndex+'"]').focus()});
  if(settingsAction)$('#lessonStudentSettings').onclick=settingsAction;
  if(canShare)bindParentShare(id,year,choose());
  if(canEdit)$('#lessonChangeDay').onclick=()=>editLessonCountDay(db.find(x=>x.id===active.id),focusDate,settingsAction);
  $('#lessonPrint').onclick=()=>{document.body.classList.add('lessonPrinting');try{window.print()}finally{document.body.classList.remove('lessonPrinting')}};
  $('#lessonCopy').onclick=async()=>{
   const text=(account?.school||'우리 학원')+' '+subjects[sub]+' 수업 일정 안내\n'+year+'년 '+lessonRange(p)+' 예정 수업 '+p.scheduled+'회'+(p.base!==null?' / 한 달 기준 '+p.base+'회':' (일부 기간 또는 비교 기준 없음)')+'입니다.\n'+(comparisonCount?year+'년 기준 비교 기간은 합계 '+comparableTotal+'회 예정이며, 기준은 '+baseTotal+'회입니다.\n':'')+(hasPublished?'휴원으로 정한 공휴일과 학원 휴원일을 제외한 시간표 기준입니다.':'등록된 학원 휴원일을 제외한 시간표 기준입니다. 이 연도의 공휴일 자동 자료는 아직 반영되지 않았습니다.');
   try{await navigator.clipboard.writeText(text);$('#lessonCopy').textContent='안내 문구 복사 완료'}catch{error('복사 권한을 확인하거나 달력 인쇄 기능을 사용해 주세요.')}
  }
 }
 function syncHolidays(){
  const selected=year,pending=loadOfficialHolidays(selected);
  if(pending)pending.then(()=>{if(modal.open&&output.isConnected&&year===selected&&!saving)draw()})
 }
 draw();syncHolidays()
}
function bindParentShare(id,year,roster){
 const panel=$('#parentSharePanel'),issue=$('#issueParentShare'),manage=$('#manageParentShares');
 let request=0;
 const begin=()=>{panel.hidden=false;return ++request};
 const alive=n=>n===request&&panel.isConnected;
 issue.onclick=()=>{
  begin();
  const regular=roster.filter(r=>!r.camp&&!r.once&&r.start<=year+'-12-31'&&(!r.end||r.end>year+'-01-01'));
  const days=weekOrder.filter(w=>regular.some(r=>r.w===w)).map(w=>week[w]).join(' · ');
  panel.innerHTML='<p><b>'+year+'년 전체 수업 달력</b> · 1월~12월</p><p>연중 등록된 정규 요일 <b>'+(days||'없음')+'</b><br>요일이 다르면 발급 전에 학생별 시간표를 확인해 주세요.</p><p>학부모님께 수업일·휴원일·보강일만 보여줘요. 발급 당시 일정이 공유되므로 일정이 바뀌면 새로 발급해 주세요. 같은 학생·연도의 이전 링크는 새로 발급하면 꺼져요.</p><button type="button" class="primary" id="confirmParentShare">링크 발급</button>';
  const confirm=$('#confirmParentShare');
  confirm.onclick=async()=>{
   const run=begin();confirm.disabled=true;
   try{
    const result=await rpc('parentShareIssue',{id,year});
    calendarCheck.refresh(true);
    if(!alive(run))return;
    const value=new URL('/parent-calendar',location.origin);value.hash=result.token;
    const expires=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'}).format(result.expires);
    panel.innerHTML='<p><b>학부모용 링크가 만들어졌어요.</b> 카톡에 링크만 붙여넣으면 돼요.</p><input readonly id="parentShareUrl" aria-label="학부모용 연간 달력 주소"><div class="lc-tools"><button type="button" class="outline" id="copyParentShare">링크 복사</button><button type="button" class="outline" id="viewParentShare">달력 열기</button></div><small id="parentShareCopyStatus">열람 종료 예정 · '+esc(expires)+'</small>';
    const url=$('#parentShareUrl');url.value=value.href;
    $('#copyParentShare').onclick=async()=>{
     const status=$('#parentShareCopyStatus');
     try{await navigator.clipboard.writeText(value.href);status.textContent='복사했어요. 카톡에 붙여넣어 보내세요.'}catch{url.focus();url.select();status.textContent='선택된 주소를 복사해 주세요.'}
    };
    $('#viewParentShare').onclick=()=>{
     if(!matchMedia('(pointer:coarse), (max-width:800px)').matches)return window.open(value.href,'_blank','noopener,noreferrer');
     try{sessionStorage.setItem('calendarFromBook',String(Date.now()))}catch{}
     location.assign(value.href)
    }
   }catch(e){if(alive(run))panel.textContent=e.message}
  }
 };
 manage.onclick=async()=>{
  const run=begin();panel.textContent='공유 링크를 불러오고 있어요.';
  try{
   const {links}=await rpc('parentShareList',{check:true});
   if(!alive(run))return;
   panel.innerHTML='<p><b>발급한 학부모 링크</b></p>'+(links.length?'<ul>'+links.map(x=>'<li><span>'+esc(x.label)+' · '+x.year+'년'+(x.status&&x.status!=='same'?'<small class="ccWarn">'+esc(calendarCheck.shareNotice(x.status))+'</small>':'')+'</span><button type="button" class="outline" data-parent-revoke="'+esc(x.id)+'">링크 끄기</button></li>').join('')+'</ul>':'<p>열려 있는 공유 링크가 없어요.</p>');
   panel.querySelectorAll('[data-parent-revoke]').forEach(button=>button.onclick=()=>{
    const linkId=button.dataset.parentRevoke;
    const row=button.closest('li');row.lastElementChild.remove();const confirm=document.createElement('button');
    confirm.type='button';confirm.className='danger';confirm.textContent='이 링크 끄기 확인';row.append(confirm);
    confirm.onclick=async()=>{
     confirm.disabled=true;
     try{await rpc('parentShareRevoke',{id:linkId});calendarCheck.refresh(true);if(alive(run))manage.onclick()}
     catch(e){if(alive(run)){confirm.disabled=false;error(e.message)}}
    }
   })
  }catch(e){if(alive(run))panel.textContent=e.message}
 }
}
function lessonCalendar(days){
 const months=new Map();
 for(const item of days){const m=item.d.slice(0,7);if(!months.has(m))months.set(m,[]);months.get(m).push(item)}
 return '<div class="lc-calendars">'+[...months].map(([m,items])=>{
  const first=items[0].d,skip=(wd(first)+6)%7;
  return '<div class="lc-month"><h4>'+ +m.slice(5,7)+'월</h4><div class="lc-grid">'+[...'월화수목금토일'].map(w=>'<b>'+w+'</b>').join('')+'<i aria-hidden="true"></i>'.repeat(skip)+items.map(({d,regular,closed,makeups})=>{
   const label=[closed.length?'휴원 · '+closed.join(', '):regular?'정규 수업':'',makeups?'보강 '+makeups+'회':''].filter(Boolean).join(' · ');
   return '<span class="lc-date '+(closed.length?'lc-closed':regular?'lc-regular':'')+'" title="'+esc(label)+'" aria-label="'+esc(md(d)+' '+label)+'"><b>'+ +d.slice(8)+'</b>'+(closed.length?'<small>휴원</small>':regular?'<small>수업</small>':'')+(makeups?'<small class="lc-makeup">＋보강</small>':'')+'</span>'
  }).join('')+'</div></div>'
 }).join('')+'</div>'
}
function editLessonCountDay(r,d,back){
 if(!r||(!demo&&account?.role!=='director'))return;
 show(esc(subjects[r.sub])+' · 수업 횟수 기준일','<p>선택한 과목에만 적용됩니다.</p>'+lessonCountDayField(r.countDay||1)+'<button type="button" class="outline" id="lessonBack">돌아가기</button>',async()=>{
  const n=+$('#lessonCountDay').value;
  if(!Number.isInteger(n)||n<1||n>31)return error('1일부터 31일 사이에서 선택해 주세요.');
  if(demo){
   const key=registrationKey(r);
   commit(()=>db.filter(x=>!x.camp&&x.sub===r.sub&&registrationKey(x)===key).forEach(x=>x.countDay=n),'수업 횟수 기준일을 저장했어요.');
   const current=db.find(x=>x.id===r.id);
   if(current?.countDay===n)openLessonCounts(current,d,back);
   return
  }
  if(!online||saving)return error('연결이 확인된 뒤 다시 시도해 주세요.');
  cycle++;lockBook(true);
  try{
   receive(await rpc('student',{id:r.id,rev:account.rev,change:{kind:'countDay',day:n}}));historyList=[];
   render();openLessonCounts(db.find(x=>x.id===r.id),d,back);toast('수업 횟수 기준일을 저장했어요.')
  }catch(e){if(!accountError(e)){if(e.status===409){try{receive(await rpc('read'));render()}catch(err){if(accountError(err))return}}error(e.message)}}
  finally{lockBook(false)}
 },'기준일 저장');
 $('#lessonBack').onclick=()=>openLessonCounts(db.find(x=>x.id===r.id),d,back)
}
function openLessonClosures(year){
 if(!demo&&!account)return;
 const director=demo||account.role==='director',canChange=c=>director?c.sub===undefined:c.sub!==undefined&&allowSubject(c.sub);
 const list=schoolClosures.map((c,i)=>({...c,i})).filter(c=>c.start<=year+'-12-31'&&c.end>=year+'-01-01').sort((a,b)=>a.start.localeCompare(b.start));
 const y=year===+now().slice(0,4)?now():year+'-01-01',holidays=publishedHolidays(year);
 const exceptions=new Set(schoolHolidayOpenDays);
 const source=krHolidaySources[year]||'https://www.data.go.kr/data/15012690/openapi.do',holidayMessage=lessonHolidayStatus(year);
 const holidayMarkup=holidays.length?'<div class="holidayChecks">'+holidays.map(h=>{
  const existing=list.filter(c=>c.start<=h.start&&h.start<=c.end);
  const checked=!exceptions.has(h.start);
  return '<label class="holidayLine"><input type="checkbox" data-holiday="'+h.start+'" '+(checked?'checked ':'')+(director?'':'disabled ')+
   '><span><b>'+esc(h.label)+'</b><small>'+md(h.start)+(checked?' · 휴원':' · 수업')+'</small>'+
   (existing.length?'<small>별도 일정 · '+existing.map(c=>esc((c.sub===undefined?'학원 전체':subjects[c.sub])+' '+c.label)).join(', ')+'</small>':'')+'</span></label>'
 }).join('')+'</div>'+(director?'<button type="button" class="outline" id="saveHolidays" disabled>공휴일 설정 저장</button>':'')+
 '<p class="lessonHelp"><a href="'+source+'" target="_blank" rel="noopener noreferrer">출처 · '+(krHolidaySources[year]?'우주항공청 월력요항':'한국천문연구원 공휴일 정보')+'</a></p>':'';
 const holidaysSection='<section class="closureSection"><h3>'+year+'년 공휴일</h3><p>'+(director?'기본으로 모두 체크되어 있어요. 학원에서 수업하는 날만 체크를 빼고 저장해 주세요. 날짜에 별도 휴원 일정이 있으면 그 일정은 그대로 적용돼요.':'공휴일 휴원은 원장님이 설정해요. 아래에서 학원 전체 설정을 확인할 수 있어요.')+'</p>'+(holidayMessage?'<p class="lessonHelp" aria-live="polite" id="holidayLoadStatus">'+holidayMessage+'</p>':'')+holidayMarkup+'</section>';
 const scope=director?'<p class="lessonHelp">원장님이 입력한 방학과 휴원일은 전체 과목에 적용돼요.</p>':
 '<label for="closureSubject">휴원할 과목</label><select id="closureSubject">'+subjects.map((name,sub)=>allowSubject(sub)?'<option value="'+sub+'" '+(sub===selectedSub?'selected':'')+'>'+name+'</option>':'').join('')+'</select><p class="lessonHelp">선생님이 입력한 일정은 선택한 담당 과목에만 적용돼요.</p>';
 const manualSection='<section class="closureSection"><h3>학원 방학 · 별도 휴원일</h3>'+
 (list.length?list.map(c=>'<div class="lc-closure"><span><b>'+esc(c.label)+'</b><br>'+c.start+' ~ '+c.end+' · '+(c.sub===undefined?'학원 전체':subjects[c.sub])+'</span>'+
 (canChange(c)?'<button type="button" class="outline" data-lcdelete="'+c.i+'">삭제</button>':'')+'</div>').join(''):'<p class="lessonHelp">등록된 방학이나 별도 휴원일이 없어요.</p>')+
 scope+'<label for="closureLabel">휴원 이름</label><input id="closureLabel" maxlength="60" placeholder="예) 여름방학" required><div class="allocationInputs"><label>첫날<input id="closureFrom" type="date" required min="1900-01-01" max="2200-12-31" value="'+y+'"></label><label>마지막 날<input id="closureTo" type="date" min="1900-01-01" max="2200-12-31"></label></div><p class="lessonHelp">하루만 쉬면 마지막 날을 비워두세요.</p></section>';
 function boxes(){return [...modal.querySelectorAll('[data-holiday]')]}
 function dirty(){return director&&boxes().some(b=>b.checked===exceptions.has(b.dataset.holiday))}
 show('휴원일 관리','<div class="lc"><label for="closuresYear">연도<select id="closuresYear">'+lessonCountYearOptions(year)+'</select></label><p class="lessonHelp">수업 횟수와 학부모용 달력에 반영돼요. 기존 출결 기록은 바뀌지 않아요.</p>'+holidaysSection+manualSection+'</div>',async()=>{
  if(dirty())return error('공휴일 설정을 먼저 저장해 주세요.');
  const label=$('#closureLabel').value.trim(),start=$('#closureFrom').value,end=$('#closureTo').value||start;
  const sub=director?undefined:Number($('#closureSubject').value);
  if(!label||!start||end<start||(!director&&(!Number.isInteger(sub)||!allowSubject(sub))))return error('휴원 이름, 날짜와 과목을 확인해 주세요.');
  if(schoolClosures.some(c=>c.start===start&&c.end===end&&c.label===label&&c.sub===sub))return error('이미 등록한 휴원일이에요.');
  const added={start,end,label,...(director?{}:{sub})};
  const ok=await commit(()=>schoolClosures.push(added),'휴원일을 저장했어요.');
  if(ok||demo)openLessonClosures(+start.slice(0,4))
 },'방학 · 휴원일 추가');
 const marker=$('#closuresYear'),pending=loadOfficialHolidays(year);
 if(pending)pending.then(()=>{
  if(!modal.open||!marker.isConnected||saving)return;
  if(!dirty()&&!$('#closureLabel').value&&$('#closureFrom').value===y&&!$('#closureTo').value&&document.activeElement!==$('#closureSubject'))openLessonClosures(year);
  else if($('#holidayLoadStatus'))$('#holidayLoadStatus').textContent='공휴일 확인이 끝났어요. 입력을 마친 뒤 이 화면을 다시 열어 확인해 주세요.'
 });
 $('#closuresYear').onchange=e=>{
  if(dirty()){e.target.value=String(year);return error('공휴일 설정을 먼저 저장해 주세요.')}
  openLessonClosures(+e.target.value)
 };
 if($('#saveHolidays')){
  for(const b of boxes())b.onchange=()=>{
   $('#saveHolidays').disabled=!dirty();
   error('');
   const label=b.closest('label').querySelector('small'),d=b.dataset.holiday;
   label.textContent=md(d)+(b.checked?' · 휴원':' · 수업')
  };
  $('#saveHolidays').onclick=async()=>{
   const shown=new Set(boxes().map(b=>b.dataset.holiday));
   const add=boxes().filter(b=>!b.checked).map(b=>b.dataset.holiday);
   const newDays=[...schoolHolidayOpenDays.filter(d=>!shown.has(d)),...add].sort();
   const ok=await commit(()=>{schoolHolidayOpenDays=newDays},'공휴일 설정을 저장했어요.');
   if(ok||demo)openLessonClosures(year)
  }
 }
 modal.querySelectorAll('[data-lcdelete]').forEach(b=>b.onclick=()=>{
  if(dirty())return error('공휴일 설정을 먼저 저장해 주세요.');
  const i=+b.dataset.lcdelete,c=schoolClosures[i];
  if(!c||!canChange(c))return;
  show('휴원일을 지울까요?','<p>'+esc(c.label)+' · '+c.start+' ~ '+c.end+'</p><button type="button" class="outline" id="lessonBack">돌아가기</button>',async()=>{
   const ok=await commit(()=>schoolClosures.splice(i,1),'휴원일을 삭제했어요.');
   if(ok||demo)openLessonClosures(year)
  },'휴원일 삭제');
  $('#lessonBack').onclick=()=>openLessonClosures(year)
 })
}
