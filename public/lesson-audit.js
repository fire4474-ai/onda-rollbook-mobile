'use strict';
// Read-only, per enrollment and subject. The report and this list share lessonCounts.
// No edits, separate counters or changes to the backup schema are needed.
const lessonAudit=(()=>{
 const names={debt:'누적 부족',period:'이번 기간만 부족',extra:'누적 초과',all:'전체'};
 const panel=$('#lessonAudit'),alert=$('#lessonDebt'),debtNumber=$('#debtNumber'),entry=$('#auditBtn'),home=$('#rollbookHome');
 let opened=false,tab='debt',allAssigned=false,owner='',cached=[],shown=[];
 const number=list=>new Set(list.map(x=>x.key)).size;
 const matches=(r,t)=>t==='debt'?r.balance<0:t==='period'?r.delta<0&&r.balance>=0:t==='extra'?r.balance>0:true;
 function calculate(d){
  const year=Number(d.slice(0,4)),firstDate=year+'-01-01',periods=new Map(),closures=new Map();
  const groups=new Map(),byId=new Map(),tomorrow=new Map(),byWeek=weekOrder.map(()=>[]),result=[];
  for(const r of db){
   if(r.camp||r.once||r.withdrawn||!allowSubject(r.sub))continue;
   const key=registrationKey(r),id=JSON.stringify([key,r.sub]);
   if(!groups.has(id))groups.set(id,{key,sub:r.sub,rows:[],books:[]});
   const group=groups.get(id);
   group.rows.push(r);byId.set(r.id,group)
  }
  if(!groups.size)return result;
  for(const k of bookings){
   const g=byId.get(k.id);
   if(g&&g.sub===k.sub)g.books.push(k)
  }
  for(let dt=firstDate;dt.startsWith(year+'-');){
   byWeek[wd(dt)].push(dt);
   const next=shift(dt,1);
   tomorrow.set(dt,next);dt=next
  }
  const overrides=new Map();
  for(const c of campRows){
   if(c.camp.mode==='keep'||!allowSubject(c.sub))continue;
   for(const dt of c.camp.dates){
    const k=c.sub+'/'+dt;
    if(!overrides.has(k))overrides.set(k,[]);
    overrides.get(k).push(c)
   }
  }
  for(const {key,sub,rows,books} of groups.values()){
   const r=rows.find(row=>row.start<=d&&(!row.end||row.end>d))||rows[0];
   const n=r.countDay||1;
   if(!periods.has(n))periods.set(n,lessonPeriods(year,n).filter(p=>p.from<=d));
   const dates=periods.get(n),target=dates.at(-1);
   if(!target||!rows.some(x=>x.start<=target.to&&(!x.end||x.end>target.from)))continue;
   if(!closures.has(sub)){
    const list=effectiveLessonClosures(year,sub,schoolClosures,schoolHolidayOpenDays),memo=new Map();
    closures.set(sub,dt=>{
     if(!memo.has(dt))memo.set(dt,[...new Set(list.filter(c=>c.start<=dt&&dt<=c.end).map(c=>c.label))]);
     return memo.get(dt)
    })
   }
   const scheduled=new Set();
   for(const row of rows){
    for(const dt of byWeek[row.w]){
     if(dt>target.to)break;
     if(dt<row.start||row.end&&dt>=row.end||dt<bookStart())continue;
     const camp=overrides.get(sub+'/'+dt)?.find(c=>sameLearner(c,row)&&valid(c,dt));
     if(camp?.camp.mode!=='skip')scheduled.add(dt)
    }
   }
   const batch={periods:dates,tomorrow,scheduled,holiday:closures.get(sub)};
   const p=lessonCounts(year,n,rows,books,[],batch).periods.at(-1);
   if(!p.active&&!p.partial)continue;
   const delta=p.base===null?null:p.scheduled-p.base;
   result.push({key,id:r.id,sub,name:studentName(r),from:p.from,to:p.to,base:p.base,scheduled:p.scheduled,
    delta,balance:p.cumulative,partial:p.partial,weekly:p.weekly,
    starting:rows.every(x=>x.start>p.from),changed:rows.some(x=>x.end&&x.end>p.from&&x.end<=p.to)})
  }
  return result.sort((a,b)=>(a.balance??0)-(b.balance??0)||(a.delta??0)-(b.delta??0)||a.name.localeCompare(b.name,'ko')||a.sub-b.sub)
 }
 function list(d){
  const holidays=officialHolidayCache.get(+d.slice(0,4));
  const hit=cached.find(x=>x.d===d&&x.rev===account?.rev&&x.db===db&&x.holidays===holidays&&x.since===bookStart());
  if(hit&&!demo)return hit.data;
  const data=calculate(d);
  if(!demo){
   cached.unshift({d,rev:account.rev,db,holidays,since:bookStart(),data});
   cached=cached.slice(0,2)
  }
  return data
 }
 const dateText=d=>+d.slice(5,7)+'/'+ +d.slice(8);
 const value=x=>'<b class="'+(x<0?'laMinus':x>0?'laPlus':'')+'">'+lessonSigned(x)+'</b>';
 function draw(rows){
  const buckets=Object.keys(names).map(k=>[k,rows.filter(x=>matches(x,k))]);
  shown=buckets.find(x=>x[0]===tab)[1];
  const count=number(shown);
  const scope=selectedSub===-1?'전체 과목':allAssigned?'담당 과목 전체':subjects[selectedSub];
  const multi=isTeacher()&&subjects.filter((_,i)=>allowSubject(i)).length>1;
  const tabs=buckets.map(([k,items])=>'<button type="button" data-la-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+names[k]+' <b>'+number(items)+'</b>명</button>').join('');
  const notes={debt:'이 기간까지 예정된 수업을 합쳐도 기준보다 부족한 학생입니다.',
   period:'이번 기간에는 부족하지만 같은 해 누적으로는 기준을 충족한 학생입니다.',
   extra:'같은 해 누적이 기준보다 많은 학생입니다. 이번 기간만 부족한 학생도 포함될 수 있어요.',
   all:'학생별로 과목을 나누고 누적 부족이 큰 순서로 표시합니다.'};
  const message={debt:'누적 수업 횟수가 부족한 학생이 없어요.',period:'이번 기간에만 부족한 학생이 없어요.',extra:'누적 기준을 초과한 학생이 없어요.',all:'선택한 기간에 정규 수업이 없어요.'};
  const lines=shown.map((x,i)=>{
   const label=x.partial?'연도 경계 · 일부 기간':x.starting?'기간 중 등록':x.changed?'시간표 변경':'';
   return '<tr><th scope="row"><button type="button" data-la-row="'+i+'" aria-label="'+esc(x.name+' '+subjects[x.sub]+' 수업 횟수 확인')+'">'+esc(x.name)+'</button><small>'+esc(subjects[x.sub])+(x.weekly?' · 주 '+x.weekly+'회':'')+'</small></th>'+
    '<td class="laPeriod">'+dateText(x.from)+' ~ '+dateText(x.to)+(label?'<small>'+label+'</small>':'')+'</td>'+
    '<td data-label="기준">'+(x.base===null?'—':x.base+'회')+'</td><td data-label="예정">'+x.scheduled+'회</td>'+
    '<td data-label="차이">'+value(x.delta)+'</td><td data-label="누적">'+value(x.balance)+'</td></tr>'
  }).join('');
  const warning=lessonHolidayStatus(+day.slice(0,4));
  const detail=lines?'<table><thead><tr><th>학생 · 과목</th><th>수업 기간</th><th>기준</th><th>예정</th><th>차이</th><th>누적</th></tr></thead><tbody>'+lines+'</tbody></table>':'<p class="laEmpty">'+message[tab]+'</p>';
  panel.innerHTML='<div class="laHead"><div><h2>수업 횟수 점검</h2><span>'+day.slice(0,4)+'년 '+md(day)+' 기준 · '+esc(scope)+'</span></div>'+
   (multi?'<button type="button" class="outline" data-la-scope>'+ (allAssigned?'선택 과목만 보기':'담당 과목 전체 보기')+'</button>':'')+'<button type="button" class="outline" data-la-close>달력으로</button></div>'+
   '<nav class="laTabs" aria-label="수업 횟수 구분">'+tabs+'</nav>'+
   '<div class="laIntro" aria-live="polite"><strong>'+names[tab]+' '+count+'명'+(shown.length>count?' · '+shown.length+'건':'')+'</strong> '+notes[tab]+'</div>'+
   (warning?'<p class="laWarn">'+esc(warning)+'</p>':'')+detail+
   '<div class="laNotes">이름을 누르면 학생별 수업 횟수가 열려요. 수업 기준일에 따라 기간이 달라집니다. 기준은 주 수업 횟수 × 4주이며, 누적은 해당 연도의 비교 가능한 기간부터 선택한 기간까지 합산합니다. 연도 경계에서 잘린 기간은 비교에서 제외해요. 개인 결석과 미보강은 별도로 관리합니다.</div>'
 }
 function close(){
  opened=allAssigned=false;shown=[];panel.hidden=true;panel.replaceChildren();
  entry.setAttribute('aria-expanded','false')
 }
 function reset(){
  close();owner='';cached=[];home.disabled=true;home.removeAttribute('aria-label');
  alert.hidden=true;debtNumber.textContent='';$('#auditNumber').textContent=''
 }
 function followCourse(){allAssigned=false}
 function updateFooter(){
  home.disabled=!account||saving;
  if(account)home.setAttribute('aria-label',account.school+' · 오늘 출석부로 돌아가기');
  const count=historyList.length,undo=$('#undo');
  undo.disabled=!count||saving;
  $('#undoInfo').textContent=count?'최근 변경 '+count+'건':'되돌릴 변경 없음';
  undo.title=count?'가장 최근에 저장한 변경 한 건 되돌리기':'이 창에서 출결 등을 저장하면 사용할 수 있어요.';
  const label=weeklyMode?'주간 시간표':monthly?opened?'점검표':monthCalendar.printLabel():'하루 출석부';
  $('#printCurrent').textContent=label+' 인쇄'
 }
 function refresh(){
  // Daily renders replace #area. Reuse the bound button outside the fold
  // so it also works when there are no makeups, or after changing views.
  const anchor=$('#area .sideBoards > .board')||$('#area .sideBoards > #alertPanel')||$('#area');
  if(anchor.nextElementSibling!==alert)anchor.after(alert);
  const current=demo?'sample':account?.stamp;
  if(owner!==current){reset();owner=current}
  if(!account&&!demo)return;
  if(!monthly&&opened)close();
  const today=now();
  const live=demo?[]:list(today);
  const overdue=number(live.filter(x=>matches(x,'debt')));
  const scope=account?.role==='teacher'?'담당 과목 전체':'전체 과목';
  if($('#debtScope'))$('#debtScope').textContent=scope+' · 오늘 기준 · ';
  alert.hidden=!overdue;debtNumber.textContent=overdue+'명';
  if(monthly){
   const rows=(day===today&&!demo?live:list(day)).filter(x=>allAssigned||selectedSub===-1||x.sub===selectedSub);
   const n=number(rows.filter(x=>matches(x,'debt'))),badge=$('#auditNumber');
   badge.hidden=!n;badge.textContent=n?(allAssigned||selectedSub===-1?scope:subjects[selectedSub])+' · 누적 부족 '+n+'명':'';
   if(opened){
    $('#mcSearch').hidden=true;
    for(const el of document.querySelectorAll('[data-mc-mode]'))el.setAttribute('aria-pressed','false');
    panel.hidden=false;entry.setAttribute('aria-expanded','true');draw(rows)
   }
  }
  updateFooter();
  if(typeof bookNavigation!=='undefined')bookNavigation.sync()
 }
 function launch(fromBoard){
  if(!account||saving)return;
  if(!fromBoard&&opened){close();render();entry.focus({preventScroll:true});return}
  if(fromBoard){
   day=now();globalThis.weeklyMode=false;monthly=true;viewTime=null;selectedSub=firstCourse();monthCalendar.reset()
  }
  allAssigned=fromBoard&&isTeacher();
  opened=true;tab='debt';render();
  panel.scrollIntoView({block:'start'});panel.querySelector('[data-la-tab="debt"]')?.focus({preventScroll:true})
 }
 function goHome(){
  if(!account||saving)return;
  close();monthCalendar.reset();
  day=now();selectedSub=firstCourse();globalThis.weeklyMode=false;monthly=false;viewTime=null;
  $('#teacherDashboard').open=false;
  if(!$('#rollbookInstallHelp').hidden)$('#rollbookHelpClose').click();
  if(typeof reviewPanel!=='undefined')reviewPanel.reset();
  if(demo){switchMode();toast('예시 연습을 종료하고 오늘 출석부로 돌아왔어요.')}else render();
  if(typeof bookNavigation!=='undefined')bookNavigation.home();
  window.scrollTo({top:0,left:0,behavior:'instant'})
 }
 // Keep transient messages clear of both footer actions, even while scrolling.
 function positionNotice(){
  const notice=$('#toast');
  if(notice.style.display!=='flex')return;
  const top=$('main footer').getBoundingClientRect().top;
  notice.style.bottom=(top<innerHeight&&top>=innerHeight/2?innerHeight-top+8:22)+'px'
 }
 function init(){
  if(typeof window!=='undefined'&&window.addEventListener){
   window.addEventListener('scroll',positionNotice,{passive:true});
   window.addEventListener('resize',positionNotice)
  }
  home.onclick=goHome;
  alert.onclick=()=>launch(true);entry.onclick=()=>launch(false);
  panel.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||!account||!opened||saving)return;
   const a=b.dataset;
   if(a.laClose!==undefined){close();render();entry.focus();return}
   if(a.laScope!==undefined){allAssigned=!allAssigned;refresh();panel.querySelector('[data-la-scope]')?.focus({preventScroll:true});return}
   if(a.laTab!==undefined){tab=a.laTab;refresh();panel.querySelector('[data-la-tab="'+tab+'"]')?.focus({preventScroll:true});return}
   const x=shown[Number(a.laRow)];
   if(!x||!allowSubject(x.sub))return;
   const row=db.find(r=>r.id===x.id&&r.sub===x.sub&&registrationKey(r)===x.key&&!r.withdrawn);
   if(row)openLessonCounts(row,day,()=>openStudentSettings(row,day))
  }
 }
 function snapshot(){return opened?{tab,allAssigned}:null}
 function restore(value){
  close();
  if(value){opened=true;tab=value.tab;allAssigned=value.allAssigned&&isTeacher()}
 }
 return {snapshot,restore,init,positionNotice,calculate,matches,number,refresh,updateFooter,close,reset,followCourse}
})();
lessonAudit.init();
